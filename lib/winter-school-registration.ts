import { createHash } from "node:crypto";
import {
  WINTER_SCHOOL_SCHEMA_VERSION,
  normalizeOptionalUrl,
  winterSchoolRegistrationSchema,
} from "../app/winter-school/schema";
import type { IWinterSchoolRegistration } from "./schemas";
import {
  WINTER_SCHOOL_COLLECTION,
  dispatchWinterSchoolConfirmationEmail,
  type ConfirmationEmailSender,
  type WinterSchoolDbLike,
} from "./winter-school-confirmation";
import { getWinterSchoolRegistrationIsOpen } from "./winter-school-registration-settings";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const defaultRateLimitStore = new Map<string, RateLimitBucket>();
const initializedDbs = new WeakSet<object>();
const pendingIndexInits = new WeakMap<object, Promise<void>>();

function getHashedClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return createHash("sha256").update(rawIp).digest("hex");
}

function checkRateLimit(
  store: Map<string, RateLimitBucket>,
  hashedIp: string,
): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();

  if (store.size > 1000) {
    for (const [key, bucket] of store.entries()) {
      if (bucket.resetAt <= now) {
        store.delete(key);
      }
    }
  }

  const current = store.get(hashedIp);
  if (!current || current.resetAt <= now) {
    store.set(hashedIp, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((current.resetAt - now) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

async function ensureWinterSchoolIndexes(db: WinterSchoolDbLike): Promise<void> {
  if (initializedDbs.has(db)) {
    return;
  }

  let inFlight = pendingIndexInits.get(db);
  if (!inFlight) {
    const collection = db.collection(WINTER_SCHOOL_COLLECTION);
    inFlight = Promise.all([
      collection.createIndex(
        { email: 1 },
        { unique: true, name: "uniq_winter_school_email" },
      ),
      collection.createIndex(
        { createdAt: -1 },
        { name: "idx_winter_school_created_at" },
      ),
    ])
      .then(() => {
        initializedDbs.add(db);
        pendingIndexInits.delete(db);
      })
      .catch((error) => {
        pendingIndexInits.delete(db);
        throw error;
      });
    pendingIndexInits.set(db, inFlight);
  }

  return inFlight;
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === 11000;
}

export interface WinterSchoolRegistrationResult {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

export interface WinterSchoolHandlerDeps {
  getDb: () => Promise<WinterSchoolDbLike | null>;
  getRegistrationIsOpen?: (db: WinterSchoolDbLike) => Promise<boolean>;
  scheduleEmail?: (task: () => Promise<unknown>) => void;
  sendEmail?: ConfirmationEmailSender;
  rateLimitStore?: Map<string, RateLimitBucket>;
}

export async function submitWinterSchoolRegistration(
  request: Request,
  deps: WinterSchoolHandlerDeps,
): Promise<WinterSchoolRegistrationResult> {
  const store = deps.rateLimitStore ?? defaultRateLimitStore;

  try {
    const hashedIp = getHashedClientIp(request);
    const rate = checkRateLimit(store, hashedIp);
    if (!rate.allowed) {
      return {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
        body: {
          success: false,
          error: "Too many submission attempts. Please try again shortly.",
        },
      };
    }

    let db: WinterSchoolDbLike | null;
    try {
      db = await deps.getDb();
    } catch (error) {
      console.error("[WinterSchool API] Could not load registration status:", error);
      return {
        status: 503,
        body: {
          success: false,
          error: "Registration status is temporarily unavailable. Please try again later.",
        },
      };
    }

    if (!db) {
      console.error("[WinterSchool API] MongoDB database unavailable.");
      return {
        status: 503,
        body: {
          success: false,
          error: "Registration status is temporarily unavailable. Please try again later.",
        },
      };
    }

    let isOpen: boolean;
    try {
      isOpen = await (deps.getRegistrationIsOpen ?? getWinterSchoolRegistrationIsOpen)(db);
    } catch (error) {
      console.error("[WinterSchool API] Could not verify registration status:", error);
      return {
        status: 503,
        body: {
          success: false,
          error: "Registration status is temporarily unavailable. Please try again later.",
        },
      };
    }

    if (!isOpen) {
      return {
        status: 403,
        body: {
          success: false,
          error: "Applications for the QuantumXAI Winter School are closed.",
        },
      };
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return {
        status: 400,
        body: { success: false, error: "Invalid request payload." },
      };
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return {
        status: 400,
        body: { success: false, error: "Invalid request payload." },
      };
    }

    const parsed = winterSchoolRegistrationSchema.safeParse(rawBody);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return {
        status: 400,
        body: {
          success: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors,
        },
      };
    }

    const data = parsed.data;

    // Silent reject for filled honeypot without saving an application or sending email.
    if (data.website && data.website.trim().length > 0) {
      return {
        status: 201,
        body: {
          success: true,
          message:
            "Your application for QuantumXAI Winter School has been received.",
        },
      };
    }

    await ensureWinterSchoolIndexes(db);

    const normalizedEmail = data.email.trim().toLowerCase();
    const collection = db.collection(WINTER_SCHOOL_COLLECTION);

    const existing = await collection.findOne(
      { email: normalizedEmail },
      { projection: { _id: 1 } },
    );
    if (existing) {
      return {
        status: 409,
        body: {
          success: false,
          error:
            "An application with this email address has already been submitted.",
        },
      };
    }

    const record: Omit<IWinterSchoolRegistration, "id"> = {
      schemaVersion: WINTER_SCHOOL_SCHEMA_VERSION,
      fullName: data.fullName,
      email: normalizedEmail,
      country: data.country,
      institution: data.institution,
      academicStatus: data.academicStatus,
      academicStatusOther:
        data.academicStatus === "Other" ? data.academicStatusOther : "",
      fieldOfStudy: data.fieldOfStudy,
      quantumExperience: data.quantumExperience,
      aiMlExperience: data.aiMlExperience,
      tools: data.tools,
      toolsOther: data.tools.includes("Other") ? data.toolsOther : "",
      primaryInterest: data.primaryInterest,
      whyInterested: data.whyInterested,
      hopesToGain: data.hopesToGain,
      winternshipInterest: data.winternshipInterest,
      linkedinUrl: data.linkedinUrl
        ? normalizeOptionalUrl(data.linkedinUrl)
        : "",
      githubUrl: data.githubUrl ? normalizeOptionalUrl(data.githubUrl) : "",
      howDidYouHear: data.howDidYouHear,
      howDidYouHearOther:
        data.howDidYouHear === "Other" ? data.howDidYouHearOther : "",
      additionalComments: data.additionalComments,
      createdAt: new Date(),
      confirmationEmailSent: false,
      confirmationEmailSentAt: null,
    };

    const result = await collection.insertOne(record);
    const registrationId = String(result.insertedId);

    const emailTask = () =>
      dispatchWinterSchoolConfirmationEmail({
        db,
        registrationId,
        sendEmail: deps.sendEmail,
      });

    try {
      if (deps.scheduleEmail) {
        deps.scheduleEmail(emailTask);
      } else {
        void emailTask();
      }
    } catch (scheduleError: unknown) {
      console.error(
        `[WinterSchool Email] Failed to schedule confirmation email for registration ${registrationId}:`,
        scheduleError instanceof Error
          ? scheduleError.message
          : String(scheduleError),
      );
    }

    return {
      status: 201,
      body: {
        success: true,
        id: registrationId,
        message:
          "Your application for QuantumXAI Winter School has been received.",
      },
    };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return {
        status: 409,
        body: {
          success: false,
          error:
            "An application with this email address has already been submitted.",
        },
      };
    }

    console.error("[WinterSchool API] Registration error:", error);
    return {
      status: 500,
      body: {
        success: false,
        error:
          "Unable to submit your application right now. Please try again later.",
      },
    };
  }
}
