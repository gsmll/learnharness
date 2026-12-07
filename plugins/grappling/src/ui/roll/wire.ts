/** Wire shapes between the roll backend handlers (`src/sim/service.ts`) and the Roll tab. Types only; no I/O. */
import type { RollReview } from "../../sim/api.ts";
import type { BeatResult, RollConfig, RollScore, RollView } from "../../sim/types.ts";
import type { RollMode, RollPrefs } from "../../types.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { Pose } from "../../rpg/types.ts";

export interface RollSetupResponse {
  /** True when the sim core (`src/sim/engine.ts`) is part of this build. */
  ready: boolean;
  /** The authored default start (standing). */
  start: string;
  situations: SituationListItem[];
  prefs: RollPrefs;
  /** The learner's saved pose overrides, shared with Study. */
  poses: Record<string, Pose>;
  /** Present when the engine is missing, so the UI can say why. */
  error?: string;
}

export interface RollViewResponse {
  id: string | null;
  mode: RollMode;
  status: "active" | "over";
  ready: boolean;
  view: RollView | null;
  createdAt: number;
  updatedAt: number;
  error?: string;
}

export interface RollStepResponse extends RollViewResponse {
  beat: BeatResult;
}

/** A what-if resolves a beat without committing it: `view` is still the real position. */
export interface RollWhatIfResponse {
  beat: BeatResult;
  view: RollView;
}

export interface RollReviewResponse {
  review: RollReview;
  view: RollView;
  /** How many graph items got simulated evidence on this call. */
  recorded: number;
}

export interface RollListEntry {
  id: string;
  mode: RollMode;
  status: "active" | "over";
  config: RollConfig;
  t: number;
  beats: number;
  situationId: string;
  situationName: string;
  score: RollScore;
  createdAt: number;
  updatedAt: number;
}

/** The setup form, with the round length in minutes for readability. */
export interface RollSetupForm {
  start: string;
  style: RollConfig["style"];
  level: RollConfig["level"];
  opponentKg: number;
  roundMinutes: number;
  decisionSeconds: number;
  ruleset: RollConfig["ruleset"];
  mode: RollMode;
}

export interface RollStartRequest {
  start?: string;
  style?: RollConfig["style"];
  level?: RollConfig["level"];
  opponentKg?: number;
  roundSeconds?: number;
  decisionSeconds?: number;
  ruleset?: RollConfig["ruleset"];
  mode?: RollMode;
  seed?: number;
}
