import { test } from "node:test";
import assert from "node:assert/strict";
import { applyDebrief, confirmProposal, DEBRIEF_RESULT_SCHEMA, validateDebriefResult } from "../src/debrief.ts";
import { indexGraph } from "../src/graph.ts";
import { mergeGraph } from "../src/merged.ts";
import { deriveState } from "../src/mastery.ts";
import { emptyStore } from "../src/store.ts";
import { validateGraph } from "../src/schema.ts";
import type { DebriefResult } from "../src/types.ts";
import { MODEL, makeService } from "./fakes.ts";

const GOOD: DebriefResult = {
  summary: "Armbar from mount failed because the elbow was not isolated; escaped half guard.",
  rounds: [{ partner: "Sam", steps: [{ position: "mount.top", action: "t.smount-armbar", outcome: "failure", note: "he pulled his elbow in" }, { position: "side.bottom", action: "t.side-frame-shrimp", outcome: "success" }] }],
  events: [
    { target: "t.smount-armbar", mode: "live", outcome: "failure", missingPrerequisite: "arm not isolated before sitting back" },
    { target: "t.side-frame-shrimp", mode: "live", outcome: "success" },
    { target: "s.kimura", mode: "drilled", outcome: "success" },
  ],
  proposals: [{ kind: "technique", name: "Mount to s-mount transition", description: "Climb knees then swing a leg.", relatedTo: ["mount.high.top", "mount.smount.top"] }, { kind: "position", name: "Crab ride", description: "A back-ride variant.", hub: "back", perspective: "top" }],
};

test("schema has the required structured pieces", () => {
  assert.deepEqual(DEBRIEF_RESULT_SCHEMA.required, ["summary", "rounds", "events", "proposals"]);
  assert.ok("missingPrerequisite" in DEBRIEF_RESULT_SCHEMA.properties.events.items.properties);
});

test("validator accepts well-formed results and rejects unknown ids / missing prerequisites", () => {
  const ix = indexGraph(mergeGraph(undefined));
  validateDebriefResult(GOOD, ix);
  const bad = structuredClone(GOOD);
  bad.events[0]!.target = "t.not-a-real-edge";
  delete bad.events[1]!.missingPrerequisite;
  bad.events[1]!.outcome = "failure";
  assert.throws(() => validateDebriefResult(bad, ix), /not a graph id[\s\S]*missingPrerequisite is required/);
  const dup = structuredClone(GOOD);
  dup.proposals.push({ kind: "submission", name: "Kimura", description: "x" });
  assert.throws(() => validateDebriefResult(dup, ix), /already exists in the catalog/);
});

test("applyDebrief updates mastery: live success counts more than drilled; failures are recorded; proposals added once", () => {
  const store = emptyStore();
  const ix = indexGraph(mergeGraph(undefined));
  const s = applyDebrief(store, GOOD, ix, { mode: "matlog", now: Date.UTC(2026, 5, 1) });
  assert.equal(s.eventsApplied, 3);
  assert.equal(s.proposalsAdded, 2);
  assert.equal(deriveState(store.mastery["t.smount-armbar"]), "failing");
  assert.equal(deriveState(store.mastery["t.side-frame-shrimp"]), "hit-live");
  assert.equal(deriveState(store.mastery["s.kimura"]), "drilled");
  assert.ok(store.mastery["t.side-frame-shrimp"]!.card.stability > store.mastery["s.kimura"]!.card.stability);
  assert.match(store.mastery["t.smount-armbar"]!.events[0]!.note!, /missing: arm not isolated/);
  assert.equal(applyDebrief(store, GOOD, ix, { mode: "matlog", now: Date.UTC(2026, 5, 2) }).proposalsAdded, 0);
});

test("spar debriefs record simulated evidence, never live", () => {
  const store = emptyStore();
  const ix = indexGraph(mergeGraph(undefined));
  applyDebrief(store, GOOD, ix, { mode: "spar", now: Date.UTC(2026, 5, 1) });
  assert.equal(store.mastery["t.side-frame-shrimp"]!.events[0]!.kind, "sim");
  assert.equal(deriveState(store.mastery["t.side-frame-shrimp"]), "drilled");
  assert.equal(store.mastery["t.side-frame-shrimp"]!.events[0]!.source, "spar");
});

test("confirming proposals adds validated overlay nodes and edges", () => {
  const store = emptyStore();
  let ix = indexGraph(mergeGraph(undefined));
  applyDebrief(store, GOOD, ix, { mode: "matlog", now: Date.UTC(2026, 5, 1) });
  const [technique, position] = store.proposals;
  const t = confirmProposal(store, technique!.id, ix);
  assert.equal(t.edge?.from, "mount.high.top");
  ix = indexGraph(mergeGraph(store.overlay));
  const p = confirmProposal(store, position!.id, ix);
  assert.equal(p.node?.kind, "position");
  const graph = mergeGraph(store.overlay);
  assert.deepEqual(validateGraph(graph).errors, []);
  assert.throws(() => confirmProposal(store, technique!.id, ix), /already confirmed/);
});

test("a technique proposal without two related ids cannot be confirmed", () => {
  const store = emptyStore();
  const ix = indexGraph(mergeGraph(undefined));
  const r = structuredClone(GOOD);
  r.proposals = [{ kind: "technique", name: "Mystery move", description: "?" }];
  applyDebrief(store, r, ix, { mode: "matlog", now: 1 });
  assert.throws(() => confirmProposal(store, store.proposals[0]!.id, ix), /two related graph ids/);
});

test("service: mat log debrief with a fake worker updates mastery, persists and builds the holes report", async () => {
  const { service, workers, emitted, dir } = makeService();
  const entry = service.matlogAdd({ text: "Rolled with Sam. Armbar from mount failed.", date: "2026-06-01", partnerNotes: "Sam, blue belt" });
  workers.next = { status: "succeeded", result: GOOD };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  await service.idle();
  assert.equal(workers.calls.length, 1);
  assert.equal(workers.calls[0]!.definitionId, "grappling-debrief");
  assert.equal(workers.calls[0]!.purpose, "user");
  assert.deepEqual(workers.calls[0]!.model, MODEL);
  assert.match(workers.calls[0]!.prompt, /GRAPH CATALOG/);
  assert.match(workers.calls[0]!.prompt, /Armbar from mount failed/);
  const saved = service.matlogList()[0]!;
  assert.equal(saved.debrief?.status, "succeeded");
  assert.ok(emitted.includes("matlog-changed"));
  assert.equal(service.state().mastery["t.side-frame-shrimp"]!.state, "hit-live");
  assert.equal(service.state().proposals.length, 2);
  const report = service.report();
  assert.ok(report.drills.length >= 2 && report.drills.length <= 3);
  for (const d of report.drills) { assert.ok(d.winCondition && d.resetRule && d.constraints.length > 0); }
  assert.ok(report.missingPrerequisites.some(m => /isolated/.test(m.text)));
  // persistence across a restart
  const again = makeService(dir);
  assert.equal(again.service.state().mastery["t.side-frame-shrimp"]!.state, "hit-live");
  assert.equal(again.service.matlogList()[0]!.debrief?.status, "succeeded");
});

test("service: a failing or invalid worker result does not touch mastery", async () => {
  const { service, workers } = makeService();
  const entry = service.matlogAdd({ text: "Rolled." });
  workers.next = { status: "failed", error: { message: "provider down" } };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  await service.idle();
  assert.equal(service.matlogList()[0]!.debrief?.status, "failed");
  assert.match(service.matlogList()[0]!.debrief!.error!, /provider down/);
  assert.deepEqual(service.state().mastery, {});
  // a rerun succeeds
  workers.next = { status: "succeeded", result: GOOD };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  await service.idle();
  assert.equal(service.matlogList()[0]!.debrief?.status, "succeeded");
});

test("service: rejects models that are not in the host catalog", async () => {
  const { service } = makeService();
  const entry = service.matlogAdd({ text: "Rolled." });
  await assert.rejects(() => service.matlogDebrief({ id: entry.id, model: { provider: "x", id: "y" } }), /available in your configured connections/);
});

test("service: a running debrief is marked interrupted after a restart", async () => {
  const { service, workers, dir } = makeService();
  const entry = service.matlogAdd({ text: "Rolled." });
  workers.wait = () => new Promise<never>(() => {});
  workers.next = { status: "running" };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  assert.equal(service.matlogList()[0]!.debrief?.status, "running");
  const again = makeService(dir);
  assert.equal(again.service.matlogList()[0]!.debrief?.status, "failed");
  assert.match(again.service.matlogList()[0]!.debrief!.error!, /restart/);
});
