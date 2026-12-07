import type { PluginModelSpec } from "learnharness-plugin-api";
import type { OutcomeLabel, Pose } from "./rpg/types.ts";
/** Shared (frontend + backend) data model. Pure types plus tiny constants; no I/O. */

export const RULESETS = ["ibjjf-white", "adcc", "sub-only"] as const;
export type Ruleset = (typeof RULESETS)[number];
export const RULESET_LABEL: Record<Ruleset, string> = {
  "ibjjf-white": "IBJJF white belt",
  adcc: "ADCC",
  "sub-only": "Submission-only / open mat",
};
export type GiMode = "nogi" | "gi";
export type Perspective = "top" | "bottom" | "neutral";
export type Source = "seed" | "taught" | "user" | "debrief";
export const FAMILIES = ["strangle", "hyperextension", "rotational", "compression", "spine-neck-crank"] as const;
export type Family = (typeof FAMILIES)[number];
export const FAMILY_LABEL: Record<Family, string> = {
  strangle: "Strangles (blood / air chokes)",
  hyperextension: "Hyperextensions",
  rotational: "Rotational joint locks",
  compression: "Compression / slicers",
  "spine-neck-crank": "Spine & neck cranks",
};
export type Legal = "legal" | "illegal" | "check";
export type Legality = Record<Ruleset, Legal>;
export const EDGE_TYPES = ["transition", "pass", "sweep", "takedown", "throw", "submission-entry", "escape", "retention", "back-take"] as const;
export type EdgeType = (typeof EDGE_TYPES)[number];
export const SYSTEM_IDS = ["front-headlock", "kimura-trap", "mount-triad", "survival", "judo-top", "back-control", "leg-entanglement"] as const;
export type SystemId = (typeof SYSTEM_IDS)[number];
export type GiRequirement = "both" | "gi-only" | "nogi-only";

export interface Hub {
  id: string;
  name: string;
  order: number;
  blurb: string;
}
interface NodeBase {
  id: string;
  name: string;
  summary: string;
  aliases?: string[];
  source: Source;
  /** Free-text caveat shown with seed or user-taught content. */
  note?: string;
}
export interface PositionNode extends NodeBase {
  kind: "position";
  hub: string;
  perspective: Perspective;
  keyPoints?: string[];
  legality?: Legality;
}
export interface PrincipleNode extends NodeBase {
  kind: "principle";
}
export interface SubmissionNode extends NodeBase {
  kind: "submission";
  family: Family;
  hub: string;
  perspective: Perspective;
  /** What must be controlled before the finish exists. */
  controlPrerequisites: string[];
  /** What actually breaks the joint or interrupts the blood/air. */
  mechanism: string;
  /** The counter while the sub is being set up. */
  earlyCounter: string;
  /** The escape once it is nearly locked. */
  lateEscape: string;
  legality: Legality;
  gi: GiRequirement;
  principles: string[];
}
export type GraphNode = PositionNode | PrincipleNode | SubmissionNode;

interface EdgeBase {
  id: string;
  from: string;
  to: string;
  summary: string;
  principles: string[];
  systems: SystemId[];
  source: Source;
  note?: string;
}
export interface TechniqueEdge extends EdgeBase {
  kind: "technique";
  type: EdgeType;
  name: string;
  legality?: Legality;
  flags?: ("slam")[];
}
export interface DilemmaEdge extends EdgeBase {
  kind: "dilemma";
  /** The opponent's reaction that makes this the right branch. */
  reaction: string;
}
export type GraphEdge = TechniqueEdge | DilemmaEdge;

export interface Graph {
  hubs: Hub[];
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ---- Mastery -----------------------------------------------------------
export const MASTERY_STATES = ["unknown", "learned", "drilled", "hit-live", "failing"] as const;
export type MasteryState = (typeof MASTERY_STATES)[number];
export type EventKind = "review" | "drill" | "live" | "sim";
export type EventSource = "practice" | "matlog" | "manual" | "spar" | "teaching" | "journey";
export interface MasteryEvent {
  t: number;
  kind: EventKind;
  /** FSRS rating: 1 again / 2 hard / 3 good / 4 easy. */
  rating: 1 | 2 | 3 | 4;
  source: EventSource;
  note?: string;
}
export interface StoredCard {
  due: number;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: number;
}
export interface ItemMastery {
  card: StoredCard;
  events: MasteryEvent[];
  /** Cumulative counters survive event trimming. */
  counts: { review: number; drill: number; live: number; sim: number; fail: number; success: number };
}
export interface MasteryView {
  state: MasteryState;
  retrievability: number | null;
  decaying: boolean;
  counts: ItemMastery["counts"];
  lastAt: number | null;
  due: number | null;
}
export type Mark = "unknown" | "learned" | "drilled" | "hit-live" | "failing";

// ---- Settings, mat log, spar, clips -----------------------------------------
export interface AthleteProfile {
  belt: string;
  weightLb: number;
  heightIn: number;
  notes: string;
  currentGame: string;
}
export interface Settings {
  ruleset: Ruleset;
  gi: GiMode;
  profile: AthleteProfile;
}
export const DEFAULT_SETTINGS: Settings = {
  ruleset: "ibjjf-white",
  gi: "nogi",
  profile: {
    belt: "white",
    weightLb: 145,
    heightIn: 69,
    notes: "Flexible legs.",
    currentGame: "Bottom: guillotine, kimura, buggy choke, hip escape. Top: mount, arm triangle, mounted triangle, armbar.",
  },
};

export type DebriefOutcome = "success" | "stall" | "failure";
export interface DebriefEvent {
  target: string;
  mode: "live" | "drilled";
  outcome: DebriefOutcome;
  note?: string;
  /** What mechanical ingredient was missing when this failed. */
  missingPrerequisite?: string;
  prerequisiteId?: string;
}
export interface DebriefStep {
  position?: string;
  action?: string;
  outcome: DebriefOutcome | "transition";
  note?: string;
}
export interface DebriefProposal {
  id: string;
  kind: "position" | "submission" | "technique";
  name: string;
  family?: Family;
  hub?: string;
  perspective?: Perspective;
  description: string;
  relatedTo?: string[];
  status: "pending" | "confirmed" | "rejected";
}
export interface DebriefResult {
  summary: string;
  rounds: { partner?: string; steps: DebriefStep[] }[];
  events: DebriefEvent[];
  proposals: Omit<DebriefProposal, "id" | "status">[];
}
export interface MatLogEntry {
  id: string;
  date: string;
  partnerNotes: string;
  text: string;
  createdAt: number;
  debrief?: {
    status: "running" | "succeeded" | "failed";
    taskId?: string;
    error?: string;
    result?: DebriefResult;
    appliedAt?: number;
  };
}
export interface SparSession {
  /** Same id as the plugin agent conversation. */
  id: string;
  /** Plugin-owned key that the roll's tools close over; the agent definition is `grappling-spar-<key>`. */
  key: string;
  model: PluginModelSpec;
  startPosition: string;
  perspective: Exclude<Perspective, "neutral">;
  style: string;
  currentPosition: string;
  trail: { t: number; position: string; technique?: string; outcome: string; note?: string }[];
  status: "active" | "ended";
  startedAt: number;
  endedAt?: number;
  debrief?: MatLogEntry["debrief"];
}
export interface Clip {
  id: string;
  /** Pinned technique edge (or node) id. */
  target: string;
  title: string;
  url: string;
  start: number;
  end?: number;
  /** Seconds where playback pauses and asks the learner to predict. */
  pauses: number[];
  createdAt: number;
}
export interface Overlay {
  nodes: Record<string, GraphNode>;
  edges: Record<string, GraphEdge>;
}

// ---- Play (situation RPG) persistence -----------------------------------------
export type PlayMode = "explore" | "live";
export const OPPONENT_LEVELS = ["beginner", "equal", "advanced"] as const;
export type OpponentLevel = (typeof OPPONENT_LEVELS)[number];
export interface RunStep {
  from: string;
  /** "option": the learner acted; "threat": the opponent acted first because the learner hesitated; "stall": nothing happened. */
  kind: "option" | "threat" | "stall";
  optionId?: string;
  threatId?: string;
  /** Index into the option's outcomes (option steps only). */
  outcomeIndex: number;
  to: string;
  label: OutcomeLabel | "threat" | "stall";
  mode: PlayMode;
  t: number;
}
export interface RunRecord {
  id: string;
  start: string;
  mode: PlayMode;
  level: OpponentLevel;
  ruleset: Ruleset;
  seed: number;
  /** RNG draws consumed, so a reloaded run continues the same random stream. */
  draws: number;
  steps: RunStep[];
  current: string;
  terminal?: { kind: "you-win" | "you-lose" | "reset"; situationId: string; submissionId?: string };
  startedAt: number;
  updatedAt: number;
}
export interface Fog {
  /** Situations the learner has stood in. */
  situations: Record<string, { count: number; firstAt: number; lastAt: number }>;
  /** Options the learner has tried, with live results. */
  options: Record<string, { tried: number; success: number; fail: number; lastAt: number }>;
  /** Outcomes encountered, keyed `<optionId>#<index>` (or `<threatId>` for threats). */
  outcomes: Record<string, { count: number; lastAt: number }>;
}
export interface PlayPrefs { mode: PlayMode; level: OpponentLevel; start?: string }
export interface JourneyState {
  runs: RunRecord[];
  activeRun?: string;
  fog: Fog;
  /** User-edited poses, keyed by situation id; they override the authored pose. */
  poses: Record<string, Pose>;
  prefs: PlayPrefs;
}
export interface Store {
  version: 1;
  settings: Settings;
  mastery: Record<string, ItemMastery>;
  overlay: Overlay;
  proposals: DebriefProposal[];
  matlog: MatLogEntry[];
  spar: SparSession[];
  clips: Clip[];
  journey: JourneyState;
}
