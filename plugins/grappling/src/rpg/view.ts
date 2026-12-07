/** Wire format between the backend and the Play tab. Built from the engine, the world and the fog of war; pure. */
import type { OpponentLevel, PlayMode, PlayPrefs, Ruleset, RunStep, Store } from "../types.ts";
import { viewOf } from "../mastery.ts";
import { defaultLadder, type DecisionScore } from "./decide.ts";
import type { Available, ChoiceResult, Engine, OutcomeView } from "./engine.ts";
import { fogSummary, type FogSummary, type RecordedChoice } from "./journey.ts";
import type { Blocked, Option, OutcomeLabel, Pose, Situation, Threat } from "./types.ts";

export interface OutcomeWire extends Omit<OutcomeView, "authored"> {
  /** Name of the target, or null when it is still fog (never visited) in the learner's journey. */
  targetName: string | null;
  seen: boolean;
  authored: boolean;
  met: boolean;
  /** Display label; a success that stays in the same situation reads "hold" ("buys time"). */
  display: OutcomeLabel | "hold";
}
export interface OptionWire {
  option: Option;
  likelihood: number;
  partial: number;
  /** Every success returns to this same situation: show it as "buys time", not as a success chance. */
  holds: boolean;
  uncertain: boolean;
  hint?: string;
  masteryState?: string;
  answers: string[];
  outcomes: OutcomeWire[];
  tried: number;
  success: number;
  fail: number;
}
export interface ThreatWire extends Threat { targetName: string | null; seen: boolean; answerNames: string[] }
export interface PathItem { situationId: string; name: string; seen: boolean; via: { name: string; label: OutcomeLabel | "threat" | "stall"; kind: RunStep["kind"] } | null }
export interface RunWire {
  id: string; start: string; mode: PlayMode; level: OpponentLevel; ruleset: Ruleset; seed: number; current: string; startedAt: number;
  steps: number; canRewind: boolean; /** A Live step locks the mode: no switching to Explore, no rewind, no retry. */ modeLocked: boolean;
  terminal: NonNullable<Available["terminal"]> | null;
}
export interface PlayView {
  run: RunWire;
  path: PathItem[];
  situation: Situation | null;
  /** The situation id when it is not authored yet. */
  missing: string | null;
  poseId: string;
  userPose: Pose | null;
  options: OptionWire[];
  illegal: { option: Option; reason: string }[];
  blocked: Blocked[];
  threats: ThreatWire[];
  hints: string[];
  stuck: boolean;
  /** Has the learner stood here before? New situations default to Decide. */
  situationSeen: boolean;
  /** New situations default to Decide; due (decaying or FSRS-due) situations default to Blind. */
  defaultTier: "decide" | "blind";
  fog: FogSummary;
  world: { situations: number };
}
export interface PlayViewResponse { view: PlayView | null; ready: boolean; prefs: PlayPrefs; world: { situations: number } }
export interface PlayChoiceResponse extends PlayViewResponse { reveal: Reveal }
export interface SituationListItem { id: string; name: string; positionId: string; seen: boolean; danger: number; terminal: boolean; initiative: string }

export interface Reveal {
  kind: RunStep["kind"];
  label: OutcomeLabel | "threat" | "stall" | "hold";
  optionName: string;
  /** The chosen option, so its requirements and steps can be shown after the commit. */
  option: Option | null;
  opponentAction: string;
  note: string | null;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string | null;
  advanced: boolean;
  forced: boolean;
  keyframes: string[];
  /** Decision grade from `scoreDecision`, independent of the outcome. */
  decision: DecisionScore;
  /** The odds at commit time, shown after the answer is locked in. */
  chance: { success: number; partial: number; holds: boolean } | null;
  evidence: RecordedChoice["evidence"] | null;
  terminal: NonNullable<Available["terminal"]> | null;
  mode: PlayMode;
}

export function buildReveal(result: ChoiceResult, recorded: RecordedChoice): Reveal {
  const { step, option, outcome, threat, from, to } = result;
  const name = step.kind === "threat" ? `You hesitated${option ? ` (${option.name})` : ""}` : step.kind === "stall" ? "You hesitated" : option?.name ?? "";
  const label = result.chance?.holds && step.label === "success" ? "hold" : step.label;
  return {
    kind: step.kind, label, optionName: name, option: option ?? null,
    opponentAction: outcome?.opponentAction ?? (threat ? `${threat.name}: ${threat.tell}` : "Nothing happens; the position stays as it was."),
    note: outcome?.note ?? null,
    fromId: from.id, fromName: from.name, toId: step.to, toName: to?.name ?? null,
    advanced: result.advanced, forced: result.forced,
    keyframes: step.label === "success" && option?.keyframes ? option.keyframes : [],
    decision: result.decision,
    chance: result.chance,
    evidence: recorded.evidence ?? null, terminal: result.terminal, mode: step.mode,
  };
}

export function buildView(store: Store, engine: Engine, runId: string, startedAt: number, now = startedAt): PlayView {
  const j = store.journey;
  const ix = engine.ix;
  const seen = (id: string) => !!j.fog.situations[id];
  const nameOf = (id: string) => ix.sit.get(id)?.name ?? null;
  const sit = engine.situation() ?? null;
  const avail = engine.available();
  const situationSeen = sit ? seen(sit.id) : false;
  const mastery = sit ? viewOf(store.mastery[sit.positionId], now) : undefined;
  const due = !!mastery && (mastery.decaying || (mastery.due !== null && mastery.due <= now));
  const defaultTier = defaultLadder(situationSeen, due);
  const optName = (s: RunStep) => (s.kind === "option" ? ix.option.get(s.optionId!)?.name : s.kind === "threat" ? ix.threat.get(s.threatId!)?.name : undefined) ?? (s.kind === "stall" ? "Waited" : "…");
  const path: PathItem[] = engine.path().map(p => ({
    situationId: p.situationId, name: nameOf(p.situationId) ?? p.situationId, seen: true,
    via: p.via ? { name: optName(p.via), label: p.via.label, kind: p.via.kind } : null,
  }));
  const options: OptionWire[] = (avail?.options ?? []).map(v => {
    const f = j.fog.options[v.option.id];
    const outcomes: OutcomeWire[] = v.outcomes.map(o => ({
      index: o.index, outcome: o.outcome, probability: o.probability, base: o.base, authored: o.authored, seen: seen(o.outcome.to),
      targetName: o.authored && seen(o.outcome.to) ? nameOf(o.outcome.to) : null, met: !!j.fog.outcomes[`${v.option.id}#${o.index}`],
      display: v.holds && o.outcome.label === "success" ? "hold" : o.outcome.label,
    }));
    return {
      option: v.option, likelihood: v.likelihood, partial: v.partial, holds: v.holds, uncertain: v.uncertain, answers: v.answers, outcomes,
      ...(v.hint ? { hint: v.hint } : {}), ...(v.mastery ? { masteryState: v.mastery.state } : {}),
      tried: f?.tried ?? 0, success: f?.success ?? 0, fail: f?.fail ?? 0,
    };
  });
  const threats: ThreatWire[] = (avail?.threats ?? []).map(t => ({
    ...t, targetName: seen(t.to) ? nameOf(t.to) : null, seen: seen(t.to),
    answerNames: t.answers.map(a => ix.option.get(a)?.name ?? a),
  }));
  const run = j.runs.find(r => r.id === runId)!;
  return {
    run: {
      id: runId, start: engine.start, mode: engine.mode, level: engine.level, ruleset: engine.ruleset, seed: engine.seed, current: engine.currentId,
      startedAt, steps: engine.steps.length, canRewind: engine.canRewind(), modeLocked: engine.modeLocked(),
      terminal: engine.terminal() ?? (run.terminal ? { ...run.terminal, note: "" } : null),
    },
    path, situation: sit, missing: sit ? null : engine.currentId,
    poseId: sit?.poseId ?? sit?.id ?? engine.currentId,
    userPose: sit ? j.poses[sit.id] ?? null : null,
    options, illegal: avail?.illegal ?? [], blocked: avail?.blocked ?? [], threats, hints: avail?.hints ?? [], stuck: avail?.stuck ?? false,
    situationSeen, defaultTier,
    fog: fogSummary(store, ix.world), world: { situations: ix.world.situations.length },
  };
}
export function situationList(store: Store, ix: Engine["ix"]): SituationListItem[] {
  return ix.world.situations.map(s => ({ id: s.id, name: s.name, positionId: s.positionId, seen: !!store.journey.fog.situations[s.id], danger: s.danger, terminal: !!s.terminal, initiative: s.initiative }));
}
