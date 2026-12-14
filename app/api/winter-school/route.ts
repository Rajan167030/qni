import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { ObjectId, type Db } from "mongodb";
import { getMongoDbDatabase } from "@/lib/mongodb";
import {
  WINTER_SCHOOL_APPLICATION_STATUSES,
  type IWinterSchoolRegistration,
  type WinterSchoolApplicationStatus,
} from "@/lib/schemas";
import { hasAdminSession } from "@/lib/blog-auth";
import { sendWinterSchoolApplicationEmail } from "@/lib/email";
import {
  WINTER_SCHOOL_SCHEMA_VERSION,
  normalizeOptionalUrl,
  winterSchoolRegistrationSchema,
} from "@/app/winter-school/schema";

const COLLECTION_NAME = "winterSchoolRegistrations";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();
let indexInitPromise: Promise<void> | null = null;

function getHashedClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return createHash("sha256").update(rawIp).digest("hex");
}

function checkRateLimit(hashedIp: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();

  if (rateLimitStore.size > 1000) {
    for (const [key, bucket] of rateLimitStore.entries()) {
      if (bucket.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }

  const current = rateLimitStore.get(hashedIp);
  if (!current || current.resetAt <= now) {
    rateLimitStore.set(hashedIp, {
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

async function ensureWinterSchoolIndexes(db: Db): Promise<void> {
  if (!indexInitPromise) {
    const collection = db.collection<IWinterSchoolRegistration>(COLLECTION_NAME);
    indexInitPromise = Promise.all([
      collection.createIndex(
        { email: 1 },
        { unique: true, name: "uniq_winter_school_email" },
      ),
      collection.createIndex(
        { createdAt: -1 },
        { name: "idx_winter_school_created_at" },
      ),
    ])
      .then(() => undefined)
      .catch((error) => {
        indexInitPromise = null;
        throw error;
      });
  }
  return indexInitPromise;
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === 11000;
}

export async function POST(request: Request) {
  try {
    const hashedIp = getHashedClientIp(request);
    const rate = checkRateLimit(hashedIp);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many submission attempts. Please try again shortly.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 },
      );
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 },
      );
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
      return NextResponse.json(
        {
          success: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    // Silent reject for filled honeypot without hitting MongoDB
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json(
        {
          success: true,
          message:
            "Your application for QuantumXAI Winter School has been received.",
        },
        { status: 201 },
      );
    }

    const db = await getMongoDbDatabase();
    if (!db) {
      console.error("[WinterSchool API] MongoDB database unavailable.");
      return NextResponse.json(
        {
          success: false,
          error:
            "Registration service is temporarily unavailable. Please try again later.",
        },
        { status: 503 },
      );
    }

    await ensureWinterSchoolIndexes(db);

    const record: Omit<IWinterSchoolRegistration, "id"> = {
      schemaVersion: WINTER_SCHOOL_SCHEMA_VERSION,
      fullName: data.fullName,
      email: data.email,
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
      status: "Pending",
      createdAt: new Date(),
    };

    const collection =
      db.collection<Omit<IWinterSchoolRegistration, "id">>(COLLECTION_NAME);
    const result = await collection.insertOne(record);

    // Confirmation email to the applicant. The application is already saved,
    // so an email failure must not turn the response into an error.
    await sendWinterSchoolApplicationEmail(record.email, record.fullName, {
      institution: record.institution,
      primaryInterest: record.primaryInterest,
      winternshipInterest: record.winternshipInterest,
    }).catch((emailError) => {
      console.warn("[WinterSchool API] Confirmation email error:", emailError);
    });

    return NextResponse.json(
      {
        success: true,
        id: String(result.insertedId),
        message:
          "Your application for QuantumXAI Winter School has been received.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An application with this email address has already been submitted.",
        },
        { status: 409 },
      );
    }

    console.error("[WinterSchool API] Registration error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          "Unable to submit your application right now. Please try again later.",
      },
      { status: 500 },
    );
  }
}

// ─── Admin-only endpoints (used by /admin/winter-school) ───────────────

function unauthorized() {
  return NextResponse.json(
    { success: false, error: "Admin login required." },
    { status: 401 },
  );
}

function serviceUnavailable() {
  return NextResponse.json(
    { success: false, error: "Database unavailable." },
    { status: 503 },
  );
}

export async function GET() {
  if (!(await hasAdminSession())) return unauthorized();
  try {
    const db = await getMongoDbDatabase();
    if (!db) return serviceUnavailable();
    const docs = await db
      .collection(COLLECTION_NAME)
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    const data = docs.map(({ _id, ...rest }) => ({
      ...rest,
      id: String(_id),
      status: (rest.status as WinterSchoolApplicationStatus) || "Pending",
    }));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[WinterSchool API] Fetch error:", error);
    return NextResponse.json(
      { success: false, error: "Could not load applications." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!(await hasAdminSession())) return unauthorized();
  try {
    const body = (await request.json().catch(() => null)) as
      | { id?: unknown; status?: unknown }
      | null;
    const id = typeof body?.id === "string" ? body.id : "";
    const status = body?.status as WinterSchoolApplicationStatus;
    if (
      !ObjectId.isValid(id) ||
      !WINTER_SCHOOL_APPLICATION_STATUSES.includes(status)
    ) {
      return NextResponse.json(
        { success: false, error: "Missing or invalid id/status." },
        { status: 400 },
      );
    }
    const db = await getMongoDbDatabase();
    if (!db) return serviceUnavailable();
    const result = await db
      .collection(COLLECTION_NAME)
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } },
      );
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, error: "Application not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[WinterSchool API] Update error:", error);
    return NextResponse.json(
      { success: false, error: "Could not update application." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await hasAdminSession())) return unauthorized();
  try {
    const id = new URL(request.url).searchParams.get("id") || "";
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Missing or invalid id." },
        { status: 400 },
      );
    }
    const db = await getMongoDbDatabase();
    if (!db) return serviceUnavailable();
    await db.collection(COLLECTION_NAME).deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[WinterSchool API] Delete error:", error);
    return NextResponse.json(
      { success: false, error: "Could not delete application." },
      { status: 500 },
    );
  }
}
