import { test } from "node:test";
import assert from "node:assert/strict";
import type { BeatResult, ChoiceView, Control, RollView } from "../src/sim/types.ts";
import type { RollSetupForm } from "../src/ui/roll/wire.ts";
import {
  CHOICE_PREVIEW, beatHeadline, choiceKey, choiceName, choicePreview, choiceUsefulness, clockText, conditionTags, controlChips,
  controlLabel, flatChoices, formFromPrefs, groupChoices, hisForces, keyMoment, likelyPreview, missingWarnings, momentForBeat,
  oddsBand, oddsText, opponentIntentText, opponentVoice, pendingScoreText, percent, planAdd, planMove, planRemove,
  planWithCondition, resumePhase, rollOutcome, scoreLine, setupToRequest, situationLabel, stageLabel, timerExpired, PLAN_LIMIT,
} from "../src/ui/roll/state.ts";

function choice(name: string, group: ChoiceView["group"], odds = 0.5, missing: ChoiceView["missing"] = []): ChoiceView {
  return { choice: { kind: "option", id: name }, name, tag: name, group, odds, missing, cue: `cue ${name}` };
}

test("choices group in engine-ranked order and number 1–9 across the whole list", () => {
  const sections = groupChoices([
    choice("Kimura", "attack"),
    choice("Underhook", "setup"),
    choice("Stand up", "reset"),
    choice("Frame", "defend"),
    choice("Knee slice", "advance"),
    choice("Sweep", "escape"),
  ]);
  assert.deepEqual(sections.map(s => s.group), ["attack", "setup", "escape", "defend", "advance"]);
  assert.deepEqual(sections.map(s => s.items.map(i => i.choice.name)), [
    ["Kimura"], ["Underhook"], ["Stand up", "Sweep"], ["Frame"], ["Knee slice"],
  ]);
  assert.deepEqual(flatChoices([
    choice("Kimura", "attack"), choice("Underhook", "setup"), choice("Stand up", "reset"),
  ]).map(c => c.name), ["Kimura", "Underhook", "Stand up"]);
  const many = groupChoices(Array.from({ length: 12 }, (_, i) => choice(`m${i}`, "attack")));
  assert.equal(many[0]!.items.length, 12);
  assert.equal(many[0]!.items[8]!.key, 9);
  assert.equal(many[0]!.items[9]!.key, null);
});

test("odds wording and missing needs put hard requirements first", () => {
  assert.equal(oddsBand(0.8), "strong");
  assert.equal(oddsBand(0.5), "even");
  assert.equal(oddsBand(0.3), "long");
  assert.equal(oddsBand(0.1), "slim");
  assert.equal(oddsText(0.456), "46%");
  assert.equal(oddsText(-1), "0%");
  const warnings = missingWarnings(choice("x", "attack", 0.4, [
    { why: "soft thing", hard: false }, { why: "hard thing", hard: true }, { why: "third", hard: false },
  ]));
  assert.deepEqual(warnings.map(w => w.why), ["hard thing", "soft thing"]);
});

test("the plan queue caps at four and supports move, remove and a condition", () => {
  const one = choice("a", "setup");
  const two = choice("b", "attack");
  const three = choice("c", "defend");
  let plan = planAdd([], one.choice);
  plan = planAdd(plan, two.choice);
  plan = planAdd(plan, three.choice);
  plan = planAdd(plan, choice("d", "escape").choice);
  assert.equal(plan.length, PLAN_LIMIT);
  assert.deepEqual(planAdd(plan, choice("e", "setup").choice), plan);
  const moved = planMove(plan, 0, 2);
  assert.deepEqual(moved.map(s => choiceKey(s.choice)), ["option:b", "option:c", "option:a", "option:d"]);
  assert.deepEqual(planRemove(moved, 1).map(s => choiceKey(s.choice)), ["option:b", "option:a", "option:d"]);
  const withCondition = planWithCondition(moved, 1, ["pass-knee-slice"]);
  assert.deepEqual(withCondition[1]!.ifTheyDo, ["pass-knee-slice"]);
  assert.deepEqual(planWithCondition(withCondition, 1, [])[1]!.ifTheyDo, undefined);
  assert.equal(choiceName(two.choice, [two]), "b");
  assert.equal(choiceName({ kind: "wait" }, []), "Wait");
  assert.equal(planMove(plan, 1, 9), plan);
});

test("setup normalization clamps weight, round and pace into what the backend accepts", () => {
  const form: RollSetupForm = {
    start: "sit.stand.neutral.distance", style: "wrestler", level: "advanced", opponentKg: 900,
    roundMinutes: 5, decisionSeconds: 0, ruleset: "adcc", mode: "practice",
  };
  assert.deepEqual(setupToRequest(form), {
    start: "sit.stand.neutral.distance", style: "wrestler", level: "advanced", opponentKg: 200,
    roundSeconds: 300, decisionSeconds: 0, ruleset: "adcc", mode: "practice",
  });
  assert.equal(setupToRequest({ ...form, start: "", decisionSeconds: 4 }).decisionSeconds, 5);
  assert.equal(setupToRequest({ ...form, decisionSeconds: 30 }).decisionSeconds, 10);
  assert.equal(setupToRequest({ ...form, roundMinutes: 1 }).roundSeconds, 60);
  assert.equal(setupToRequest({ ...form, opponentKg: Number.NaN }).opponentKg, 75);
  const prefs = formFromPrefs({ start: "x", style: "guard-player", level: "beginner", opponentKg: 75, roundSeconds: 480, decisionSeconds: 6, ruleset: "sub-only", mode: "live" });
  assert.equal(prefs.roundMinutes, 8);
  assert.equal(prefs.mode, "live");
});

test("clocks, percents and score lines read cleanly", () => {
  assert.equal(clockText(0), "0:00");
  assert.equal(clockText(62), "1:02");
  assert.equal(clockText(-5), "0:00");
  assert.equal(clockText(Number.NaN), "0:00");
  assert.equal(percent(0.126), "13%");
  assert.equal(scoreLine({ you: { points: 4, advantages: 2, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 1 } }, "you"), "4 pts · 2 adv · 0 pen");
  assert.equal(pendingScoreText({ you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 }, pending: { side: "you", points: 4, label: "mount" } }), "pending: mount 4");
  assert.equal(pendingScoreText({ you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 }, pending: null }), "");
});

test("a beat becomes one compact line per side with at most two reasons", () => {
  const beat = {
    index: 2, t: 7, you: { choice: { kind: "option", id: "a" }, name: "Knee slice", tag: "pass-knee-slice", result: "countered" },
    them: { name: "They drop their head and stack", tag: "stack", result: "success", intent: "They drop their head to stack" },
    fromSituation: "sit.a", toSituation: "sit.b",
    stateBefore: {} as never, stateAfter: {} as never, forces: [],
    reasons: [
      { side: "you", text: "your underhook was shallow", kind: "need" },
      { side: "them", text: "their crossface was in", kind: "counter" },
      { side: "you", text: "you were tired", kind: "fatigue" },
      { side: "you", text: "fourth", kind: "chance" },
    ],
    score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
  } satisfies BeatResult;
  const head = beatHeadline(beat);
  assert.equal(head.you, "Knee slice → countered");
  assert.equal(head.them, "He drops his head and stack → landed");
  assert.equal(head.reasons.length, 2);
  assert.equal(head.reasons[1]!.side, "them");
  assert.equal(head.reasons[1]!.text, "his crossface was in");
});

test("controls are deduped by kind at the best quality and labelled", () => {
  const controls: Control[] = [
    { by: "you", kind: "underhook", quality: 1 },
    { by: "you", kind: "underhook", quality: 3 },
    { by: "you", kind: "knee-shield", quality: 2 },
    { by: "them", kind: "crossface", quality: 2 },
  ];
  const chips = controlChips(controls, "you");
  assert.deepEqual(chips.map(c => [c.label, c.quality]), [["Underhook", 3], ["Knee shield", 2]]);
  assert.equal(controlChips(controls, "them").length, 1);
  assert.equal(controlLabel("two-on-one"), "Two on one");
});

test("resume, timers, labels and conditions", () => {
  const view = (over: boolean): RollView => ({
    config: { ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 75, roundSeconds: 300, decisionSeconds: 5, start: "sit.a", seed: 1 },
    t: 5, situationId: "sit.a", state: {
      controls: [],
      you: { posture: 0.6, base: 0.5, square: 0.7, pressure: 0.4, mobility: 0.5, fatigue: 0.2, head: "neutral" },
      them: { posture: 0.6, base: 0.5, square: 0.7, pressure: 0.4, mobility: 0.5, fatigue: 0.2, head: "neutral" },
    }, choices: [],
    opponentIntent: { text: "he is passing", forces: [], likely: [{ tag: "pass-knee-slice", name: "Knee slice", p: 0.4 }] },
    plan: [], beats: [], score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } }, over,
  });
  assert.equal(resumePhase(null), "setup");
  assert.equal(resumePhase({ id: "x", mode: "practice", status: "active", ready: true, view: view(false), createdAt: 0, updatedAt: 0 }), "roll");
  assert.equal(resumePhase({ id: "x", mode: "practice", status: "over", ready: true, view: view(true), createdAt: 0, updatedAt: 0 }), "review");
  assert.equal(resumePhase({ id: "x", mode: "practice", status: "over", ready: true, view: view(false), createdAt: 0, updatedAt: 0 }), "review");
  assert.equal(resumePhase({ id: "x", mode: "practice", status: "active", ready: true, view: null, createdAt: 0, updatedAt: 0 }), "setup");
  assert.equal(timerExpired(null, 100), false);
  assert.equal(timerExpired(100, 101), true);
  assert.equal(situationLabel([{ id: "sit.a", name: "Neutral" }], "sit.a"), "Neutral");
  assert.equal(situationLabel([], "sit.closed.bottom"), "closed · bottom");
  const tags = conditionTags(view(false));
  assert.equal(tags[0], "pass-knee-slice");
  assert.equal(new Set(tags).size, tags.length);
  const moment = { beat: 1, kind: "mistake" as const, text: "x" };
  assert.equal(momentForBeat([moment], { index: 1 } as BeatResult), moment);
  assert.equal(momentForBeat([{ ...moment, beat: 2 }], { index: 1 } as BeatResult)?.beat, 2);
  assert.equal(momentForBeat([], { index: 1 } as BeatResult), undefined);
});

function testView(over: boolean, extra: Partial<RollView> = {}): RollView {
  return {
    config: { ruleset: "ibjjf-white", style: "balanced", level: "equal", opponentKg: 75, roundSeconds: 300, decisionSeconds: 0, start: "sit.a", seed: 7 },
    t: 0, situationId: "sit.a",
    state: {
      controls: [],
      you: { posture: 0.6, base: 0.5, square: 0.7, pressure: 0.4, mobility: 0.5, fatigue: 0.2, head: "neutral" },
      them: { posture: 0.6, base: 0.5, square: 0.7, pressure: 0.4, mobility: 0.5, fatigue: 0.2, head: "neutral" },
    },
    choices: [],
    opponentIntent: { text: "", forces: [], likely: [] },
    plan: [], beats: [],
    score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
    over,
    ...extra,
  };
}

function testBeat(extra: Partial<BeatResult> = {}): BeatResult {
  return {
    index: 0, t: 0,
    you: { choice: { kind: "option", id: "opt.finish" }, name: "Finish", tag: "finish", result: "success" },
    them: { name: "Knee shield", tag: "knee-shield", result: "failed", intent: "He fights the grip" },
    fromSituation: "sit.a", toSituation: "sit.a",
    stateBefore: testView(false).state, stateAfter: testView(false).state,
    forces: [], reasons: [],
    score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
    ...extra,
  };
}

test("the rail keeps the engine's order and shows at most nine before More", () => {
  const choices = [
    ...Array.from({ length: 15 }, (_, i) => choice(`Setup ${i}`, "setup", 0.5)),
    choice("Triangle choke", "attack", 0.55),
    choice("Locked armbar", "attack", 0.2, [{ why: "the elbow is not across", hard: true }]),
  ];
  assert.ok(choiceUsefulness(choices[15]!) > choiceUsefulness(choices[0]!));
  assert.ok(choiceUsefulness(choices[0]!) > choiceUsefulness(choices[16]!));
  const preview = choicePreview(choices, CHOICE_PREVIEW);
  assert.equal(preview.shown.length, 9);
  assert.equal(preview.hidden, choices.length - 9);
  assert.deepEqual(preview.shown.map(c => c.name), choices.slice(0, 9).map(c => c.name));
  assert.equal(choicePreview(choices, 100).shown.length, choices.length);
  assert.equal(choicePreview([], 9).hidden, 0);
  const ranked = [choice("Triangle choke", "attack", 0.4), ...Array.from({ length: 15 }, (_, i) => choice(`Setup ${i}`, "setup", 0.8))];
  const mixed = choicePreview(ranked, 9);
  assert.equal(mixed.shown[0]!.name, "Triangle choke");
  assert.equal(mixed.shown.filter(c => c.group === "setup").length, 8);
});

test("submission cues expose their stage", () => {
  assert.equal(stageLabel(choice("Triangle", "attack")), "");
  assert.equal(stageLabel({ ...choice("Triangle", "attack"), cue: "Entry (1/3): pull the head" }), "Entry 1/3");
  assert.equal(stageLabel({ ...choice("Triangle", "attack"), cue: "Lock (2/3): squeeze" }), "Lock 2/3");
  assert.equal(stageLabel({ ...choice("Triangle", "attack"), cue: "Finish (3/3): pull the head" }), "Finish 3/3");
});

test("opponent names, forces and likely actions are spoken as his", () => {
  assert.equal(opponentVoice("They drop their head to stack"), "He drops his head to stack");
  assert.equal(opponentVoice("They are heavy on you"), "He is heavy on you");
  assert.equal(opponentVoice("They push their hips into you"), "He pushes his hips into you");
  assert.equal(opponentVoice("Their arm is inside your legs"), "His arm is inside your legs");
  assert.equal(opponentVoice("They don't let you close the gap"), "He doesn't let you close the gap");
  assert.equal(opponentVoice("He already postures"), "He already postures");

  const forces = [
    { by: "you" as const, from: "chest" as const, on: "chest" as const, dir: "drive-forward" as const, magnitude: 0.5, label: "your pressure" },
    { by: "them" as const, from: "near-knee" as const, on: "hips" as const, dir: "pry-open" as const, magnitude: 0.7, label: "prying the knee" },
  ];
  assert.deepEqual(hisForces(forces).map(f => f.by), ["them"]);
  const likely = [
    { tag: "strip-grip", name: "They strip the grip", p: 0.1 },
    { tag: "posture-up", name: "Posture up", p: 0.4 },
    { tag: "pummel", name: "Pummel", p: 0.3 },
    { tag: "frame", name: "Frame", p: 0.2 },
    { tag: "none", name: "Nothing", p: 0 },
  ];
  const top = likelyPreview(likely, 4);
  assert.deepEqual(top.map(entry => entry.p), [0.4, 0.3, 0.2, 0.1]);
  assert.equal(top[3]!.name, "He strips the grip");
  assert.ok(top.reduce((sum, entry) => sum + entry.p, 0) <= 1);
});

test("a second-person cue is replaced with his readout", () => {
  const cue = testView(false, {
    opponentIntent: {
      text: "Strip the wrist grip. Peel the pinky side; turn your wrist.",
      forces: [{ by: "them", from: "near-wrist", on: "near-wrist", dir: "pry-open", magnitude: 0.6, label: "peeling the grip" }],
      likely: [{ tag: "strip-grip", name: "Strip the wrist grip", p: 0.6 }],
    },
  });
  const read = opponentIntentText(cue);
  assert.match(read, /^He's working to strip the wrist grip/);
  assert.ok(!/your wrist/.test(read));
  const third = "He's trying to posture up and pull his trapped arm out.";
  assert.equal(opponentIntentText(testView(false, { opponentIntent: { text: third, forces: [], likely: [] } })), third);
  const mixed = "He's trying to posture up. Answer with the underhook. Your posture is broken.";
  assert.equal(opponentIntentText(testView(false, { opponentIntent: { text: mixed, forces: [], likely: [] } })), "He's trying to posture up.");
});

test("the end of a roll reads as a submission or a time decision", () => {
  const situations = [
    { id: "sit.closed.bottom", name: "Closed guard · bottom" },
    { id: "sit.tap-triangle", name: "Triangle: they tap" },
    { id: "sit.tapped-triangle", name: "Triangle: you tap" },
  ];
  const winBeat = testBeat({
    index: 3, t: 10, toSituation: "sit.tap-triangle",
    terminal: { kind: "you-win", note: "Their head and one arm are inside your legs; the choke finishes." },
    you: { choice: { kind: "option", id: "opt.triangle" }, name: "Triangle choke", tag: "triangle", result: "success" },
    score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
  });
  const win = rollOutcome(testView(true, { situationId: "sit.tap-triangle", beats: [winBeat] }), situations);
  assert.equal(win.kind, "you-win");
  assert.equal(win.badge, "You win");
  assert.equal(win.title, "Triangle");
  assert.equal(win.method, "Submission");
  assert.match(win.detail, /^His head/);
  assert.equal(win.finalPosition, "Triangle: they tap");
  assert.equal(win.beat, winBeat);
  assert.equal(keyMoment(testView(true, { beats: [winBeat] })), winBeat);

  const loseBeat = testBeat({
    toSituation: "sit.tapped-triangle",
    terminal: { kind: "you-lose", note: "Their legs lock around your neck and an arm." },
    you: { choice: { kind: "option", id: "opt.posture" }, name: "Posture up", tag: "posture-up", result: "failed" },
    them: { name: "Triangle", tag: "triangle", result: "success", intent: "He locks the triangle" },
  });
  const loss = rollOutcome(testView(true, { situationId: "sit.tapped-triangle", beats: [loseBeat] }), situations);
  assert.equal(loss.kind, "you-lose");
  assert.equal(loss.badge, "He wins");
  assert.equal(loss.title, "Triangle");
  assert.match(loss.detail, /^His legs/);

  const timeBeat = testBeat({
    t: 300, terminal: { kind: "reset", note: "Time. 300 s elapsed; the round is decided on the score." },
    score: { you: { points: 4, advantages: 2, penalties: 0 }, them: { points: 2, advantages: 0, penalties: 1 } },
  });
  const timed = rollOutcome(testView(true, { t: 300, beats: [timeBeat], score: timeBeat.score }), situations);
  assert.equal(timed.kind, "time");
  assert.equal(timed.badge, "Time");
  assert.equal(timed.title, "You win on points");
  assert.equal(timed.winner, "you");
  assert.equal(timed.method, "Decision");
  assert.equal(timed.score.you.points, 4);

  const even = testView(true, { t: 300, beats: [timeBeat], score: { you: { points: 2, advantages: 0, penalties: 0 }, them: { points: 2, advantages: 0, penalties: 0 } } });
  assert.equal(rollOutcome(even, situations).title, "Draw on points");
});
