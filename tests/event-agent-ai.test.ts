import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { AiUnavailableError, chatWithAgent, cleanAnswers, mergeUpdates } from "../lib/event-agent-ai";

const NOW = new Date("2026-12-26T06:00:00Z");
const realFetch = globalThis.fetch;
const realError = console.error;
let sent: any;

function mockApi(status: number, payload: unknown) {
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    return new Response(JSON.stringify(payload), { status });
  }) as typeof fetch;
}
const modelSays = (value: unknown) =>
  mockApi(200, { choices: [{ message: { content: JSON.stringify(value) } }] });
const chat = (message: string, answers = {}, history: any[] = []) => chatWithAgent({ message, answers, editing: null, history });

beforeEach(() => { process.env.GEMINI_API_KEY = "test"; console.error = () => {}; });
afterEach(() => { globalThis.fetch = realFetch; console.error = realError; });

describe("mergeUpdates", () => {
  it("saves several details from one message, normalized", () => {
    const r = mergeUpdates({}, { title: "Qubits 101", format: "online", date: "15 Jan 2027", time: "7 pm to 8:30 pm" }, "", NOW);
    assert.deepEqual(r.answers, { title: "Qubits 101", format: "Online", date: "15 Jan 2027", time: "7:00 PM – 8:30 PM IST" });
    assert.deepEqual(r.errors, []);
  });
  it("rejects invalid suggestions but keeps the good ones", () => {
    const r = mergeUpdates({}, { title: "Qubits 101", date: "31 Feb 2027" }, "", NOW);
    assert.deepEqual(r.saved, ["title"]);
    assert.equal(r.errors.length, 1);
  });
  it("drops links the admin never typed", () => {
    const link = "https://zoom.us/j/1";
    assert.deepEqual(mergeUpdates({}, { meetingLink: link }, "add the link", NOW).saved, []);
    assert.deepEqual(mergeUpdates({}, { meetingLink: link }, `it is ${link}`, NOW).saved, ["meetingLink"]);
  });
  it("cannot blank a required field", () => {
    assert.equal(mergeUpdates({ title: "Qubits 101" }, { title: "" }, "", NOW).answers.title, "Qubits 101");
  });
});

describe("chatWithAgent", () => {
  it("replies with what was saved and the next question", async () => {
    modelSays({ reply: "Nice!", updates: [{ field: "title", value: "Qubits 101" }, { field: "hack", value: "x" }] });
    const r = await chat("It's called Qubits 101");
    assert.match(r.reply, /^Nice!\n\n• Title: Qubits 101\n\nWhat kind of event/);
  });
  it("does not send stored links to the AI", async () => {
    modelSays({ reply: "Ok", updates: [] });
    await chat("hello", { format: "Online", meetingLink: "https://zoom.us/j/1?pwd=secret" }, [{ from: "user", text: "https://zoom.us/j/1?pwd=secret" }]);
    assert.doesNotMatch(JSON.stringify(sent), /secret/);
  });
  it("reports a bad key as disabled and other failures as temporary", async () => {
    mockApi(400, [{ error: { code: 400, message: "Please pass a valid API key" } }]);
    await assert.rejects(chat("hi"), (e: any) => e instanceof AiUnavailableError && e.disabled && /key/.test(e.message));
    mockApi(429, {});
    await assert.rejects(chat("hi"), (e: any) => e instanceof AiUnavailableError && !e.disabled && /limit/.test(e.message));
    mockApi(500, {});
    await assert.rejects(chat("hi"), (e: any) => e instanceof AiUnavailableError && !e.disabled);
    mockApi(200, { choices: [] });
    await assert.rejects(chat("hi"), (e: any) => e instanceof AiUnavailableError && !e.disabled);
  });
  it("ignores junk sent by the browser", () => {
    assert.deepEqual(cleanAnswers({ title: 5, hack: "x", date: "soon", price: "Free" }, NOW), { price: "Free" });
  });
});
