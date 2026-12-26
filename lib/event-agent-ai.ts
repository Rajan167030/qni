// AI layer for the Event Listing Agent (Google Gemini free tier). Server-side only: uses GEMINI_API_KEY.
// The model reads free-form messages and suggests field values. It is never
// trusted: every suggestion goes through the same rules as a typed answer.

import { STEPS, answerStep, applicableSteps, applyAnswer, getStep, nextStep, type Answers, type StepId } from './event-agent';

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const DEFAULT_MODEL = 'gemini-helium';
const TIMEOUT_MS = 30_000;

export type Updates = Partial<Record<StepId, string>>;
export interface ChatTurn {
  from: 'agent' | 'user';
  text: string;
}

/** `disabled` means retrying won't help until an admin fixes the key or credits. */
export class AiUnavailableError extends Error {
  constructor(message: string, readonly disabled: boolean) {
    super(message);
  }
}

const FIELD_RULES: Record<StepId, string> = {
  title: 'Event name, 3 to 120 characters.',
  category: 'Exactly one of: Workshop, Hackathon, Seminar, Panel, Conference, Webinar, Reading Group.',
  format: 'Exactly one of: In person, Online, Hybrid.',
  date: 'Like "15 Jan 2027", or "15 Jan 2027 to 16 Jan 2027" for several days. Resolve words like "next Friday" from today\'s date.',
  time: 'Indian time, like "10:00 AM to 1:00 PM" or "10:00 AM". If AM or PM is unclear, leave it out and ask.',
  location: 'Venue and city, or the online platform.',
  meetingLink: 'Only a link the admin typed.',
  price: '"Free" or an amount such as "₹500".',
  speakers: 'Names separated by commas.',
  description: 'One or two sentences for the event card, 10 to 300 characters.',
  fullDescription: 'Longer text for the event page, plain text without markdown, under 2000 characters.',
  agenda: 'One session per line: time | session | speaker. The speaker is optional.',
  imageUrl: 'Only an image link the admin typed.',
};

const SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'One or two short, friendly sentences.' },
    updates: {
      type: 'array',
      description: 'One entry per detail the message gives or changes. Empty if none.',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string', enum: STEPS.map((s) => s.id) },
          value: { type: 'string' },
        },
        required: ['field', 'value'],
        additionalProperties: false,
      },
    },
  },
  required: ['reply', 'updates'],
  additionalProperties: false,
};

function instructions(answers: Answers, current: StepId | null, now: Date) {
  const today = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  // Links can carry meeting passwords, so the model only learns that one exists
  const known = Object.fromEntries(
    Object.entries(answers).map(([k, v]) => [k, (k === 'meetingLink' || k === 'imageUrl') && v ? '(already provided)' : v])
  );
  return `You help an admin of Quantum Nexus Global, a quantum computing community in India, list an event on its website.
Today is ${today}. All times are Indian Standard Time.

Read the admin's latest message and return every event detail it gives or changes in "updates". Leave out anything it does not mention. Use the value "" only when the admin says to skip or remove an optional field (${STEPS.filter((s) => s.optional).map((s) => s.id).join(', ')}).

The question currently being asked is: ${current ? `${current} (${getStep(current).question})` : 'none, the admin is reviewing the finished details'}. Treat a short answer as answering it.
Details so far: ${JSON.stringify(known)}

How to write each field:
${STEPS.map((s) => `- ${s.id}: ${FIELD_RULES[s.id]}`).join('\n')}

Rules:
- Never invent facts: no made-up dates, times, venues, prices, names, links or agenda items.
- Write a description or suggest a title only when asked to. Base it on the details so far, in plain English without hype. If too little is known, say what you need instead.
- The admin may write in English, Hindi or Hinglish. Reply in the language they use. Write the event details in English unless asked otherwise.
- "reply" briefly acknowledges the message or answers the admin's question. Do not list the saved details or ask for the next one; the app does both. Never say the event is published; the admin does that with the Publish button.`;
}

/** Apply suggested values through the normal rules, in question order. */
export function mergeUpdates(answers: Answers, updates: Updates, message: string, now = new Date()) {
  let merged = answers;
  const saved: StepId[] = [];
  const errors: string[] = [];
  for (const step of STEPS) {
    const suggestion = updates[step.id];
    if (typeof suggestion !== 'string') continue;
    if (step.applies && !step.applies(merged)) continue;
    const value = suggestion.trim();
    // A blank is only meaningful as "skip this optional field"
    if (!value && !step.optional) continue;
    if (value && (step.id === 'meetingLink' || step.id === 'imageUrl') && !message.includes(value)) continue;

    const result = answerStep(step.id, value, merged, now);
    if (!result.ok) {
      errors.push(`${step.label}: ${result.error}`);
    } else if (merged[step.id] !== result.value) {
      merged = applyAnswer(merged, step.id, result.value);
      saved.push(step.id);
    }
  }
  return { answers: merged, saved, errors };
}

/** Keep only known fields whose values pass the rules: the browser's copy is untrusted. */
export function cleanAnswers(raw: unknown, now = new Date()): Answers {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const clean: Answers = {};
  for (const step of STEPS) {
    const value = input[step.id];
    if (typeof value !== 'string') continue;
    const result = answerStep(step.id, value, clean, now);
    if (result.ok) clean[step.id] = result.value;
  }
  return clean;
}

export function composeReply(reply: string, result: ReturnType<typeof mergeUpdates>, editing: StepId | null) {
  const { answers, saved, errors } = result;
  const parts = [reply.trim().slice(0, 1500)];
  if (saved.length) {
    parts.push(saved.map((id) => `• ${getStep(id).label}: ${answers[id] || 'skipped'}`).join('\n'));
  }
  if (errors.length) parts.push(errors.join('\n'));
  const next = editing ? getStep(editing) : nextStep(answers);
  parts.push(next ? next.question : 'Everything is filled in. Check the details below, then publish.');
  return parts.filter(Boolean).join('\n\n');
}

async function askGemini(message: string, answers: Answers, current: StepId | null, history: ChatTurn[], now: Date) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiUnavailableError('The AI is not set up (GEMINI_API_KEY is missing).', true);

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
        reasoning_effort: 'low',
        messages: [
          { role: 'system', content: instructions(answers, current, now) },
          ...history.map((t) => ({
            role: t.from === 'agent' ? 'assistant' : 'user',
            content: t.text.replace(/https?:\/\/\S+/g, '(link)'),
          })),
          { role: 'user', content: message },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'event_update', schema: SCHEMA, strict: true } },
      }),
    });
  } catch (error) {
    console.error('Event agent: Gemini request failed:', error);
    throw new AiUnavailableError('The AI did not respond in time.', false);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = JSON.stringify(data) || '';
    console.error('Event agent: Gemini returned', res.status, detail.slice(0, 500));
    // Gemini answers 400, not 401, when the key is wrong
    if ([401, 403].includes(res.status) || /api key/i.test(detail)) {
      throw new AiUnavailableError('The Gemini API key was not accepted.', true);
    }
    if (res.status === 429) throw new AiUnavailableError('The free AI limit is used up for now.', false);
    throw new AiUnavailableError('The AI is busy right now.', false);
  }

  try {
    const parsed = JSON.parse(data.choices[0].message.content);
    if (typeof parsed.reply !== 'string' || !Array.isArray(parsed.updates)) throw new Error('Unexpected shape');
    const updates: Updates = {};
    for (const { field, value } of parsed.updates) {
      const step = STEPS.find((s) => s.id === field);
      if (step && typeof value === 'string') updates[step.id] = value;
    }
    return { reply: parsed.reply as string, updates };
  } catch (error) {
    console.error('Event agent: could not read the Gemini reply:', error, data?.choices?.[0]?.finish_reason);
    throw new AiUnavailableError('The AI gave an unreadable reply.', false);
  }
}

export async function chatWithAgent(input: { message: string; answers: unknown; editing: StepId | null; history: ChatTurn[] }) {
  const now = new Date();
  const answers = cleanAnswers(input.answers, now);
  const editing = input.editing && applicableSteps(answers).some((s) => s.id === input.editing) ? input.editing : null;
  const current = editing || nextStep(answers)?.id || null;

  const { reply, updates } = await askGemini(input.message, answers, current, input.history, now);
  const result = mergeUpdates(answers, updates, input.message, now);
  // Stay on the question being edited until something was actually changed
  const stillEditing = result.saved.length ? null : editing;
  return { reply: composeReply(reply, result, stillEditing), answers: result.answers, editing: stillEditing };
}
