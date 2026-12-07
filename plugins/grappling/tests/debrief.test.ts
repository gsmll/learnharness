import { test } from "node:test";
import assert from "node:assert/strict";
import { applyDebrief, confirmProposal, DEBRIEF_RESULT_SCHEMA, validateDebriefResult } from "../src/debrief.ts";
import { indexGraph } from "../src/graph.ts";
import { mergeGraph } from "../src/merged.ts";
import { applyEvent, deriveState } from "../src/mastery.ts";
import { indexWorld } from "../src/rpg/engine.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { emptyStore, trainingAt } from "../src/store.ts";
import { validateGraph } from "../src/schema.ts";
import type { DebriefResult } from "../src/types.ts";
import { MODEL, makeService } from "./fakes.ts";

const GOOD: DebriefResult = {
  summary: "Armbar from mount failed because the elbow was not isolated; escaped half guard.",
  rounds: [{ partner: "Sam", steps: [{ position: "mount.top", action: "t.smount-armbar", outcome: "failure", note: "he pulled his elbow in" }, { position: "side.bottom", action: "t.side-frame-shrimp", outcome: "success" }] }],
  events: [
    { target: "t.smount-armbar", mode: "live", outcome: "failure", missingPrerequisite: "arm not isolated before sitting back", opponentReaction: "he clamped his elbow to his ribs" },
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
  assert.throws(() => validateDebriefResult(bad, ix), /not a graph id[\s\S]*missingPrerequisite is required[\s\S]*opponentReaction is required/);
  const noReaction = structuredClone(GOOD);
  delete noReaction.events[0]!.opponentReaction;
  assert.throws(() => validateDebriefResult(noReaction, ix), /opponentReaction is required/);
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
  assert.equal(deriveState(store.mastery["t.side-frame-shrimp"]), "rehearsed");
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

test("service: a clarifying pass asks 2–3 questions, applies nothing, then commits with the answers", async () => {
  const { service, workers } = makeService();
  const entry = service.matlogAdd({ text: "He passed my half guard and I could not get the underhook.", date: "2026-06-01" });
  workers.next = { status: "succeeded", result: { ...GOOD, clarifyingQuestions: ["Which hand had the underhook when he passed?", "Was your knee shield in or flattened?"] } };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  await service.idle();
  const waiting = service.matlogList()[0]!;
  assert.equal(waiting.debrief?.status, "clarifying");
  assert.deepEqual(waiting.debrief?.questions, ["Which hand had the underhook when he passed?", "Was your knee shield in or flattened?"]);
  assert.deepEqual(service.state().mastery, {}, "no evidence until the final pass");

  workers.next = { status: "succeeded", result: { ...GOOD, clarifyingQuestions: [] } };
  await service.matlogDebrief({ id: entry.id, model: MODEL, answers: ["left hand", "flattened"] });
  await service.idle();
  const done = service.matlogList()[0]!;
  assert.equal(done.debrief?.status, "succeeded");
  assert.equal(workers.calls.length, 2);
  assert.match(workers.calls[1]!.prompt, /CLARIFYING ANSWERS/);
  assert.match(workers.calls[1]!.prompt, /left hand/);
  assert.match(workers.calls[1]!.prompt, /flattened/);
  assert.equal(service.state().mastery["t.side-frame-shrimp"]!.state, "hit-live");
  // Without answers, a clarifying entry cannot be silently committed again.
  workers.next = { status: "succeeded", result: GOOD };
  await assert.rejects(() => service.matlogDebrief({ id: entry.id, model: MODEL }), /already been debriefed/);
});

test("debrief evidence is timed to the training date, not to when it was typed", () => {
  // Typed on Thursday 2026-06-04; trained on Tuesday 2026-06-01. A distinct day keeps this independent of the
  // runner's timezone (training time is local noon, which equals a same-day UTC-noon clock on a UTC runner).
  const { service, workers } = makeService(undefined, { now: () => Date.UTC(2026, 5, 4, 12) });
  const entry = service.matlogAdd({ text: "Tuesday session, typed Thursday.", date: "2026-06-01" });
  workers.next = { status: "succeeded", result: GOOD };
  return service.matlogDebrief({ id: entry.id, model: MODEL }).then(() => service.idle()).then(() => {
    const live = service.store.data.mastery["t.side-frame-shrimp"]!.channels.live.events[0]!;
    assert.equal(live.t, trainingAt("2026-06-01", 0));
    assert.notEqual(live.t, service.store.data.matlog[0]!.createdAt);
  });
});

test("a failure's opponentReaction selects a dilemma edge and a Study situation", () => {
  const store = emptyStore();
  const ix = indexGraph(mergeGraph(undefined));
  const result: DebriefResult = {
    summary: "The S-mount armbar failed when he turned in.",
    rounds: [],
    proposals: [],
    events: [{
      target: "t.smount-armbar", mode: "live", outcome: "failure",
      missingPrerequisite: "the arm was not isolated before sitting back",
      opponentReaction: "he turned toward me and hid his head",
    }],
  };
  applyDebrief(store, result, ix, { mode: "matlog", now: Date.UTC(2026, 5, 1), world: indexWorld(WORLD) });
  const ev = result.events[0]!;
  assert.equal(ev.dilemmaId, "d.smount-turns-in");
  assert.match(ev.situationId ?? "", /^sit\.mount\.smount\.top\./);
  assert.match(store.mastery["t.smount-armbar"]!.events[0]!.note!, /they: he turned toward me/);
});

test("service: deleting an entry while its debrief runs is refused", async () => {
  const { service, workers } = makeService();
  const entry = service.matlogAdd({ text: "Rolled." });
  workers.wait = () => new Promise<never>(() => {});
  workers.next = { status: "running" };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  assert.throws(() => service.matlogDelete({ id: entry.id }), /Wait for the debrief/);
});

test("service: deleting a debriefed entry restores the mastery snapshot and drops its pending proposals", async () => {
  const { service, workers } = makeService();
  const entry = service.matlogAdd({ text: "Rolled with Sam.", date: "2026-06-01", partnerNotes: "Sam, blue belt" });
  const before = applyEvent(undefined, { kind: "review", rating: 3, source: "manual", note: "before" }, Date.UTC(2026, 5, 1));
  service.store.data.mastery["t.side-frame-shrimp"] = structuredClone(before);
  workers.next = { status: "succeeded", result: GOOD };
  await service.matlogDebrief({ id: entry.id, model: MODEL });
  await service.idle();
  assert.equal(service.state().mastery["t.side-frame-shrimp"]!.state, "hit-live");
  assert.equal(service.state().proposals.length, 2);
  await assert.rejects(() => service.matlogDebrief({ id: entry.id, model: MODEL }), /already been debriefed/);

  service.matlogDelete({ id: entry.id });
  assert.deepEqual(service.store.data.mastery["t.side-frame-shrimp"], before);
  assert.equal(service.store.data.mastery["s.kimura"], undefined);
  assert.equal(service.state().proposals.length, 0);
});
