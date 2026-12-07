/**
 * Scoring for the cerebral roll. Pure helpers: position classification, the position hierarchy used by the
 * `better` estimate, and the ruleset award table.
 *
 * Rules implemented (simplified, documented on purpose):
 * - IBJJF white belt: takedown 2, sweep 2, knee-on-belly 2, guard pass 3, mount 4, back control 4. Mount, back and
 *   knee-on-belly need 3 s of stabilization, modelled as "the position must still be held on your next beat".
 *   Advantages: near-pass, near-sweep and near-submission (the authored `partial` outcome of those actions).
 *   Side control by itself scores nothing; the points come from the pass that produced it.
 * - ADCC: same position values but no points in the first half of regulation. No advantages. Pulling guard is a
 *   negative: one penalty and one point subtracted. Everything else is awarded on arrival (no stabilization).
 * - Submission-only: no points, no advantages, no penalties. Positions still have value for the `better` estimate.
 *
 * The exact IBJJF rulebook is longer than this (advantages for near-takedowns, penalties for stalling, etc.); the
 * sim is a training model, not a referee.
 */
import type { Ruleset } from "../types.ts";
import type { Option } from "../rpg/types.ts";
import type { RollScore, Side, SituationSim } from "./types.ts";

export type PositionClass =
  | "mount"
  | "back"
  | "knee-on-belly"
  | "side"
  | "pass"
  | "guard-top"
  | "guard-bottom"
  | "leg-entanglement"
  | "turtle"
  | "standing"
  | "neutral"
  | "terminal";

export type Role = "top" | "bottom" | "neutral";
export type Stance = "stand" | "ground";

const FAMILY: Record<string, PositionClass | "guard"> = {
  mount: "mount",
  back: "back",
  kob: "knee-on-belly",
  side: "side",
  kesa: "side",
  "kuzure-kesa": "side",
  "ushiro-kesa": "side",
  ns: "side",
  pass: "pass",
  turtle: "turtle",
  ashi: "leg-entanglement",
  saddle: "leg-entanglement",
  slx: "leg-entanglement",
  xguard: "leg-entanglement",
  fifty: "leg-entanglement",
  dlr: "leg-entanglement",
  kguard: "leg-entanglement",
  closed: "guard",
  open: "guard",
  butterfly: "guard",
  halfg: "guard",
  stand: "standing",
  fh: "standing",
};

export function familyOf(positionId: string): string {
  return positionId.split(".")[0] ?? positionId;
}

export function roleOf(positionId: string): Role {
  const parts = positionId.split(".");
  const last = parts[parts.length - 1];
  if (last === "top") return "top";
  if (last === "bottom") return "bottom";
  return "neutral";
}

export function stanceOf(positionId: string): Stance {
  return FAMILY[familyOf(positionId)] === "standing" ? "stand" : "ground";
}

/** Coarse position class, used for scoring and for the position hierarchy. */
export function positionClass(positionId: string): PositionClass {
  const cls = FAMILY[familyOf(positionId)];
  if (cls === "guard") {
    const role = roleOf(positionId);
    if (role === "top") return "guard-top";
    if (role === "bottom") return "guard-bottom";
    return "neutral";
  }
  return cls ?? "neutral";
}

/**
 * Position value 0..1 for the learner, from the coarse hierarchy. `danger` (0..3) is the authored danger of the
 * situation, so "side control bottom, about to be submitted" is worth less than "side control bottom, stable".
 * Submission opportunities are added by the engine (`valueOf`), which can see the world options/threats.
 */
export function positionValue(positionId: string, danger = 0): number {
  const cls = positionClass(positionId);
  const role = roleOf(positionId);
  if (familyOf(positionId) === "fh") {
    // The front headlock is standing on paper but a dominant control in practice: the top is attacking the neck.
    return clamp01((role === "top" ? 0.62 : 0.16) - 0.04 * danger);
  }
  const top = role !== "bottom";
  let v: number;
  switch (cls) {
    case "mount": v = top ? 0.9 : 0.07; break;
    case "back": v = top ? 0.92 : 0.06; break;
    case "knee-on-belly": v = top ? 0.76 : 0.1; break;
    case "side": v = top ? 0.72 : 0.12; break;
    case "pass": v = 0.6; break;
    case "turtle": v = top ? 0.58 : 0.22; break;
    case "guard-top": v = 0.5; break;
    case "guard-bottom": v = 0.34; break;
    case "leg-entanglement": v = top ? 0.42 : 0.38; break;
    case "standing": v = 0.45; break;
    default: v = 0.45;
  }
  return clamp01(v - 0.04 * danger);
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

/** The side that a position's points belong to, when the position itself is a scoring position. */
function pointsSide(positionId: string): Side | null {
  const role = roleOf(positionId);
  if (role === "top") return "you";
  if (role === "bottom") return "them";
  return null;
}

/** Heritage points for a situation, used to seed `SituationSim.points` when annotations are absent. */
export function pointsForPosition(positionId: string): SituationSim["points"] {
  const cls = positionClass(positionId);
  let n = 0;
  if (cls === "mount" || cls === "back") n = 4;
  else if (cls === "knee-on-belly") n = 2;
  else if (cls === "pass") n = 3;
  if (!n) return undefined;
  const side = cls === "pass" ? "you" : pointsSide(positionId);
  if (!side) return undefined;
  const label = cls === "knee-on-belly" ? "knee on belly" : cls;
  const entry = { [side]: n, label };
  return { "ibjjf-white": entry, adcc: entry };
}

export function emptyScore(): RollScore {
  return { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 }, pending: null };
}

export function cloneScore(s: RollScore): RollScore {
  return {
    you: { ...s.you },
    them: { ...s.them },
    ...(s.pending ? { pending: { ...s.pending } } : {}),
  };
}

export function addPoints(score: RollScore, side: Side, n: number): void {
  score[side].points += n;
}

export function addAdvantage(score: RollScore, side: Side, n = 1): void {
  score[side].advantages += n;
}

export function addPenalty(score: RollScore, side: Side, n = 1): void {
  score[side].penalties += n;
}

/** ADCC: no points until the second half of regulation. Other rulesets always score. */
export function scoringOpen(ruleset: Ruleset, t: number, roundSeconds: number): boolean {
  if (ruleset !== "adcc") return true;
  if (roundSeconds <= 0) return true;
  return t >= roundSeconds / 2;
}

/** Is this option a deliberate guard pull? Used for the ADCC negative. */
export function isGuardPullName(name: string): boolean {
  return /\b(pull|sit|sitting|jump)\b[\s\S]{0,24}\b(guard|butterfly|open|seated|hip)\b/i.test(name);
}

export function isGuardPull(option: Option): boolean {
  return option.kind === "retention" && isGuardPullName(option.name);
}

export interface Award {
  side: Side;
  points: number;
  advantages: number;
  label: string;
  /** IBJJF only: points that must still be held next beat (mount/back/knee-on-belly). */
  stabilize?: { points: number; label: string };
}

export interface AwardInput {
  ruleset: Ruleset;
  /** The action that produced the move. */
  actionKind: Option["kind"] | "threat" | "micro";
  tag: string;
  /** Position ids. */
  from: string;
  to: string;
  side: Side;
  /** success / partial / stuffed / countered / reversal. */
  label: string;
  t: number;
  roundSeconds: number;
}

/** Is the mover on top in the destination? Position ids are learner-centric (`mount.bottom` = learner bottom). */
export function moverOnTop(positionId: string, side: Side): boolean {
  const role = roleOf(positionId);
  if (role === "top") return side === "you";
  if (role === "bottom") return side === "them";
  return positionClass(positionId) === "pass" && side === "you";
}

/**
 * Points for a transition, if any. IBJJF awards every point only after the position survives the next beat
 * (`stabilize`); ADCC awards on arrival. A move must end with the mover on top to score. A back take is worth 4 total
 * (transition + back position are not double-counted).
 */
export function awardForTransition(input: AwardInput): Award | null {
  if (input.ruleset === "sub-only") return null;
  if (!scoringOpen(input.ruleset, input.t, input.roundSeconds)) return null;
  const fromCls = positionClass(input.from);
  const toCls = positionClass(input.to);
  if (fromCls === toCls && input.from === input.to) return null;
  const success = input.label === "success";
  const partial = input.label === "partial";
  const kind = input.actionKind;
  const tag = input.tag.toLowerCase();
  const moverTop = moverOnTop(input.to, input.side);
  const fromBottomGuard = fromCls === "guard-bottom" || fromCls === "leg-entanglement";
  const fromStanding = stanceOf(input.from) === "stand";
  const toStanding = stanceOf(input.to) === "stand";
  // A pass only counts when the destination is actually past the legs. A knee-slide that stops in half guard
  // (or any other guard) is a positional change, not a guard pass.
  const toPastLegs = toCls === "side" || toCls === "knee-on-belly" || toCls === "mount" || toCls === "back";
  const fromGuardOrPass = fromCls === "guard-top" || fromCls === "guard-bottom" || fromCls === "pass";
  const fromRole = roleOf(input.from);
  const moverWasBottom = fromCls === "leg-entanglement"
    ? true
    : input.side === "you"
      ? fromRole === "bottom" || fromCls === "guard-bottom"
      : fromRole === "top" || fromCls === "pass" || fromCls === "guard-top";

  let transition = 0;
  let position = 0;
  let label = "";
  let backTake = false;
  const isTake = kind === "takedown" || kind === "throw" || /takedown|single-leg|double-leg|level-change/.test(tag);
  const isSweep = kind === "sweep" || /^sweep/.test(tag) || input.label === "reversal";
  const isPass = (kind === "pass" || tag.startsWith("pass") || fromBottomGuard) && toPastLegs && fromGuardOrPass;
  const isBackTake = kind === "back-take" || tag === "back-take";
  const isSubmission = kind === "submission" || tag === "finish";

  if (success) {
    if (isTake && fromStanding && !toStanding && moverTop) {
      transition = 2;
      label = "takedown";
    } else if ((isBackTake || toCls === "back") && toCls === "back" && moverTop && fromCls !== "mount" && fromCls !== "back") {
      transition = 4;
      label = "back take";
      backTake = true;
    } else if (isSweep && !toStanding && moverWasBottom && moverTop) {
      transition = 2;
      label = "sweep";
    } else if (isPass && moverTop && !isSubmission) {
      transition = 3;
      label = "guard pass";
    }
    const fourPoint = fromCls === "mount" || fromCls === "back";
    if (moverTop && !isSubmission && !fourPoint) {
      if (toCls === "mount") { position = 4; label = label || "mount"; }
      else if (toCls === "back" && !backTake) { position = 4; label = label || "back control"; }
      else if (toCls === "knee-on-belly" && fromCls !== "knee-on-belly") { position = 2; label = label || "knee on belly"; }
    }
  }

  const total = transition + position;
  const passing = isPass && moverTop && !isSubmission;
  const sweeping = isSweep && !toStanding && moverWasBottom && moverTop;
  const advantage = input.ruleset === "ibjjf-white" && partial && (passing || sweeping || isSubmission) ? 1 : 0;
  if (!total && !advantage) return null;
  if (input.ruleset === "ibjjf-white") {
    return {
      side: input.side,
      points: 0,
      advantages: advantage,
      label: label || (isPass ? "guard pass" : isSweep ? "sweep" : isSubmission ? "submission" : "finish"),
      ...(total ? { stabilize: { points: total, label } } : {}),
    };
  }
  return { side: input.side, points: total, advantages: 0, label: label || "position" };
}

export const SCORING_NOTES: Record<Ruleset, string> = {
  "ibjjf-white": "IBJJF white: takedown/sweep 2, knee-on-belly 2, pass 3, mount/back 4; all points need the position to survive the next beat (3-second rule). Advantages for near-passes, near-sweeps, near-subs.",
  adcc: "ADCC: no points in the first half of regulation; guard pull is a negative. Takedown/sweep 2, knee-on-belly 2, pass 3, mount/back 4 on arrival. No advantages.",
  "sub-only": "Submission-only: no points, no advantages, no penalties. Finish or survive.",
};
