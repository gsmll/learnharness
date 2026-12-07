import type { TSchema } from "typebox";
import { plainMessage } from "./messages.ts";
import { randomUUID } from "node:crypto";
import type { PluginAgentService, PluginModelSpec, PluginWorkerService } from "learnharness-plugin-api";
import {
  buildSparOpening, graphQueryTool, masteryReport, queryGraph, recordTaught, sparTools, SPAR_INSTRUCTIONS, type ToolDeps,
} from "./agents.ts";
import {
  applyDebrief, confirmProposal, DEBRIEF_INSTRUCTIONS, DEBRIEF_RESULT_SCHEMA, DEBRIEF_WORKER_ID, runDebrief, validateDebriefResult, type DebriefDeps, type DebriefWorkers,
} from "./debrief.ts";
import { effectiveLegality, indexGraph, type GraphIndex } from "./graph.ts";
import { Engine, indexWorld, type ChoiceResult, type EngineEnv, type WorldIndex } from "./rpg/engine.ts";
import { buildExplainPrompt, EXPLAIN_INSTRUCTIONS, EXPLAIN_RESULT_SCHEMA, EXPLAIN_WORKER_ID, validateExplainResult, type ExplainRequest } from "./rpg/explain.ts";
import { addRun, newRunRecord, recordChoice, recordVisit, syncRun } from "./rpg/journey.ts";
import { buildReveal, buildView, situationList, type PlayChoiceResponse, type PlayViewResponse } from "./rpg/view.ts";
import type { Pose, World } from "./rpg/types.ts";
import { WORLD } from "./rpg/world/index.ts";
import { mergeGraph } from "./merged.ts";
import { computeHoles, microDrills } from "./holes.ts";
import { applyEvent, applyMark, viewAll, viewOf } from "./mastery.ts";
import { normalizeSettings, StoreFile } from "./store.ts";
import { OPPONENT_LEVELS, type Clip, type EventKind, type Mark, type MatLogEntry, type OpponentLevel, type PlayMode, type RunRecord, type Settings, type SparSession, type Store } from "./types.ts";
import type { DebriefRecord } from "./debrief.ts";

export interface ServiceHost {
  dataDirectory: string;
  workers: Pick<PluginWorkerService, "register" | "start" | "wait">;
  agents: Pick<PluginAgentService, "register" | "create" | "get" | "send" | "abort">;
  catalog(): Promise<{ models: { provider: string; id: string }[] }>;
  emit(topic: string, data?: unknown): void;
  now(): number;
  onDispose(fn: () => void): void;
  log?(message: string): void;
  /** Situation world; defaults to the authored `WORLD`. Tests inject a small fixture. */
  world?: World;
}

type Input = Record<string, unknown>;
const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
const MAX_TEXT = 60_000;

function obj(v: unknown): Input {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Expected an input object");
  return v as Input;
}
function str(v: unknown, name: string, max = 4000): string {
  if (typeof v !== "string" || !v.trim()) throw new Error(`${name} is required`);
  if (v.length > max) throw new Error(`${name} is too long`);
  return v.trim();
}

/** All plugin behaviour, with the host injected so tests can use fakes. No model calls happen unless a user-initiated handler runs. */
export class GrapplingService {
  readonly store: StoreFile;
  private cache: GraphIndex | undefined;
  private readonly unregister = new Map<string, () => void>();
  private readonly pending = new Set<Promise<unknown>>();

  /** Background debriefs are fire-and-forget for handlers; tests and shutdown can await them. */
  private track(p: Promise<unknown>, label: string): void {
    const tracked: Promise<unknown> = p.catch(error => this.host.log?.(`${label} failed: ${error instanceof Error ? error.message : String(error)}`)).finally(() => this.pending.delete(tracked));
    this.pending.add(tracked);
  }
  async idle(): Promise<void> { while (this.pending.size) await Promise.allSettled([...this.pending]); }
  readonly deps: ToolDeps;
  readonly world: WorldIndex;

  constructor(readonly host: ServiceHost) {
    this.store = new StoreFile(host.dataDirectory).load();
    this.world = indexWorld(host.world ?? WORLD);
    this.deps = {
      store: () => this.store.data,
      graph: () => this.graph(),
      save: () => this.store.save(),
      now: () => host.now(),
      notify: topic => { if (topic === "graph-changed") this.cache = undefined; host.emit(topic); },
    };
    this.recoverInterrupted();
    this.registerWorker();
    for (const s of this.store.data.spar) if (s.status === "active") this.registerSparDefinition(s);
  }

  graph(): GraphIndex {
    this.cache ??= indexGraph(mergeGraph(this.store.data.overlay));
    return this.cache;
  }
  private get data(): Store { return this.store.data; }

  /** A restart interrupts running worker tasks without replaying them; reflect that in saved records. */
  private recoverInterrupted(): void {
    let changed = false;
    const fix = (h: { debrief?: DebriefRecord }) => {
      if (h.debrief?.status === "running") { h.debrief = { status: "failed", ...(h.debrief.taskId ? { taskId: h.debrief.taskId } : {}), error: "Interrupted by a restart. Run the debrief again." }; changed = true; }
    };
    for (const e of this.data.matlog) fix(e);
    for (const s of this.data.spar) fix(s);
    if (changed) this.store.save();
  }

  private registerWorker(): void {
    const off = this.host.workers.register({
      id: DEBRIEF_WORKER_ID,
      instructions: DEBRIEF_INSTRUCTIONS,
      resultSchema: DEBRIEF_RESULT_SCHEMA as unknown as TSchema,
      tools: () => [graphQueryTool(this.deps)],
      validateResult: result => validateDebriefResult(result, this.graph()),
    });
    this.host.onDispose(off);
    const offExplain = this.host.workers.register({
      id: EXPLAIN_WORKER_ID,
      instructions: EXPLAIN_INSTRUCTIONS,
      resultSchema: EXPLAIN_RESULT_SCHEMA as unknown as TSchema,
      tools: () => [graphQueryTool(this.deps)],
      validateResult: result => validateExplainResult(result),
    });
    this.host.onDispose(offExplain);
  }

  private registerSparDefinition(s: SparSession): void {
    const id = `grappling-spar-${s.key}`;
    if (this.unregister.has(id)) return;
    const off = this.host.agents.register({ id, instructions: SPAR_INSTRUCTIONS, model: s.model, tools: sparTools(this.deps, s.key) });
    this.unregister.set(id, off);
    this.host.onDispose(off);
  }

  private async validateModel(raw: unknown): Promise<PluginModelSpec> {
    const m = obj(raw);
    const provider = str(m.provider, "model.provider", 200), id = str(m.id, "model.id", 400);
    const catalog = await this.host.catalog();
    if (!catalog.models.some(x => x.provider === provider && x.id === id)) throw new Error("Choose a model that is available in your configured connections.");
    const level = m.thinkingLevel;
    if (level !== undefined && !(typeof level === "string" && THINKING.includes(level))) throw new Error("Invalid thinking level");
    return { provider, id, ...(level !== undefined ? { thinkingLevel: level as PluginModelSpec["thinkingLevel"] } : {}) } as PluginModelSpec;
  }

  private debriefDeps(): DebriefDeps {
    return {
      workers: this.host.workers as unknown as DebriefWorkers,
      store: () => this.data,
      graph: () => this.graph(),
      save: () => this.store.save(),
      now: () => this.host.now(),
      notify: topic => this.host.emit(topic),
    };
  }

  // ---- handlers ------------------------------------------------------------------------------------------
  handlers(): Record<string, (input: unknown) => unknown | Promise<unknown>> {
    return {
      graph: () => this.graph().graph,
      state: () => this.state(),
      "settings.save": input => this.saveSettings(input),
      "mastery.mark": input => this.mark(input),
      "mastery.review": input => this.review(input),
      "matlog.list": () => this.matlogList(),
      "matlog.add": input => this.matlogAdd(input),
      "matlog.debrief": input => this.matlogDebrief(input),
      "matlog.delete": input => this.matlogDelete(input),
      "matlog.report": () => this.report(),
      "proposal.confirm": input => this.proposalConfirm(input),
      "proposal.reject": input => this.proposalReject(input),
      "spar.start": input => this.sparStart(input),
      "spar.get": input => this.sparGet(input),
      "spar.list": () => this.data.spar.map(s => ({ id: s.id, startPosition: s.startPosition, status: s.status, startedAt: s.startedAt, currentPosition: s.currentPosition, style: s.style })),
      "spar.send": input => this.sparSend(input),
      "spar.abort": input => { this.host.agents.abort(str(obj(input).id, "id")); return null; },
      "spar.end": input => this.sparEnd(input),
      "spar.debrief": input => this.sparDebriefRetry(input),
      "clips.list": () => this.data.clips,
      "clips.add": input => this.clipAdd(input),
      "clips.remove": input => this.clipRemove(input),
      "play.view": input => this.playView(input),
      "play.start": input => this.playStart(input),
      "play.choose": input => this.playChoose(input),
      "play.hesitate": input => this.playHesitate(input),
      "play.rewind": input => this.playRewind(input),
      "play.configure": input => this.playConfigure(input),
      "play.situations": () => situationList(this.data, this.world),
      "play.pose.save": input => this.playPoseSave(input),
      "play.pose.reset": input => this.playPoseReset(input),
      "play.explain": input => this.playExplain(input),
      "tool.query": input => queryGraph(this.deps, obj(input)),
      "tool.mastery": input => masteryReport(this.deps, obj(input)),
      "tool.recordTaught": input => recordTaught(this.deps, obj(input)),
    };
  }

  state() {
    const s = this.data;
    const active = s.spar.find(x => x.status === "active");
    return {
      settings: s.settings,
      mastery: viewAll(s.mastery, this.host.now()),
      proposals: s.proposals.filter(p => p.status === "pending"),
      activeSpar: active ? { id: active.id, currentPosition: active.currentPosition, startPosition: active.startPosition } : null,
      overlayCounts: { nodes: Object.keys(s.overlay.nodes).length, edges: Object.keys(s.overlay.edges).length },
      now: this.host.now(),
    };
  }

  saveSettings(input: unknown): Settings {
    const next = normalizeSettings(obj(input).settings ?? input, this.data.settings);
    this.data.settings = next;
    this.store.save();
    this.host.emit("settings-changed");
    return next;
  }

  private requireId(id: string): void {
    const ix = this.graph();
    if (!ix.node.has(id) && !ix.edge.has(id)) throw new Error(`Unknown graph id ${id}`);
  }

  mark(input: unknown) {
    const { id, mark } = obj(input);
    const key = str(id, "id");
    this.requireId(key);
    if (!["unknown", "learned", "drilled", "hit-live", "failing"].includes(mark as string)) throw new Error("Invalid mark");
    const next = applyMark(this.data.mastery[key], mark as Mark, this.host.now());
    if (next) this.data.mastery[key] = next; else delete this.data.mastery[key];
    this.store.save();
    return viewOf(this.data.mastery[key], this.host.now());
  }

  /** A practice-style recall review (1 again … 4 easy). */
  review(input: unknown) {
    const i = obj(input);
    const key = str(i.id, "id");
    this.requireId(key);
    const rating = Number(i.rating);
    if (![1, 2, 3, 4].includes(rating)) throw new Error("rating must be 1-4");
    const kind: EventKind = i.kind === "drill" || i.kind === "live" ? i.kind : "review";
    this.data.mastery[key] = applyEvent(this.data.mastery[key], { kind, rating: rating as 1 | 2 | 3 | 4, source: "practice" }, this.host.now());
    this.store.save();
    return viewOf(this.data.mastery[key], this.host.now());
  }

  // ---- mat log ------------------------------------------------------------------------------------------------
  matlogList(): MatLogEntry[] { return [...this.data.matlog].sort((a, b) => b.createdAt - a.createdAt); }
  matlogAdd(input: unknown): MatLogEntry {
    const i = obj(input);
    const text = str(i.text, "text", MAX_TEXT);
    const date = typeof i.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : new Date(this.host.now()).toISOString().slice(0, 10);
    const entry: MatLogEntry = { id: randomUUID(), date, partnerNotes: typeof i.partnerNotes === "string" ? i.partnerNotes.slice(0, 2000) : "", text, createdAt: this.host.now() };
    this.data.matlog.push(entry);
    this.store.save();
    return entry;
  }
  async matlogDebrief(input: unknown): Promise<MatLogEntry> {
    const i = obj(input);
    const entry = this.data.matlog.find(e => e.id === i.id);
    if (!entry) throw new Error("Unknown mat log entry");
    if (entry.debrief?.status === "running") throw new Error("A debrief is already running for this entry.");
    const model = await this.validateModel(i.model);
    const p = runDebrief(this.debriefDeps(), {
      holder: entry, kind: "matlog", text: entry.text, date: entry.date, partnerNotes: entry.partnerNotes, model,
      requestId: typeof i.requestId === "string" && i.requestId ? i.requestId : randomUUID(),
    });
    this.track(p, "debrief");
    return entry;
  }
  matlogDelete(input: unknown): null {
    const id = obj(input).id;
    const idx = this.data.matlog.findIndex(e => e.id === id);
    if (idx < 0) throw new Error("Unknown mat log entry");
    this.data.matlog.splice(idx, 1);
    this.store.save();
    return null;
  }
  report() {
    const ix = this.graph();
    const now = this.host.now();
    const views = viewAll(this.data.mastery, now);
    const holes = computeHoles(ix, views, this.data.mastery, this.data.matlog);
    return { ...holes, drills: microDrills(ix, holes) };
  }

  proposalConfirm(input: unknown) {
    const i = obj(input);
    const id = str(i.id, "id");
    const overrides = i.overrides && typeof i.overrides === "object" ? (i.overrides as Input) : {};
    const clean: Record<string, unknown> = {};
    for (const k of ["name", "description", "hub", "perspective", "family"]) if (typeof overrides[k] === "string") clean[k] = overrides[k];
    if (Array.isArray(overrides.relatedTo)) clean.relatedTo = overrides.relatedTo.filter((x): x is string => typeof x === "string");
    const out = confirmProposal(this.data, id, this.graph(), clean);
    this.cache = undefined;
    this.store.save();
    this.host.emit("graph-changed");
    return { id: out.node?.id ?? out.edge?.id };
  }
  proposalReject(input: unknown): null {
    const p = this.data.proposals.find(x => x.id === obj(input).id);
    if (!p) throw new Error("Unknown proposal");
    p.status = "rejected";
    this.store.save();
    return null;
  }

  // ---- spar --------------------------------------------------------------------------------------------------------
  async sparStart(input: unknown): Promise<SparSession> {
    const i = obj(input);
    const ix = this.graph();
    const startPosition = str(i.startPosition, "startPosition", 200);
    const start = ix.node.get(startPosition);
    if (start?.kind !== "position") throw new Error("Choose a start position from the graph.");
    const perspective = i.perspective === "top" || i.perspective === "bottom" ? i.perspective : null;
    if (!perspective) throw new Error("perspective must be top or bottom");
    const style = typeof i.style === "string" && i.style.trim() ? i.style.trim().slice(0, 300) : "balanced";
    const model = await this.validateModel(i.model);
    if (this.data.spar.some(s => s.status === "active")) throw new Error("A roll is already active. End it before starting another.");
    const key = randomUUID();
    const placeholder: SparSession = { id: "", key, model, startPosition, perspective, style, currentPosition: startPosition, trail: [{ t: this.host.now(), position: startPosition, outcome: "start" }], status: "active", startedAt: this.host.now() };
    this.registerSparDefinition(placeholder);
    const snapshot = this.host.agents.create(`grappling-spar-${key}`);
    const session: SparSession = { ...placeholder, id: snapshot.id };
    this.data.spar.push(session);
    this.store.save();
    this.host.emit("spar-changed");
    await this.host.agents.send(snapshot.id, buildSparOpening(ix, session, this.data.settings), { requestId: randomUUID(), purpose: "user" });
    return session;
  }
  private session(id: unknown): SparSession {
    const s = this.data.spar.find(x => x.id === id);
    if (!s) throw new Error("Unknown roll");
    return s;
  }
  sparGet(input: unknown) {
    const s = this.session(obj(input).id);
    const snap = this.host.agents.get(s.id);
    const messages = snap.messages.map((m, idx) => ({ idx, ...plainMessage(m), opening: idx === 0 }))
      .map(m => (m.opening ? { ...m, text: "" } : m))
      .filter(m => (m.role === "user" || m.role === "assistant") && (m.opening || m.text || m.tools.length));
    return {
      session: s,
      status: snap.status, error: snap.error ?? null, messages,
      partial: snap.partial ? plainMessage(snap.partial).text : "",
    };
  }
  async sparSend(input: unknown) {
    const i = obj(input);
    const s = this.session(i.id);
    if (s.status !== "active") throw new Error("This roll has ended.");
    const text = str(i.text, "text", 4000);
    await this.host.agents.send(s.id, text, { requestId: typeof i.requestId === "string" && i.requestId ? i.requestId : randomUUID(), purpose: "user" });
    return null;
  }
  /** Transcript the debrief worker reads: learner and opponent turns plus the position trail. */
  transcript(s: SparSession): string {
    const got = this.sparGet({ id: s.id });
    const lines = got.messages.filter(m => !m.opening && m.text).map(m => `${m.role === "user" ? "Learner" : "Opponent"}: ${m.text}`);
    const trail = s.trail.map(t => `${t.position}${t.technique ? ` via ${t.technique}` : ""}: ${t.outcome}${t.note ? ` (${t.note})` : ""}`);
    return [`Start: ${s.startPosition} as ${s.perspective}. Opponent style: ${s.style}.`, "", "Transcript:", ...lines, "", "Position trail logged by the opponent:", ...trail].join("\n");
  }
  async sparEnd(input: unknown): Promise<SparSession> {
    const i = obj(input);
    const s = this.session(i.id);
    if (s.status === "ended") return s;
    try { this.host.agents.abort(s.id); } catch { /* idle sessions are fine */ }
    s.status = "ended";
    s.endedAt = this.host.now();
    this.store.save();
    this.host.emit("spar-changed");
    const off = this.unregister.get(`grappling-spar-${s.key}`);
    if (off && i.debrief === false) { off(); this.unregister.delete(`grappling-spar-${s.key}`); }
    if (i.debrief !== false) await this.sparDebrief(s);
    return s;
  }
  private async sparDebrief(s: SparSession): Promise<void> {
    let model: PluginModelSpec;
    try { model = await this.validateModel(s.model); }
    catch (error) {
      s.debrief = { status: "failed", error: error instanceof Error ? error.message : String(error) };
      this.store.save();
      this.host.emit("matlog-changed");
      return;
    }
    const p = runDebrief(this.debriefDeps(), { holder: s, kind: "spar", text: this.transcript(s), model, requestId: randomUUID() });
    this.track(p, "spar debrief");
  }
  async sparDebriefRetry(input: unknown): Promise<SparSession> {
    const s = this.session(obj(input).id);
    if (s.status !== "ended") throw new Error("End the roll first.");
    if (s.debrief?.status === "running") throw new Error("A debrief is already running.");
    if (s.debrief?.status === "succeeded") throw new Error("This roll has already been debriefed.");
    await this.sparDebrief(s);
    return s;
  }

  // ---- play (situation RPG) --------------------------------------------------------------------------------------------
  private engineEnv(): EngineEnv {
    const ix = this.graph();
    const now = this.host.now();
    return {
      legality: (id, ruleset) => { const item = ix.node.get(id) ?? ix.edge.get(id); return item ? effectiveLegality(ix, item, ruleset) : undefined; },
      mastery: id => { const m = this.data.mastery[id]; if (!m) return undefined; const v = viewOf(m, now); return { state: v.state, decaying: v.decaying }; },
    };
  }
  private run(id: unknown): RunRecord {
    const r = this.data.journey.runs.find(x => x.id === id);
    if (!r) throw new Error("Unknown run. Start a new one.");
    return r;
  }
  private engineFor(run: RunRecord): Engine {
    const e = Engine.restore(this.world, run, this.engineEnv(), () => this.host.now());
    e.ruleset = this.data.settings.ruleset;
    return e;
  }
  /** Current run (creating the default one when there is none and the world has a start). */
  playView(input: unknown): PlayViewResponse {
    const i = input && typeof input === "object" ? (input as Input) : {};
    const j = this.data.journey;
    const id = typeof i.runId === "string" ? i.runId : j.activeRun;
    const run = j.runs.find(r => r.id === id);
    const ready = this.world.sit.has(this.world.world.start);
    if (!run) return { view: null, ready, prefs: j.prefs, world: { situations: this.world.world.situations.length } };
    return { view: buildView(this.data, this.engineFor(run), run.id, run.startedAt), ready, prefs: j.prefs, world: { situations: this.world.world.situations.length } };
  }
  playStart(input: unknown): PlayViewResponse {
    const i = input && typeof input === "object" ? (input as Input) : {};
    const j = this.data.journey;
    const start = typeof i.start === "string" && i.start ? i.start : j.prefs.start ?? this.world.world.start;
    if (!this.world.sit.has(start)) {
      if (!this.world.sit.has(this.world.world.start)) throw new Error("The situation world has not been written yet.");
      throw new Error(`Unknown start situation ${start}.`);
    }
    const mode: PlayMode = i.mode === "live" || i.mode === "explore" ? i.mode : j.prefs.mode;
    const level: OpponentLevel = OPPONENT_LEVELS.find(x => x === i.level) ?? j.prefs.level;
    const seed = Number.isInteger(i.seed) ? (i.seed as number) : Math.floor(Math.random() * 2 ** 31);
    const now = this.host.now();
    const run = newRunRecord({ id: randomUUID(), start, mode, level, ruleset: this.data.settings.ruleset, seed, now });
    addRun(this.data, run);
    recordVisit(this.data, start, now);
    j.prefs = { mode, level, ...(typeof i.start === "string" && i.start && i.start !== this.world.world.start ? { start } : {}) };
    this.store.save();
    this.host.emit("play-changed");
    return this.playView({ runId: run.id });
  }
  private finish(run: RunRecord, engine: Engine, evidence: boolean) {
    syncRun(run, engine, this.host.now());
    this.store.save();
    this.host.emit("play-changed");
    if (evidence) this.host.emit("mastery-changed");
  }
  private resolve(input: unknown, act: (e: Engine, i: Input) => ChoiceResult): PlayChoiceResponse {
    const i = obj(input);
    const run = this.run(i.runId);
    const engine = this.engineFor(run);
    const result = act(engine, i);
    const now = this.host.now();
    const recorded = recordChoice(this.data, this.graph(), result, engine.mode, now);
    if (result.advanced && result.to && result.to.id !== result.from.id) recordVisit(this.data, result.to.id, now);
    this.finish(run, engine, !!recorded.evidence);
    return { reveal: buildReveal(result, recorded), ...this.playView({ runId: run.id }) };
  }
  playChoose(input: unknown): PlayChoiceResponse {
    return this.resolve(input, (e, i) => e.choose(str(i.optionId, "optionId", 200), undefined, i.outcomeIndex === undefined ? {} : { outcomeIndex: Number(i.outcomeIndex) }));
  }
  playHesitate(input: unknown): PlayChoiceResponse {
    return this.resolve(input, (e, i) => e.hesitate(undefined, typeof i.threatId === "string" ? { threatId: i.threatId } : {}));
  }
  playRewind(input: unknown): PlayViewResponse {
    const i = obj(input);
    const run = this.run(i.runId);
    const engine = this.engineFor(run);
    const ok = i.to === undefined ? engine.rewind(1) : engine.rewindTo(Number(i.to));
    if (!ok) throw new Error(engine.mode === "live" ? "Live mode commits you to your moves. Switch to Explore to rewind." : "Nothing to rewind.");
    this.finish(run, engine, false);
    return this.playView({ runId: run.id });
  }
  /** Change the mode or opponent level of a run (and remember them as defaults). */
  playConfigure(input: unknown): PlayViewResponse {
    const i = obj(input);
    const run = this.run(i.runId);
    const j = this.data.journey;
    if (i.mode === "live" || i.mode === "explore") { run.mode = i.mode; j.prefs.mode = i.mode; }
    const level = OPPONENT_LEVELS.find(x => x === i.level);
    if (level) { run.level = level; j.prefs.level = level; }
    run.updatedAt = this.host.now();
    this.store.save();
    this.host.emit("play-changed");
    return this.playView({ runId: run.id });
  }
  playPoseSave(input: unknown) {
    const i = obj(input);
    const sid = str(i.situationId, "situationId", 200);
    if (!this.world.sit.has(sid)) throw new Error("Unknown situation.");
    const pose = obj(i.pose) as unknown as Pose;
    for (const k of ["you", "them"] as const) {
      const f = (pose as unknown as Record<string, unknown>)[k];
      if (!f || typeof f !== "object" || !Array.isArray((f as Record<string, unknown>).position) || !Array.isArray((f as Record<string, unknown>).rotation) || typeof (f as Record<string, unknown>).joints !== "object") throw new Error(`pose.${k} is not a figure pose.`);
    }
    this.data.journey.poses[sid] = { ...pose, id: sid, source: "user" };
    this.store.save();
    this.host.emit("play-changed");
    return null;
  }
  playPoseReset(input: unknown) {
    delete this.data.journey.poses[str(obj(input).situationId, "situationId", 200)];
    this.store.save();
    this.host.emit("play-changed");
    return null;
  }
  /** "Why?" / "Go deeper": one worker task on the model the learner picked, only on click. */
  async playExplain(input: unknown): Promise<{ markdown: string; taskId: string }> {
    const i = obj(input);
    const req: ExplainRequest = {
      situationId: str(i.situationId, "situationId", 200),
      ...(typeof i.optionId === "string" && i.optionId ? { optionId: i.optionId } : {}),
      depth: i.depth === "deeper" ? "deeper" : "why",
    };
    const model = await this.validateModel(i.model);
    const prompt = buildExplainPrompt(this.world.world, this.graph(), this.data.settings, req);
    const task = this.host.workers.start(EXPLAIN_WORKER_ID, {
      requestId: typeof i.requestId === "string" && i.requestId ? i.requestId : randomUUID(), input: req, prompt, model, purpose: "user", maxTurns: 6,
    });
    const outcome = await this.host.workers.wait(task.id);
    if (outcome.status !== "succeeded") throw new Error((outcome as { error?: { message: string } }).error?.message ?? `Explanation ${outcome.status}`);
    return { markdown: String((outcome as { result: { markdown: string } }).result.markdown), taskId: task.id };
  }

  // ---- clips ---------------------------------------------------------------------------------------------------------
  clipAdd(input: unknown): Clip {
    const i = obj(input);
    const target = str(i.target, "target", 200);
    this.requireId(target);
    const url = str(i.url, "url", 2000);
    if (!/^https?:\/\//i.test(url) && !/^(file:\/\/|\/)/.test(url)) throw new Error("Use an http(s) URL (YouTube or a direct video) or an absolute file path.");
    const num = (v: unknown, name: string) => { const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`${name} must be a non-negative number of seconds`); return n; };
    const start = i.start === undefined || i.start === "" ? 0 : num(i.start, "start");
    const end = i.end === undefined || i.end === "" || i.end === null ? undefined : num(i.end, "end");
    if (end !== undefined && end <= start) throw new Error("end must be after start");
    const pauses = (Array.isArray(i.pauses) ? i.pauses : []).map(p => num(p, "pause")).filter(p => p >= start && (end === undefined || p <= end)).sort((a, b) => a - b);
    const clip: Clip = { id: randomUUID(), target, title: typeof i.title === "string" && i.title.trim() ? i.title.trim().slice(0, 200) : "Clip", url, start, ...(end !== undefined ? { end } : {}), pauses, createdAt: this.host.now() };
    this.data.clips.push(clip);
    this.store.save();
    return clip;
  }
  clipRemove(input: unknown): null {
    const idx = this.data.clips.findIndex(c => c.id === obj(input).id);
    if (idx < 0) throw new Error("Unknown clip");
    this.data.clips.splice(idx, 1);
    this.store.save();
    return null;
  }
}
export { applyDebrief };
