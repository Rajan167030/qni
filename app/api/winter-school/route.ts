import { after, NextResponse } from "next/server";
import { getMongoDbDatabase } from "@/lib/mongodb";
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
