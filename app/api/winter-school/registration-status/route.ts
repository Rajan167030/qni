import { hasAdminSession } from "@/lib/blog-auth";
import { getMongoDbDatabase } from "@/lib/mongodb";
import { createWinterSchoolRegistrationStatusHandlers } from "@/lib/winter-school-registration-status";

export const dynamic = "force-dynamic";

const handlers = createWinterSchoolRegistrationStatusHandlers({
  hasAdminSession,
  getDb: getMongoDbDatabase,
});

export const GET = handlers.GET;
export const PUT = handlers.PUT;
