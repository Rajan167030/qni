import { it } from "node:test";
import assert from "node:assert/strict";
import { parseSpeakerForm } from "../lib/speaker-form";

const VALID = { name: " A. Rao ", email: "A.Rao@Example.com", topic: "Qubits" };

it("accepts just name, email and topic", () => {
  assert.deepEqual(parseSpeakerForm({ ...VALID, status: "Accepted" }), {
    ok: true, data: { name: "A. Rao", email: "a.rao@example.com", topic: "Qubits", affiliation: "", link: "" },
  });
});
it("completes links typed without https", () => {
  const r = parseSpeakerForm({ ...VALID, link: "linkedin.com/in/rao" });
  assert.ok(r.ok && r.data.link === "https://linkedin.com/in/rao");
});
it("rejects missing, malformed, unsafe and oversized values", () => {
  for (const bad of [{ name: "" }, { email: "nope" }, { email: { $ne: "" } }, { topic: " " }, { link: "javascript:alert(1)" }, { link: "hello" }, { topic: "x".repeat(301) }]) {
    assert.equal(parseSpeakerForm({ ...VALID, ...bad }).ok, false, JSON.stringify(bad).slice(0, 60));
  }
  assert.equal(parseSpeakerForm(null).ok, false);
});
