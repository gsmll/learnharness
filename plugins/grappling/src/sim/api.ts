/**
 * Interfaces between the sim core (src/sim/engine.ts), the roll scene (src/three/roll/**) and the Roll UI
 * (src/ui/roll/**). Implementations live in their owners' files; this file is the shared contract.
 */
import type { Pose, World } from "../rpg/types.ts";
import type { BeatResult, Choice, Force, MicroState, PlanStep, RollConfig, RollView, SimAnnotations } from "./types.ts";

/** Sim core. Pure and deterministic for a given seed and choice sequence. Implemented as `createRoll` in engine.ts. */
export interface Roll {
  view(): RollView;
  /** Resolve one beat with the learner's choice (the opponent AI chooses simultaneously). */
  step(choice: Choice): BeatResult;
  /** Replace the queued plan; `step({kind:"wait"})` with a plan runs its next applicable step. */
  setPlan(plan: PlanStep[]): void;
  /** Practice mode only: undo the last n beats. */
  rewind(n?: number): void;
  /** Practice mode only: resolve the current beat with a forced opponent action tag ("what if he does X"). */
  whatIf(choice: Choice, opponentTag: string): BeatResult;
  /** Serializable run record for persistence/replay. */
  record(): RollRecord;
}
export interface RollRecord { config: RollConfig; choices: Choice[]; plan: PlanStep[]; forced: (string | null)[] }
export type CreateRoll = (world: World, sim: SimAnnotations, config: RollConfig, record?: RollRecord) => Roll;

/** Post-roll review: the key moments, mistakes and better choices. Implemented as `reviewRoll` in engine.ts. */
export interface RollReview {
  summary: string;
  moments: { beat: number; kind: "mistake" | "good" | "turning-point"; text: string; better?: string }[];
  /** Graph ids whose mastery should get simulated evidence: success or failure. */
  evidence: { graphId: string; success: boolean }[];
}

/** 3D roll scene. Implemented as `mountRollScene` in src/three/roll/index.ts. */
export interface RollSceneOptions {
  signal: AbortSignal;
  /** Show force arrows (what each athlete is pushing at). */
  showForces?: boolean;
  /** User pose overrides keyed by situation id (same store as Play). */
  userPoses?: Record<string, Pose>;
  /** Opponent body mass in kg; scales the opponent figure and its physics mass. Default 75. */
  opponentKg?: number;
  /** Learner body mass in kg, from the profile. Default 66. */
  learnerKg?: number;
}
export interface RollSceneHandle {
  /** Jump to a situation's pose with its micro state (no animation). */
  set(situationId: string, state: MicroState, forces?: Force[]): Promise<void>;
  /** Animate one beat: from → (keyframes) → to, with physically reacting bodies and forces during the beat. */
  playBeat(beat: BeatResult, opts?: { durationMs?: number; via?: string[] }): Promise<void>;
  setShowForces(on: boolean): void;
  /** Change the opponent's size for a new roll (same meaning as `opponentKg`). */
  setOpponentKg(kg: number): void;
  dispose(): void;
}
export type MountRollScene = (container: HTMLElement, opts: RollSceneOptions) => RollSceneHandle;
