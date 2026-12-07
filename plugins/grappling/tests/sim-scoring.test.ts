import assert from "node:assert/strict";
import test from "node:test";
import { createRoll } from "../src/sim/engine.ts";
import { awardForTransition, type AwardInput } from "../src/sim/score.ts";
import { gradeBeats } from "../src/rpg/decide.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { Option, Outcome, Situation, World } from "../src/rpg/types.ts";
import type { RollConfig, SimAnnotations } from "../src/sim/types.ts";

function cfg(start: string, seed: number): RollConfig {
  return { ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 66, roundSeconds: 300, decisionSeconds: 0, start, seed };
}

function award(over: Partial<AwardInput>) {
  return awardForTransition({
    ruleset: "ibjjf-white", actionKind: "pass", tag: "pass-knee-slice", from: "closed.top", to: "side.top",
    side: "you", label: "success", t: 0, roundSeconds: 300, ...over,
  });
}

test("a knee-slide from closed guard to half guard is not a guard pass", () => {
  assert.equal(award({ from: "closed.top", to: "halfg.top" }), null, "half guard is still guard");
  assert.equal(award({ from: "closed.top", to: "closed.top" }), null);
  assert.equal(award({ from: "closed.top", to: "side.top" })?.stabilize?.points, 3);
  assert.equal(award({ from: "closed.top", to: "kob.top" })?.stabilize?.points, 5, "pass 3 + KOB 2");
  assert.equal(award({ from: "closed.top", to: "mount.top" })?.stabilize?.points, 7, "pass 3 + mount 4");
  assert.equal(award({ from: "closed.top", to: "back.hooks.top" })?.stabilize?.points, 4, "a pass to the back is a back take");
});

test("a countered or stuffed pass never scores for the passer", () => {
  assert.equal(award({ label: "countered" }), null);
  assert.equal(award({ label: "stuffed" }), null);
  assert.equal(award({ label: "partial" })?.stabilize, undefined, "a partial pass is only an advantage");
  assert.equal(award({ label: "partial" })?.advantages, 1);
  assert.equal(award({ label: "partial", to: "halfg.top" }), null, "a partial knee-slide into half guard is not a near pass");
});

test("a sweep scores only when the bottom player ends on top", () => {
  assert.equal(award({ from: "closed.bottom", to: "side.top", actionKind: "sweep", tag: "sweep" })?.stabilize?.points, 2);
  assert.equal(award({ from: "halfg.bottom", to: "halfg.top", actionKind: "sweep", tag: "sweep" })?.stabilize?.points, 2, "top half is on top");
  assert.equal(award({ from: "closed.bottom", to: "closed.bottom", actionKind: "sweep", tag: "sweep" }), null);
  assert.equal(award({ from: "closed.top", to: "side.bottom", actionKind: "sweep", tag: "sweep", side: "them" })?.stabilize?.points, 2, "their sweep scores for them");
});

test("a takedown scores only when it ends on top on the ground", () => {
  assert.equal(award({ from: "stand.neutral", to: "mount.top", actionKind: "takedown", tag: "level-change" })?.stabilize?.points, 6, "takedown 2 + mount 4");
  assert.equal(award({ from: "stand.neutral", to: "closed.bottom", actionKind: "takedown", tag: "level-change" }), null);
  assert.equal(award({ from: "stand.neutral", to: "stand.collar-tie", actionKind: "takedown", tag: "level-change" }), null);
  assert.equal(award({ from: "closed.top", to: "halfg.top", actionKind: "takedown", tag: "level-change" }), null, "not a takedown from the guard");
});

test("the closed-guard knee slide integration scores zero, not a guard pass", () => {
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.top.postured", 1));
  const choice = roll.view().choices.find(candidate => /Knee-slide through a leg/i.test(candidate.name));
  assert.ok(choice);
  const beat = roll.step(choice.choice);
  assert.equal(beat.you.result, "success");
  assert.equal(beat.toSituation, "sit.halfg.top.crossface-underhook");
  assert.equal(beat.score.you.points, 0, "half guard is not past the legs");
  assert.ok(!beat.score.pending);
});

// ---- F10: fake successes ------------------------------------------------------------------------------------------

function fixtureSit(id: string, positionId: string): Situation {
  return {
    id, positionId, name: id, detail: "A fixture situation with enough detail to resolve a transition.",
    grips: { you: [], them: [] }, initiative: "you", danger: 0, priority: "Test the fake-success guard.",
    principles: [], source: "seed",
  };
}

function fixtureOption(id: string, from: string, outcomes: Outcome[], over: Partial<Option> = {}) {
  return {
    id, from, name: id, kind: "pass" as const, requires: [], rationale: "The fixture uses this action.",
    risk: "It may change nothing.", steps: ["Do the action."], principles: [], source: "seed" as const, outcomes, ...over,
  };
}

function fakeWorld(outcomes: Outcome[]): { world: World; sim: SimAnnotations } {
  const a = fixtureSit("sit.a", "closed.top");
  const b = fixtureSit("sit.b", "halfg.top");
  return {
    world: { start: "sit.a", situations: [a, b], options: [fixtureOption("opt.a.pass", "sit.a", outcomes)], blocked: [], threats: [] },
    sim: {
      situations: [{ situationId: "sit.a", state: { controls: [], you: { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.4, mobility: 0.5, fatigue: 0.1, head: "neutral" }, them: { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.4, mobility: 0.5, fatigue: 0.1, head: "neutral" } } }],
      options: [{ optionId: "opt.a.pass", tag: "pass-knee-slice", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.2 }],
      threats: [], micro: [],
    },
  };
}

test("a landed action that changes nothing reports no effect and cannot score", () => {
  const { world, sim } = fakeWorld([{ to: "sit.a", label: "success", weight: 1, opponentAction: "holds position" }]);
  const roll = createRoll(world, sim, cfg("sit.a", 1));
  const beat = roll.step({ kind: "option", id: "opt.a.pass" });
  assert.equal(beat.you.result, "none");
  assert.ok(beat.reasons.some(reason => /^no effect/i.test(reason.text)), JSON.stringify(beat.reasons));
  assert.equal(beat.score.you.points, 0);
  assert.equal(beat.score.you.advantages, 0);
  const grade = gradeBeats([beat]).grades[0]!;
  assert.ok(grade.rating <= 2, `a no-op must not grade as sound: ${grade.rating}`);
});

test("a success that changes a control or position is still a real success", () => {
  const options: Outcome[] = [
    { to: "sit.b", label: "success", weight: 1, opponentAction: "cannot stop the pass" },
  ];
  const { world, sim } = fakeWorld(options);
  sim.options[0]!.effects = [{ kind: "gain", by: "you", control: "crossface", quality: 2 }];
  const roll = createRoll(world, sim, cfg("sit.a", 1));
  const beat = roll.step({ kind: "option", id: "opt.a.pass" });
  assert.equal(beat.you.result, "success");
  assert.equal(beat.toSituation, "sit.b");
  assert.ok(!beat.reasons.some(reason => /^no effect/i.test(reason.text)));
});
