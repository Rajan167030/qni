import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getMongoDbDatabase } from '@/lib/mongodb';
import { hasAdminSession } from '@/lib/blog-auth';
import { SPEAKER_STATUSES, parseSpeakerForm } from '@/lib/speaker-form';

/** Speaker sign-ups. Anyone can submit; only admins can read or change them. */
const COLLECTION = 'speaker_submissions';

const reply = (status: number, message: string) => NextResponse.json({ success: status < 400, message }, { status });
const loginRequired = () => reply(401, 'Your admin session has expired. Please log in again.');
const noDatabase = () => reply(503, 'The database is not available. Please try again in a few minutes.');

function serverError(action: string, error: unknown) {
  console.error(`Error ${action} speaker submission:`, error);
  return reply(500, 'Something went wrong. Please try again.');
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    // Hidden field that only bots fill in: accept quietly, save nothing
    if (body?.website) return reply(201, 'Received');

    const parsed = parseSpeakerForm(body);
    if (!parsed.ok) return reply(400, parsed.error);

    const db = await getMongoDbDatabase();
    if (!db) return noDatabase();

    // Sending the same form twice keeps one entry
    const { email, topic, ...rest } = parsed.data;
    await db.collection(COLLECTION).updateOne(
      { email, topic },
      { $set: rest, $setOnInsert: { id: `sp-${crypto.randomUUID()}`, status: 'New', createdAt: new Date() } },
      { upsert: true }
    );
    return reply(201, 'Received');
  } catch (error) {
    return serverError('saving', error);
  }
}

export async function GET() {
  try {
    if (!(await hasAdminSession())) return loginRequired();
    const db = await getMongoDbDatabase();
    if (!db) return noDatabase();
    const data = await db.collection(COLLECTION).find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return serverError('loading', error);
  }
}

export async function PUT(request: Request) {
  try {
    if (!(await hasAdminSession())) return loginRequired();
    const body = await request.json().catch(() => null);
    if (typeof body?.id !== 'string' || !SPEAKER_STATUSES.includes(body.status)) return reply(400, 'Missing or invalid id or status.');
    const db = await getMongoDbDatabase();
    if (!db) return noDatabase();
    const result = await db.collection(COLLECTION).updateOne({ id: body.id }, { $set: { status: body.status } });
    return result.matchedCount ? reply(200, 'Updated') : reply(404, 'Speaker not found.');
  } catch (error) {
    return serverError('updating', error);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await hasAdminSession())) return loginRequired();
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return reply(400, 'Missing id.');
    const db = await getMongoDbDatabase();
    if (!db) return noDatabase();
    await db.collection(COLLECTION).deleteOne({ id });
    return reply(200, 'Deleted');
  } catch (error) {
    return serverError('deleting', error);
  }
}
