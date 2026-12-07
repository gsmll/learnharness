/**
 * Situation-RPG engine. Pure: no I/O, no clock unless injected, no globals. Works with any `World`, including a
 * partially authored one (outcomes may point at situations that are not written yet).
 *
 * - `available()` splits a situation's options into legal / illegal under the ruleset and adds blocked moves,
 *   threats and mastery hints.
 * - `choose()` resolves an option by weighted outcome. In Live mode only the opponent level moves the weights: the
 *   learner's mastery is *not* fed back into the dice (that made luck a rich-get-richer loop). The decision is graded
 *   before the roll by `scoreDecision`, and that grade — not the result — is what mastery evidence records.
 *   In Explore mode the authored weights stand, a specific outcome can be forced ("what if"), and the run can be
 *   rewound freely.
 * - `hesitate()` lets the opponent act first when the learner has the initiative taken from them.
 */
import { RULESET_LABEL, type Legal, type MasteryState, type OpponentLevel, type PlayMode, type Ruleset, type RunRecord, type RunStep } from "../types.ts";
import { scoreDecision, type DecisionScore } from "./decide.ts";
import type { Blocked, Option, Outcome, OutcomeLabel, Situation, Threat, World } from "./types.ts";

// ---- seeded RNG -----------------------------------------------------------------------------------------------------
/** mulberry32. `draws` lets a persisted run continue the same stream. */
export class Rng {
  private a: number;
  draws = 0;
  constructor(readonly seed: number, draws = 0) {
    this.a = seed | 0;
    for (let i = 0; i < draws; i++) this.next();
  }
  next(): number {
    this.draws++;
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

/** Index of the weighted pick. Zero or negative weights never win unless nothing else can. */
export function pickWeighted(weights: number[], rng: Pick<Rng, "next">): number {
  const total = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (!(total > 0)) return Math.min(weights.length - 1, Math.floor(rng.next() * weights.length));
  let x = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= Math.max(0, weights[i]!);
    if (x < 0) return i;
  }
  return weights.length - 1;
}

// ---- world index ----------------------------------------------------------------------------------------------------
export interface WorldIndex {
  world: World;
  sit: Map<string, Situation>;
  option: Map<string, Option>;
  threat: Map<string, Threat>;
  optionsFrom: Map<string, Option[]>;
  blockedFrom: Map<string, Blocked[]>;
  threatsFrom: Map<string, Threat[]>;
}
export function indexWorld(world: World): WorldIndex {
  const push = <T>(m: Map<string, T[]>, k: string, v: T) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
  const ix: WorldIndex = {
    world, sit: new Map(), option: new Map(), threat: new Map(), optionsFrom: new Map(), blockedFrom: new Map(), threatsFrom: new Map(),
  };
  for (const s of world.situations) ix.sit.set(s.id, s);
  for (const o of world.options) { ix.option.set(o.id, o); push(ix.optionsFrom, o.from, o); }
  for (const b of world.blocked) push(ix.blockedFrom, b.from, b);
  for (const t of world.threats) { ix.threat.set(t.id, t); push(ix.threatsFrom, t.from, t); }
  return ix;
}

// ---- environment (legality and mastery come from the graph and the store) ---------------------------------------------
export interface MasteryLookup { state: MasteryState; decaying?: boolean }
export interface EngineEnv {
  /** Legality of a graph node/edge under a ruleset, used when an option has no `legality` of its own. */
  legality?: (graphId: string, ruleset: Ruleset) => Legal | undefined;
  mastery?: (graphId: string) => MasteryLookup | undefined;
  /** Hard requirements the learner is missing for this option (graph prerequisites, sim needs). */
  missingRequires?: (option: Option, situation: Situation) => string[] | undefined;
}

// ---- weights ----------------------------------------------------------------------------------------------------------
const LEVEL_FACTOR: Record<OpponentLevel, number> = { beginner: 1.4, equal: 1, advanced: 0.65 };

/** Skill multiplier for an option: the opponent's level only. Mastery is deliberately not an input. */
export function skillFactor(level: OpponentLevel): number {
  return LEVEL_FACTOR[level];
}

export interface OutcomeView {
  index: number;
  outcome: Outcome;
  /** Share after Live adjustments (equals `base` in Explore). */
  probability: number;
  /** Share of the authored weights. */
  base: number;
  /** False when the target situation is not authored yet. */
  authored: boolean;
}

/** Adjusted outcome probabilities. Successes scale with the opponent level, failures with its inverse, partials with its root. */
export function adjustOutcomes(outcomes: Outcome[], opts: { mode: PlayMode; level: OpponentLevel }): { base: number[]; probability: number[] } {
  const norm = (ws: number[]) => { const t = ws.reduce((s, w) => s + w, 0) || 1; return ws.map(w => w / t); };
  const base = norm(outcomes.map(o => Math.max(0, o.weight)));
  if (opts.mode === "explore") return { base, probability: base };
  const f = skillFactor(opts.level);
  const adj = outcomes.map(o => Math.max(0, o.weight) * (o.label === "success" ? f : o.label === "partial" ? Math.sqrt(f) : 1 / f));
  return { base, probability: norm(adj) };
}

// ---- availability -----------------------------------------------------------------------------------------------------
export interface OptionView {
  option: Option;
  /** Chance of a clean success (Live: adjusted by the opponent level only). */
  likelihood: number;
  /** Chance of a partial result. */
  partial: number;
  /** Every success outcome returns to this same situation: it buys time, it does not advance. */
  holds: boolean;
  outcomes: OutcomeView[];
  /** Legality is `check` under this ruleset: verify the rulebook. */
  uncertain: boolean;
  mastery?: MasteryLookup;
  /** Short mastery-based advice, if any. */
  hint?: string;
  /** Threat ids this option answers. */
  answers: string[];
}

/** The same situation is the target of every success outcome. */
export function holdsPosition(o: Option, situation: Situation): boolean {
  const successes = o.outcomes.filter(x => x.label === "success" && x.weight > 0);
  return successes.length > 0 && successes.every(x => x.to === situation.id);
}
export interface IllegalView { option: Option; reason: string }
export type TerminalInfo = NonNullable<Situation["terminal"]> & { situationId: string };
export interface Available {
  situation: Situation;
  options: OptionView[];
  illegal: IllegalView[];
  blocked: Blocked[];
  threats: Threat[];
  hints: string[];
  /** Non-terminal with no legal option: the UI must offer a reset. */
  stuck: boolean;
  terminal: TerminalInfo | null;
}

export interface Config { ruleset: Ruleset; mode: PlayMode; level: OpponentLevel }

function masteryHint(m: MasteryLookup | undefined): string | undefined {
  if (!m || m.state === "unknown") return "New to you: expect to fail it a few times.";
  if (m.state === "failing") return "You have been failing this: re-check the requirements first.";
  if (m.decaying) return "Fading from memory: a good one to refresh.";
  if (m.state === "hit-live") return "You have hit this live.";
  return undefined;
}

export function availableFor(ix: WorldIndex, sit: Situation, cfg: Config, env: EngineEnv = {}): Available {
  const options: OptionView[] = [];
  const illegal: IllegalView[] = [];
  const threats = ix.threatsFrom.get(sit.id) ?? [];
  const answers = new Map<string, string[]>();
  for (const t of threats) for (const a of t.answers) (answers.get(a) ?? answers.set(a, []).get(a)!).push(t.id);
  const terminal: TerminalInfo | null = sit.terminal ? { ...sit.terminal, situationId: sit.id } : null;
  // Partially authored worlds: an option without outcomes cannot be resolved, so it is not offered.
  for (const o of terminal ? [] : (ix.optionsFrom.get(sit.id) ?? []).filter(x => x.outcomes.length > 0)) {
    const l = o.legality?.[cfg.ruleset] ?? (o.graphId ? env.legality?.(o.graphId, cfg.ruleset) : undefined);
    if (l === "illegal") { illegal.push({ option: o, reason: `Not allowed under ${RULESET_LABEL[cfg.ruleset]}. ${o.risk}`.trim() }); continue; }
    const mastery = o.graphId ? env.mastery?.(o.graphId) : undefined;
    const adj = adjustOutcomes(o.outcomes, { mode: cfg.mode, level: cfg.level });
    const outcomes = o.outcomes.map((outcome, index): OutcomeView => ({ index, outcome, probability: adj.probability[index]!, base: adj.base[index]!, authored: ix.sit.has(outcome.to) }));
    const sum = (label: OutcomeLabel) => outcomes.filter(x => x.outcome.label === label).reduce((s, x) => s + x.probability, 0);
    const hint = masteryHint(mastery);
    options.push({
      option: o, likelihood: sum("success"), partial: sum("partial"), holds: holdsPosition(o, sit), outcomes, uncertain: l === "check", answers: answers.get(o.id) ?? [],
      ...(mastery ? { mastery } : {}), ...(hint ? { hint } : {}),
    });
  }
  // An "illegal" blocked entry only applies where it is actually illegal.
  const blocked = (ix.blockedFrom.get(sit.id) ?? []).filter(b => b.kind !== "illegal" || !b.legality || b.legality[cfg.ruleset] !== "legal");
  const hints: string[] = [];
  if (sit.initiative === "them") hints.push("They have the initiative: answer the threat; waiting hands them the first move.");
  if (sit.danger >= 3) hints.push("Danger is maximal: survive first, improve second.");
  const failing = options.filter(x => x.mastery?.state === "failing").length;
  if (failing) hints.push(`${failing} option${failing > 1 ? "s" : ""} here you have been failing.`);
  return { situation: sit, options, illegal, blocked, threats, hints, stuck: !terminal && options.length === 0, terminal };
}

/** Grade one option in its situation. Exported so the UI and tests can ask the same rubric the engine uses. */
export function gradeChoice(ix: WorldIndex, sit: Situation, optionId: string, cfg: Config, env: EngineEnv = {}, why?: string): DecisionScore {
  const avail = availableFor(ix, sit, cfg, env);
  const illegal = new Set(avail.illegal.map(x => x.option.id));
  return scoreDecision(sit, optionId, {
    options: avail.options.map(x => x.option),
    allOptions: (ix.optionsFrom.get(sit.id) ?? []).filter(o => o.outcomes.length > 0),
    threats: avail.threats,
    blocked: avail.blocked,
    situations: id => ix.sit.get(id),
    illegal: o => illegal.has(o.id),
    missing: o => env.missingRequires?.(o, sit) ?? [],
    ...(why ? { why } : {}),
  });
}

function hesitationDecision(sit: Situation, threats: Threat[]): DecisionScore {
  return {
    rating: threats.length ? 1 : 2,
    acceptable: false,
    reasons: [threats.length ? `They have the initiative: waiting hands them ${threats[0]!.name.toLowerCase()}.` : "You had the initiative; waiting gives it away."],
    matchedOptionId: null,
    matchedOptionName: null,
    threatAnswers: [],
    holds: true,
    cueMissed: threats[0]?.tell ?? null,
    expert: [],
    rubric: { requires: [], threats: threats.map(t => `${t.name}: ${t.tell}`), principles: sit.principles },
    matchedPrinciple: null,
  };
}

// ---- engine -----------------------------------------------------------------------------------------------------------
export interface ChoiceResult {
  step: RunStep;
  from: Situation;
  /** Undefined when the target is not authored yet. */
  to: Situation | undefined;
  option?: Option;
  threat?: Threat;
  outcome?: Outcome;
  /** False when the target situation does not exist yet: the run stays where it is. */
  advanced: boolean;
  /** The opponent moved first (hesitation). */
  forced: boolean;
  /** The decision was graded before the outcome was rolled. Evidence comes from this, never from the label. */
  decision: DecisionScore;
  /** The odds the learner was shown (or would have been shown) at commit time. */
  chance: { success: number; partial: number; holds: boolean } | null;
  terminal: TerminalInfo | null;
}

export interface EngineOptions {
  world: World | WorldIndex;
  start?: string;
  ruleset?: Ruleset;
  mode?: PlayMode;
  level?: OpponentLevel;
  seed?: number;
  draws?: number;
  env?: EngineEnv;
  steps?: RunStep[];
  now?: () => number;
}

function isIndex(w: World | WorldIndex): w is WorldIndex { return "sit" in w && w.sit instanceof Map; }

export class Engine {
  readonly ix: WorldIndex;
  readonly start: string;
  readonly seed: number;
  ruleset: Ruleset;
  mode: PlayMode;
  level: OpponentLevel;
  env: EngineEnv;
  steps: RunStep[];
  rng: Rng;
  private readonly now: () => number;

  constructor(o: EngineOptions) {
    this.ix = isIndex(o.world) ? o.world : indexWorld(o.world);
    this.start = o.start ?? this.ix.world.start;
    this.ruleset = o.ruleset ?? "ibjjf-white";
    this.mode = o.mode ?? "explore";
    this.level = o.level ?? "equal";
    this.seed = o.seed ?? 1;
    this.rng = new Rng(this.seed, o.draws ?? 0);
    this.env = o.env ?? {};
    this.steps = o.steps ? [...o.steps] : [];
    // A run with a Live step stays Live even if a caller edits the record's mode: the mode is the contract that
    // the moves stick and that no retry can farm fresh evidence.
    if (this.steps.some(s => s.mode === "live")) this.mode = "live";
    this.now = o.now ?? (() => 0);
  }

  static restore(world: World | WorldIndex, run: RunRecord, env: EngineEnv = {}, now?: () => number): Engine {
    return new Engine({ world, start: run.start, ruleset: run.ruleset, mode: run.mode, level: run.level, seed: run.seed, draws: run.draws, steps: run.steps, env, ...(now ? { now } : {}) });
  }

  get config(): Config { return { ruleset: this.ruleset, mode: this.mode, level: this.level }; }
  get currentId(): string { return this.steps.length ? this.steps[this.steps.length - 1]!.to : this.start; }
  situation(id = this.currentId): Situation | undefined { return this.ix.sit.get(id); }
  /** The terminal the run sits in, if any. */
  terminal(): TerminalInfo | null {
    const s = this.situation();
    return s?.terminal ? { ...s.terminal, situationId: s.id } : null;
  }
  available(id = this.currentId): Available | undefined {
    const s = this.situation(id);
    return s ? availableFor(this.ix, s, this.config, this.env) : undefined;
  }

  /** The learner acts. `outcomeIndex` forces an outcome in Explore mode ("what if"); it is ignored in Live. */
  choose(optionId: string, rng: Pick<Rng, "next"> = this.rng, opts: { outcomeIndex?: number } = {}): ChoiceResult {
    const from = this.requireSituation();
    if (from.terminal) throw new Error("This run has ended. Restart or rewind.");
    const option = this.ix.option.get(optionId);
    if (!option || option.from !== from.id) throw new Error(`${optionId} is not an option here.`);
    const avail = availableFor(this.ix, from, this.config, this.env);
    if (avail.illegal.some(x => x.option.id === optionId)) throw new Error(`${option.name} is not allowed under ${RULESET_LABEL[this.ruleset]}.`);
    // Hesitation on a threatened position: the opponent moves first.
    if (option.kind === "wait" && from.initiative === "them" && avail.threats.length) return this.hesitate(rng, {}, option);
    const view = avail.options.find(x => x.option.id === optionId)!;
    const decision = gradeChoice(this.ix, from, optionId, this.config, this.env);
    let index: number;
    if (opts.outcomeIndex !== undefined && this.mode === "explore") {
      if (!Number.isInteger(opts.outcomeIndex) || opts.outcomeIndex < 0 || opts.outcomeIndex >= option.outcomes.length) throw new Error("Unknown outcome.");
      index = opts.outcomeIndex;
    } else index = pickWeighted(view.outcomes.map(x => x.probability), rng);
    const outcome = option.outcomes[index]!;
    return this.apply(from, { kind: "option", optionId, outcomeIndex: index, to: outcome.to, label: outcome.label }, {
      option, outcome, decision, chance: { success: view.likelihood, partial: view.partial, holds: view.holds },
    });
  }

  /** The learner hesitates ("wait" / no answer). With threats present the opponent acts, weighted by threat weights. */
  hesitate(rng: Pick<Rng, "next"> = this.rng, opts: { threatId?: string } = {}, waitOption?: Option): ChoiceResult {
    const from = this.requireSituation();
    if (from.terminal) throw new Error("This run has ended. Restart or rewind.");
    const threats = this.ix.threatsFrom.get(from.id) ?? [];
    const available = availableFor(this.ix, from, this.config, this.env);
    const wait = waitOption ?? available.options.find(y => y.option.kind === "wait")?.option;
    const waitView = wait ? available.options.find(y => y.option.id === wait.id) : undefined;
    const decision = wait ? gradeChoice(this.ix, from, wait.id, this.config, this.env) : hesitationDecision(from, threats);
    const chance = waitView ? { success: waitView.likelihood, partial: waitView.partial, holds: waitView.holds } : null;
    if (!threats.length) {
      const step: RunStep = { from: from.id, kind: "stall", outcomeIndex: 0, to: from.id, label: "stall", mode: this.mode, t: this.now() };
      this.steps.push(step);
      return { step, from, to: from, ...(waitOption ? { option: waitOption } : {}), advanced: true, forced: false, decision, chance, terminal: null };
    }
    let threat: Threat | undefined;
    if (opts.threatId !== undefined && this.mode === "explore") {
      threat = threats.find(t => t.id === opts.threatId);
      if (!threat) throw new Error("Unknown threat.");
    } else threat = threats[pickWeighted(threats.map(t => t.weight), rng)]!;
    return this.apply(from, { kind: "threat", threatId: threat.id, outcomeIndex: 0, to: threat.to, label: "threat" }, { threat, ...(waitOption ? { option: waitOption } : {}), decision, chance });
  }

  private apply(from: Situation, partial: Omit<RunStep, "from" | "mode" | "t">, extra: { option?: Option; outcome?: Outcome; threat?: Threat; decision: DecisionScore; chance: ChoiceResult["chance"] }): ChoiceResult {
    const step: RunStep = { from: from.id, ...partial, mode: this.mode, t: this.now() };
    const to = this.ix.sit.get(step.to);
    if (to) this.steps.push(step);
    return {
      step, from, to, ...extra, advanced: !!to, forced: partial.kind === "threat",
      terminal: to?.terminal ? { ...to.terminal, situationId: to.id } : null,
    };
  }

  private requireSituation(): Situation {
    const s = this.situation();
    if (!s) throw new Error(`Situation ${this.currentId} is not authored yet.`);
    return s;
  }

  // ---- rewind ---------------------------------------------------------------------------------------------------------
  /** Live commits you to your moves: a run with any Live step cannot rewind, switch to Explore and retry, or edit its mode. */
  modeLocked(): boolean {
    return this.steps.some(s => s.mode === "live");
  }
  /** Explore rewinds freely. A Live run is locked once it has a step; it never rewinds, not even after the end. */
  canRewind(): boolean {
    if (!this.steps.length || this.modeLocked()) return false;
    return this.mode === "explore";
  }
  rewind(n = 1): boolean {
    if (!this.canRewind()) return false;
    this.steps.splice(Math.max(0, this.steps.length - Math.max(1, n)));
    return true;
  }
  /** Return to the situation before step `index` (0 = the first step is undone). */
  rewindTo(index: number): boolean {
    if (!this.canRewind() || !Number.isInteger(index) || index < 0 || index >= this.steps.length) return false;
    this.steps.splice(index);
    return true;
  }

  /** The learner's path as situation ids with the step that led into each (the first has none). */
  path(): { situationId: string; via: RunStep | null }[] {
    return [{ situationId: this.start, via: null }, ...this.steps.map(s => ({ situationId: s.to, via: s }))];
  }
  /** Begin again from `start` (default: the original start), keeping settings and the random stream. */
  restart(start?: string): Engine {
    return new Engine({ world: this.ix, start: start ?? this.start, ruleset: this.ruleset, mode: this.mode, level: this.level, seed: this.seed, draws: this.rng.draws, env: this.env, now: this.now });
  }
}
