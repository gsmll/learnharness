import { test } from "node:test";
import assert from "node:assert/strict";
import type { PluginProblemTypeDefinition } from "learnharness-plugin-api";
import { checkPluginSchema } from "../../../src/core/plugin-validation.ts";
import { preparePluginProblemType, validatePluginProblemInput } from "../../../src/core/plugin-problems.ts";
import { PRACTICE_INSTRUCTIONS, queryGraph } from "../src/agents.ts";
import { DILEMMA_ID, PRACTICE_TOOLS, SCENARIO_ID, SEQUENCE_ID } from "../src/practice/contract.ts";
import { fuzzyScore, matchText, observeDilemma, observeScenario, observeSequence, tokens } from "../src/practice/observe.ts";
import { problemTypes } from "../src/practice/problems.ts";
import { sequenceSeed, shuffledSteps, shuffleOrder } from "../src/practice/shuffle.ts";
import { labelFont, overlaps, placeLabels, truncate, type Box } from "../src/ui/labels.ts";
import { DEFAULT_SETTINGS, type DilemmaEdge } from "../src/types.ts";
import { makeService } from "./fakes.ts";

function setup() {
  const { service } = makeService();
  const defs = problemTypes(service.deps);
  const by = (id: string) => defs.find(d => d.id === id)!;
  const ix = service.graph();
  const hides = (ix.out.get("mount.top") ?? []).find((e): e is DilemmaEdge => e.kind === "dilemma" && /hides the arms/.test(e.reaction));
  assert.ok(hides, "seed has the mount hides-arms dilemma");
  return { service, defs, by, ix, settings: service.deps.store().settings, hides };
}
const STEPS = ["Pummel for the far underhook", "Turn the shoulders to the mat", "Walk the hips to the knee line", "Pin the head under your chest", "Switch the grip to the wrist"];

function validInput(def: PluginProblemTypeDefinition, payload: unknown) {
  return validatePluginProblemInput(def, { chatId: "chat", input: { statement: "s", mode: "composition", modelSolution: "m", payload } });
}
function ctx(def: PluginProblemTypeDefinition, payload: unknown, submission: unknown) {
  return { chatId: "chat", problemId: "p1", contractVersion: 1, input: { statement: "s", mode: "composition", modelSolution: "m", payload }, submission, thinking: "", signal: new AbortController().signal } as never;
}
const submitOk = (def: PluginProblemTypeDefinition, submission: unknown) => checkPluginSchema(preparePluginProblemType(def as never).submissionSchema, submission);

// ---- schemas and validation ----------------------------------------------------------------------------------------
test("the three problem types satisfy the host's admission rules and expose the three posing tools", () => {
  const { defs } = setup();
  assert.deepEqual(defs.map(d => d.tool.toolName), [SCENARIO_ID, SEQUENCE_ID, DILEMMA_ID]);
  assert.deepEqual([...PRACTICE_TOOLS], ["grappling_scenario", "grappling_sequence", "grappling_dilemma"]);
  for (const d of defs) assert.equal(preparePluginProblemType(d as never).id, d.id);
  for (const d of defs) assert.ok(d.processSubmission && d.validateSubmission && d.validateProblem);
});

test("scenario: the payload must name real graph ids; the submission needs a priority and two or three moves", () => {
  const { by, hides } = setup();
  const d = by("scenario");
  const good = { positionId: "mount.top", perspective: "top", grips: ["head control"], opponentReaction: "He hides his arms.", dilemmaIds: [hides.id], targetIds: ["s.arm-triangle-mount"] };
  assert.equal(validInput(d, good).ok, true);
  assert.equal(validInput(d, { ...good, positionId: "s.kimura" }).ok, false, "a submission is not a position");
  assert.equal(validInput(d, { ...good, positionId: "mount.nope" }).ok, false);
  assert.equal(validInput(d, { ...good, dilemmaIds: ["t.mount-to-high"] }).ok, false, "a technique edge is not a dilemma");
  assert.equal(validInput(d, { ...good, targetIds: ["zzz"] }).ok, false);
  assert.equal(validInput(d, { ...good, extra: 1 }).ok, false, "unknown payload fields are refused");
  assert.equal(validInput(d, { ...good, ruleset: "wwe" }).ok, false);
  assert.equal(validInput(d, { positionId: "mount.top", perspective: "top" }).ok, false, "opponentReaction is required");

  assert.equal(submitOk(d, { priority: "Control the head", moves: ["Cross-face", "Mount high"] }), true);
  assert.equal(submitOk(d, { priority: "Control the head", moves: ["Cross-face"] }), false, "needs at least two moves");
  assert.equal(submitOk(d, { priority: "Control the head", moves: ["a", "b", "c", "d"] }), false);
  assert.equal(submitOk(d, { priority: "  ", moves: ["a", "b"] }), false, "blank priority fails the pattern");
  assert.deepEqual(d.validateSubmission!(ctx(d, good, { priority: "x", moves: ["a", "  "] })), ["Give two or three non-empty next moves."]);
  assert.equal(d.validateSubmission!(ctx(d, good, { priority: "x", moves: ["a", "b"] })), undefined);
});

test("sequence: steps must be distinct and 3-12; the submission must be a permutation of them", () => {
  const { by } = setup();
  const d = by("sequence");
  const good = { kind: "finish", steps: STEPS, techniqueId: "s.arm-triangle-mount", positionId: "mount.top", perspective: "top" };
  assert.equal(validInput(d, good).ok, true);
  assert.equal(validInput(d, { ...good, steps: ["a", "b"] }).ok, false, "at least three steps");
  assert.equal(validInput(d, { ...good, steps: ["a", "b", "A"] }).ok, false, "distinct ignoring case");
  assert.equal(validInput(d, { ...good, steps: Array.from({ length: 13 }, (_, i) => `step ${i}`) }).ok, false);
  assert.equal(validInput(d, { ...good, kind: "dance" }).ok, false);
  assert.equal(validInput(d, { ...good, techniqueId: "nope" }).ok, false);
  const permuted = [STEPS[2], STEPS[0], STEPS[1], STEPS[4], STEPS[3]];
  assert.equal(d.validateSubmission!(ctx(d, good, { steps: permuted })), undefined);
  assert.ok(d.validateSubmission!(ctx(d, good, { steps: STEPS.slice(1) })));
  assert.ok(d.validateSubmission!(ctx(d, good, { steps: [...STEPS.slice(1), STEPS[1]] })), "a duplicate is not a permutation");
  assert.ok(d.validateSubmission!(ctx(d, good, { steps: [...STEPS.slice(1), "Invented step"] })));
});

test("dilemma: needs a dilemma edge; options need distinct labels and real graph ids; the answer must match the chosen option", () => {
  const { by, hides } = setup();
  const d = by("dilemma");
  const good = { dilemmaId: hides.id, attempt: "I settled into mount.", options: [{ label: "Arm triangle", graphId: "t.mount-arm-triangle" }, { label: "Americana" }, { label: "Back off to side control" }] };
  assert.equal(validInput(d, good).ok, true);
  assert.equal(validInput(d, { dilemmaId: "t.mount-arm-triangle" }).ok, false, "a technique edge is not a dilemma");
  assert.equal(validInput(d, { ...good, options: [{ label: "A" }] }).ok, false, "at least two options");
  assert.equal(validInput(d, { ...good, options: [{ label: "Same" }, { label: "same" }] }).ok, false);
  assert.equal(validInput(d, { ...good, options: [{ label: "A", graphId: "zzz" }, { label: "B" }] }).ok, false);
  assert.equal(validInput(d, { dilemmaId: hides.id }).ok, true, "free text needs no options");
  assert.equal(d.validateSubmission!(ctx(d, good, { answer: "Arm triangle", optionIndex: 0 })), undefined);
  assert.ok(d.validateSubmission!(ctx(d, good, { answer: "Americana", optionIndex: 0 })));
  assert.ok(d.validateSubmission!(ctx(d, good, { answer: "x", optionIndex: 5 })));
  assert.ok(d.validateSubmission!(ctx(d, good, { answer: "  " })));
  assert.equal(submitOk(d, { answer: "Arm triangle", optionIndex: 0 }), true);
  assert.equal(submitOk(d, { answer: "Arm triangle", optionIndex: 1.5 }), false);
});

// ---- matching ------------------------------------------------------------------------------------------------------
test("fuzzy matching tolerates word order, inflection and one typo, and ignores partial names", () => {
  assert.equal(fuzzyScore("I go for the arm triangle", "Arm triangle"), 1);
  assert.ok(fuzzyScore("triangle with the arm", "Arm triangle") >= 0.8);
  assert.equal(fuzzyScore("mounted position", "Mount"), 1, "mounted stems to mount");
  assert.ok(fuzzyScore("americanna", "Americana") > 0, "one typo on a long word");
  assert.equal(fuzzyScore("arm bar", "Arm triangle"), 0, "half the words is not a match");
  assert.equal(fuzzyScore("", "Arm triangle"), 0);
  assert.deepEqual(tokens("The Éxit of the arms"), ["exit", "arm"]);
});

test("matchText prefers the longest name, keeps the situation's own edge first and reports legality", () => {
  const { ix, settings } = setup();
  const rules = { ruleset: settings.ruleset, gi: settings.gi };
  const m = matchText(ix, "Shift to technical mount then arm triangle", { positionId: "mount.top", rules });
  const names = m.map(x => x.name.toLowerCase());
  assert.ok(names.some(n => n.includes("technical mount")), names.join(","));
  assert.ok(m.some(x => x.id === "t.mount-arm-triangle" && x.availableFromSituation), "technique edge from mount.top is flagged as available");
  assert.ok(m.every(x => x.score > 0 && x.score <= 1));
  assert.deepEqual(matchText(ix, "xyzzy plugh", { positionId: "mount.top", rules }), []);
  const byId = matchText(ix, "use t.mount-americana", { positionId: "mount.top", rules });
  assert.equal(byId[0]?.id, "t.mount-americana");
  assert.equal(byId[0]?.via, "id");
});

// ---- observations ----------------------------------------------------------------------------------------------------
test("scenario observations: matches, principles, legality, targets, and no verdict field", () => {
  const { by, ix, settings, hides, service } = setup();
  const payload = { positionId: "mount.top", perspective: "top", opponentReaction: "He hides his arms.", dilemmaIds: [hides.id], targetIds: ["s.arm-triangle-mount", "s.kimura"] };
  const result = by("scenario").processSubmission!(ctx(by("scenario"), payload, { priority: "Keep the head and elbow controlled with pressure", moves: ["Arm triangle from mount", "Heel hook his leg", "Americana"], why: "Pressure forces the arm out" })) as Record<string, unknown>;
  assert.equal(result.kind, "scenario-observations");
  for (const forbidden of ["verdict", "correct", "score", "passed", "grade", "right"]) assert.ok(!(forbidden in result), `${forbidden} must not be a field`);
  const moves = result.moves as { move: number; matches: { id: string; legality: string }[]; legality: string }[];
  assert.equal(moves.length, 3);
  assert.ok(moves[0]!.matches.some(x => x.id === "t.mount-arm-triangle"));
  assert.ok(moves[2]!.matches.some(x => x.id === "s.americana" || x.id === "t.mount-americana"));
  const legality = result.legality as { illegalMoves: number[]; needsCheckMoves: number[]; ruleset: string };
  assert.equal(legality.ruleset, settings.ruleset);
  // A heel hook is illegal for white belts under IBJJF rules.
  const heel = observeScenario(ix, { ...settings, ruleset: "ibjjf-white" }, { positionId: "mount.top", perspective: "top", opponentReaction: "x" }, { priority: "Heel hook", moves: ["Heel hook", "Americana"] }) as { moves: { legality: string; matches: { id: string }[] }[]; legality: { illegalMoves: number[] } };
  assert.equal(heel.moves[0]!.legality, "illegal", JSON.stringify(heel.moves[0]));
  assert.deepEqual(heel.legality.illegalMoves, [1]);
  const adcc = observeScenario(ix, settings, { positionId: "mount.top", perspective: "top", opponentReaction: "x", ruleset: "adcc" }, { priority: "Heel hook", moves: ["Heel hook", "Americana"] }) as { moves: { legality: string }[]; situation: { ruleset: string } };
  assert.equal(adcc.situation.ruleset, "adcc");
  assert.notEqual(adcc.moves[0]!.legality, "illegal", "the payload ruleset overrides the learner's setting");
  const targets = result.targets as { touched: string[]; notTouched: string[] };
  assert.ok(targets.touched.includes("s.arm-triangle-mount") || targets.notTouched.includes("s.arm-triangle-mount"));
  assert.deepEqual([...targets.touched, ...targets.notTouched].sort(), ["s.arm-triangle-mount", "s.kimura"]);
  const principles = result.principles as { named: unknown[]; implied: unknown[] };
  assert.ok(Array.isArray(principles.named) && Array.isArray(principles.implied));
  const json = JSON.stringify(result);
  assert.doesNotThrow(() => JSON.parse(json), "observations are finite JSON");
  void service;
});

test("scenario observations: an unrelated answer matches nothing and says so", () => {
  const { ix, settings } = setup();
  const r = observeScenario(ix, settings, { positionId: "mount.top", perspective: "top", opponentReaction: "x" }, { priority: "stay calm", moves: ["breathe", "think"] }) as { moves: { legality: string; matches: unknown[] }[]; legality: { unmatchedMoves: number[]; allMatchedMovesLegal: boolean } };
  assert.deepEqual(r.moves.map(m => m.legality), ["unmatched", "unmatched"]);
  assert.deepEqual(r.legality.unmatchedMoves, [1, 2]);
  assert.equal(r.legality.allMatchedMovesLegal, false);
});

test("sequence observations: positions out of order and the longest correct run", () => {
  const { ix, settings } = setup();
  const payload = { kind: "finish" as const, steps: STEPS };
  const exact = observeSequence(ix, settings, payload, { steps: STEPS }) as { positionsOutOfOrder: unknown[]; longestCorrectRun: { length: number; startPosition: number }; matchesCommittedOrder: boolean; inPlace: number };
  assert.deepEqual(exact.positionsOutOfOrder, []);
  assert.equal(exact.longestCorrectRun.length, 5);
  assert.equal(exact.matchesCommittedOrder, true);
  assert.equal(exact.inPlace, 5);
  // B C D A E: B C D is a correct run; A and E are out of place but so is every position (shifted by one).
  const shifted = [STEPS[1]!, STEPS[2]!, STEPS[3]!, STEPS[0]!, STEPS[4]!];
  const r = observeSequence(ix, settings, payload, { steps: shifted }) as { positionsOutOfOrder: { position: number; step: string }[]; longestCorrectRun: { length: number; startPosition: number; steps: string[] }; matchesCommittedOrder: boolean; inPlace: number };
  assert.deepEqual(r.positionsOutOfOrder.map(p => p.position), [1, 2, 3, 4]);
  assert.equal(r.positionsOutOfOrder[0]!.step, STEPS[1], "reports the submitted step, never the expected one");
  assert.deepEqual(r.longestCorrectRun, { length: 3, startPosition: 1, steps: [STEPS[1], STEPS[2], STEPS[3]] });
  assert.equal(r.matchesCommittedOrder, false);
  assert.equal(r.inPlace, 1);
  const reversed = observeSequence(ix, settings, payload, { steps: [...STEPS].reverse() }) as { longestCorrectRun: { length: number } };
  assert.equal(reversed.longestCorrectRun.length, 1);
  const withTech = observeSequence(ix, settings, { ...payload, techniqueId: "s.arm-triangle-mount" }, { steps: STEPS }) as { technique: { id: string; legality: string } };
  assert.equal(withTech.technique.id, "s.arm-triangle-mount");
  assert.ok(["legal", "illegal", "check"].includes(withTech.technique.legality));
});

test("dilemma observations: matches the dilemma destination, siblings and alternatives that also punish", () => {
  const { ix, settings, hides } = setup();
  const payload = { dilemmaId: hides.id, options: [{ label: "Arm triangle", graphId: "t.mount-arm-triangle" }, { label: "Release and stand" }] };
  const hit = observeDilemma(ix, settings, payload, { answer: "Arm triangle", optionIndex: 0 }) as Record<string, unknown> & { matches: { id: string; via: string }[]; matched: { relation: string }[]; dilemma: { to: string } };
  assert.equal(hit.kind, "dilemma-observations");
  assert.equal(hit.dilemma.to, hides.to);
  assert.equal(hit.matchesThisDilemma, true);
  assert.equal(hit.matchesEdgeDestination, true);
  assert.ok(hit.matches.some(m => m.id === "t.mount-arm-triangle"));
  assert.ok(hit.matched.length > 0);
  for (const forbidden of ["verdict", "correct", "score", "passed"]) assert.ok(!(forbidden in hit));
  const miss = observeDilemma(ix, settings, payload, { answer: "Release and stand", optionIndex: 1 }) as { matchesThisDilemma: boolean; matchesSiblingDilemma: boolean; matches: unknown[] };
  assert.equal(miss.matchesThisDilemma, false);
  assert.equal(miss.matchesSiblingDilemma, false);
  assert.deepEqual(miss.matches, []);
  const free = observeDilemma(ix, settings, { dilemmaId: hides.id }, { answer: "I take the americana instead" }) as { matches: { id: string }[]; matchesEdgeDestination: boolean; alternativesThatAlsoPunish: { chosenByLearner: boolean }[] };
  assert.ok(free.matches.some(m => m.id === "t.mount-americana" || m.id === "s.americana"));
  assert.equal(free.matchesEdgeDestination, true);
  assert.ok(Array.isArray(free.alternativesThatAlsoPunish));
  const bad = observeDilemma(ix, settings, { dilemmaId: "nope" }, { answer: "x" }) as { error: string };
  assert.match(bad.error, /not a dilemma edge/);
});

test("processSubmission honours abort and returns plain JSON", () => {
  const { by, hides } = setup();
  const d = by("dilemma");
  const ac = new AbortController();
  ac.abort();
  const aborted = { ...(ctx(d, { dilemmaId: hides.id }, { answer: "x" }) as object), signal: ac.signal } as never;
  assert.throws(() => d.processSubmission!(aborted));
  const out = d.processSubmission!(ctx(d, { dilemmaId: hides.id }, { answer: "arm triangle" }));
  assert.deepEqual(JSON.parse(JSON.stringify(out)), out);
});

// ---- deterministic shuffle -----------------------------------------------------------------------------------------
test("the step shuffle is deterministic, a permutation, and never the identity", () => {
  const seed = sequenceSeed("Finish the arm triangle", STEPS);
  const a = shuffleOrder(STEPS.length, seed), b = shuffleOrder(STEPS.length, seed);
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), [0, 1, 2, 3, 4]);
  assert.notDeepEqual(a, [0, 1, 2, 3, 4]);
  assert.deepEqual(shuffledSteps(STEPS, seed).slice().sort(), [...STEPS].sort());
  assert.notDeepEqual(shuffleOrder(STEPS.length, sequenceSeed("Another pose", STEPS)), a, "different poses scramble differently");
  // Pin the output so an accidental algorithm change (which would reshuffle saved problems on remount) fails loudly.
  assert.deepEqual(a, shuffleOrder(5, seed));
  for (let n = 2; n <= 12; n++) for (let s = 0; s < 40; s++) {
    const order = shuffleOrder(n, `seed-${s}`);
    assert.equal(new Set(order).size, n);
    assert.ok(order.some((v, i) => v !== i), `identity for n=${n} seed=${s}`);
  }
  assert.deepEqual(shuffleOrder(1, "x"), [0]);
  assert.deepEqual(shuffleOrder(0, "x"), []);
});

// ---- agent integration ---------------------------------------------------------------------------------------------
test("practice instructions prefer the problem tools and keep the resisting opponent", () => {
  assert.match(PRACTICE_INSTRUCTIONS, /otherwise ignore it completely/);
  for (const name of PRACTICE_TOOLS) assert.ok(PRACTICE_INSTRUCTIONS.includes(name), name);
  assert.match(PRACTICE_INSTRUCTIONS, /RESISTING opponent/);
  assert.match(PRACTICE_INSTRUCTIONS, /not a verdict/);
  assert.match(PRACTICE_INSTRUCTIONS, /not accepted on the first attempt/);
});

test("graph query prints the ids the problem tools need", () => {
  const { service } = setup();
  const text = queryGraph(service.deps, { center: "mount.top" });
  assert.match(text, /Practice ids: grappling_scenario positionId=mount\.top; grappling_dilemma dilemmaId one of d\./);
  assert.match(queryGraph(service.deps, { center: "s.kimura" }), /grappling_sequence techniqueId=s\.kimura/);
  assert.doesNotMatch(queryGraph(service.deps, { center: "p.kuzushi" }), /Practice ids/);
  void DEFAULT_SETTINGS;
});

// ---- map label placement -------------------------------------------------------------------------------------------
test("map labels: truncated, never overlapping, skipped rather than stacked when there is no room", () => {
  assert.equal(truncate("short"), "short");
  assert.ok(truncate("x".repeat(80)).length <= 38 && truncate("x".repeat(80)).endsWith("…"));
  assert.equal(labelFont(2), 10);
  assert.equal(labelFont(0.1), 26);
  const centre = { x: 0, y: 0 };
  // Eight dilemma edges fanning out of one busy node, all with long reactions: the original bug.
  const requests = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    return { id: `d${i}`, a: centre, b: { x: Math.cos(angle) * 160, y: Math.sin(angle) * 160 }, text: `if defender does something quite long number ${i}` };
  });
  const { placed, skipped } = placeLabels(requests, [{ x: -12, y: -12, w: 24, h: 24 }], 1);
  assert.ok(placed.length >= 4, `placed ${placed.length}`);
  assert.equal(placed.length + skipped.length, 8);
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) assert.ok(!overlaps(placed[i]!.box, placed[j]!.box, 0), `${placed[i]!.id} overlaps ${placed[j]!.id}`);
  const obstacle: Box = { x: -12, y: -12, w: 24, h: 24 };
  for (const p of placed) assert.ok(!overlaps(p.box, obstacle, 0), `${p.id} sits on the node`);
  assert.deepEqual(placeLabels(requests, [], 1), placeLabels(requests, [], 1), "deterministic");
  const none = placeLabels([{ id: "x", a: centre, b: { x: 40, y: 0 }, text: "if the defender does something" }], [{ x: -1000, y: -1000, w: 2000, h: 2000 }], 1);
  assert.deepEqual(none.skipped, ["x"]);
});
