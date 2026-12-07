import { test } from "node:test";
import assert from "node:assert/strict";
import { makeService } from "./fakes.ts";

test("placement checklist lists each move once, preferring the submission over its entry edge", () => {
  const { service } = makeService();
  const { checklist } = service.placementView();
  assert.ok(checklist.length > 0, "the default game yields a checklist");
  const key = (name: string) => name.toLowerCase().replace(/\b(choke|lock|hold|submission)\b/g, " ").replace(/\s+/g, " ").trim();
  const keys = checklist.map(c => key(c.name));
  assert.equal(new Set(keys).size, keys.length, `duplicate rows: ${checklist.map(c => c.name).join(", ")}`);
  const buggy = checklist.filter(c => key(c.name) === "buggy");
  assert.equal(buggy.length, 1);
  assert.equal(buggy[0]!.kind, "submission");
});
