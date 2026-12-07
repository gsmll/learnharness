/**
 * "Cerebral roll" simulation contract. Builds on the situation world (src/rpg): the authored situation is the
 * coarse position; the MicroState below is the fine-grained body state (who controls what, posture, base,
 * angle, pressure, fatigue) that decides whether an action works. Both athletes act each beat; the resolver
 * explains every result in terms of state ("your underhook was shallow and his crossface was in").
 * Pure types; no I/O.
 */
import type { Ruleset } from "../types.ts";

export type Side = "you" | "them";

// ---- Body parts and controls (closed vocabularies so the engine can reason) ------------------------

export const BODY_PARTS = [
  "head", "neck", "chin", "near-shoulder", "far-shoulder", "chest", "back", "near-arm", "far-arm",
  "near-wrist", "far-wrist", "near-elbow", "far-elbow", "hips", "near-hip", "far-hip",
  "near-leg", "far-leg", "near-knee", "far-knee", "near-ankle", "far-ankle", "near-heel", "far-heel",
] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

/** Who holds what. `by` is the holder; parts refer to the OTHER athlete unless stated. */
export const CONTROL_KINDS = [
  // standing / ties
  "wrist-tie", "two-on-one", "collar-tie", "underhook", "overhook", "whizzer", "bodylock", "head-position-inside",
  "single-leg", "double-leg", "front-headlock", "chin-strap", "arm-drag-angle",
  // top pins and pressure
  "crossface", "head-control", "near-hip-block", "knee-on-belly", "chest-pressure", "mount-base", "seatbelt",
  "back-hooks", "body-triangle", "turtle-ride",
  // bottom guard
  "closed-guard", "knee-shield", "half-guard-lockdown", "butterfly-hook", "dlr-hook", "reverse-dlr-hook",
  "foot-on-hip", "foot-on-bicep", "collar-sleeve", "posture-break", "deep-half-underhook",
  // defensive
  "frame-neck", "frame-hip", "frame-bicep", "elbow-knee-connection", "inside-position", "hand-fight-neck",
  // entanglements and isolation
  "leg-entanglement", "heel-exposed", "knee-line-passed", "arm-isolated", "figure-four", "triangle-lock",
  "armbar-fulcrum", "kimura-grip", "guillotine-grip", "darce-grip", "anaconda-grip", "rnc-grip",
] as const;
export type ControlKind = (typeof CONTROL_KINDS)[number];

export interface Control {
  by: Side;
  kind: ControlKind;
  /** Which side of the holder's body / the opponent it is on, when that matters. */
  side?: "near" | "far" | "left" | "right";
  /** 1 shallow / loose, 2 solid, 3 locked in. */
  quality: 1 | 2 | 3;
}

/** One athlete's body state. All scalars are 0..1. */
export interface Body {
  /** 1 = tall/strong posture, 0 = posture broken. */
  posture: number;
  /** 1 = wide stable base, 0 = off balance (kuzushi). */
  base: number;
  /** 1 = hips/shoulders squared to the opponent, 0 = turned away / flattened sideways. */
  square: number;
  /** Pressure this athlete is putting into the other (top weight, forward drive). */
  pressure: number;
  /** Mobility of the hips (bottom players: shrimp room; top players: free to move). */
  mobility: number;
  /** Accumulated fatigue; raises failure odds and lowers pressure. */
  fatigue: number;
  /** Where the head is relative to the opponent. */
  head: "inside" | "outside" | "above" | "below" | "neutral";
}

export interface MicroState {
  controls: Control[];
  you: Body;
  them: Body;
}

// ---- Annotations on top of the authored world -----------------------------------------------------

/** A requirement on the micro state. Hard needs gate the action; soft needs scale its odds. */
export type Need =
  | { kind: "control"; by: Side; control: ControlKind; minQuality?: 1 | 2 | 3; hard?: boolean; why: string }
  | { kind: "no-control"; by: Side; control: ControlKind; hard?: boolean; why: string }
  | { kind: "body"; who: Side; dial: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue"; op: ">=" | "<="; value: number; hard?: boolean; why: string }
  | { kind: "head"; who: Side; is: Body["head"]; hard?: boolean; why: string };

/** A change applied to the micro state. */
export type Effect =
  | { kind: "gain"; by: Side; control: ControlKind; side?: Control["side"]; quality: 1 | 2 | 3 }
  | { kind: "lose"; by: Side; control: ControlKind }
  | { kind: "dial"; who: Side; dial: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue"; delta: number }
  | { kind: "head"; who: Side; to: Body["head"] };

export type ForceDir = "push-away" | "pull-in" | "drive-down" | "lift" | "twist" | "drive-forward" | "drag-across" | "squeeze" | "pry-open";
/** What a body part pushes on, for the visual force arrows and the "what he's pushing at" readout. */
export interface Force { by: Side; from: BodyPart; on: BodyPart; dir: ForceDir; /** 0..1 */ magnitude: number; label: string }

/** Semantic tag for an action so the resolver can match attacks with counters. */
export type ActionTag = string; // e.g. "shrimp", "bridge", "frame-neck", "pummel-underhook", "pass-knee-slice", "posture-up"

/** Sim annotation for one authored Option (`optionId`). */
export interface OptionSim {
  optionId: string;
  tag: ActionTag;
  needs: Need[];
  /** Applied on success (in addition to the situation change). */
  effects: Effect[];
  /** Applied on any non-success outcome (e.g. fatigue, exposure). */
  failEffects?: Effect[];
  /** Opponent action tags that defeat this when they happen in the same beat. */
  counteredBy: ActionTag[];
  forces: Force[];
  /** 1 = quick (~1 beat), 2–3 = multi-beat commitments the opponent can read. */
  beats: 1 | 2 | 3;
  /** 0..1 energy cost. */
  effort: number;
}

/** Sim annotation for one authored Situation: the micro state you are in when you arrive. */
export interface SituationSim {
  situationId: string;
  state: MicroState;
  /** Points under each ruleset when this position is stabilized 3 s (IBJJF style) or reached (ADCC style). */
  points?: Partial<Record<Ruleset, { you?: number; them?: number; label: string }>>;
}

/** Sim annotation for an authored Threat: what the opponent does when they take the initiative. */
export interface ThreatSim {
  threatId: string;
  tag: ActionTag;
  needs: Need[];
  counteredBy: ActionTag[];
  forces: Force[];
  effort: number;
}

/**
 * Generic micro-actions (setups) available in many situations: grip fighting, posture, frames, pressure, angle.
 * They change the micro state without changing the situation, which is how the learner "preps" a move.
 */
export interface MicroAction {
  id: string;
  name: string;
  tag: ActionTag;
  /** Situations it applies to: match by position id prefix (e.g. "closed.", "side.top"), or all if omitted. */
  where?: string[];
  /** Usable by the learner, the opponent AI, or both. */
  by: Side | "both";
  needs: Need[];
  effects: Effect[];
  counteredBy: ActionTag[];
  forces: Force[];
  effort: number;
  /** One-line teaching cue. */
  cue: string;
}

export interface SimAnnotations {
  situations: SituationSim[];
  options: OptionSim[];
  threats: ThreatSim[];
  micro: MicroAction[];
}

// ---- Runtime ---------------------------------------------------------------------------------------

export type OpponentStyle = "pressure-passer" | "guard-player" | "wrestler" | "leg-locker" | "balanced";
export type OpponentLevel = "beginner" | "equal" | "advanced";

export interface RollConfig {
  ruleset: Ruleset;
  style: OpponentStyle;
  level: OpponentLevel;
  /** Opponent weight in kg; the learner defaults to 66 kg (145 lb) when `learnerKg` is omitted. */
  opponentKg: number;
  /** Learner weight in kg, from the athlete profile. Defaults to 66 when absent for older records. */
  learnerKg?: number;
  /** Round length in seconds; one beat ≈ 2.5 s of real time. */
  roundSeconds: number;
  /** Decision time limit per beat in seconds; 0 = untimed. */
  decisionSeconds: number;
  start: string;
  seed: number;
}

/** What the learner chooses for a beat: an authored option, a micro action, or a queued plan step. */
export type Choice = { kind: "option"; id: string } | { kind: "micro"; id: string } | { kind: "wait" };

/** A prepared chain: "if X then Y" steps the learner queues before the beat clock runs. */
export interface PlanStep { choice: Choice; /** Only fire when this opponent tag is seen, else skip to the next step. */ ifTheyDo?: ActionTag[] }

export interface ResolutionReason { side: Side; text: string; /** need / counter / fatigue / size / chance */ kind: "need" | "counter" | "fatigue" | "size" | "chance" | "pressure" | "setup" }

/**
 * One submission a side moved forward on a beat: the first grip (entry), the lock (lock), or the tap (finish).
 * Logged so a review, a test and the coherence audit can see a finish that is being carried by the engine even
 * when the situation it is now being worked from never authored it.
 */
export interface BeatSubmission {
  by: Side;
  name: string;
  control: ControlKind;
  stage: "entry" | "lock" | "finish";
  /** The authored option or threat this advance came from. Absent for a grip the destination state authored itself. */
  source?: { kind: "option" | "threat"; id: string };
  /** The authored terminal reached on the finishing beat. */
  terminalTo?: string;
}

/**
 * Why the beat changed position. A landed action and an authored threat point at their own target; a failed action
 * can still move the roll through its authored failure outcome. `text` is the exact line in `reasons` that says so.
 */
export interface BeatTransition {
  side: Side;
  kind: "landed" | "threat" | "failure";
  text: string;
}

export interface BeatResult {
  index: number;
  t: number;
  you: { choice: Choice; name: string; tag: ActionTag; result: "success" | "partial" | "failed" | "countered" | "preempted" | "none" };
  them: { name: string; tag: ActionTag; result: "success" | "partial" | "failed" | "countered" | "preempted" | "none"; intent: string };
  fromSituation: string;
  toSituation: string;
  stateBefore: MicroState;
  stateAfter: MicroState;
  forces: Force[];
  reasons: ResolutionReason[];
  /** Submission stages this beat advanced, by either side. */
  submissions?: BeatSubmission[];
  /** Why the position changed, when it did. */
  transition?: BeatTransition;
  /** The best alternative the learner had this beat, for the replay review. */
  better?: { choice: Choice; name: string; why: string };
  score: RollScore;
  terminal?: { kind: "you-win" | "you-lose" | "reset"; note: string };
}

export interface RollScore {
  you: { points: number; advantages: number; penalties: number };
  them: { points: number; advantages: number; penalties: number };
  /**
   * IBJJF only: points that are earned but still need to survive the next beat (the 3-second rule).
   * Present on the beat that landed the position, cleared once the hold is scored, so the UI can show
   * "pending: mount 4" instead of a misleading 0.
   */
  pending?: { side: Side; points: number; label: string } | null;
}

export interface ChoiceView {
  choice: Choice;
  name: string;
  tag: ActionTag;
  group: "setup" | "attack" | "advance" | "defend" | "escape" | "reset";
  /** Estimated success now, given the micro state and the opponent's likely action. */
  odds: number;
  /** Needs currently missing (soft or hard), with why. */
  missing: { why: string; hard: boolean }[];
  cue: string;
}

export interface RollView {
  config: RollConfig;
  t: number;
  situationId: string;
  state: MicroState;
  choices: ChoiceView[];
  /** What the opponent is pushing at right now (forces and a readable intent). */
  opponentIntent: { text: string; forces: Force[]; likely: { tag: ActionTag; name: string; p: number }[] };
  plan: PlanStep[];
  beats: BeatResult[];
  score: RollScore;
  over: boolean;
}
