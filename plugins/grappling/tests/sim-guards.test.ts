import assert from "node:assert/strict";
import test from "node:test";
import { createRoll, reviewRoll } from "../src/sim/engine.ts";
import { buildSim, microApplies } from "../src/sim/defaults.ts";
import { actionAllowed, classifyAction, kindFromTagName } from "../src/sim/roles.ts";
import { activeThreatForBeat } from "../src/sim/defense.ts";
import { opponentCandidates } from "../src/sim/opponent.ts";
import { thirdPersonName } from "../src/sim/text.ts";
import { gradeBeats } from "../src/rpg/decide.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { ChoiceView, RollConfig } from "../src/sim/types.ts";
import type { OptionKind } from "../src/rpg/types.ts";
import type { World } from "../src/rpg/types.ts";

function cfg(start: string, seed: number, over: Partial<RollConfig> = {}): RollConfig {
  return {
    ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 66,
    roundSeconds: 300, decisionSeconds: 0, start, seed, ...over,
  };
}

function nameKey(name: string): string {
  return name.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/).filter(word => word && !["the", "a", "an", "their", "your", "his", "her", "to", "and", "of"].includes(word)).join(" ");
}

function describe(choice: ChoiceView): { kind?: OptionKind; tag: string; name: string } {
  const picked = choice.choice;
  const option = picked.kind === "option" ? WORLD.options.find(candidate => candidate.id === picked.id) : undefined;
  return { ...(option ? { kind: option.kind } : {}), tag: choice.tag, name: choice.name };
}

const nonTerminal = WORLD.situations.filter(situation => !situation.terminal);
const built = buildSim(WORLD, SIM);
const states = new Map(built.situations.map(situation => [situation.situationId, situation.state]));

test("role linter: every learner choice and opponent candidate belongs to its side of the position", () => {
  for (const situation of nonTerminal) {
    const view = createRoll(WORLD, SIM, cfg(situation.id, 1)).view();
    for (const choice of view.choices) {
      if (choice.choice.kind === "wait") continue;
      assert.ok(actionAllowed(describe(choice), situation.positionId, "you"),
        `${situation.id}: learner offered ${choice.name} [${choice.tag}] in the wrong role`);
    }
    const state = states.get(situation.id);
    if (!state) continue;
    const candidates = opponentCandidates({
      world: WORLD, sim: built, situationId: situation.id, state,
      style: "balanced", level: "equal", ruleset: "ibjjf-white", rng: { next: () => 0.5 },
    });
    assert.ok(candidates.length > 0, `${situation.id}: the opponent has no candidates`);
    for (const candidate of candidates) {
      if (candidate.defense) continue;
      assert.ok(actionAllowed(
        { kind: kindFromTagName(candidate.tag, candidate.name), tag: candidate.tag, name: candidate.name },
        situation.positionId, "them",
      ), `${situation.id}: opponent offered ${candidate.name} [${candidate.tag}] in the wrong role`);
    }
  }
});

test("role linter: the same rule holds for every authored action at its own situation", () => {
  for (const option of WORLD.options) {
    const situation = WORLD.situations.find(candidate => candidate.id === option.from);
    if (!situation) continue;
    const sim = built.options.find(candidate => candidate.optionId === option.id);
    const families = classifyAction({ kind: option.kind, tag: sim?.tag, name: option.name });
    if (families === "pin-control" || families === "standing-tie" || families === "pass" || families === "sweep" || families === "front-submission") {
      // A role-invalid authored option must still be excluded from the rail; it may remain in the world as archive.
      if (!actionAllowed({ kind: option.kind, tag: sim?.tag, name: option.name }, situation.positionId, "you")) {
        const view = createRoll(WORLD, SIM, cfg(situation.id, 1)).view();
        assert.ok(!view.choices.some(choice => choice.choice.kind === "option" && choice.choice.id === option.id),
          `${situation.id}: role-invalid option ${option.name} reached the rail`);
      }
    }
  }
});

test("standing out of range offers no pinning grips", () => {
  const names = createRoll(WORLD, SIM, cfg("sit.stand.neutral.distance", 1)).view().choices.map(choice => choice.name);
  for (const banned of ["Pin the wrist", "Isolate the arm"]) {
    assert.ok(!names.includes(banned), `${banned} must not be a standing choice: ${names.join(", ")}`);
  }
});

test("closed guard top offers no pinning grips, standing ties or duplicate stack buttons", () => {
  const view = createRoll(WORLD, SIM, cfg("sit.closed.top.postured", 1)).view();
  const names = view.choices.map(choice => choice.name);
  for (const banned of ["Pin the wrist", "Isolate the arm", "Win head position inside", "Win inside position", "Establish the collar tie", "Hand-fight to wrist control"]) {
    assert.ok(!names.includes(banned), `${banned} must not be offered inside closed guard top: ${names.join(", ")}`);
  }
  assert.equal(names.filter(name => /stack/i.test(name)).length, 1, `stack is listed once: ${names.join(", ")}`);
});

test("half guard top offers no bottom frames or standing ties", () => {
  for (const start of ["sit.halfg.top.underhooked", "sit.halfg.top.crossface-underhook", "sit.halfg.top.vs-deep-half"]) {
    const names = createRoll(WORLD, SIM, cfg(start, 1)).view().choices.map(choice => choice.name);
    for (const banned of ["Frame the bicep", "Frame the hip", "Frame the neck", "Establish the collar tie", "Hand-fight to wrist control", "Whizzer and sprawl"]) {
      assert.ok(!names.includes(banned), `${start}: ${banned} must not be a top choice: ${names.join(", ")}`);
    }
  }
});

test("the d'arce is never applied by the player underneath", () => {
  const learner = createRoll(WORLD, SIM, cfg("sit.halfg.bottom.underhook", 1)).view();
  assert.ok(!learner.choices.some(choice => /d'?arce/i.test(choice.name)), "bottom half must not offer the d'arce");
  const st = states.get("sit.halfg.top.underhooked");
  assert.ok(st);
  const opponent = opponentCandidates({
    world: WORLD, sim: built, situationId: "sit.halfg.top.underhooked", state: st,
    style: "balanced", level: "equal", ruleset: "ibjjf-white", rng: { next: () => 0.5 },
  });
  assert.ok(!opponent.some(candidate => /d'?arce/i.test(candidate.name)), "the bottom opponent must not throw the d'arce");
});

test("his names put the learner in the second person: 'Pulls you onto your heels'", () => {
  assert.equal(thirdPersonName("Pull them onto their heels"), "Pulls you onto your heels");
  assert.equal(thirdPersonName("Break their posture"), "Breaks your posture");
  assert.equal(thirdPersonName("They drop their head to stack"), "Drops his head to stack");
});

test("no view lists two buttons with the same action name", () => {
  for (const situation of nonTerminal) {
    const names = createRoll(WORLD, SIM, cfg(situation.id, 3)).view().choices.map(choice => nameKey(choice.name));
    const seen = new Set<string>();
    for (const name of names) {
      assert.ok(!seen.has(name), `${situation.id}: duplicate choice name (${name})`);
      seen.add(name);
    }
  }
});

// ---- Text linter ------------------------------------------------------------------------------------------------

const ID = /\b(?:p|sit|t|s|thr|opt|blk|micro)\.[a-z0-9][a-z0-9-]*/i;
const DOUBLED = /[.!?]\s*[.!?]|,\s*,|\s+[,.!?]/;

interface TextBag { where: string; text: string }

function checkText(bag: TextBag, problems: string[]): void {
  if (!bag.text) return;
  if (ID.test(bag.text)) problems.push(`${bag.where} leaks an id: ${bag.text}`);
  if (DOUBLED.test(bag.text)) problems.push(`${bag.where} has doubled punctuation: ${bag.text}`);
  if (/\b(?:she|her)\b/.test(bag.text)) problems.push(`${bag.where} uses a female pronoun for the male opponent: ${bag.text}`);
  if (/\b(?:undefined|NaN)\b/.test(bag.text)) problems.push(`${bag.where} has undefined/NaN: ${bag.text}`);
}

test("text linter: no ids, doubled punctuation, perspective slips, coaching in his voice or duplicate names", () => {
  const problems: string[] = [];
  const starts = ["sit.stand.neutral.distance", "sit.closed.bottom.posture-broken", "sit.closed.top.postured",
    "sit.halfg.top.underhooked", "sit.halfg.bottom.underhook", "sit.side.bottom.framed", "sit.mount.bottom.flat",
    "sit.back.bottom.seatbelt-on", "sit.ashi.bottom.entangled"];
  // Every authored start contributes its view text, so the sweep covers all situations and all roles.
  for (const situation of nonTerminal) {
    const view = createRoll(WORLD, SIM, cfg(situation.id, 2)).view();
    checkText({ where: `${situation.id} intent`, text: view.opponentIntent.text }, problems);
    if (/^(?:answer|your|you)\b/i.test(view.opponentIntent.text) || /answer with/i.test(view.opponentIntent.text)) {
      problems.push(`${situation.id}: coaching line in his voice: ${view.opponentIntent.text}`);
    }
    for (const choice of view.choices) {
      checkText({ where: `${situation.id} choice`, text: choice.name }, problems);
      checkText({ where: `${situation.id} cue`, text: choice.cue }, problems);
      for (const missing of choice.missing) checkText({ where: `${situation.id} missing`, text: missing.why }, problems);
    }
    for (const likely of view.opponentIntent.likely) checkText({ where: `${situation.id} likely`, text: likely.name }, problems);
  }
  let beats = 0;
  for (const start of starts) {
    for (let seed = 1; seed <= 10; seed++) {
      const roll = createRoll(WORLD, SIM, cfg(start, seed, { style: seed % 2 ? "balanced" : "guard-player" }));
      let a = (seed * 2654435761) | 0;
      const next = (): number => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let beat = 0; beat < 22 && !roll.view().over; beat++) {
        const view = roll.view();
        checkText({ where: `${start} intent`, text: view.opponentIntent.text }, problems);
        if (/^(?:answer|your|you)\b/i.test(view.opponentIntent.text) || /answer with/i.test(view.opponentIntent.text)) {
          problems.push(`${start}: coaching line in his voice: ${view.opponentIntent.text}`);
        }
        if (/trying to (?:break|control|take|pull|push|snap)[^.]*\bhis\s+(?:posture|base)\b/i.test(view.opponentIntent.text)) {
          problems.push(`${start}: learner body described as his: ${view.opponentIntent.text}`);
        }
        const names = new Set<string>();
        for (const choice of view.choices) {
          const key = nameKey(choice.name);
          if (names.has(key)) problems.push(`${view.situationId}: duplicate choice ${choice.name}`);
          names.add(key);
          checkText({ where: `${view.situationId} choice`, text: choice.name }, problems);
          checkText({ where: `${view.situationId} cue`, text: choice.cue }, problems);
          for (const missing of choice.missing) checkText({ where: `${view.situationId} missing`, text: missing.why }, problems);
        }
        for (const likely of view.opponentIntent.likely) checkText({ where: `${view.situationId} likely`, text: likely.name }, problems);
        const chosen = view.choices[Math.floor(next() * view.choices.length)]!;
        const result = roll.step(chosen.choice);
        beats++;
        checkText({ where: `${start} your name`, text: result.you.name }, problems);
        checkText({ where: `${start} his name`, text: result.them.name }, problems);
        checkText({ where: `${start} his intent`, text: result.them.intent }, problems);
        for (const reason of result.reasons) checkText({ where: `${start} reason`, text: reason.text }, problems);
        if (result.better) {
          checkText({ where: `${start} better name`, text: result.better.name }, problems);
          checkText({ where: `${start} better why`, text: result.better.why }, problems);
          if (result.better.why.includes(result.better.name)) problems.push(`${start}: better text repeats the move name: ${result.better.why}`);
        }
        const graded = gradeBeats([result], {
          maxLessons: 1,
          option: id => WORLD.options.find(option => option.id === id),
          situation: id => WORLD.situations.find(situation => situation.id === id),
        });
        checkText({ where: `${start} grade`, text: graded.grades[0]!.headline }, problems);
        checkText({ where: `${start} lesson`, text: graded.grades[0]!.lesson ?? "" }, problems);
      }
      if (seed <= 2) {
        const review = reviewRoll(roll);
        checkText({ where: `${start} review`, text: review.summary }, problems);
        for (const moment of review.moments) {
          checkText({ where: `${start} moment`, text: moment.text }, problems);
          checkText({ where: `${start} better`, text: moment.better ?? "" }, problems);
        }
      }
    }
  }
  assert.ok(beats >= 500, `the text sweep must cover real beats, got ${beats}`);
  assert.deepEqual(problems.slice(0, 12), [], `${problems.length} text problems`);
});

// ---- Grading is not noise ---------------------------------------------------------------------------------------

test("decision grades: ranked play is mostly the best line, not a wall of 2s", () => {
  const ratings: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let total = 0;
  for (const start of ["sit.stand.neutral.distance", "sit.closed.bottom.posture-broken", "sit.closed.top.postured", "sit.halfg.top.underhooked"]) {
    for (let seed = 1; seed <= 10; seed++) {
      const roll = createRoll(WORLD, SIM, cfg(start, seed));
      for (let beat = 0; beat < 20 && !roll.view().over; beat++) {
        const view = roll.view();
        const result = roll.step(view.choices[0]!.choice);
        const grade = gradeBeats([result], { option: id => WORLD.options.find(option => option.id === id) }).grades[0]!;
        ratings[grade.rating]++;
        total++;
      }
    }
  }
  assert.ok(total > 200);
  assert.ok(ratings[4] / total > 0.6, `ranked play only ${ratings[4]}/${total} best lines (${JSON.stringify(ratings)})`);
  assert.ok((ratings[1] + ratings[2]) / total < 0.2, `ranked play still grades weak too often: ${JSON.stringify(ratings)}`);
});

// ---- Simultaneous resolution ------------------------------------------------------------------------------------

test("no beat reports both sides landed while only one position change took effect (500 rolls)", () => {
  let beats = 0;
  let bothMoved = 0;
  let preempted = 0;
  let compatibleBoth = 0;
  for (let r = 0; r < 500; r++) {
    const seed = (1 + r * 7919) | 0;
    const roll = createRoll(WORLD, SIM, cfg(WORLD.start, seed));
    let a = (seed * 2654435761) | 0;
    const next = (): number => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let beat = 0; beat < 200; beat++) {
      const view = roll.view();
      if (view.over) break;
      roll.step(view.choices[Math.floor(next() * view.choices.length)]!.choice);
    }
    for (const beat of roll.view().beats) {
      beats++;
      const youLanded = beat.you.result === "success" || beat.you.result === "partial";
      const themLanded = beat.them.result === "success" || beat.them.result === "partial";
      if (youLanded && themLanded) {
        compatibleBoth++;
        if (beat.fromSituation !== beat.toSituation) bothMoved++;
      }
      if (beat.you.result === "preempted" || beat.them.result === "preempted") preempted++;
    }
  }
  assert.ok(beats > 30000, `expected a real soak, got ${beats} beats`);
  assert.equal(bothMoved, 0, `both sides landed while the position changed ${bothMoved} times`);
  assert.ok(compatibleBoth > 0, "compatible simultaneous successes must still be possible");
  assert.ok(preempted > 0, "the race must actually preempt one side sometimes");
});

// ---- Grade distribution over the soak ---------------------------------------------------------------------------

interface GradeDistribution {
  ratings: Record<1 | 2 | 3 | 4, number>;
  total: number;
  average: number;
  fourShare: number;
  weakShare: number;
  threatOnes: number;
  threatTotal: number;
}

function gradePolicy(policy: "ranked" | "random" | "mixed", rolls: number): GradeDistribution {
  const ratings: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let total = 0;
  let threatOnes = 0;
  let threatTotal = 0;
  for (let r = 0; r < rolls; r++) {
    const seed = (1 + r * 7919) | 0;
    const roll = createRoll(WORLD, SIM, cfg(WORLD.start, seed));
    let a = (seed * 2654435761) | 0;
    const next = (): number => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let beat = 0; beat < 200; beat++) {
      const view = roll.view();
      if (view.over) break;
      const pick = policy === "ranked" ? view.choices[0]!
        : policy === "mixed" && beat % 3 !== 2 ? view.choices[0]!
          : view.choices[Math.floor(next() * view.choices.length)]!;
      roll.step(pick.choice);
    }
    const graded = gradeBeats(roll.view().beats, {
      option: id => WORLD.options.find(option => option.id === id),
      situation: id => WORLD.situations.find(situation => situation.id === id),
    });
    for (const grade of graded.grades) {
      ratings[grade.rating]++;
      total++;
      const beat = roll.view().beats[grade.beat];
      if (beat && activeThreatForBeat(beat)) {
        threatTotal++;
        if (grade.rating === 1) threatOnes++;
      }
    }
  }
  return {
    ratings,
    total,
    average: (ratings[1] + 2 * ratings[2] + 3 * ratings[3] + 4 * ratings[4]) / Math.max(1, total),
    fourShare: ratings[4] / Math.max(1, total),
    weakShare: (ratings[1] + ratings[2]) / Math.max(1, total),
    threatOnes,
    threatTotal,
  };
}

test("grade distribution: random is spread out, ranked is clearly better, and threat ignores grade 1", () => {
  const ranked = gradePolicy("ranked", 30);
  const random = gradePolicy("random", 30);
  const mixed = gradePolicy("mixed", 30);
  assert.ok(random.fourShare <= 0.35, `random 4s ${(100 * random.fourShare).toFixed(1)}%`);
  assert.ok(random.weakShare >= 0.25, `random 2-or-below ${(100 * random.weakShare).toFixed(1)}%`);
  assert.ok(random.threatOnes / Math.max(1, random.threatTotal) >= 0.10,
    `random threat 1s ${random.threatOnes}/${random.threatTotal}`);
  assert.ok(ranked.average >= random.average + 0.6, `ranked ${ranked.average.toFixed(2)} vs random ${random.average.toFixed(2)}`);
  assert.ok(mixed.average > random.average && mixed.average < ranked.average,
    `mixed ${mixed.average.toFixed(2)} should sit between ${random.average.toFixed(2)} and ${ranked.average.toFixed(2)}`);
  assert.ok(ranked.ratings[4] > 0 && random.ratings[2] > 0 && random.ratings[1] > 0, "all four rungs are used");
});

// ---- Half-guard top progress ------------------------------------------------------------------------------------

test("half guard top's best actions make progress against an equal opponent", () => {
  let attempts = 0;
  let successes = 0;
  let left = 0;
  let rolls = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const roll = createRoll(WORLD, SIM, cfg("sit.halfg.top.underhooked", seed));
    rolls++;
    let moved = false;
    for (let beat = 0; beat < 14 && !roll.view().over; beat++) {
      const view = roll.view();
      if (view.situationId !== "sit.halfg.top.underhooked") { moved = true; break; }
      const choice = view.choices.find(candidate => /Crossface to flatten|Whizzer and sprawl/i.test(candidate.name)) ?? view.choices[0]!;
      const result = roll.step(choice.choice);
      attempts++;
      if (result.you.result === "success" || result.you.result === "partial") successes++;
      if (result.toSituation !== "sit.halfg.top.underhooked") { moved = true; break; }
    }
    if (moved) left++;
  }
  assert.ok(successes / attempts >= 0.42, `half-top best actions succeed ${(100 * successes / attempts).toFixed(0)}%`);
  assert.ok(left / rolls >= 0.75, `only ${left}/${rolls} rolls left the half-top underhook inside 14 beats`);
});
