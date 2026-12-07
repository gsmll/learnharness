import assert from "node:assert/strict";
import test from "node:test";
import { createRoll } from "../src/sim/engine.ts";
import { addAuditCounts, createCoherenceAuditor, type CoherenceAudit } from "../src/sim/audit.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { BeatResult, Choice, MicroState, RollConfig, SimAnnotations } from "../src/sim/types.ts";
import type { Roll } from "../src/sim/api.ts";
import type { Option, Situation, Threat, World } from "../src/rpg/types.ts";

function cfg(start: string, seed: number, over: Partial<RollConfig> = {}): RollConfig {
  return { ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 66, learnerKg: 66, roundSeconds: 300, decisionSeconds: 0, start, seed, ...over };
}

function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function body(over: Partial<MicroState["you"]> = {}): MicroState["you"] {
  return { posture: 0.55, base: 0.55, square: 0.55, pressure: 0.4, mobility: 0.55, fatigue: 0.1, head: "neutral", ...over };
}

function sit(id: string, positionId: string, name: string, gripsThem: string[] = [], terminal?: Situation["terminal"]): Situation {
  return {
    id, positionId, name, detail: "A fixture situation with enough detail for the coherence tests.",
    grips: { you: [], them: gripsThem }, initiative: "them", danger: terminal?.kind === "you-lose" ? 3 : 1,
    priority: "Test the engine.", principles: [], source: "seed", ...(terminal ? { terminal } : {}),
  };
}

function option(id: string, from: string, name: string, to: string): Option {
  return {
    id, from, name, kind: "escape",
    requires: [], rationale: "A fixture option that changes position.", risk: "A fixture risk.",
    steps: ["Do the first thing.", "Then the second."], principles: [],
    outcomes: [{ to, weight: 1, label: "success", opponentAction: "cannot stop the turn" }], source: "seed",
  };
}

function threat(id: string, from: string, name: string, to: string): Threat {
  return { id, from, name, weight: 10, to, tell: "the grip tightens", answers: [], source: "seed" };
}

function simState(controls: MicroState["controls"]): MicroState {
  return { controls, you: body({ posture: 0.3, mobility: 0.3 }), them: body({ posture: 0.7, pressure: 0.7 }) };
}

function fixtureOptionSim(id: string, tag: string): SimAnnotations["options"][number] {
  return { optionId: id, tag, needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.1 };
}

function fixtureThreatSim(id: string): SimAnnotations["threats"][number] {
  return { threatId: id, tag: "finish", needs: [], counteredBy: [], forces: [], effort: 0.2 };
}

/** A live kimura on the bottom player, an escape to `escapeTo`, and a tap in the original position. */
function kimuraWorld(escapeTo: "back" | "same"): { world: World; sim: SimAnnotations; choice: Choice } {
  const a = sit("sit.km.a", "side.bottom", "Kimura trapped", ["figure-four on my wrist"]);
  const b = escapeTo === "back"
    ? sit("sit.km.b", "back.bottom", "Back control: seatbelt on", ["seatbelt"])
    : sit("sit.km.b", "side.bottom", "New angle on the kimura", ["figure-four on my wrist"]);
  const tapOld = sit("sit.km.tap-old", "side.bottom", "Tapped: kimura from side control", [], { kind: "you-lose", note: "Tapped: kimura from side control" });
  const tapNew = sit("sit.km.tap-new", "side.bottom", "Tapped: kimura from the new angle", [], { kind: "you-lose", note: "Tapped: kimura from the new angle" });
  const turn = option("opt.km.turn", a.id, "Turn away to escape the grip", b.id);
  const world: World = {
    start: a.id,
    situations: [a, b, tapOld, tapNew],
    options: [turn],
    blocked: [],
    threats: [
      threat("thr.km.a", a.id, "Rotate the kimura", tapOld.id),
      ...(escapeTo === "same" ? [threat("thr.km.b", b.id, "Rotate the kimura", tapNew.id)] : []),
    ],
  };
  const sim: SimAnnotations = {
    situations: [
      { situationId: a.id, state: simState([{ by: "them", kind: "kimura-grip", quality: 2 }]) },
      { situationId: b.id, state: simState(escapeTo === "same" ? [{ by: "them", kind: "kimura-grip", quality: 2 }] : [{ by: "them", kind: "seatbelt", quality: 2 }]) },
    ],
    options: [fixtureOptionSim(turn.id, "turn-away")],
    threats: [fixtureThreatSim("thr.km.a"), ...(escapeTo === "same" ? [fixtureThreatSim("thr.km.b")] : [])],
    micro: [],
  };
  return { world, sim, choice: { kind: "option", id: turn.id } };
}

/** The engine's documented non-contract test seam; `Roll` deliberately omits it. */
interface ForcedRoll extends Roll {
  stepWithOpponent(choice: Choice, opponentTag: string): BeatResult;
}

function force(roll: Roll): (choice: Choice, tag: string) => BeatResult {
  const seam = roll as ForcedRoll;
  return (choice, tag) => seam.stepWithOpponent(choice, tag);
}

// ---- A: a submission does not follow the bodies into an unrelated position ------------------------------

test("a live kimura is dropped when the escape changes to a position that does not author it", () => {
  const { world, sim, choice } = kimuraWorld("back");
  const roll = createRoll(world, sim, cfg(world.start, 1));
  const entry = roll.step({ kind: "wait" });
  assert.equal(entry.submissions?.[0]?.stage, "entry", "the threat must start the staged kimura");
  assert.ok(entry.stateAfter.controls.some(control => control.by === "them" && control.kind === "kimura-grip"));

  const moved = force(roll)(choice, "pressure");
  assert.equal(moved.toSituation, "sit.km.b");
  assert.equal(moved.transition?.kind, "landed", "the successful escape owns the position change");
  assert.ok(moved.reasons.some(reason => /left behind/i.test(reason.text)), JSON.stringify(moved.reasons));
  assert.ok(!moved.stateAfter.controls.some(control => control.by === "them" && control.kind === "kimura-grip"),
    "the kimura grip cannot survive into back control");
  assert.ok(!moved.submissions?.length, "the position-changing beat does not advance the finish");

  const next = roll.step({ kind: "wait" });
  assert.ok(!next.submissions?.some(submission => /kimura/i.test(submission.name)), `he kept finishing the kimura from the back: ${JSON.stringify(next.submissions)}`);
  assert.notEqual(roll.view().beats.at(-1)?.terminal?.kind, "you-lose");
});

test("a kimura that the destination authors is carried, and its tap names the new position", () => {
  const { world, sim, choice } = kimuraWorld("same");
  const roll = createRoll(world, sim, cfg(world.start, 1, { roundSeconds: 3000 }));
  roll.step({ kind: "wait" });
  const moved = force(roll)(choice, "pressure");
  assert.equal(moved.toSituation, "sit.km.b");
  assert.ok(!moved.reasons.some(reason => /left behind/i.test(reason.text)), "an authored continuation must be kept");
  assert.ok(moved.reasons.some(reason => /still live/i.test(reason.text)), JSON.stringify(moved.reasons));
  assert.ok(moved.stateAfter.controls.some(control => control.by === "them" && control.kind === "kimura-grip"));

  let tapped: BeatResult | undefined;
  for (let i = 0; i < 200 && !roll.view().over; i++) {
    const beat = roll.step({ kind: "wait" });
    if (beat.terminal) tapped = beat;
  }
  assert.ok(tapped, "the carried finish must eventually tap");
  assert.equal(tapped.terminal?.kind, "you-lose");
  assert.equal(tapped.toSituation, "sit.km.tap-new", "the label must be the tap authored for the new position");
  assert.match(tapped.terminal?.note ?? "", /new angle/);
  assert.equal(tapped.submissions?.find(submission => submission.stage === "finish")?.terminalTo, "sit.km.tap-new");

  const audit = createCoherenceAuditor(world, sim)(roll.view().beats);
  assert.equal(audit.unauthorizedSubmissionAdvances, 0);
  assert.equal(audit.finishLabelMismatches, 0);
  assert.equal(audit.unexplainedPositionChanges, 0);
});

// ---- C: the systematic audit over the real world -------------------------------------------------------

test("coherence audit: 500 random five-minute rolls have no un-authored submission, bad label or unexplained move", () => {
  const auditor = createCoherenceAuditor(WORLD, SIM);
  const total: CoherenceAudit = {
    beats: 0, positionChanges: 0, unauthorizedSubmissionAdvances: 0, finishLabelMismatches: 0,
    unexplainedPositionChanges: 0, samples: { unauthorized: [], labels: [], unexplained: [] },
  };
  let submissions = 0;
  let taps = 0;
  for (let r = 0; r < 500; r++) {
    const seed = (1 + r * 7919) | 0;
    const roll = createRoll(WORLD, SIM, cfg(WORLD.start, seed));
    const pick = rng(seed * 2654435761);
    for (let beat = 0; beat < 200; beat++) {
      const view = roll.view();
      if (view.over) break;
      roll.step(view.choices[Math.floor(pick() * view.choices.length)]!.choice);
    }
    const beats = roll.view().beats;
    addAuditCounts(total, auditor(beats));
    for (const beat of beats) {
      for (const submission of beat.submissions ?? []) {
        submissions++;
        if (submission.stage === "finish") taps++;
      }
    }
  }
  assert.ok(total.beats > 30000, `expected a real soak, got ${total.beats} beats`);
  assert.ok(total.positionChanges > 4000, `expected real movement, got ${total.positionChanges}`);
  assert.ok(submissions > 1000, `expected submissions to be worked, got ${submissions}`);
  assert.ok(taps > 20, `expected taps, got ${taps}`);
  assert.equal(total.unauthorizedSubmissionAdvances, 0,
    `un-authored submission advances:\n${total.samples.unauthorized.join("\n")}`);
  assert.equal(total.finishLabelMismatches, 0,
    `finish labels that name the wrong position:\n${total.samples.labels.join("\n")}`);
  assert.equal(total.unexplainedPositionChanges, 0,
    `unexplained position changes:\n${total.samples.unexplained.join("\n")}`);
});
