/**
 * Situation-RPG contract. The learner walks through live situations from the learner's own perspective.
 * A situation is finer than a graph position: the same position (e.g. closed guard bottom) splits into
 * situations by grips, posture, frames and who has initiative. Pure types, no I/O; shared by world data,
 * engine, UI and the 3D viewer.
 *
 * Ids: situations `sit.<positionId>.<slug>`, options `opt.<slug>`, blocked `blk.<slug>`, threats `thr.<slug>`,
 * poses use the situation id (or the position id as a fallback).
 */
import type { Legality, Source } from "../types.ts";

/** Who is acting now. "them" means the opponent moves first: the learner must answer a threat. */
export type Initiative = "you" | "them" | "contested";

export interface Grips {
  /** Learner's grips/ties/hooks, e.g. "right overhook", "collar tie on their neck", "left butterfly hook". */
  you: string[];
  /** Opponent's grips/ties/hooks. */
  them: string[];
}

export interface Situation {
  id: string;
  /** Graph position node this situation refines (learner's perspective). */
  positionId: string;
  name: string;
  /** Precise picture: posture, weight, head position, frames, angles. 1–4 sentences. */
  detail: string;
  grips: Grips;
  initiative: Initiative;
  /** 0 safe … 3 about to be submitted / lose a major position. */
  danger: 0 | 1 | 2 | 3;
  /** What matters most here, in one line (the "read" an expert makes). */
  priority: string;
  /** Principle node ids (`p.*`) that govern this situation. */
  principles: string[];
  /** Pose key for the 3D viewer; defaults to `id`, then `positionId`. */
  poseId?: string;
  /** True for terminal situations (you finished them / they finished you / reset to standing). */
  terminal?: { kind: "you-win" | "you-lose" | "reset"; note: string; submissionId?: string };
  source: Source;
}

export type OptionKind =
  | "grip" | "frame" | "posture" | "off-balance" | "takedown" | "throw" | "pass" | "sweep" | "transition"
  | "back-take" | "submission" | "escape" | "retention" | "reset" | "wait";

export type OutcomeLabel = "success" | "partial" | "stuffed" | "countered" | "reversal";

export interface Outcome {
  /** Next situation id. */
  to: string;
  /** Relative likelihood against a resisting opponent of similar level who reacts well. Weights of one option need not sum to 1. */
  weight: number;
  label: OutcomeLabel;
  /** What the opponent did that produced this outcome, e.g. "sprawls and wins the head". */
  opponentAction: string;
  /** Optional teaching note: why this happened, what to fix. */
  note?: string;
}

/** Something the learner can do from a situation. */
export interface Option {
  id: string;
  /** Situation id. */
  from: string;
  name: string;
  kind: OptionKind;
  /** Linked graph technique edge or submission node, when one exists. */
  graphId?: string;
  /** Conditions that must hold, in words ("their near elbow off the ribs"). */
  requires: string[];
  /** Why and when to choose it. */
  rationale: string;
  /** What it exposes if it goes wrong. */
  risk: string;
  /** Precise execution, 2–6 short imperative steps. */
  steps: string[];
  legality?: Legality;
  principles: string[];
  /** At least one; include the realistic failure branches (stuffed/countered), not only success. */
  outcomes: Outcome[];
  /** Optional intermediate pose keys for the 3D animation between `from` and the success outcome. */
  keyframes?: string[];
  source: Source;
}

export type BlockedKind = "illegal" | "missing-prerequisite" | "low-percentage" | "dangerous";

/** Something a beginner might try here that does not work, is illegal, or is a mistake, and why. */
export interface Blocked {
  id: string;
  from: string;
  name: string;
  kind: BlockedKind;
  reason: string;
  /** What would have to change for it to become an option. */
  unlock?: string;
  graphId?: string;
  legality?: Legality;
  source: Source;
}

/** What the opponent is likely to do from this situation (their initiative). */
export interface Threat {
  id: string;
  from: string;
  name: string;
  weight: number;
  /** Situation reached if the learner does nothing useful. */
  to: string;
  /** The early sign, so the learner can see it coming. */
  tell: string;
  /** Options (ids, same `from`) that answer it. */
  answers: string[];
  source: Source;
}

export interface World {
  /** Default start: standing, neutral. */
  start: string;
  situations: Situation[];
  options: Option[];
  blocked: Blocked[];
  threats: Threat[];
}

/** A world fragment authored per region; merged by `mergeWorld`. */
export type WorldPart = Omit<World, "start"> & { start?: string };

// ---- 3D poses ------------------------------------------------------------------------------------

/** Joint rotations in degrees for one articulated figure (mannequin.js joint names). Unset joints keep defaults. */
export interface FigurePose {
  /** Body root position in metres (y up) and rotation in degrees. */
  position: [number, number, number];
  rotation: [number, number, number];
  joints: Record<string, [number, number, number] | number>;
}
/** `you` is the learner (blue), `them` the opponent (orange). */
export interface Pose {
  id: string;
  you: FigurePose;
  them: FigurePose;
  /** Optional camera hint. */
  camera?: { position: [number, number, number]; target: [number, number, number] };
  source: Source;
}
