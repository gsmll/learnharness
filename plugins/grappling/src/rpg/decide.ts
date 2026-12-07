/**
 * Decision training for the situation RPG: a difficulty ladder (Read / Decide / Blind / Timed), a rubric that scores
 * the choice rather than the dice, and a pure grader for Roll beats.
 *
 * `scoreDecision` is the single source of truth for "was that a good decision?". The engine calls it before rolling
 * an outcome, so mastery evidence is written from the read, not from luck. The same function grades a free-text
 * answer in Blind mode by fuzzy-matching it with `src/practice/observe.ts`, then checking it against the situation's
 * threat answers, the option's `requires`, and the principle ids that govern the position.
 *
 * Pure: no I/O, no clock, no globals.
 */
import { fuzzyScore, tokens } from "../practice/observe.ts";
import { activeThreatForBeat, isThreatDefence, threatCoach, type ActiveThreat } from "../sim/defense.ts";
import type { BeatResult, Choice } from "../sim/types.ts";
import type { Blocked, Option, Situation, Threat } from "./types.ts";

// ---- difficulty ladder ---------------------------------------------------------------------------------------------

/** The four rungs. `timed` is Decide with a short clock (3–5 s). */
export type LadderMode = "read" | "decide" | "blind" | "timed";
export const LADDER_MODES: readonly LadderMode[] = ["read", "decide", "blind", "timed"];
/** Seconds on the Timed rung. Short enough that the read has to be immediate. */
export const TIMED_SECONDS = 4;
export const LADDER_LABEL: Record<LadderMode, string> = { read: "Read", decide: "Decide", blind: "Blind", timed: "Timed" };

export interface LadderState {
  mode: LadderMode;
  phase: "choosing" | "committed" | "expired";
  /** Clock length; 0 when untimed. */
  seconds: number;
  seed: number;
  /** Display order for a Decide screen. Empty in Blind/Read. */
  order: string[];
}

export type LadderEvent =
  | { type: "commit" }
  | { type: "reveal" }
  | { type: "expire" }
  | { type: "reset"; optionIds?: readonly string[]; seed?: number }
  | { type: "mode"; mode: LadderMode }
  | { type: "seed"; optionIds: readonly string[]; seed?: number };

export function ladderSeconds(mode: LadderMode): number {
  return mode === "timed" ? TIMED_SECONDS : 0;
}

/** New situations get Decide; a due (decaying or FSRS-due) situation gets Blind. */
export function defaultLadder(seen: boolean, due: boolean): "decide" | "blind" {
  if (due && seen) return "blind";
  return "decide";
}

export function initLadder(o: { mode?: LadderMode; seconds?: number; seed?: number; optionIds?: readonly string[] } = {}): LadderState {
  const mode = o.mode ?? "decide";
  return {
    mode,
    phase: "choosing",
    seconds: o.seconds ?? ladderSeconds(mode),
    seed: o.seed ?? 1,
    order: o.optionIds && mode !== "blind" ? shuffledIds(o.optionIds, o.seed ?? 1) : [],
  };
}

export function ladderEvent(st: LadderState, ev: LadderEvent): LadderState {
  switch (ev.type) {
    case "commit":
    case "reveal":
      return st.phase === "choosing" ? { ...st, phase: "committed" } : st;
    case "expire":
      return st.phase === "choosing" && st.seconds > 0 ? { ...st, phase: "expired" } : st;
    case "reset":
      return {
        ...st,
        phase: "choosing",
        seed: ev.seed ?? st.seed,
        order: ev.optionIds && st.mode !== "blind" ? shuffledIds(ev.optionIds, ev.seed ?? st.seed) : ev.optionIds ? [] : st.order,
      };
    case "mode":
      return {
        mode: ev.mode,
        phase: "choosing",
        seconds: ladderSeconds(ev.mode),
        seed: st.seed,
        order: ev.mode === "blind" ? [] : st.order,
      };
    case "seed":
      return { ...st, seed: ev.seed ?? st.seed, order: ev.optionIds.length && st.mode !== "blind" ? shuffledIds(ev.optionIds, ev.seed ?? st.seed) : st.order };
  }
}

/** True while the answer must stay hidden. */
export function ladderHides(st: LadderState): boolean {
  return st.phase === "choosing" && st.mode !== "read";
}
/** True when the learner may still commit an option. */
export function ladderOpen(st: LadderState): boolean {
  return st.phase === "choosing" && st.mode !== "blind";
}
/** The mode that decides whether options are shown: timed uses the Decide screen. */
export function ladderShowsOptions(mode: LadderMode): boolean {
  return mode !== "blind";
}

/** Deterministic Fisher–Yates. The same seed and ids give the same order, so a re-render does not reshuffle. */
export function shuffledIds(ids: readonly string[], seed: number): string[] {
  const out = [...ids];
  let a = seed | 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A stable small seed from a string, so a situation always starts with the same display order. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---- decision rubric -----------------------------------------------------------------------------------------------

export interface DecisionContext {
  /** The legal options on offer here, in authored order. */
  options: readonly Option[];
  /** Every authored option for the situation, including illegal ones; free text can name them. */
  allOptions?: readonly Option[];
  threats?: readonly Threat[];
  blocked?: readonly Blocked[];
  /** Target situations, used to judge whether a success advances. */
  situations?: (id: string) => Situation | undefined;
  /** Hard requirements the learner is missing (graph prerequisites, sim needs). */
  missing?: (option: Option) => readonly string[];
  illegal?: (option: Option) => boolean;
  /** Explicit expert ordering when the content authors one; otherwise the rubric derives it. */
  expert?: readonly string[];
  /** Human-readable names for principle ids. */
  principleName?: (id: string) => string;
  /** The learner's optional one-line read ("why"). */
  why?: string;
  seed?: number;
}

export interface DecisionScore {
  /** 1 = poor, 2 = weak, 3 = acceptable, 4 = expert pick. */
  rating: 1 | 2 | 3 | 4;
  /** Rating 3 or better: among the expert-acceptable choices and not blocked by a missing need. */
  acceptable: boolean;
  reasons: string[];
  matchedOptionId: string | null;
  matchedOptionName: string | null;
  /** Threat ids answered by the chosen option. */
  threatAnswers: string[];
  /** The chosen option's success returns to the same situation ("buys time"). */
  holds: boolean;
  /** What the expert saw that the learner did not, in one line. */
  cueMissed: string | null;
  /** Best-first expert ranking, at most three. */
  expert: { optionId: string; name: string; why: string }[];
  /** The rubric the answer was graded against. */
  rubric: { requires: string[]; threats: string[]; principles: string[] };
  /** Free text that named a principle without naming a legal move. */
  matchedPrinciple: string | null;
}

interface Ranked {
  option: Option;
  answers: Threat[];
  progress: number;
  successShare: number;
  holds: boolean;
  missing: string[];
  illegal: boolean;
  why: string;
  value: number;
  index: number;
}

function successShare(o: Option): number {
  const total = o.outcomes.reduce((s, x) => s + Math.max(0, x.weight), 0);
  if (!total) return 0;
  return o.outcomes.filter(x => x.label === "success").reduce((s, x) => s + Math.max(0, x.weight), 0) / total;
}

function targetValue(to: string, from: Situation, lookup: DecisionContext["situations"]): number {
  if (to === from.id) return 0;
  const t = lookup?.(to);
  if (!t) return 1;
  if (t.terminal?.kind === "you-win") return 9;
  if (t.terminal?.kind === "you-lose") return -9;
  if (t.terminal?.kind === "reset") return 0.5;
  let value = 2;
  value += Math.max(0, from.danger - t.danger) * 1.6;
  if (from.initiative !== "you" && t.initiative === "you") value += 1.2;
  if (from.initiative === "you" && t.initiative === "them") value -= 0.6;
  return value;
}

function progressOf(o: Option, from: Situation, lookup: DecisionContext["situations"]): number {
  const total = o.outcomes.reduce((s, x) => s + Math.max(0, x.weight), 0) || 1;
  let sum = 0;
  for (const x of o.outcomes) if (x.label === "success" || x.label === "partial") sum += (Math.max(0, x.weight) / total) * targetValue(x.to, from, lookup);
  return sum;
}

function holdsPosition(o: Option, situation: Situation): boolean {
  const successes = o.outcomes.filter(x => x.label === "success" && x.weight > 0);
  return successes.length > 0 && successes.every(x => x.to === situation.id);
}

function isDefensive(kind: Option["kind"]): boolean {
  return kind === "frame" || kind === "escape" || kind === "retention" || kind === "posture" || kind === "wait";
}

function rankOptions(situation: Situation, ctx: DecisionContext): Ranked[] {
  const threats = ctx.threats ?? [];
  const active = situation.initiative === "them" ? threats : [];
  return ctx.options.map((option, index): Ranked => {
    const answers = threats.filter(t => t.answers.includes(option.id));
    const missing = [...(ctx.missing?.(option) ?? [])];
    const illegal = !!ctx.illegal?.(option);
    const holds = holdsPosition(option, situation);
    const progress = progressOf(option, situation, ctx.situations);
    const success = successShare(option);
    const activeAnswers = answers.filter(t => active.includes(t));
    let value = progress * 5 + success * 2;
    value += activeAnswers.length ? 14 : answers.length ? 4 : 0;
    if (active.length && isDefensive(option.kind)) value += 4;
    if (option.kind === "wait") value -= active.length ? 10 : 5;
    if (option.kind === "submission") value += 2;
    if (holds) value -= 9;
    value -= missing.length * 9;
    if (illegal) value -= 1000;
    const bits: string[] = [];
    if (activeAnswers.length) bits.push(`answers ${activeAnswers.map(t => t.name).join(" and ")}`);
    else if (answers.length) bits.push(`answers ${answers.map(t => t.name).join(" and ")} if they start it`);
    if (progress > 0.4) {
      const best = option.outcomes.filter(x => x.label === "success").sort((a, b) => b.weight - a.weight)[0];
      const name = best ? ctx.situations?.(best.to)?.name : undefined;
      if (name) bits.push(`reaches ${name}`);
    }
    if (holds) bits.push("stays put: buys time, it does not advance");
    if (missing.length) bits.push(`missing ${missing.join("; ")}`);
    if (illegal) bits.push("not legal here");
    if (option.requires.length) bits.push(`needs ${option.requires[0]}`);
    if (!bits.length) bits.push(option.rationale);
    return { option, answers, progress, successShare: success, holds, missing, illegal, why: bits.join("; "), value, index };
  });
}

function expertIds(situation: Situation, ranked: Ranked[], ctx: DecisionContext): Ranked[] {
  const legal = ranked.filter(r => !r.illegal);
  if (ctx.expert?.length) {
    const order = new Map(ctx.expert.map((id, i) => [id, i]));
    return legal.filter(r => order.has(r.option.id)).sort((a, b) => order.get(a.option.id)! - order.get(b.option.id)!).slice(0, 3);
  }
  const threatAnswers = new Set((situation.initiative === "them" ? (ctx.threats ?? []) : []).flatMap(t => t.answers));
  const sorted = [...legal].sort((a, b) => b.value - a.value || a.index - b.index);
  // A weak option is not "acceptable" just because the situation only authored two good ones. Holds and passive
  // moves score at or below zero; they enter the set only when they actually answer an active threat.
  const good = sorted.filter(r => r.value > 0 || threatAnswers.has(r.option.id));
  const pool = good.length ? good : sorted.slice(0, 1);
  const top = pool.slice(0, 3);
  for (const r of sorted) if (threatAnswers.has(r.option.id) && !top.includes(r)) top.push(r);
  return top.slice(0, 3);
}

function matchFreeText(text: string, options: readonly Option[]): { option: Option; score: number } | null {
  const t = new Set(tokens(text));
  let best: { option: Option; score: number } | null = null;
  for (const option of options) {
    const fuzzy = fuzzyScore(text, option.name);
    const n = tokens(option.name);
    const overlap = n.length ? n.filter(w => t.has(w)).length / n.length : 0;
    const score = Math.max(fuzzy, overlap >= 0.5 ? overlap * 0.85 : 0);
    if (score > (best?.score ?? 0)) best = { option, score };
  }
  return best && best.score >= 0.5 ? best : null;
}

function matchBlocked(text: string, blocked: readonly Blocked[]): Blocked | null {
  let best: { item: Blocked; score: number } | null = null;
  for (const item of blocked) {
    const score = fuzzyScore(text, item.name);
    if (score > (best?.score ?? 0)) best = { item, score };
  }
  return best && best.score >= 0.5 ? best.item : null;
}

function namedPrinciples(text: string, situation: Situation, ctx: DecisionContext): { id: string; name: string }[] {
  if (!text.trim()) return [];
  const nameOf = ctx.principleName ?? ((id: string) => id.replace(/^p\./, "").replace(/-/g, " "));
  const ids = [...new Set([...situation.principles, ...(ctx.options.flatMap(o => o.principles))])];
  return ids.filter(id => fuzzyScore(text, nameOf(id)) >= 0.6).map(id => ({ id, name: nameOf(id) }));
}

function shortRationale(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  return first.length > 160 ? `${first.slice(0, 157)}…` : first;
}

/**
 * Grade one decision. `choice` is an option id (Read/Decide/Timed) or free text (Blind).
 * The outcome of the dice is deliberately not an input: this is a decision, not a result.
 */
export function scoreDecision(situation: Situation, choice: string, ctx: DecisionContext): DecisionScore {
  const ranked = rankOptions(situation, ctx);
  const expert = expertIds(situation, ranked, ctx);
  const byId = new Map([...(ctx.allOptions ?? []), ...ctx.options].map(o => [o.id, o]));
  const nameOf = ctx.principleName ?? ((id: string) => id.replace(/^p\./, "").replace(/-/g, " "));
  const rubric = {
    requires: [] as string[],
    threats: (situation.initiative === "them" ? (ctx.threats ?? []) : []).map(t => `${t.name}: ${t.tell}`),
    principles: situation.principles.map(nameOf),
  };
  const named = namedPrinciples(`${choice} ${ctx.why ?? ""}`, situation, ctx);
  const asked = choice.trim();
  const reasons: string[] = [];
  let matched: Option | undefined;
  let matchScore = 0;
  let matchedPrinciple: string | null = null;

  if (asked) {
    const direct = byId.get(asked);
    if (direct) matched = direct;
    else {
      const fuzzy = matchFreeText(asked, [...(ctx.allOptions ?? []), ...ctx.options]);
      if (fuzzy) { matched = fuzzy.option; matchScore = fuzzy.score; }
    }
  }

  const illegal = matched ? !!ctx.illegal?.(matched) || ranked.find(r => r.option.id === matched!.id)?.illegal === true : false;
  const missing = matched && !illegal ? [...(ctx.missing?.(matched) ?? [])] : [];
  const answers = matched ? (ctx.threats ?? []).filter(t => t.answers.includes(matched!.id)) : [];
  const active = situation.initiative === "them" ? (ctx.threats ?? []) : [];
  const activeAnswered = answers.filter(t => active.includes(t));
  const answersAvailable = active.some(t => ctx.options.some(o => t.answers.includes(o.id)));
  const isExpert = matched ? expert.findIndex(e => e.option.id === matched!.id) : -1;
  const best = expert[0];
  const holds = matched ? holdsPosition(matched, situation) : false;

  if (!asked) {
    reasons.push("Name the move you would take: the read is the rep.");
  } else if (!matched) {
    const bad = ctx.blocked ? matchBlocked(asked, ctx.blocked) : null;
    if (bad) reasons.push(`${bad.name} is in Don't: ${bad.reason}`);
    if (named.length) {
      matchedPrinciple = named[0]!.id;
      reasons.push(`You named ${named.map(p => p.name).join(" and ")}. That is the right principle, but name the move too.`);
    } else reasons.push("No authored move matched that. Say the technique or position by name.");
  } else {
    reasons.push(`${matched.name}${matchScore ? ` (matched your words, ${Math.round(matchScore * 100)}%)` : ""}.`);
    if (illegal) reasons.push(`Not allowed under this ruleset.`);
  }

  let rating: 1 | 2 | 3 | 4;
  if (!matched) {
    rating = matchedPrinciple ? 2 : 1;
  } else if (illegal) {
    rating = 1;
  } else if (missing.length) {
    rating = 1;
    reasons.push(`Missing a requirement: ${missing.join("; ")}.`);
  } else if (matched.kind === "wait") {
    rating = active.length ? 1 : 2;
    reasons.push(active.length
      ? `They have the initiative: waiting hands them ${active[0]!.name.toLowerCase()}.`
      : "You had the initiative; waiting gives it away.");
  } else if (active.length) {
    if (activeAnswered.length) {
      rating = isExpert === 0 ? 4 : isExpert > 0 ? 3 : 3;
      reasons.push(`Answers ${activeAnswered.map(t => `${t.name} (${t.tell})`).join(" and ")}.`);
      if (isExpert > 0 && best) reasons.push(`Acceptable, but ${best.option.name} is the sharper read here.`);
    } else if (answersAvailable) {
      rating = 2;
      reasons.push(`Does not answer ${active.map(t => t.name.toLowerCase()).join(" or ")}.`);
      if (holds) reasons.push("It stays in place: buys time, but the threat is still live.");
      else if (isDefensive(matched.kind)) reasons.push("Defensive, but it does not address the active threat.");
    } else {
      rating = holds || isDefensive(matched.kind) ? 3 : 2;
      reasons.push("No authored option answers this threat directly: defend or improve the position.");
      if (holds) reasons.push("It stays in place: buys time until a better answer appears.");
    }
  } else if (matched.kind === "reset") {
    rating = 2;
    if (holds) reasons.push("It stays in place: buys time, it does not advance.");
  } else if (isExpert === 0) {
    rating = 4;
    reasons.push("The expert pick here.");
  } else if (isExpert > 0) {
    rating = 3;
    reasons.push(`Acceptable; ${best?.option.name ?? "the expert pick"} is sharper.`);
  } else if (holds) {
    rating = 2;
    reasons.push("It stays in place: buys time, it does not advance.");
  } else {
    rating = 2;
    reasons.push(best ? `The expert would choose ${best.option.name}.` : "Not the sharpest option here.");
  }

  // A named principle is a good read even when the move was not first choice. It cannot rescue an illegal or
  // missing-requirement answer, but it can lift a sound-but-second-choice answer.
  if (matched && rating >= 2 && rating < 4 && named.length) {
    const topPrinciples = new Set(best ? best.option.principles : []);
    const rightIdea = named.some(p => situation.principles.includes(p.id) || topPrinciples.has(p.id));
    if (rightIdea) {
      reasons.push(`Your why named ${named.find(p => situation.principles.includes(p.id) || topPrinciples.has(p.id))!.name}.`);
      if (rating < 3) rating = 3;
    }
  }

  if (matched) rubric.requires = [...matched.requires];
  const cue = !matched
    ? best?.why ?? null
    : best && best.option.id !== matched.id
      ? `The cue: ${active[0]?.tell ?? best.option.requires[0] ?? shortRationale(best.option.rationale)}`
      : null;

  return {
    rating,
    acceptable: rating >= 3,
    reasons: [...new Set(reasons)].slice(0, 5),
    matchedOptionId: matched?.id ?? null,
    matchedOptionName: matched?.name ?? null,
    threatAnswers: answers.map(t => t.id),
    holds,
    cueMissed: cue,
    expert: expert.map(r => ({ optionId: r.option.id, name: r.option.name, why: r.why })),
    rubric,
    matchedPrinciple,
  };
}

// ---- Roll beat grading (F11) ---------------------------------------------------------------------------------------

export interface BeatGrade {
  beat: number;
  rating: 1 | 2 | 3 | 4;
  kind: "best" | "acceptable" | "poor" | "lucky" | "unlucky";
  /** Decision-quality headline, independent of the result. */
  headline: string;
  /** One mechanic to remember, or null when the decision was sound. */
  lesson: string | null;
  /** Graph items a review should turn into Due items. */
  due: string[];
  better?: { name: string; why: string };
}

export interface BeatGradeContext {
  option?: (id: string) => Option | undefined;
  situation?: (id: string) => Situation | undefined;
  principleName?: (id: string) => string;
  maxLessons?: number;
}

export interface BeatGrades {
  grades: BeatGrade[];
  /** The worst decisions, at most `maxLessons`, best lesson first. */
  lessons: BeatGrade[];
  summary: string;
}

function choiceId(choice: Choice): string | null {
  return choice.kind === "wait" ? null : choice.id;
}

/**
 * Grade every beat by the decision, not the dice.
 *
 * 4 = the best line available (or within a small margin), 3 = clear second tier / sound but not best,
 * 2 = weak (a soft requirement missing, a true no-op, or a non-answer under a live submission),
 * 1 = illegal, a hard miss, waiting, or repeating a non-answer while he still has the submission.
 *
 * A live staged submission dominates everything else: the chosen tag must be one of its real defences (or the
 * beat must show that he was countered), otherwise the grade is capped at 2 and repeats escalate to 1.
 */
export function gradeBeats(beats: readonly BeatResult[], ctx: BeatGradeContext = {}): BeatGrades {
  const plans = beats.map(beat => {
    const threat = activeThreatForBeat(beat);
    const addressed = threat ? answersThreat(beat, threat) : false;
    const passive = !!threat && (beat.you.choice.kind === "wait" || beat.you.result === "none"
      || /\b(?:wait|breathe|rest)\b/i.test(beat.you.name));
    return { threat, addressed, passive };
  });
  let streak = 0;
  const streaks = plans.map(plan => {
    if (!plan.threat || plan.addressed) {
      streak = 0;
      return 0;
    }
    // Consecutive non-answers are bad even if he switches which lock he is finishing.
    streak++;
    return streak;
  });

  const grades: BeatGrade[] = beats.map((beat, i): BeatGrade => {
    const plan = plans[i]!;
    const good = beat.you.result === "success" || beat.you.result === "partial";
    const better = beat.better;
    const id = choiceId(beat.you.choice);
    const option = id ? ctx.option?.(id) : undefined;
    const requires = option?.requires ?? [];
    const principleIds = option?.principles ?? [];
    const tell = beat.them.intent?.trim().replace(/[.!?]+$/, "");
    const due = [...(option?.graphId ? [option.graphId] : []), ...principleIds];
    const fromSituation = ctx.situation?.(beat.fromSituation);
    const holds = option && fromSituation ? holdsPosition(option, fromSituation) : beat.toSituation === beat.fromSituation;
    const needReason = beat.reasons.find(r => r.kind === "need");
    const counterReason = beat.reasons.find(r => r.kind === "counter");
    const failReason = needReason?.text ?? counterReason?.text ?? beat.reasons.find(r => r.kind === "setup")?.text ?? beat.reasons[0]?.text ?? "";
    const themActed = beat.them.result === "success" || beat.them.result === "partial";
    const noEffect = beat.reasons.some(r => /^no effect\b/i.test(r.text));
    const hardNeed = !!needReason && /hard requirement|illegal|not legal|not allowed|belongs to the other role|does not apply/i.test(needReason.text);
    const check = requires.length ? `Check: ${requires[0]}.` : "";

    // A live submission is the highest-priority threat. A shrimp, a frame or a hold does not answer an RNC.
    if (plan.threat && !plan.addressed) {
      const repeated = streaks[i]! >= 2;
      return {
        beat: beat.index,
        rating: repeated || plan.passive ? 1 : 2,
        kind: "poor",
        headline: repeated
          ? "He still has the submission; repeating that does not answer it."
          : plan.passive
            ? "Wrong: waiting does not answer the submission."
            : "Wrong: that does not answer the submission.",
        lesson: threatCoach(plan.threat.control, beat.you.name),
        due,
      };
    }
    if (plan.threat && plan.passive) {
      return {
        beat: beat.index,
        rating: 2,
        kind: "poor",
        headline: "Defending the grip is not the same as waiting on it.",
        lesson: threatCoach(plan.threat.control, beat.you.name),
        due,
      };
    }
    if (beat.you.choice.kind === "wait") {
      return {
        beat: beat.index,
        rating: themActed ? 1 : 2,
        kind: "poor",
        headline: themActed ? "You waited and he took the beat." : "You waited with nothing coming.",
        lesson: tell ? `He told you: ${tell}.` : "When you have the initiative, waiting gives it away.",
        due,
      };
    }
    if (hardNeed) {
      return {
        beat: beat.index,
        rating: 1,
        kind: "poor",
        headline: "Wrong: the move did not meet the position.",
        lesson: [failReason, check].filter(Boolean).join(" "),
        due,
      };
    }
    if (noEffect) {
      return {
        beat: beat.index,
        rating: themActed ? 1 : 2,
        kind: "poor",
        headline: themActed
          ? "No effect: nothing changed, and he took the beat."
          : "No effect: the action changed nothing.",
        lesson: "If the grip or position is already won, spend the beat on the next step instead.",
        due,
      };
    }
    if (beat.you.result === "preempted") {
      return {
        beat: beat.index,
        rating: better ? 3 : 4,
        kind: better ? "acceptable" : "best",
        headline: better
          ? "Clear second choice; he beat you to the position."
          : "Best decision; he beat you to the position.",
        lesson: better ? `Better: ${better.name}. ${better.why}` : tell ? `His tell: ${tell}.` : "The read was sound; his action resolved first.",
        due,
        ...(better ? { better: { name: better.name, why: better.why } } : {}),
      };
    }

    // A live submission answer that is a soft requirement miss is still weak, even if a better line exists.
    if (!good && needReason) {
      return {
        beat: beat.index,
        rating: 2,
        kind: "poor",
        headline: "The move failed a requirement, not the dice.",
        lesson: [failReason, check].filter(Boolean).join(" "),
        due,
      };
    }
    if (better) {
      // A landed authored hold that does not change the situation is still the weak option even if it "worked".
      if (beat.you.choice.kind === "option" && holds) {
        return {
          beat: beat.index,
          rating: 2,
          kind: good ? "lucky" : "poor",
          headline: good
            ? "The result went your way, but it left the position where it was."
            : "That was the weak line, and this time it cost you.",
          lesson: `Better: ${better.name}. ${better.why}`,
          due,
          better: { name: better.name, why: better.why },
        };
      }
      return {
        beat: beat.index,
        rating: 3,
        kind: "acceptable",
        headline: good
          ? "Clear second choice: it works, but there was a sharper line."
          : "A sound decision; there was a sharper line.",
        lesson: `Better: ${better.name}. ${better.why}`,
        due,
        better: { name: better.name, why: better.why },
      };
    }
    // No better line was available: the decision itself is the best one, independent of whether the dice
    // cooperated. A hard miss, soft requirement, no-op and threat non-answer have already returned above.
    return {
      beat: beat.index,
      rating: 4,
      kind: "best",
      headline: beat.terminal?.kind === "you-win"
        ? "You finished the decision and the roll."
        : good
          ? "Best decision: the line the position asks for."
          : counterReason
            ? "Best decision; he had the answer ready."
            : "Best decision; the attempt did not land.",
      lesson: null,
      due,
    };
  }).map(g => g.lesson ? { ...g, lesson: capSentences(g.lesson, 2) } : g);

  const lessons = [...grades]
    .filter(g => g.lesson)
    .sort((a, b) => a.rating - b.rating || a.beat - b.beat)
    .slice(0, ctx.maxLessons ?? 3);
  const acceptable = grades.filter(g => g.rating >= 3).length;
  const poor = grades.filter(g => g.rating <= 2).length;
  const lucky = grades.filter(g => g.kind === "lucky").length;
  return {
    grades,
    lessons,
    summary: grades.length
      ? `${acceptable} of ${grades.length} decisions were acceptable; ${poor} ${poor === 1 ? "was" : "were"} weak${lucky ? `, and ${lucky} good result${lucky === 1 ? "" : "s"} hid a weaker decision` : ""}.`
      : "No beats to grade.",
  };
}

/** Did the chosen action actually answer the lock? Tags plus the engine's own "answers his" reason. */
function answersThreat(beat: BeatResult, threat: ActiveThreat): boolean {
  if (isThreatDefence(beat.you.tag, threat.control)) return true;
  if (beat.them.result === "countered") return true;
  return beat.reasons.some(reason => reason.side === "you"
    && /answers his|counter to his|strips the .* entry|breaks the .*|beats this|prizes the .* open/i.test(reason.text));
}

/** Keep a lesson to at most two spoken sentences; a review line is a cue, not a paragraph. */
function capSentences(text: string, count: number): string {
  const parts = text.trim().split(/(?<=[.!?])\s+/);
  return parts.slice(0, count).join(" ");
}
