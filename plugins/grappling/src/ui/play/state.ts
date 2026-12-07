import type { PlayChoiceResponse, PlayView, Reveal, SituationListItem } from "../../rpg/view.ts";
import type { OutcomeLabel, Pose } from "../../rpg/types.ts";
import { ladderHides, scoreDecision, type DecisionScore, type LadderMode, type LadderState } from "../../rpg/decide.ts";
import type { Blocked, Option } from "../../rpg/types.ts";
import type { OpponentLevel, PlayMode } from "../../types.ts";
import type { App } from "../app.ts";
import { h } from "../dom.ts";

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
  /** Difficulty rung for the current decision. */
  ladder: LadderState;
  /** A rung the learner chose; null follows the per-situation default (Decide new, Blind due). */
  ladderOverride: LadderMode | null;
  /** Optional one-line "why" for Decide. */
  why: string;
  /** Blind free text. */
  blind: string;
  /** Blind grade, shown after the commit. */
  blindScore: DecisionScore | null;
  /** The "why" captured at the moment of the commit, shown in the reveal. */
  revealWhy: string;
}
const states = new WeakMap<App, PlayState>();
export function playState(app: App): PlayState {
  let s = states.get(app);
  if (!s) {
    s = {
      view: null, ready: true, empty: false, reveal: null, open: new Set(), situations: [], explained: new Map(),
      poseEdit: false, pendingPose: null, error: "",
      ladder: { mode: "decide", phase: "choosing", seconds: 0, seed: 1, order: [] }, ladderOverride: null, why: "", blind: "", blindScore: null, revealWhy: "",
    };
    states.set(app, s);
  }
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
  /** Start a practice roll from the decision the learner is looking at. */
  rollFromHere(): Promise<void>;
}

/** Options in the order the ladder shows them: shuffled for Decide/Timed, authored for Read, none for Blind. */
export function orderedOptions(view: PlayView, st: PlayState): PlayView["options"] {
  if (!st.ladder.order.length) return view.options;
  const byId = new Map(view.options.map(o => [o.option.id, o]));
  const ordered = st.ladder.order.map(id => byId.get(id)).filter((o): o is PlayView["options"][number] => !!o);
  const missing = view.options.filter(o => !st.ladder.order.includes(o.option.id));
  return [...ordered, ...missing];
}

/** True while the answer (odds, rationale, Priority, answers, likely next) must stay hidden. */
export function hidingAnswer(st: PlayState): boolean {
  return ladderHides(st.ladder);
}

/** The context the pure rubric needs, reconstructed from the wire view. */
export function decisionContextFor(app: App, view: PlayView, why = ""): Parameters<typeof scoreDecision>[2] {
  const allOptions: Option[] = [...view.options.map(o => o.option), ...view.illegal.map(x => x.option)];
  const blocked: Blocked[] = view.blocked;
  const illegal = new Set(view.illegal.map(x => x.option.id));
  return {
    options: view.options.map(o => o.option),
    allOptions,
    threats: view.threats,
    blocked,
    illegal: o => illegal.has(o.id),
    principleName: id => {
      const n = app.graph.node.get(id);
      return n && n.kind === "principle" ? n.name : id.replace(/^p\./, "").replace(/-/g, " ");
    },
    ...(why ? { why } : {}),
  };
}

export function scoreForView(app: App, view: PlayView, choice: string, why = ""): DecisionScore {
  return scoreDecision(view.situation!, choice, decisionContextFor(app, view, why));
}

export function ratingWord(rating: 1 | 2 | 3 | 4): string {
  return rating === 4 ? "Expert pick" : rating === 3 ? "Acceptable" : rating === 2 ? "Weak" : "Poor";
}

/** The ladder bar used by Study and Roll. */
export function ladderBar(mode: LadderMode, onPick: (mode: LadderMode) => void, disabled = false): HTMLElement {
  const el = h("div", { class: "gr-seg", attrs: { role: "radiogroup", "aria-label": "Difficulty" } });
  for (const m of ["read", "decide", "blind", "timed"] as const) {
    el.append(h("button", {
      class: `gr-seg-btn${mode === m ? " gr-seg-on" : ""}`, text: m === "timed" ? `Timed ${TIMED_TEXT}` : m.charAt(0).toUpperCase() + m.slice(1),
      attrs: { type: "button", role: "radio", "aria-checked": String(mode === m), ...(disabled ? { disabled: "" } : {}) },
      title: ladderTitle(m), on: { click: () => { if (!disabled && mode !== m) onPick(m); } },
    }));
  }
  return el;
}

const TIMED_TEXT = "4 s";
function ladderTitle(m: LadderMode): string {
  switch (m) {
    case "read": return "Everything shown: odds, rationale, priorities and what they are likely to do.";
    case "decide": return "Names only, shuffled. Odds and rationales stay hidden until you commit.";
    case "blind": return "No options. Say what you see and what you would do; the rubric matches it.";
    case "timed": return "Decide with a 4-second clock.";
  }
}

export const LABEL_TEXT: Record<OutcomeLabel | "threat" | "stall" | "hold", string> = {
  success: "Works", partial: "Partly works", hold: "Buys time", stuffed: "Stuffed", countered: "Countered", reversal: "Reversed", threat: "They act first", stall: "Nothing happens",
};
export const DANGER_TEXT = ["Safe", "Careful", "Dangerous", "Critical"] as const;
export const LEVEL_TEXT: Record<OpponentLevel, string> = { beginner: "Beginner opponent", equal: "Equal opponent", advanced: "Advanced opponent" };

export function likelihoodWord(p: number): string {
  return p >= 0.65 ? "Likely" : p >= 0.4 ? "Even odds" : p >= 0.2 ? "Long shot" : "Unlikely";
}
export function pctText(p: number): string { return `${Math.round(p * 100)}%`; }
export function kindText(kind: string): string { return kind.replace(/-/g, " "); }
export type { PlayChoiceResponse };
