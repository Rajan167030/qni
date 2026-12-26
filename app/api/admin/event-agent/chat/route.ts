import { NextResponse } from 'next/server';
import { hasAdminSession } from '@/lib/blog-auth';
import { STEPS, type StepId } from '@/lib/event-agent';
import { AiUnavailableError, chatWithAgent, type ChatTurn } from '@/lib/event-agent-ai';

export const maxDuration = 45;

const MAX_MESSAGE_CHARS = 6000;
const HISTORY_TURNS = 6;

/** One AI turn of the Event Listing Agent. Never publishes anything. */
export async function POST(request: Request) {
  try {
    if (!(await hasAdminSession())) {
      return NextResponse.json({ success: false, message: 'Your admin session has expired. Please log in again.' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return NextResponse.json(
        { success: false, message: `Please send a message of up to ${MAX_MESSAGE_CHARS} characters.` },
        { status: 400 }
      );
    }
    const editing: StepId | null = STEPS.find((s) => s.id === body.editing)?.id ?? null;
    const history: ChatTurn[] = (Array.isArray(body.history) ? body.history : [])
      .filter((t: any) => (t?.from === 'agent' || t?.from === 'user') && typeof t.text === 'string')
      .slice(-HISTORY_TURNS)
      .map((t: any) => ({ from: t.from, text: t.text.slice(0, 2000) }));

    const data = await chatWithAgent({ message, answers: body.answers, editing, history });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof AiUnavailableError) {
      return NextResponse.json({ success: false, message: error.message, aiUnavailable: true, disabled: error.disabled }, { status: 503 });
    }
    console.error('Error in POST /api/admin/event-agent/chat:', error);
    return NextResponse.json({ success: false, message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
