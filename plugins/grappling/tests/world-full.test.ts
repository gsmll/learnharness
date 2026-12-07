import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_GRAPH } from "../src/seed/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { validateWorld } from "../src/rpg/validate.ts";
import type { SubmissionNode } from "../src/types.ts";

test("full world validates: every situation is reachable and every target exists", () => {
  assert.deepEqual(validateWorld(WORLD, SEED_GRAPH), []);
});

test("every submission is referenced by the world", () => {
  const subs = SEED_GRAPH.nodes.filter((n): n is SubmissionNode => n.kind === "submission");
  const referenced = new Set<string>();
  for (const s of WORLD.situations) if (s.terminal?.submissionId) referenced.add(s.terminal.submissionId);
  for (const o of WORLD.options) if (o.graphId?.startsWith("s.")) referenced.add(o.graphId);
  for (const b of WORLD.blocked) if (b.graphId?.startsWith("s.")) referenced.add(b.graphId);
  const missing = subs.filter(s => !referenced.has(s.id)).map(s => s.id);
  assert.deepEqual(missing, [], `submissions never referenced: ${missing.join(", ")}`);
});

test("the learner's own buggy choke is playable from side bottom and half guard", () => {
  const entrances = WORLD.options.filter(o => o.graphId === "s.buggy").map(o => o.from);
  assert.ok(entrances.includes("sit.side.bottom.flat"), "no buggy entry from bottom side control");
  assert.ok(entrances.includes("sit.halfg.bottom.flattened"), "no buggy entry from half guard");
  assert.ok(WORLD.situations.some(s => s.terminal?.submissionId === "s.buggy"), "no buggy finish terminal");
});

test("gi-only chokes are blocked-only, with a no-gi reason", () => {
  const giOnly = SEED_GRAPH.nodes.filter((n): n is SubmissionNode => n.kind === "submission" && n.gi === "gi-only");
  for (const sub of giOnly) {
    assert.ok(!WORLD.situations.some(s => s.terminal?.submissionId === sub.id), `${sub.id}: gi choke used as a terminal`);
    assert.ok(!WORLD.options.some(o => o.graphId === sub.id), `${sub.id}: gi choke offered as an option in a no-gi syllabus`);
    const blocked = WORLD.blocked.filter(b => b.graphId === sub.id);
    assert.ok(blocked.length > 0, `${sub.id}: gi choke is not staged as a blocked move`);
    assert.ok(blocked.every(b => /gi-only|no-gi|gi collar|lapel|collar/i.test(b.reason)), `${sub.id}: blocked reason does not explain the gi dependency`);
  }
});
