import * as fs from "node:fs";
import * as path from "node:path";
import { migrateMastery } from "./mastery.ts";
import { DEFAULT_SETTINGS, RULESETS, type Drill, type DrillCheckin, type JourneyState, type MatLogEntry, type PlacementState, type RollPrefs, type RollSessionRecord, type Settings, type Store, type TodayPlan, type TodayState } from "./types.ts";

export const STORE_VERSION = 2;
const FILE = "store.json";
export const ROLL_HISTORY_LIMIT = 100;

export function emptyStore(): Store {
  return { version: 2, settings: structuredClone(DEFAULT_SETTINGS), mastery: {}, overlay: { nodes: {}, edges: {} }, proposals: [], matlog: [], spar: [], clips: [], journey: emptyJourney(), rolls: [], today: emptyToday() };
}

export function emptyToday(): TodayState {
  return { checkins: [], placement: { status: "pending" } };
}

/** Local calendar day, not the UTC day: a session after 16:00 in Los Angeles belongs to that evening. */
export function localDate(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local noon of a YYYY-MM-DD training date, so FSRS is timed to the session, not to the typing. */
export function trainingAt(date: string | undefined, fallback: number): number {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fallback;
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(y!, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0).getTime();
  return Number.isFinite(t) ? t : fallback;
}

export function emptyJourney(): JourneyState {
  return { runs: [], fog: { situations: {}, options: {}, outcomes: {} }, poses: {}, prefs: { mode: "explore", level: "equal" } };
}

const ROLL_STYLES = ["pressure-passer", "guard-player", "wrestler", "leg-locker", "balanced"] as const;
const ROLL_LEVELS = ["beginner", "equal", "advanced"] as const;

/** Roll history is this plugin's own write. Entries are kept as-is; only shape and enums are checked. */
function normalizeRolls(raw: unknown): RollSessionRecord[] {
  return (arr<unknown>(raw) ?? []).flatMap(value => {
    if (!value || typeof value !== "object") return [];
    const r = value as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || !r.config || typeof r.config !== "object" || !r.record || typeof r.record !== "object") return [];
    return [{
      ...(r as unknown as RollSessionRecord),
      mode: r.mode === "live" ? "live" : "practice",
      status: r.status === "over" ? "over" : "active",
      reviewed: r.reviewed === true,
    }];
  });
}

function normalizeRollPrefs(raw: unknown, base: Settings): RollPrefs | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const n = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
  return {
    start: typeof r.start === "string" ? r.start : "",
    style: ROLL_STYLES.find(x => x === r.style) ?? "balanced",
    level: ROLL_LEVELS.find(x => x === r.level) ?? "equal",
    opponentKg: n(r.opponentKg, 75),
    roundSeconds: n(r.roundSeconds, 300),
    decisionSeconds: n(r.decisionSeconds, 0),
    ruleset: RULESETS.find(x => x === r.ruleset) ?? base.ruleset,
    mode: r.mode === "live" ? "live" : "practice",
  };
}

/** Journey data is this plugin's own write; only the container shapes and enums are normalized. */
function normalizeJourney(raw: unknown): JourneyState {
  const base = emptyJourney();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const fog = (r.fog && typeof r.fog === "object" ? r.fog : {}) as Record<string, unknown>;
  const prefs = (r.prefs && typeof r.prefs === "object" ? r.prefs : {}) as Record<string, unknown>;
  const levels = ["beginner", "equal", "advanced"];
  return {
    runs: arr<JourneyState["runs"][number]>(r.runs) ?? base.runs,
    ...(typeof r.activeRun === "string" ? { activeRun: r.activeRun } : {}),
    fog: { situations: obj(fog.situations), options: obj(fog.options), outcomes: obj(fog.outcomes) },
    poses: obj(r.poses),
    prefs: {
      mode: prefs.mode === "live" ? "live" : "explore",
      level: levels.includes(prefs.level as string) ? (prefs.level as JourneyState["prefs"]["level"]) : "equal",
      ...(typeof prefs.start === "string" ? { start: prefs.start } : {}),
    },
  };
}

function normalizeDrill(raw: unknown): Drill | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const d = raw as Record<string, unknown>;
  if (typeof d.title !== "string" || typeof d.startPosition !== "string") return undefined;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    title: d.title, startPosition: d.startPosition,
    perspective: d.perspective === "top" ? "top" : "bottom",
    constraints: strings(d.constraints), winCondition: typeof d.winCondition === "string" ? d.winCondition : "",
    resetRule: typeof d.resetRule === "string" ? d.resetRule : "", relatedIds: strings(d.relatedIds),
    ...(typeof d.missingPrerequisite === "string" ? { missingPrerequisite: d.missingPrerequisite } : {}),
    ...(typeof d.targetEdge === "string" ? { targetEdge: d.targetEdge } : {}),
  };
}
function normalizePlan(raw: unknown): TodayPlan | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const p = raw as Record<string, unknown>;
  if (typeof p.date !== "string" || typeof p.intent !== "string" || !Array.isArray(p.drills)) return undefined;
  return {
    date: p.date, intent: p.intent,
    generatedAt: typeof p.generatedAt === "number" ? p.generatedAt : 0,
    ...(typeof p.focus === "string" ? { focus: p.focus } : {}),
    drills: p.drills.map(normalizeDrill).filter((d): d is Drill => !!d),
  };
}
function normalizePlacement(raw: unknown): PlacementState | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const p = raw as Record<string, unknown>;
  if (p.status !== "pending" && p.status !== "done") return undefined;
  const checklist: Record<string, "hit" | "hit-me"> = {};
  if (p.checklist && typeof p.checklist === "object") {
    for (const [id, value] of Object.entries(p.checklist as Record<string, unknown>)) if (value === "hit" || value === "hit-me") checklist[id] = value;
  }
  const blind = Array.isArray(p.blind)
    ? p.blind.flatMap(v => {
      if (!v || typeof v !== "object") return [];
      const b = v as Record<string, unknown>;
      if (typeof b.situationId !== "string" || ![1, 2, 3, 4].includes(b.rating as number)) return [];
      return [{ situationId: b.situationId, rating: b.rating as 1 | 2 | 3 | 4 }];
    })
    : [];
  const sampled = Array.isArray(p.sampled) ? p.sampled.filter((x): x is string => typeof x === "string") : [];
  return { status: p.status, ...(typeof p.completedAt === "number" ? { completedAt: p.completedAt } : {}), ...(Object.keys(checklist).length ? { checklist } : {}), ...(blind.length ? { blind } : {}), ...(sampled.length ? { sampled } : {}) };
}
function normalizeToday(raw: unknown): TodayState {
  if (!raw || typeof raw !== "object") return emptyToday();
  const r = raw as Record<string, unknown>;
  const checkins = Array.isArray(r.checkins)
    ? r.checkins.flatMap(v => {
      if (!v || typeof v !== "object") return [];
      const c = v as Record<string, unknown>;
      if (typeof c.id !== "string" || typeof c.positionId !== "string" || typeof c.date !== "string") return [];
      if (c.outcome !== "got-it" && c.outcome !== "partial" && c.outcome !== "never") return [];
      return [{
        id: c.id, date: c.date, positionId: c.positionId, outcome: c.outcome,
        at: typeof c.at === "number" ? c.at : 0,
        ...(typeof c.targetEdge === "string" ? { targetEdge: c.targetEdge } : {}),
      } satisfies DrillCheckin];
    })
    : [];
  const plan = normalizePlan(r.plan);
  const placement = normalizePlacement(r.placement);
  return { ...(plan ? { plan } : {}), checkins, ...(placement ? { placement } : {}) };
}

/** Normalize a persisted value. Refuses data written by a newer schema instead of rewriting it. */
export function migrateStore(raw: unknown): Store {
  if (!raw || typeof raw !== "object") throw new Error("Grappling store is not an object");
  const r = raw as Record<string, unknown>;
  if (typeof r.version !== "number") throw new Error("Grappling store has no version");
  if (r.version > STORE_VERSION) throw new Error(`Grappling store version ${r.version} is newer than this plugin supports (${STORE_VERSION}); refusing to rewrite it.`);
  const base = emptyStore();
  const overlay = r.overlay && typeof r.overlay === "object" ? (r.overlay as Record<string, unknown>) : {};
  const settings = normalizeSettings(r.settings);
  const rollPrefs = normalizeRollPrefs(r.rollPrefs, settings);
  const mastery = migrateMastery(r.mastery);
  const matlog = arr<MatLogEntry>(r.matlog) ?? base.matlog;
  const today = normalizeToday(r.today);
  const rawToday = r.today && typeof r.today === "object" ? (r.today as Record<string, unknown>) : undefined;
  // Existing evidence means the learner has already started: do not put them through first-run placement.
  if (!rawToday?.placement) {
    const started = Object.keys(mastery).length > 0 || matlog.length > 0 || today.checkins.length > 0;
    today.placement = { status: started ? "done" : "pending" };
  }
  return {
    version: 2,
    settings,
    mastery,
    overlay: { nodes: obj(overlay.nodes), edges: obj(overlay.edges) },
    proposals: arr(r.proposals) ?? base.proposals,
    matlog,
    spar: arr(r.spar) ?? base.spar,
    clips: arr(r.clips) ?? base.clips,
    journey: normalizeJourney(r.journey),
    rolls: normalizeRolls(r.rolls),
    today,
    ...(typeof r.activeRoll === "string" && r.activeRoll ? { activeRoll: r.activeRoll } : {}),
    ...(rollPrefs ? { rollPrefs } : {}),
  };
}
/** Persisted records are trusted to be this plugin's own writes: only the container shape is checked. */
function obj<T>(v: unknown): Record<string, T> { return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, T>) : {}; }
function arr<T>(v: unknown): T[] | undefined { return Array.isArray(v) ? (v as T[]) : undefined; }

export function normalizeSettings(raw: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const p = (r.profile && typeof r.profile === "object" ? r.profile : {}) as Record<string, unknown>;
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : d);
  const str = (v: unknown, d: string) => (typeof v === "string" ? v.slice(0, 2000) : d);
  const ruleset = RULESETS.find(x => x === r.ruleset) ?? base.ruleset;
  return {
    ruleset,
    gi: r.gi === "gi" || r.gi === "nogi" ? r.gi : base.gi,
    profile: {
      belt: str(p.belt, base.profile.belt), weightLb: num(p.weightLb, base.profile.weightLb), heightIn: num(p.heightIn, base.profile.heightIn),
      notes: str(p.notes, base.profile.notes), currentGame: str(p.currentGame, base.profile.currentGame),
    },
  };
}

/** Atomically persisted plugin state. All mutation goes through `data` followed by `save()`. */
export class StoreFile {
  data: Store;
  readonly file: string;
  constructor(readonly dir: string) {
    this.file = path.join(dir, FILE);
    this.data = emptyStore();
  }
  load(): this {
    fs.mkdirSync(this.dir, { recursive: true });
    try {
      this.data = migrateStore(JSON.parse(fs.readFileSync(this.file, "utf8")));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      this.data = emptyStore();
    }
    return this;
  }
  save(): void {
    fs.mkdirSync(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    const fd = fs.openSync(tmp, "w");
    try {
      fs.writeFileSync(fd, JSON.stringify(this.data));
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, this.file);
  }
}
