import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_GRAPH } from "../src/seed/index.ts";
import { validateGraph, validateNodeShape, validateEdgeShape } from "../src/schema.ts";
import { FAMILIES, SYSTEM_IDS, type SubmissionNode } from "../src/types.ts";

test("seed graph validates with no dangling references", () => {
  const report = validateGraph(SEED_GRAPH);
  assert.deepEqual(report.errors, []);
});

test("seed has no orphan submissions or positions", () => {
  const report = validateGraph(SEED_GRAPH);
  assert.deepEqual(report.warnings, []);
});

test("seed size and coverage targets", () => {
  const positions = SEED_GRAPH.nodes.filter(n => n.kind === "position");
  const subs = SEED_GRAPH.nodes.filter((n): n is SubmissionNode => n.kind === "submission");
  assert.ok(positions.length >= 35, `positions ${positions.length}`);
  assert.ok(subs.length >= 50, `subs ${subs.length}`);
  for (const family of FAMILIES) assert.ok(subs.some(s => s.family === family), `family ${family}`);
  for (const hubId of SEED_GRAPH.hubs.map(h => h.id)) assert.ok(positions.some(p => p.kind === "position" && p.hub === hubId), `hub ${hubId} empty`);
  assert.ok(SEED_GRAPH.edges.filter(e => e.kind === "dilemma").length >= 50);
  for (const system of SYSTEM_IDS) assert.ok(SEED_GRAPH.edges.some(e => e.systems.includes(system)), `system ${system} has no edges`);
});

test("every top and bottom hub perspective is represented where expected", () => {
  const byHub = new Map<string, Set<string>>();
  for (const n of SEED_GRAPH.nodes) if (n.kind === "position") (byHub.get(n.hub) ?? byHub.set(n.hub, new Set()).get(n.hub)!).add(n.perspective);
  for (const hub of ["closed", "halfg", "side", "mount", "back", "ns", "kob", "turtle", "fh"]) {
    assert.ok(byHub.get(hub)?.has("top") && byHub.get(hub)?.has("bottom"), `${hub} lacks a perspective`);
  }
});

test("seed required content: judo throws, pins, dilemma systems", () => {
  const edgeIds = new Set(SEED_GRAPH.edges.map(e => e.id));
  for (const id of ["t.ko-uchi-gari", "t.o-soto-gari", "t.uchi-mata", "t.harai-goshi", "t.sumi-gaeshi", "t.tani-otoshi", "t.side-to-kesa", "t.kesa-to-ushiro", "t.kesa-to-kuzure", "t.kuzure-to-ns"]) assert.ok(edgeIds.has(id), id);
  const throws = SEED_GRAPH.edges.filter(e => e.kind === "technique" && e.type === "throw");
  assert.ok(throws.length >= 6);
  // arm triangle -> back take dilemma from the plan
  assert.ok(SEED_GRAPH.edges.some(e => e.kind === "dilemma" && e.from === "s.arm-triangle-mount" && e.to === "back.hooks.top"));
  // Von Flue counter to the guillotine
  assert.ok(SEED_GRAPH.edges.some(e => e.kind === "dilemma" && e.from === "s.guillotine" && e.to === "s.von-flue"));
});

test("every seed entry is marked source seed", () => {
  for (const x of [...SEED_GRAPH.nodes, ...SEED_GRAPH.edges]) assert.equal(x.source, "seed", x.id);
});

test("validator rejects dangling refs and incomplete submissions", () => {
  const broken = structuredClone(SEED_GRAPH);
  broken.edges.push({ kind: "technique", id: "t.bad", from: "nope", to: "mount.top", type: "transition", name: "x", summary: "", principles: ["p.missing"], systems: [], source: "seed" });
  const sub = broken.nodes.find((n): n is SubmissionNode => n.kind === "submission")!;
  sub.earlyCounter = "";
  sub.controlPrerequisites = [];
  const report = validateGraph(broken);
  assert.ok(report.errors.some(e => e.includes("dangling reference nope")));
  assert.ok(report.errors.some(e => e.includes("dangling principle p.missing")));
  assert.ok(report.errors.some(e => e.includes(`${sub.id}: missing earlyCounter`)));
  assert.ok(report.errors.some(e => e.includes(`${sub.id}: missing controlPrerequisites`)));
});

test("shape validators", () => {
  assert.ok(validateNodeShape({ kind: "submission", id: "s.x", name: "x", summary: "", source: "taught" }).length > 0);
  assert.deepEqual(validateEdgeShape({ kind: "dilemma", id: "d.x", from: "a", to: "b", reaction: "r", principles: [], systems: [], source: "taught", summary: "" }), []);
  assert.ok(validateEdgeShape({ kind: "dilemma", id: "d.x", from: "a", to: "b", reaction: "", principles: [], systems: [], source: "taught", summary: "" }).length > 0);
});
