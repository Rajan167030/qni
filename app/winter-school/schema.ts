import { z } from "zod";
import { ISO_COUNTRIES, ISO_COUNTRY_SET } from "./countries";

export { ISO_COUNTRIES };

export const WINTER_SCHOOL_SCHEMA_VERSION = 1;

export const ACADEMIC_STATUS_OPTIONS = [
  "Undergraduate",
  "Master's",
  "PhD",
  "Postdoctoral Researcher",
  "Industry Professional",
  "Other",
] as const;

export const EXPERIENCE_LEVEL_OPTIONS = [
  "Beginner",
  "Basic understanding",
  "Intermediate",
  "Advanced",
] as const;

export const TOOLS_OPTIONS = [
  "Python",
  "Qiskit",
  "PennyLane",
  "PyTorch/TensorFlow",
  "Other",
  "None",
] as const;

export const PRIMARY_INTEREST_OPTIONS = ["Q4AI", "AI4Q", "Both"] as const;

export const WINTERNSHIP_INTEREST_OPTIONS = ["Yes", "No"] as const;

export const HOW_DID_YOU_HEAR_OPTIONS = [
  "LinkedIn",
  "Instagram",
  "X (Twitter)",
  "WhatsApp / Telegram group",
  "Friend or colleague",
  "University / professor",
  "Email / newsletter",
  "Other",
] as const;

export const WINTERNSHIP_NOTE_TEXT =
  "The Research Winternship will provide selected participants with an opportunity to work on research projects under the guidance of relevant mentors. Participants of the QuantumXAI Winter School will receive priority consideration. Applications will also be open to individuals who have not attended the Winter School. Final selection will be conducted by the respective research mentors based on project requirements and applicant suitability.";

const FULL_NAME_REGEX = /^[\p{L}\p{M}][\p{L}\p{M}\s'.\-]{1,79}$/u;

/**
 * Normalizes optional social URLs by prepending https:// when no scheme is present.
 * Rejects non-http(s) schemes instead of silently rewriting them.
 */
export function normalizeOptionalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function parseHttpUrl(raw: string): URL | null {
  const normalized = normalizeOptionalUrl(raw);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isValidLinkedInUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const parsed = parseHttpUrl(trimmed);
  if (!parsed) return false;
  const host = parsed.hostname.toLowerCase();
  const validHost = host === "linkedin.com" || host.endsWith(".linkedin.com");
  if (!validHost) return false;
  return parsed.pathname.startsWith("/in/") && parsed.pathname.length > 4;
}

export function isValidGitHubUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const parsed = parseHttpUrl(trimmed);
  if (!parsed) return false;
  if (parsed.hostname.toLowerCase() !== "github.com") return false;
  const segments = parsed.pathname.split("/").filter(Boolean);
  return segments.length === 1;
}

export const winterSchoolRegistrationSchema = z
  .object({
    fullName: z
      .string({ required_error: "Full Name is required." })
      .trim()
      .min(2, "Full Name must be at least 2 characters.")
      .max(80, "Full Name must be at most 80 characters.")
      .regex(
        FULL_NAME_REGEX,
        "Full Name must start with a letter and use valid name characters.",
      ),
    email: z
      .string({ required_error: "Email is required." })
      .trim()
      .toLowerCase()
      .max(254, "Email must be at most 254 characters.")
      .email("Please enter a valid email address."),
    country: z
      .string({ required_error: "Country is required." })
      .trim()
      .refine((val) => ISO_COUNTRY_SET.has(val), {
        message: "Please select a valid country from the list.",
      }),
    institution: z
      .string({ required_error: "University / Institution is required." })
      .trim()
      .min(2, "University / Institution must be at least 2 characters.")
      .max(120, "University / Institution must be at most 120 characters."),
    academicStatus: z.enum(ACADEMIC_STATUS_OPTIONS, {
      errorMap: () => ({ message: "Please select your current academic status." }),
    }),
    academicStatusOther: z
      .string()
      .trim()
      .max(60, "Please keep this under 60 characters.")
      .optional()
      .default(""),
    fieldOfStudy: z
      .string({ required_error: "Field of Study / Major is required." })
      .trim()
      .min(2, "Field of Study / Major must be at least 2 characters.")
      .max(100, "Field of Study / Major must be at most 100 characters."),
    quantumExperience: z.enum(EXPERIENCE_LEVEL_OPTIONS, {
      errorMap: () => ({ message: "Please select your Quantum Computing experience." }),
    }),
    aiMlExperience: z.enum(EXPERIENCE_LEVEL_OPTIONS, {
      errorMap: () => ({ message: "Please select your AI/ML experience." }),
    }),
    tools: z
      .array(z.enum(TOOLS_OPTIONS), {
        required_error: "Select at least one language or tool.",
      })
      .min(1, "Select at least one language or tool (or choose None).")
      .refine((arr) => new Set(arr).size === arr.length, {
        message: "Duplicate tool selections are not allowed.",
      })
      .refine((arr) => !(arr.includes("None") && arr.length > 1), {
        message: "\"None\" cannot be combined with other tools.",
      }),
    toolsOther: z
      .string()
      .trim()
      .max(60, "Please keep this under 60 characters.")
      .optional()
      .default(""),
    primaryInterest: z.enum(PRIMARY_INTEREST_OPTIONS, {
      errorMap: () => ({ message: "Please select your primary area of interest." }),
    }),
    whyInterested: z
      .string({ required_error: "Please tell us why you are interested." })
      .trim()
      .min(50, "Please write at least 50 characters.")
      .max(1000, "Please keep this under 1000 characters."),
    hopesToGain: z
      .string({ required_error: "Please tell us what you hope to gain." })
      .trim()
      .min(30, "Please write at least 30 characters.")
      .max(1000, "Please keep this under 1000 characters."),
    winternshipInterest: z.enum(WINTERNSHIP_INTEREST_OPTIONS, {
      errorMap: () => ({ message: "Please select Yes or No for the Research Winternship." }),
    }),
    linkedinUrl: z
      .string()
      .trim()
      .max(300, "LinkedIn URL is too long.")
      .optional()
      .default("")
      .refine(isValidLinkedInUrl, {
        message: "Enter a valid LinkedIn profile URL (e.g. https://www.linkedin.com/in/username).",
      }),
    githubUrl: z
      .string()
      .trim()
      .max(300, "GitHub URL is too long.")
      .optional()
      .default("")
      .refine(isValidGitHubUrl, {
        message: "Enter a valid GitHub profile URL (e.g. https://github.com/username).",
      }),
    howDidYouHear: z.enum(HOW_DID_YOU_HEAR_OPTIONS, {
      errorMap: () => ({ message: "Please select how you heard about the program." }),
    }),
    howDidYouHearOther: z
      .string()
      .trim()
      .max(60, "Please keep this under 60 characters.")
      .optional()
      .default(""),
    additionalComments: z
      .string()
      .trim()
      .max(1000, "Additional comments must be at most 1000 characters.")
      .optional()
      .default(""),
    website: z
      .string()
      .max(200)
      .optional()
      .default(""),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.academicStatus === "Other") {
      const len = data.academicStatusOther.trim().length;
      if (len < 2 || len > 60) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["academicStatusOther"],
          message: "Please specify your academic status (2–60 characters).",
        });
      }
    }

    if (data.tools.includes("Other")) {
      const len = data.toolsOther.trim().length;
      if (len < 1 || len > 60) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["toolsOther"],
          message: "Please specify the other language or tool (1–60 characters).",
        });
      }
    }

    if (data.howDidYouHear === "Other") {
      const len = data.howDidYouHearOther.trim().length;
      if (len < 2 || len > 60) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["howDidYouHearOther"],
          message: "Please specify how you heard about us (2–60 characters).",
        });
      }
    }
  });

export type WinterSchoolRegistrationInput = z.input<typeof winterSchoolRegistrationSchema>;
export type WinterSchoolRegistrationData = z.output<typeof winterSchoolRegistrationSchema>;
