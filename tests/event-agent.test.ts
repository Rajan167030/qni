import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { answerStep, applyAnswer, buildEvent, nextStep, type Answers, type StepId } from "../lib/event-agent";

const NOW = new Date("2026-12-26T06:00:00Z"); // 11:30 AM IST

function value(id: StepId, input: string, answers: Answers = {}) {
  const r = answerStep(id, input, answers, NOW);
  assert.ok(r.ok, r.ok ? "" : `${input}: ${r.error}`);
  return r.value;
}
const rejects = (id: StepId, input: string, answers: Answers = {}) =>
  assert.equal(answerStep(id, input, answers, NOW).ok, false, `${id} should reject "${input}"`);

const COMPLETE: Answers = {
  title: "Intro to Qubits", category: "Workshop", format: "Online", date: "15 Jan 2027", time: "10 AM to 1 PM",
  location: "Online (Zoom)", meetingLink: "", price: "Free", speakers: "A. Rao, S. Mehta",
  description: "A gentle first look at qubits.", fullDescription: "", agenda: "10:00 AM | Welcome | A. Rao\n11:00 AM | Lab", imageUrl: "",
};

describe("event agent dates", () => {
  it("reads common ways of writing one date", () => {
    for (const s of ["15 Jan 2027", "15th January", "Jan 15, 2027", "15/01/2027", "2027-01-15", "Friday, 15 Jan"]) {
      assert.equal(value("date", s), "15 Jan 2027", s);
    }
    assert.equal(value("date", "tomorrow"), "27 Dec 2026");
    assert.equal(value("date", "28 Dec"), "28 Dec 2026");
  });
  it("reads ranges", () => {
    for (const s of ["15-16 Jan 2027", "15 to 16 January", "Jan 15-16, 2027", "15 Jan to 16 Jan 2027"]) {
      assert.equal(value("date", s), "15 Jan 2027 to 16 Jan 2027", s);
    }
    assert.equal(value("date", "31 Dec 2026 to 2 Jan 2027"), "31 Dec 2026 to 2 Jan 2027");
  });
  it("rejects impossible, past and reversed dates", () => {
    for (const s of ["31 Feb 2027", "1 Jan 2026", "soon", "16 to 15 Jan 2027", "15/13/2027"]) rejects("date", s);
  });
});

describe("event agent times", () => {
  it("reads common ways of writing times", () => {
    const cases: Record<string, string> = {
      "10 AM to 1 PM": "10:00 AM – 1:00 PM IST", "10 to 1pm": "10:00 AM – 1:00 PM IST", "2-4 pm": "2:00 PM – 4:00 PM IST",
      "18:30 - 20:00": "6:30 PM – 8:00 PM IST", "09:00": "9:00 AM IST", "6.30 p.m.": "6:30 PM IST", "11 am to 12 pm": "11:00 AM – 12:00 PM IST",
      "10-12 pm": "10:00 AM – 12:00 PM IST", "12 noon to 2 pm": "12:00 PM – 2:00 PM IST",
    };
    for (const [input, expected] of Object.entries(cases)) assert.equal(value("time", input), expected, input);
  });
  it("asks again when unclear, reversed or already past", () => {
    for (const s of ["7", "2:00", "10 to 11", "25:00", "13 pm", "5 pm to 3 pm", "evening"]) rejects("time", s);
    rejects("time", "10 am", { date: "26 Dec 2026" });
    value("time", "5 pm", { date: "26 Dec 2026" });
  });
});

describe("event agent flow", () => {
  it("skips the meeting link for in-person events and finishes at review", () => {
    const { meetingLink, ...rest } = COMPLETE;
    assert.equal(nextStep(rest)?.id, "meetingLink");
    assert.equal(nextStep({ ...rest, format: "In person" }), null);
    assert.equal(nextStep({})?.id, "title");
  });
  it("re-asks only what a changed answer invalidates", () => {
    assert.equal(nextStep(applyAnswer(COMPLETE, "title", "New"))?.id, undefined);
    assert.equal(nextStep(applyAnswer(COMPLETE, "date", "16 Jan 2027"))?.id, "time");
    assert.equal(nextStep(applyAnswer(COMPLETE, "format", "In person"))?.id, "location");
  });
  it("only lets optional questions be skipped", () => {
    assert.equal(value("speakers", "skip"), "");
    rejects("date", "skip");
    rejects("title", "");
  });
  it("rejects unsafe links", () => {
    rejects("meetingLink", "javascript:alert(1)");
    rejects("imageUrl", "data:text/html;base64,AAAA");
  });
});

describe("buildEvent", () => {
  it("builds the document the site reads, with the start in IST", () => {
    const r = buildEvent("1", COMPLETE, NOW);
    assert.ok(r.ok);
    const e = r.event;
    assert.equal(e.eventDate, "2027-01-15T04:30:00.000Z");
    assert.deepEqual([e.month, e.day, e.dayLabel, e.badge], ["JAN", "15", "Fri", "Online"]);
    assert.deepEqual(e.speakers, ["A. Rao", "S. Mehta"]);
    assert.deepEqual(e.schedule[1], { time: "11:00 AM", title: "Lab", speaker: "" });
    assert.equal(new URL(e.calendarLink!).searchParams.get("dates"), "20270115T043000Z/20270115T073000Z");
  });
  it("accepts already-normalized answers unchanged", () => {
    const normalized: Answers = {};
    for (const [k, v] of Object.entries({ ...COMPLETE, date: "31 Jan to 2 Feb 2027", price: "500" })) {
      normalized[k as StepId] = value(k as StepId, v!, normalized);
    }
    for (const [k, v] of Object.entries(normalized)) assert.equal(value(k as StepId, v!, normalized), v);
    const r = buildEvent("1", normalized, NOW);
    assert.ok(r.ok);
    assert.deepEqual([r.event.day, r.event.dayLabel, r.event.price], ["31–02 FEB", "Sun–Tue", "₹500"]);
  });
  it("names the failing question and drops a stale meeting link", () => {
    const bad = buildEvent("1", { ...COMPLETE, date: undefined }, NOW);
    assert.ok(!bad.ok && bad.step === "date");
    assert.equal(buildEvent("1", null, NOW).ok, false);
    const r = buildEvent("1", { ...COMPLETE, format: "In person", meetingLink: "https://zoom.us/j/1" }, NOW);
    assert.ok(r.ok && r.event.meetingLink === "");
  });
});
