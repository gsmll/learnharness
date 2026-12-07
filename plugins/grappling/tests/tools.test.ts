import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { masteryReport, queryGraph, recordPractice, recordTaught, teacherTools, sparPosition, PRACTICE_INSTRUCTIONS, PROBER_INSTRUCTIONS, TEACHER_INSTRUCTIONS, SPAR_INSTRUCTIONS } from "../src/agents.ts";
import { buildCurriculum, nextUnit, unitProgress, unitTeachGoal, nodeTeachGoal } from "../src/curriculum.ts";
import { indexGraph, searchNodes } from "../src/graph.ts";
import { mergeGraph } from "../src/merged.ts";
import { computeHoles, microDrills } from "../src/holes.ts";
import { applyEvent, viewAll } from "../src/mastery.ts";
import { migrateStore, StoreFile, STORE_VERSION } from "../src/store.ts";
import { validateGraph } from "../src/schema.ts";
import { MODEL, makeService, tempDir } from "./fakes.ts";

const T0 = Date.UTC(2026, 5, 1, 12);

test("graph query returns the neighbourhood, dilemma edges and legality header", () => {
  const { service } = makeService();
  const text = queryGraph(service.deps, { center: "mount.top" });
  assert.match(text, /mount\.top: Mount \(top\)/);
  assert.match(text, /opponent: defender frames your hips with straight arms/);
  assert.match(text, /IBJJF white belt/);
  assert.match(queryGraph(service.deps, { center: "kimura" }), /s\.kimura/);
  assert.match(queryGraph(service.deps, { center: "zzzz" }), /No match/);
  assert.match(queryGraph(service.deps, {}), /Hubs:/);
  assert.equal(searchNodes(indexGraph(mergeGraph(undefined)), "arm triangle")[0]?.kind, "submission");
});

test("record_taught patches the seed (user-taught overrides) and adds new nodes and edges atomically", () => {
  const { service, emitted } = makeService();
  const before = service.graph().node.get("s.kimura")!;
  assert.equal(before.source, "seed");
  const out = recordTaught(service.deps, {
    nodes: [
      { id: "s.kimura", earlyCounter: "Coach: keep the far elbow pinned to the ribs and turn in." },
      { kind: "submission", name: "Test choke", family: "strangle", hub: "side", controlPrerequisites: ["a"], mechanism: "m", earlyCounter: "e", lateEscape: "l", legality: { "ibjjf-white": "legal", adcc: "legal", "sub-only": "legal" } },
    ],
    edges: [{ kind: "dilemma", from: "side.top", to: "u.test-choke", reaction: "defender covers his neck", principles: ["p.pressure"] }],
    learned: ["s.kimura"],
  });
  assert.match(out, /Updated: s\.kimura/);
  assert.match(out, /Created: u\.test-choke/);
  const kimura = service.graph().node.get("s.kimura")!;
  assert.equal(kimura.source, "taught");
  assert.match((kimura as { earlyCounter: string }).earlyCounter, /Coach:/);
  assert.equal((kimura as { mechanism: string }).mechanism, (before as { mechanism: string }).mechanism);
  assert.ok(service.graph().node.has("u.test-choke"));
  assert.deepEqual(validateGraph(service.graph().graph).errors, []);
  assert.equal(service.state().mastery["s.kimura"]!.state, "learned");
  assert.ok(emitted.includes("graph-changed"));
});

test("record_taught rejects dangling references and incomplete submissions without saving anything", () => {
  const { service } = makeService();
  assert.throws(() => recordTaught(service.deps, { edges: [{ kind: "technique", from: "mount.top", to: "nope.nowhere", name: "x" }] }), /Nothing was saved[\s\S]*dangling reference nope\.nowhere/);
  assert.throws(() => recordTaught(service.deps, { nodes: [{ kind: "submission", name: "Half sub", family: "strangle", hub: "side" }] }), /controlPrerequisites|mechanism|earlyCounter|lateEscape/);
  assert.deepEqual(service.store.data.overlay, { nodes: {}, edges: {} });
});

test("mastery tool lists weak and decaying nodes only", () => {
  const { service } = makeService();
  const s = service.store.data;
  s.mastery["s.rnc"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  s.mastery["s.kimura"] = applyEvent(undefined, { kind: "live", rating: 4, source: "matlog" }, T0);
  const text = masteryReport(service.deps, {});
  assert.match(text, /s\.rnc \| Rear naked choke \| failing/);
  assert.doesNotMatch(text, /s\.kimura \|/);
  assert.match(masteryReport(service.deps, { filter: "all" }), /s\.kimura/);
});

test("tools are named with the plugin prefix and carry the four required schemas", () => {
  const { service } = makeService();
  const tools = teacherTools(service.deps);
  assert.deepEqual(tools.map(t => t.name).sort(), ["grappling_graph_query", "grappling_mastery", "grappling_record_practice", "grappling_record_taught"]);
  const { service: svc } = makeService();
  const out = recordPractice(svc.deps, { results: [{ id: "s.kimura", rating: 3, note: "named the wrist control" }, { id: "t.hip-escape-nope", rating: 4 }, { id: "s.rnc", rating: 9 }] });
  assert.match(out, /Recorded 1 practice result\(s\): s\.kimura=3/);
  assert.match(out, /Skipped invalid: t\.hip-escape-nope, s\.rnc/);
  assert.equal(svc.state().mastery["s.kimura"]!.state, "learned");
  assert.equal(svc.store.data.mastery["s.kimura"]!.events[0]!.source, "practice");
});

test("instructions are domain-gated and encode the teaching rules", () => {
  for (const text of [PROBER_INSTRUCTIONS, TEACHER_INSTRUCTIONS, PRACTICE_INSTRUCTIONS]) assert.match(text, /otherwise ignore it completely/);
  assert.match(PROBER_INSTRUCTIONS, /mechanics, not names/i);
  assert.match(TEACHER_INSTRUCTIONS, /breadth-first/);
  assert.match(TEACHER_INSTRUCTIONS, /[Dd]epth-first/);
  assert.match(TEACHER_INSTRUCTIONS, /principle/);
  assert.match(PRACTICE_INSTRUCTIONS, /RESISTING opponent/);
  assert.match(PRACTICE_INSTRUCTIONS, /most common counter/);
  assert.match(SPAR_INSTRUCTIONS, /NEVER concede a finish on the first attempt/);
  assert.match(SPAR_INSTRUCTIONS, /highest-percentage counter/);
  assert.match(SPAR_INSTRUCTIONS, /try the submission's lateEscape from the graph once/, "a stripped defense still faces the late escape before a tap");
});

test("holes: bottom positions with no known escape and high failure rates are reported, with drills", () => {
  const { service } = makeService();
  const s = service.store.data;
  s.mastery["side.bottom"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  s.mastery["t.smount-armbar"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  s.mastery["t.mount-armbar"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  s.mastery["t.mount-armbar"] = applyEvent(s.mastery["t.mount-armbar"], { kind: "live", rating: 1, source: "matlog" }, T0 + 1000);
  const ix = service.graph();
  const views = viewAll(s.mastery, T0 + 5000);
  const report = computeHoles(ix, views, s.mastery);
  const side = report.holes.find(h => h.positionId === "side.bottom");
  assert.equal(side?.kind, "no-exit");
  assert.ok(side!.suggestions.length > 0);
  assert.ok(report.holes.some(h => h.positionId === "mount.high.top" || h.positionId === "mount.smount.top"));
  const drills = microDrills(ix, report);
  assert.ok(drills.length >= 2 && drills.length <= 3);
  assert.equal(drills[0]!.startPosition, report.holes[0]!.positionId);
  for (const d of drills) { assert.ok(d.winCondition.length > 10); assert.ok(d.resetRule.length > 10); assert.ok(d.constraints.length >= 2); }
  // learning an escape closes the hole
  s.mastery["t.side-frame-shrimp"] = applyEvent(undefined, { kind: "drill", rating: 3, source: "matlog" }, T0);
  const closed = computeHoles(ix, viewAll(s.mastery, T0 + 5000), s.mastery);
  assert.ok(!closed.holes.some(h => h.positionId === "side.bottom" && h.kind === "no-exit"));
});

test("curriculum: skeleton first (all hubs and families), then systems in the plan order, with progress", () => {
  const ix = indexGraph(mergeGraph(undefined));
  const units = buildCurriculum(ix);
  const skeleton = units.filter(u => u.phase === "skeleton");
  const systems = units.filter(u => u.phase === "system");
  assert.equal(units.findIndex(u => u.phase === "system"), skeleton.length);
  assert.equal(skeleton.filter(u => u.id.startsWith("hub:")).length, ix.graph.hubs.length);
  assert.equal(skeleton.filter(u => u.id.startsWith("family:")).length, 5);
  assert.deepEqual(systems.map(u => u.id), ["front-headlock", "kimura-trap", "mount-triad", "survival", "judo-top", "back-control", "leg-entanglement"].map(s => `system:${s}`));
  const hubItems = new Set(skeleton.filter(u => u.id.startsWith("hub:")).flatMap(u => u.items));
  for (const n of ix.graph.nodes) if (n.kind === "position") assert.ok(hubItems.has(n.id), n.id);
  const familyItems = new Set(skeleton.filter(u => u.id.startsWith("family:")).flatMap(u => u.items));
  for (const n of ix.graph.nodes) if (n.kind === "submission") assert.ok(familyItems.has(n.id), n.id);
  const mastery = { "stand.neutral": applyEvent(undefined, { kind: "review", rating: 3, source: "manual" }, T0) };
  const views = viewAll(mastery, T0);
  const first = units[0]!;
  const p = unitProgress(first, views);
  assert.equal(p.total, first.items.length);
  assert.equal(p.known, 1);
  assert.ok(p.fraction > 0 && p.fraction < 1);
  assert.equal(nextUnit(units, views)!.id, first.id);
  const goal = unitTeachGoal(ix, units.find(u => u.id === "system:front-headlock")!, makeService().service.store.data.settings);
  assert.match(goal, /Front headlock web/);
  assert.match(goal, /145 lb/);
  assert.match(goal, /grappling_graph_query/);
  assert.match(nodeTeachGoal(ix, "s.guillotine", makeService().service.store.data.settings), /graph id s\.guillotine/);
});

test("store: atomic versioned persistence and refusal of newer schemas", () => {
  const dir = tempDir();
  const a = new StoreFile(dir).load();
  a.data.mastery["x"] = applyEvent(undefined, { kind: "live", rating: 3, source: "manual" }, T0);
  a.save();
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith(".tmp")), []);
  const b = new StoreFile(dir).load();
  assert.equal(b.data.version, 2);
  assert.equal(b.data.mastery["x"]!.counts.live, 1);
  assert.throws(() => migrateStore({ version: STORE_VERSION + 1 }), /newer than this plugin supports/);
  fs.writeFileSync(path.join(dir, "store.json"), JSON.stringify({ version: 99 }));
  assert.throws(() => new StoreFile(dir).load(), /refusing to rewrite/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "store.json"), "utf8")).version, 99);
});

test("settings default to no-gi, IBJJF white and the athlete profile; saves are normalized", () => {
  const { service } = makeService();
  const s = service.store.data.settings;
  assert.equal(s.gi, "nogi");
  assert.equal(s.ruleset, "ibjjf-white");
  assert.equal(s.profile.weightLb, 145);
  const next = service.saveSettings({ settings: { ruleset: "adcc", gi: "bogus", profile: { weightLb: -3, belt: "blue" } } });
  assert.equal(next.ruleset, "adcc");
  assert.equal(next.gi, "nogi");
  assert.equal(next.profile.weightLb, 145);
  assert.equal(next.profile.belt, "blue");
});

test("manual marks persist and a live failure is visible as failing", () => {
  const { service } = makeService();
  service.mark({ id: "s.rnc", mark: "hit-live" });
  assert.equal(service.state().mastery["s.rnc"]!.state, "hit-live");
  service.mark({ id: "s.rnc", mark: "failing" });
  assert.equal(service.state().mastery["s.rnc"]!.state, "failing");
  service.mark({ id: "s.rnc", mark: "unknown" });
  assert.equal(service.state().mastery["s.rnc"], undefined);
  assert.throws(() => service.mark({ id: "bogus", mark: "learned" }), /Unknown graph id/);
});

test("spar: start registers a per-roll agent, the position tool updates the map position, ending runs a sim debrief", async () => {
  const { service, agents, workers, emitted } = makeService();
  const session = await service.sparStart({ startPosition: "mount.top", perspective: "top", style: "guard-puller", model: MODEL });
  assert.equal(agents.sends.length, 1);
  assert.equal(agents.sends[0]!.purpose, "user");
  assert.match(agents.sends[0]!.text, /mount\.top/);
  assert.match(agents.sends[0]!.text, /opponent reaction|opponent:/);
  const def = agents.definitions[`grappling-spar-${session.key}`]!;
  assert.match(def.instructions, /NEVER concede a finish on the first attempt/);
  assert.deepEqual(def.tools!.map(t => t.name).sort(), ["grappling_graph_query", "grappling_spar_position"]);
  const trailAtStart = service.store.data.spar.find(s => s.key === session.key)!.trail.length;
  sparPosition(service.deps, session.key, { positionId: "mount.top", outcome: "reset", note: "Roll starts" });
  assert.equal(service.store.data.spar.find(s => s.key === session.key)!.trail.length, trailAtStart, "an opening reset to the start position adds no trail entry");
  const out = await def.tools!.find(t => t.name === "grappling_spar_position")!.execute("c1", { positionId: "back.hooks.top", technique: "t.mount-back-exposed", outcome: "advanced", note: "he turned" });
  assert.match(JSON.stringify(out), /Back control: both hooks/);
  assert.equal(service.state().activeSpar!.currentPosition, "back.hooks.top");
  assert.ok(emitted.includes("spar-changed"));
  assert.throws(() => sparPosition(service.deps, session.key, { positionId: "not.a.position", outcome: "advanced" }), /not a position id/);
  await assert.rejects(() => service.sparStart({ startPosition: "mount.top", perspective: "top", model: MODEL }), /already active/);
  workers.next = { status: "succeeded", result: { summary: "s", rounds: [], proposals: [], events: [{ target: "s.arm-triangle-mount", mode: "live", outcome: "success" }] } };
  const ended = await service.sparEnd({ id: session.id });
  await service.idle();
  assert.equal(ended.status, "ended");
  assert.equal(workers.calls.length, 1);
  assert.match(workers.calls[0]!.prompt, /simulated roll/);
  assert.match(workers.calls[0]!.prompt, /back\.hooks\.top via t\.mount-back-exposed: advanced/);
  const view = service.state().mastery["s.arm-triangle-mount"]!;
  assert.equal(view.state, "rehearsed");
  assert.equal(view.counts.sim, 1);
  assert.equal(view.counts.live, 0);
  assert.equal(service.state().activeSpar, null);
  await assert.rejects(() => service.sparSend({ id: session.id, text: "hi" }), /ended/);
});

test("clips validate targets, urls and pause points", () => {
  const { service } = makeService();
  const clip = service.clipAdd({ target: "t.smount-armbar", url: "https://youtu.be/abc", start: 10, end: 60, pauses: [45, 20, 99], title: "S-mount" });
  assert.deepEqual(clip.pauses, [20, 45]);
  assert.throws(() => service.clipAdd({ target: "bogus", url: "https://x.y" }), /Unknown graph id/);
  assert.throws(() => service.clipAdd({ target: "s.rnc", url: "javascript:alert(1)" }), /http\(s\)/);
  assert.throws(() => service.clipAdd({ target: "s.rnc", url: "https://a.b/c", start: 20, end: 10 }), /end must be after start/);
  service.clipRemove({ id: clip.id });
  assert.deepEqual(service.store.data.clips, []);
});

test("mastery tool reports holes, channels and recurring missing prerequisites", () => {
  const { service } = makeService();
  const s = service.store.data;
  s.mastery["side.bottom"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  s.matlog.push({
    id: "log-1", date: "2026-06-01", partnerNotes: "", text: "pinned", createdAt: T0,
    debrief: {
      status: "succeeded",
      result: {
        summary: "pinned", rounds: [], proposals: [],
        events: [{ target: "side.bottom", mode: "live", outcome: "failure", missingPrerequisite: "near underhook before the shrimp" }],
      },
    },
  });
  const text = masteryReport(service.deps, {});
  assert.match(text, /Holes \(/);
  assert.match(text, /Missing prerequisites from debriefs/);
  assert.match(text, /near underhook before the shrimp/);
  assert.match(text, /can read/);
  assert.match(masteryReport(service.deps, { filter: "holes" }), /Holes \(/);
});

test("graph query points an agent at the authored Study situations for a position", () => {
  const { service } = makeService();
  const text = queryGraph(service.deps, { center: "side.bottom" });
  assert.match(text, /Study situations for side\.bottom/);
  assert.match(text, /sit\.side\.bottom\./);
});
