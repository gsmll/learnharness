import * as fs from "node:fs";
import * as path from "node:path";
import { DEFAULT_SETTINGS, RULESETS, type JourneyState, type Settings, type Store } from "./types.ts";

export const STORE_VERSION = 1;
const FILE = "store.json";

export function emptyStore(): Store {
  return { version: 1, settings: structuredClone(DEFAULT_SETTINGS), mastery: {}, overlay: { nodes: {}, edges: {} }, proposals: [], matlog: [], spar: [], clips: [], journey: emptyJourney() };
}

export function emptyJourney(): JourneyState {
  return { runs: [], fog: { situations: {}, options: {}, outcomes: {} }, poses: {}, prefs: { mode: "explore", level: "equal" } };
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

/** Normalize a persisted value. Refuses data written by a newer schema instead of rewriting it. */
export function migrateStore(raw: unknown): Store {
  if (!raw || typeof raw !== "object") throw new Error("Grappling store is not an object");
  const r = raw as Record<string, unknown>;
  if (typeof r.version !== "number") throw new Error("Grappling store has no version");
  if (r.version > STORE_VERSION) throw new Error(`Grappling store version ${r.version} is newer than this plugin supports (${STORE_VERSION}); refusing to rewrite it.`);
  const base = emptyStore();
  const overlay = r.overlay && typeof r.overlay === "object" ? (r.overlay as Record<string, unknown>) : {};
  return {
    version: 1,
    settings: normalizeSettings(r.settings),
    mastery: obj(r.mastery),
    overlay: { nodes: obj(overlay.nodes), edges: obj(overlay.edges) },
    proposals: arr(r.proposals) ?? base.proposals,
    matlog: arr(r.matlog) ?? base.matlog,
    spar: arr(r.spar) ?? base.spar,
    clips: arr(r.clips) ?? base.clips,
    journey: normalizeJourney(r.journey),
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
