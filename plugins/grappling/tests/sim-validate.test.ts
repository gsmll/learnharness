import assert from "node:assert/strict";
import test from "node:test";
import { validateMicro, validateSim } from "../src/sim/validate.ts";
import { buildSim } from "../src/sim/defaults.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { Force, MicroState, OptionSim, SimAnnotations, SituationSim, ThreatSim } from "../src/sim/types.ts";
import type { Legality } from "../src/types.ts";
import type { Option, Outcome, Situation, Threat, World } from "../src/rpg/types.ts";

const ALL_LEGAL: Legality = { "ibjjf-white": "legal", adcc: "legal", "sub-only": "legal" };

function state(): MicroState {
  return {
    controls: [{ by: "you", kind: "underhook", quality: 2 }],
    you: { posture: 0.6, base: 0.6, square: 0.6, pressure: 0.4, mobility: 0.6, fatigue: 0.1, head: "inside" },
    them: { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.4, mobility: 0.5, fatigue: 0.1, head: "outside" },
  };
}

const sit: Situation = {
  id: "sit.s", positionId: "stand.neutral", name: "Test neutral", detail: "A precise test picture with posture and weight described for validation.",
  grips: { you: [], them: [] }, initiative: "you", danger: 0, priority: "Test priority.", principles: [], source: "seed",
};

const out = (to: string, label: Outcome["label"] = "success"): Outcome => ({ to, label, weight: 1, opponentAction: "reacts" });

const shot: Option = {
  id: "opt.s.shot", from: "sit.s", name: "Shot", kind: "takedown", requires: [], rationale: "A test option with a valid rationale.",
  risk: "Test risk.", steps: ["one", "two"], outcomes: [out("sit.s"), out("sit.s", "stuffed")], legality: ALL_LEGAL, principles: [], source: "seed",
};

const slice: Option = {
  id: "opt.s.slice", from: "sit.s", name: "Knee slice pass", kind: "pass", requires: [], rationale: "A test pass with a valid rationale.",
  risk: "Test risk.", steps: ["one", "two"], outcomes: [out("sit.s")], legality: ALL_LEGAL, principles: [], source: "seed",
};

const threat: Threat = { id: "thr.s.shoot", from: "sit.s", name: "Shoots", weight: 1, to: "sit.s", tell: "Drops his level.", answers: [], source: "seed" };

const baseWorld: World = { start: "sit.s", situations: [sit], options: [shot, slice], blocked: [], threats: [threat] };

function baseSim(): SimAnnotations {
  const situation: SituationSim = { situationId: "sit.s", state: state(), points: { "ibjjf-white": { you: 2, label: "test" } } };
  const option: OptionSim = {
    optionId: "opt.s.shot", tag: "level-change", needs: [{ kind: "control", by: "you", control: "underhook", minQuality: 2, why: "deep underhook" }],
    effects: [{ kind: "gain", by: "you", control: "single-leg", quality: 2 }],
    failEffects: [{ kind: "dial", who: "you", dial: "fatigue", delta: 0.05 }],
    counteredBy: ["sprawl"], forces: [{ by: "you", from: "near-shoulder", on: "near-leg", dir: "drive-forward", magnitude: 0.6, label: "shoulder into the leg" }],
    beats: 1, effort: 0.2,
  };
  const threatSim: ThreatSim = {
    threatId: "thr.s.shoot", tag: "snap-down", needs: [], counteredBy: ["sprawl"],
    forces: [{ by: "them", from: "near-arm", on: "neck", dir: "drive-down", magnitude: 0.6, label: "snapping the head" }], effort: 0.1,
  };
  return {
    situations: [situation],
    options: [option],
    threats: [threatSim],
    micro: [{
      id: "micro.sprawl", name: "Sprawl", tag: "sprawl", where: ["stand."], by: "both", needs: [{ kind: "body", who: "you", dial: "base", op: ">=", value: 0.3, why: "hips can drive back" }],
      effects: [{ kind: "dial", who: "you", dial: "base", delta: 0.15 }], counteredBy: ["snap-down"],
      forces: [{ by: "you", from: "hips", on: "chest", dir: "drive-down", magnitude: 0.7, label: "hips driving back" }], effort: 0.1, cue: "Kick the hips back.",
    }],
  };
}

function cloneSim(sim: SimAnnotations): SimAnnotations {
  return JSON.parse(JSON.stringify(sim)) as SimAnnotations;
}

test("the current authored SIM validates against the WORLD", () => {
  assert.deepEqual(validateSim(WORLD, SIM), []);
});

test("the effective sim (authored + defaults) validates", () => {
  assert.deepEqual(validateSim(WORLD, buildSim(WORLD, SIM)), []);
});

test("the base fixture is valid", () => {
  assert.deepEqual(validateSim(baseWorld, baseSim()), []);
});

test("unknown situation ids and bad states are reported", () => {
  const sim = cloneSim(baseSim());
  sim.situations[0]!.situationId = "sit.missing";
  sim.situations[0]!.state.you.posture = 1.4;
  sim.situations[0]!.state.controls[0]!.kind = "banana-hold" as never;
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /does not exist/.test(p)));
  assert.ok(problems.some(p => /posture must be 0..1/.test(p)));
  assert.ok(problems.some(p => /unknown control/.test(p)));
});

test("unknown option/threat ids and empty tags are reported", () => {
  const sim = cloneSim(baseSim());
  sim.options[0]!.optionId = "opt.missing";
  sim.options[0]!.tag = "";
  sim.threats[0]!.threatId = "thr.missing";
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /option does not exist/.test(p)));
  assert.ok(problems.some(p => /empty tag/.test(p)));
  assert.ok(problems.some(p => /threat does not exist/.test(p)));
});

test("a counteredBy tag must be emitted by some action", () => {
  const sim = cloneSim(baseSim());
  sim.options[0]!.counteredBy = ["no-such-action"];
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /no-such-action.*never emitted/.test(p)));
});

test("tags emitted by world-derived actions count as emitted", () => {
  const sim = cloneSim(baseSim());
  sim.options[0]!.counteredBy = ["pass-knee-slice"];
  assert.deepEqual(validateSim(baseWorld, sim), []);
});

test("forces must name real body parts and directions", () => {
  const sim = cloneSim(baseSim());
  sim.options[0]!.forces = [{ by: "you", from: "near-hand" as Force["from"], on: "chest", dir: "shove" as Force["dir"], magnitude: 2, label: "" }];
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /unknown body part near-hand/.test(p)));
  assert.ok(problems.some(p => /direction shove/.test(p)));
  assert.ok(problems.some(p => /magnitude/.test(p)));
  assert.ok(problems.some(p => /missing label/.test(p)));
});

test("micro actions are checked for duplicate ids and reachable where filters", () => {
  const sim = cloneSim(baseSim());
  sim.micro.push({ ...sim.micro[0]!, where: ["mount"] });
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /duplicate micro action/.test(p)));
  assert.ok(problems.some(p => /where matches no authored situation/.test(p)));
  assert.deepEqual(validateMicro([{ ...baseSim().micro[0]!, counteredBy: ["pass-knee-slice"] }], baseWorld), []);
});

test("need and effect vocabularies are checked", () => {
  const sim = cloneSim(baseSim());
  sim.options[0]!.needs = [
    { kind: "control", by: "you", control: "nothing" as never, why: "test" },
    { kind: "body", who: "you", dial: "balance" as never, op: ">=", value: 4, why: "test" },
    { kind: "head", who: "you", is: "sideways" as never, why: "" },
  ];
  sim.options[0]!.effects = [{ kind: "gain", by: "you", control: "nothing" as never, quality: 4 as never }];
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /unknown control in need/.test(p)));
  assert.ok(problems.some(p => /unknown dial in need/.test(p)));
  assert.ok(problems.some(p => /invalid head value in need/.test(p)));
  assert.ok(problems.some(p => /need without a why/.test(p)));
  assert.ok(problems.some(p => /unknown control in effect/.test(p)));
  assert.ok(problems.some(p => /gain quality must be 1..3/.test(p)));
});

test("situation points must use known rulesets and labels", () => {
  const sim = cloneSim(baseSim());
  sim.situations[0]!.points = { kosen: { you: 2, label: "" } } as never;
  const problems = validateSim(baseWorld, sim);
  assert.ok(problems.some(p => /unknown ruleset kosen/.test(p)));
  assert.ok(problems.some(p => /empty points label/.test(p)));
});
