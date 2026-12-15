import { ObjectId } from 'mongodb';
import { sendWinterSchoolConfirmationEmail } from './email';
import {
  WINTER_SCHOOL_COLLECTION,
  type ConfirmationEmailSender,
} from './winter-school-confirmation';

const BATCH_SIZE = 20;
const EMAIL_DELAY_MS = 400;
const REGISTRATION_GRACE_PERIOD_MS = 5 * 60 * 1000;
const RETRY_LOCK_MS = 2 * 60 * 1000;
const INELIGIBLE_STATUS_PATTERN = /^\s*(cancelled|canceled|waitlisted)\s*$/i;

interface RetryRegistration extends Record<string, unknown> {
  _id: unknown;
  email?: unknown;
  fullName?: unknown;
  name?: unknown;
}

interface RetryCursor<T> {
  sort(sort: Record<string, 1 | -1>): RetryCursor<T>;
  limit(limit: number): RetryCursor<T>;
  toArray(): Promise<T[]>;
}

interface RetryCollection {
  find(filter: Record<string, unknown>): RetryCursor<RetryRegistration>;
  countDocuments(filter: Record<string, unknown>): Promise<number>;
  findOneAndUpdate(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
    options: Record<string, unknown>
  ): Promise<RetryRegistration | null>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>
  ): Promise<unknown>;
}

export interface WinterSchoolRetryDbLike {
  collection(name: string): RetryCollection;
}

export interface WinterSchoolRetryRouteDependencies {
  hasAdminSession: () => Promise<boolean>;
  getDb: () => Promise<WinterSchoolRetryDbLike | null>;
  sendEmail?: ConfirmationEmailSender;
  now?: () => Date;
  delay?: (ms: number) => Promise<void>;
}

function buildEligibleFilter(now: Date, afterId?: unknown) {
  const cutoff = new Date(now.getTime() - REGISTRATION_GRACE_PERIOD_MS);
  const conditions: Record<string, unknown>[] = [
    {
      $or: [
        { createdAt: { $lte: cutoff } },
        { createdAt: { $lte: cutoff.toISOString() } },
        { createdAt: { $exists: false } },
        { createdAt: null },
      ],
    },
    { status: { $nin: [INELIGIBLE_STATUS_PATTERN] } },
  ];

  if (afterId !== undefined) {
    conditions.push({ _id: { $gt: afterId } });
  }

  return {
    confirmationEmailSent: { $ne: true },
    $and: conditions,
  };
}

function safeEmailError(error: unknown): {
  message: string;
  rateLimited: boolean;
} {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';

  if (/rate.?limit|throttl|quota|too many|429|\b421\b|4\.7\.\d+/i.test(raw)) {
    return {
      message: 'Email provider rate limit reached. Try again later.',
      rateLimited: true,
    };
  }
  if (/not configured|email_from|email_pass/i.test(raw)) {
    return { message: 'Email service is not configured.', rateLimited: false };
  }
  if (/missing recipient|recipient email address is required/i.test(raw)) {
    return { message: 'Applicant email address is missing.', rateLimited: false };
  }
  if (/invalid.*(?:recipient|address|email)|bad recipient/i.test(raw)) {
    return { message: 'Applicant email address is invalid.', rateLimited: false };
  }
  if (/timeout|timed out|econn|connection|socket/i.test(raw)) {
    return {
      message: 'Email service is temporarily unavailable.',
      rateLimited: false,
    };
  }

  return {
    message: 'Confirmation email delivery failed.',
    rateLimited: false,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function registrationId(id: unknown): string {
  return id instanceof ObjectId ? id.toHexString() : String(id);
}

export async function processWinterSchoolConfirmationRetry(params: {
  db: WinterSchoolRetryDbLike;
  dryRun: boolean;
  afterId?: unknown;
  now?: () => Date;
  sendEmail?: ConfirmationEmailSender;
  delay?: (ms: number) => Promise<void>;
}): Promise<Response> {
  const {
    db,
    dryRun,
    afterId,
    now = () => new Date(),
    sendEmail,
    delay = sleep,
  } = params;
  const collection = db.collection(WINTER_SCHOOL_COLLECTION);
  const initialTime = now();

  if (dryRun) {
    const eligible = await collection.countDocuments(
      buildEligibleFilter(initialTime)
    );
    return Response.json({ eligible });
  }

  const candidateFilter = buildEligibleFilter(initialTime, afterId);
  const lockableFilter = {
    ...candidateFilter,
    $and: [
      ...(candidateFilter.$and as Record<string, unknown>[]),
      {
        $or: [
          { emailRetryLockedUntil: { $exists: false } },
          { emailRetryLockedUntil: { $lt: initialTime } },
        ],
      },
    ],
  };
  const candidates = await collection
    .find(lockableFilter)
    .sort({ _id: 1 })
    .limit(BATCH_SIZE)
    .toArray();

  let attempted = 0;
  let succeeded = 0;
  let failed = 0;
  let lastProcessedId: string | null = null;
  const errors: Array<{
    registrationId: string;
    email: string;
    error: string;
  }> = [];
  let rateLimited = false;

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    lastProcessedId = registrationId(candidate._id);
    const lockTime = now();
    const lockUntil = new Date(lockTime.getTime() + RETRY_LOCK_MS);
    const claimFilter = {
      _id: candidate._id,
      confirmationEmailSent: { $ne: true },
      $and: [
        ...(buildEligibleFilter(lockTime).$and as Record<string, unknown>[]),
        {
          $or: [
            { emailRetryLockedUntil: { $exists: false } },
            { emailRetryLockedUntil: { $lt: lockTime } },
          ],
        },
      ],
    };

    let claimed: RetryRegistration | null = null;
    try {
      claimed = await collection.findOneAndUpdate(
        claimFilter,
        { $set: { emailRetryLockedUntil: lockUntil } },
        { returnDocument: 'after' }
      );
    } catch (error: unknown) {
      attempted += 1;
      failed += 1;
      const safeError = safeEmailError(error);
      errors.push({
        registrationId: registrationId(candidate._id),
        email: '',
        error: safeError.message,
      });
      continue;
    }

    if (!claimed) {
      continue;
    }

    attempted += 1;
    const email =
      typeof claimed.email === 'string' ? claimed.email.trim().toLowerCase() : '';

    try {
      if (!email) {
        throw new Error('missing recipient');
      }

      const result = await (sendEmail ?? sendWinterSchoolConfirmationEmail)(
        email,
        typeof claimed.fullName === 'string'
          ? claimed.fullName
          : typeof claimed.name === 'string'
            ? claimed.name
            : ''
      );
      if (!result?.success) {
        throw new Error(result?.error || 'delivery failed');
      }

      // If the process crashes after SMTP delivery but before this write, the
      // lease expires and that registration may be sent again on a later run.
      await collection.updateOne(
        { _id: claimed._id, emailRetryLockedUntil: lockUntil },
        {
          $set: { confirmationEmailSent: true, confirmationEmailSentAt: now() },
          $unset: {
            emailRetryLockedUntil: '',
            lastEmailError: '',
            confirmationEmailError: '',
          },
        }
      );
      succeeded += 1;
    } catch (error: unknown) {
      failed += 1;
      const safeError = safeEmailError(error);
      try {
        await collection.updateOne(
          { _id: claimed._id, emailRetryLockedUntil: lockUntil },
          {
            $set: { lastEmailError: safeError.message },
            $unset: { emailRetryLockedUntil: '' },
          }
        );
      } catch {
        console.error(
          `[WinterSchool Retry] Could not record retry failure for registration ${registrationId(claimed._id)}.`
        );
      }

      errors.push({
        registrationId: registrationId(claimed._id),
        email,
        error: safeError.message,
      });
      if (safeError.rateLimited) {
        rateLimited = true;
        break;
      }
    }

    if (index < candidates.length - 1 && !rateLimited) {
      await delay(EMAIL_DELAY_MS);
    }
  }

  const remainingFilter = buildEligibleFilter(
    now(),
    lastProcessedId ? new ObjectId(lastProcessedId) : afterId
  );
  const remaining = await collection.countDocuments(remainingFilter);

  // Continue past failed rows so a later batch does not resend them immediately.
  return Response.json({
    attempted,
    succeeded,
    failed,
    remaining,
    errors: errors.slice(0, 50),
    lastProcessedId,
  });
}

export function createWinterSchoolRetryPostHandler(
  dependencies: WinterSchoolRetryRouteDependencies
) {
  return async function POST(request: Request): Promise<Response> {
    if (!(await dependencies.hasAdminSession())) {
      return Response.json(
        { success: false, message: 'Admin authentication required.' },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return Response.json(
        { success: false, message: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }

    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return Response.json(
        { success: false, message: 'Invalid request payload.' },
        { status: 400 }
      );
    }

    const body = rawBody as { dryRun?: unknown; afterId?: unknown };
    if (body.dryRun !== undefined && typeof body.dryRun !== 'boolean') {
      return Response.json(
        { success: false, message: 'dryRun must be a boolean.' },
        { status: 400 }
      );
    }

    let afterId: ObjectId | undefined;
    if (body.afterId !== undefined && body.afterId !== null) {
      if (typeof body.afterId !== 'string' || !ObjectId.isValid(body.afterId)) {
        return Response.json(
          { success: false, message: 'Invalid retry cursor.' },
          { status: 400 }
        );
      }
      afterId = new ObjectId(body.afterId);
    }

    try {
      const db = await dependencies.getDb();
      if (!db) {
        return Response.json(
          { success: false, message: 'MongoDB not configured or unavailable.' },
          { status: 503 }
        );
      }

      return await processWinterSchoolConfirmationRetry({
        db,
        dryRun: body.dryRun === true,
        afterId,
        sendEmail: dependencies.sendEmail,
        now: dependencies.now,
        delay: dependencies.delay,
      });
    } catch (error: unknown) {
      console.error(
        '[Admin WinterSchool Retry] Request failed:',
        error instanceof Error ? error.name : 'Unknown error'
      );
      return Response.json(
        { success: false, message: 'Unable to process confirmation email retries.' },
        { status: 500 }
      );
    }
  };
}
