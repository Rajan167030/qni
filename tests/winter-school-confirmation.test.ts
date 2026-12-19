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
import {
  WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY,
} from "../lib/winter-school-registration-settings";
import {
  createWinterSchoolRegistrationStatusHandlers,
} from "../lib/winter-school-registration-status";
import {
  createWinterSchoolRetryPostHandler,
  type WinterSchoolRetryDbLike,
} from "../lib/winter-school-email-retry";
import { submitWinterSchoolRegistration } from "../lib/winter-school-registration";

interface StoredDoc {
  _id: ObjectId;
  [key: string]: unknown;
}

function createInMemoryDb(initialIsOpen: boolean | null = true): {
  db: WinterSchoolDbLike;
  docs: StoredDoc[];
} {
  const docs: StoredDoc[] = [];
  const settingsDocs: StoredDoc[] =
    initialIsOpen === null
      ? []
      : [
          {
            _id: new ObjectId(),
            _key: WINTER_SCHOOL_REGISTRATION_SETTINGS_KEY,
            isOpen: initialIsOpen,
          },
        ];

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

  const settingsCollection: WinterSchoolCollectionLike = {
    async findOne(filter) {
      const found = settingsDocs.find((d) => matchesFilter(d, filter));
      return found ? ({ ...found } as never) : null;
    },
    async insertOne(doc) {
      const insertedId = new ObjectId();
      settingsDocs.push({ _id: insertedId, ...doc });
      return { insertedId };
    },
    async updateOne(filter, update, options) {
      let doc = settingsDocs.find((d) => matchesFilter(d, filter));
      if (!doc && options?.upsert) {
        doc = { _id: new ObjectId(), ...filter };
        settingsDocs.push(doc);
      }
      if (!doc) {
        return { matchedCount: 0, modifiedCount: 0 };
      }
      Object.assign(doc, (update.$set ?? {}) as Record<string, unknown>);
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
        if (name === WINTER_SCHOOL_COLLECTION) return collection;
        if (name === "settings") return settingsCollection;
        throw new Error(`Unexpected collection: ${name}`);
      },
    },
  };
}

function compareRetryValues(left: unknown, right: unknown): number | null {
  if (left instanceof ObjectId && right instanceof ObjectId) {
    return left.toHexString().localeCompare(right.toHexString());
  }
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() - right.getTime();
  }
  if (typeof left === "string" && typeof right === "string") {
    return left.localeCompare(right);
  }
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }
  return null;
}

function matchesRetryFilter(
  doc: StoredDoc,
  filter: Record<string, unknown>
): boolean {
  return Object.entries(filter).every(([key, expected]) => {
    if (key === "$and") {
      return (expected as Record<string, unknown>[]).every((part) =>
        matchesRetryFilter(doc, part)
      );
    }
    if (key === "$or") {
      return (expected as Record<string, unknown>[]).some((part) =>
        matchesRetryFilter(doc, part)
      );
    }

    const actual = doc[key];
    if (expected && typeof expected === "object" && !(expected instanceof Date) && !(expected instanceof ObjectId)) {
      const operators = expected as Record<string, unknown>;
      return Object.entries(operators).every(([operator, value]) => {
        if (operator === "$ne") return actual !== value;
        if (operator === "$exists") return Object.hasOwn(doc, key) === value;
        if (operator === "$nin") {
          return !(value as unknown[]).some((item) =>
            item instanceof RegExp
              ? typeof actual === "string" && item.test(actual)
              : actual === item
          );
        }
        if (operator === "$lt" || operator === "$lte" || operator === "$gt") {
          const comparison = compareRetryValues(actual, value);
          if (comparison === null) return false;
          if (operator === "$lt") return comparison < 0;
          if (operator === "$lte") return comparison <= 0;
          return comparison > 0;
        }
        return false;
      });
    }

    if (key === "createdAt" && expected === null) {
      return actual === null || actual === undefined;
    }
    if (key === "_id" && actual instanceof ObjectId && expected instanceof ObjectId) {
      return actual.equals(expected);
    }
    return actual === expected;
  });
}

function createRetryDb(initialDocs: Array<Record<string, unknown>> = []) {
  const docs = initialDocs.map((doc, index) => ({
    _id: doc._id instanceof ObjectId ? doc._id : new ObjectId((index + 1).toString(16).padStart(24, "0")),
    ...doc,
  })) as StoredDoc[];

  const collection = {
    find(filter: Record<string, unknown>) {
      let sortSpec: Record<string, 1 | -1> = {};
      let limit = Number.POSITIVE_INFINITY;
      const cursor = {
        sort(spec: Record<string, 1 | -1>) {
          sortSpec = spec;
          return cursor;
        },
        limit(count: number) {
          limit = count;
          return cursor;
        },
        async toArray() {
          const matching = docs.filter((doc) => matchesRetryFilter(doc, filter));
          const sortKey = Object.keys(sortSpec)[0];
          const direction = sortKey ? sortSpec[sortKey] : 1;
          if (sortKey) {
            matching.sort(
              (left, right) =>
                (compareRetryValues(left[sortKey], right[sortKey]) ?? 0) * direction
            );
          }
          return matching.slice(0, limit).map((doc) => ({ ...doc }));
        },
      };
      return cursor;
    },
    async countDocuments(filter: Record<string, unknown>) {
      return docs.filter((doc) => matchesRetryFilter(doc, filter)).length;
    },
    async findOneAndUpdate(
      filter: Record<string, unknown>,
      update: Record<string, unknown>
    ) {
      const doc = docs.find((candidate) => matchesRetryFilter(candidate, filter));
      if (!doc) return null;
      Object.assign(doc, update.$set);
      return { ...doc };
    },
    async updateOne(
      filter: Record<string, unknown>,
      update: Record<string, unknown>
    ) {
      const doc = docs.find((candidate) => matchesRetryFilter(candidate, filter));
      if (!doc) return { matchedCount: 0 };
      Object.assign(doc, update.$set);
      for (const key of Object.keys((update.$unset ?? {}) as Record<string, unknown>)) {
        delete doc[key];
      }
      return { matchedCount: 1 };
    },
  };

  return {
    db: {
      collection(name: string) {
        assert.equal(name, WINTER_SCHOOL_COLLECTION);
        return collection;
      },
    } as WinterSchoolRetryDbLike,
    docs,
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

describe("Winter School registration status", () => {
  it("defaults to closed and requires an admin session to change the setting", async () => {
    const { db } = createInMemoryDb(null);
    let isAdmin = false;
    const handlers = createWinterSchoolRegistrationStatusHandlers({
      hasAdminSession: async () => isAdmin,
      getDb: async () => db,
    });

    const initialStatus = await handlers.GET();
    assert.deepEqual(await initialStatus.json(), {
      success: true,
      data: { isOpen: false },
    });

    const unauthorizedUpdate = await handlers.PUT(
      new Request("http://localhost/api/winter-school/registration-status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: true }),
      }),
    );
    assert.equal(unauthorizedUpdate.status, 401);
    const statusAfterUnauthorizedUpdate = await handlers.GET();
    assert.deepEqual(await statusAfterUnauthorizedUpdate.json(), {
      success: true,
      data: { isOpen: false },
    });

    isAdmin = true;
    const authorizedUpdate = await handlers.PUT(
      new Request("http://localhost/api/winter-school/registration-status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: true }),
      }),
    );
    assert.equal(authorizedUpdate.status, 200);
    assert.deepEqual(await authorizedUpdate.json(), {
      success: true,
      data: { isOpen: true },
    });

    const updatedStatus = await handlers.GET();
    assert.deepEqual(await updatedStatus.json(), {
      success: true,
      data: { isOpen: true },
    });
  });

  it("rejects closed registrations before saving or scheduling confirmation email", async () => {
    const { db, docs } = createInMemoryDb(false);
    let scheduledEmailCount = 0;
    let sentEmailCount = 0;

    const result = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload()),
      {
        getDb: async () => db,
        scheduleEmail: () => {
          scheduledEmailCount += 1;
        },
        sendEmail: async () => {
          sentEmailCount += 1;
          return { success: true };
        },
      },
    );

    assert.equal(result.status, 403);
    assert.equal(result.body.success, false);
    assert.equal(docs.length, 0);
    assert.equal(scheduledEmailCount, 0);
    assert.equal(sentEmailCount, 0);
  });

  it("fails closed when registration status cannot be verified", async () => {
    const { db, docs } = createInMemoryDb(true);
    let scheduledEmailCount = 0;

    const result = await submitWinterSchoolRegistration(
      makeRequest(makeValidPayload()),
      {
        getDb: async () => db,
        getRegistrationIsOpen: async () => {
          throw new Error("database read failed");
        },
        scheduleEmail: () => {
          scheduledEmailCount += 1;
        },
      },
    );

    assert.equal(result.status, 503);
    assert.equal(result.body.success, false);
    assert.equal(docs.length, 0);
    assert.equal(scheduledEmailCount, 0);
  });
});

describe("Winter School confirmation email", () => {
  it("counts legacy unsent registrations while excluding canceled and recent records", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const { db } = createRetryDb([
      {
        email: "legacy@example.com",
        fullName: "Legacy Applicant",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
      {
        email: "cancelled@example.com",
        fullName: "Cancelled Applicant",
        status: "Cancelled",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
      {
        email: "recent@example.com",
        fullName: "Recent Applicant",
        createdAt: new Date(now.getTime() - 60 * 1000),
      },
    ]);
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => true,
      getDb: async () => db,
      now: () => now,
      delay: async () => {},
    });

    const response = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({ dryRun: true }),
      })
    );

    assert.deepEqual(await response.json(), { eligible: 1 });
  });

  it("rejects retry requests without an admin session", async () => {
    let dbRequested = false;
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => false,
      getDb: async () => {
        dbRequested = true;
        return null;
      },
    });

    const response = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({ dryRun: true }),
      })
    );

    assert.equal(response.status, 401);
    assert.equal(dbRequested, false);
  });

  it("uses the atomic retry lease to prevent concurrent duplicate sends", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const { db, docs } = createRetryDb([
      {
        email: "one@example.com",
        fullName: "One Applicant",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
    ]);
    let sendCount = 0;
    let releaseSend!: () => void;
    let markSendStarted!: () => void;
    const sendGate = new Promise<void>((resolve) => {
      releaseSend = resolve;
    });
    const sendStarted = new Promise<void>((resolve) => {
      markSendStarted = resolve;
    });
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => true,
      getDb: async () => db,
      now: () => now,
      delay: async () => {},
      sendEmail: async () => {
        sendCount += 1;
        markSendStarted();
        await sendGate;
        return { success: true };
      },
    });
    const makePost = () =>
      post(
        new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
          method: "POST",
          body: JSON.stringify({}),
        })
      );

    const firstRequest = makePost();
    const secondRequest = makePost();
    await sendStarted;
    const secondResponse = await secondRequest;
    releaseSend();
    const firstResponse = await firstRequest;

    assert.equal(sendCount, 1);
    assert.equal(secondResponse.status, 200);
    assert.equal(firstResponse.status, 200);
    assert.equal(docs[0].confirmationEmailSent, true);
  });

  it("limits each request to 20 sends", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const { db } = createRetryDb(
      Array.from({ length: 21 }, (_, index) => ({
        email: `applicant-${index}@example.com`,
        fullName: `Applicant ${index}`,
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      }))
    );
    let sendCount = 0;
    const delays: number[] = [];
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => true,
      getDb: async () => db,
      now: () => now,
      delay: async (ms) => {
        delays.push(ms);
      },
      sendEmail: async () => {
        sendCount += 1;
        return { success: true };
      },
    });

    const response = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    const result = await response.json();

    assert.equal(sendCount, 20);
    assert.equal(result.attempted, 20);
    assert.equal(result.succeeded, 20);
    assert.equal(result.remaining, 1);
    assert.deepEqual(delays, Array(19).fill(400));

    const nextResponse = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({ afterId: result.lastProcessedId }),
      })
    );
    const nextResult = await nextResponse.json();
    assert.equal(nextResult.attempted, 1);
    assert.equal(nextResult.remaining, 0);
    assert.equal(sendCount, 21);
  });

  it("stops a batch when the provider rate-limits delivery", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const { db } = createRetryDb(
      Array.from({ length: 3 }, (_, index) => ({
        email: `applicant-${index}@example.com`,
        fullName: `Applicant ${index}`,
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      }))
    );
    let sendCount = 0;
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => true,
      getDb: async () => db,
      now: () => now,
      delay: async () => {},
      sendEmail: async () => {
        sendCount += 1;
        return {
          success: false,
          error: "429 too many requests from smtp.private.example",
        };
      },
    });

    const response = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    const result = await response.json();

    assert.equal(sendCount, 1);
    assert.equal(result.attempted, 1);
    assert.equal(result.failed, 1);
    assert.equal(result.remaining, 2);
    assert.equal(result.errors[0].error, "Email provider rate limit reached. Try again later.");
  });

  it("continues after an individual failure and records successful sends immediately", async () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const { db, docs } = createRetryDb([
      {
        email: "first@example.com",
        fullName: "First Applicant",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
      {
        email: "second@example.com",
        fullName: "Second Applicant",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
      {
        email: "third@example.com",
        fullName: "Third Applicant",
        createdAt: new Date(now.getTime() - 10 * 60 * 1000),
      },
    ]);
    const post = createWinterSchoolRetryPostHandler({
      hasAdminSession: async () => true,
      getDb: async () => db,
      now: () => now,
      delay: async () => {},
      sendEmail: async (to) => {
        if (to === "first@example.com") {
          return { success: false, error: "SMTP host private.example refused connection" };
        }
        if (to === "second@example.com") {
          assert.equal(docs[0].lastEmailError, "Email service is temporarily unavailable.");
        }
        return { success: true };
      },
    });

    const response = await post(
      new Request("http://localhost/api/admin/winter-school-applicants/retry-confirmation", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    const result = await response.json();

    assert.equal(result.attempted, 3);
    assert.equal(result.succeeded, 2);
    assert.equal(result.failed, 1);
    assert.equal(docs[1].confirmationEmailSent, true);
    assert.equal(docs[2].confirmationEmailSent, true);
    assert.equal(docs[0].emailRetryLockedUntil, undefined);
    assert.equal(
      result.errors[0].error,
      "Email service is temporarily unavailable."
    );
    assert.doesNotMatch(JSON.stringify(result), /private\.example/);
  });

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
