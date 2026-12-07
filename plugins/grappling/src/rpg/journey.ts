/**
 * Persistence of Play runs: the run record, fog of war and mastery evidence. Pure functions over `Store`;
 * the service owns saving. Explore mode records exposure only; Live mode also feeds the mastery module.
 * Live evidence is the *decision grade* from `scoreDecision`, never the dice result: a lucky outcome from
 * a weak choice is not a success, and a sound choice that got countered is not a failure.
 */
import type { GraphIndex } from "../graph.ts";
import { applyEvent, evidenceTarget } from "../mastery.ts";
import type { OpponentLevel, PlayMode, Ruleset, RunRecord, Store } from "../types.ts";
import type { Engine, ChoiceResult } from "./engine.ts";

export const MAX_RUNS = 40;

export function newRunRecord(o: { id: string; start: string; mode: PlayMode; level: OpponentLevel; ruleset: Ruleset; seed: number; now: number }): RunRecord {
  return { id: o.id, start: o.start, mode: o.mode, level: o.level, ruleset: o.ruleset, seed: o.seed, draws: 0, steps: [], current: o.start, startedAt: o.now, updatedAt: o.now };
}

/** Copy the engine's state into the record. */
export function syncRun(run: RunRecord, engine: Engine, now: number): void {
  run.steps = engine.steps.map(s => ({ ...s }));
  run.draws = engine.rng.draws;
  run.mode = engine.mode;
  run.level = engine.level;
  run.ruleset = engine.ruleset;
  run.current = engine.currentId;
  const t = engine.terminal();
  if (t) run.terminal = { kind: t.kind, situationId: t.situationId, ...(t.submissionId ? { submissionId: t.submissionId } : {}) };
  else delete run.terminal;
  run.updatedAt = now;
}

/** Add a run, make it active and drop the oldest finished runs beyond the cap. */
export function addRun(store: Store, run: RunRecord): void {
  const j = store.journey;
  j.runs.push(run);
  j.activeRun = run.id;
  while (j.runs.length > MAX_RUNS) {
    const i = j.runs.findIndex(r => r.id !== j.activeRun);
    if (i < 0) break;
    j.runs.splice(i, 1);
  }
}

/** The learner stands in a situation: it is no longer fog. */
export function recordVisit(store: Store, situationId: string, now: number): void {
  const cur = store.journey.fog.situations[situationId];
  store.journey.fog.situations[situationId] = { count: (cur?.count ?? 0) + 1, firstAt: cur?.firstAt ?? now, lastAt: now };
}

export type EvidenceKind = "good" | "weak";
export interface RecordedChoice {
  evidence?: { graphId: string; kind: EvidenceKind; rating: 1 | 2 | 3 | 4; reasons: string[] }
}

/**
 * Fog (tried options, outcomes met) for every choice; mastery evidence for Live option steps.
 * The evidence rating is the decision grade: 3 for an acceptable read (rating 3–4), 1 for a weak one (1–2).
 * Outcome luck stays in the narrative (`step.label`) and in the fog counters, never in mastery.
 */
export function recordChoice(store: Store, graph: GraphIndex, result: ChoiceResult, mode: PlayMode, now: number): RecordedChoice {
  const fog = store.journey.fog;
  const { step, option } = result;
  const key = step.kind === "threat" ? step.threatId! : step.kind === "option" ? `${step.optionId}#${step.outcomeIndex}` : undefined;
  if (key) { const c = fog.outcomes[key]; fog.outcomes[key] = { count: (c?.count ?? 0) + 1, lastAt: now }; }
  if (step.kind !== "option" || !option) return {};
  const o = fog.options[option.id] ?? { tried: 0, success: 0, fail: 0, lastAt: now };
  o.tried++;
  o.lastAt = now;
  fog.options[option.id] = o;
  if (mode !== "live" || step.mode !== "live") return {};
  // A step into an unauthored situation is not pushed onto the run; grading it would let a retry farm evidence.
  if (!result.advanced) return {};
  // Fog counts the result; mastery never does. A success that stays put ("buys time") is not a clean success.
  const label = step.label;
  const held = !!result.chance?.holds && label === "success";
  if (label === "success" && !held) o.success++;
  else if (label !== "partial" && !held) o.fail++;
  const graphId = evidenceTarget(option, result.from, graph);
  if (!graphId) return {};
  const decision = result.decision;
  const good = decision.rating >= 3;
  store.mastery[graphId] = applyEvent(store.mastery[graphId], {
    kind: "decide", rating: good ? 3 : 1, source: "journey",
    note: `Play (live): ${option.name} — decision ${decision.rating}/4${decision.reasons[0] ? `; ${decision.reasons[0]}` : ""}`,
  }, now);
  return { evidence: { graphId, kind: good ? "good" : "weak", rating: decision.rating, reasons: decision.reasons.slice(0, 2) } };
}

export interface FogSummary { seen: number; total: number; triedOptions: number; totalOptions: number; outcomesMet: number; totalOutcomes: number }
export function fogSummary(store: Store, world: { situations: unknown[]; options: { outcomes: unknown[] }[] }): FogSummary {
  const f = store.journey.fog;
  return {
    seen: Object.keys(f.situations).length, total: world.situations.length,
    triedOptions: Object.keys(f.options).length, totalOptions: world.options.length,
    outcomesMet: Object.keys(f.outcomes).length, totalOutcomes: world.options.reduce((s, o) => s + o.outcomes.length, 0),
  };
}
