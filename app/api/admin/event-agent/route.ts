import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getMongoDbDatabase } from '@/lib/mongodb';
import { hasAdminSession } from '@/lib/blog-auth';
import { buildEvent } from '@/lib/event-agent';

/** Publishes the event collected by the Event Listing Agent. Body: { id, answers } */
export async function POST(request: Request) {
  try {
    if (!(await hasAdminSession())) {
      return NextResponse.json({ success: false, message: 'Your admin session has expired. Please log in again.' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const id = body?.id;
    if (typeof id !== 'string' || !/^\d{13}$/.test(id)) {
      return NextResponse.json({ success: false, message: 'Invalid event id.' }, { status: 400 });
    }

    const result = buildEvent(id, body.answers);
    if (!result.ok) {
      return NextResponse.json({ success: false, message: result.error, step: result.step }, { status: 400 });
    }

    const db = await getMongoDbDatabase();
    if (!db) {
      return NextResponse.json({ success: false, message: 'The database is not available, so the event was not published.' }, { status: 503 });
    }

    // Dates are stored as real Dates (the reminder cron compares them). Insert-only
    // upsert, so retrying after a dropped connection cannot list the event twice.
    const event = { ...result.event, eventDate: new Date(result.event.eventDate!), createdAt: new Date() };
    await db.collection('events').updateOne({ id }, { $setOnInsert: event }, { upsert: true });

    // The public list is cached for ten minutes; show the new event straight away
    revalidatePath('/events');

    return NextResponse.json({ success: true, data: { id, title: event.title } }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/admin/event-agent:', error);
    return NextResponse.json({ success: false, message: 'Something went wrong while publishing. Please try again.' }, { status: 500 });
  }
}
