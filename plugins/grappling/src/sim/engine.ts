/**
 * Cerebral-roll engine: `createRoll` and `reviewRoll`.
 *
 * A beat is ~2.5 s of real time and both athletes act in it. The learner's authored option (or generic micro action)
 * is resolved against the micro state and the opponent's simultaneous policy choice. Hard needs gate, soft needs and
 * the state dials scale the odds, a countering tag flips the authored outcome to its failure branch, effects land,
 * the position changes, and every result carries concrete reasons.
 *
 * Determinism: one local mulberry32 stream per roll seeded from `config.seed`; every beat takes a snapshot including
 * the RNG state, so `rewind` and `record()` replay exactly. `whatIf` runs on a rebuilt copy and never touches the
 * committed run.
 *
 * The UI drives the beat clock. If `decisionSeconds` expires the UI submits `wait`; the engine never reads wall time.
 * A queued plan still runs on any `wait` (including a timeout wait); the UI should `setPlan([])` before a timeout
 * submission when it wants the "free beat for the opponent" behaviour. `record().choices` stores the RESOLVED choice
 * (a wait that ran a plan step is recorded as that option/micro), which is what makes replay exact.
 */
import type { Option, OptionKind, Outcome, OutcomeLabel, Situation, Threat, World } from "../rpg/types.ts";
import { indexWorld, pickWeighted, type WorldIndex } from "../rpg/engine.ts";
import { gradeBeats } from "../rpg/decide.ts";
import { RULESET_LABEL } from "../types.ts";
import type {
  ActionTag, BeatResult, BeatSubmission, BeatTransition, Body, Choice, ChoiceView, ControlKind, Effect, Force, MicroAction, MicroState, Need,
  OptionSim, PlanStep, ResolutionReason, RollConfig, RollScore, RollView, Side, SimAnnotations, ThreatSim,
} from "./types.ts";
import type { CreateRoll, Roll, RollRecord, RollReview } from "./api.ts";
import {
  applyEffects, buildSim, clamp01, cloneState, controlQuality, deriveOptionSim, deriveState, effectChanges, effectsSignature, microApplies,
  microPrimaryEffect, microSignature, microUseful, needSatisfied, submissionControl, tagForName,
} from "./defaults.ts";
import {
  chooseOpponent, opponentCandidates, opponentIntent, type FinishContext, type OpponentAction, type OpponentContext,
} from "./opponent.ts";
import { DEFENSE_NAME, thirdPersonName, toThirdPerson } from "./text.ts";
import { actionAllowed } from "./roles.ts";
import { activeSubmissionInState, defenceTagsFor, isFinishControl, isThreatDefence } from "./defense.ts";
import {
  addAdvantage, addPenalty, addPoints, awardForTransition, cloneScore, emptyScore, isGuardPull, isGuardPullName,
  moverOnTop, positionValue as hierarchyValue, scoringOpen, stanceOf,
} from "./score.ts";

const BEAT_SECONDS = 2.5;
const LEARNER_KG = 66;
/** Authored fatigue dials ("+0.06") are per-rep flavour, not a fraction of the round. */
const EFFECT_FATIGUE_SCALE = 0.01;
/** At most this many ranked actions in RollView.choices; the rest are noise once the role filter has run. */
const CHOICE_CAP = 12;
/**
 * How much better another action must be before the beat calls the chosen one weak. A small difference is two
 * acceptable expert lines; only a real gap (a pass vs a grip that holds, a finish vs a no-op) is a poor decision.
 */
const BETTER_MARGIN = 0.08;

/** The default early counters and late escapes used to give every staged finish a real defense. */
const EARLY_DEFENSES: Record<string, true> = {
  "posture-up": true, "strip-grip": true, "hand-fight": true, "frame-neck": true, "two-on-one": true,
  "two-on-one-choking-hand": true, "hide-arm": true, "hide-heel": true, "defend-neck": true, "tuck-chin": true,
  "base-out": true, "crossface": true,
};
const LATE_DEFENSES: Record<string, true> = {
  stack: true, "turn-away": true, "roll-away": true, bridge: true, shrimp: true, "stand-up": true, granby: true,
  "sit-out": true, "turn-in": true, "posture-up": true, "hide-arm": true, "hide-heel": true, "defend-neck": true,
  "two-on-one-choking-hand": true, "knee-shield": true, reguard: true,
};

/** Readable submission name from a tapped terminal ("Guillotine: you tap" → "Guillotine"). */
function finishNameFromTerminal(sit: Situation): string {
  const note = sit.terminal?.note ?? sit.id;
  return note
    .replace(/^Tap:\s*/i, "")
    .replace(/^Tapped:\s*/i, "")
    .replace(/:\s*you tap.*$/i, "")
    .trim();
}

/** Micro-action tag → graph principle ids, so a micro-only practice roll still produces mastery evidence. */
const PRINCIPLES_BY_TAG: Record<string, string[]> = {
  "posture-up": ["p.posture-base"], "posture-in-guard": ["p.posture-base"], "break-posture": ["p.posture-base", "p.head-position"],
  "strip-grip": ["p.grip-hierarchy"], "two-on-one": ["p.grip-hierarchy"], "two-on-one-choking-hand": ["p.grip-hierarchy"],
  "hand-fight": ["p.grip-hierarchy"], "collar-tie": ["p.grip-hierarchy", "p.head-position"],
  "pummel-underhook": ["p.underhook"], "inside-position": ["p.inside-space"],
  "frame-neck": ["p.frames"], "frame-hip": ["p.frames"], "frame-bicep": ["p.frames"],
  crossface: ["p.pressure", "p.head-position"], pressure: ["p.pressure"], "chest-pressure": ["p.pressure"],
  "mount-base": ["p.pressure", "p.weight-distribution"], "knee-on-belly": ["p.weight-distribution"], "hip-to-shoulder": ["p.pressure"],
  shrimp: ["p.hip-mobility"], bridge: ["p.hip-mobility"], "turn-in": ["p.hip-mobility"], "turn-away": ["p.hip-mobility"],
  "stand-up": ["p.hip-mobility"], "sit-out": ["p.hip-mobility"], granby: ["p.hip-mobility"], reguard: ["p.hip-mobility", "p.elbow-knee"],
  "elbow-knee": ["p.elbow-knee"], "knee-shield": ["p.knee-line", "p.frames"],
  "base-out": ["p.posture-base"], "switch-base": ["p.posture-base"], "cut-angle": ["p.angle"], "angle-off": ["p.angle"],
  circle: ["p.angle"], pull: ["p.kuzushi"], push: ["p.kuzushi"],
  "isolate-arm": ["p.isolate"], "pin-wrist": ["p.isolate"], "hide-arm": ["p.isolate"],
  "hide-heel": ["p.heel-line"], "heel-exposed": ["p.heel-line"], "leg-entanglement": ["p.heel-line"],
  "foot-on-hip": ["p.distance"], "foot-on-bicep": ["p.distance"],
  "pass-knee-slice": ["p.knee-line"], "pass-leg-drag": ["p.knee-line"], "pass-torreando": ["p.knee-line"],
  "pass-over-under": ["p.knee-line"], "pass-bodylock": ["p.knee-line"], stack: ["p.knee-line", "p.pressure"],
  "back-take": ["p.back-line"], "level-change": ["p.kuzushi"], "snap-down": ["p.head-position"], "front-headlock": ["p.head-position"],
  sprawl: ["p.posture-base"], whizzer: ["p.underhook"], "defend-neck": ["p.head-position"], "tuck-chin": ["p.head-position"],
  "sweep-hip-bump": ["p.kuzushi"], "sweep-scissor": ["p.kuzushi"], "sweep-butterfly": ["p.kuzushi"],
};

// ---- local RNG with snapshot/restore (deterministic replay and rewind) -------------------------------------------

interface RngState { a: number; draws: number }
class SimRng {
  private a: number;
  draws = 0;
  constructor(seed: number, state?: RngState) {
    if (state) {
      this.a = state.a;
      this.draws = state.draws;
      return;
    }
    this.a = seed | 0;
  }
  next(): number {
    this.draws++;
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  snapshot(): RngState {
    return { a: this.a, draws: this.draws };
  }
  restore(state: RngState): void {
    this.a = state.a;
    this.draws = state.draws;
  }
}

// ---- tables ------------------------------------------------------------------------------------------------------

/** Controls that can survive a position change when the destination state does not already list them. */
const CARRY: Record<string, true> = {
  "wrist-tie": true,
  "two-on-one": true,
  "collar-tie": true,
  underhook: true,
  overhook: true,
  whizzer: true,
  bodylock: true,
  "head-control": true,
  crossface: true,
  "frame-neck": true,
  "frame-hip": true,
  "frame-bicep": true,
  "inside-position": true,
  "arm-isolated": true,
  "kimura-grip": true,
  "hand-fight-neck": true,
};

/** Ties that make sense standing or on the ground; the rest need the same stance to carry. */
const GROUND_GENERIC: Record<string, true> = {
  underhook: true,
  overhook: true,
  whizzer: true,
  bodylock: true,
  "head-control": true,
  crossface: true,
  "frame-neck": true,
  "frame-hip": true,
  "frame-bicep": true,
  "inside-position": true,
  "arm-isolated": true,
  "kimura-grip": true,
};

const STOPWORDS: Record<string, true> = {
  the: true, and: true, your: true, their: true, with: true, from: true, that: true, this: true, into: true,
  over: true, under: true, onto: true, then: true, they: true, you: true, his: true, her: true, are: true,
  for: true, not: true, but: true, out: true, off: true,
};

const OPTION_GROUP: Record<OptionKind, ChoiceView["group"]> = {
  grip: "setup",
  frame: "setup",
  posture: "setup",
  "off-balance": "setup",
  takedown: "advance",
  throw: "advance",
  pass: "advance",
  sweep: "advance",
  transition: "advance",
  "back-take": "attack",
  submission: "attack",
  escape: "escape",
  retention: "defend",
  reset: "reset",
  wait: "reset",
};

/** How much a held control is worth on the position scale (per quality point). */
const POSITION_CONTROL: Record<string, number> = {
  underhook: 0.022,
  "collar-tie": 0.018,
  crossface: 0.015,
  seatbelt: 0.03,
  "back-hooks": 0.03,
  "mount-base": 0.04,
  "knee-on-belly": 0.025,
  "closed-guard": 0.018,
  "knee-shield": 0.014,
  "leg-entanglement": 0.02,
  "heel-exposed": 0.02,
  "front-headlock": 0.03,
  "kimura-grip": 0.02,
  "arm-isolated": 0.02,
  "body-triangle": 0.025,
  "turtle-ride": 0.015,
};

// ---- internal types ----------------------------------------------------------------------------------------------

interface Pending { side: Side; points: number; label: string; situationId: string }
interface Telegraph { tag: ActionTag; counteredBy: ActionTag[]; name: string; expiresBeat: number }

/**
 * A submission being worked by one side. `stage` counts the completed stage beats:
 * 0 = no entry yet, 1 = entry secured (lock quality 1), 2 = locked (quality 2). The next attempt is the
 * finishing beat. Starting from stage 0 every time a new submission begins is what guarantees at least three
 * beats (entry → locked → finish) even when the authored state already holds a lock control.
 */
interface ActiveFinish {
  by: Side;
  control: ControlKind;
  name: string;
  tag: ActionTag;
  stage: 0 | 1 | 2;
  early: ActionTag[];
  late: ActionTag[];
  /** The control prerequisites the finish still needs; the staged resolver wins one per successful stage. */
  needs: Need[];
  /** The tapped situation that ends the roll when this finish completes (threat target or caught terminal). */
  terminalTo?: string;
  optionId?: string;
  threatId?: string;
  /** The authored option/threat this finish came from, for the coherence audit. */
  source?: { kind: "option" | "threat"; id: string };
}

/** An authored way for a live submission to survive a position change. */
interface Continuation {
  terminalTo: string;
  option?: Option;
  threat?: Threat;
}

interface InternalChoice extends ChoiceView {
  option?: Option;
  optionSim?: OptionSim;
  micro?: MicroAction;
  valid: boolean;
  invalidWhy?: string;
  effort: number;
  forces: Force[];
  /** The authored success only holds the current situation; it buys time, it does not advance. */
  hold?: boolean;
}

interface NeedReport { hard: Need[]; soft: Need[]; satisfied: Need[]; deficit: number }

interface Snapshot {
  situationId: string;
  state: MicroState;
  score: RollScore;
  t: number;
  plan: PlanStep[];
  over: boolean;
  pending: Pending | null;
  lastOpponentTag: ActionTag | null;
  telegraph: Telegraph | null;
  finish: ActiveFinish | null;
  rng: RngState;
}

interface BeatOutcome {
  result: BeatResult["you"]["result"];
  label: OutcomeLabel | null;
  to: string | null;
  reasons: ResolutionReason[];
  effects: Effect[];
  /** The authored opponentAction of the chosen outcome, used to attribute a counter move's points. */
  opponentAction?: string;
}

// ---- small pure helpers ------------------------------------------------------------------------------------------

function emptyState(): MicroState {
  return { controls: [], you: emptyBody(), them: emptyBody() };
}

function emptyBody(): Body {
  return { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.3, mobility: 0.5, fatigue: 0, head: "neutral" };
}

/** Stable state signature used to catch a "success" that changed no control, dial, head or position. */
function stateSignature(state: MicroState): string {
  const controls = state.controls
    .map(control => `${control.by}:${control.kind}:${control.quality}`)
    .sort()
    .join("|");
  // Fatigue is deliberately excluded: a "success" whose only effect is spending energy changed nothing that the
  // learner can use, so it is a fake success, not a positional result.
  const body = (b: Body) => `${b.posture.toFixed(3)}:${b.base.toFixed(3)}:${b.square.toFixed(3)}:${b.pressure.toFixed(3)}:${b.mobility.toFixed(3)}:${b.head}`;
  return `${controls}#${body(state.you)}#${body(state.them)}`;
}

function clonePlan(plan: PlanStep[]): PlanStep[] {
  return plan.map(s => ({ choice: { ...s.choice }, ...(s.ifTheyDo ? { ifTheyDo: [...s.ifTheyDo] } : {}) }));
}

function sameChoice(a: Choice, b: Choice): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "wait" || b.kind === "wait") return a.kind === b.kind;
  return a.id === b.id;
}

function prettyTag(tag: string): string {
  return tag.replace(/-/g, " ");
}

/** The submission a control represents, for prose that must not say "the rotate the kimura". */
const LOCK_NOUN: Partial<Record<ControlKind, string>> = {
  "rnc-grip": "rear naked choke",
  "guillotine-grip": "guillotine",
  "triangle-lock": "triangle",
  "darce-grip": "d'arce",
  "anaconda-grip": "anaconda",
  "front-headlock": "front headlock",
  "armbar-fulcrum": "armbar",
  "kimura-grip": "kimura",
  "heel-exposed": "heel lock",
  "arm-isolated": "arm lock",
};

function lockNoun(control: ControlKind): string {
  return LOCK_NOUN[control] ?? prettyTag(control);
}

/**
 * Names that differ only by a possessive or article are the same button ("Stack their hips" / "Stack the hips",
 * "Pummel to the underhook" twice). The ranker keeps one, so the rail never shows a duplicate.
 */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 0 && word !== "the" && word !== "a" && word !== "an"
      && word !== "their" && word !== "your" && word !== "his" && word !== "her"
      && word !== "to" && word !== "and" && word !== "of")
    .join(" ");
}

function similarity(a: string, b: string): number {
  const words = (s: string) => {
    const set = new Set<string>();
    for (const w of s.toLowerCase().match(/[a-z0-9]+/g) ?? []) if (w.length > 2 && !STOPWORDS[w]) set.add(w);
    return set;
  };
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let inter = 0;
  for (const w of wa) if (wb.has(w)) inter++;
  return inter / (wa.size + wb.size - inter);
}

/** Authored outcome label -> the beat result it must report. A partial is still a partly landed action. */
function outcomeResult(label: OutcomeLabel): BeatResult["you"]["result"] {
  if (label === "success") return "success";
  if (label === "partial") return "partial";
  if (label === "countered" || label === "reversal") return "countered";
  return "failed";
}

/** Action kind implied by a threat/micro tag and name, for scoring. */
function kindFromTag(tag: string, name: string): OptionKind {
  const t = `${tag} ${name}`.toLowerCase();
  if (tag === "finish") return "submission";
  if (tag.startsWith("pass") || tag === "stack") return "pass";
  if (tag.startsWith("sweep")) return "sweep";
  if (tag === "back-take") return "back-take";
  if (tag === "level-change" || /takedown|shot|single leg|double leg/.test(t)) return "takedown";
  return "transition";
}

/**
 * Early counters and late escapes for one submission, seeded from its authored counters and failure prose.
 * Generic counters are filtered through the lock's defence family, so the opponent cannot "defend" an RNC with a
 * shrimp just because the generic late-escape list contains one.
 */
function defensePlan(counteredBy: ActionTag[], failureTexts: string[], control?: ControlKind): { early: ActionTag[]; late: ActionTag[] } {
  const authored = [
    ...counteredBy,
    ...failureTexts.map(text => tagForName(text, "")).filter(tag => tag.length > 0),
  ];
  const allowed = control ? new Set<string>(defenceTagsFor(control)) : null;
  const genericEarly = Object.keys(EARLY_DEFENSES).filter(tag => !allowed || allowed.has(tag));
  const genericLate = Object.keys(LATE_DEFENSES).filter(tag => !allowed || allowed.has(tag));
  const early = [...new Set([...authored.filter(tag => EARLY_DEFENSES[tag]), ...genericEarly])];
  const late = [...new Set([...authored.filter(tag => LATE_DEFENSES[tag]), ...genericLate])];
  return { early: early.slice(0, 6), late: late.slice(0, 6) };
}

// ---- the roll ----------------------------------------------------------------------------------------------------

class RollImpl implements Roll {
  private readonly world: World;
  private readonly ix: WorldIndex;
  private readonly sim: SimAnnotations;
  private readonly config: RollConfig;
  private readonly rng: SimRng;
  private readonly situationSim: Map<string, { state: MicroState }>;
  private readonly optionSim: Map<string, OptionSim>;
  private readonly threatSim: Map<string, ThreatSim>;
  private readonly baseStates: Map<string, MicroState>;

  private situationId: string;
  private state: MicroState;
  private score: RollScore;
  private t = 0;
  private beats: BeatResult[] = [];
  private choices: Choice[] = [];
  private forcedLog: (string | null)[] = [];
  private plan: PlanStep[] = [];
  private over = false;
  private pending: Pending | null = null;
  private lastOpponentTag: ActionTag | null = null;
  private telegraph: Telegraph | null = null;
  private finish: ActiveFinish | null = null;
  /** Submission stages advanced on the beat being resolved, for the beat record and the coherence audit. */
  private submissions: BeatSubmission[] = [];
  /** This beat's failed learner action was caught as a submission entry; do not also stage the opponent's move. */
  private caughtBeat = false;
  private history: Snapshot[] = [];
  private replaying = false;

  constructor(world: World, annotations: SimAnnotations, config: RollConfig, record?: RollRecord) {
    this.world = world;
    this.ix = indexWorld(world);
    this.sim = buildSim(world, annotations);
    this.config = record?.config ?? config;
    this.rng = new SimRng(this.config.seed);

    this.situationSim = new Map(this.sim.situations.map(s => [s.situationId, { state: s.state }]));
    this.optionSim = new Map(this.sim.options.map(o => [o.optionId, o]));
    this.threatSim = new Map(this.sim.threats.map(t => [t.threatId, t]));

    this.baseStates = new Map();
    for (const s of world.situations) {
      const authored = this.situationSim.get(s.id);
      this.baseStates.set(s.id, cloneState(authored ? authored.state : deriveState(s)));
    }

    const start = this.config.start && this.ix.sit.has(this.config.start) ? this.config.start : world.start;
    this.situationId = start;
    this.state = this.stateFor(start);
    this.score = emptyScore();
    const startSit = this.ix.sit.get(start);
    if (startSit?.terminal) this.over = startSit.terminal.kind !== "reset";
    this.plan = record ? clonePlan(record.plan) : [];
    this.history = [this.snapshot()];

    if (record) {
      this.replaying = true;
      for (let i = 0; i < record.choices.length; i++) {
        this.resolveBeat(record.choices[i]!, record.forced[i] ?? undefined);
      }
      this.replaying = false;
    }
  }

  // ---- public API -----------------------------------------------------------------------------------------------

  view(): RollView {
    const intent = this.opponentIntentFor(this.situationId, this.state);
    return {
      config: { ...this.config },
      t: this.t,
      situationId: this.situationId,
      state: cloneState(this.state),
      choices: this.over ? [] : this.internalChoices(this.situationId, this.state, intent.likely).map(c => {
        const { option: _option, optionSim: _optionSim, micro: _micro, valid: _valid, invalidWhy: _invalidWhy, effort: _effort, forces: _forces, ...view } = c;
        return view;
      }),
      opponentIntent: intent,
      plan: clonePlan(this.plan),
      beats: this.beats.map(b => ({ ...b, stateBefore: cloneState(b.stateBefore), stateAfter: cloneState(b.stateAfter) })),
      score: cloneScore(this.score),
      over: this.over,
    };
  }

  step(choice: Choice): BeatResult {
    if (this.over) return this.overBeat(choice);
    return this.resolveBeat(choice, undefined);
  }

  /** Non-contract seam for mirror tests: commit a beat with the opponent's top action forced by tag. */
  stepWithOpponent(choice: Choice, opponentTag: string): BeatResult {
    if (this.over) return this.overBeat(choice);
    return this.resolveBeat(choice, opponentTag);
  }

  setPlan(plan: PlanStep[]): void {
    this.plan = clonePlan(plan);
  }

  rewind(n = 1): void {
    const k = Math.max(0, Math.min(Math.floor(n), this.beats.length));
    if (!k) return;
    const target = this.beats.length - k;
    const snap = this.history[target];
    if (!snap) return;
    this.restore(snap);
    this.beats.length = target;
    this.choices.length = target;
    this.forcedLog.length = target;
    this.history.length = target + 1;
  }

  whatIf(choice: Choice, opponentTag: string): BeatResult {
    const temp = new RollImpl(this.world, this.sim, this.config);
    for (const c of this.choices) temp.step(c);
    temp.plan = clonePlan(this.plan);
    temp.telegraph = this.telegraph ? { ...this.telegraph, counteredBy: [...this.telegraph.counteredBy] } : null;
    return temp.resolveBeat(choice, opponentTag);
  }

  record(): RollRecord {
    return { config: { ...this.config }, choices: this.choices.map(c => ({ ...c })), plan: clonePlan(this.plan), forced: [...this.forcedLog] };
  }

  /** Extra, non-contract detail used by `reviewRoll`: graph mastery evidence for authored options and micros. */
  reviewEvidence(): { graphId: string; success: boolean }[] {
    const out = new Map<string, boolean>();
    const graded = gradeBeats(this.beats, {
      option: id => this.ix.option.get(id),
      situation: id => this.ix.sit.get(id),
    });
    for (const grade of graded.grades) {
      const b = this.beats[grade.beat];
      if (!b) continue;
      // Mastery records whether the choice was sound, not whether the dice happened to cooperate.
      const success = grade.rating >= 3;
      const choice = b.you.choice;
      if (choice.kind === "option") {
        const graphId = this.ix.option.get(choice.id)?.graphId;
        if (graphId) out.set(graphId, success);
        continue;
      }
      if (choice.kind !== "micro") continue;
      const tag = this.sim.micro.find(m => m.id === choice.id)?.tag ?? b.you.tag;
      const principles = PRINCIPLES_BY_TAG[tag];
      if (principles?.length) {
        for (const graphId of principles) out.set(graphId, success);
      } else {
        const positionId = this.ix.sit.get(b.fromSituation)?.positionId;
        if (positionId) out.set(positionId, success);
      }
    }
    return [...out].map(([graphId, success]) => ({ graphId, success }));
  }

  // ---- resolution -----------------------------------------------------------------------------------------------

  private resolveBeat(submitted: Choice, forcedTag?: string): BeatResult {
    const index = this.beats.length;
    const fromSituation = this.situationId;
    const stateBefore = cloneState(this.state);
    const startT = this.t;
    const reasons: ResolutionReason[] = [];
    this.caughtBeat = false;
    this.submissions = [];

    if (this.pending) {
      if (this.pending.situationId === this.situationId) {
        addPoints(this.score, this.pending.side, this.pending.points);
        reasons.push({
          side: this.pending.side,
          kind: "setup",
          text: `Three seconds: the ${this.pending.label} held, ${this.pending.points} points.`,
        });
      }
      this.pending = null;
      this.score.pending = null;
    }

    let effective = submitted;
    let planStep: PlanStep | null = null;
    if (submitted.kind === "wait" && !this.replaying) {
      planStep = this.takePlanStep(this.lastOpponentTag);
      if (planStep) effective = planStep.choice;
    }

    const youChoice = this.describeChoice(effective, fromSituation);
    const telegraphForRead = youChoice.optionSim && youChoice.optionSim.beats > 1
      ? { tag: youChoice.tag, counteredBy: youChoice.optionSim.counteredBy, name: youChoice.name }
      : this.telegraph && this.telegraph.expiresBeat >= index ? this.telegraph : undefined;

    const oppCtx = this.opponentContext(fromSituation, this.state, telegraphForRead, this.youFinishPreview(youChoice));
    const opp = forcedTag ? this.forcedOpponent(oppCtx, forcedTag) : chooseOpponent(oppCtx);

    // 1. Learner action.
    const youReasonStart = reasons.length;
    let youOutcome: BeatOutcome;
    if (youChoice.valid && youChoice.option && youChoice.optionSim) {
      youOutcome = this.resolveOption(youChoice.option, youChoice.optionSim, this.state, opp, reasons);
    } else if (youChoice.valid && youChoice.micro) {
      youOutcome = this.resolveMicro(youChoice.micro, this.state, opp, reasons);
    } else {
      youOutcome = { result: effective.kind === "wait" ? "none" : "failed", label: null, to: null, reasons, effects: [] };
      if (effective.kind !== "wait") {
        reasons.push({ side: "you", kind: "need", text: youChoice.invalidWhy ?? "That is not available from here." });
      } else if (planStep) {
        reasons.push({ side: "you", kind: "setup", text: "The plan step had no opening; you waited on it." });
      } else {
        reasons.push({ side: "you", kind: "chance", text: "You gave him the beat. Waiting is a real choice: he commits, you read it." });
      }
    }

    // A failed action whose authored outcome points straight at a tapped terminal is the opponent catching a
    // submission, not an instant tap. Convert it to the entry of the same staged finish.
    const tappedByFailure = youOutcome.to && youOutcome.result !== "success" ? this.ix.sit.get(youOutcome.to) : undefined;
    if (tappedByFailure?.terminal?.kind === "you-lose") {
      this.catchOpponentFinish(tappedByFailure, youChoice, reasons);
      youOutcome = { ...youOutcome, to: null };
    }

    // 2. The learner's effects land first, so a successful frame or grip change can blunt the opponent's action;
    //    his choice was already made, so this is still a simultaneous beat.
    const youReasonEnd = reasons.length;
    applyEffects(this.state, youOutcome.effects, { fatigueScale: EFFECT_FATIGUE_SCALE });
    const stateAfterYou = cloneState(this.state);
    // F10: a landed result that changed nothing in the state is a fake success. It cannot report as landed and it
    // cannot score; say so and let the grade treat it as the wasted beat it is.
    const learnerChanged = stateSignature(this.state) !== stateSignature(stateBefore);
    const learnerMoved = !!youOutcome.to && youOutcome.to !== fromSituation && this.ix.sit.has(youOutcome.to);
    const answersFinish = this.finish?.by === "them" && youOutcome.result === "success" && this.answersLiveFinish(youChoice, this.finish);
    if (!learnerChanged && !learnerMoved && !answersFinish && (youOutcome.result === "success" || youOutcome.result === "partial")) {
      reasons.unshift({ side: "you", kind: "setup", text: `No effect: ${youChoice.name} leaves the controls, posture and position exactly where they were.` });
      youOutcome = { ...youOutcome, result: "none", label: null, to: null, effects: [] };
    }
    const oppReasonStart = reasons.length;
    const oppOutcome = this.resolveOpponent(opp, this.state, youChoice, youOutcome, fromSituation, reasons);
    const oppReasonEnd = reasons.length;
    applyEffects(this.state, oppOutcome.effects, { fatigueScale: EFFECT_FATIGUE_SCALE });
    const oppEffort = opp.micro?.effort ?? opp.threatSim?.effort ?? 0.03;
    // A hard five-minute round is ~120 beats. Base + effort puts the final bell in the 0.5–0.8 band; the authored
    // per-rep fatigue dials are scaled down separately.
    this.state.you.fatigue = clamp01(this.state.you.fatigue + 0.003 + youChoice.effort * 0.0055);
    this.state.them.fatigue = clamp01(this.state.them.fatigue + 0.003 + oppEffort * 0.0055);

    // 4. Decide which move wins the beat. A beat has one position: two successful actions that point at
    //    different positions are mutually exclusive. Keep this beat's fatigue through any loser-effect rollback.
    const fatigueAfterBeat = { you: this.state.you.fatigue, them: this.state.them.fatigue };
    // Resolve one winner and tell the loser it was beaten to it.
    const youSuccess = youOutcome.result === "success" || youOutcome.result === "partial";
    const oppSuccess = oppOutcome.result === "success" || oppOutcome.result === "partial";
    const youMoves = youSuccess && !!youOutcome.to && youOutcome.to !== fromSituation && this.ix.sit.has(youOutcome.to);
    const oppMoves = oppSuccess && !!oppOutcome.to && oppOutcome.to !== fromSituation && this.ix.sit.has(oppOutcome.to);
    const sameDestination = youMoves && oppMoves && youOutcome.to === oppOutcome.to;
    let winner: Side | null = null;
    if (youMoves && oppMoves && !sameDestination) {
      winner = this.raceWinner(fromSituation, youOutcome, oppOutcome, youChoice, opp);
    } else if (oppMoves && !youMoves && youSuccess) {
      winner = "them";
    } else if (youMoves && !oppMoves && oppSuccess) {
      winner = "you";
    }
    let toSituation = fromSituation;
    let reportedTo = fromSituation;
    let transition: BeatTransition | undefined;
    let transitionSide: Side = "them";
    let transitionKind: BeatTransition["kind"] = "landed";
    let transitionLead = "";
    if (winner === "them" && oppOutcome.to) {
      const why = this.preemptWhy("them", fromSituation, stateBefore, youChoice, opp);
      reasons.splice(youReasonStart, youReasonEnd - youReasonStart);
      reasons.unshift({ side: "them", kind: "counter", text: `${why} You were too late with "${youChoice.name}".` });
      youOutcome = { ...youOutcome, result: "preempted", label: null, to: null, effects: [] };
      // His move owns the state; undo the learner's would-be effects before the position change.
      this.state = cloneState(stateBefore);
      applyEffects(this.state, oppOutcome.effects, { fatigueScale: EFFECT_FATIGUE_SCALE });
      this.state.you.fatigue = Math.max(this.state.you.fatigue, fatigueAfterBeat.you);
      this.state.them.fatigue = Math.max(this.state.them.fatigue, fatigueAfterBeat.them);
      toSituation = oppOutcome.to;
      transitionSide = "them";
      transitionKind = opp.threat ? "threat" : "landed";
      transitionLead = `"${opp.name}" lands`;
    } else if (winner === "you" && youOutcome.to) {
      const why = this.preemptWhy("you", fromSituation, stateBefore, youChoice, opp);
      reasons.splice(oppReasonStart, oppReasonEnd - oppReasonStart);
      reasons.unshift({ side: "you", kind: "counter", text: `${why} He was too late with "${opp.name}".` });
      oppOutcome.result = "preempted";
      this.state = cloneState(stateAfterYou);
      this.state.you.fatigue = Math.max(this.state.you.fatigue, fatigueAfterBeat.you);
      this.state.them.fatigue = Math.max(this.state.them.fatigue, fatigueAfterBeat.them);
      toSituation = youOutcome.to;
      transitionSide = "you";
      transitionKind = "landed";
      transitionLead = `Your "${youChoice.name}" lands`;
    } else if (oppMoves && oppOutcome.to) {
      toSituation = oppOutcome.to;
      if (!sameDestination) reasons.push({ side: "them", kind: "counter", text: `He got there first — "${opp.name}" — and your "${youChoice.name}" was a beat late.` });
      transitionSide = "them";
      transitionKind = opp.threat ? "threat" : "landed";
      transitionLead = `"${opp.name}" lands`;
    } else if (youOutcome.to) {
      toSituation = youOutcome.to;
      transitionSide = "you";
      transitionKind = youSuccess ? "landed" : "failure";
      transitionLead = youSuccess
        ? `Your "${youChoice.name}" lands`
        : `Your "${youChoice.name}" fails${youOutcome.opponentAction ? `: ${lowerFirst(withoutStop(youOutcome.opponentAction))}` : ""}`;
    }
    if (toSituation !== fromSituation) {
      const destSit = this.ix.sit.get(toSituation);
      if (!destSit) {
        reasons.push({ side: "you", kind: "chance", text: "The authored outcome points at a situation that is not written yet; you stay where you are." });
        toSituation = fromSituation;
      } else if (!transitionLead) {
        // B: with neither side landing and no defined failure outcome, the position must not drift.
        reasons.push({ side: "you", kind: "chance", text: "The position does not change: nothing on this beat produced a new situation." });
        toSituation = fromSituation;
      } else {
        const place = destSit.terminal ? `the round ends in "${destSit.name}"` : `you are now in "${destSit.name}"`;
        const text = `${transitionLead}: ${place}.`;
        reasons.push({ side: transitionSide, kind: transitionKind === "failure" ? "chance" : "setup", text });
        transition = { side: transitionSide, kind: transitionKind, text };
        this.moveTo(toSituation, this.state);
        reportedTo = toSituation;
        this.revalidateFinishAfterMove(toSituation, reasons);
      }
    }
    this.reconcileFinish();

    // 5. Scoring and stabilization.
    this.scoreBeat(youChoice, opp, youOutcome, oppOutcome, fromSituation, this.situationId, startT, reasons);

    // 6. Terminal and clock.
    let terminal: BeatResult["terminal"];
    const destSit = this.ix.sit.get(this.situationId);
    if (destSit?.terminal) {
      // Report the terminal situation on this beat even when a reset immediately repositions the next beat to
      // the world start. Replays and reviews need to see WHERE the round ended, not where it restarted.
      reportedTo = destSit.id;
      if (destSit.terminal.kind === "reset") {
        reasons.push({ side: "you", kind: "setup", text: destSit.terminal.note });
        this.moveTo(this.world.start, this.state);
        this.finish = null;
        terminal = { kind: "reset", note: destSit.terminal.note };
      } else {
        this.over = true;
        this.finish = null;
        terminal = { kind: destSit.terminal.kind, note: destSit.terminal.note };
        reasons.push({ side: destSit.terminal.kind === "you-win" ? "you" : "them", kind: "chance", text: destSit.terminal.note });
      }
    }

    this.t = Math.round((this.t + BEAT_SECONDS) * 10) / 10;
    if (!this.over && this.config.roundSeconds > 0 && this.t >= this.config.roundSeconds) {
      this.t = this.config.roundSeconds;
      this.over = true;
      const note = `Time. ${this.config.roundSeconds} s elapsed; the round is decided on the score.`;
      terminal = { kind: "reset", note };
      reasons.push({ side: "you", kind: "chance", text: note });
    }

    this.lastOpponentTag = opp.tag;
    if (youChoice.optionSim && youChoice.optionSim.beats > 1) {
      this.telegraph = {
        tag: youChoice.tag,
        counteredBy: youChoice.optionSim.counteredBy,
        name: youChoice.name,
        expiresBeat: index + youChoice.optionSim.beats - 1,
      };
    } else if (this.telegraph && this.telegraph.expiresBeat < index) {
      this.telegraph = null;
    }

    const better = this.betterChoice(fromSituation, stateBefore, effective, youChoice, oppCtx);
    const beat: BeatResult = {
      index,
      t: startT,
      you: { choice: effective, name: youChoice.name, tag: youChoice.tag, result: youOutcome.result },
      them: { name: opp.name, tag: opp.tag, result: oppOutcome.result, intent: opp.intent },
      fromSituation,
      toSituation: reportedTo,
      stateBefore,
      stateAfter: cloneState(this.state),
      forces: [...youChoice.forces, ...opp.forces],
      reasons,
      ...(this.submissions.length ? { submissions: this.submissions.map(s => ({ ...s })) } : {}),
      ...(transition ? { transition } : {}),
      ...(better ? { better } : {}),
      score: cloneScore(this.score),
      ...(terminal ? { terminal } : {}),
    };

    this.beats.push(beat);
    this.choices.push(effective);
    this.forcedLog.push(forcedTag ?? null);
    this.history.push(this.snapshot());
    return beat;
  }

  private overBeat(choice: Choice): BeatResult {
    return {
      index: this.beats.length,
      t: this.t,
      you: { choice, name: "Round over", tag: "none", result: "none" },
      them: { name: "Round over", tag: "none", result: "none", intent: "The round is over." },
      fromSituation: this.situationId,
      toSituation: this.situationId,
      stateBefore: cloneState(this.state),
      stateAfter: cloneState(this.state),
      forces: [],
      reasons: [{ side: "you", kind: "chance", text: "The round is over. Rewind in practice or start a new roll." }],
      score: cloneScore(this.score),
      terminal: { kind: "reset", note: "The round is over." },
    };
  }

  // ---- learner action ---------------------------------------------------------------------------------------------

  private describeChoice(choice: Choice, situationId: string): InternalChoice {
    if (choice.kind === "wait") {
      return { choice, name: "Wait", tag: "wait", group: "reset", odds: 0.5, missing: [], cue: "Give him the beat and read the commit.", valid: true, effort: 0, forces: [] };
    }
    if (choice.kind === "micro") {
      const micro = this.sim.micro.find(m => m.id === choice.id);
      const sit = this.ix.sit.get(situationId);
      if (!micro || (micro.by !== "you" && micro.by !== "both") || !sit || !microApplies(micro, sit)
        || !actionAllowed({ tag: micro.tag, name: micro.name }, sit.positionId, "you")) {
        return {
          choice, name: micro?.name ?? "Unknown setup", tag: micro?.tag ?? "none", group: "setup", odds: 0.02, missing: [], cue: "",
          valid: false, invalidWhy: "That setup does not apply to your role in this position.", effort: 0, forces: [],
        };
      }
      const report = this.needsReport(this.state, micro.needs);
      return {
        choice,
        name: micro.name,
        tag: micro.tag,
        group: micro.tag === "stand-up" || micro.tag === "shrimp" || micro.tag === "bridge" ? "escape" : micro.tag === "pressure" ? "advance" : "setup",
        odds: this.microOdds(micro, this.state),
        missing: this.missingFrom(report),
        cue: micro.cue,
        micro,
        valid: true,
        effort: micro.effort,
        forces: micro.forces,
      };
    }
    const option = this.ix.option.get(choice.id);
    const from = option ? this.ix.sit.get(option.from) : undefined;
    const optionSim = option ? this.optionSim.get(option.id) ?? deriveOptionSim(option, { ...(from ? { situation: from } : {}) }) : undefined;
    if (!option || !optionSim || !from || option.from !== situationId || option.outcomes.length === 0) {
      return {
        choice,
        name: option?.name ?? "Unknown option",
        tag: optionSim?.tag ?? "none",
        group: option ? OPTION_GROUP[option.kind] : "setup",
        odds: 0.02,
        missing: [],
        cue: "",
        valid: false,
        invalidWhy: option && option.from !== situationId ? "That option belongs to a different situation." : "That option is not available from here.",
        effort: 0,
        forces: optionSim?.forces ?? [],
      };
    }
    if (!actionAllowed({ kind: option.kind, tag: optionSim.tag, name: option.name }, from.positionId, "you")) {
      return {
        choice,
        name: option.name,
        tag: optionSim.tag,
        group: OPTION_GROUP[option.kind],
        odds: 0,
        missing: [],
        cue: "",
        valid: false,
        invalidWhy: "That action belongs to the other role in this position.",
        effort: 0,
        forces: optionSim.forces,
      };
    }
    const illegal = option.legality?.[this.config.ruleset] === "illegal";
    const report = this.needsReport(this.state, optionSim.needs);
    const finish = !illegal && this.isFinishOption(option, optionSim) ? this.finishChoiceInfo(option, optionSim, this.state, []) : null;
    return {
      choice,
      name: option.name,
      tag: optionSim.tag,
      group: OPTION_GROUP[option.kind],
      odds: illegal ? 0 : finish ? finish.odds : this.optionOdds(option, optionSim, this.state, [], option.kind),
      missing: this.missingFrom(report),
      cue: finish ? finish.cue : option.steps[0] ?? option.rationale,
      option,
      optionSim,
      valid: !illegal,
      invalidWhy: illegal ? `Not legal under ${RULESET_LABEL[this.config.ruleset]}.` : undefined,
      effort: optionSim.effort,
      forces: optionSim.forces,
    };
  }

  private resolveOption(option: Option, sim: OptionSim, state: MicroState, opp: OpponentAction, reasons: ResolutionReason[]): BeatOutcome {
    const report = this.needsReport(state, sim.needs);
    const illegal = option.legality?.[this.config.ruleset] === "illegal";
    if (illegal) {
      reasons.push({ side: "you", kind: "need", text: `${option.name} is not legal under ${RULESET_LABEL[this.config.ruleset]}; he does not have to defend it.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    if (option.legality?.[this.config.ruleset] === "check") {
      reasons.push({ side: "you", kind: "chance", text: `Legality is a judgement call under ${RULESET_LABEL[this.config.ruleset]}; the referee may stop it.` });
    }
    if (this.isFinishOption(option, sim)) return this.resolveFinishOption(option, sim, state, opp, reasons);
    if (report.hard.length > 0) {
      reasons.push(...this.needReasons(report.hard, state, "hard"));
      reasons.push(...this.needReasons(report.soft, state, "soft"));
      const failure = this.pickFailureOutcome(option, opp);
      if (failure) {
        reasons.push({ side: "them", kind: "chance", text: failure.outcome.opponentAction });
        return {
          result: outcomeResult(failure.outcome.label),
          label: failure.outcome.label,
          to: failure.outcome.to,
          reasons,
          effects: sim.failEffects ?? [],
          opponentAction: failure.outcome.opponentAction,
        };
      }
      return { result: "failed", label: null, to: null, reasons, effects: sim.failEffects ?? [] };
    }
    if (sim.counteredBy.includes(opp.tag)) {
      reasons.push({ side: "them", kind: "counter", text: `He had the counter — "${opp.name}" — for your "${option.name}".` });
      const failure = this.pickFailureOutcome(option, opp);
      if (failure) {
        reasons.push({ side: "them", kind: "chance", text: failure.outcome.opponentAction });
        return {
          result: outcomeResult(failure.outcome.label),
          label: failure.outcome.label,
          to: failure.outcome.to,
          reasons,
          effects: sim.failEffects ?? [],
          opponentAction: failure.outcome.opponentAction,
        };
      }
      return { result: "countered", label: null, to: null, reasons, effects: sim.failEffects ?? [] };
    }

    if (report.soft.length > 0) reasons.push(...this.needReasons(report.soft, state, "soft"));
    const factor = this.learnerFactor(state, option.kind, report);
    this.factorReasons(state, option.kind, reasons);
    const weights = this.optionWeights(option.outcomes, factor);
    const idx = pickWeighted(weights, this.rng);
    const outcome = option.outcomes[idx] ?? option.outcomes[0];
    if (!outcome) return { result: "failed", label: null, to: null, reasons, effects: sim.failEffects ?? [] };
    if (outcome.note) reasons.push({ side: "you", kind: "setup", text: outcome.note });
    if (outcome.label === "success" || outcome.label === "partial") {
      reasons.push({ side: "them", kind: "chance", text: outcome.opponentAction });
      return {
        result: outcome.label === "success" ? "success" : "partial",
        label: outcome.label,
        to: outcome.to,
        reasons,
        effects: sim.effects,
        opponentAction: outcome.opponentAction,
      };
    }
    reasons.push({ side: "them", kind: "chance", text: outcome.opponentAction });
    return {
      result: outcomeResult(outcome.label),
      label: outcome.label,
      to: outcome.to,
      reasons,
      effects: sim.failEffects ?? [],
      opponentAction: outcome.opponentAction,
    };
  }

  private resolveMicro(micro: MicroAction, state: MicroState, opp: OpponentAction, reasons: ResolutionReason[]): BeatOutcome {
    const report = this.needsReport(state, micro.needs);
    if (report.hard.length) {
      reasons.push(...this.needReasons(report.hard, state, "hard"));
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    if (micro.counteredBy.includes(opp.tag)) {
      reasons.push({ side: "them", kind: "counter", text: `He had the counter — "${opp.name}" — for your "${micro.name}".` });
      return { result: "countered", label: null, to: null, reasons, effects: [] };
    }
    if (!microUseful(micro, state)) {
      reasons.push({ side: "you", kind: "setup", text: `${micro.name}: no effect — the control or posture it changes is already where this action would put it.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    const p = this.microChance(micro, state, "you");
    if (this.rng.next() < p) {
      reasons.push({ side: "you", kind: "setup", text: `${micro.name} lands: ${micro.cue}` });
      return { result: "success", label: null, to: null, reasons, effects: micro.effects };
    }
    reasons.push({ side: "you", kind: "chance", text: `${micro.name} does not take; he keeps his hands where they were.` });
    return { result: "failed", label: null, to: null, reasons, effects: [] };
  }

  // ---- staged submissions ----------------------------------------------------------------------------------------

  private isFinishOption(option: Option, _sim: OptionSim): boolean {
    // A staged finish is an action that can END the roll. Submission-labelled options whose success only improves
    // the position (e.g. a transition to an angle) resolve normally; the tap itself is what needs entry and lock.
    return option.outcomes.some(outcome =>
      (outcome.label === "success" || outcome.label === "partial")
      && (this.ix.sit.get(outcome.to)?.terminal?.kind === "you-win" || /\.tap-/.test(outcome.to)));
  }

  /** Does this action answer the live submission (authored answer or a lock-family defence)? */
  private answersLiveFinish(choice: InternalChoice, active: ActiveFinish): boolean {
    if (choice.option && active.threatId) {
      const threat = this.ix.threat.get(active.threatId);
      if (threat?.answers.includes(choice.option.id)) return true;
    }
    return false;
  }

  private isFinishThreat(threat: { to: string; name: string }): boolean {
    return this.ix.sit.get(threat.to)?.terminal?.kind === "you-lose" || /\.tapped-/.test(threat.to);
  }

  /** A terminal of the expected kind, authored or by the `tap-`/`tapped-` naming convention. */
  private isTapTarget(id: string, kind: "you-win" | "you-lose"): boolean {
    const sit = this.ix.sit.get(id);
    if (sit?.terminal?.kind === kind) return true;
    return kind === "you-win" ? /\.tap-/.test(id) : /\.tapped-/.test(id);
  }

  /** Start or continue the staged finish for one side. A new submission always begins at stage 0 (entry). */
  private ensureFinish(by: Side, name: string, tag: ActionTag, optionId?: string, threatId?: string, sim?: OptionSim, needs: Need[] = [], terminalTo?: string, source?: { kind: "option" | "threat"; id: string }): ActiveFinish {
    const control = submissionControl(name, tag) ?? "arm-isolated";
    const same = this.finish
      && this.finish.by === by
      && this.finish.control === control
      && (optionId ? this.finish.optionId === optionId : this.finish.threatId === threatId);
    if (same && this.finish) return this.finish;
    const failureTexts = by === "you" && optionId
      ? (this.ix.option.get(optionId)?.outcomes ?? []).filter(o => o.label !== "success" && o.label !== "partial").map(o => o.opponentAction)
      : [];
    const plan = defensePlan(sim?.counteredBy ?? [], failureTexts, control);
    this.finish = {
      by, control, name, tag, stage: 0,
      early: plan.early,
      late: plan.late,
      needs: [...needs],
      ...(terminalTo ? { terminalTo } : {}),
      ...(optionId ? { optionId } : {}),
      ...(threatId ? { threatId } : {}),
      ...(source ? { source } : {}),
    };
    return this.finish;
  }

  private finishContext(override: ActiveFinish | null | undefined = undefined): FinishContext | undefined {
    const active = override === undefined ? this.finish : override;
    if (active) {
      return {
        by: active.by,
        control: active.control,
        name: active.name,
        tag: active.tag,
        stage: (active.stage + 1) as 1 | 2 | 3,
        early: [...active.early],
        late: [...active.late],
        ...(active.terminalTo ? { terminalTo: active.terminalTo } : {}),
        ...(active.optionId ? { optionId: active.optionId } : {}),
        ...(active.threatId ? { threatId: active.threatId } : {}),
      };
    }
    // A scripted lock state (an authored situation that starts with a submission control) still needs a readout
    // and a defense. Infer the stage from the held control instead of inventing an attack.
    const locks: ControlKind[] = ["triangle-lock", "armbar-fulcrum", "kimura-grip", "guillotine-grip", "rnc-grip", "darce-grip", "anaconda-grip", "heel-exposed", "front-headlock"];
    for (const by of ["you", "them"] as const) {
      for (const control of locks) {
        const q = controlQuality(this.state, by, control);
        if (q < 1) continue;
        const plan = defensePlan([], [], control);
        return {
          by, control, name: DEFENSE_NAME[control] ?? prettyTag(control), tag: control,
          stage: q >= 2 ? 3 : 2,
          early: plan.early, late: plan.late,
        };
      }
    }
    return undefined;
  }

  private defenseFor(finish: ActiveFinish, opp: OpponentAction): ActionTag | null {
    const tags = finish.stage >= 2 ? finish.late : finish.early;
    return tags.includes(opp.tag) ? opp.tag : null;
  }

  private setFinishControl(state: MicroState, by: Side, control: ControlKind, quality: 1 | 2 | 3): void {
    const existing = state.controls.find(c => c.by === by && c.kind === control);
    if (existing) existing.quality = quality;
    else state.controls.push({ by, kind: control, quality });
  }

  /** On a successful stage, win one missing grip prerequisite as part of the entry/lock (not the finish lock itself). */
  private gainPrerequisite(state: MicroState, needs: Need[], by: Side, finishControl: ControlKind): ControlKind | null {
    for (const need of needs) {
      if (need.kind !== "control" || need.by !== by || need.control === finishControl) continue;
      if (needSatisfied(state, need)) continue;
      this.setFinishControl(state, by, need.control, need.minQuality ?? 2);
      return need.control;
    }
    return null;
  }

  private reconcileFinish(): void {
    if (!this.finish) return;
    if (controlQuality(this.state, this.finish.by, this.finish.control) <= 0) this.finish = null;
  }

  /** Record one staged advance so the beat record shows what was worked, not only how the position moved. */
  private logSubmission(by: Side, active: ActiveFinish, stage: BeatSubmission["stage"], terminalTo?: string): void {
    this.submissions.push({
      by,
      name: active.name,
      control: active.control,
      stage,
      ...(active.source ? { source: { ...active.source } } : {}),
      ...(terminalTo ? { terminalTo } : {}),
    });
  }

  private finishPrereqsMissing(state: MicroState, active: ActiveFinish): number {
    return active.needs
      .filter(need => !(need.kind === "control" && need.control === active.control) && !needSatisfied(state, need))
      .length;
  }

  /** How well the defender reads the stage; a beginner defends a staged finish worse than an advanced one. */
  private defenseWeight(active: ActiveFinish): number {
    if (active.by === "them") return 1;
    return this.config.level === "beginner" ? 0.55 : this.config.level === "advanced" ? 1.25 : 1;
  }

  private finishProgressChance(state: MicroState, report: NeedReport, active: ActiveFinish, defenseP = 0, successShare = 1): number {
    const base = active.stage === 0 ? 0.28 : 0.26;
    let f = this.sideFactor(state, active.by, "submission", report);
    if (active.by === "them") {
      const missing = this.finishPrereqsMissing(state, active);
      if (missing > 0) f *= 0.15;
    }
    f *= 0.6 + 0.8 * successShare;
    f *= 1 - 0.55 * clamp01(defenseP * this.defenseWeight(active));
    return Math.max(0.08, Math.min(0.88, base * f));
  }

  private finishChance(state: MicroState, report: NeedReport, active: ActiveFinish, defenseP = 0): number {
    const base = 0.14;
    let f = this.sideFactor(state, active.by, "submission", report);
    if (active.by === "them") {
      const missing = this.finishPrereqsMissing(state, active);
      if (missing > 0) f *= 0.15;
    }
    f *= 1 - 0.85 * clamp01(defenseP * this.defenseWeight(active));
    return Math.max(0.001, Math.min(0.82, base * f));
  }

  private resolveFinishOption(option: Option, sim: OptionSim, state: MicroState, opp: OpponentAction, reasons: ResolutionReason[]): BeatOutcome {
    const report = this.needsReport(state, sim.needs);
    if (report.hard.length > 0) {
      reasons.push(...this.needReasons(report.hard, state, "hard"));
      const failure = this.pickFailureOutcome(option, opp);
      this.finish = null;
      if (failure) {
        reasons.push({ side: "them", kind: "chance", text: failure.outcome.opponentAction });
        return {
          result: outcomeResult(failure.outcome.label),
          label: failure.outcome.label,
          to: failure.outcome.to,
          reasons,
          effects: sim.failEffects ?? [],
          opponentAction: failure.outcome.opponentAction,
        };
      }
      return { result: "failed", label: null, to: null, reasons, effects: sim.failEffects ?? [] };
    }
    const terminalSuccess = option.outcomes.find(o => o.label === "success" && this.ix.sit.get(o.to)?.terminal?.kind === "you-win");
    const active = this.ensureFinish("you", option.name, sim.tag, option.id, undefined, sim, sim.needs, terminalSuccess?.to, { kind: "option", id: option.id });
    const defense = this.defenseFor(active, opp);
    if (active.stage < 2) {
      const totalWeight = option.outcomes.reduce((s, o) => s + Math.max(0, o.weight), 0) || 1;
      const successShare = option.outcomes.reduce((s, o) => s + (o.label === "success" ? Math.max(0, o.weight) : 0), 0) / totalWeight;
      const p = this.finishProgressChance(state, report, active, defense ? 1 : 0, successShare);
      if (this.rng.next() < p) {
        active.stage = (active.stage + 1) as 1 | 2;
        this.setFinishControl(state, "you", active.control, active.stage === 1 ? 1 : 2);
        this.logSubmission("you", active, active.stage === 1 ? "entry" : "lock");
        const gained = this.gainPrerequisite(state, sim.needs, "you", active.control);
        const stageText = active.stage === 1
          ? `Entry: you secure the ${prettyTag(active.control)} at quality 1. He is still fighting the lock.`
          : `Locked: the ${prettyTag(active.control)} is at quality 2 and your angle is set. Next beat you can finish.`;
        reasons.push({ side: "you", kind: "setup", text: stageText });
        if (gained) reasons.push({ side: "you", kind: "setup", text: `You also win the ${prettyTag(gained)} the finish needs.` });
        if (defense) reasons.push({ side: "them", kind: "counter", text: `He is defending with ${DEFENSE_NAME[defense] ?? prettyTag(defense)}; it costs you.` });
        const effects = sim.effects.filter(e => !(e.kind === "gain" && e.by === "you" && e.control === active.control));
        return { result: "partial", label: null, to: null, reasons, effects };
      }
      reasons.push({ side: "them", kind: "counter", text: defense ? `His ${DEFENSE_NAME[defense] ?? prettyTag(defense)} beats this ${prettyTag(active.control)} attempt.` : `You cannot get the ${prettyTag(active.control)} set; he keeps his elbows in and his weight off the line.` });
      reasons.push({ side: "you", kind: "setup", text: `You keep the position and the ${prettyTag(active.control)} work; re-attempt when the angle is better.` });
      // A failed entry/lock beat is not an escape: stay in the authored position and try again. Only the finish
      // beat's escape returns to the authored failure outcome.
      return { result: "failed", label: null, to: null, reasons, effects: sim.failEffects ?? [] };
    }
    const pFinish = this.finishChance(state, report, active, defense ? 1 : 0);
    if (this.rng.next() < pFinish) {
      const success = option.outcomes.find(o => o.label === "success" && (this.ix.sit.get(o.to)?.terminal?.kind === "you-win" || /\.tap-/.test(o.to)))
        ?? option.outcomes.find(o => o.label === "success");
      if (success) {
        this.logSubmission("you", active, "finish", success.to);
        this.finish = null;
        reasons.push({ side: "you", kind: "setup", text: `The ${prettyTag(active.control)} is finished: he taps.` });
        if (success.opponentAction) reasons.push({ side: "them", kind: "chance", text: success.opponentAction });
        return {
          result: "success",
          label: "success",
          to: success.to,
          reasons,
          effects: sim.effects,
          opponentAction: success.opponentAction,
        };
      }
    }
    reasons.push({ side: "them", kind: "counter", text: defense ? `He escapes the ${prettyTag(active.control)} with ${DEFENSE_NAME[defense] ?? prettyTag(defense)}.` : `He slips the ${prettyTag(active.control)} before it closes.` });
    this.finish = null;
    const escape = this.pickFailureOutcome(option, opp);
    if (escape) {
      reasons.push({ side: "them", kind: "chance", text: escape.outcome.opponentAction });
      return {
        result: outcomeResult(escape.outcome.label),
        label: escape.outcome.label,
        to: escape.outcome.to,
        reasons,
        effects: [...sim.failEffects ?? [], { kind: "lose", by: "you", control: active.control }],
        opponentAction: escape.outcome.opponentAction,
      };
    }
    return { result: "failed", label: null, to: null, reasons, effects: [...sim.failEffects ?? [], { kind: "lose", by: "you", control: active.control }] };
  }

  private resolveThreatFinish(threat: { id: string; name: string; to: string; tell: string; answers: string[] }, sim: ThreatSim | undefined, state: MicroState, youChoice: InternalChoice, youOutcome: BeatOutcome, reasons: ResolutionReason[]): BeatOutcome {
    const control = submissionControl(threat.name, sim?.tag ?? "") ?? "arm-isolated";
    const authoredThreat = !threat.id.startsWith("finish.");
    const sameControl = this.finish?.by === "them" && this.finish.control === control ? this.finish : null;
    const active = sameControl ?? this.ensureFinish("them", threat.name, sim?.tag ?? "finish", undefined, threat.id, undefined, sim?.needs ?? [], threat.to,
      authoredThreat ? { kind: "threat", id: threat.id } : undefined);
    if (sameControl && authoredThreat) {
      sameControl.source = { kind: "threat", id: threat.id };
      if (this.isTapTarget(threat.to, "you-lose")) sameControl.terminalTo = threat.to;
    }
    const report = this.needsReport(state, sim?.needs ?? []);
    const answers = (youChoice.option && threat.answers.includes(youChoice.option.id))
      || (sim?.counteredBy.includes(youChoice.tag) ?? false)
      || isThreatDefence(youChoice.tag, control);
    const defended = (youOutcome.result === "success" || youOutcome.result === "partial") && answers;
    const defense = defended ? youChoice.tag : null;
    // A real attempt on the correct grip slows the finish even when it does not fully strip it this beat.
    const defenseP = answers ? (defended ? 1 : 0.5) : 0;
    if (active.stage < 2) {
      const p = this.finishProgressChance(state, report, active, defenseP);
      if (this.rng.next() < p) {
        active.stage = (active.stage + 1) as 1 | 2;
        const gained = this.gainPrerequisite(state, sim?.needs ?? [], "them", control);
        this.setFinishControl(state, "them", control, active.stage === 1 ? 1 : 2);
        this.logSubmission("them", active, active.stage === 1 ? "entry" : "lock");
        reasons.push({
          side: "them",
          kind: "setup",
          text: active.stage === 1
            ? `He secures the ${prettyTag(control)}: ${toThirdPerson(threat.tell || "the lock is on")}`
            : `The ${prettyTag(control)} is locked. You have one beat to escape before he finishes.`,
        });
        if (gained) reasons.push({ side: "them", kind: "setup", text: `He also wins the ${prettyTag(gained)} the finish needs.` });
        return { result: "partial", label: null, to: null, reasons, effects: [] };
      }
      reasons.push({ side: "you", kind: "counter", text: defense ? `Your ${youChoice.name} strips the ${prettyTag(control)} entry.` : `He cannot close the ${prettyTag(control)}; his angle is gone.` });
      if (defended) {
        const q = controlQuality(state, "them", control);
        if (q > 0) this.setFinishControl(state, "them", control, q > 1 ? ((q - 1) as 1 | 2) : 1);
        if (controlQuality(state, "them", control) <= 1 && active.stage === 0) this.finish = null;
      }
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    const pFinish = this.finishChance(state, report, active, defenseP);
    if (defended && youOutcome.result === "success") {
      // The learner ran the authored answer to this finish cleanly: the lock comes off the line, not a
      // coin-flip tap through a correct defence. Drop a stage and make him re-secure the angle.
      const quality = controlQuality(state, "them", control);
      if (quality > 1) {
        this.setFinishControl(state, "them", control, (quality - 1) as 1 | 2);
        active.stage = 1;
        reasons.push({ side: "you", kind: "counter", text: `Your ${youChoice.name} breaks the angle: the ${prettyTag(control)} drops to quality ${quality - 1}.` });
      } else {
        state.controls = state.controls.filter(c => !(c.by === "them" && c.kind === control));
        this.finish = null;
        reasons.push({ side: "you", kind: "counter", text: `Your ${youChoice.name} strips the ${prettyTag(control)}.` });
      }
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    if (this.rng.next() < pFinish) {
      this.logSubmission("them", active, "finish", threat.to);
      this.finish = null;
      reasons.push({ side: "them", kind: "setup", text: `The ${prettyTag(control)} finishes: you tap.` });
      return { result: "success", label: "success", to: threat.to, reasons, effects: [] };
    }
    reasons.push({ side: "you", kind: "counter", text: defense ? `Your ${youChoice.name} breaks the ${prettyTag(control)}.` : `You survive the ${prettyTag(control)}; his legs slip off.` });
    this.finish = null;
    state.controls = state.controls.filter(c => !(c.by === "them" && c.kind === control));
    return { result: "failed", label: null, to: null, reasons, effects: [] };
  }

  /**
   * A failed action can hand the opponent a submission: "you roll the wrong way and he catches the guillotine".
   * Rather than jump to `tapped-*`, secure the entry this beat and let the normal staged finish run from there.
   */
  private catchOpponentFinish(tapped: Situation, youChoice: InternalChoice, reasons: ResolutionReason[]): void {
    const name = finishNameFromTerminal(tapped);
    const control = submissionControl(`${name} ${tapped.id}`, "") ?? "arm-isolated";
    let active = this.finish?.by === "them" && this.finish.control === control ? this.finish : null;
    if (active) {
      active.terminalTo = tapped.id;
    } else {
      active = this.ensureFinish("them", name, "finish", undefined, `finish.${tapped.id}`, undefined, [], tapped.id,
        youChoice.choice.kind === "option" ? { kind: "option", id: youChoice.choice.id } : undefined);
    }
    if (youChoice.choice.kind === "option") active.source = { kind: "option", id: youChoice.choice.id };
    const previousStage = active.stage;
    active.stage = Math.max(active.stage, 1) as 1 | 2;
    this.setFinishControl(this.state, "them", control, active.stage >= 2 ? 2 : 1);
    if (active.stage > previousStage) this.logSubmission("them", active, active.stage === 1 ? "entry" : "lock");
    reasons.push({
      side: "them",
      kind: "counter",
      text: `He catches the ${prettyTag(control)} as your ${youChoice.name} fails. The tap is not automatic: the lock is only at the entry, and you can still defend it.`,
    });
    this.caughtBeat = true;
  }

  // ---- opponent action --------------------------------------------------------------------------------------------

  private resolveOpponent(opp: OpponentAction, state: MicroState, youChoice: InternalChoice, youOutcome: BeatOutcome, from: string, reasons: ResolutionReason[]): BeatOutcome {
    if (opp.forceTag === "wait") return { result: "none", label: null, to: null, reasons, effects: [] };
    if (this.caughtBeat) {
      this.caughtBeat = false;
      return { result: "success", label: null, to: null, reasons, effects: [] };
    }
    if (opp.id.startsWith("finish.") && this.finish?.by === "them" && this.finish.terminalTo) {
      const active = this.finish;
      return this.resolveThreatFinish(
        { id: opp.id, name: active.name, to: active.terminalTo!, tell: "", answers: [] },
        { threatId: opp.id, tag: active.tag, needs: active.needs, counteredBy: [], forces: [], effort: 0.3 },
        state, youChoice, youOutcome, reasons,
      );
    }
    if (opp.defense) {
      const active = this.finish?.by === "you" ? this.finish : null;
      if (!active) {
        reasons.push({ side: "them", kind: "pressure", text: `He works his hands: ${opp.name.toLowerCase()}.` });
        return { result: "success", label: null, to: null, reasons, effects: [] };
      }
      const learnerWorking = youChoice.choice.kind === "option" && youChoice.option
        && submissionControl(youChoice.option.name, youChoice.optionSim?.tag ?? "") === active.control;
      if (learnerWorking) {
        // The staged progress roll already priced this defense; do not strip the lock a second time.
        reasons.push({ side: "them", kind: "counter", text: `He fights the finish: ${opp.name.toLowerCase()}.` });
        return { result: "success", label: null, to: null, reasons, effects: [] };
      }
      const factor = this.opponentFactor(state, "escape", this.needsReport(state, []));
      const p = Math.max(0.1, Math.min(0.8, 0.3 + 0.34 * factor));
      if (this.rng.next() < p) {
        const q = controlQuality(state, "you", active.control);
        if (q <= 1) {
          state.controls = state.controls.filter(c => !(c.by === "you" && c.kind === active.control));
          this.finish = null;
        } else {
          this.setFinishControl(state, "you", active.control, (q - 1) as 1 | 2);
        }
        reasons.push({ side: "them", kind: "counter", text: `${thirdPersonName(opp.name)}: he pries the ${prettyTag(active.control)} open a notch.` });
        return { result: "success", label: null, to: null, reasons, effects: [] };
      }
      reasons.push({ side: "them", kind: "chance", text: `His ${opp.name.toLowerCase()} is late; the ${prettyTag(active.control)} stays.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    const threat = opp.threat;
    if (threat) {
      const sim = opp.threatSim;
      if (this.ix.sit.get(threat.to)?.terminal?.kind === "you-lose" || /\.tapped-/.test(threat.to)) {
        return this.resolveThreatFinish(threat, sim, state, youChoice, youOutcome, reasons);
      }
      const report = this.needsReport(state, sim?.needs ?? []);
      if (report.hard.length) {
        reasons.push(...this.needReasons(report.hard, state, "hard").map(r => ({ ...r, side: "them" as Side })));
        return { result: "failed", label: null, to: null, reasons, effects: [] };
      }
      const answered = youChoice.valid && youChoice.option && threat.answers.includes(youChoice.option.id) && (youOutcome.result === "success" || youOutcome.result === "partial");
      const counterTag = youChoice.valid && (sim?.counteredBy.includes(youChoice.tag) ?? false);
      if (answered || counterTag) {
        reasons.push({ side: "you", kind: "counter", text: answered ? `Your "${youChoice.name}" answers his "${thirdPersonName(threat.name)}".` : `Your "${youChoice.name}" is the counter to his "${thirdPersonName(threat.name)}".` });
        return { result: "countered", label: null, to: null, reasons, effects: [] };
      }
      const factor = this.sideFactor(state, "them", kindFromTag(opp.tag, opp.name), report);
      const danger = this.ix.sit.get(from)?.danger ?? 0;
      const p = clamp01(0.32 * factor + 0.04 * danger);
      if (this.rng.next() < p) {
        reasons.push({ side: "them", kind: "setup", text: `${thirdPersonName(threat.name)}: ${toThirdPerson(threat.tell || "he gets there first")}` });
        return { result: "success", label: null, to: threat.to, reasons, effects: [] };
      }
      reasons.push({ side: "you", kind: "chance", text: `You shut down his "${thirdPersonName(threat.name)}" before it lands.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    const micro = opp.micro;
    if (micro) {
      const p = this.microChance(micro, state, "them");
      if (this.rng.next() < p) {
        reasons.push({ side: "them", kind: "setup", text: opp.intent });
        return { result: "success", label: null, to: null, reasons, effects: micro.effects };
      }
      reasons.push({ side: "them", kind: "chance", text: `${thirdPersonName(opp.name)} does not take.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    if (opp.id.startsWith("forced.")) {
      const factor = this.opponentFactor(state, "transition", this.needsReport(state, []));
      const p = clamp01(0.25 + 0.35 * factor);
      if (this.rng.next() < p) {
        reasons.push({ side: "them", kind: "setup", text: `He commits to the ${prettyTag(opp.tag)} and gets there.` });
        return { result: "success", label: null, to: null, reasons, effects: [] };
      }
      reasons.push({ side: "them", kind: "chance", text: `He commits to the ${prettyTag(opp.tag)} but it does not land.` });
      return { result: "failed", label: null, to: null, reasons, effects: [] };
    }
    reasons.push({ side: "them", kind: "pressure", text: "He settles his weight and makes you carry it." });
    return { result: "success", label: null, to: null, reasons, effects: [{ kind: "dial", who: "them", dial: "pressure", delta: 0.06 }] };
  }

  // ---- scoring ---------------------------------------------------------------------------------------------------

  private scoreBeat(you: InternalChoice, opp: OpponentAction, youOutcome: BeatOutcome, oppOutcome: BeatOutcome, from: string, to: string, startT: number, reasons: ResolutionReason[]): void {
    if (this.config.ruleset === "sub-only") {
      if (to !== from) reasons.push({ side: "you", kind: "chance", text: "Submission-only: position changes score nothing; the finish is the whole round." });
      return;
    }
    const fromSit = this.ix.sit.get(from);
    const toSit = this.ix.sit.get(to);
    if (!fromSit || !toSit || toSit.terminal) return;

    const opponentWonMove = to !== from && oppOutcome.result === "success" && oppOutcome.to === to;
    let awardedAdvantage = false;
    if (to !== from) {
      const threatMoved = opponentWonMove;
      const counterMoved = (youOutcome.result === "failed" || youOutcome.result === "countered") && moverOnTop(toSit.positionId, "them");
      const mover: Side = threatMoved || counterMoved ? "them" : "you";
      const counterText = `${opp.name} ${youOutcome.opponentAction ?? ""}`;
      const counterTag = tagForName(counterText, opp.tag);
      const kind: OptionKind | "threat" | "micro" = mover === "you" && you.option
        ? you.option.kind
        : mover === "them" ? (youOutcome.label === "reversal" ? "sweep" : kindFromTag(counterTag, counterText)) : "transition";
      const tag = mover === "you" ? you.tag : counterTag;
      const label = mover === "you" ? (youOutcome.result === "success" ? "success" : youOutcome.result === "partial" ? "partial" : "stuffed") : "success";
      const award = awardForTransition({
        ruleset: this.config.ruleset,
        actionKind: kind,
        tag,
        from: fromSit.positionId,
        to: toSit.positionId,
        side: mover,
        label,
        t: startT,
        roundSeconds: this.config.roundSeconds,
      });
      if (award) {
        if (award.points) {
          addPoints(this.score, award.side, award.points);
          reasons.push({ side: award.side, kind: "setup", text: `${award.label}: ${award.points} points.` });
        }
        if (award.advantages) {
          addAdvantage(this.score, award.side, award.advantages);
          awardedAdvantage = true;
          reasons.push({ side: award.side, kind: "setup", text: `Advantage for the near ${award.label}.` });
        }
        if (award.stabilize) {
          this.pending = { side: award.side, points: award.stabilize.points, label: award.stabilize.label, situationId: to };
          this.score.pending = { side: award.side, points: award.stabilize.points, label: award.stabilize.label };
          reasons.push({ side: award.side, kind: "setup", text: `${award.stabilize.label} must survive the next beat for ${award.stabilize.points} points (3-second rule). Pending: ${award.stabilize.points}.` });
        }
      } else if (this.config.ruleset === "adcc" && !scoringOpen("adcc", startT, this.config.roundSeconds)) {
        reasons.push({ side: "you", kind: "chance", text: "No points in the first half of regulation under ADCC." });
      }
    }

    if (!awardedAdvantage && !opponentWonMove && you.option && this.config.ruleset === "ibjjf-white" && youOutcome.label === "partial") {
      if (you.option.kind === "pass" || you.option.kind === "sweep" || you.option.kind === "submission") {
        addAdvantage(this.score, "you", 1);
        reasons.push({ side: "you", kind: "setup", text: `Near ${you.option.kind === "submission" ? "submission" : you.option.kind}: one advantage.` });
      }
    }

    if (this.config.ruleset === "adcc" && you.option && isGuardPull(you.option) && (youOutcome.result === "success" || youOutcome.result === "partial")) {
      addPenalty(this.score, "you", 1);
      addPoints(this.score, "you", -1);
      reasons.push({ side: "you", kind: "setup", text: "ADCC: pulling guard is a negative — one point off and a penalty." });
    }
    if (this.config.ruleset === "adcc" && isGuardPullName(opp.name) && oppOutcome.result === "success") {
      addPenalty(this.score, "them", 1);
      addPoints(this.score, "them", -1);
      reasons.push({ side: "them", kind: "setup", text: "ADCC: he pulled guard, so he loses a point and takes a penalty." });
    }
  }

  // ---- position change and carry-over ----------------------------------------------------------------------------

  private moveTo(id: string, prev: MicroState): void {
    const sit = this.ix.sit.get(id);
    if (!sit) return;
    const dest = this.stateFor(id);
    dest.you.fatigue = prev.you.fatigue;
    dest.them.fatigue = prev.them.fatigue;
    const fromSit = this.ix.sit.get(this.situationId);
    const sameStance = fromSit ? stanceOf(fromSit.positionId) === stanceOf(sit.positionId) : false;
    for (const c of prev.controls) {
      if (!CARRY[c.kind]) continue;
      if (!sameStance && !GROUND_GENERIC[c.kind]) continue;
      const existing = dest.controls.find(x => x.by === c.by && x.kind === c.kind);
      if (existing) existing.quality = Math.max(existing.quality, c.quality) as 1 | 2 | 3;
      else dest.controls.push({ ...c });
    }
    dest.controls = dest.controls.slice(0, 20);
    this.situationId = id;
    this.state = dest;
  }

  /**
   * Defect A: a submission does not follow the bodies into an unrelated position. After a move, keep the live finish
   * only when the destination authors the same lock or a finish option/threat, and when it has an authored tap in
   * that same position (so the label names where the tap happened). Otherwise drop it and say why.
   */
  private revalidateFinishAfterMove(to: string, reasons: ResolutionReason[]): void {
    const active = this.finish;
    if (!active) return;
    const dest = this.ix.sit.get(to);
    if (!dest || dest.terminal) return;
    const continuation = this.continuationAt(to, active);
    if (!continuation) {
      this.dropFinish(active, to, reasons);
      return;
    }
    active.terminalTo = continuation.terminalTo;
    if (continuation.option) {
      const sim = this.optionSim.get(continuation.option.id);
      const failures = continuation.option.outcomes
        .filter(outcome => outcome.label !== "success" && outcome.label !== "partial")
        .map(outcome => outcome.opponentAction);
      const plan = defensePlan(sim?.counteredBy ?? [], failures, active.control);
      active.optionId = continuation.option.id;
      active.name = continuation.option.name;
      active.needs = sim?.needs ?? [];
      active.early = plan.early;
      active.late = plan.late;
      active.source = { kind: "option", id: continuation.option.id };
    } else if (continuation.threat) {
      active.threatId = continuation.threat.id;
      active.name = continuation.threat.name;
      active.needs = this.threatSim.get(continuation.threat.id)?.needs ?? [];
      active.source = { kind: "threat", id: continuation.threat.id };
    } else {
      // The destination authors the grip itself, not a named action: the state is the author from here on.
      delete active.source;
    }
    const needed = active.stage >= 2 ? 2 : 1;
    if (controlQuality(this.state, active.by, active.control) < needed) {
      this.setFinishControl(this.state, active.by, active.control, needed as 1 | 2);
    }
    reasons.push({
      side: "them",
      kind: "setup",
      text: active.by === "them"
        ? `He keeps the ${prettyTag(active.control)} through the move: the ${lockNoun(active.control)} is still live in "${dest.name}".`
        : `The ${lockNoun(active.control)} follows you into "${dest.name}": the ${prettyTag(active.control)} is still on.`,
    });
  }

  /** The authored continuation of a live finish at the destination, or null when the new situation has none. */
  private continuationAt(id: string, active: ActiveFinish): Continuation | null {
    const dest = this.ix.sit.get(id);
    if (!dest) return null;
    const destState = this.baseStates.get(id);
    // `arm-isolated` is a generic "trapped arm", not a lock name: only an authored finish option/threat can carry it.
    const grip = active.control !== "arm-isolated" && !!destState && controlQuality(destState, active.by, active.control) > 0;
    let option: Option | undefined;
    let threat: Threat | undefined;
    if (active.by === "you") {
      option = (this.ix.optionsFrom.get(id) ?? []).find(candidate => {
        const tag = this.optionSim.get(candidate.id)?.tag ?? tagForName(candidate.name);
        if (submissionControl(candidate.name, tag) !== active.control) return false;
        return candidate.outcomes.some(outcome =>
          (outcome.label === "success" || outcome.label === "partial") && this.isTapTarget(outcome.to, "you-win"));
      });
    } else {
      threat = (this.ix.threatsFrom.get(id) ?? []).find(candidate => {
        const tag = this.threatSim.get(candidate.id)?.tag ?? "finish";
        if (submissionControl(candidate.name, tag) !== active.control) return false;
        return this.isTapTarget(candidate.to, "you-lose");
      });
    }
    if (!grip && !option && !threat) return null;
    const terminalTo = this.finishTerminalAt(dest, active, option, threat);
    if (!terminalTo) return null;
    return { terminalTo, ...(option ? { option } : {}), ...(threat ? { threat } : {}) };
  }

  /** A tap for this lock in the destination's own position, so the finish label names where it happened. */
  private finishTerminalAt(dest: Situation, active: ActiveFinish, option?: Option, threat?: Threat): string | null {
    if (option) {
      const target = option.outcomes.find(outcome =>
        (outcome.label === "success" || outcome.label === "partial") && this.isTapTarget(outcome.to, "you-win"));
      if (target) return target.to;
    }
    if (threat && this.isTapTarget(threat.to, "you-lose")) return threat.to;
    const expected = active.by === "you" ? "you-win" : "you-lose";
    for (const situation of this.world.situations) {
      if (situation.positionId !== dest.positionId || situation.terminal?.kind !== expected) continue;
      const control = submissionControl(`${situation.name} ${situation.terminal.note}`, "");
      if (control === active.control) return situation.id;
    }
    return null;
  }

  private dropFinish(active: ActiveFinish, to: string, reasons: ResolutionReason[]): void {
    this.finish = null;
    const base = this.baseStates.get(to);
    if (!base || controlQuality(base, active.by, active.control) === 0) {
      this.state.controls = this.state.controls.filter(control => !(control.by === active.by && control.kind === active.control));
    }
    const dest = this.ix.sit.get(to);
    const next = (this.ix.threatsFrom.get(to) ?? []).find(threat => this.isTapTarget(threat.to, "you-lose"));
    const subject = active.by === "them"
      ? `The ${lockNoun(active.control)} is left behind: "${dest?.name ?? to}" does not keep his ${prettyTag(active.control)}, so he loses the submission`
      : `Your ${lockNoun(active.control)} does not survive the move: "${dest?.name ?? to}" does not keep your ${prettyTag(active.control)}, so the finish is gone`;
    const tail = active.by === "them" && next ? `; his next attack is ${thirdPersonName(next.name)}` : "";
    reasons.push({ side: "you", kind: "chance", text: `${subject}${tail}.` });
  }

  private stateFor(id: string): MicroState {
    const base = this.baseStates.get(id);
    return base ? cloneState(base) : emptyState();
  }

  // ---- choices and estimates --------------------------------------------------------------------------------------

  private internalChoices(situationId: string, state: MicroState, likely: { tag: ActionTag; p: number }[]): InternalChoice[] {
    const sit = this.ix.sit.get(situationId);
    if (!sit || sit.terminal) return [];
    const out: InternalChoice[] = [];
    for (const option of this.ix.optionsFrom.get(situationId) ?? []) {
      if (!option.outcomes.length) continue;
      if (option.legality?.[this.config.ruleset] === "illegal") continue;
      // Tapping is always available in real life, but it is not a training action: showing "Tap early" in the
      // move list turns random practice into a self-tap. Keep the roll focused on defences; the terminal is still
      // reachable through the staged submissions.
      if (option.kind === "reset" && /\btap\b/i.test(option.name)) continue;
      const os = this.optionSim.get(option.id);
      if (!os) continue;
      const report = this.needsReport(state, os.needs);
      const finish = this.isFinishOption(option, os) ? this.finishChoiceInfo(option, os, state, likely) : null;
      const successes = option.outcomes.filter(outcome => outcome.label === "success" || outcome.label === "partial");
      const hold = successes.length > 0 && successes.every(outcome => outcome.to === situationId);
      const cue = finish ? finish.cue : option.steps[0] ?? option.rationale;
      out.push({
        choice: { kind: "option", id: option.id },
        name: option.name,
        tag: os.tag,
        group: OPTION_GROUP[option.kind],
        odds: finish ? finish.odds : this.optionOdds(option, os, state, likely, option.kind),
        missing: this.missingFrom(report),
        cue: hold ? `Buys time: ${cue}` : cue,
        hold,
        option,
        optionSim: os,
        valid: true,
        effort: os.effort,
        forces: os.forces,
      });
    }
    for (const micro of this.sim.micro) {
      if (micro.by !== "you" && micro.by !== "both") continue;
      if (!microApplies(micro, sit)) continue;
      if (!microUseful(micro, state)) continue;
      const report = this.needsReport(state, micro.needs);
      out.push({
        choice: { kind: "micro", id: micro.id },
        name: micro.name,
        tag: micro.tag,
        group: micro.tag === "stand-up" || micro.tag === "shrimp" || micro.tag === "bridge" ? "escape" : micro.tag === "pressure" ? "advance" : "setup",
        odds: this.microOdds(micro, state, likely),
        missing: this.missingFrom(report),
        cue: micro.cue,
        micro,
        valid: true,
        effort: micro.effort,
        forces: micro.forces,
      });
    }
    // Role and applicability: a pinning grip cannot be entered while standing, a collar tie is a standing tie,
    // and the player underneath does not throw the d'arce. The same rule runs over the opponent's candidates.
    const allowed = out.filter(choice => choice.choice.kind === "wait"
      || actionAllowed({ ...(choice.option ? { kind: choice.option.kind } : {}), tag: choice.tag, name: choice.name }, sit.positionId, "you"));

    // Two micros with the same tag and the same effect shape are the same move under different prose.
    // Keep the one with the better estimate; never show both.
    const unique = new Map<string, InternalChoice>();
    for (const choice of allowed) {
      // Authored options are only duplicates when their tag, effects, needs and outcome targets all agree; two
      // pressure options with different prerequisites are different decisions.
      const key = choice.micro
        ? microSignature(choice.micro)
        : `${choice.tag}|${effectsSignature(choice.optionSim?.effects ?? [])}|${JSON.stringify(choice.optionSim?.needs ?? [])}|${(choice.option?.outcomes ?? []).map(o => `${o.label}:${o.to}`).join(",")}`;
      const previous = unique.get(key);
      if (!previous || choice.odds > previous.odds) unique.set(key, choice);
    }
    const deduped = [...unique.values()];
    deduped.push({
      choice: { kind: "wait" },
      name: "Wait",
      tag: "wait",
      group: "reset",
      odds: 0.5,
      missing: [],
      cue: "Give him the beat and read the commit; the plan runs if a step applies.",
      valid: true,
      effort: 0,
      forces: [],
    });
    return this.rankChoices(deduped, situationId, state, likely);
  }

  /** Per-beat odds and stage-aware cue for a submission. The UI shows "Entry (1/3)" etc. in the cue. */
  private finishChoiceInfo(option: Option, sim: OptionSim, state: MicroState, likely: { tag: ActionTag; p: number }[]): { odds: number; cue: string } {
    const control = submissionControl(option.name, sim.tag) ?? "arm-isolated";
    const same = this.finish?.by === "you" && (this.finish.optionId === option.id || this.finish.control === control);
    const stage = same && this.finish ? this.finish.stage : 0;
    const failureTexts = option.outcomes.filter(o => o.label !== "success" && o.label !== "partial").map(o => o.opponentAction);
    const plan = defensePlan(sim.counteredBy, failureTexts, control);
    const defenseTags = stage >= 2 ? plan.late : plan.early;
    const defenseP = likely.reduce((s, entry) => s + (defenseTags.includes(entry.tag) ? entry.p : 0), 0);
    const report = this.needsReport(state, sim.needs);
    if (report.hard.length) return { odds: 0.03, cue: `Missing a hard requirement. ${option.steps[0] ?? option.rationale}` };
    const total = option.outcomes.reduce((s, o) => s + Math.max(0, o.weight), 0) || 1;
    const successShare = option.outcomes.reduce((s, o) => s + (o.label === "success" ? Math.max(0, o.weight) : 0), 0) / total;
    const active: ActiveFinish = { by: "you", control, name: option.name, tag: sim.tag, stage, early: plan.early, late: plan.late, needs: sim.needs, optionId: option.id };
    const odds = stage >= 2
      ? this.finishChance(state, report, active, defenseP)
      : this.finishProgressChance(state, report, active, defenseP, successShare);
    const label = stage === 0 ? "Entry (1/3)" : stage === 1 ? "Lock (2/3)" : "Finish (3/3)";
    return { odds, cue: `${label}: ${option.steps[0] ?? option.rationale}` };
  }

  /** The best concrete follow-up value available in a state, used to price a setup's enabling effect. */
  private bestOptionValue(situationId: string, state: MicroState, likely: { tag: ActionTag; p: number }[]): number {
    let best = this.valueOf(situationId);
    for (const option of this.ix.optionsFrom.get(situationId) ?? []) {
      const sim = this.optionSim.get(option.id);
      if (!sim || !option.outcomes.length) continue;
      const probe: InternalChoice = {
        choice: { kind: "option", id: option.id }, name: option.name, tag: sim.tag, group: OPTION_GROUP[option.kind],
        odds: this.optionOdds(option, sim, state, likely, option.kind), missing: [], cue: "", option, optionSim: sim,
        valid: true, effort: sim.effort, forces: sim.forces,
      };
      best = Math.max(best, this.expectedChoiceValue(probe, situationId, state, likely, id => this.valueOf(id)));
    }
    return best;
  }

  /** Which simultaneous move reaches the new position first. Terminal beats initiative; ties stay with him (the
   * authored resolver always let the opponent's successful move win a contested beat). */
  private raceWinner(from: string, youOutcome: BeatOutcome, oppOutcome: BeatOutcome, youChoice: InternalChoice, opp: OpponentAction): Side {
    if (youOutcome.to && this.ix.sit.get(youOutcome.to)?.terminal?.kind === "you-win") return "you";
    if (oppOutcome.to && this.ix.sit.get(oppOutcome.to)?.terminal?.kind === "you-lose") return "them";
    const initiative = this.ix.sit.get(from)?.initiative;
    if (initiative === "you") return "you";
    if (initiative === "them") return "them";
    // His action is the authored threat/micro and is assumed to be one beat; a multi-beat learner commitment is
    // read and beaten, while a two-beat threat loses to a one-beat learner move.
    const yourBeats = youChoice.optionSim?.beats ?? 1;
    const theirBeats = opp.threatSim ? 1 : 1;
    if (yourBeats < theirBeats) return "you";
    if (theirBeats < yourBeats) return "them";
    return "them";
  }

  /** One line explaining which timing/grip/posture fact won the race. */
  private preemptWhy(winner: Side, from: string, state: MicroState, youChoice: InternalChoice, opp: OpponentAction): string {
    const initiative = this.ix.sit.get(from)?.initiative;
    if (winner === "them" && initiative === "them") return `He had the initiative — "${opp.name}" was already moving.`;
    if (winner === "you" && initiative === "you") return `You had the initiative — "${youChoice.name}" was already moving.`;
    if (winner === "them") {
      const hisControl = state.controls.find(control => control.by === "them"
        && ["head-control", "crossface", "collar-tie", "underhook", "front-headlock", "rnc-grip", "wrist-tie"].includes(control.kind));
      if (hisControl) return `He got there first — his ${prettyTag(hisControl.kind)} was already on you.`;
      if (state.you.posture < 0.4) return "He got there first — your posture was already broken.";
      return `He got there first — "${opp.name}" resolved before your move.`;
    }
    const yourControl = state.controls.find(control => control.by === "you"
      && ["head-control", "crossface", "collar-tie", "underhook", "wrist-tie"].includes(control.kind));
    if (yourControl) return `You got there first — your ${prettyTag(yourControl.kind)} was already on him.`;
    return `You got there first — "${youChoice.name}" resolved before his move.`;
  }

  /**
   * The decision value used by both the rail ranking and the review grade. It blends expected position value with
   * a two-ply lookahead for setups (does this grip make a concrete follow-up better?), and punishes no-op holds.
   */
  private choiceScore(choice: InternalChoice, situationId: string, state: MicroState, likely: { tag: ActionTag; p: number }[], baseBest: number): number {
    const danger = this.ix.sit.get(situationId)?.danger ?? 0;
    let score = this.expectedChoiceValue(choice, situationId, state, likely, id => this.valueOf(id));
    if (!choice.valid) score -= 0.5;
    if (choice.missing.some(m => m.hard)) score -= 0.15;
    if (choice.micro) {
      const after = cloneState(state);
      applyEffects(after, choice.micro.effects);
      const afterBest = this.bestOptionValue(situationId, after, likely);
      const enables = afterBest - baseBest;
      score += 0.7 * Math.max(0, enables) * Math.max(0.15, choice.odds);
      // A micro never changes the situation by itself. If it also does not make any concrete follow-up better,
      // it is a no-op turn: rank the real advance/escape above it.
      if (enables < 0.005) score -= 0.1;
    }
    if (choice.option) {
      const success = choice.option.outcomes.filter(outcome => outcome.label === "success" || outcome.label === "partial");
      if (success.some(outcome => outcome.to !== situationId)) score += 0.05;
      if (success.some(outcome => this.ix.sit.get(outcome.to)?.terminal?.kind === "you-win")) score += 0.1;
      if (choice.hold) score -= 0.08;
    }
    if (choice.group === "attack") score += 0.03;
    else if (choice.group === "advance") score += 0.015;
    if (danger >= 2 && choice.group === "escape") score += 0.02;
    if (this.finish && choice.option && this.finish.optionId === choice.option.id) score += 0.25;
    // A live submission is the priority: punish a choice that does not answer the lock, so the rail and the
    // review's "better" both lead with the real defence rather than a high-odds shrimp.
    const finishThreat = this.finish?.by === "them" && isFinishControl(this.finish.control) ? this.finish : null;
    const threat = finishThreat
      ? { control: finishThreat.control }
      : activeSubmissionInState(state, "them");
    if (threat && choice.choice.kind !== "wait") {
      const defenceTags = new Set<string>([
        ...defenceTagsFor(threat.control),
        ...(finishThreat ? [...finishThreat.early, ...finishThreat.late] : []),
      ]);
      if (!defenceTags.has(choice.tag)) score -= 1;
    }
    if (choice.choice.kind === "wait") score = -2;
    return score;
  }

  /**
   * Order by expected position value, not by "chance this button succeeds". A 60% posture-up that leaves the roll
   * exactly where it is is worth less than a 45% pass that ends in mount. Setups get a two-ply lookahead: the
   * value of the best follow-up they unlock.
   */
  private rankChoices(list: InternalChoice[], situationId: string, state: MicroState, likely: { tag: ActionTag; p: number }[]): InternalChoice[] {
    const baseBest = this.bestOptionValue(situationId, state, likely);
    const scored = list.map((choice, index) => ({
      choice,
      index,
      score: this.choiceScore(choice, situationId, state, likely, baseBest),
    }));
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
    // One button per action name: the authored "Stack their hips" and the generic "Stack the hips" are the same
    // decision, and so are two authored "Pummel to the underhook" variants. Keep the better-ranked one.
    const seenNames = new Set<string>();
    const uniqueNames = scored.filter(entry => {
      if (entry.choice.choice.kind === "wait") return true;
      const key = nameKey(entry.choice.name);
      if (key && seenNames.has(key)) return false;
      if (key) seenNames.add(key);
      return true;
    });
    const wait = uniqueNames.filter(entry => entry.choice.choice.kind === "wait");
    const rest = uniqueNames.filter(entry => entry.choice.choice.kind !== "wait");
    const cap = CHOICE_CAP - Math.min(1, wait.length);
    return [...rest.slice(0, cap).map(entry => entry.choice), ...wait.map(entry => entry.choice)];
  }

  private optionOdds(option: Option, sim: OptionSim, state: MicroState, likely: { tag: ActionTag; p: number }[] = [], kind: OptionKind = "transition"): number {
    const report = this.needsReport(state, sim.needs);
    if (report.hard.length) return 0.03;
    const factor = this.learnerFactor(state, kind, report);
    const weights = this.optionWeights(option.outcomes, factor);
    const total = weights.reduce((s, w) => s + Math.max(0, w), 0) || 1;
    let clean = 0;
    option.outcomes.forEach((o, i) => {
      const w = Math.max(0, weights[i] ?? 0);
      if (o.label === "success") clean += w;
      else if (o.label === "partial") clean += 0.5 * w;
    });
    clean /= total;
    const counterP = likely.reduce((s, l) => s + (sim.counteredBy.includes(l.tag) ? l.p : 0), 0);
    return clamp01(clean * (1 - 0.85 * counterP));
  }

  /**
   * What makes this micro worth doing *here*: head position when posturing, their base when sweeping, the grip that
   * is actually on your wrist. This is the state signal that stops nine different actions showing the same 53%.
   */
  private microContextBonus(micro: MicroAction, state: MicroState, side: Side): number {
    const you = state[side];
    const other = state[side === "you" ? "them" : "you"];
    const otherSide: Side = side === "you" ? "them" : "you";
    const tag = micro.tag;
    let bonus = 0;
    if (tag === "posture-up" || tag === "posture-in-guard") {
      bonus += 0.10 * (1 - you.posture) + 0.05 * (1 - other.pressure);
    } else if (tag === "break-posture") {
      bonus += 0.16 * Math.max(0, other.posture - 0.3);
    } else if (tag === "base-out" || tag === "switch-base") {
      bonus += 0.1 * (1 - you.base);
    } else if (tag === "pressure" || tag === "crossface" || tag === "mount-base" || tag === "knee-on-belly") {
      bonus += 0.06 * (1 - you.pressure);
    } else if (tag.startsWith("frame-")) {
      bonus += 0.12 * (1 - you.posture) + 0.06 * (1 - you.mobility);
    } else if (tag === "shrimp" || tag === "bridge" || tag === "turn-in" || tag === "turn-away" || tag === "reguard" || tag === "knee-shield" || tag === "stand-up" || tag === "sit-out" || tag === "granby") {
      bonus += 0.14 * (you.mobility - 0.3) + 0.08 * (1 - you.base);
      if (tag === "stand-up") bonus -= 0.08 * other.base + 0.04 * (controlQuality(state, otherSide, "heel-exposed") / 3);
    } else if (tag === "strip-grip" || tag === "hand-fight") {
      const wrist = controlQuality(state, otherSide, "wrist-tie");
      const two = controlQuality(state, otherSide, "two-on-one");
      bonus += 0.1 * (wrist > 0 ? 1 : 0) + 0.06 * (two > 0 ? 1 : 0);
      if (micro.id === "micro.wrist-control" && wrist === 0 && two === 0) bonus -= 0.06;
    } else if (tag === "isolate-arm" || tag === "hide-arm") {
      bonus += 0.10 * (1 - controlQuality(state, otherSide, "arm-isolated") / 3);
    } else if (tag === "hide-heel" || tag === "heel-exposed" || tag === "leg-entanglement") {
      bonus += 0.12 * (controlQuality(state, otherSide, "heel-exposed") > 0 ? 1 : 0) + 0.06 * (you.mobility - 0.3);
    } else if (tag.startsWith("sweep")) {
      bonus += 0.12 * (1 - other.base);
    } else if (tag.startsWith("pass") || tag === "stack") {
      bonus += 0.1 * (you.pressure - 0.3);
    } else if (tag === "level-change" || tag === "snap-down" || tag === "sprawl") {
      bonus += 0.1 * (1 - other.base);
    } else if (tag === "pummel-underhook" || tag === "inside-position") {
      const underhook = controlQuality(state, side, "underhook");
      bonus += 0.15 * (1 - underhook / 3);
      if (tag === "inside-position" && underhook >= 3) bonus -= 0.05;
    } else if (tag === "back-take") {
      bonus += 0.1 * (1 - other.posture);
    } else if (tag === "pull" || tag === "push" || tag === "circle") {
      bonus += other.base < 0.5 ? 0.08 : -0.04;
    }
    return bonus;
  }

  /** Shared micro probability: display, learner resolution and opponent resolution all use this exact number. */
  private microChance(micro: MicroAction, state: MicroState, side: Side): number {
    const report = this.needsReport(state, micro.needs);
    if (report.hard.length) return 0.05;
    const self = state[side];
    const primary = microPrimaryEffect(micro);
    const primaryChanges = (primary.kind === "gain" || primary.kind === "lose") ? effectChanges(primary, state) : true;
    const structure = micro.effects.some(effect => effect.kind === "gain" || effect.kind === "lose") ? (primaryChanges ? 0.04 : -0.08) : 0;
    const base = 0.52 + this.microContextBonus(micro, state, side) + 0.08 * (self.mobility - 0.5) + structure;
    const p = base * this.sideFactor(state, side, "transition", report);
    return Math.max(0.08, Math.min(0.88, p));
  }

  private microOdds(micro: MicroAction, state: MicroState, likely: { tag: ActionTag; p: number }[] = []): number {
    const base = this.microChance(micro, state, "you");
    const counterP = likely.reduce((s, l) => s + (micro.counteredBy.includes(l.tag) ? l.p : 0), 0);
    return clamp01(base * (1 - 0.55 * counterP));
  }

  private optionWeights(outcomes: Outcome[], factor: number): number[] {
    return outcomes.map(o => {
      const w = Math.max(0, o.weight);
      if (o.label === "success") return w * factor;
      if (o.label === "partial") return w * Math.sqrt(factor) * (factor < 0.8 ? 1.35 : 1);
      return w / Math.max(0.25, factor);
    });
  }

  private pickFailureOutcome(option: Option, opp: OpponentAction): { outcome: Outcome; index: number } | null {
    const candidates: { outcome: Outcome; index: number; weight: number }[] = [];
    for (let i = 0; i < option.outcomes.length; i++) {
      const outcome = option.outcomes[i]!;
      if (outcome.label === "success") continue;
      const labelBonus = outcome.label === "countered" ? 3 : outcome.label === "stuffed" ? 2 : outcome.label === "reversal" ? 1.8 : 0.6;
      const simScore = 1 + 2 * similarity(outcome.opponentAction, `${opp.name} ${opp.tag}`);
      candidates.push({ outcome, index: i, weight: Math.max(0, outcome.weight) * labelBonus * simScore });
    }
    if (candidates.length === 0) return null;
    const idx = pickWeighted(candidates.map(c => c.weight), this.rng);
    return candidates[idx] ?? candidates[0]!;
  }

  private needsReport(state: MicroState, needs: Need[]): NeedReport {
    const report: NeedReport = { hard: [], soft: [], satisfied: [], deficit: 0 };
    for (const need of needs) {
      if (needSatisfied(state, need)) {
        report.satisfied.push(need);
        continue;
      }
      if (need.hard) report.hard.push(need);
      else report.soft.push(need);
      if (need.kind === "control") {
        const q = controlQuality(state, need.by, need.control);
        report.deficit += Math.max(1, (need.minQuality ?? 1) - q);
      }
    }
    return report;
  }

  private missingFrom(report: NeedReport): { why: string; hard: boolean }[] {
    return [
      ...report.hard.map(n => ({ why: toThirdPerson(n.why), hard: true })),
      ...report.soft.map(n => ({ why: toThirdPerson(n.why), hard: false })),
    ];
  }

  private needReasons(needs: Need[], state: MicroState, kind: "hard" | "soft"): ResolutionReason[] {
    return needs.map(need => ({ side: "you" as Side, kind: "need" as const, text: this.needText(need, state, kind) }));
  }

  private needText(need: Need, state: MicroState, kind: "hard" | "soft"): string {
    if (need.kind === "control") {
      const q = controlQuality(state, need.by, need.control);
      const owned = need.by === "you" ? "Your" : "His";
      const min = need.minQuality ?? 1;
      return `${owned} ${prettyTag(need.control)} was ${q ? `quality ${q}` : "absent"}; the requirement was "${toThirdPerson(need.why)}"${min > 1 ? ` at quality ${min}` : ""}${kind === "hard" ? " (hard requirement)" : ""}.`;
    }
    if (need.kind === "no-control") {
      const owned = need.by === "you" ? "You" : "He";
      return `${owned} still had ${prettyTag(need.control)}; the requirement was "${toThirdPerson(need.why)}".`;
    }
    if (need.kind === "body") {
      const v = state[need.who][need.dial];
      return `${need.who === "you" ? "Your" : "His"} ${need.dial} was ${v.toFixed(2)}; the requirement was "${toThirdPerson(need.why)}" (${need.op} ${need.value}).`;
    }
    return `Head position was ${state[need.who].head}; the requirement was "${toThirdPerson(need.why)}".`;
  }

  /**
   * One factor for both athletes. The learner's side and the opponent's side go through the same fatigue, size,
   * pressure, needs, base and level rules; only the direction of the size/level advantage differs.
   */
  private sideFactor(state: MicroState, side: Side, kind: OptionKind, report: NeedReport): number {
    const self = state[side];
    const other = state[side === "you" ? "them" : "you"];
    let f = 1 - 0.12 * report.soft.length - 0.06 * report.deficit;
    f *= 1 - 0.42 * self.fatigue + 0.12 * other.fatigue;
    const ratio = this.config.opponentKg / (this.config.learnerKg ?? LEARNER_KG);
    f *= side === "you"
      ? 1 - 0.8 * Math.max(0, ratio - 1) + 0.08 * Math.max(0, 1 - ratio)
      : 1 + 0.8 * Math.max(0, ratio - 1) - 0.08 * Math.max(0, 1 - ratio);
    f *= side === "you"
      ? (this.config.level === "beginner" ? 1.3 : this.config.level === "advanced" ? 0.72 : 1)
      : (this.config.level === "beginner" ? 0.75 : this.config.level === "advanced" ? 1.3 : 1);
    f *= 1 + 0.18 * self.pressure - 0.12 * other.pressure;
    const knocking = kind === "sweep" || kind === "takedown" || kind === "throw" || kind === "off-balance";
    if (knocking) f *= 1 + 0.25 * (1 - other.base) + 0.1 * (1 - other.square);
    // A posture attack (crossface, whizzer, snap-down) is easier against a bent opponent and harder against a
    // tall one. This is the state signal that lets the half-guard top player flatten an equal opponent instead of
    // looping on the same 43% crossface.
    if (kind === "posture") f *= 1 + 0.35 * (1 - other.posture) + 0.15 * (1 - other.square);
    if (kind === "escape" || kind === "retention") f *= 0.75 + 0.2 * self.base + 0.1 * self.mobility;
    return Math.max(0.15, Math.min(1.8, f));
  }

  private learnerFactor(state: MicroState, kind: OptionKind, report: NeedReport): number {
    return this.sideFactor(state, "you", kind, report);
  }

  private opponentFactor(state: MicroState, kind: OptionKind, report: NeedReport): number {
    return this.sideFactor(state, "them", kind, report);
  }

  private factorReasons(state: MicroState, kind: OptionKind, reasons: ResolutionReason[]): void {
    if (state.you.fatigue > 0.45) reasons.push({ side: "you", kind: "fatigue", text: `Your legs are at ${Math.round(state.you.fatigue * 100)}% fatigue; every rep is slower.` });
    if (state.them.fatigue > 0.55) reasons.push({ side: "them", kind: "fatigue", text: `He is at ${Math.round(state.them.fatigue * 100)}% fatigue; his pressure is dropping.` });
    const learnerKg = this.config.learnerKg ?? LEARNER_KG;
    const ratio = this.config.opponentKg / learnerKg;
    if (ratio > 1.12) reasons.push({ side: "you", kind: "size", text: `${this.config.opponentKg} kg against your ${learnerKg} kg: his weight makes the position harder to move.` });
    else if (ratio < 0.9) reasons.push({ side: "them", kind: "size", text: `${this.config.opponentKg} kg is lighter than you; he has to move around your weight.` });
    if (state.them.pressure > 0.6) reasons.push({ side: "them", kind: "pressure", text: `His pressure is at ${Math.round(state.them.pressure * 100)}%; you are working uphill.` });
    const knocking = kind === "sweep" || kind === "takedown" || kind === "throw" || kind === "off-balance";
    if (knocking && state.them.base < 0.4) reasons.push({ side: "them", kind: "setup", text: `His base is at ${Math.round(state.them.base * 100)}%; the ${kind === "takedown" ? "shot" : "off-balance"} is there.` });
    if ((kind === "escape" || kind === "retention") && state.you.base < 0.35) reasons.push({ side: "you", kind: "pressure", text: "Your base is gone, so the escape has to start from a frame, not a push." });
    if (this.config.level !== "equal") reasons.push({ side: this.config.level === "advanced" ? "them" : "you", kind: "chance", text: this.config.level === "advanced" ? "He is advanced: he reads the first movement and counters it." : "He is a beginner: he gives you the first mistake." });
    if (kind === "escape" && state.you.mobility < 0.4) reasons.push({ side: "you", kind: "pressure", text: "Your hips are pinned; the escape has nothing to move with." });
  }

  // ---- opponent plumbing -----------------------------------------------------------------------------------------

  /**
   * The finish the learner is about to start, so the opponent's simultaneous choice is already a defense on the
   * entry beat rather than a random grip fight. Does not mutate the roll.
   */
  private youFinishPreview(youChoice: InternalChoice): ActiveFinish | undefined {
    if (this.finish) return this.finish;
    if (!youChoice.option || !youChoice.optionSim || !youChoice.valid) return undefined;
    if (!this.isFinishOption(youChoice.option, youChoice.optionSim)) return undefined;
    const option = youChoice.option;
    const sim = youChoice.optionSim;
    const control = submissionControl(option.name, sim.tag) ?? "arm-isolated";
    const failureTexts = option.outcomes.filter(o => o.label !== "success" && o.label !== "partial").map(o => o.opponentAction);
    const plan = defensePlan(sim.counteredBy, failureTexts, control);
    return { by: "you", control, name: option.name, tag: sim.tag, stage: 0, early: plan.early, late: plan.late, needs: sim.needs, optionId: option.id };
  }

  private opponentContext(situationId: string, state: MicroState, telegraph?: { tag: ActionTag; counteredBy: ActionTag[]; name: string }, finishOverride?: ActiveFinish | null): OpponentContext {
    const finish = this.finishContext(finishOverride);
    return {
      world: this.world,
      sim: this.sim,
      situationId,
      state,
      style: this.config.style,
      level: this.config.level,
      ruleset: this.config.ruleset,
      ix: this.ix,
      rng: this.rng,
      value: id => 1 - this.valueOf(id),
      ...(telegraph ? { telegraph } : {}),
      ...(finish ? { finish } : {}),
    };
  }

  private opponentIntentFor(situationId: string, state: MicroState): RollView["opponentIntent"] {
    const ctx = this.opponentContext(situationId, state);
    return opponentIntent({ ...ctx, rng: { next: () => 0.5 } });
  }

  private forcedOpponent(ctx: OpponentContext, tag: string): OpponentAction {
    const found = opponentCandidates(ctx).find(c => c.tag === tag);
    if (found) return { ...found, forceTag: tag };
    return {
      source: "micro",
      id: `forced.${tag}`,
      name: prettyTag(tag),
      tag,
      weight: 1,
      forces: [],
      intent: `He does the ${prettyTag(tag)}.`,
      forceTag: tag,
    };
  }

  // ---- plan ------------------------------------------------------------------------------------------------------

  private takePlanStep(lastTag: ActionTag | null): PlanStep | null {
    const idx = this.plan.findIndex(step => !step.ifTheyDo?.length || (lastTag !== null && step.ifTheyDo.includes(lastTag)));
    if (idx < 0) return null;
    const [step] = this.plan.splice(idx, 1);
    return step ?? null;
  }

  // ---- better ----------------------------------------------------------------------------------------------------

  private betterChoice(from: string, state: MicroState, chosen: Choice, chosenDescr: InternalChoice, ctx: OpponentContext): BeatResult["better"] | undefined {
    const intent = opponentIntent({ ...ctx, rng: { next: () => 0.5 } });
    const likely = intent.likely.map(l => ({ tag: l.tag, p: l.p }));
    const choices = this.internalChoices(from, state, likely);
    if (!choices.length) return undefined;
    const baseBest = this.bestOptionValue(from, state, likely);
    const chosenValue = this.choiceScore(chosenDescr, from, state, likely, baseBest);
    let best: { c: InternalChoice; value: number; dest: string } | null = null;
    for (const c of choices) {
      if (sameChoice(c.choice, chosen)) continue;
      const value = this.choiceScore(c, from, state, likely, baseBest);
      if (!best || value > best.value) {
        const dest = c.option?.outcomes.find(o => o.label === "success")?.to ?? from;
        best = { c, value, dest };
      }
    }
    if (!best) return undefined;
    // The review shows the sharper line when the value gap is real. Micros compete too: a setup that leaves a
    // pass or a chokepoint on the table is a clear second tier, not the best decision.
    if (!best || best.value <= chosenValue + BETTER_MARGIN) return undefined;
    const cue = firstSentence(best.c.option?.rationale ?? best.c.micro?.cue ?? "");
    const why = `The cleaner line: ${cue ? lowerFirst(cue) : "take the position that is actually open"}. Your choice ${chosenDescr.hold ? "only bought time and left the position unchanged" : "did not advance the position"}.`;
    return { choice: best.c.choice, name: best.c.name, why };
  }

  private expectedChoiceValue(c: InternalChoice, from: string, state: MicroState, likely: { tag: ActionTag; p: number }[], valueOf: (id: string) => number): number {
    if (c.micro) return valueOf(from) + this.effectValue(c.micro.effects) * Math.max(0.1, c.odds) + 0.02 * (c.odds - 0.5);
    if (c.choice.kind === "wait" || !c.optionSim) return valueOf(from) - 0.02;
    const sim = c.optionSim;
    const option = c.option;
    if (!option) return valueOf(from) - 0.02;
    const report = this.needsReport(state, sim.needs);
    if (report.hard.length) return valueOf(from) - 0.04;
    const factor = this.learnerFactor(state, option.kind, report);
    const weights = this.optionWeights(option.outcomes, factor);
    const total = weights.reduce((s, w) => s + Math.max(0, w), 0) || 1;
    const successValue = option.outcomes.reduce((s, o, i) => s + (Math.max(0, weights[i] ?? 0) / total) * valueOf(o.to), 0);
    const failure = option.outcomes.find(o => o.label !== "success");
    const failValue = failure ? valueOf(failure.to) : valueOf(from);
    let value = 0;
    let covered = 0;
    for (const l of likely) {
      const p = Math.max(0, l.p);
      covered += p;
      value += p * (sim.counteredBy.includes(l.tag) ? failValue : successValue);
    }
    value += Math.max(0, 1 - covered) * successValue;
    return value;
  }

  private effectValue(effects: Effect[]): number {
    let v = 0;
    for (const e of effects) {
      if (e.kind === "gain") v += 0.008 * e.quality;
      else if (e.kind === "dial") v += e.who === "you" ? 0.03 * e.delta : -0.03 * e.delta;
      else if (e.kind === "head") v += 0.008;
    }
    return v;
  }

  private valueOf(id: string): number {
    const sit = this.ix.sit.get(id);
    if (!sit) return 0.45;
    if (sit.terminal) return sit.terminal.kind === "you-win" ? 1 : sit.terminal.kind === "reset" ? 0.45 : 0;
    let v = hierarchyValue(sit.positionId, sit.danger);
    const state = this.baseStates.get(id);
    if (state) {
      for (const c of state.controls) {
        const weight = POSITION_CONTROL[c.kind] ?? 0;
        if (weight) v += (c.by === "you" ? 1 : -1) * weight * c.quality;
      }
      v += 0.02 * (state.you.posture - state.them.posture) + 0.01 * (state.you.base - state.them.base) - 0.02 * (state.you.fatigue - state.them.fatigue);
    }
    const options = this.ix.optionsFrom.get(id) ?? [];
    if (options.some(o => o.kind === "submission" && o.outcomes.some(x => x.label === "success"))) v += 0.04;
    const threats = this.ix.threatsFrom.get(id) ?? [];
    if (threats.some(t => /choke|armbar|kimura|heel|triangle|guillotine|neck|submission/i.test(t.name))) v -= 0.05;
    return clamp01(v);
  }

  // ---- snapshots -------------------------------------------------------------------------------------------------

  private snapshot(): Snapshot {
    return {
      situationId: this.situationId,
      state: cloneState(this.state),
      score: cloneScore(this.score),
      t: this.t,
      plan: clonePlan(this.plan),
      over: this.over,
      pending: this.pending ? { ...this.pending } : null,
      lastOpponentTag: this.lastOpponentTag,
      telegraph: this.telegraph ? { ...this.telegraph, counteredBy: [...this.telegraph.counteredBy] } : null,
      finish: this.finish ? { ...this.finish, early: [...this.finish.early], late: [...this.finish.late] } : null,
      rng: this.rng.snapshot(),
    };
  }

  private restore(s: Snapshot): void {
    this.situationId = s.situationId;
    this.state = cloneState(s.state);
    this.score = cloneScore(s.score);
    this.t = s.t;
    this.plan = clonePlan(s.plan);
    this.over = s.over;
    this.pending = s.pending ? { ...s.pending } : null;
    this.lastOpponentTag = s.lastOpponentTag;
    this.telegraph = s.telegraph ? { ...s.telegraph, counteredBy: [...s.telegraph.counteredBy] } : null;
    this.finish = s.finish ? { ...s.finish, early: [...s.finish.early], late: [...s.finish.late] } : null;
    this.rng.restore(s.rng);
  }
}

// ---- public constructors -----------------------------------------------------------------------------------------

export const createRoll: CreateRoll = (world, sim, config, record) => new RollImpl(world, sim, record?.config ?? config, record);

export function reviewRoll(roll: Roll): RollReview;
export function reviewRoll(record: RollRecord, world: World, sim: SimAnnotations): RollReview;
export function reviewRoll(x: Roll | RollRecord, world?: World, sim?: SimAnnotations): RollReview {
  if (isRoll(x)) return buildReview(x);
  if (!world || !sim) throw new Error("reviewRoll(record, world, sim) needs the world and annotations to replay");
  return buildReview(createRoll(world, sim, x.config, x));
}

function isRoll(x: Roll | RollRecord): x is Roll {
  return "view" in x && typeof x.view === "function";
}

function withoutStop(text: string): string {
  return text.trim().replace(/[.!?]+$/, "");
}

function firstSentence(text: string): string {
  const first = withoutStop(text.split(/(?<=[.!?])\s+/)[0] ?? "");
  return first.length > 150 ? `${first.slice(0, 147).trimEnd()}…` : first;
}

function lowerFirst(text: string): string {
  return text.length ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

function reviewEvidenceOf(roll: Roll): RollReview["evidence"] {
  if (!("reviewEvidence" in roll)) return [];
  const fn: unknown = roll.reviewEvidence;
  if (typeof fn !== "function") return [];
  const read = fn as (this: Roll) => RollReview["evidence"];
  return read.call(roll);
}

function buildReview(roll: Roll): RollReview {
  const view = roll.view();
  const moments: RollReview["moments"] = [];
  const graded = gradeBeats(view.beats, {
    option: id => (roll as unknown as { ix?: WorldIndex }).ix?.option.get(id),
    situation: id => (roll as unknown as { ix?: WorldIndex }).ix?.sit.get(id),
  });
  let prevYou = 0;
  let prevThem = 0;
  for (const beat of view.beats) {
    const scoreDeltaYou = beat.score.you.points - prevYou;
    const scoreDeltaThem = beat.score.them.points - prevThem;
    if (beat.terminal) {
      moments.push({ beat: beat.index, kind: "turning-point", text: beat.terminal.note });
    } else if (scoreDeltaYou || scoreDeltaThem) {
      const pointReason = beat.reasons.find(r => r.kind === "setup" && /points|Three seconds/.test(r.text));
      moments.push({
        beat: beat.index,
        kind: "turning-point",
        text: `${scoreDeltaYou ? "You" : "They"} scored ${scoreDeltaYou || scoreDeltaThem}: ${withoutStop(pointReason?.text ?? (scoreDeltaYou ? beat.you.name : beat.them.name))}.`,
      });
    }
    prevYou = beat.score.you.points;
    prevThem = beat.score.them.points;
  }
  // At most three lessons, ordered by decision quality; a lucky success appears as a lesson even though the
  // outcome was good, which is the point of grading the decision rather than the dice.
  for (const lesson of graded.lessons) {
    const beat = view.beats[lesson.beat];
    if (!beat) continue;
    moments.push({
      beat: lesson.beat,
      kind: "mistake",
      // The better line is rendered in its own row; do not repeat it inside the lesson sentence.
      text: `${beat.you.name}: ${lesson.headline}${lesson.lesson && !lesson.better ? ` ${lesson.lesson}` : ""}`,
      ...(lesson.better ? { better: `${lesson.better.name}: ${lesson.better.why}` } : {}),
    });
  }
  for (const grade of graded.grades) {
    const beat = view.beats[grade.beat];
    if (!beat) continue;
    const advancing = beat.you.tag.startsWith("pass") || beat.you.tag.startsWith("sweep") || beat.you.tag === "back-take";
    const success = beat.you.result === "success" || beat.you.result === "partial";
    if (grade.kind === "unlucky" || (grade.rating >= 3 && (beat.terminal?.kind === "you-win" || advancing || success))) {
      moments.push({ beat: beat.index, kind: "good", text: `${beat.you.name}: ${grade.headline}` });
    }
  }
  const evidence = reviewEvidenceOf(roll);
  const last = view.beats[view.beats.length - 1];
  const scoreLine = `You ${view.score.you.points} (${view.score.you.advantages} adv) — them ${view.score.them.points} (${view.score.them.advantages} adv)`;
  const trimmed = moments.slice(-12);
  const keyMistake = [...trimmed].reverse().find(m => m.kind === "mistake");
  const summary = view.beats.length
    ? `${view.beats.length} beats, ${Math.round(view.t)} s. ${scoreLine}. ${graded.summary}${keyMistake ? ` Key lesson: ${keyMistake.text}` : ""}${last?.terminal ? ` ${last.terminal.note}` : view.over ? " Round over." : ""}`
    : "No beats yet. Build the position, then commit.";
  return { summary, moments: trimmed, evidence };
}
