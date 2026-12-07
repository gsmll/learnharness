import assert from "node:assert/strict";
import test from "node:test";
import { createRoll, reviewRoll } from "../src/sim/engine.ts";
import { buildSim, effectsSignature, microApplies, microSignature, microUseful } from "../src/sim/defaults.ts";
import { opponentCandidates } from "../src/sim/opponent.ts";
import { thirdPersonName, toThirdPerson } from "../src/sim/text.ts";
import { validateSim } from "../src/sim/validate.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { BeatResult, Choice, MicroState, RollConfig, SimAnnotations } from "../src/sim/types.ts";
import type { Option, Outcome, Situation, World } from "../src/rpg/types.ts";
import type { Roll } from "../src/sim/api.ts";

function cfg(start: string, seed: number, over: Partial<RollConfig> = {}): RollConfig {
  return { ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 66, roundSeconds: 300, decisionSeconds: 0, start, seed, ...over };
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
  return { posture: 0.6, base: 0.6, square: 0.6, pressure: 0.4, mobility: 0.6, fatigue: 0.1, head: "neutral", ...over };
}

function fixtureSit(id: string, positionId: string, terminal?: Situation["terminal"]): Situation {
  return {
    id, positionId, name: id, detail: "A fixture situation with enough detail for the realism tests.",
    grips: { you: [], them: [] }, initiative: "you", danger: 0, priority: "Test the engine.",
    principles: [], source: "seed", ...(terminal ? { terminal } : {}),
  };
}

function fixtureOut(to: string, label: Outcome["label"], weight = 1, opponentAction = "reacts"): Outcome {
  return { to, label, weight, opponentAction };
}

function fixtureOption(id: string, from: string, kind: Option["kind"], outcomes: Outcome[], over: Partial<Option> = {}): Option {
  return {
    id, from, name: id, kind, requires: [], rationale: "A fixture option used to test the resolver.",
    risk: "It fails in the fixture.", steps: ["Do the first thing.", "Then the second."],
    principles: [], source: "seed", outcomes, ...over,
  };
}

/** A finish fixture: one terminal tap, an equal resisting defender, and a submission that reaches it. */
interface FinishFixture { world: World; sim: SimAnnotations; start: string; choice: Choice }

function finishFixture(terminalKind: "you-win" | "you-lose"): FinishFixture {
  const sit = fixtureSit("sit.a", "closed.bottom");
  const tap = fixtureSit("sit.tap", "closed.bottom", { kind: terminalKind, note: terminalKind === "you-win" ? "Triangle: they tap." : "Triangle: you tap." });
  const state = { controls: [], you: body(), them: body({ posture: 0.2 }) };
  if (terminalKind === "you-win") {
    const option = fixtureOption("opt.a.triangle", "sit.a", "submission", [
      fixtureOut("sit.tap", "success", 4, "Cannot posture out"),
      fixtureOut("sit.a", "countered", 2, "Stacks you and slips the legs"),
    ]);
    return {
      world: { start: "sit.a", situations: [sit, tap], options: [option], blocked: [], threats: [] },
      sim: {
        situations: [{ situationId: "sit.a", state }],
        options: [{ optionId: option.id, tag: "triangle", needs: [], effects: [], failEffects: [], counteredBy: ["stack"], forces: [], beats: 2, effort: 0.3 }],
        threats: [], micro: [],
      },
      start: "sit.a",
      choice: optionChoice("opt.a.triangle"),
    };
  }
  const threat = { id: "thr.a.triangle", from: "sit.a", name: "Triangle", weight: 10, to: "sit.tap", tell: "Their shin slides over your shoulder.", answers: [], source: "seed" as const };
  return {
    world: { start: "sit.a", situations: [sit, tap], options: [], blocked: [], threats: [threat] },
    sim: {
      situations: [{ situationId: "sit.a", state }],
      options: [],
      threats: [{ threatId: "thr.a.triangle", tag: "triangle", needs: [], counteredBy: [], forces: [], effort: 0.3 }],
      micro: [],
    },
    start: "sit.a",
    choice: { kind: "wait" },
  };
}

function optionChoice(id: string): Choice {
  return { kind: "option", id };
}

function microChoice(id: string): Choice {
  return { kind: "micro", id };
}

interface PolicyOutcome { wins: number; losses: number; timeouts: number; topBeats: number; bottomBeats: number; neutralBeats: number }

function playPolicy(level: RollConfig["level"], policy: "ranked" | "random" | "wait" | "mirror", rolls: number, kg = 66): PolicyOutcome {
  const out: PolicyOutcome = { wins: 0, losses: 0, timeouts: 0, topBeats: 0, bottomBeats: 0, neutralBeats: 0 };
  for (let i = 0; i < rolls; i++) {
    const seed = (1 + i * 7919) | 0;
    const roll = createRoll(WORLD, SIM, cfg(WORLD.start, seed, { level, opponentKg: kg }));
    const pick = rng(seed ^ 0x5f3759df);
    for (let beat = 0; beat < 200; beat++) {
      const view = roll.view();
      if (view.over) break;
      const positionId = WORLD.situations.find(situation => situation.id === view.situationId)?.positionId ?? view.situationId;
      const role = positionId.split(".").at(-1);
      if (role === "top") out.topBeats++;
      else if (role === "bottom") out.bottomBeats++;
      else out.neutralBeats++;
      let choice = view.choices[0]!;
      if (policy === "random") choice = view.choices[Math.floor(pick() * view.choices.length)]!;
      else if (policy === "wait") choice = view.choices.find(c => c.choice.kind === "wait") ?? choice;
      else if (policy === "mirror") {
        // The opponent policy also drives the learner: match the opponent intent tag to a learner choice, else take
        // the learner's top-ranked action (which is already threat-aware under a live submission).
        const tag = view.opponentIntent.likely[0]?.tag;
        choice = view.choices.find(c => c.tag === tag) ?? choice;
      }
      const result = roll.step(choice.choice);
      if (result.terminal && result.terminal.kind !== "reset") {
        if (result.terminal.kind === "you-win") out.wins++;
        else out.losses++;
        break;
      }
    }
    const final = roll.view();
    if (!final.beats.some(b => b.terminal && b.terminal.kind !== "reset") && final.t >= 300) out.timeouts++;
  }
  return out;
}

// ---- Submissions are staged ---------------------------------------------------------------------------------------

test("a triangle never finishes on its first contact beat and needs entry + lock first", () => {
  let completed = 0;
  let earliest = Infinity;
  for (let seed = 1; seed <= 60; seed++) {
    const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", seed));
    let triangle = roll.view().choices.find(choice => /triangle/i.test(choice.name));
    if (!triangle) continue;
    const first = roll.step(triangle.choice);
    assert.equal(roll.view().over, false, `seed ${seed}: first triangle beat must not end the roll`);
    assert.equal(first.terminal, undefined);
    if (first.you.result === "partial") {
      assert.ok(first.stateAfter.controls.some(c => c.by === "you" && c.kind === "triangle-lock" && c.quality === 1), "the entry secures the lock at quality 1");
    }
    for (let i = 0; i < 20 && !roll.view().over; i++) {
      triangle = roll.view().choices.find(choice => /triangle/i.test(choice.name));
      if (!triangle) break;
      const beat = roll.step(triangle.choice);
      if (beat.terminal) {
        assert.equal(beat.terminal.kind, "you-win");
        assert.ok(beat.index >= 2, `seed ${seed}: a submission cannot finish before the third beat, got ${beat.index + 1}`);
        completed++;
        earliest = Math.min(earliest, beat.index + 1);
        break;
      }
    }
  }
  assert.ok(completed > 0, "repeated triangle attempts must sometimes finish");
  assert.ok(earliest >= 3, `earliest finish was beat ${earliest}`);
});

test("the opponent's submissions are staged too: entry, lock, then the tap", () => {
  let completed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const roll = createRoll(WORLD, SIM, cfg("sit.closed.top.posture-broken-by-them", seed));
    let previousControls = 0;
    for (let i = 0; i < 14 && !roll.view().over; i++) {
      const wait = roll.view().choices.find(choice => choice.choice.kind === "wait");
      assert.ok(wait, "wait must always be offered");
      const beat = roll.step(wait!.choice);
      if (beat.terminal) {
        assert.equal(beat.terminal.kind, "you-lose", `seed ${seed}: only his submission can end this fixture`);
        assert.ok(beat.index >= 2, `seed ${seed}: his tap came on beat ${beat.index + 1}`);
        completed++;
        break;
      }
      previousControls = beat.stateAfter.controls.filter(c => c.by === "them" && c.quality >= 1).length;
    }
    assert.ok(previousControls > 0 || roll.view().over, `seed ${seed}: his attempts must secure a control before finishing`);
  }
  assert.ok(completed > 0, "an equal opponent must sometimes finish the staged triangle");
});

test("a failed action that points at a tapped terminal becomes a staged catch, not an instant tap", () => {
  const world: World = {
    start: "sit.a",
    situations: [
      fixtureSit("sit.a", "stand.neutral"),
      fixtureSit("sit.b", "stand.neutral"),
      fixtureSit("sit.tap", "stand.neutral", { kind: "you-lose", note: "Tapped: rear naked choke." }),
    ],
    options: [fixtureOption("opt.a.throw", "sit.a", "takedown", [
      fixtureOut("sit.b", "stuffed", 0, "Sprawls on you"),
      fixtureOut("sit.tap", "countered", 20, "Takes your back and sinks the choke"),
    ])],
    blocked: [],
    threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body(), them: body() } }],
    options: [{ optionId: "opt.a.throw", tag: "level-change", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.3 }],
    threats: [],
    micro: [],
  };
  const roll = createRoll(world, sim, cfg("sit.a", 3));
  const first = roll.step(optionChoice("opt.a.throw"));
  assert.notEqual(first.terminal?.kind, "you-lose", "the first failed attempt must not tap");
  assert.ok(first.reasons.some(reason => /tap is not automatic/i.test(reason.text)), JSON.stringify(first.reasons));
  assert.ok(first.stateAfter.controls.some(c => c.by === "them"), "he catches a control");
  let sawFinishAction = false;
  let maxQuality = 1;
  for (let i = 0; i < 8 && !roll.view().over; i++) {
    const beat = roll.step({ kind: "wait" });
    if (/choke|rear naked|rnc/i.test(beat.them.name)) sawFinishAction = true;
    maxQuality = Math.max(maxQuality, ...beat.stateAfter.controls.filter(c => c.by === "them").map(c => c.quality));
    if (beat.terminal) {
      assert.ok(beat.index >= 2, `the caught choke finished on beat ${beat.index + 1}`);
      assert.equal(beat.terminal.kind, "you-lose");
      break;
    }
  }
  assert.ok(sawFinishAction, "the opponent continues the caught choke on later beats");
  assert.ok(maxQuality >= 1, "the caught choke holds at least its entry control");
});

test("both sides of a fixture finish obey the three-beat minimum", () => {
  for (const kind of ["you-win", "you-lose"] as const) {
    const fixture = finishFixture(kind);
    const roll = createRoll(fixture.world, fixture.sim, cfg(fixture.start, 7, { roundSeconds: 3000 }));
    const first = roll.step(fixture.choice);
    assert.equal(first.terminal, undefined, `${kind}: first contact cannot finish`);
    assert.notEqual(first.you.result, "success");
    let tappedAt = Infinity;
    for (let i = 0; i < 500 && !roll.view().over; i++) {
      const attack = roll.view().choices.find(c => c.choice.kind === "option" && c.name === "opt.a.triangle");
      const beat = roll.step(attack?.choice ?? fixture.choice);
      if (beat.terminal) { tappedAt = beat.index + 1; break; }
    }
    assert.ok(Number.isFinite(tappedAt), `${kind}: the staged finish must eventually complete`);
    assert.ok(tappedAt >= 3, `${kind}: finished on beat ${tappedAt}`);
    assert.equal(roll.view().beats.at(-1)?.terminal?.kind, kind);
  }
});

// ---- Applicability and role filtering -----------------------------------------------------------------------------

test("every micro action carries an explicit role-bearing where list and by", () => {
  const problems = validateSim(WORLD, SIM);
  assert.deepEqual(problems, []);
  for (const micro of SIM.micro) {
    assert.ok(micro.where && micro.where.length > 0, `${micro.id}: missing where`);
    assert.ok(micro.by === "you" || micro.by === "them" || micro.by === "both", `${micro.id}: bad by`);
  }
});

test("closed guard bottom does not offer standing or top-only actions", () => {
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 1));
  const names = roll.view().choices.map(choice => choice.name);
  for (const banned of ["Establish the collar tie", "Posture up", "Base out", "Pummel to the underhook", "Build the knee shield", "Foot on the hip", "Settle the weight", "Switch the base"]) {
    assert.ok(!names.includes(banned), `closed guard bottom must not offer ${banned}: ${names.join(", ")}`);
  }
  assert.ok(names.some(name => /triangle/i.test(name)), "the position's real attack is offered");
  assert.ok(roll.view().choices.length <= 12);
});

test("the opponent gets the inverse role: a bottom player is not offered top setups", () => {
  const topGuard = WORLD.situations.find(s => s.id === "sit.closed.top.posture-broken-by-them");
  const bottomGuard = WORLD.situations.find(s => s.id === "sit.closed.bottom.posture-broken");
  assert.ok(topGuard && bottomGuard);
  const sim = { ...SIM };
  const learnerBottom = opponentCandidates({
    world: WORLD, sim, situationId: bottomGuard.id, state: { controls: [], you: body(), them: body() },
    style: "balanced", level: "equal", ruleset: "ibjjf-white", rng: { next: () => 0.5 },
  });
  const learnerTop = opponentCandidates({
    world: WORLD, sim, situationId: topGuard.id, state: { controls: [], you: body(), them: body() },
    style: "balanced", level: "equal", ruleset: "ibjjf-white", rng: { next: () => 0.5 },
  });
  const tags = (list: typeof learnerBottom) => new Set(list.map(c => c.tag));
  assert.ok(tags(learnerBottom).has("posture-up") || tags(learnerBottom).has("posture-in-guard") || tags(learnerBottom).has("base-out"), "the top opponent can posture and base");
  assert.ok(!tags(learnerBottom).has("sweep-hip-bump") && !tags(learnerBottom).has("sweep-scissor"), "the top opponent does not hip-bump");
  assert.ok(tags(learnerTop).has("sweep-hip-bump") || tags(learnerTop).has("sweep-scissor") || tags(learnerTop).has("break-posture"), "the bottom opponent can attack from guard");
  assert.ok(!tags(learnerTop).has("posture-up") && !tags(learnerTop).has("base-out"), "the bottom opponent cannot posture up like a top player");
});

test("the learner's choice list is ranked, capped and always includes a way forward", () => {
  const starts = [
    "sit.stand.neutral.distance", "sit.closed.bottom.posture-broken", "sit.halfg.bottom.underhook",
    "sit.side.bottom.flat", "sit.mount.bottom.flat", "sit.back.bottom", "sit.ashi.bottom.entangled",
    "sit.pass.hq.top.entered", "sit.turtle.top", "sit.kneeshield.bottom.flattened",
  ];
  for (const start of starts) {
    const situation = WORLD.situations.find(s => s.id === start);
    if (!situation) continue;
    const roll = createRoll(WORLD, SIM, cfg(start, 4));
    const view = roll.view();
    assert.ok(view.choices.length > 0 && view.choices.length <= 12, `${start}: ${view.choices.length} choices`);
    const last = view.choices.at(-1);
    assert.equal(last?.choice.kind, "wait", `${start}: wait is last`);
    for (const choice of view.choices) {
      const picked = choice.choice;
      if (picked.kind !== "micro") continue;
      const micro = SIM.micro.find(m => m.id === picked.id);
      assert.ok(micro, `${start}: unknown micro ${picked.id}`);
      assert.ok(microApplies(micro!, situation), `${start}: ${micro!.id} does not apply but is offered`);
    }
  }
});

// ---- Opponent intent and perspective ------------------------------------------------------------------------------

test("opponent prose is rewritten to the third person", () => {
  assert.equal(toThirdPerson("They drop their head to stack"), "He drops his head to stack");
  assert.equal(toThirdPerson("Their hand fights your wrist"), "His hand fights your wrist");
  assert.equal(thirdPersonName("They drop their head to stack"), "Drops his head to stack");
  assert.equal(thirdPersonName("Stand and pry the guard open"), "Stands and pries the guard open");
  assert.equal(thirdPersonName("Triangle"), "Triangle");
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 2));
  const intent = roll.view().opponentIntent;
  assert.match(intent.text, /^He\b/, intent.text);
  assert.ok(!/\bThey\b/.test(intent.text) && !/\btheir\b/.test(intent.text), intent.text);
  assert.ok(intent.text.length > 20);
  assert.ok(intent.likely.length >= 1 && intent.likely.length <= 4);
  const sum = intent.likely.reduce((s, entry) => s + entry.p, 0);
  assert.ok(Math.abs(sum - 1) < 0.02, `likely p sums to ${sum}`);
  for (const entry of intent.likely) assert.match(entry.name, /^[A-Z]/, entry.name);
});

test("authored threat names like 'They drop their head to stack' never reach the beat as the opponent name", () => {
  const threat = WORLD.threats.find(t => /They drop their head/i.test(t.name));
  assert.ok(threat, "the fixture threat exists");
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 7));
  const forced = roll.whatIf({ kind: "wait" }, "pressure");
  assert.ok(!/^They\b/.test(forced.them.name), forced.them.name);
  assert.match(forced.them.name, /^[A-Z]/);
});

// ---- Calibration --------------------------------------------------------------------------------------------------

test("fatigue is a five-minute dial, not a ten-beat dial", () => {
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 7));
  const triangle = roll.view().choices.find(choice => /triangle/i.test(choice.name))!;
  const beat = roll.step(triangle.choice);
  assert.ok(beat.stateAfter.you.fatigue < 0.16, `one beat raised fatigue to ${beat.stateAfter.you.fatigue}`);

  const world: World = {
    start: "sit.a",
    situations: [fixtureSit("sit.a", "stand.neutral")],
    options: [fixtureOption("opt.a.work", "sit.a", "transition", [fixtureOut("sit.a", "success")])],
    blocked: [], threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body({ fatigue: 0.1 }), them: body() } }],
    options: [{ optionId: "opt.a.work", tag: "pressure", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.1 }],
    threats: [], micro: [],
  };
  const long = createRoll(world, sim, cfg("sit.a", 1));
  for (let i = 0; i < 120; i++) long.step(optionChoice("opt.a.work"));
  const fatigue = long.view().state.you.fatigue;
  assert.ok(fatigue >= 0.5 && fatigue <= 0.8, `120 hard beats ended at ${fatigue}`);
});

test("setup odds sit in the 45-65% band and unprepared attacks sit far below prepared ones", () => {
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 2));
  const setups = roll.view().choices.filter(choice => choice.group === "setup" && !choice.missing.some(m => m.hard));
  assert.ok(setups.length >= 3);
  for (const setup of setups.slice(0, 6)) {
    assert.ok(setup.odds >= 0.4 && setup.odds <= 0.7, `${setup.name} odds ${setup.odds}`);
  }
  const triangle = roll.view().choices.find(choice => /triangle/i.test(choice.name));
  assert.ok(triangle && triangle.odds >= 0.2, `prepared triangle odds ${triangle?.odds}`);

  // A fixture submission with an unmet hard need is not a 70% coin flip.
  const sit = fixtureSit("sit.a", "closed.bottom");
  const tap = fixtureSit("sit.tap", "closed.bottom", { kind: "you-win", note: "Triangle: they tap." });
  const world: World = {
    start: "sit.a", situations: [sit, tap],
    options: [fixtureOption("opt.a.triangle", "sit.a", "submission", [fixtureOut("sit.tap", "success")])],
    blocked: [], threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body(), them: body() } }],
    options: [{ optionId: "opt.a.triangle", tag: "triangle", needs: [{ kind: "control", by: "you", control: "posture-break", minQuality: 2, hard: true, why: "his posture must be broken" }], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 2, effort: 0.3 }],
    threats: [], micro: [],
  };
  const unprepared = createRoll(world, sim, cfg("sit.a", 2));
  const unpreparedOdds = unprepared.view().choices.find(choice => choice.name === "opt.a.triangle")?.odds ?? 1;
  assert.ok(unpreparedOdds <= 0.15, `unprepared odds ${unpreparedOdds}`);

  // The same state with the hard need satisfied is clearly better.
  sim.situations[0]!.state.controls = [{ by: "you", kind: "posture-break", quality: 2 }];
  const prepared = createRoll(world, sim, cfg("sit.a", 2));
  const preparedOdds = prepared.view().choices.find(choice => choice.name === "opt.a.triangle")?.odds ?? 0;
  assert.ok(preparedOdds > unpreparedOdds + 0.15, `prepared ${preparedOdds} vs unprepared ${unpreparedOdds}`);
});

// ---- Scoring, evidence and resets ---------------------------------------------------------------------------------

test("IBJJF pending points are visible on the landing beat and awarded on the next", () => {
  const sit = fixtureSit("sit.a", "stand.neutral");
  const mount = fixtureSit("sit.mount", "mount.top");
  const world: World = {
    start: "sit.a", situations: [sit, mount],
    options: [fixtureOption("opt.a.shot", "sit.a", "takedown", [fixtureOut("sit.mount", "success")])],
    blocked: [], threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body(), them: body() } }],
    options: [{ optionId: "opt.a.shot", tag: "level-change", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.2 }],
    threats: [], micro: [],
  };
  const roll = createRoll(world, sim, cfg("sit.a", 1));
  const first = roll.step(optionChoice("opt.a.shot"));
  assert.equal(first.you.result, "success");
  assert.equal(first.score.you.points, 0);
  assert.equal(first.score.pending?.points, 6);
  assert.equal(first.score.pending?.side, "you");
  assert.ok(first.reasons.some(reason => /Pending: 6/.test(reason.text)));
  const second = roll.step({ kind: "wait" });
  assert.equal(second.score.you.points, 6);
  assert.ok(!second.score.pending, "pending is cleared once the hold is scored");
});

test("micro-only practice rolls still produce mastery evidence", () => {
  const roll = createRoll(WORLD, SIM, cfg("sit.closed.bottom.posture-broken", 2));
  for (let i = 0; i < 3; i++) {
    const micro = roll.view().choices.find(choice => choice.choice.kind === "micro" && choice.group === "setup");
    if (!micro) break;
    roll.step(micro.choice);
  }
  const review = reviewRoll(roll);
  assert.ok(review.evidence.length > 0, "micro actions must map to principle or position evidence");
  assert.ok(review.evidence.every(entry => entry.graphId.startsWith("p.") || entry.graphId.includes(".")));
});

test("a reset terminal is reported on the beat and the next beat starts at the world start", () => {
  const world: World = {
    start: "sit.a",
    situations: [
      fixtureSit("sit.a", "stand.neutral"),
      fixtureSit("sit.reset", "stand.neutral", { kind: "reset", note: "Back to the feet." }),
    ],
    options: [fixtureOption("opt.a.reset", "sit.a", "reset", [fixtureOut("sit.reset", "success")])],
    blocked: [], threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body(), them: body() } }],
    options: [{ optionId: "opt.a.reset", tag: "reset", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0 }],
    threats: [], micro: [],
  };
  const roll = createRoll(world, sim, cfg("sit.a", 1));
  const beat = roll.step(optionChoice("opt.a.reset"));
  assert.equal(beat.toSituation, "sit.reset");
  assert.equal(beat.terminal?.kind, "reset");
  assert.equal(roll.view().situationId, "sit.a");
  assert.equal(roll.view().over, false);
});

// ---- Decision surface: no-ops, duplicates, odds, priorities ---------------------------------------------------------

test("offered actions are stateful, unique and have a real odds spread", () => {
  const built = buildSim(WORLD, SIM);
  const optionSim = new Map(built.options.map(option => [option.optionId, option]));
  for (const situation of WORLD.situations.filter(s => !s.terminal)) {
    const view = createRoll(WORLD, SIM, cfg(situation.id, 4)).view();
    const micros = view.choices.filter(choice => choice.choice.kind === "micro");
    const microSeen = new Set<string>();
    for (const choice of micros) {
      const picked = choice.choice;
      if (picked.kind !== "micro") continue;
      const action = SIM.micro.find(m => m.id === picked.id);
      assert.ok(action, `${situation.id}: unknown micro ${picked.id}`);
      assert.ok(microUseful(action!, view.state), `${situation.id}: no-op micro offered: ${action!.name}`);
      const signature = microSignature(action!);
      assert.ok(!microSeen.has(signature), `${situation.id}: duplicate micro ${action!.name}`);
      microSeen.add(signature);
    }
    const seen = new Set<string>();
    for (const choice of view.choices) {
      if (choice.choice.kind === "wait") continue;
      let key: string;
      const picked = choice.choice;
      if (picked.kind === "micro") {
        const action = SIM.micro.find(m => m.id === picked.id);
        key = action ? microSignature(action) : `unknown:${choice.name}`;
      } else if (picked.kind === "option") {
        const sim = optionSim.get(picked.id);
        const option = WORLD.options.find(candidate => candidate.id === picked.id);
        key = `${choice.tag}|${effectsSignature(sim?.effects ?? [])}|${JSON.stringify(sim?.needs ?? [])}|${(option?.outcomes ?? []).map(o => `${o.label}:${o.to}`).join(",")}`;
      } else {
        key = "wait";
      }
      assert.ok(!seen.has(key), `${situation.id}: two choices share tag+effect (${key})`);
      seen.add(key);
    }
    const actionable = view.choices.filter(choice => choice.choice.kind !== "wait").slice(0, 9);
    if (actionable.length >= 4) {
      const odds = actionable.map(choice => choice.odds);
      assert.ok(Math.max(...odds) - Math.min(...odds) >= 0.10, `${situation.id}: odds are too flat: ${odds.map(o => o.toFixed(2)).join(", ")}`);
    }
  }
});

test("technical stand-up is gated under a pin and no-op micros report no effect", () => {
  const pinned = createRoll(WORLD, SIM, cfg("sit.side.bottom.arm-triangle-threat", 4));
  assert.ok(!pinned.view().choices.some(choice => choice.choice.kind === "micro" && choice.choice.id === "micro.stand-up"), "stand-up under a chest/crossface pin");
  const postured = createRoll(WORLD, SIM, cfg("sit.closed.top.postured", 4));
  const beat = postured.step(microChoice("micro.posture-in-guard"));
  assert.equal(beat.you.result, "failed");
  assert.ok(beat.reasons.some(reason => /no effect/i.test(reason.text)), JSON.stringify(beat.reasons));
});

test("wait is never ranked above an available action", () => {
  const starts = ["sit.stand.neutral.distance", "sit.closed.bottom.posture-broken", "sit.side.bottom.flat", "sit.mount.bottom.flat", "sit.back.bottom.hooks-in"];
  for (const start of starts) {
    const view = createRoll(WORLD, SIM, cfg(start, 1)).view();
    assert.equal(view.choices.at(-1)?.choice.kind, "wait", `${start}: wait must be last`);
  }
});

test("the opponent's likely readout is situational, not uniform", () => {
  const view = createRoll(WORLD, SIM, cfg("sit.closed.top.postured", 3)).view();
  const likely = view.opponentIntent.likely;
  assert.ok(likely.length >= 3);
  assert.ok(likely[0]!.name !== "Tucks the chin", likely.map(l => l.name).join(", "));
  assert.ok(/break|sweep|wrist/i.test(likely[0]!.name), likely.map(l => l.name).join(", "));
  const spread = Math.max(...likely.map(l => l.p)) - Math.min(...likely.map(l => l.p));
  assert.ok(spread >= 0.08, `likely probabilities are too uniform: ${likely.map(l => l.p.toFixed(2)).join(", ")}`);
});

// ---- Competent play, level and mirror calibration -------------------------------------------------------------------

test("a competent ranked policy beats random and always-Wait, including a beginner", () => {
  const ranked = playPolicy("beginner", "ranked", 60);
  const random = playPolicy("beginner", "random", 60);
  const wait = playPolicy("beginner", "wait", 60);
  assert.ok(ranked.wins > ranked.losses, `ranked ${ranked.wins}W/${ranked.losses}L`);
  assert.ok(ranked.wins >= random.wins + 10, `ranked ${ranked.wins} vs random ${random.wins}`);
  assert.ok(ranked.wins >= wait.wins + 10, `ranked ${ranked.wins} vs wait ${wait.wins}`);
});

test("ranked calibration: beginner wins clearly, equal is even, advanced loses", () => {
  const beginner = playPolicy("beginner", "ranked", 100);
  const equal = playPolicy("equal", "ranked", 100);
  const advanced = playPolicy("advanced", "ranked", 100);
  assert.ok(beginner.wins >= beginner.losses * 2, `beginner ${beginner.wins}W/${beginner.losses}L`);
  assert.ok(equal.wins >= equal.losses * 0.6 && equal.wins <= equal.losses * 1.6, `equal ${equal.wins}W/${equal.losses}L`);
  assert.ok(advanced.wins < advanced.losses, `advanced ${advanced.wins}W/${advanced.losses}L`);
  const heavy = playPolicy("equal", "ranked", 100, 90);
  const lightRate = equal.wins / Math.max(1, equal.wins + equal.losses);
  const heavyRate = heavy.wins / Math.max(1, heavy.wins + heavy.losses);
  assert.ok(heavyRate < lightRate - 0.05, `90 kg ${heavyRate.toFixed(2)} vs 66 kg ${lightRate.toFixed(2)}`);
});

test("mirror: opponent policy also driving the learner is about even with balanced position time", () => {
  const mirror = playPolicy("equal", "mirror", 200);
  const decided = mirror.wins + mirror.losses;
  const share = mirror.wins / Math.max(1, decided);
  assert.ok(share >= 0.42 && share <= 0.58, `win share ${share.toFixed(2)}`);
  const position = mirror.topBeats + mirror.bottomBeats + mirror.neutralBeats;
  const topShare = mirror.topBeats / Math.max(1, position);
  const bottomShare = mirror.bottomBeats / Math.max(1, position);
  assert.ok(Math.abs(topShare - bottomShare) <= 0.18, `top ${topShare.toFixed(2)} vs bottom ${bottomShare.toFixed(2)}`);
});

// ---- Review grading -------------------------------------------------------------------------------------------------

test("review grades a lucky success by decision quality and explains without position-scale numbers", () => {
  const sit = fixtureSit("sit.a", "closed.top");
  const mount = fixtureSit("sit.mount", "mount.top");
  const world: World = {
    start: "sit.a", situations: [sit, mount],
    options: [
      fixtureOption("opt.good", "sit.a", "pass", [fixtureOut("sit.mount", "success")]),
      fixtureOption("opt.bad", "sit.a", "transition", [fixtureOut("sit.a", "success")]),
    ],
    blocked: [], threats: [],
  };
  const sim: SimAnnotations = {
    situations: [{ situationId: "sit.a", state: { controls: [], you: body(), them: body() } }],
    options: [
      { optionId: "opt.good", tag: "pass", needs: [], effects: [], failEffects: [], counteredBy: [], forces: [], beats: 2, effort: 0.2 },
      { optionId: "opt.bad", tag: "pressure", needs: [], effects: [{ kind: "dial", who: "you", dial: "posture", delta: 0.02 }], failEffects: [], counteredBy: [], forces: [], beats: 1, effort: 0.1 },
    ],
    threats: [], micro: [],
  };
  const roll = createRoll(world, sim, cfg("sit.a", 1));
  const beat = roll.step(optionChoice("opt.bad"));
  assert.equal(beat.you.result, "success", "the bad decision got lucky");
  assert.equal(beat.better?.choice.kind, "option");
  assert.equal(beat.better?.choice.kind === "option" ? beat.better.choice.id : "", "opt.good");
  const review = reviewRoll(roll);
  assert.match(review.summary, /decisions? were acceptable/);
  const graded = review.moments.find(moment => moment.beat === 0 && moment.kind === "mistake");
  assert.ok(graded, JSON.stringify(review.moments));
  assert.match(graded!.text, /result went your way|not the best/i);
  assert.ok(!/position scale|\b\d+(\.\d+)?\b/.test(graded!.better ?? ""), graded!.better ?? "");
});

// ---- Soak ----------------------------------------------------------------------------------------------------------

test("soak: 150 random five-minute rolls meet the realism distribution", () => {
  const rolls = 150;
  const first: number[] = [];
  let timeouts = 0;
  let wins = 0;
  let losses = 0;
  let beats = 0;
  let changes = 0;
  let oscillations = 0;
  let minChoices = Infinity;
  let maxChoices = 0;
  for (let i = 0; i < rolls; i++) {
    const seed = (1 + i * 7919) | 0;
    const roll = createRoll(WORLD, SIM, cfg(WORLD.start, seed));
    const pick = rng(seed ^ 0x5f3759df);
    let firstTap = Infinity;
    for (let b = 0; b < 200; b++) {
      const view = roll.view();
      if (view.over) break;
      minChoices = Math.min(minChoices, view.choices.length);
      maxChoices = Math.max(maxChoices, view.choices.length);
      const beat = roll.step(view.choices[Math.floor(pick() * view.choices.length)]!.choice);
      if (beat.toSituation !== beat.fromSituation) changes++;
      if (beat.terminal && beat.terminal.kind !== "reset") {
        if (firstTap === Infinity) firstTap = beat.t;
        if (beat.terminal.kind === "you-win") wins++;
        else losses++;
        break;
      }
    }
    const final = roll.view();
    beats += final.beats.length;
    if (final.t >= 300 && !final.beats.some(b => b.terminal && b.terminal.kind !== "reset")) timeouts++;
    for (let i2 = 2; i2 < final.beats.length; i2++) {
      const prev = final.beats[i2 - 1]!;
      const cur = final.beats[i2]!;
      const older = final.beats[i2 - 2]!;
      if (cur.fromSituation !== prev.fromSituation && cur.toSituation === older.fromSituation) oscillations++;
    }
    if (Number.isFinite(firstTap)) first.push(firstTap);
  }
  first.sort((a, b) => a - b);
  const median = first[Math.floor(first.length / 2)] ?? 0;
  assert.ok(first.length > 0, "some rolls must produce a submission");
  assert.ok(median > 90, `median first submission ${median}s must be over 90s`);
  assert.ok(timeouts / rolls >= 0.3, `${timeouts}/${rolls} rolls ended on time`);
  assert.ok(wins < losses, `learner wins ${wins} vs opponent ${losses}`);
  assert.ok(minChoices >= 3 && maxChoices <= 12, `choice surface ${minChoices}..${maxChoices}`);
  assert.ok(changes / Math.max(1, beats) > 0.01, "positions must change sometimes");
  assert.ok(changes / Math.max(1, beats) < 0.3, "positions must not change every beat");
  assert.ok(oscillations / Math.max(1, changes) < 0.15, `${oscillations}/${changes} changes were immediate A-B-A oscillations`);
});
