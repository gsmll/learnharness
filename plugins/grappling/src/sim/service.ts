/**
 * Roll backend: the persisted sessions, the deterministic Roll instances rebuilt from their records, and the
 * `roll.*` handlers. All mechanics live in the sim core; this file owns storage, validation and evidence.
 */
import { randomUUID } from "node:crypto";
import { effectiveLegality, type GraphIndex } from "../graph.ts";
import { applyEvent, evidenceTarget } from "../mastery.ts";
import { scoreDecision, seedOf, type DecisionContext } from "../rpg/decide.ts";
import type { Option } from "../rpg/types.ts";
import type { WorldIndex } from "../rpg/engine.ts";
import { situationList } from "../rpg/view.ts";
import { ROLL_HISTORY_LIMIT } from "../store.ts";
import {
  OPPONENT_LEVELS, RULESETS, type RollMode, type RollPrefs, type RollSessionRecord, type Settings, type Store,
} from "../types.ts";
import type { CreateRoll, Roll, RollReview } from "./api.ts";
import type { Choice, PlanStep, RollConfig, RollView } from "./types.ts";
import { SIM } from "./annot/index.ts";
import type {
  RollListEntry, RollReviewResponse, RollSetupResponse, RollStartRequest, RollStepResponse, RollViewResponse, RollWhatIfResponse,
} from "../ui/roll/wire.ts";

/** The functions the sim core exposes. Loaded lazily so the rest of the plugin still builds and runs without it. */
export interface SimModule {
  createRoll: CreateRoll;
  reviewRoll(roll: Roll): RollReview;
}

export interface RollServiceDeps {
  store(): Store;
  save(): void;
  emit(topic: string): void;
  now(): number;
  graph(): GraphIndex;
  world: WorldIndex;
  settings(): Settings;
  /** Inject a fake in tests; `null` forces the missing-engine path. Defaults to a lazy import. */
  sim?: SimModule | null;
}

const ENGINE_MISSING = "The roll engine is not part of this build yet.";
const ROLL_STYLES = ["pressure-passer", "guard-player", "wrestler", "leg-locker", "balanced"] as const;
const MAX_PLAN = 12;

let simLoading: Promise<SimModule | null> | undefined;
function loadSimModule(): Promise<SimModule | null> {
  simLoading ??= (async () => {
    try {
      // The sim core is built in parallel. A missing module is a calm placeholder, not a crash.
      // @ts-ignore optional until src/sim/engine.ts exists
      const m = (await import("./engine.ts")) as Partial<SimModule>;
      return typeof m.createRoll === "function" && typeof m.reviewRoll === "function" ? (m as SimModule) : null;
    } catch { return null; }
  })();
  return simLoading;
}

function obj(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Expected an input object");
  return v as Record<string, unknown>;
}
function str(v: unknown, name: string, max = 4000): string {
  if (typeof v !== "string" || !v.trim()) throw new Error(`${name} is required`);
  if (v.length > max) throw new Error(`${name} is too long`);
  return v.trim();
}
function finiteNumber(value: unknown, name: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${name} must be between ${min} and ${max}`);
  return n;
}
function parseChoice(value: unknown): Choice {
  const c = obj(value);
  if (c.kind === "wait") return { kind: "wait" };
  if (c.kind === "option" || c.kind === "micro") {
    const id = typeof c.id === "string" ? c.id.trim() : "";
    if (!id) throw new Error("choice.id is required");
    if (id.length > 200) throw new Error("choice.id is too long");
    return { kind: c.kind, id };
  }
  throw new Error("choice.kind must be option, micro or wait");
}
function parsePlan(value: unknown): PlanStep[] {
  if (!Array.isArray(value)) throw new Error("plan must be an array");
  if (value.length > MAX_PLAN) throw new Error(`A plan holds at most ${MAX_PLAN} steps.`);
  return value.map(raw => {
    const step = obj(raw);
    const ifTheyDo = step.ifTheyDo;
    if (ifTheyDo !== undefined && !Array.isArray(ifTheyDo)) throw new Error("ifTheyDo must be an array of action tags");
    const tags = (ifTheyDo as unknown[] | undefined)?.map(tag => {
      if (typeof tag !== "string" || !tag.trim()) throw new Error("ifTheyDo tags must be non-empty strings");
      return tag.trim().slice(0, 80);
    }).slice(0, 8);
    return { choice: parseChoice(step.choice), ...(tags && tags.length ? { ifTheyDo: tags } : {}) };
  });
}

/** All roll behaviour. The host service delegates the `roll.*` handlers here. */
export class RollService {
  /** Live Roll instances, rebuilt from their records after a restart. */
  private readonly cache = new Map<string, { meta: RollSessionRecord; roll: Roll }>();
  /** The sim module that built each roll, so terminal evidence can be written without another import. */
  private readonly modules = new Map<string, SimModule>();

  constructor(private readonly deps: RollServiceDeps) {}

  private get data(): Store { return this.deps.store(); }
  private async sim(): Promise<SimModule | null> {
    if (this.deps.sim !== undefined) return this.deps.sim;
    return loadSimModule();
  }

  handlers(): Record<string, (input: unknown) => unknown | Promise<unknown>> {
    return {
      "roll.setup": () => this.setup(),
      "roll.start": input => this.start(input),
      "roll.step": input => this.step(input),
      "roll.plan": input => this.plan(input),
      "roll.rewind": input => this.rewind(input),
      "roll.whatif": input => this.whatIf(input),
      "roll.view": input => this.view(input),
      "roll.review": input => this.review(input),
      "roll.blind": input => this.blind(input),
      "roll.list": () => this.list(),
      "roll.resume": input => this.resume(input),
      "roll.abandon": input => this.abandon(input),
    };
  }

  /** What the app's shared state needs for a "roll in progress" dot, including the graph position for the Map. */
  activeRoll(): { id: string; beats: number; over: boolean; positionId?: string } | null {
    const id = this.data.activeRoll;
    const meta = id ? this.data.rolls.find(roll => roll.id === id) : undefined;
    if (!meta) return null;
    const positionId = this.deps.world.world.situations.find(s => s.id === meta.summary.situationId)?.positionId;
    return { id: meta.id, beats: meta.summary.beats, over: meta.status === "over", ...(positionId ? { positionId } : {}) };
  }

  /** Setup defaults: last-used values, then fixed sane defaults, then the learner's ruleset. */
  private defaults(): RollPrefs {
    const p = this.data.rollPrefs;
    return {
      start: p?.start ?? "",
      style: p?.style ?? "balanced",
      level: p?.level ?? "equal",
      opponentKg: p?.opponentKg ?? 75,
      roundSeconds: p?.roundSeconds ?? 300,
      decisionSeconds: p?.decisionSeconds ?? 0,
      ruleset: p?.ruleset ?? this.deps.settings().ruleset,
      mode: p?.mode ?? "practice",
    };
  }

  private resolveConfig(input: unknown): { config: RollConfig; mode: RollMode } {
    const raw = (input && typeof input === "object" ? input : {}) as RollStartRequest;
    const d = this.defaults();
    const start = raw.start === undefined ? d.start : String(raw.start);
    const resolvedStart = start || this.deps.world.world.start;
    if (!this.deps.world.sit.has(resolvedStart)) throw new Error(`Unknown start situation ${resolvedStart}.`);
    const style = raw.style === undefined ? d.style : ROLL_STYLES.find(x => x === raw.style);
    if (!style) throw new Error("style must be pressure-passer, guard-player, wrestler, leg-locker or balanced");
    const level = raw.level === undefined ? d.level : OPPONENT_LEVELS.find(x => x === raw.level);
    if (!level) throw new Error("level must be beginner, equal or advanced");
    const ruleset = raw.ruleset === undefined ? d.ruleset : RULESETS.find(x => x === raw.ruleset);
    if (!ruleset) throw new Error("Unknown ruleset.");
    const opponentKg = raw.opponentKg === undefined ? d.opponentKg : finiteNumber(raw.opponentKg, "opponentKg", 30, 200);
    const roundSeconds = raw.roundSeconds === undefined ? d.roundSeconds : finiteNumber(raw.roundSeconds, "roundSeconds", 30, 1800);
    const decisionRaw = raw.decisionSeconds === undefined ? d.decisionSeconds : Number(raw.decisionSeconds);
    if (decisionRaw !== 0 && (!Number.isFinite(decisionRaw) || decisionRaw < 3 || decisionRaw > 60)) throw new Error("decisionSeconds must be 0 (untimed) or between 3 and 60");
    const mode: RollMode = raw.mode === undefined ? d.mode : raw.mode === "live" || raw.mode === "practice" ? raw.mode : (() => { throw new Error("mode must be live or practice"); })();
    const seed = Number.isInteger(raw.seed) ? Math.abs(raw.seed as number) % 2 ** 31 : Math.floor(Math.random() * 2 ** 31);
    const learnerKg = Math.round(this.deps.settings().profile.weightLb * 0.45359237 * 10) / 10;
    return {
      mode,
      config: { ruleset, style, level, opponentKg, learnerKg, roundSeconds, decisionSeconds: decisionRaw, start: resolvedStart, seed },
    };
  }

  private find(id: unknown): RollSessionRecord | undefined {
    if (typeof id === "string" && id) {
      const meta = this.data.rolls.find(roll => roll.id === id);
      if (!meta) throw new Error("Unknown roll.");
      return meta;
    }
    return this.data.activeRoll ? this.data.rolls.find(roll => roll.id === this.data.activeRoll) : undefined;
  }

  private require(id: unknown): RollSessionRecord {
    const meta = this.find(id);
    if (!meta) throw new Error("No roll yet. Start one from the setup screen.");
    return meta;
  }

  /** Rebuild a Roll from its persisted record (deterministic), or reuse the live instance. */
  private async rollFor(meta: RollSessionRecord, sim?: SimModule | null): Promise<Roll> {
    const simModule = sim ?? (await this.sim());
    if (!simModule) throw new Error(ENGINE_MISSING);
    const hit = this.cache.get(meta.id);
    if (hit && hit.meta === meta) return hit.roll;
    const roll = simModule.createRoll(this.deps.world.world, SIM, meta.config, meta.record);
    this.cache.set(meta.id, { meta, roll });
    this.modules.set(meta.id, simModule);
    return roll;
  }

  private sessionOf(meta: RollSessionRecord, view: RollView | null, ready: boolean, error?: string): RollViewResponse {
    return {
      id: meta.id, mode: meta.mode, status: meta.status, ready, view, createdAt: meta.createdAt, updatedAt: meta.updatedAt,
      ...(error ? { error } : {}),
    };
  }

  /** Persist the deterministic record plus the summary the history list reads, then notify the view. */
  private sync(meta: RollSessionRecord, roll: Roll, opts: { status?: boolean; activate?: boolean } = {}): RollView {
    const view = roll.view();
    meta.record = roll.record();
    meta.summary = { t: view.t, beats: view.beats.length, situationId: view.situationId, score: view.score };
    if (opts.status !== false) meta.status = view.over ? "over" : "active";
    meta.updatedAt = this.deps.now();
    if (opts.activate !== false) this.data.activeRoll = meta.id;
    // Evidence is timed to the terminal beat, not to opening Review (B5).
    if (meta.status === "over") this.writeEvidence(meta, roll);
    this.deps.save();
    this.deps.emit("roll-changed");
    return view;
  }

  private trim(): void {
    const excess = this.data.rolls.length - ROLL_HISTORY_LIMIT;
    if (excess <= 0) return;
    const drop = new Set(
      [...this.data.rolls]
        .filter(roll => roll.id !== this.data.activeRoll && roll.status === "over")
        .sort((a, b) => a.updatedAt - b.updatedAt)
        .slice(0, excess)
        .map(roll => roll.id),
    );
    this.data.rolls = this.data.rolls.filter(roll => !drop.has(roll.id));
  }

  private rememberPrefs(config: RollConfig, mode: RollMode): void {
    this.data.rollPrefs = {
      start: config.start === this.deps.world.world.start ? "" : config.start,
      style: config.style, level: config.level, opponentKg: config.opponentKg,
      roundSeconds: config.roundSeconds, decisionSeconds: config.decisionSeconds, ruleset: config.ruleset, mode,
    };
  }

  async setup(): Promise<RollSetupResponse> {
    const ready = !!(await this.sim());
    return {
      ready, start: this.deps.world.world.start, situations: situationList(this.data, this.deps.world), poses: this.data.journey.poses, prefs: this.defaults(),
      ...(ready ? {} : { error: ENGINE_MISSING }),
    };
  }

  async start(input: unknown): Promise<RollViewResponse> {
    const sim = await this.sim();
    if (!sim) throw new Error(ENGINE_MISSING);
    const { config, mode } = this.resolveConfig(input);
    const roll = sim.createRoll(this.deps.world.world, SIM, config);
    const view = roll.view();
    const now = this.deps.now();
    const meta: RollSessionRecord = {
      id: randomUUID(), mode, config, record: roll.record(), status: view.over ? "over" : "active",
      summary: { t: view.t, beats: view.beats.length, situationId: view.situationId, score: view.score },
      createdAt: now, updatedAt: now,
    };
    this.data.rolls.push(meta);
    this.data.activeRoll = meta.id;
    this.rememberPrefs(config, mode);
    this.trim();
    this.cache.set(meta.id, { meta, roll });
    this.modules.set(meta.id, sim);
    this.deps.save();
    this.deps.emit("roll-changed");
    return this.sessionOf(meta, view, true);
  }

  async step(input: unknown): Promise<RollStepResponse> {
    const i = obj(input);
    const meta = this.require(i.id);
    if (meta.status === "over") throw new Error("This roll is over. Review it or start another.");
    const roll = await this.rollFor(meta);
    const beat = roll.step(parseChoice(i.choice));
    const view = this.sync(meta, roll);
    return { ...this.sessionOf(meta, view, true), beat };
  }

  async plan(input: unknown): Promise<RollViewResponse> {
    const i = obj(input);
    const meta = this.require(i.id);
    if (meta.status === "over") throw new Error("This roll is over.");
    const plan = parsePlan(i.plan);
    const roll = await this.rollFor(meta);
    roll.setPlan(plan);
    return this.sessionOf(meta, this.sync(meta, roll), true);
  }

  async rewind(input: unknown): Promise<RollViewResponse> {
    const i = obj(input);
    const meta = this.require(i.id);
    if (meta.mode !== "practice") throw new Error("Live rolls commit you to your moves. Start a practice roll to rewind.");
    const n = i.n === undefined ? 1 : finiteNumber(i.n, "n", 1, 50);
    const roll = await this.rollFor(meta);
    roll.rewind(n);
    return this.sessionOf(meta, this.sync(meta, roll), true);
  }

  async whatIf(input: unknown): Promise<RollWhatIfResponse> {
    const i = obj(input);
    const meta = this.require(i.id);
    if (meta.mode !== "practice") throw new Error("What-if is a practice tool. Start a practice roll.");
    if (meta.status === "over") throw new Error("This roll is over.");
    const opponentTag = str(i.opponentTag, "opponentTag", 80);
    const roll = await this.rollFor(meta);
    const beat = roll.whatIf(parseChoice(i.choice), opponentTag);
    return { beat, view: roll.view() };
  }

  async view(input: unknown): Promise<RollViewResponse> {
    const i = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    let meta: RollSessionRecord | undefined;
    try { meta = this.find(i.id); } catch { meta = undefined; }
    const sim = await this.sim();
    if (!meta) return { id: null, mode: "practice", status: "active", ready: !!sim, view: null, createdAt: 0, updatedAt: 0, ...(sim ? {} : { error: ENGINE_MISSING }) };
    if (!sim) return this.sessionOf(meta, null, false, ENGINE_MISSING);
    const roll = await this.rollFor(meta, sim);
    return this.sessionOf(meta, roll.view(), true);
  }

  /**
   * Grade a Blind answer against the authored situation with `scoreDecision`,
   * write decide-channel evidence, and return the choice the UI may commit. The
   * dice are not an input: the read is the rep.
   */
  async blind(input: unknown) {
    const i = obj(input);
    const meta = this.require(i.id);
    if (meta.status === "over") throw new Error("This roll is over.");
    const text = str(i.text, "text", 2000);
    const roll = await this.rollFor(meta);
    const view = roll.view();
    const sit = this.deps.world.sit.get(view.situationId);
    if (!sit) throw new Error("The current situation is not authored, so it cannot be graded.");
    const ix = this.deps.graph();
    const worldOptions = this.deps.world.optionsFrom.get(sit.id) ?? [];
    const worldById = new Map(worldOptions.map(o => [o.id, o]));
    const offered = view.choices.flatMap(c => {
      if (c.choice.kind === "wait") return [];
      const option = c.choice.kind === "option" ? worldById.get(c.choice.id) : undefined;
      return option ? [option] : [];
    });
    const options = offered.length ? offered : worldOptions;
    const missingByOption = new Map(view.choices.flatMap(c => c.choice.kind === "wait" ? [] : [[c.choice.id, c.missing.map(m => m.why)] as const]));
    const ctx: DecisionContext = {
      options,
      allOptions: worldOptions,
      threats: this.deps.world.threatsFrom.get(sit.id) ?? [],
      blocked: this.deps.world.blockedFrom.get(sit.id) ?? [],
      situations: id => this.deps.world.sit.get(id),
      missing: option => missingByOption.get(option.id) ?? [],
      illegal: option => {
        if (!option.graphId) return false;
        const item = ix.node.get(option.graphId) ?? ix.edge.get(option.graphId);
        return !!item && effectiveLegality(ix, item, meta.config.ruleset) === "illegal";
      },
      principleName: id => ix.node.get(id)?.name ?? id.replace(/^p\./, "").replace(/-/g, " "),
      seed: seedOf(sit.id),
    };
    const score = scoreDecision(sit, text, ctx);
    const matched = score.matchedOptionId ? (worldById.get(score.matchedOptionId) ?? options.find(o => o.id === score.matchedOptionId)) : undefined;
    const target = matched ? evidenceTarget(matched, sit, ix) : evidenceTarget({}, sit, ix);
    if (target) {
      this.data.mastery[target] = applyEvent(this.data.mastery[target], {
        kind: "decide", rating: score.rating, source: "roll",
        note: `Roll blind: ${score.matchedOptionName ?? "no match"}${score.cueMissed ? ` · cue: ${score.cueMissed}` : ""}`,
      }, this.deps.now());
      this.deps.save();
      this.deps.emit("mastery-changed");
    }
    const viewChoice = matched ? view.choices.find(c => c.choice.kind !== "wait" && c.choice.id === matched.id) : undefined;
    return { score, choice: viewChoice?.choice ?? null, situationId: sit.id };
  }

  async review(input: unknown): Promise<RollReviewResponse> {
    const i = obj(input);
    const meta = this.require(i.id);
    const sim = await this.sim();
    if (!sim) throw new Error(ENGINE_MISSING);
    const roll = await this.rollFor(meta, sim);
    const review = sim.reviewRoll(roll);
    // Normally already written on the terminal beat; this catches rolls finished before that change.
    const recorded = this.writeEvidence(meta, roll, review.evidence);
    const view = this.sync(meta, roll, { status: false, activate: false });
    return { review, view, recorded };
  }

  /** Write the roll's graph evidence once. Called on the terminal beat, on abandon, and as a review fallback. */
  private writeEvidence(meta: RollSessionRecord, roll: Roll, evidence?: RollReview["evidence"]): number {
    if (meta.reviewed) return 0;
    const rows = evidence ?? this.modules.get(meta.id)?.reviewRoll(roll).evidence ?? [];
    const ix = this.deps.graph();
    const now = this.deps.now();
    let recorded = 0;
    for (const row of rows) {
      if (!row || typeof row.graphId !== "string") continue;
      if (!ix.node.has(row.graphId) && !ix.edge.has(row.graphId)) continue;
      this.data.mastery[row.graphId] = applyEvent(this.data.mastery[row.graphId], {
        kind: "sim", rating: row.success ? 3 : 1, source: "roll", note: "Cerebral roll: decision rehearsal",
      }, now);
      recorded++;
    }
    meta.reviewed = true;
    this.deps.save();
    if (recorded) this.deps.emit("mastery-changed");
    return recorded;
  }

  list(): RollListEntry[] {
    return [...this.data.rolls]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(meta => ({
        id: meta.id, mode: meta.mode, status: meta.status, config: meta.config,
        t: meta.summary.t, beats: meta.summary.beats, situationId: meta.summary.situationId,
        situationName: this.deps.world.sit.get(meta.summary.situationId)?.name ?? meta.summary.situationId,
        score: meta.summary.score, createdAt: meta.createdAt, updatedAt: meta.updatedAt,
      }));
  }

  async resume(input: unknown): Promise<RollViewResponse> {
    const i = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const meta = this.require(i.id);
    this.data.activeRoll = meta.id;
    this.deps.save();
    this.deps.emit("roll-changed");
    return this.view({ id: meta.id });
  }

  /** Start over from setup without pretending the roll was finished: keep it in history as ended, with its evidence. */
  async abandon(input: unknown): Promise<null> {
    const meta = this.require(obj(input).id);
    if (!meta.reviewed) {
      try { this.writeEvidence(meta, await this.rollFor(meta)); } catch { /* the engine is optional */ }
    }
    meta.status = "over";
    meta.updatedAt = this.deps.now();
    if (this.data.activeRoll === meta.id) delete this.data.activeRoll;
    this.cache.delete(meta.id);
    this.deps.save();
    this.deps.emit("roll-changed");
    return null;
  }
}
