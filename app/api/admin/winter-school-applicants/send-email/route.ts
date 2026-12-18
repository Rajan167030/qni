import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { hasAdminSession } from '@/lib/blog-auth';
import { getMongoDbDatabase } from '@/lib/mongodb';
import { createEmailTransporter, sendBroadcastEmailDetailed } from '@/lib/email';
import type { IWinterSchoolRegistration } from '@/lib/schemas';

export const maxDuration = 300;

const COLLECTION_NAME = 'winterSchoolRegistrations';
const BATCH_SIZE = 5;
const EMAIL_DELAY_MS = 150;
const BATCH_PAUSE_MS = 350;

interface FailureDetail {
  id: string;
  email: string;
  reason: string;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function personalizeTemplate(template: string, fullName?: string): string {
  const safeRecipientName = fullName?.trim() || 'there';
  return template.replace(/\{\{\s*name\s*\}\}/gi, safeRecipientName);
}

export async function POST(request: Request) {
  try {
    if (!(await hasAdminSession())) {
      return NextResponse.json(
        { success: false, message: 'Admin authentication required.' },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }

    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json(
        { success: false, message: 'Invalid request payload.' },
        { status: 400 }
      );
    }

    const { recipientIds, subject, body } = rawBody as {
      recipientIds?: unknown;
      subject?: unknown;
      body?: unknown;
    };

    const normalizedIds = Array.isArray(recipientIds)
      ? Array.from(
          new Set(
            recipientIds
              .filter((id): id is string => typeof id === 'string')
              .map((id) => id.trim())
              .filter(Boolean)
          )
        )
      : [];

    const trimmedSubject = typeof subject === 'string' ? subject.trim() : '';
    const trimmedBody = typeof body === 'string' ? body.trim() : '';

    if (normalizedIds.length === 0) {
      return NextResponse.json(
        { success: false, message: 'At least one recipient must be selected.' },
        { status: 400 }
      );
    }

    if (!trimmedSubject || !trimmedBody) {
      return NextResponse.json(
        { success: false, message: 'Subject and message body are required.' },
        { status: 400 }
      );
    }

    const invalidIds = normalizedIds.filter((id) => !ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return NextResponse.json(
        { success: false, message: 'One or more recipient IDs are invalid.' },
        { status: 400 }
      );
    }

    const db = await getMongoDbDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: 'MongoDB not configured or unavailable.' },
        { status: 503 }
      );
    }

    const collection = db.collection<IWinterSchoolRegistration>(COLLECTION_NAME);
    const objectIds = normalizedIds.map((id) => new ObjectId(id));
    const docs = await collection.find({ _id: { $in: objectIds } }).toArray();
    const docsById = new Map(docs.map((doc) => [String(doc._id), doc]));

    const transporter = await createEmailTransporter();
    let smtpVerifyError: string | null = null;

    if (!transporter) {
      smtpVerifyError = 'Email service is not configured (EMAIL_FROM / EMAIL_PASS missing).';
    } else if (typeof transporter.verify === 'function') {
      try {
        await transporter.verify();
      } catch (verifyErr: unknown) {
        smtpVerifyError =
          verifyErr instanceof Error
            ? `SMTP verification failed: ${verifyErr.message}`
            : 'SMTP verification failed.';
      }
    }

    let sentCount = 0;
    let failedCount = 0;
    const failures: FailureDetail[] = [];

    try {
      // Process in small chunks sequentially to respect Gmail SMTP concurrency & rate limits.
      for (let i = 0; i < normalizedIds.length; i += BATCH_SIZE) {
        const chunk = normalizedIds.slice(i, i + BATCH_SIZE);

        for (let j = 0; j < chunk.length; j++) {
          const id = chunk[j];
          const doc = docsById.get(id);

          if (!doc) {
            failedCount += 1;
            failures.push({ id, email: '', reason: 'Applicant record not found.' });
            continue;
          }

          const recipientEmail = typeof doc.email === 'string' ? doc.email.trim() : '';
          if (!recipientEmail) {
            failedCount += 1;
            failures.push({ id, email: '', reason: 'Applicant has no email address.' });
            continue;
          }

          if (smtpVerifyError || !transporter) {
            failedCount += 1;
            failures.push({
              id,
              email: recipientEmail,
              reason: smtpVerifyError || 'Email service unavailable.',
            });
            continue;
          }

          const applicantName =
            doc.fullName || (doc as IWinterSchoolRegistration & { name?: string }).name || '';
          const personalizedSubject = personalizeTemplate(trimmedSubject, applicantName);
          const personalizedBody = personalizeTemplate(trimmedBody, applicantName);

          const result = await sendBroadcastEmailDetailed(
            recipientEmail,
            personalizedSubject,
            personalizedBody,
            undefined,
            transporter
          );

          if (result.success) {
            sentCount += 1;
            await collection.updateOne(
              { _id: doc._id },
              {
                $set: {
                  lastEmailedAt: new Date(),
                  emailStatus: 'sent',
                },
              }
            );
          } else {
            failedCount += 1;
            failures.push({
              id,
              email: recipientEmail,
              reason: result.error || 'Failed to send email.',
            });
          }

          if (j < chunk.length - 1) {
            await sleep(EMAIL_DELAY_MS);
          }
        }

        if (i + BATCH_SIZE < normalizedIds.length) {
          await sleep(BATCH_PAUSE_MS);
        }
      }
    } finally {
      if (transporter && typeof transporter.close === 'function') {
        transporter.close();
      }
    }

    return NextResponse.json({
      success: true,
      sentCount,
      failedCount,
      failures,
    });
  } catch (error: unknown) {
    console.error('[Admin WinterSchool SendEmail] Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to send emails.';
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
