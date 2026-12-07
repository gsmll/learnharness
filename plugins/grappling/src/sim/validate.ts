/**
 * Consistency checks for sim annotations against the authored world. Pure; returns readable problems, empty = valid.
 *
 * Because the engine merges defaults (defaults.ts), tags emitted by the world's own options and threats count as
 * emitted too: a `counteredBy` entry only has to be a tag some action can actually produce, authored or derived.
 */
import type { World } from "../rpg/types.ts";
import { RULESETS } from "../types.ts";
import {
  BODY_PARTS, CONTROL_KINDS, type Body, type Control, type Effect, type Force, type MicroAction, type MicroState,
  type Need, type SimAnnotations,
} from "./types.ts";
import { tagForOption, tagForThreat } from "./defaults.ts";

const CONTROL_SET: Record<string, true> = Object.fromEntries(CONTROL_KINDS.map(k => [k, true]));
const PART_SET: Record<string, true> = Object.fromEntries(BODY_PARTS.map(p => [p, true]));
const DIALS: Record<string, true> = { posture: true, base: true, square: true, pressure: true, mobility: true, fatigue: true };
const HEADS: Record<string, true> = { inside: true, outside: true, above: true, below: true, neutral: true };
const DIRS: Record<string, true> = {
  "push-away": true, "pull-in": true, "drive-down": true, lift: true, twist: true, "drive-forward": true, "drag-across": true,
  squeeze: true, "pry-open": true,
};
const RULESET_SET: Record<string, true> = Object.fromEntries(RULESETS.map(r => [r, true]));

export function validateSim(world: World, sim: SimAnnotations): string[] {
  const problems: string[] = [];
  const situationIds = new Set(world.situations.map(s => s.id));
  const optionIds = new Set(world.options.map(o => o.id));
  const threatIds = new Set(world.threats.map(t => t.id));

  const emitted = new Set<string>();
  for (const o of world.options) emitted.add(tagForOption(o));
  for (const t of world.threats) emitted.add(tagForThreat(t));
  for (const o of sim.options) if (o.tag) emitted.add(o.tag);
  for (const t of sim.threats) if (t.tag) emitted.add(t.tag);
  for (const m of sim.micro) if (m.tag) emitted.add(m.tag);

  const seenSituation = new Set<string>();
  for (const s of sim.situations) {
    if (seenSituation.has(s.situationId)) problems.push(`${s.situationId}: duplicate situation annotation`);
    seenSituation.add(s.situationId);
    if (!situationIds.has(s.situationId)) problems.push(`${s.situationId}: situation does not exist in the world`);
    stateProblems(`situation ${s.situationId}`, s.state, problems);
    if (s.points) {
      for (const key of Object.keys(s.points)) {
        if (!RULESET_SET[key]) problems.push(`${s.situationId}: points under unknown ruleset ${key}`);
        const entry = s.points[key as keyof typeof s.points];
        if (!entry) continue;
        if (entry.you !== undefined && !(Number.isFinite(entry.you) && entry.you >= 0)) problems.push(`${s.situationId}: invalid you points under ${key}`);
        if (entry.them !== undefined && !(Number.isFinite(entry.them) && entry.them >= 0)) problems.push(`${s.situationId}: invalid them points under ${key}`);
        if (!entry.label.trim()) problems.push(`${s.situationId}: empty points label under ${key}`);
      }
    }
  }

  const seenOption = new Set<string>();
  for (const o of sim.options) {
    if (seenOption.has(o.optionId)) problems.push(`${o.optionId}: duplicate option annotation`);
    seenOption.add(o.optionId);
    if (!optionIds.has(o.optionId)) problems.push(`${o.optionId}: option does not exist in the world`);
    if (!o.tag.trim()) problems.push(`${o.optionId}: empty tag`);
    needsProblems(`option ${o.optionId}`, o.needs, problems);
    effectsProblems(`option ${o.optionId}`, o.effects, problems);
    effectsProblems(`option ${o.optionId} failEffects`, o.failEffects ?? [], problems);
    countersProblems(`option ${o.optionId}`, o.counteredBy, emitted, problems);
    forcesProblems(`option ${o.optionId}`, o.forces, problems);
    if (![1, 2, 3].includes(o.beats)) problems.push(`${o.optionId}: beats must be 1..3`);
    if (!(Number.isFinite(o.effort) && o.effort >= 0 && o.effort <= 1)) problems.push(`${o.optionId}: effort must be 0..1`);
  }

  const seenThreat = new Set<string>();
  for (const t of sim.threats) {
    if (seenThreat.has(t.threatId)) problems.push(`${t.threatId}: duplicate threat annotation`);
    seenThreat.add(t.threatId);
    if (!threatIds.has(t.threatId)) problems.push(`${t.threatId}: threat does not exist in the world`);
    if (!t.tag.trim()) problems.push(`${t.threatId}: empty tag`);
    needsProblems(`threat ${t.threatId}`, t.needs, problems);
    countersProblems(`threat ${t.threatId}`, t.counteredBy, emitted, problems);
    forcesProblems(`threat ${t.threatId}`, t.forces, problems);
    if (!(Number.isFinite(t.effort) && t.effort >= 0 && t.effort <= 1)) problems.push(`${t.threatId}: effort must be 0..1`);
  }

  const seenMicro = new Set<string>();
  for (const m of sim.micro) {
    if (seenMicro.has(m.id)) problems.push(`${m.id}: duplicate micro action`);
    seenMicro.add(m.id);
    if (!m.id.trim()) problems.push("micro action with empty id");
    if (!m.tag.trim()) problems.push(`${m.id}: empty tag`);
    if (!m.name.trim()) problems.push(`${m.id}: empty name`);
    if (!m.cue.trim()) problems.push(`${m.id}: missing cue`);
    if (m.by !== "you" && m.by !== "them" && m.by !== "both") problems.push(`${m.id}: by must be you/them/both`);
    if (!m.where?.length) {
      problems.push(`${m.id}: micro action must list explicit where prefixes (role filtering depends on them)`);
    } else {
      const matches = m.where.some(prefix => world.situations.some(s => s.positionId.startsWith(prefix) || s.id.startsWith(prefix)));
      if (!matches) problems.push(`${m.id}: where matches no authored situation`);
    }
    needsProblems(`micro ${m.id}`, m.needs, problems);
    effectsProblems(`micro ${m.id}`, m.effects, problems);
    countersProblems(`micro ${m.id}`, m.counteredBy, emitted, problems);
    forcesProblems(`micro ${m.id}`, m.forces, problems);
    if (!(Number.isFinite(m.effort) && m.effort >= 0 && m.effort <= 1)) problems.push(`${m.id}: effort must be 0..1`);
  }

  return problems;
}

function stateProblems(where: string, state: MicroState, problems: string[]): void {
  if (!state || typeof state !== "object") {
    problems.push(`${where}: missing state`);
    return;
  }
  if (!Array.isArray(state.controls)) problems.push(`${where}: controls must be an array`);
  else for (const c of state.controls) controlProblems(where, c, problems);
  for (const side of ["you", "them"] as const) {
    const body = state[side];
    if (!body || typeof body !== "object") { problems.push(`${where}: missing ${side} body`); continue; }
    for (const dial of Object.keys(DIALS)) {
      const v = body[dial as keyof Body];
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1) problems.push(`${where}: ${side}.${dial} must be 0..1`);
    }
    if (!HEADS[body.head]) problems.push(`${where}: ${side}.head is not a valid head position`);
  }
}

function controlProblems(where: string, c: Control, problems: string[]): void {
  if (c.by !== "you" && c.by !== "them") problems.push(`${where}: control by must be you/them`);
  if (!CONTROL_SET[c.kind]) problems.push(`${where}: unknown control ${c.kind}`);
  if (![1, 2, 3].includes(c.quality)) problems.push(`${where}: control quality must be 1..3`);
  if (c.side !== undefined && !["near", "far", "left", "right"].includes(c.side)) problems.push(`${where}: invalid control side ${c.side}`);
}

function needsProblems(where: string, needs: Need[], problems: string[]): void {
  for (const n of needs) {
    if (!n.why?.trim()) problems.push(`${where}: need without a why`);
    if (n.kind === "control" || n.kind === "no-control") {
      if (!CONTROL_SET[n.control]) problems.push(`${where}: unknown control in need: ${n.control}`);
      if (n.kind === "control" && n.minQuality !== undefined && ![1, 2, 3].includes(n.minQuality)) problems.push(`${where}: bad minQuality on need`);
    } else if (n.kind === "body") {
      if (!DIALS[n.dial]) problems.push(`${where}: unknown dial in need: ${n.dial}`);
      if (!(Number.isFinite(n.value) && n.value >= 0 && n.value <= 1)) problems.push(`${where}: need value must be 0..1`);
      if (n.op !== ">=" && n.op !== "<=") problems.push(`${where}: need op must be >= or <=`);
    } else if (n.kind === "head") {
      if (!HEADS[n.is]) problems.push(`${where}: invalid head value in need`);
    } else {
      problems.push(`${where}: unknown need kind`);
    }
  }
}

function effectsProblems(where: string, effects: Effect[], problems: string[]): void {
  for (const e of effects) {
    if (e.kind === "gain") {
      if (!CONTROL_SET[e.control]) problems.push(`${where}: unknown control in effect: ${e.control}`);
      if (![1, 2, 3].includes(e.quality)) problems.push(`${where}: gain quality must be 1..3`);
    } else if (e.kind === "lose") {
      if (!CONTROL_SET[e.control]) problems.push(`${where}: unknown control in effect: ${e.control}`);
    } else if (e.kind === "dial") {
      if (!DIALS[e.dial]) problems.push(`${where}: unknown dial in effect: ${e.dial}`);
      if (!(Number.isFinite(e.delta) && Math.abs(e.delta) <= 1)) problems.push(`${where}: dial delta must be within -1..1`);
    } else if (e.kind === "head") {
      if (!HEADS[e.to]) problems.push(`${where}: invalid head value in effect`);
    } else {
      problems.push(`${where}: unknown effect kind`);
    }
  }
}

function countersProblems(where: string, counters: string[], emitted: Set<string>, problems: string[]): void {
  for (const tag of counters) {
    if (!tag.trim()) problems.push(`${where}: empty counteredBy tag`);
    else if (!emitted.has(tag)) problems.push(`${where}: counteredBy tag "${tag}" is never emitted by any action`);
  }
}

function forcesProblems(where: string, forces: Force[], problems: string[]): void {
  for (const f of forces) {
    if (f.by !== "you" && f.by !== "them") problems.push(`${where}: force by must be you/them`);
    if (!PART_SET[f.from]) problems.push(`${where}: force from unknown body part ${f.from}`);
    if (!PART_SET[f.on]) problems.push(`${where}: force on unknown body part ${f.on}`);
    if (!DIRS[f.dir]) problems.push(`${where}: force direction ${f.dir} is not in the vocabulary`);
    if (!(Number.isFinite(f.magnitude) && f.magnitude >= 0 && f.magnitude <= 1)) problems.push(`${where}: force magnitude must be 0..1`);
    if (!f.label.trim()) problems.push(`${where}: force missing label`);
  }
}

/** Convenience for tests and tooling: validate just the micro library. */
export function validateMicro(micro: MicroAction[], world: World): string[] {
  return validateSim(world, { situations: [], options: [], threats: [], micro });
}
