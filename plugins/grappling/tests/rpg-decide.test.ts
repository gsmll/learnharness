import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultLadder, gradeBeats, initLadder, ladderEvent, ladderHides, ladderOpen, LADDER_MODES, scoreDecision, seedOf, shuffledIds,
  TIMED_SECONDS, type DecisionContext,
} from "../src/rpg/decide.ts";
import { availableFor, indexWorld } from "../src/rpg/engine.ts";
import type { BeatResult, MicroState } from "../src/sim/types.ts";
import type { Option, Outcome, Situation, Threat, World } from "../src/rpg/types.ts";

function sit(id: string, extra: Partial<Situation> = {}): Situation {
  return {
    id, positionId: "side.bottom", name: id, detail: "A precise picture of the position.", grips: { you: [], them: [] },
    initiative: "them", danger: 2, priority: "Survive first.", principles: ["p.frame", "p.elbow-knee"], source: "seed", ...extra,
  };
}
function out(to: string, weight: number, label: Outcome["label"], opponentAction = "reacts"): Outcome {
  return { to, weight, label, opponentAction };
}
function opt(id: string, from: string, outcomes: Outcome[], extra: Partial<Option> = {}): Option {
  return {
    id, from, name: id, kind: "escape", requires: [], rationale: "Because the position asks for it.", risk: "Gets stuffed.",
    steps: ["a", "b"], principles: [], outcomes, source: "seed", ...extra,
  };
}

const SAFE = sit("sit.safe", { initiative: "you", danger: 0 });
const SAFE2 = sit("sit.safe2", { initiative: "you", danger: 1 });
const HERE = sit("sit.a");
const ANSWER = opt("opt.answer", "sit.a", [out("sit.safe", 6, "success"), out("sit.a", 2, "partial"), out("sit.bad", 2, "countered")], {
  name: "Knee-elbow escape", requires: ["Their weight is forward", "You can get your knee inside"], principles: ["p.frame", "p.elbow-knee"],
});
const HOLD = opt("opt.hold", "sit.a", [out("sit.a", 8, "success"), out("sit.bad", 2, "stuffed")], { name: "Hold the frames", kind: "frame" });
const OTHER = opt("opt.other", "sit.a", [out("sit.safe2", 5, "success"), out("sit.a", 5, "partial")], { name: "Bridge and roll", kind: "sweep" });
const WAIT = opt("opt.wait", "sit.a", [out("sit.a", 10, "partial")], { name: "Wait", kind: "wait" });
const BAD = sit("sit.bad", { initiative: "them", danger: 3, terminal: { kind: "you-lose", note: "Tapped." } });
const THREAT: Threat = { id: "thr.choke", from: "sit.a", name: "Chokes you", weight: 1, to: "sit.bad", tell: "His elbow is tight to your neck.", answers: ["opt.answer"], source: "seed" };

const WORLD: World = {
  start: "sit.a",
  situations: [HERE, SAFE, SAFE2, BAD],
  options: [ANSWER, HOLD, OTHER, WAIT],
  blocked: [{ id: "blk.turn", from: "sit.a", name: "Turn to your knees", kind: "dangerous", reason: "That gives up the back.", source: "seed" }],
  threats: [THREAT],
};

const LOOKUP = (id: string) => WORLD.situations.find(s => s.id === id);
function ctx(extra: Partial<DecisionContext> = {}): DecisionContext {
  return { options: [ANSWER, HOLD, OTHER, WAIT], threats: [THREAT], blocked: WORLD.blocked, situations: LOOKUP, ...extra };
}

// ---- ladder ----------------------------------------------------------------------------------------------------------

test("ladder: the default is Decide for new situations and Blind for due ones", () => {
  assert.equal(defaultLadder(false, false), "decide");
  assert.equal(defaultLadder(true, false), "decide");
  assert.equal(defaultLadder(true, true), "blind");
  assert.equal(defaultLadder(false, true), "decide", "an unseen item cannot be due in a useful way");
  assert.deepEqual(LADDER_MODES, ["read", "decide", "blind", "timed"]);
});

test("ladder: Timed is 4 s, Decide hides the answer, Blind hides the options", () => {
  const decide = initLadder({ mode: "decide", optionIds: ["a", "b", "c"], seed: 7 });
  assert.equal(decide.seconds, 0);
  assert.equal(ladderHides(decide), true);
  assert.equal(ladderOpen(decide), true);
  assert.equal(decide.order.length, 3);
  const blind = initLadder({ mode: "blind", optionIds: ["a", "b"], seed: 7 });
  assert.equal(ladderHides(blind), true);
  assert.equal(ladderOpen(blind), false, "Blind has no option list to click");
  assert.deepEqual(blind.order, []);
  const timed = initLadder({ mode: "timed", optionIds: ["a"], seed: 7 });
  assert.equal(timed.seconds, TIMED_SECONDS);
  assert.equal(ladderHides(timed), true);
  const read = initLadder({ mode: "read" });
  assert.equal(ladderHides(read), false);
  assert.equal(ladderOpen(read), true);
});

test("ladder: commit, expire and mode changes are a pure reducer", () => {
  let st = initLadder({ mode: "decide", optionIds: ["a", "b"], seed: 3 });
  st = ladderEvent(st, { type: "commit" });
  assert.equal(st.phase, "committed");
  assert.equal(ladderHides(st), false);
  assert.equal(ladderEvent(st, { type: "expire" }), st, "an untimed decision does not expire");
  const again = ladderEvent(st, { type: "reset", optionIds: ["a", "b"], seed: 9 });
  assert.equal(again.phase, "choosing");
  assert.notDeepEqual(again.order, st.order);

  let timed = initLadder({ mode: "timed", optionIds: ["a", "b"], seed: 3 });
  timed = ladderEvent(timed, { type: "expire" });
  assert.equal(timed.phase, "expired");
  assert.equal(ladderEvent(timed, { type: "commit" }), timed, "a committed or expired decision cannot be committed twice");
  const mode = ladderEvent(timed, { type: "mode", mode: "read" });
  assert.equal(mode.mode, "read");
  assert.equal(mode.phase, "choosing");
  assert.equal(mode.seconds, 0);
});

test("ladder: the shuffle is deterministic and a permutation", () => {
  const ids = ["a", "b", "c", "d", "e", "f"];
  const one = shuffledIds(ids, 42);
  assert.deepEqual(one, shuffledIds(ids, 42));
  assert.deepEqual([...one].sort(), [...ids].sort());
  assert.notDeepEqual(one, shuffledIds(ids, 43));
  assert.equal(seedOf("sit.a"), seedOf("sit.a"));
  assert.notEqual(seedOf("sit.a"), seedOf("sit.b"));
});

// ---- scoring --------------------------------------------------------------------------------------------------------

test("scoring: answering the active threat is the expert read; a hold buys time; ignoring the threat is weak", () => {
  const answer = scoreDecision(HERE, "opt.answer", ctx());
  assert.equal(answer.rating, 4);
  assert.equal(answer.acceptable, true);
  assert.equal(answer.matchedOptionId, "opt.answer");
  assert.deepEqual(answer.threatAnswers, ["thr.choke"]);
  assert.match(answer.reasons.join(" "), /Answers Chokes you/);
  assert.equal(answer.cueMissed, null);

  const hold = scoreDecision(HERE, "opt.hold", ctx());
  assert.equal(hold.rating, 2);
  assert.equal(hold.holds, true);
  assert.match(hold.reasons.join(" "), /buys time/i);
  assert.match(hold.cueMissed ?? "", /elbow/i);

  const other = scoreDecision(HERE, "opt.other", ctx());
  assert.equal(other.rating, 2);
  assert.match(other.reasons.join(" "), /Does not answer/);
  assert.match(other.cueMissed ?? "", /elbow/i);

  const wait = scoreDecision(HERE, "opt.wait", ctx());
  assert.equal(wait.rating, 1);
  assert.match(wait.reasons.join(" "), /waiting hands them/i);
});

test("scoring: a hold is acceptable when no authored option answers the threat", () => {
  const onlyHold = opt("opt.hold", "sit.a", [out("sit.a", 9, "success"), out("sit.a", 1, "partial")], { name: "Protect the neck", kind: "frame" });
  const s = scoreDecision(HERE, "opt.hold", { options: [onlyHold], threats: [THREAT], situations: LOOKUP });
  assert.equal(s.rating, 3);
  assert.equal(s.acceptable, true);
  assert.match(s.reasons.join(" "), /defend or improve/i);
});

test("scoring: Blind matches free text, uses the rubric, and refuses gibberish", () => {
  const matched = scoreDecision(HERE, "knee elbow escape", { ...ctx(), why: "their weight is forward" });
  assert.equal(matched.matchedOptionId, "opt.answer");
  assert.equal(matched.rating, 4);
  assert.match(matched.reasons.join(" "), /matched your words/);

  const gibberish = scoreDecision(HERE, "banana split", ctx());
  assert.equal(gibberish.rating, 1);
  assert.equal(gibberish.matchedOptionId, null);
  assert.match(gibberish.reasons.join(" "), /No authored move matched/);

  const directed = scoreDecision(HERE, "turn to your knees", ctx());
  assert.equal(directed.rating, 1);
  assert.match(directed.reasons.join(" "), /Don't/i);
});

test("scoring: a missing requirement or an illegal option is rated 1", () => {
  const missing = scoreDecision(HERE, "opt.answer", ctx({ missing: o => o.id === "opt.answer" ? ["near underhook"] : [] }));
  assert.equal(missing.rating, 1);
  assert.match(missing.reasons.join(" "), /Missing a requirement: near underhook/);

  const illegal = scoreDecision(HERE, "opt.answer", ctx({ illegal: o => o.id === "opt.answer" }));
  assert.equal(illegal.rating, 1);
  assert.match(illegal.reasons.join(" "), /Not allowed/);
});

test("scoring: a named principle lifts a second-choice read but cannot rescue a poor one", () => {
  const why = scoreDecision(HERE, "opt.other", { ...ctx(), why: "I want the frame and elbow-knee connection" });
  assert.equal(why.rating, 3, "bridge is not the top answer, but the read named the governing principle");
  assert.match(why.reasons.join(" "), /Your why named/);
  const gibberishWhy = scoreDecision(HERE, "opt.other", { ...ctx(), why: "because I am strong" });
  assert.equal(gibberishWhy.rating, 2);
});

test("F12: an option whose success stays put is flagged as a hold", () => {
  const ix = indexWorld(WORLD);
  const avail = availableFor(ix, HERE, { ruleset: "ibjjf-white", mode: "live", level: "equal" });
  const byId = new Map(avail.options.map(o => [o.option.id, o]));
  assert.equal(byId.get("opt.hold")!.holds, true);
  assert.equal(byId.get("opt.answer")!.holds, false);
  assert.equal(scoreDecision(HERE, "opt.hold", ctx()).holds, true);
});

// ---- Roll beat grading -----------------------------------------------------------------------------------------------

const BODY = { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.5, mobility: 0.5, fatigue: 0, head: "neutral" as const };
function state(): MicroState { return { controls: [], you: { ...BODY }, them: { ...BODY } }; }
function beat(index: number, result: BeatResult["you"]["result"], extra: Partial<BeatResult> = {}): BeatResult {
  return {
    index, t: index * 2.5,
    you: { choice: { kind: "option", id: "opt.answer" }, name: "Knee-elbow escape", tag: "escape", result },
    them: { name: "Crossface", tag: "crossface", result: "success", intent: "He drives his shoulder across your jaw." },
    fromSituation: "sit.a", toSituation: "sit.safe", stateBefore: state(), stateAfter: state(), forces: [], reasons: [],
    score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
    ...extra,
  };
}

test("gradeBeats: a lucky success with a better choice available is still a weak decision", () => {
  const g = gradeBeats([beat(0, "success", { toSituation: "sit.a", better: { choice: { kind: "option", id: "opt.other" }, name: "Bridge and roll", why: "It keeps you moving to a better position." } })]);
  assert.equal(g.grades[0]!.rating, 2);
  assert.equal(g.grades[0]!.kind, "lucky");
  assert.match(g.grades[0]!.headline, /result went your way/);
  assert.match(g.summary, /1 good result hid a weaker decision/);
  assert.match(g.lessons[0]!.lesson ?? "", /Bridge and roll/);
});

test("gradeBeats: a failed attempt with a sharper alternative is still sound, not a fake success", () => {
  const g = gradeBeats([beat(0, "failed", { better: { choice: { kind: "option", id: "opt.other" }, name: "Bridge and roll", why: "It keeps you moving to a better position." } })]);
  assert.equal(g.grades[0]!.rating, 3);
  assert.match(g.grades[0]!.headline, /sound decision/i);
  assert.doesNotMatch(g.grades[0]!.headline, /it works/i);
});

test("gradeBeats: the best line that met a counter is still the best decision", () => {
  const g = gradeBeats([beat(0, "failed", { reasons: [{ side: "them", kind: "counter", text: "He had the underhook first." }] })]);
  assert.equal(g.grades[0]!.rating, 4);
  assert.equal(g.grades[0]!.kind, "best");
  assert.match(g.grades[0]!.headline, /best decision/i);
});

test("gradeBeats: a failed requirement is a decision lesson; lessons are capped and carry due ids", () => {
  const beats = [
    beat(0, "failed", { reasons: [{ side: "you", kind: "need", text: "Your underhook was shallow." }] }),
    beat(1, "failed", { better: { choice: { kind: "option", id: "opt.other" }, name: "Bridge and roll", why: "Higher value." } }),
    beat(2, "success"),
  ];
  const g = gradeBeats(beats, { maxLessons: 2, option: id => (id === "opt.answer" ? ANSWER : undefined) });
  assert.equal(g.lessons.length, 2);
  assert.equal(g.lessons[0]!.rating, 2);
  assert.match(g.lessons[0]!.lesson ?? "", /Check: Their weight is forward/);
  assert.ok(g.lessons[0]!.due.includes("p.frame"));
  assert.equal(g.grades[2]!.rating, 4);
  assert.match(g.summary, /2 of 3 decisions were acceptable/);
});

test("gradeBeats: a shrimp under an RNC does not answer the submission, and repeats escalate", () => {
  const locked = state();
  locked.controls = [{ by: "them", kind: "rnc-grip", quality: 2 }, { by: "them", kind: "back-hooks", quality: 3 }];
  const shrimp = (index: number): BeatResult => beat(index, "success", {
    stateBefore: locked,
    stateAfter: locked,
    you: { choice: { kind: "micro", id: "micro.shrimp" }, name: "Shrimp (hip escape)", tag: "shrimp", result: "success" },
    them: { name: "Finishes the RNC", tag: "finish", result: "failed", intent: "His arm is across your neck." },
    toSituation: "sit.a",
  });
  const g = gradeBeats([shrimp(0), shrimp(1), shrimp(2)]);
  assert.equal(g.grades[0]!.rating, 2);
  assert.equal(g.grades[1]!.rating, 1);
  assert.equal(g.grades[2]!.rating, 1);
  assert.match(g.grades[0]!.lesson ?? "", /two hands on the choking wrist/i);
  assert.match(g.grades[1]!.headline, /still has the submission/i);
});

test("gradeBeats: waiting on a locked submission is weak even when the tag is a defence", () => {
  const locked = state();
  locked.controls = [{ by: "them", kind: "rnc-grip", quality: 2 }];
  const hold = beat(0, "failed", {
    stateBefore: locked,
    you: { choice: { kind: "option", id: "opt.hold" }, name: "Defend the neck and wait", tag: "defend-neck", result: "failed" },
    them: { name: "Finishes the RNC", tag: "finish", result: "success", intent: "His arm is across your neck." },
  });
  const g = gradeBeats([hold]);
  assert.equal(g.grades[0]!.rating, 2);
  assert.match(g.grades[0]!.headline, /waiting/i);
  assert.match(g.grades[0]!.lesson ?? "", /two hands on the choking wrist/i);
});

test("gradeBeats: the actual defence under an RNC is the best decision", () => {
  const locked = state();
  locked.controls = [{ by: "them", kind: "rnc-grip", quality: 2 }];
  const twoOnOne = beat(0, "success", {
    stateBefore: locked,
    you: { choice: { kind: "micro", id: "micro.two-on-one-choking-hand" }, name: "Two-on-one the choking hand", tag: "two-on-one-choking-hand", result: "success" },
    them: { name: "Finishes the RNC", tag: "finish", result: "failed", intent: "His arm is across your neck." },
    toSituation: "sit.a",
  });
  const g = gradeBeats([twoOnOne]);
  assert.equal(g.grades[0]!.rating, 4);
  assert.match(g.grades[0]!.headline, /best decision/i);
});

test("gradeBeats: a decision he beats you to is still graded by the read", () => {
  const beaten = beat(0, "preempted");
  const best = gradeBeats([beaten]).grades[0]!;
  assert.equal(best.rating, 4);
  assert.match(best.headline, /beat you to the position/i);
  const second = gradeBeats([beat(0, "preempted", { better: { choice: { kind: "option", id: "opt.other" }, name: "Bridge and roll", why: "It keeps you moving to a better position." } })]).grades[0]!;
  assert.equal(second.rating, 3);
  assert.match(second.headline, /beat you to the position/i);
});

test("gradeBeats: waiting while he acts is poor", () => {
  const g = gradeBeats([beat(0, "none", { you: { choice: { kind: "wait" }, name: "Wait", tag: "wait", result: "none" } })]);
  assert.equal(g.grades[0]!.rating, 1);
  assert.match(g.grades[0]!.headline, /waited/);
});
