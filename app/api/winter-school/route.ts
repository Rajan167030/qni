import { after, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getMongoDbDatabase } from "@/lib/mongodb";
import {
  WINTER_SCHOOL_APPLICATION_STATUSES,
  type WinterSchoolApplicationStatus,
} from "@/lib/schemas";
import { hasAdminSession } from "@/lib/blog-auth";
import { WINTER_SCHOOL_COLLECTION } from "@/lib/winter-school-confirmation";
import { submitWinterSchoolRegistration } from "@/lib/winter-school-registration";

function scheduleAfterResponse(task: () => Promise<unknown>) {
  const runSafely = () =>
    Promise.resolve()
      .then(task)
      .catch((error: unknown) => {
        console.error(
          "[WinterSchool Email] Unexpected background dispatch error:",
          error instanceof Error ? error.message : String(error),
        );
      });

  try {
    after(runSafely);
  } catch {
    void runSafely();
  }
}

export async function POST(request: Request) {
  const result = await submitWinterSchoolRegistration(request, {
    getDb: () => getMongoDbDatabase(),
    scheduleEmail: scheduleAfterResponse,
  });

  return NextResponse.json(result.body, {
    status: result.status,
    headers: result.headers,
  });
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
      .collection(WINTER_SCHOOL_COLLECTION)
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
      .collection(WINTER_SCHOOL_COLLECTION)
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
    await db
      .collection(WINTER_SCHOOL_COLLECTION)
      .deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[WinterSchool API] Delete error:", error);
    return NextResponse.json(
      { success: false, error: "Could not delete application." },
      { status: 500 },
    );
  }
}
