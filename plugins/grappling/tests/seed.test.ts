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

test("no unresolved legality remains in submissions, techniques or positions", () => {
  const all = [...SEED_GRAPH.nodes, ...SEED_GRAPH.edges];
  for (const x of all) {
    const l = "legality" in x ? x.legality : undefined;
    if (!l) continue;
    for (const r of ["ibjjf-white", "adcc", "sub-only"] as const) assert.ok(l[r] === "legal" || l[r] === "illegal", `${x.id} ${r}: ${l[r]}`);
  }
  for (const n of SEED_GRAPH.nodes) if (n.kind === "submission") assert.ok(n.legality, n.id);
});

test("legality spot checks against the cited rulebooks", () => {
  const subs = new Map(SEED_GRAPH.nodes.filter((n): n is SubmissionNode => n.kind === "submission").map(s => [s.id, s]));
  const L = (id: string) => subs.get(id)!.legality;
  // IBJJF white: leg attacks other than the (2027-banned) straight ankle lock, slicers, wrist locks and cranks are illegal
  for (const id of ["s.kneebar", "s.toe-hold", "s.inside-heel-hook", "s.outside-heel-hook", "s.estima-lock", "s.calf-slicer", "s.bicep-slicer", "s.wrist-lock", "s.can-opener", "s.twister", "s.straight-ankle"]) assert.equal(L(id)["ibjjf-white"], "illegal", id);
  for (const id of ["s.banana-split", "s.omoplata", "s.triangle", "s.ezekiel", "s.guillotine", "s.arm-triangle-mount", "s.waki-gatame", "s.rnc"]) assert.equal(L(id)["ibjjf-white"], "legal", id);
  // ADCC pro: all leg locks, wrist locks, can opener and twister are legal; cranks that trap both shoulders are not
  for (const id of ["s.kneebar", "s.inside-heel-hook", "s.calf-slicer", "s.wrist-lock", "s.can-opener", "s.twister", "s.banana-split"]) assert.equal(L(id).adcc, "legal", id);
  assert.equal(L("s.crucifix-crank").adcc, "illegal");
  // EBI-style beginner rules ban twisting leg locks, slicers, kneebars, twisters and can openers
  for (const id of ["s.inside-heel-hook", "s.toe-hold", "s.calf-slicer", "s.bicep-slicer", "s.kneebar", "s.twister", "s.can-opener"]) assert.equal(L(id)["sub-only"], "illegal", id);
  assert.equal(L("s.straight-ankle")["sub-only"], "legal");
  const slam = SEED_GRAPH.edges.find(e => e.id === "t.closed-slam");
  assert.ok(slam?.kind === "technique" && slam.legality && slam.legality["ibjjf-white"] === "illegal" && slam.legality["sub-only"] === "illegal");
});

test("every submission has non-trivial attributes", () => {
  for (const n of SEED_GRAPH.nodes) {
    if (n.kind !== "submission") continue;
    assert.ok(n.summary.length >= 30, `${n.id} summary`);
    assert.ok(n.mechanism.length >= 50, `${n.id} mechanism (${n.mechanism.length})`);
    assert.ok(n.earlyCounter.length >= 30, `${n.id} earlyCounter (${n.earlyCounter.length})`);
    assert.ok(n.lateEscape.length >= 30, `${n.id} lateEscape (${n.lateEscape.length})`);
    assert.ok(n.controlPrerequisites.length >= 2, `${n.id} prerequisites`);
    for (const p of n.controlPrerequisites) assert.ok(p.length >= 15, `${n.id} prerequisite "${p}"`);
    assert.notEqual(n.earlyCounter, n.lateEscape, `${n.id} early/late identical`);
  }
});

test("judo staples and kesa family transitions are present with kuzushi in the description", () => {
  const edges = new Map(SEED_GRAPH.edges.map(e => [e.id, e]));
  for (const id of ["t.ko-uchi-gari", "t.o-soto-gari", "t.uchi-mata", "t.harai-goshi", "t.sumi-gaeshi", "t.tani-otoshi", "t.kata-guruma", "t.de-ashi-harai", "t.okuri-ashi-harai"]) {
    const e = edges.get(id);
    assert.ok(e && e.kind === "technique" && e.type === "throw", id);
    assert.match(e.summary, /balance|kuzushi|sweep|step|break/i, `${id} entry description`);
  }
  for (const id of ["t.side-to-kesa", "t.kesa-to-ushiro", "t.kesa-to-kuzure", "t.kuzure-to-ns", "t.kuzure-kata-gatame"]) assert.ok(edges.has(id), id);
  // Kodokan kuzushi corners: reaps go to the rear corner, hip/thigh throws to the front corner
  assert.match(edges.get("t.o-soto-gari")!.summary, /rear/i);
  assert.match(edges.get("t.ko-uchi-gari")!.summary, /rear/i);
  assert.match(edges.get("t.uchi-mata")!.summary, /front/i);
  assert.match(edges.get("t.harai-goshi")!.summary, /front/i);
});

test("audit corrections: anaconda, kimura, americana, can opener, bicep slicer, mount turtle", () => {
  const subs = new Map(SEED_GRAPH.nodes.filter((n): n is SubmissionNode => n.kind === "submission").map(s => [s.id, s]));
  const edges = new Map(SEED_GRAPH.edges.map(e => [e.id, e]));
  const anaconda = edges.get("t.fh-anaconda");
  assert.ok(anaconda && anaconda.kind === "technique" && /far armpit/i.test(anaconda.summary), "anaconda threads through the far armpit");
  assert.match(subs.get("s.anaconda")!.controlPrerequisites.join(" "), /far armpit/i);
  assert.match(subs.get("s.kimura")!.earlyCounter, /glued to your ribs/i);
  assert.match(subs.get("s.kimura")!.earlyCounter, /Do not straighten/i);
  assert.ok(subs.get("s.kimura")!.controlPrerequisites.every(p => !/shoulder and head below/i.test(p)), "kimura prereq no longer says shoulder/head below");
  assert.match(subs.get("s.americana")!.summary, /lift the elbow|elbow lifts/i);
  assert.match(subs.get("s.americana")!.mechanism, /elbow lifts/i);
  assert.match(subs.get("s.can-opener")!.earlyCounter, /open(?:ing)? the guard/i);
  assert.doesNotMatch(subs.get("s.can-opener")!.lateEscape, /^Stand up/i);
  const slicer = edges.get("t.closed-bicep-slicer");
  assert.ok(slicer && slicer.kind === "technique" && /flexion|fold/i.test(slicer.summary), "bicep slicer folds the arm");
  const mountTurtle = edges.get("t.mount-to-turtle");
  assert.ok(mountTurtle && mountTurtle.kind === "technique" && /last resort/i.test(mountTurtle.name), "mount turtle is a last resort");
  assert.match(subs.get("s.wrist-lock")!.lateEscape, /forearm/i);
  assert.ok(subs.get("s.back-triangle")!.lateEscape.length > 100, "back triangle late escape is not a one-liner");
});
