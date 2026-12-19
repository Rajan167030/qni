import {
  getWinterSchoolRegistrationIsOpen,
  setWinterSchoolRegistrationIsOpen,
} from "./winter-school-registration-settings";
import type { WinterSchoolDbLike } from "./winter-school-confirmation";

export interface WinterSchoolRegistrationStatusHandlerDeps {
  hasAdminSession: () => Promise<boolean>;
  getDb: () => Promise<WinterSchoolDbLike | null>;
}

export function createWinterSchoolRegistrationStatusHandlers(
  deps: WinterSchoolRegistrationStatusHandlerDeps,
) {
  return {
    GET: async (): Promise<Response> => {
      try {
        const db = await deps.getDb();
        if (!db) {
          return Response.json(
            { success: false, error: "Registration status is unavailable." },
            { status: 503, headers: { "Cache-Control": "no-store" } },
          );
        }

        const isOpen = await getWinterSchoolRegistrationIsOpen(db);
        return Response.json(
          { success: true, data: { isOpen } },
          { headers: { "Cache-Control": "no-store" } },
        );
      } catch (error) {
        console.error("[WinterSchool Status] Failed to read registration status:", error);
        return Response.json(
          { success: false, error: "Registration status is unavailable." },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }
    },

    PUT: async (request: Request): Promise<Response> => {
      try {
        if (!(await deps.hasAdminSession())) {
          return Response.json(
            { success: false, error: "Admin authentication required." },
            { status: 401 },
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json(
            { success: false, error: "Invalid request payload." },
            { status: 400 },
          );
        }

        if (
          !body ||
          typeof body !== "object" ||
          !("isOpen" in body) ||
          typeof body.isOpen !== "boolean"
        ) {
          return Response.json(
            { success: false, error: "A boolean isOpen value is required." },
            { status: 400 },
          );
        }

        const db = await deps.getDb();
        if (!db) {
          return Response.json(
            { success: false, error: "Registration status could not be saved." },
            { status: 503 },
          );
        }

        await setWinterSchoolRegistrationIsOpen(db, body.isOpen);
        return Response.json({ success: true, data: { isOpen: body.isOpen } });
      } catch (error) {
        console.error("[WinterSchool Status] Failed to update registration status:", error);
        return Response.json(
          { success: false, error: "Registration status could not be saved." },
          { status: 500 },
        );
      }
    },
  };
}
