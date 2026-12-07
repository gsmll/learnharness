import type { PlayChoiceResponse, PlayView, Reveal, SituationListItem } from "../../rpg/view.ts";
import type { OutcomeLabel, Pose } from "../../rpg/types.ts";
import type { OpponentLevel, PlayMode } from "../../types.ts";
import type { App } from "../app.ts";

/** Everything the Play tab keeps across tab switches (window lifetime). */
export interface PlayState {
  view: PlayView | null;
  ready: boolean;
  empty: boolean;
  reveal: Reveal | null;
  /** Option ids whose detail panel is open. */
  open: Set<string>;
  situations: SituationListItem[];
  /** Cached explainer answers keyed `<situation>|<option>|<depth>`. */
  explained: Map<string, string>;
  poseEdit: boolean;
  /** Edited, unsaved pose of the current situation. */
  pendingPose: Pose | null;
  error: string;
}
const states = new WeakMap<App, PlayState>();
export function playState(app: App): PlayState {
  let s = states.get(app);
  if (!s) { s = { view: null, ready: true, empty: false, reveal: null, open: new Set(), situations: [], explained: new Map(), poseEdit: false, pendingPose: null, error: "" }; states.set(app, s); }
  return s;
}

/** Actions the panels call; the orchestrator implements them against the backend. */
export interface PlayActions {
  choose(optionId: string, outcomeIndex?: number): Promise<void>;
  hesitate(threatId?: string): Promise<void>;
  rewind(to?: number): Promise<void>;
  configure(patch: { mode?: PlayMode; level?: OpponentLevel }): Promise<void>;
  start(start?: string): Promise<void>;
  explain(optionId: string | undefined, depth: "why" | "deeper"): Promise<string>;
}

export const LABEL_TEXT: Record<OutcomeLabel | "threat" | "stall", string> = {
  success: "Works", partial: "Partly works", stuffed: "Stuffed", countered: "Countered", reversal: "Reversed", threat: "They act first", stall: "Nothing happens",
};
export const DANGER_TEXT = ["Safe", "Careful", "Dangerous", "Critical"] as const;
export const LEVEL_TEXT: Record<OpponentLevel, string> = { beginner: "Beginner opponent", equal: "Equal opponent", advanced: "Advanced opponent" };

export function likelihoodWord(p: number): string {
  return p >= 0.65 ? "Likely" : p >= 0.4 ? "Even odds" : p >= 0.2 ? "Long shot" : "Unlikely";
}
export function pctText(p: number): string { return `${Math.round(p * 100)}%`; }
export function kindText(kind: string): string { return kind.replace(/-/g, " "); }
export type { PlayChoiceResponse };
