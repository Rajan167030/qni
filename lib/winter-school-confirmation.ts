import { ObjectId } from "mongodb";
import { sendWinterSchoolConfirmationEmail } from "./email";
import type { IWinterSchoolRegistration } from "./schemas";

export const WINTER_SCHOOL_COLLECTION = "winterSchoolRegistrations";
const MAX_ERROR_LENGTH = 500;

export interface WinterSchoolCollectionLike {
  findOne(
    filter: Record<string, unknown>,
    options?: Record<string, unknown>,
  ): Promise<(IWinterSchoolRegistration & { _id?: unknown }) | null>;
  insertOne(
    doc: Omit<IWinterSchoolRegistration, "id">,
  ): Promise<{ insertedId: unknown }>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
    options?: { upsert?: boolean },
  ): Promise<{ matchedCount?: number; modifiedCount?: number }>;
  createIndex(
    indexSpec: Record<string, 1 | -1>,
    options?: Record<string, unknown>,
  ): Promise<unknown>;
}

export interface WinterSchoolDbLike {
  collection(name: string): WinterSchoolCollectionLike;
}

export type ConfirmationEmailSender = (
  to: string,
  name: string,
) => Promise<{ success: boolean; error?: string }>;

export interface ConfirmationDispatchResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

function buildIdFilter(registrationId: string): Record<string, unknown> {
  if (ObjectId.isValid(registrationId)) {
    return { _id: new ObjectId(registrationId) };
  }
  return { _id: registrationId };
}

function formatSafeErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unknown email delivery error";
  const compact = raw.replace(/\s+/g, " ").trim() || "Unknown email delivery error";
  return compact.length > MAX_ERROR_LENGTH
    ? `${compact.slice(0, MAX_ERROR_LENGTH - 3)}...`
    : compact;
}

/**
 * Sends the Winter School confirmation email for a saved registration once,
 * updating confirmationEmailSent / confirmationEmailSentAt / confirmationEmailError.
 * Never throws; intended to run out-of-band after the HTTP response.
 */
export async function dispatchWinterSchoolConfirmationEmail(params: {
  db: WinterSchoolDbLike;
  registrationId: string;
  sendEmail?: ConfirmationEmailSender;
}): Promise<ConfirmationDispatchResult> {
  const { db, registrationId, sendEmail = sendWinterSchoolConfirmationEmail } =
    params;
  const collection = db.collection(WINTER_SCHOOL_COLLECTION);
  const idFilter = buildIdFilter(registrationId);

  try {
    const doc = await collection.findOne(idFilter);
    if (!doc) {
      console.warn(
        `[WinterSchool Email] Registration ${registrationId} not found; skipping confirmation email.`,
      );
      return {
        sent: false,
        skipped: true,
        reason: "Registration not found",
      };
    }

    if (doc.confirmationEmailSent === true) {
      return {
        sent: false,
        skipped: true,
        reason: "Confirmation email already sent",
      };
    }

    const normalizedEmail =
      typeof doc.email === "string" ? doc.email.trim().toLowerCase() : "";
    const applicantName =
      typeof doc.fullName === "string" ? doc.fullName.trim() : "";

    if (!normalizedEmail) {
      const errorMessage = "Applicant email address is missing.";
      console.error(
        `[WinterSchool Email] Failed to send confirmation email for registration ${registrationId}: ${errorMessage}`,
      );
      await collection.updateOne(idFilter, {
        $set: {
          confirmationEmailSent: false,
          confirmationEmailError: errorMessage,
        },
      });
      return { sent: false, error: errorMessage };
    }

    const result = await sendEmail(normalizedEmail, applicantName);
    if (result?.success) {
      const sentAt = new Date();
      await collection.updateOne(
        {
          ...idFilter,
          confirmationEmailSent: { $ne: true },
        },
        {
          $set: {
            confirmationEmailSent: true,
            confirmationEmailSentAt: sentAt,
          },
          $unset: {
            confirmationEmailError: "",
          },
        },
      );
      return { sent: true };
    }

    const errorMessage = formatSafeErrorMessage(
      result?.error || "Email service failed to send confirmation.",
    );
    console.error(
      `[WinterSchool Email] Failed to send confirmation email for registration ${registrationId}: ${errorMessage}`,
    );
    await collection.updateOne(idFilter, {
      $set: {
        confirmationEmailSent: false,
        confirmationEmailError: errorMessage,
      },
    });
    return { sent: false, error: errorMessage };
  } catch (error: unknown) {
    const errorMessage = formatSafeErrorMessage(error);
    console.error(
      `[WinterSchool Email] Failed to send confirmation email for registration ${registrationId}: ${errorMessage}`,
    );
    try {
      await collection.updateOne(idFilter, {
        $set: {
          confirmationEmailSent: false,
          confirmationEmailError: errorMessage,
        },
      });
    } catch (updateError: unknown) {
      console.error(
        `[WinterSchool Email] Failed to record email error for registration ${registrationId}:`,
        formatSafeErrorMessage(updateError),
      );
    }
    return { sent: false, error: errorMessage };
  }
}
