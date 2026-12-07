/**
 * Pure state and display logic for the Roll tab: choice grouping, odds wording, plan queue edits,
 * setup normalization, timers and phase selection. DOM-free so it can be unit tested.
 */
import type { App } from "../app.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { RollReview } from "../../sim/api.ts";
import type { BeatResult, Choice, ChoiceView, Control, Force, RollScore, RollView, PlanStep } from "../../sim/types.ts";
import type { RollMode, RollPrefs } from "../../types.ts";
import type { Pose } from "../../rpg/types.ts";
import type { RollListEntry, RollSetupForm, RollStartRequest, RollViewResponse } from "./wire.ts";

export const PLAN_LIMIT = 4;

export const CHOICE_GROUPS = ["setup", "advance", "attack", "defend", "escape"] as const;
export type ChoiceGroup = (typeof CHOICE_GROUPS)[number];
export const GROUP_LABEL: Record<ChoiceGroup, string> = {
  setup: "Setup", advance: "Advance", attack: "Attack", defend: "Defend", escape: "Escape",
};
export const STYLE_LABEL = {
  "pressure-passer": "Pressure passer", "guard-player": "Guard player", wrestler: "Wrestler", "leg-locker": "Leg locker", balanced: "Balanced",
} as const;
export const LEVEL_LABEL = { beginner: "Beginner", equal: "Equal", advanced: "Advanced" } as const;
export const MODE_LABEL: Record<RollMode, string> = { live: "Live roll", practice: "Practice" };

export const RESULT_WORD = {
  success: "landed", partial: "partly landed", failed: "failed", countered: "countered", preempted: "beaten to it", none: "no effect",
} as const;
export const MOMENT_LABEL = { mistake: "Mistake", good: "Good", "turning-point": "Turning point" } as const;

/** Tags the planner offers as "only if he does…" conditions, beyond what the engine predicts now. */
export const COMMON_CONDS = [
  "shrimp", "bridge", "frame-neck", "frame-hip", "pummel-underhook", "crossface", "posture-up", "break-posture",
  "hand-fight", "strip-grip", "sprawl", "level-change", "snap-down", "whizzer", "knee-shield", "reguard",
  "turn-in", "turn-away", "base-out", "stack", "pass-knee-slice", "pass-leg-drag", "pass-torreando",
  "pass-over-under", "pass-bodylock", "sweep-hip-bump", "sweep-scissor", "sweep-butterfly", "back-take",
  "hide-arm", "hide-heel", "defend-neck", "tuck-chin", "two-on-one-choking-hand", "posture-in-guard",
  "stand-up", "sit-out", "granby", "pressure", "switch-base", "angle-off", "isolate-arm", "finish",
] as const;

export interface ChoiceSection {
  group: ChoiceGroup;
  label: string;
  items: { choice: ChoiceView; key: number | null }[];
}

/** How many choices the rail shows before the rest go behind More. Nine keeps every visible row on a number key. */
export const CHOICE_PREVIEW = 9;

/**
 * Rank choices by what the spot is worth doing now, not by authored order. Odds dominate; attacks get a small
 * nudge (a finish is the point of the roll), setup odds are discounted slightly, and a hard missing need is a
 * strong negative so a locked submission does not crowd out the grip that unlocks it.
 */
export function choiceUsefulness(choice: ChoiceView): number {
  const hard = choice.missing.some(m => m.hard);
  const soft = choice.missing.filter(m => !m.hard).length;
  const groupBonus = choice.group === "attack" ? 0.1
    : choice.group === "advance" ? 0.07
    : choice.group === "escape" ? 0.05
    : choice.group === "defend" ? 0.04
    : choice.group === "setup" ? 0
    : -0.04;
  return Math.max(0, Math.min(1, choice.odds)) + groupBonus - (hard ? 0.35 : 0) - soft * 0.04;
}

/**
 * The top `limit` choices in engine order, plus how many go behind More. The sim already ranks by expected
 * position value (advancement, escapes and finishing setups beat high-odds no-ops), so the rail must not re-rank
 * by odds or by group: doing that would hide the engine's #1 choice below a grid of 55% grip fights.
 */
export function choicePreview(choices: ChoiceView[], limit = CHOICE_PREVIEW): { shown: ChoiceView[]; hidden: number } {
  const shown = choices.slice(0, Math.max(0, limit));
  return { shown, hidden: Math.max(0, choices.length - shown.length) };
}

const PRONOUN_VERBS: Record<string, string> = {
  are: "is", aren: "isn't", "aren't": "isn't", were: "was", have: "has", has: "has", do: "does", does: "does",
  "don't": "doesn't", "doesn't": "doesn't", "won't": "won't", "can't": "can't", can: "can", will: "will",
  is: "is", was: "was", goes: "goes", would: "would", could: "could", should: "should",
  may: "may", might: "might", must: "must", need: "needs", want: "wants", try: "tries",
};
/** Third person singular for a plain verb; enough for the authored "They <verb>" tells. */
function thirdPerson(verb: string): string {
  const irregular = PRONOUN_VERBS[verb];
  if (irregular) return irregular;
  if (/(?:s|sh|ch|x|z)$/.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
}

/**
 * Authored opponent text is sometimes written about a plural "they" and sometimes as a coaching cue. The Roll
 * screen is his readout, so speak about him in the third person singular. "They drop their head" becomes
 * "He drops his head"; "They are heavy" becomes "He is heavy"; instruction text is handled by `opponentIntentText`.
 */
export function opponentVoice(text: string): string {
  if (!text) return text;
  return text
    .replace(/\bThey're\b/g, "He's")
    .replace(/\bthey're\b/g, "he's")
    .replace(/\b(They|they)\s+([a-z]+(?:'[a-z]+)?)/g, (_all, pronoun: string, verb: string) => `${pronoun === "They" ? "He" : "he"} ${thirdPerson(verb)}`)
    .replace(/\bThey\b/g, "He")
    .replace(/\bthey\b/g, "he")
    .replace(/\bTheir\b/g, "His")
    .replace(/\btheir\b/g, "his")
    .replace(/\bThem\b/g, "Him")
    .replace(/\bthem\b/g, "him")
    .replace(/\bthemselves\b/g, "himself");
}

/** Only the forces he is applying. The "He's doing" panel must never show a YOU force row. */
export function hisForces(forces: Force[]): Force[] {
  return forces.filter(force => force.by === "them");
}

/** The top `limit` likely actions, sorted by probability, with his action names in his voice. */
export function likelyPreview(likely: RollView["opponentIntent"]["likely"], limit = 4): { tag: string; name: string; p: number }[] {
  return [...likely]
    .filter(entry => entry.p > 0)
    .map(entry => ({ ...entry, name: opponentVoice(entry.name) }))
    .sort((a, b) => b.p - a.p)
    .slice(0, Math.max(0, limit));
}

/**
 * The readout sentence. Engine text that already speaks about him is kept; a second-person coaching cue or a bare
 * action name is replaced with a sentence built from his likely actions and forces.
 */
export function opponentIntentText(view: RollView): string {
  const raw = opponentVoice(view.opponentIntent.text?.trim() ?? "");
  // The readout is his, not a cue for the learner: drop any sentence that answers back to "you".
  const his = raw.split(/(?<=[.!?])\s+/).filter(sentence => !/^(answer with|your\b|you\b)/i.test(sentence.trim())).join(" ").trim();
  if (/\b(he|his|him)\b/i.test(his)) return his;
  const likely = likelyPreview(view.opponentIntent.likely, 2);
  if (!likely.length) return "He is waiting for you to move first.";
  const names = likely.map(entry => entry.name.charAt(0).toLowerCase() + entry.name.slice(1));
  const forces = hisForces(view.opponentIntent.forces).map(force => force.label).filter(Boolean).slice(0, 2);
  return `He's working to ${names.join(" and ")}${forces.length ? ` — ${forces.join("; ")}` : ""}.`;
}

/** Choices in the spec's order (Setup, Advance, Attack, Defend, Escape), numbered 1–9 across the full list. */
/**
 * Group the engine-ranked list without changing its preference order: sections appear in the order their best
 * choice appears, and items inside a section keep the engine order. Keys 1–9 follow that same visual order.
 */
export function groupChoices(choices: ChoiceView[]): ChoiceSection[] {
  const sectionOrder = new Map<ChoiceGroup, number>();
  for (let i = 0; i < choices.length; i++) {
    const raw = choices[i]!.group;
    const group: ChoiceGroup = raw === "reset" ? "escape" : raw;
    if (!sectionOrder.has(group)) sectionOrder.set(group, i);
  }
  const flat = choices.map((choice, index) => ({ choice, index }));
  flat.sort((a, b) => {
    const ga: ChoiceGroup = a.choice.group === "reset" ? "escape" : a.choice.group;
    const gb: ChoiceGroup = b.choice.group === "reset" ? "escape" : b.choice.group;
    return (sectionOrder.get(ga) ?? 0) - (sectionOrder.get(gb) ?? 0) || a.index - b.index;
  });
  const keyed = flat.map((entry, position) => ({ ...entry, key: position < 9 ? position + 1 : null }));
  return [...sectionOrder.keys()].map(group => {
    const items = keyed
      .filter(entry => (entry.choice.group === "reset" ? "escape" : entry.choice.group) === group)
      .map(({ choice, key }) => ({ choice, key }));
    return { group, label: GROUP_LABEL[group], items };
  });
}

/** The flattened order the keyboard numbers. */
export function flatChoices(choices: ChoiceView[]): ChoiceView[] {
  return groupChoices(choices).flatMap(section => section.items.map(item => item.choice));
}

export function oddsBand(p: number): "strong" | "even" | "long" | "slim" {
  return p >= 0.65 ? "strong" : p >= 0.4 ? "even" : p >= 0.2 ? "long" : "slim";
}
export function oddsText(p: number): string { return `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`; }

/** Missing needs, hard ones first, as short warnings. */
export function missingWarnings(choice: ChoiceView, limit = 2): { why: string; hard: boolean }[] {
  return [...choice.missing]
    .sort((a, b) => Number(b.hard) - Number(a.hard))
    .slice(0, limit)
    .map(({ why, hard }) => ({ why, hard }));
}

export function choiceKey(choice: Choice): string {
  return choice.kind === "wait" ? "wait" : `${choice.kind}:${choice.id}`;
}
export function choiceName(choice: Choice, choices: ChoiceView[]): string {
  if (choice.kind === "wait") return "Wait";
  return choices.find(c => choiceKey(c.choice) === choiceKey(choice))?.name ?? choice.id;
}

export function planAdd(plan: PlanStep[], choice: Choice): PlanStep[] {
  return plan.length >= PLAN_LIMIT ? plan : [...plan, { choice }];
}
export function planRemove(plan: PlanStep[], index: number): PlanStep[] {
  return plan.filter((_, i) => i !== index);
}
export function planMove(plan: PlanStep[], from: number, to: number): PlanStep[] {
  if (from < 0 || from >= plan.length || to < 0 || to >= plan.length || from === to) return plan;
  const next = [...plan];
  const [step] = next.splice(from, 1);
  next.splice(to, 0, step!);
  return next;
}
export function planWithCondition(plan: PlanStep[], index: number, tags: string[]): PlanStep[] {
  return plan.map((step, i) => (i === index ? { choice: step.choice, ...(tags.length ? { ifTheyDo: tags } : {}) } : step));
}

/** Two-digit clock from seconds, never negative. */
export function clockText(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
export function percent(v: number): string { return `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; }

export interface BeatHeadline {
  you: string;
  them: string;
  reasons: { side: "you" | "them"; text: string; kind: string }[];
}
/** One compact line per side plus up to two reasons, for the between-beats readout. */
export function beatHeadline(beat: BeatResult): BeatHeadline {
  return {
    you: `${beat.you.name} → ${RESULT_WORD[beat.you.result]}`,
    them: `${opponentVoice(beat.them.name)} → ${RESULT_WORD[beat.them.result]}`,
    reasons: beat.reasons.slice(0, 2).map(r => ({
      side: r.side,
      text: r.side === "them" ? opponentVoice(r.text) : r.text,
      kind: r.kind,
    })),
  };
}

/** The stage marker the engine puts in a submission cue: Entry (1/3), Lock (2/3), Finish (3/3). */
export function stageLabel(choice: ChoiceView): string {
  const match = /\(([123])\/3\)/.exec(choice.cue);
  if (!match) return "";
  const stage = Number(match[1]);
  return stage === 1 ? "Entry 1/3" : stage === 2 ? "Lock 2/3" : "Finish 3/3";
}

/** The last beat that decided the roll: the terminal beat, or the last scored/successful beat on time. */
export function keyMoment(view: RollView): BeatResult | null {
  for (let i = view.beats.length - 1; i >= 0; i--) {
    const beat = view.beats[i]!;
    if (beat.terminal) return beat;
  }
  if (!view.over) return view.beats[view.beats.length - 1] ?? null;
  for (let i = view.beats.length - 1; i >= 0; i--) {
    const beat = view.beats[i]!;
    if (beat.you.result === "success" || beat.you.result === "partial") return beat;
  }
  return view.beats[view.beats.length - 1] ?? null;
}

export interface RollOutcome {
  kind: "you-win" | "you-lose" | "time" | "over";
  badge: string;
  title: string;
  method: string;
  detail: string;
  winner: "you" | "them" | null;
  score: RollScore;
  beat: BeatResult | null;
  finalPosition: string;
}

function scoreWinner(score: RollScore): "you" | "them" | null {
  if (score.you.points !== score.them.points) return score.you.points > score.them.points ? "you" : "them";
  if (score.you.advantages !== score.them.advantages) return score.you.advantages > score.them.advantages ? "you" : "them";
  if (score.you.penalties !== score.them.penalties) return score.you.penalties < score.them.penalties ? "you" : "them";
  return null;
}

/** Read the end of the roll from the beat record: submission by whom and how, or the time decision and score. */
export function rollOutcome(view: RollView, situations: Pick<SituationListItem, "id" | "name">[]): RollOutcome {
  const beat = keyMoment(view);
  const terminal = beat?.terminal;
  const finalPosition = situationLabel(situations, view.situationId);
  const fallbackTitle = finalPosition.replace(/\s*[:\u2014-]\s*(?:they|you|he)\s+taps?.*$/i, "").trim();
  const genericLabel = !fallbackTitle || /^(tap|tapped|submission|round over)$/i.test(fallbackTitle);
  if (terminal?.kind === "you-win") {
    const actionTitle = beat?.you.name && beat.you.name !== "Round over" && beat.you.name !== "Wait" ? beat.you.name : "";
    const title = genericLabel ? (actionTitle || fallbackTitle || "Submission") : fallbackTitle;
    return {
      kind: "you-win", badge: "You win", title, method: "Submission",
      detail: opponentVoice(terminal.note), winner: "you", score: view.score, beat, finalPosition,
    };
  }
  if (terminal?.kind === "you-lose") {
    const actionTitle = beat?.them.name && beat.them.name !== "Round over" ? opponentVoice(beat.them.name) : "";
    const title = genericLabel ? (actionTitle || fallbackTitle || "Submission") : fallbackTitle;
    return {
      kind: "you-lose", badge: "He wins", title, method: "Submission",
      detail: opponentVoice(terminal.note), winner: "them", score: view.score, beat, finalPosition,
    };
  }
  const timed = view.over && (terminal?.kind === "reset" && (/^time\b/i.test(terminal.note) || view.t >= view.config.roundSeconds) || !terminal);
  if (timed) {
    const winner = scoreWinner(view.score);
    return {
      kind: "time", badge: "Time", method: "Decision",
      title: winner === "you" ? "You win on points" : winner === "them" ? "He wins on points" : "Draw on points",
      detail: `The ${clockText(view.config.roundSeconds)} round ended on the score.`,
      winner, score: view.score, beat, finalPosition,
    };
  }
  return {
    kind: "over", badge: "Roll over", title: "Round over", method: terminal ? "Ended" : "",
    detail: terminal ? opponentVoice(terminal.note) : "The roll is over.", winner: scoreWinner(view.score),
    score: view.score, beat, finalPosition,
  };
}

export function controlLabel(kind: Control["kind"]): string {
  return kind.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
}
/** Controls for one side, strongest first, deduped by kind (best quality wins). */
export function controlChips(controls: Control[], side: "you" | "them"): { kind: Control["kind"]; label: string; quality: 1 | 2 | 3 }[] {
  const best = new Map<Control["kind"], 1 | 2 | 3>();
  for (const c of controls) if (c.by === side) best.set(c.kind, Math.max(best.get(c.kind) ?? 0, c.quality) as 1 | 2 | 3);
  return [...best.entries()]
    .map(([kind, quality]) => ({ kind, label: controlLabel(kind), quality }))
    .sort((a, b) => b.quality - a.quality || a.label.localeCompare(b.label));
}

export function scoreLine(score: RollScore, side: "you" | "them"): string {
  const s = score[side];
  return `${s.points} pts · ${s.advantages} adv · ${s.penalties} pen`;
}

/** IBJJF pending points: the position is held but the three-second count has not completed. */
export function pendingScoreText(score: RollScore): string {
  const pending = score.pending;
  return pending && pending.points > 0 ? `pending: ${pending.label} ${pending.points}` : "";
}

/** Setup form → backend request. Round minutes become seconds; numbers are clamped to what the backend accepts. */
export function setupToRequest(form: RollSetupForm): RollStartRequest {
  const clamp = (v: number, min: number, max: number, fallback: number) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback);
  const decision = form.decisionSeconds <= 0 ? 0 : clamp(form.decisionSeconds, 5, 10, 0);
  return {
    ...(form.start ? { start: form.start } : {}),
    style: form.style,
    level: form.level,
    opponentKg: clamp(form.opponentKg, 30, 200, 75),
    roundSeconds: clamp(form.roundMinutes * 60, 60, 1800, 300),
    decisionSeconds: decision,
    ruleset: form.ruleset,
    mode: form.mode,
  };
}

export function formFromPrefs(prefs: RollPrefs): RollSetupForm {
  return {
    start: prefs.start, style: prefs.style, level: prefs.level, opponentKg: prefs.opponentKg,
    roundMinutes: Math.round(prefs.roundSeconds / 60) || 5,
    decisionSeconds: prefs.decisionSeconds, ruleset: prefs.ruleset, mode: prefs.mode,
  };
}

export function resumePhase(session: RollViewResponse | null): "setup" | "roll" | "review" {
  if (!session?.view) return "setup";
  return session.status === "over" || session.view.over ? "review" : "roll";
}

export function timerExpired(deadline: number | null, now: number): boolean {
  return deadline !== null && now >= deadline;
}

export function momentForBeat(moments: RollReview["moments"], beat: BeatResult): RollReview["moments"][number] | undefined {
  return moments.find(m => m.beat === beat.index) ?? moments.find(m => m.beat === beat.index + 1);
}

export function situationLabel(situations: Pick<SituationListItem, "id" | "name">[], id: string): string {
  return situations.find(s => s.id === id)?.name ?? id.replace(/^sit\./, "").replace(/\./g, " · ");
}

/** Condition tags for the planner: what the engine thinks he may do next, then common tags. */
export function conditionTags(view: RollView): string[] {
  const likely = view.opponentIntent.likely.map(l => l.tag);
  return [...new Set([...likely, ...COMMON_CONDS])].slice(0, 60);
}

/** The state the Roll tab keeps across tab switches (window lifetime). UI only; the roll itself lives in the backend. */
export interface RollUIState {
  phase: "setup" | "roll" | "review";
  booted: boolean;
  ready: boolean;
  setup: RollSetupForm;
  situations: SituationListItem[];
  worldStart: string;
  poses: Record<string, Pose>;
  session: RollViewResponse | null;
  view: RollView | null;
  review: RollReview | null;
  reviewRecorded: number;
  history: RollListEntry[];
  lastBeat: BeatResult | null;
  hypothetical: BeatResult | null;
  error: string;
  busy: boolean;
  whatIf: boolean;
  whatIfTag: string;
  openCue: string;
  showForces: boolean;
}

const states = new WeakMap<App, RollUIState>();

export function rollState(app: App): RollUIState {
  let s = states.get(app);
  if (!s) {
    s = {
      phase: "setup", booted: false, ready: true,
      setup: { start: "", style: "balanced", level: "equal", opponentKg: 75, roundMinutes: 5, decisionSeconds: 0, ruleset: app.settings.ruleset, mode: "practice" },
      situations: [], worldStart: "", poses: {}, session: null, view: null, review: null, reviewRecorded: 0, history: [],
      lastBeat: null, hypothetical: null, error: "", busy: false, whatIf: false, whatIfTag: "", openCue: "", showForces: true,
    };
    states.set(app, s);
  }
  return s;
}
