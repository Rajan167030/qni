import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import {
  buildWinterSchoolConfirmationEmail,
  escapeHtml,
  sendWinterSchoolConfirmationEmail,
  type EmailTransporter,
} from "../lib/email";
import { WINTER_SCHOOL_SOCIAL_LINKS } from "../lib/qng-social-links";
import {
  WINTER_SCHOOL_COLLECTION,
  dispatchWinterSchoolConfirmationEmail,
  type WinterSchoolCollectionLike,
  type WinterSchoolDbLike,
} from "../lib/winter-school-confirmation";
import { submitWinterSchoolRegistration } from "../lib/winter-school-registration";

interface StoredDoc {
  _id: ObjectId;
  [key: string]: unknown;
}

function createInMemoryDb(): {
  db: WinterSchoolDbLike;
  docs: StoredDoc[];
} {
  const docs: StoredDoc[] = [];

  const matchesFilter = (doc: StoredDoc, filter: Record<string, unknown>) => {
    return Object.entries(filter).every(([key, value]) => {
      if (
        value &&
        typeof value === "object" &&
        "$ne" in (value as Record<string, unknown>)
      ) {
        return doc[key] !== (value as { $ne: unknown }).$ne;
      }
      if (key === "_id" && value instanceof ObjectId) {
        return doc._id.equals(value);
      }
      return doc[key] === value;
    });
  };

  const collection: WinterSchoolCollectionLike = {
    async findOne(filter) {
      const found = docs.find((d) => matchesFilter(d, filter));
      return found ? ({ ...found } as never) : null;
    },
    async insertOne(doc) {
      const duplicate = docs.find((d) => d.email === doc.email);
      if (duplicate) {
        const err = new Error("E11000 duplicate key error") as Error & {
          code: number;
        };
        err.code = 11000;
        throw err;
      }
      const insertedId = new ObjectId();
      docs.push({ _id: insertedId, ...doc });
      return { insertedId };
    },
    async updateOne(filter, update) {
      const doc = docs.find((d) => matchesFilter(d, filter));
      if (!doc) {
        return { matchedCount: 0, modifiedCount: 0 };
      }
      const setFields = (update.$set ?? {}) as Record<string, unknown>;
      Object.assign(doc, setFields);

      const unsetFields = (update.$unset ?? {}) as Record<string, unknown>;
      for (const key of Object.keys(unsetFields)) {
        delete doc[key];
      }
      return { matchedCount: 1, modifiedCount: 1 };
    },
    async createIndex() {
      return "ok";
    },
  };

  return {
    docs,
    db: {
      collection(name) {
        assert.equal(name, WINTER_SCHOOL_COLLECTION);
        return collection;
      },
    },
  };
}

function makeValidPayload(overrides: Record<string, unknown> = {}) {
  return {
    fullName: "Alice O'Connor",
    email: "  Alice.Example@Test.COM  ",
    country: "India",
    institution: "Quantum Institute of Technology",
    academicStatus: "Undergraduate",
    academicStatusOther: "",
    fieldOfStudy: "Computer Science",
    quantumExperience: "Beginner",
    aiMlExperience: "Intermediate",
    tools: ["Python", "Qiskit"],
    toolsOther: "",
    primaryInterest: "Both",
    whyInterested:
      "I want to build strong foundations in quantum machine learning and reproducibility.",
    hopesToGain:
      "Hands-on experience benchmarking variational circuits against classical baselines.",
    winternshipInterest: "Yes",
    linkedinUrl: "https://www.linkedin.com/in/alice-oconnor",
    githubUrl: "https://github.com/alice-oconnor",
    howDidYouHear: "LinkedIn",
    howDidYouHearOther: "",
    additionalComments: "",
    website: "",
    ...overrides,
  };
}

function makeRequest(body: Record<string, unknown>, ip = "203.0.113.10") {
  return new Request("http://localhost:3000/api/winter-school", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("Winter School confirmation email", () => {
  it("sends confirmation email non-blockingly after DB save and updates tracking fields", async () => {
    const { db, docs } = createInMemoryDb();
    const pendingTasks: Array<Promise<unknown>> = [];
    const sentCalls: Array<{ to: string; name: string }> = [];

    let resolveEmail!: () => void;
    const emailGate = new Promise<void>((resolve) => {
      resolveEmail = resolve;
    });

    const result = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload()),
      {
        getDb: async () => db,
        rateLimitStore: new Map(),
        scheduleEmail: (task) => {
          pendingTasks.push(task());
        },
        sendEmail: async (to, name) => {
          await emailGate;
          sentCalls.push({ to, name });
          return { success: true };
        },
      },
    );

    // Response succeeds immediately before email finishes
    assert.equal(result.status, 201);
    assert.equal(result.body.success, true);
    assert.equal(sentCalls.length, 0);
    assert.equal(docs.length, 1);
    assert.equal(docs[0].confirmationEmailSent, false);

    // Let background email task finish
    resolveEmail();
    await Promise.all(pendingTasks);

    assert.equal(sentCalls.length, 1);
    assert.equal(sentCalls[0].to, "alice.example@test.com");
    assert.equal(sentCalls[0].name, "Alice O'Connor");
    assert.equal(docs[0].confirmationEmailSent, true);
    assert.ok(docs[0].confirmationEmailSentAt instanceof Date);
    assert.equal(docs[0].confirmationEmailError, undefined);
  });

  it("keeps registration successful (201) and leaves confirmationEmailSent false when email sending throws", async () => {
    const { db, docs } = createInMemoryDb();
    const pendingTasks: Array<Promise<unknown>> = [];

    const result = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload({ email: "fail-case@example.com" })),
      {
        getDb: async () => db,
        rateLimitStore: new Map(),
        scheduleEmail: (task) => {
          pendingTasks.push(task());
        },
        sendEmail: async () => {
          throw new Error("SMTP connection refused");
        },
      },
    );

    assert.equal(result.status, 201);
    assert.equal(result.body.success, true);

    await Promise.all(pendingTasks);

    assert.equal(docs.length, 1);
    assert.equal(docs[0].confirmationEmailSent, false);
    assert.equal(docs[0].confirmationEmailSentAt, null);
    assert.equal(docs[0].confirmationEmailError, "SMTP connection refused");
  });

  it("handles missing SMTP credentials gracefully without marking confirmationEmailSent true", async () => {
    const { db, docs } = createInMemoryDb();
    const pendingTasks: Array<Promise<unknown>> = [];

    const result = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload({ email: "no-smtp@example.com" })),
      {
        getDb: async () => db,
        rateLimitStore: new Map(),
        scheduleEmail: (task) => {
          pendingTasks.push(task());
        },
        sendEmail: (to, name) =>
          sendWinterSchoolConfirmationEmail(to, name, { transporter: null }),
      },
    );

    assert.equal(result.status, 201);
    await Promise.all(pendingTasks);

    assert.equal(docs[0].confirmationEmailSent, false);
    assert.match(
      String(docs[0].confirmationEmailError),
      /EMAIL_FROM|not configured/i,
    );
  });

  it("prevents duplicate registration and never sends a second confirmation email", async () => {
    const { db, docs } = createInMemoryDb();
    const pendingTasks: Array<Promise<unknown>> = [];
    const rateLimitStore = new Map();
    let sendCount = 0;

    const sendEmail = async () => {
      sendCount += 1;
      return { success: true };
    };

    const first = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload({ email: "Dup@Example.com" })),
      {
        getDb: async () => db,
        rateLimitStore,
        scheduleEmail: (task) => {
          pendingTasks.push(task());
        },
        sendEmail,
      },
    );

    assert.equal(first.status, 201);
    await Promise.all(pendingTasks);
    assert.equal(sendCount, 1);

    // Second submission with same email (different casing & whitespace)
    const second = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload({ email: "  dup@example.com " })),
      {
        getDb: async () => db,
        rateLimitStore,
        scheduleEmail: (task) => {
          pendingTasks.push(task());
        },
        sendEmail,
      },
    );

    assert.equal(second.status, 409);
    assert.equal(second.body.success, false);
    assert.equal(docs.length, 1);
    assert.equal(sendCount, 1);

    // Direct idempotency check on dispatchWinterSchoolConfirmationEmail
    const retryResult = await dispatchWinterSchoolConfirmationEmail({
      db,
      registrationId: String(docs[0]._id),
      sendEmail,
    });
    assert.equal(retryResult.sent, false);
    assert.equal(retryResult.skipped, true);
    assert.equal(sendCount, 1);
  });

  it("escapes HTML characters in applicant name, loops over social links, and normalizes email", async () => {
    const maliciousName = `<script>alert("xss")</script> & 'Bob'`;
    const { subject, html, text } = buildWinterSchoolConfirmationEmail({
      name: maliciousName,
    });

    assert.match(subject, /application was received/i);
    assert.ok(!html.includes("<script>"));
    assert.ok(
      html.includes(
        "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#039;Bob&#039;",
      ),
    );
    assert.match(html, /<table role="presentation"/);
    assert.match(html, /online/i);
    assert.match(text, /online/i);
    assert.doesNotMatch(html, /\b(fee|fees|deadline|mentor|mentors)\b/i);
    assert.doesNotMatch(text, /\b(fee|fees|deadline|mentor|mentors)\b/i);

    for (const link of WINTER_SCHOOL_SOCIAL_LINKS) {
      assert.ok(
        html.includes(escapeHtml(link.href)),
        `HTML missing social link ${link.href}`,
      );
      assert.ok(text.includes(link.href), `Text missing social link ${link.href}`);
    }

    // Verify custom socialLinks injection works (not hardcoded in template)
    const customEmail = buildWinterSchoolConfirmationEmail({
      name: "Test User",
      socialLinks: [
        {
          id: "discord",
          name: "Custom",
          label: "Custom Channel",
          href: "https://example.org/custom-channel",
        },
      ],
    });
    assert.ok(customEmail.html.includes("https://example.org/custom-channel"));
    assert.ok(!customEmail.html.includes("https://discord.gg/Cj2RdxQ3E"));

    // Verify sendWinterSchoolConfirmationEmail normalizes email and passes html + text
    const sentPayloads: Array<Record<string, unknown>> = [];
    const mockTransporter = {
      async sendMail(mailOptions: Record<string, unknown>) {
        sentPayloads.push(mailOptions);
        return { messageId: "mock-id" };
      },
    } as unknown as EmailTransporter;

    const sendRes = await sendWinterSchoolConfirmationEmail(
      "  Mixed.Case@Example.ORG ",
      maliciousName,
      { transporter: mockTransporter },
    );

    assert.equal(sendRes.success, true);
    assert.equal(sentPayloads.length, 1);
    assert.equal(sentPayloads[0].to, "mixed.case@example.org");
    assert.equal(sentPayloads[0].subject, subject);
    assert.ok(typeof sentPayloads[0].html === "string");
    assert.ok(typeof sentPayloads[0].text === "string");
  });
});
