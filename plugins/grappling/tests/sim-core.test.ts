import assert from "node:assert/strict";
import test from "node:test";
import { createRoll, reviewRoll } from "../src/sim/engine.ts";
import { buildSim, deriveState, deriveSituationSim } from "../src/sim/defaults.ts";
import { opponentCandidates, opponentIntent } from "../src/sim/opponent.ts";
import { awardForTransition, scoringOpen, type AwardInput } from "../src/sim/score.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { Rng } from "../src/rpg/engine.ts";
import type {
  Body, Choice, MicroState, OptionSim, RollConfig, SimAnnotations,
} from "../src/sim/types.ts";
import type { Roll } from "../src/sim/api.ts";
import type { Legality } from "../src/types.ts";
import type { Option, Outcome, Situation, World } from "../src/rpg/types.ts";

const ALL_LEGAL: Legality = { "ibjjf-white": "legal", adcc: "legal", "sub-only": "legal" };
const NO_IBJJF: Legality = { "ibjjf-white": "illegal", adcc: "legal", "sub-only": "legal" };

function body(over: Partial<Body> = {}): Body {
  return { posture: 0.65, base: 0.6, square: 0.65, pressure: 0.35, mobility: 0.6, fatigue: 0, head: "neutral", ...over };
}

function aState(underhook: 1 | 2 | 3 = 3, over: Partial<MicroState> = {}): MicroState {
  return {
    controls: [{ by: "you", kind: "underhook", quality: underhook }],
    you: body(),
    them: body(),
    ...over,
  };
}

function sit(id: string, positionId: string, extra: Partial<Situation> = {}): Situation {
  return {
    id, positionId, name: id, detail: "A test situation with a precise picture of weight, posture and grips.",
    grips: { you: [], them: [] }, initiative: "you", danger: 0, priority: "Test priority.", principles: [],
    source: "seed", ...extra,
  };
}

function opt(id: string, from: string, kind: Option["kind"], outcomes: Outcome[], extra: Partial<Option> = {}): Option {
  return {
    id, from, name: id, kind, requires: [], rationale: "The test needs this option to resolve against the fixture state.",
    risk: "It fails in the test fixture.", steps: ["First action.", "Second action."], principles: [], outcomes,
    source: "seed", ...extra,
  };
}

function out(to: string, label: Outcome["label"] = "success", weight = 1, opponentAction = "reacts in the fixture"): Outcome {
  return { to, label, weight, opponentAction };
}

const duelSits: Situation[] = [
  sit("sit.a", "stand.neutral"),
  sit("sit.b", "closed.top"),
  sit("sit.c", "mount.top"),
  sit("sit.d", "mount.bottom"),
  sit("sit.e", "side.top"),
  sit("sit.win", "mount.top", { terminal: { kind: "you-win", note: "Tap." } }),
  sit("sit.lose", "mount.bottom", { terminal: { kind: "you-lose", note: "You are tapped." } }),
];

const duelOptions: Option[] = [
  opt("opt.a.shot", "sit.a", "takedown", [out("sit.c", "success")], { graphId: "t.takedown", legality: ALL_LEGAL }),
  opt("opt.a.counterme", "sit.a", "takedown", [out("sit.c", "success"), out("sit.d", "countered", 1, "Trips you backwards and settles across your chest")], { graphId: "t.counterme", legality: ALL_LEGAL }),
  opt("opt.a.armbar", "sit.a", "submission", [out("sit.x", "success")], { graphId: "s.armbar", legality: ALL_LEGAL }),
  opt("opt.a.sweep", "sit.a", "sweep", [out("sit.c", "success")], { legality: ALL_LEGAL }),
  opt("opt.a.hard", "sit.a", "transition", [out("sit.c", "success")], { graphId: "t.hard", legality: ALL_LEGAL }),
  opt("opt.a.soft", "sit.a", "transition", [out("sit.c", "success"), out("sit.a", "stuffed", 1, "posts and stays on top")], { legality: ALL_LEGAL }),
  opt("opt.a.pull", "sit.a", "retention", [out("sit.b", "success")], { name: "Pull guard", legality: ALL_LEGAL }),
  opt("opt.a.illegal", "sit.a", "submission", [out("sit.c", "success")], { name: "Heel hook from standing", legality: NO_IBJJF }),
  opt("opt.b.pass", "sit.b", "pass", [out("sit.e", "partial")], { legality: ALL_LEGAL }),
  opt("opt.b.passfull", "sit.b", "pass", [out("sit.e", "success")], { legality: ALL_LEGAL }),
];

const duelWorld: World = {
  start: "sit.a",
  situations: duelSits,
  options: duelOptions,
  blocked: [],
  threats: [],
};

function optionSim(optionId: string, over: Partial<OptionSim> = {}): OptionSim {
  return { optionId, tag: "pressure", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.1, ...over };
}

function duelSim(state: MicroState = aState()): SimAnnotations {
  return {
    situations: [{ situationId: "sit.a", state }],
    options: [
      optionSim("opt.a.shot", { tag: "level-change", effort: 0.2 }),
      optionSim("opt.a.counterme", { tag: "level-change", counteredBy: ["snap-down"], effort: 0.2 }),
      optionSim("opt.a.armbar", { tag: "finish", beats: 2, effort: 0.12 }),
      optionSim("opt.a.sweep", { tag: "sweep" }),
      optionSim("opt.a.hard", { tag: "pressure", needs: [{ kind: "control", by: "you", control: "underhook", minQuality: 2, hard: true, why: "deep underhook" }] }),
      optionSim("opt.a.soft", { tag: "pressure", needs: [{ kind: "control", by: "you", control: "underhook", minQuality: 2, why: "deep underhook" }] }),
      optionSim("opt.a.pull", { tag: "reguard" }),
      optionSim("opt.a.illegal", { tag: "finish" }),
      optionSim("opt.b.pass", { tag: "pass", beats: 2 }),
      optionSim("opt.b.passfull", { tag: "pass", beats: 2 }),
    ],
    threats: [],
    micro: [],
  };
}

function cfg(over: Partial<RollConfig> = {}): RollConfig {
  return {
    ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 66,
    roundSeconds: 300, decisionSeconds: 0, start: "sit.a", seed: 42, ...over,
  };
}

function rollWith(state: MicroState = aState(), over: Partial<RollConfig> = {}): Roll {
  return createRoll(duelWorld, duelSim(state), cfg(over));
}

test("determinism: the same seed and choices produce identical beats", () => {
  const choices: Choice[] = [{ kind: "option", id: "opt.a.shot" }, { kind: "wait" }, { kind: "option", id: "opt.a.armbar" }, { kind: "wait" }];
  const a = rollWith();
  const b = rollWith();
  for (const choice of choices) {
    a.step(choice);
    b.step(choice);
  }
  assert.equal(JSON.stringify(a.view().beats), JSON.stringify(b.view().beats));
});

test("hard needs gate: the same action fails on a shallow underhook and succeeds on a deep one", () => {
  const shallowBeat = rollWith(aState(1)).step({ kind: "option", id: "opt.a.hard" });
  assert.equal(shallowBeat.you.result, "failed");
  assert.ok(shallowBeat.reasons.some(r => r.kind === "need" && /underhook/.test(r.text)), JSON.stringify(shallowBeat.reasons));
  const deep = rollWith(aState(3));
  const beat = deep.step({ kind: "option", id: "opt.a.hard" });
  assert.equal(beat.you.result, "success");
  assert.equal(beat.toSituation, "sit.c");
});

test("soft needs scale the odds instead of gating", () => {
  const shallow = rollWith(aState(1));
  const deep = rollWith(aState(3));
  const odds = (r: Roll) => r.view().choices.find(c => c.choice.kind === "option" && c.choice.id === "opt.a.soft")?.odds ?? 0;
  assert.ok(odds(shallow) < odds(deep), `${odds(shallow)} should be below ${odds(deep)}`);
  assert.ok(odds(shallow) > 0, "soft needs must not hard-gate");
});

test("a counteredBy tag flips the authored outcome to its failure branch", () => {
  const roll = rollWith();
  const beat = roll.whatIf({ kind: "option", id: "opt.a.counterme" }, "snap-down");
  assert.notEqual(beat.you.result, "success");
  assert.equal(beat.toSituation, "sit.d");
  assert.ok(beat.reasons.some(r => r.kind === "counter"));
  assert.equal(roll.view().situationId, "sit.a", "whatIf must not commit");
  assert.equal(roll.view().beats.length, 0);
});

test("a counter that puts them on top scores for them", () => {
  const world: World = {
    ...duelWorld,
    threats: [{ id: "thr.cross", from: "sit.a", name: "Snap down into a single leg", weight: 10, to: "sit.d", tell: "His hands snap your head down.", answers: [], source: "seed" }],
  };
  const roll = createRoll(world, buildSim(world, duelSim()), cfg());
  const first = roll.step({ kind: "option", id: "opt.a.counterme" });
  assert.equal(first.you.result, "countered");
  assert.equal(first.toSituation, "sit.d");
  assert.equal(first.score.them.points, 0, "the counter must stabilize first");
  const second = roll.step({ kind: "wait" });
  assert.equal(second.score.them.points, 6, "counter trip 2 + mount 4");
});

test("an illegal option is rejected by the engine even if the caller submits it directly", () => {
  const roll = rollWith();
  assert.ok(!roll.view().choices.some(c => c.choice.kind === "option" && c.choice.id === "opt.a.illegal"));
  const beat = roll.step({ kind: "option", id: "opt.a.illegal" });
  assert.equal(beat.you.result, "failed");
  assert.ok(beat.reasons.some(r => /not legal/i.test(r.text)));
});

test("defaults fill a completely un-annotated world", () => {
  const bare: World = {
    start: "sit.bare",
    situations: [sit("sit.bare", "stand.neutral")],
    options: [opt("opt.bare.shot", "sit.bare", "takedown", [out("sit.bare", "success"), out("sit.bare", "stuffed")], { requires: ["Their lead leg is forward and light"] })],
    blocked: [{ id: "blk.bare.heel", from: "sit.bare", name: "Heel hook", kind: "illegal", reason: "Illegal in this test world, just to exercise the fallback.", source: "seed" }],
    threats: [{ id: "thr.bare.snap", from: "sit.bare", name: "They snap your head", weight: 5, to: "sit.bare", tell: "A hand drives down on the back of your head.", answers: [], source: "seed" }],
  };
  const built = buildSim(bare, { situations: [], options: [], threats: [], micro: [] });
  assert.equal(built.situations.length, 1);
  assert.equal(built.options.length, 1);
  assert.equal(built.threats.length, 1);
  assert.ok(built.situations[0]!.state.controls.length >= 0);
  assert.ok(built.options[0]!.tag.length > 0);
  assert.ok(built.options[0]!.forces.length > 0);
  assert.ok(built.threats[0]!.tag.length > 0);
  const roll = createRoll(bare, built, cfg({ start: "sit.bare" }));
  const beat = roll.step({ kind: "option", id: "opt.bare.shot" });
  assert.ok(["success", "partial", "failed", "countered"].includes(beat.you.result));
  assert.ok(roll.view().choices.length > 0);
});

test("carry-over: fatigue persists, positional controls drop, generic ties survive", () => {
  const state: MicroState = {
    controls: [{ by: "you", kind: "underhook", quality: 2 }, { by: "you", kind: "closed-guard", quality: 2 }],
    you: body({ fatigue: 0.3 }),
    them: body({ fatigue: 0.2 }),
  };
  const beat = rollWith(state).whatIf({ kind: "option", id: "opt.a.shot" }, "pressure");
  const after = beat.stateAfter;
  assert.equal(beat.toSituation, "sit.c");
  assert.ok(after.you.fatigue > 0.3, "fatigue must persist");
  assert.ok(after.controls.some(c => c.by === "you" && c.kind === "underhook"), "the underhook carries");
  assert.ok(!after.controls.some(c => c.kind === "closed-guard"), "closed guard must be invalidated by the position change");
});

test("IBJJF: takedown and mount points stabilize on the next beat", () => {
  const roll = rollWith();
  const first = roll.step({ kind: "option", id: "opt.a.shot" });
  assert.equal(first.score.you.points, 0, "points are not awarded on the transition beat");
  assert.ok(first.reasons.some(r => /3-second/.test(r.text)));
  const second = roll.step({ kind: "wait" });
  assert.equal(second.score.you.points, 6, "takedown 2 + mount 4 after the hold");
  const third = roll.step({ kind: "wait" });
  assert.equal(third.score.you.points, 6, "the pending award is not repeated");
});

test("IBJJF: a partially completed pass gives an advantage and stabilizes its points", () => {
  const roll = rollWith(aState(), { start: "sit.b" });
  const first = roll.step({ kind: "option", id: "opt.b.pass" });
  assert.equal(first.you.result, "partial");
  assert.equal(first.score.you.points, 0);
  assert.equal(first.score.you.advantages, 1);
  const second = roll.step({ kind: "wait" });
  assert.equal(second.score.you.points, 0, "a partial pass is an advantage, not points");
  assert.equal(second.score.you.advantages, 1);
});

test("ADCC: no points in the first half, points on arrival in the second half", () => {
  assert.equal(scoringOpen("adcc", 0, 10), false);
  assert.equal(scoringOpen("adcc", 5, 10), true);
  const roll = rollWith(aState(), { ruleset: "adcc", roundSeconds: 10 });
  roll.step({ kind: "wait" });
  roll.step({ kind: "wait" });
  const third = roll.step({ kind: "option", id: "opt.a.shot" });
  assert.equal(third.t, 5);
  assert.equal(third.score.you.points, 6, "takedown + mount, awarded immediately");
});

test("ADCC: pulling guard is a negative", () => {
  const roll = rollWith(aState(), { ruleset: "adcc", roundSeconds: 300 });
  const beat = roll.step({ kind: "option", id: "opt.a.pull" });
  assert.equal(beat.toSituation, "sit.b");
  assert.equal(beat.score.you.penalties, 1);
  assert.equal(beat.score.you.points, -1);
});

test("submission-only never scores positions", () => {
  const roll = rollWith(aState(), { ruleset: "sub-only" });
  const beat = roll.step({ kind: "option", id: "opt.a.shot" });
  assert.equal(beat.score.you.points, 0);
  assert.equal(beat.score.you.advantages, 0);
  const next = roll.step({ kind: "wait" });
  assert.equal(next.score.you.points, 0);
});

test("the UI's wait is a hesitation; a plan step runs and is consumed", () => {
  const roll = rollWith();
  const hesitation = roll.step({ kind: "wait" });
  assert.equal(hesitation.you.result, "none");
  assert.equal(hesitation.t, 0);
  assert.equal(roll.view().t, 2.5);

  roll.setPlan([{ choice: { kind: "option", id: "opt.a.shot" } }]);
  const planned = roll.step({ kind: "wait" });
  assert.deepEqual(planned.you.choice, { kind: "option", id: "opt.a.shot" });
  assert.equal(planned.you.result, "success");
  assert.equal(roll.view().plan.length, 0);
});

test("conditional plan steps skip when the previous opponent tag does not match", () => {
  const roll = rollWith();
  roll.setPlan([
    { choice: { kind: "option", id: "opt.a.armbar" }, ifTheyDo: ["never-emitted"] },
    { choice: { kind: "option", id: "opt.a.sweep" } },
  ]);
  const beat = roll.step({ kind: "wait" });
  assert.deepEqual(beat.you.choice, { kind: "option", id: "opt.a.sweep" });
  assert.equal(roll.view().plan.length, 1, "the conditional step stays queued for a future beat");
});

test("rewind restores state and the RNG stream", () => {
  const roll = rollWith();
  roll.step({ kind: "option", id: "opt.a.shot" });
  const before = roll.step({ kind: "wait" });
  roll.rewind(1);
  assert.equal(roll.view().situationId, "sit.c");
  assert.equal(roll.view().score.you.points, 0);
  const again = roll.step({ kind: "wait" });
  assert.equal(JSON.stringify(again), JSON.stringify(before));
  roll.rewind(99);
  assert.equal(roll.view().situationId, "sit.a");
  assert.equal(roll.view().beats.length, 0);
  assert.equal(roll.view().score.you.points, 0);
});

test("whatIf leaves the committed run untouched", () => {
  const roll = rollWith();
  roll.step({ kind: "option", id: "opt.a.shot" });
  const before = JSON.stringify(roll.view());
  roll.whatIf({ kind: "option", id: "opt.a.armbar" }, "defend-neck");
  assert.equal(JSON.stringify(roll.view()), before);
});

test("record replay reproduces the run exactly", () => {
  const roll = rollWith();
  const choices: Choice[] = [{ kind: "option", id: "opt.a.shot" }, { kind: "wait" }, { kind: "option", id: "opt.a.armbar" }, { kind: "wait" }];
  for (const choice of choices) roll.step(choice);
  const record = roll.record();
  const replay = createRoll(duelWorld, duelSim(), record.config, record);
  assert.equal(JSON.stringify(replay.view().beats), JSON.stringify(roll.view().beats));
  assert.equal(replay.view().score.you.points, roll.view().score.you.points);
  assert.equal(replay.view().t, roll.view().t);
});

test("replay ignores a plan that was queued after a true hesitation", () => {
  const roll = rollWith();
  roll.step({ kind: "wait" });
  roll.setPlan([{ choice: { kind: "option", id: "opt.a.armbar" } }]);
  roll.step({ kind: "option", id: "opt.a.sweep" });
  const record = roll.record();
  const replay = createRoll(duelWorld, duelSim(), record.config, record);
  assert.equal(JSON.stringify(replay.view().beats), JSON.stringify(roll.view().beats));
});

test("better picks the higher-value alternative by one-ply expectimax", () => {
  const world: World = {
    start: "sit.guard",
    situations: [sit("sit.guard", "closed.bottom"), sit("sit.c", "mount.top"), sit("sit.x", "side.bottom")],
    options: [
      opt("opt.a.armbar", "sit.guard", "submission", [out("sit.x", "success")], { graphId: "s.armbar", legality: ALL_LEGAL }),
      opt("opt.a.sweep", "sit.guard", "sweep", [out("sit.c", "success")], { legality: ALL_LEGAL }),
    ],
    blocked: [],
    threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.guard", state: aState() }],
    options: [optionSim("opt.a.armbar", { tag: "finish" }), optionSim("opt.a.sweep", { tag: "sweep" })],
    threats: [],
    micro: [],
  };
  const roll = createRoll(world, sim, cfg({ start: "sit.guard" }));
  const beat = roll.step({ kind: "option", id: "opt.a.armbar" });
  assert.equal(beat.you.result, "success");
  assert.ok(beat.better, "the sweep is a better choice");
  assert.equal(beat.better?.choice.kind, "option");
  assert.equal(beat.better?.choice.kind === "option" ? beat.better.choice.id : "", "opt.a.sweep");
  assert.match(beat.better?.why ?? "", /cleaner line/i);
});

test("reviewRoll reports the mistake and graph mastery evidence", () => {
  const roll = rollWith(aState(1));
  roll.step({ kind: "option", id: "opt.a.hard" });
  const review = reviewRoll(roll);
  assert.ok(review.summary.includes("beats"));
  assert.ok(review.moments.some(m => m.kind === "mistake"));
  assert.deepEqual(review.evidence.find(e => e.graphId === "t.hard"), { graphId: "t.hard", success: false });

  const good = rollWith(aState(3));
  good.step({ kind: "option", id: "opt.a.shot" });
  good.step({ kind: "wait" });
  const goodReview = reviewRoll(good);
  assert.deepEqual(goodReview.evidence.find(e => e.graphId === "t.takedown"), { graphId: "t.takedown", success: true });
  assert.ok(goodReview.moments.some(m => m.kind === "turning-point" && /scored 6/.test(m.text)));

  const fromRecord = reviewRoll(good.record(), duelWorld, duelSim(aState(3)));
  assert.equal(fromRecord.summary, goodReview.summary);
});

test("the scoring table awards the right position points at the right time", () => {
  const award = (over: Partial<AwardInput>) => awardForTransition({
    ruleset: "ibjjf-white", actionKind: "pass", tag: "pass-knee-slice", from: "closed.bottom", to: "side.top",
    side: "you", label: "success", t: 0, roundSeconds: 300, ...over,
  });
  assert.equal(award({})?.stabilize?.points, 3, "IBJJF pass points wait for the next beat");
  assert.equal(award({})?.points, 0);
  assert.equal(award({ from: "side.top", to: "mount.top", actionKind: "transition", tag: "pressure" })?.stabilize?.points, 4);
  assert.equal(award({ from: "side.top", to: "kob.top", actionKind: "transition", tag: "pressure" })?.stabilize?.points, 2);
  assert.equal(award({ from: "side.top", to: "back.hooks.top", actionKind: "back-take", tag: "back-take" })?.stabilize?.points, 4, "a back take is 4, not 4 + 4");
  assert.equal(award({ from: "closed.bottom", to: "back.hooks.top", actionKind: "transition", tag: "pressure" })?.stabilize?.points, 4, "a transition straight to the back is a back take, not a pass plus back");
  assert.equal(award({ from: "closed.bottom", to: "kob.top", actionKind: "pass", tag: "pass-knee-slice" })?.stabilize?.points, 5, "a pass to knee-on-belly is pass 3 + KOB 2");
  assert.equal(award({ from: "mount.top", to: "back.hooks.top", actionKind: "transition", tag: "pressure" }), null, "switching mount to back does not score twice");
  assert.equal(award({ from: "stand.neutral", to: "closed.bottom", actionKind: "takedown", tag: "level-change" }), null, "a takedown into bottom guard does not score");
  assert.equal(award({ from: "closed.top", to: "closed.bottom", actionKind: "sweep", tag: "sweep", side: "them" })?.stabilize?.points, 2, "their sweep from closed guard scores");
  assert.equal(award({ from: "mount.top", to: "mount.bottom", actionKind: "sweep", tag: "sweep", side: "them" })?.stabilize?.points, 2, "their reversal from under mount scores");
  assert.equal(award({ ruleset: "adcc", from: "closed.bottom", to: "mount.top", t: 200 })?.points, 7, "ADCC pass 3 + mount 4 on arrival");
  assert.equal(award({ ruleset: "sub-only" }), null);
});

test("fatigue, size, level and pressure scale the odds", () => {
  const odds = (roll: Roll) => roll.view().choices.find(c => c.choice.kind === "option" && c.choice.id === "opt.a.soft")?.odds ?? 0;
  const base = odds(rollWith(aState(3)));
  assert.ok(odds(rollWith(aState(3, { you: body({ fatigue: 0.85, base: 0.6, mobility: 0.6 }) }))) < base, "fatigue lowers the odds");
  assert.ok(odds(rollWith(aState(3), { opponentKg: 100 })) < base, "a heavier opponent lowers the odds");
  assert.ok(odds(rollWith(aState(3), { level: "advanced" })) < base, "an advanced opponent lowers the odds");
  assert.ok(odds(rollWith(aState(3, { them: body({ pressure: 0.95 }), you: body({ pressure: 0.1 }) }))) < base, "their pressure lowers the odds");
});

test("opponent styles prefer their own actions", () => {
  const intentFor = (positionId: string, threats: World["threats"], style: RollConfig["style"], ruleset: RollConfig["ruleset"]) => {
    const s = sit("sit.style", positionId);
    const world: World = {
      start: "sit.style",
      situations: [s, sit("sit.style.next", "side.bottom")],
      options: [],
      blocked: [],
      threats: threats.map((threat, index) => ({ ...threat, from: s.id, id: `thr.${index}`, to: "sit.style.next" })),
    };
    const sim = buildSim(world, { situations: [], options: [], threats: [], micro: [] });
    return opponentIntent({ world, sim, situationId: s.id, state: deriveState(s), style, level: "equal", ruleset, rng: { next: () => 0.5 } });
  };
  const passWorld: World["threats"] = [
    { id: "thr.pass", from: "", name: "Knee slice pass", weight: 10, to: "", tell: "Knee across the thigh.", answers: [], source: "seed" },
    { id: "thr.armbar", from: "", name: "Armbar", weight: 4, to: "", tell: "Climbs the legs high.", answers: [], source: "seed" },
    { id: "thr.heel", from: "", name: "Heel hook", weight: 10, to: "", tell: "Threads the leg inside.", answers: [], source: "seed" },
    { id: "thr.snap", from: "", name: "Snap down", weight: 8, to: "", tell: "Pulls your head down.", answers: [], source: "seed" },
    { id: "thr.drag", from: "", name: "Leg drag", weight: 8, to: "", tell: "Drags the leg across.", answers: [], source: "seed" },
  ];
  const sweepWorld: World["threats"] = [
    { id: "thr.sweep", from: "", name: "Hip bump sweep", weight: 12, to: "", tell: "Sits up into your chest.", answers: [], source: "seed" },
    { id: "thr.armbar", from: "", name: "Armbar", weight: 4, to: "", tell: "Climbs the legs high.", answers: [], source: "seed" },
  ];
  const standWorld: World["threats"] = [
    { id: "thr.shot", from: "", name: "Single leg", weight: 10, to: "", tell: "Drops to the lead leg.", answers: [], source: "seed" },
    { id: "thr.snap", from: "", name: "Snap down", weight: 10, to: "", tell: "Pulls your head down.", answers: [], source: "seed" },
  ];
  const legWorld: World["threats"] = [
    { id: "thr.heel", from: "", name: "Heel hook", weight: 10, to: "", tell: "Threads the leg inside.", answers: [], source: "seed" },
    { id: "thr.ankle", from: "", name: "Straight ankle lock", weight: 8, to: "", tell: "Pinches the ankle.", answers: [], source: "seed" },
  ];
  assert.match(intentFor("open.bottom", passWorld, "pressure-passer", "ibjjf-white").likely[0]?.name ?? "", /knee slice/i);
  assert.match(intentFor("open.top", sweepWorld, "guard-player", "ibjjf-white").likely[0]?.name ?? "", /sweep/i);
  assert.match(intentFor("stand.neutral", standWorld, "wrestler", "ibjjf-white").likely[0]?.name ?? "", /single leg/i);
  assert.match(intentFor("ashi.bottom", legWorld, "leg-locker", "adcc").likely[0]?.name ?? "", /heel hook/i);
  assert.ok((intentFor("open.bottom", passWorld, "balanced", "ibjjf-white").likely[0]?.p ?? 1) < 0.5, "balanced must not lock onto one action");
  const legIbjjf = intentFor("ashi.bottom", legWorld, "leg-locker", "ibjjf-white");
  assert.ok(!legIbjjf.likely.some(l => /heel hook/i.test(l.name)), "illegal leg finishes are filtered under IBJJF white");
  assert.ok(!intentFor("ashi.bottom", legWorld, "leg-locker", "sub-only").likely.some(l => /heel hook/i.test(l.name)), "illegal leg finishes are filtered under sub-only");
  const read = intentFor("stand.neutral", standWorld, "wrestler", "ibjjf-white");
  assert.ok(read.text.length > 10 && read.forces.length > 0, "intent is readable and carries force arrows");
});

test("telegraphed multi-beat actions make the opponent counter more often", () => {
  const cross: World = {
    ...duelWorld,
    threats: [{ id: "thr.cross", from: "sit.a", name: "Snap down", weight: 1, to: "sit.d", tell: "His hand snaps the back of your head.", answers: [], source: "seed" }],
  };
  const sim = buildSim(cross, duelSim());
  const base = {
    world: cross, sim, situationId: "sit.a", state: aState(), style: "balanced" as const, level: "advanced" as const,
    ruleset: "ibjjf-white" as const, rng: { next: () => 0.5 },
  };
  const weight = (telegraph?: { tag: string; counteredBy: string[]; name: string }, level: "beginner" | "advanced" = "advanced") =>
    opponentCandidates({ ...base, level, ...(telegraph ? { telegraph } : {}) }).find(c => c.tag === "snap-down")?.weight ?? 0;
  const hidden = weight();
  const telegraphed = weight({ tag: "finish", counteredBy: ["snap-down"], name: "Armbar" });
  const beginner = weight({ tag: "finish", counteredBy: ["snap-down"], name: "Armbar" }, "beginner");
  assert.ok(telegraphed > hidden * 3, `${telegraphed} should dwarf ${hidden}`);
  assert.ok(telegraphed > beginner, "an advanced opponent reads the telegraph better than a beginner");
});

test("a random roll on the real WORLD never throws or gets stuck", () => {
  assert.ok(WORLD.situations.length > 300);
  const configs: RollConfig[] = [
    cfg({ start: WORLD.start, seed: 1, ruleset: "ibjjf-white", style: "pressure-passer", level: "beginner", opponentKg: 78, roundSeconds: 300 }),
    cfg({ start: WORLD.start, seed: 2, ruleset: "adcc", style: "leg-locker", level: "advanced", opponentKg: 84, roundSeconds: 300 }),
    cfg({ start: WORLD.start, seed: 3, ruleset: "sub-only", style: "guard-player", level: "equal", opponentKg: 60, roundSeconds: 300 }),
    cfg({ start: WORLD.start, seed: 4, ruleset: "ibjjf-white", style: "wrestler", level: "equal", opponentKg: 66, roundSeconds: 300 }),
  ];
  for (const config of configs) {
    const roll = createRoll(WORLD, SIM, config);
    const rng = new Rng(config.seed);
    for (let i = 0; i < 60; i++) {
      const view = roll.view();
      if (view.over) break;
      assert.ok(view.choices.length > 0, `no choices at ${view.situationId}`);
      assert.ok(WORLD.situations.some(s => s.id === view.situationId), `unknown situation ${view.situationId}`);
      const choice = view.choices[Math.floor(rng.next() * view.choices.length)]!.choice;
      const beat = roll.step(choice);
      assert.ok(Number.isFinite(beat.score.you.points));
      assert.ok(Number.isFinite(beat.score.them.points));
    }
    const record = roll.record();
    const replay = createRoll(WORLD, SIM, config, record);
    assert.equal(JSON.stringify(replay.view().beats), JSON.stringify(roll.view().beats), `replay mismatch for seed ${config.seed}`);
  }
});

test("200 random beats on the WORLD stay live", () => {
  const config = cfg({ start: WORLD.start, seed: 99, roundSeconds: 900, style: "balanced", level: "equal", opponentKg: 72 });
  const roll = createRoll(WORLD, SIM, config);
  const rng = new Rng(99);
  let beats = 0;
  for (let i = 0; i < 200; i++) {
    const view = roll.view();
    if (view.over) break;
    assert.ok(view.choices.length > 0, `stuck at beat ${i} in ${view.situationId}`);
    roll.step(view.choices[Math.floor(rng.next() * view.choices.length)]!.choice);
    beats++;
  }
  assert.ok(beats > 0);
  assert.ok(roll.view().over || roll.view().choices.length > 0, "the roll is never left with no way forward");
});

test("defaults give every situation in the WORLD a valid state", () => {
  const built = buildSim(WORLD, SIM);
  assert.equal(built.situations.length, WORLD.situations.length);
  for (const situation of WORLD.situations) {
    const sim = built.situations.find(s => s.situationId === situation.id);
    assert.ok(sim, `no sim for ${situation.id}`);
    const derived = deriveSituationSim(situation);
    assert.equal(derived.situationId, situation.id);
    assert.ok(derived.state.controls.every(c => c.quality >= 1 && c.quality <= 3));
  }
});
