import type { PluginModelSpec } from "learnharness-plugin-api";
import type { RollRecord } from "./sim/api.ts";
import type { RollConfig, RollScore } from "./sim/types.ts";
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
/**
 * Display states, strongest evidence first. The channel split is deliberate:
 * `learned` is recall/theory, `read` is a decision scored on the choice,
 * `rehearsed` is a simulator rep, `drilled` is a mat drill and `hit-live` is
 * mat rolling. A simulator success must never look like a mat rep.
 */
export const MASTERY_STATES = ["unknown", "learned", "read", "rehearsed", "drilled", "hit-live", "failing"] as const;
export type MasteryState = (typeof MASTERY_STATES)[number];
/** One FSRS card per way of knowing the same item. */
export const MASTERY_CHANNELS = ["know", "decide", "drill", "live"] as const;
export type MasteryChannel = (typeof MASTERY_CHANNELS)[number];
export type EventKind = "review" | "decide" | "drill" | "live" | "sim";
export type EventSource = "practice" | "matlog" | "manual" | "spar" | "teaching" | "journey" | "roll" | "placement" | "today";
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
export type MasteryCounts = { review: number; decide: number; drill: number; live: number; sim: number; fail: number; success: number };
/** The evidence for one channel of one item, with its own FSRS card. */
export interface ChannelMastery {
  card: StoredCard;
  events: MasteryEvent[];
  counts: { review: number; decide: number; drill: number; live: number; sim: number; fail: number; success: number };
}
export interface ItemMastery {
  /** The most recently exercised channel's card. Kept top-level so views and older callers read one memory state. */
  card: StoredCard;
  /** All channels merged chronologically (capped), for a compact history. */
  events: MasteryEvent[];
  /** Cumulative counters survive event trimming. */
  counts: MasteryCounts;
  channels: Record<MasteryChannel, ChannelMastery>;
}
export interface ChannelView {
  state: MasteryState;
  retrievability: number | null;
  decaying: boolean;
  due: number | null;
  lastAt: number | null;
  counts: ChannelMastery["counts"];
}
export interface MasteryView {
  state: MasteryState;
  retrievability: number | null;
  decaying: boolean;
  counts: ItemMastery["counts"];
  lastAt: number | null;
  /** Earliest due date among channels with evidence: what Today surfaces. */
  due: number | null;
  channels: Record<MasteryChannel, ChannelView>;
  /** "Can do" (drill or live) and "can read" (decision) are different claims. */
  canDo: boolean;
  canRead: boolean;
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
  /** What the opponent did that made this fail: the tell that selects a dilemma branch. */
  opponentReaction?: string;
  /** Filled by the service: the dilemma edge the reaction selects, and a Study situation that teaches it. */
  dilemmaId?: string;
  situationId?: string;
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
  /** First pass only: 2–3 questions whose answers change the read. Empty or absent on the final pass. */
  clarifyingQuestions?: string[];
}
export interface MatLogEntry {
  id: string;
  date: string;
  partnerNotes: string;
  text: string;
  createdAt: number;
  debrief?: {
    status: "running" | "clarifying" | "succeeded" | "failed";
    taskId?: string;
    error?: string;
    result?: DebriefResult;
    /** The 2–3 questions asked before the final result. */
    questions?: string[];
    /** The learner's answers to those questions, fed to the final pass. */
    answers?: string[];
    appliedAt?: number;
    /** Snapshot used to undo this debrief's evidence if the entry is deleted. */
    masteryBefore?: Record<string, ItemMastery | null>;
    /** Pending proposals created by this debrief, removed with it. */
    proposalIds?: string[];
    /** Local noon of the training date; evidence is timed to the session, not to when it was typed. */
    trainingAt?: number;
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

// ---- Today, drills and first-run placement -------------------------------------
/** A constrained positional round: (position, missing prerequisite, legal target edge). */
export interface Drill {
  title: string;
  startPosition: string;
  perspective: "top" | "bottom";
  constraints: string[];
  winCondition: string;
  resetRule: string;
  relatedIds: string[];
  /** The recurring mechanical ingredient this drill isolates, when one came from a debrief. */
  missingPrerequisite?: string;
  /** The legal edge the drill is trying to win. */
  targetEdge?: string;
}
export type DrillOutcome = "got-it" | "partial" | "never";
export interface DrillCheckin {
  id: string;
  /** Local mat date the check-in belongs to. */
  date: string;
  positionId: string;
  targetEdge?: string;
  outcome: DrillOutcome;
  at: number;
}
export interface TodayPlan {
  /** Local date the plan was generated for; a new day regenerates it. */
  date: string;
  generatedAt: number;
  /** One line to hold in mind tonight; prefills the mat log. */
  intent: string;
  /** The ranked curriculum unit the day is aimed at, when one applies. */
  focus?: string;
  drills: Drill[];
}
export interface PlacementState {
  status: "pending" | "done";
  completedAt?: number;
  /** Graph id → what the learner said about it. */
  checklist?: Record<string, "hit" | "hit-me">;
  /** Blind-read self-ratings, one per sampled situation. */
  blind?: { situationId: string; rating: 1 | 2 | 3 | 4 }[];
  /** The sampled situation ids, kept stable across refreshes. */
  sampled?: string[];
}
export interface TodayState {
  plan?: TodayPlan;
  checkins: DrillCheckin[];
  placement?: PlacementState;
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

// ---- Roll (cerebral roll) persistence -----------------------------------------
/** Live vs practice. Practice allows rewind and what-if; the sim core does not care. */
export type RollMode = "live" | "practice";
/** Setup defaults remembered between rolls; the last start is remembered too. */
export interface RollPrefs {
  start: string;
  style: RollConfig["style"];
  level: RollConfig["level"];
  opponentKg: number;
  roundSeconds: number;
  decisionSeconds: number;
  ruleset: Ruleset;
  mode: RollMode;
}
/** A persisted roll: the deterministic record plus the small summary the history list needs. */
export interface RollSessionRecord {
  id: string;
  mode: RollMode;
  config: RollConfig;
  record: RollRecord;
  status: "active" | "over";
  summary: { t: number; beats: number; situationId: string; score: RollScore };
  /** Review evidence is written once, on the first review request. */
  reviewed?: boolean;
  createdAt: number;
  updatedAt: number;
}
export interface Store {
  version: 2;
  settings: Settings;
  mastery: Record<string, ItemMastery>;
  overlay: Overlay;
  proposals: DebriefProposal[];
  matlog: MatLogEntry[];
  spar: SparSession[];
  clips: Clip[];
  journey: JourneyState;
  rolls: RollSessionRecord[];
  activeRoll?: string;
  rollPrefs?: RollPrefs;
  today: TodayState;
}
