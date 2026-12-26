// Event Listing Agent: the questions it asks and how it understands the answers.
// Shared by the admin chat page and the API route, so the server re-checks
// every answer with exactly the same rules before anything is published.

import type { EventItem } from './events-store';

export type StepId =
  | 'title'
  | 'category'
  | 'format'
  | 'date'
  | 'time'
  | 'location'
  | 'meetingLink'
  | 'price'
  | 'speakers'
  | 'description'
  | 'fullDescription'
  | 'agenda'
  | 'imageUrl';

/** Normalized answers. '' means the question was skipped; undefined means not asked yet. */
export type Answers = Partial<Record<StepId, string>>;

export type ParseResult = { ok: true; value: string } | { ok: false; error: string };

interface Step {
  id: StepId;
  label: string;
  question: string;
  options?: string[];
  optional?: boolean;
  multiline?: boolean;
  placeholder?: string;
  applies?: (answers: Answers) => boolean;
  /** Must accept its own output unchanged: the server re-parses normalized values. */
  parse: (input: string, answers: Answers, now: Date) => ParseResult;
}

const ok = (value: string): ParseResult => ({ ok: true, value });
const fail = (error: string): ParseResult => ({ ok: false, error });

const CATEGORIES = ['Workshop', 'Hackathon', 'Seminar', 'Panel', 'Conference', 'Webinar', 'Reading Group'];
const FORMATS = ['In person', 'Online', 'Hybrid'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function text(max: number, min = 1) {
  return (input: string): ParseResult => {
    const value = input.trim();
    if (value.length < min) return fail(`That's a little short. Please use at least ${min} characters.`);
    if (value.length > max) return fail(`That's ${value.length} characters; please keep it under ${max}.`);
    return ok(value);
  };
}

function choice(options: string[]) {
  const simplify = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
  return (input: string): ParseResult => {
    const wanted = simplify(input);
    const match =
      options.find((o) => simplify(o) === wanted) ||
      (wanted ? options.find((o) => wanted.includes(simplify(o))) : undefined);
    return match ? ok(match) : fail(`Please pick one of: ${options.join(', ')}.`);
  };
}

function isHttpUrl(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// ── Dates. A calendar day is held as its UTC midnight; all events run on IST. ──

function makeDay(year: number, month: number, day: number): Date | null {
  const d = new Date(Date.UTC(year, month, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day ? d : null;
}

function todayIST(now: Date): Date {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
}

function monthIndex(word: string): number {
  if (word === 'sept') return 8;
  return word.length < 3 ? -1 : FULL_MONTHS.findIndex((m) => m.startsWith(word));
}

function parseDay(raw: string, now: Date): Date | null {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,?\s+/, '')
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ');
  const today = todayIST(now);
  if (s === 'today') return today;
  if (s === 'tomorrow') return new Date(today.getTime() + DAY_MS);

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return makeDay(+m[1], +m[2] - 1, +m[3]);
  // Indian convention: day first
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return makeDay(+m[3], +m[2] - 1, +m[1]);

  let day: number;
  let month: number;
  let year: string | undefined;
  if ((m = s.match(/^(\d{1,2}) (?:of )?([a-z]+)(?: (\d{4}))?$/))) {
    [day, month, year] = [+m[1], monthIndex(m[2]), m[3]];
  } else if ((m = s.match(/^([a-z]+) (\d{1,2})(?: (\d{4}))?$/))) {
    [day, month, year] = [+m[2], monthIndex(m[1]), m[3]];
  } else {
    return null;
  }
  if (month < 0) return null;
  if (year) return makeDay(+year, month, day);
  // No year given: the next time that date comes around
  const thisYear = makeDay(today.getUTCFullYear(), month, day);
  return thisYear && thisYear >= today ? thisYear : makeDay(today.getUTCFullYear() + 1, month, day);
}

function parseDays(raw: string, now: Date): { start: Date; end: Date } | null {
  const s = raw.trim().toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1');
  let from: string;
  let to: string;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{1,2})\s*(?:-|–|to|and|&)\s*(\d{1,2})\s+([a-z]+),?\s*(\d{4})?$/))) {
    from = `${m[1]} ${m[3]} ${m[4] || ''}`;
    to = `${m[2]} ${m[3]} ${m[4] || ''}`;
  } else if ((m = s.match(/^([a-z]+)\s+(\d{1,2})\s*(?:-|–|to|and|&)\s*(\d{1,2}),?\s*(\d{4})?$/))) {
    from = `${m[2]} ${m[1]} ${m[4] || ''}`;
    to = `${m[3]} ${m[1]} ${m[4] || ''}`;
  } else {
    const parts = s.split(/\s+to\s+|\s+[-–]\s+/);
    if (parts.length > 2) return null;
    from = parts[0];
    to = parts[1] || parts[0];
    const endYear = to.match(/\d{4}/)?.[0];
    if (endYear && !/\d{4}/.test(from) && /[a-z]/.test(from) && !/today|tomorrow/.test(from)) from += ` ${endYear}`;
  }
  const start = parseDay(from, now);
  const end = parseDay(to, now);
  return start && end ? { start, end } : null;
}

const formatDay = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

// ── Times, in minutes after midnight IST ──

function parseTimes(raw: string): { start: number; end: number | null } | string {
  const help = 'I couldn\'t read that time. Try "10 AM to 1 PM" or "18:30 - 20:00".';
  const s = raw
    .toLowerCase()
    .replace(/\bist\b/g, '')
    .replace(/\./g, (_, i: number, all: string) => (/\d/.test(all[i + 1] || '') ? ':' : ''))
    .replace(/\b(12\s*)?noon\b/g, '12 pm')
    .trim();
  const parts = s.split(/\s*(?:-|–|to|till|until)\s*/);
  if (parts.length > 2) return help;

  const tokens: { hour: number; minute: number; half?: string; padded: boolean }[] = [];
  for (const part of parts) {
    const m = part.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
    if (!m) return help;
    const hour = +m[1];
    const minute = +(m[2] || 0);
    if (minute > 59 || hour > 23 || (m[3] && (hour < 1 || hour > 12))) return help;
    tokens.push({ hour, minute, half: m[3], padded: m[1].startsWith('0') });
  }

  const toMinutes = (t: (typeof tokens)[number], half?: string) =>
    (half ? (t.hour % 12) + (half === 'pm' ? 12 : 0) : t.hour) * 60 + t.minute;
  const [first, second] = tokens;

  if (!first.half && second?.half && first.hour >= 1 && first.hour <= 12) {
    // "10 to 1 pm" starts in the morning, "2 to 4 pm" in the afternoon
    const end = toMinutes(second, second.half);
    const sameHalf = toMinutes(first, second.half);
    return { start: sameHalf < end ? sameHalf : toMinutes(first, 'am'), end };
  }
  const is24h = tokens.some((t) => t.hour > 12 || t.padded);
  if (tokens.some((t) => !t.half && t.hour !== 12 && !is24h)) {
    return 'Is that AM or PM? For example "10 AM to 1 PM".';
  }
  return { start: toMinutes(first, first.half), end: second ? toMinutes(second, second.half) : null };
}

function formatTime(minutes: number) {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

const atIST = (day: Date, minutes: number) => new Date(day.getTime() + minutes * 60_000 - IST_OFFSET_MS);

function parseAgenda(input: string) {
  return input
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split('|').map((part) => part.trim()));
}

export const STEPS: Step[] = [
  {
    id: 'title',
    label: 'Title',
    question: 'What is the event called?',
    placeholder: 'e.g. Introduction to Quantum Computing',
    parse: text(120, 3),
  },
  {
    id: 'category',
    label: 'Category',
    question: 'What kind of event is it?',
    options: CATEGORIES,
    parse: choice(CATEGORIES),
  },
  {
    id: 'format',
    label: 'Format',
    question: 'How will people attend?',
    options: FORMATS,
    parse: choice(FORMATS),
  },
  {
    id: 'date',
    label: 'Date',
    question: 'What date is it on? For more than one day, give a range such as "15 to 16 Jan 2027".',
    placeholder: 'e.g. 15 Jan 2027',
    parse: (input, _answers, now) => {
      const days = parseDays(input, now);
      if (!days) return fail('I couldn\'t read that date. Try "15 Jan 2027", "15/01/2027" or "15 to 16 Jan 2027".');
      if (days.start < todayIST(now)) return fail(`${formatDay(days.start)} has already passed. What is the upcoming date?`);
      if (days.end < days.start) return fail('The end date is before the start date. Please check the range.');
      return ok(days.end > days.start ? `${formatDay(days.start)} to ${formatDay(days.end)}` : formatDay(days.start));
    },
  },
  {
    id: 'time',
    label: 'Time',
    question: 'What time does it start and end (IST)?',
    placeholder: 'e.g. 10 AM to 1 PM',
    parse: (input, answers, now) => {
      const times = parseTimes(input);
      if (typeof times === 'string') return fail(times);
      const days = answers.date ? parseDays(answers.date, now) : null;
      const singleDay = !days || days.start.getTime() === days.end.getTime();
      if (singleDay && times.end !== null && times.end <= times.start) return fail('The end time needs to be after the start time.');
      if (days && atIST(days.start, times.start) <= now) return fail('That start time has already passed. Please give a later time.');
      return ok(`${formatTime(times.start)}${times.end === null ? '' : ` – ${formatTime(times.end)}`} IST`);
    },
  },
  {
    id: 'location',
    label: 'Location',
    question: 'Where is it happening? Give the venue and city, or the platform if it is online.',
    placeholder: 'e.g. T-Hub, Hyderabad',
    parse: text(200, 2),
  },
  {
    id: 'meetingLink',
    label: 'Meeting link',
    question: 'What is the meeting link? It appears publicly on the event page as "Join on Zoom". You can skip this and add it later.',
    placeholder: 'https://...',
    optional: true,
    applies: (answers) => answers.format !== 'In person',
    parse: (input) =>
      isHttpUrl(input.trim()) ? ok(input.trim()) : fail('That doesn\'t look like a link. It should start with https://'),
  },
  {
    id: 'price',
    label: 'Price',
    question: 'Is it free, or is there a ticket price?',
    options: ['Free'],
    placeholder: 'e.g. Free or ₹500',
    parse: (input) => {
      const value = input.trim();
      if (/^(free|no|none|0)$/i.test(value)) return ok('Free');
      if (/^\d[\d,]*$/.test(value)) return ok(`₹${value}`);
      return text(60)(value);
    },
  },
  {
    id: 'speakers',
    label: 'Speakers',
    question: 'Who is speaking? Separate names with commas.',
    placeholder: 'e.g. Dr. A. Rao, S. Mehta',
    optional: true,
    parse: (input) => {
      const names = input.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
      return names.length ? text(1000)(names.join(', ')) : fail('Please give at least one name, or skip.');
    },
  },
  {
    id: 'description',
    label: 'Short description',
    question: 'Describe the event in one or two sentences. This shows on the event card.',
    multiline: true,
    parse: text(300, 10),
  },
  {
    id: 'fullDescription',
    label: 'Full description',
    question: 'Would you like a longer description for the event page? If you skip this, the short one is used.',
    optional: true,
    multiline: true,
    parse: text(5000),
  },
  {
    id: 'agenda',
    label: 'Agenda',
    question: 'Is there an agenda? Put one session per line as: time | session | speaker (the speaker is optional).',
    placeholder: '10:00 AM | Welcome | Dr. A. Rao',
    optional: true,
    multiline: true,
    parse: (input) => {
      const rows = parseAgenda(input);
      const bad = rows.findIndex((r) => r.length < 2 || r.length > 3 || !r[0] || !r[1]);
      if (!rows.length || bad >= 0) return fail(`Line ${bad + 1 || 1} needs a time and a session, like "10:00 AM | Welcome".`);
      return text(5000)(rows.map((r) => r.filter(Boolean).join(' | ')).join('\n'));
    },
  },
  {
    id: 'imageUrl',
    label: 'Banner image',
    question: 'Last one: add a banner image. Upload a file or paste an image link.',
    placeholder: 'https://...',
    optional: true,
    parse: (input) => {
      const value = input.trim();
      return isHttpUrl(value) || /^data:image\/(png|jpe?g|webp|gif|avif);base64,/.test(value)
        ? ok(value)
        : fail('That doesn\'t look like an image link. It should start with https://');
    },
  },
];

export const getStep = (id: StepId) => STEPS.find((s) => s.id === id)!;

export function applicableSteps(answers: Answers): Step[] {
  return STEPS.filter((s) => !s.applies || s.applies(answers));
}

/** The next unanswered question, or null when everything is ready for review. */
export function nextStep(answers: Answers): Step | null {
  return applicableSteps(answers).find((s) => answers[s.id] === undefined) || null;
}

export function answerStep(id: StepId, input: string, answers: Answers, now = new Date()): ParseResult {
  const step = getStep(id);
  if (step.optional && /^(|skip|no|none|nope)$/i.test(input.trim())) return ok('');
  return step.parse(input, answers, now);
}

/** Store an answer, clearing any earlier answers it makes out of date. */
export function applyAnswer(answers: Answers, id: StepId, value: string): Answers {
  const next = { ...answers, [id]: value };
  if (id === 'format' && answers.format !== undefined && answers.format !== value) {
    delete next.location;
    delete next.meetingLink;
  }
  if (id === 'date' && answers.date !== undefined && answers.date !== value) delete next.time;
  return next;
}

function googleCalendarLink(title: string, details: string, location: string, start: Date, end: Date) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const params = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, details, location });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Validate every answer and turn them into the event document the website uses. */
export function buildEvent(
  id: string,
  raw: unknown,
  now = new Date()
): { ok: true; event: EventItem } | { ok: false; step: StepId; error: string } {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const a: Answers = {};
  for (const step of STEPS) {
    if (step.applies && !step.applies(a)) continue;
    const value = input[step.id];
    const result = answerStep(step.id, typeof value === 'string' ? value : '', a, now);
    if (!result.ok) return { ok: false, step: step.id, error: `${step.label}: ${result.error}` };
    a[step.id] = result.value;
  }

  const { start, end } = parseDays(a.date!, now)!;
  const times = parseTimes(a.time!) as { start: number; end: number | null };
  const startsAt = atIST(start, times.start);
  // With no end time given, block one hour in the calendar
  const endsAt = atIST(end, times.end ?? times.start + 60);
  const multiDay = end > start;
  const pad = (d: Date) => String(d.getUTCDate()).padStart(2, '0');
  const endDay = end.getUTCMonth() === start.getUTCMonth() ? pad(end) : `${pad(end)} ${MONTHS[end.getUTCMonth()].toUpperCase()}`;

  return {
    ok: true,
    event: {
      id,
      title: a.title!,
      category: a.category!,
      badge: a.format!,
      month: MONTHS[start.getUTCMonth()].toUpperCase(),
      day: multiDay ? `${pad(start)}–${endDay}` : pad(start),
      dayLabel: WEEKDAYS[start.getUTCDay()] + (multiDay ? `–${WEEKDAYS[end.getUTCDay()]}` : ''),
      eventDate: startsAt.toISOString(),
      time: a.time!,
      location: a.location!,
      price: a.price!,
      attendees: '',
      speakers: a.speakers ? a.speakers.split(', ') : [],
      description: a.description!,
      fullDescription: a.fullDescription || '',
      schedule: a.agenda ? parseAgenda(a.agenda).map(([time, title, speaker = '']) => ({ time, title, speaker })) : [],
      imageUrl: a.imageUrl || '',
      meetingLink: a.meetingLink || '',
      calendarLink: googleCalendarLink(a.title!, a.description!, a.location!, startsAt, endsAt),
      status: 'upcoming',
      createdAt: now.toISOString(),
    },
  };
}
