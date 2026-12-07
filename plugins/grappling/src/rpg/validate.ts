/** Pure world checks shared by content tests and the engine. Returns readable problems; empty = valid. */
import type { Graph } from "../types.ts";
import type { World, WorldPart } from "./types.ts";

export function mergeWorld(parts: WorldPart[], start = "sit.stand.neutral.distance"): World {
  return {
    start: parts.find(p => p.start)?.start ?? start,
    situations: parts.flatMap(p => p.situations),
    options: parts.flatMap(p => p.options),
    blocked: parts.flatMap(p => p.blocked),
    threats: parts.flatMap(p => p.threats),
  };
}

export interface ValidateOptions {
  /** Allow outcome targets that are not defined yet (for validating one region in isolation). */
  allowDangling?: boolean;
}

export function validateWorld(world: World, graph: Graph, opts: ValidateOptions = {}): string[] {
  const problems: string[] = [];
  const nodes = new Map(graph.nodes.map(n => [n.id, n]));
  const edges = new Set(graph.edges.map(e => e.id));
  const sits = new Map<string, World["situations"][number]>();
  const ids = new Set<string>();
  const dup = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };

  for (const s of world.situations) {
    dup(s.id);
    sits.set(s.id, s);
    if (!s.id.startsWith("sit.")) problems.push(`${s.id}: situation ids start with sit.`);
    const pos = nodes.get(s.positionId);
    if (!pos || pos.kind !== "position") problems.push(`${s.id}: positionId ${s.positionId} is not a graph position`);
    if (s.detail.trim().length < 40) problems.push(`${s.id}: detail too thin`);
    if (!s.priority.trim()) problems.push(`${s.id}: missing priority`);
    for (const p of s.principles) if (nodes.get(p)?.kind !== "principle") problems.push(`${s.id}: unknown principle ${p}`);
    if (s.terminal?.submissionId && nodes.get(s.terminal.submissionId)?.kind !== "submission") problems.push(`${s.id}: unknown submission ${s.terminal.submissionId}`);
  }
  if (!sits.has(world.start)) problems.push(`start ${world.start} is not a situation`);

  const optionsFrom = new Map<string, string[]>();
  for (const o of world.options) {
    dup(o.id);
    if (!sits.has(o.from)) problems.push(`${o.id}: from ${o.from} is not a situation`);
    if (sits.get(o.from)?.terminal) problems.push(`${o.id}: options cannot leave a terminal situation`);
    (optionsFrom.get(o.from) ?? optionsFrom.set(o.from, []).get(o.from)!).push(o.id);
    if (o.graphId && !nodes.has(o.graphId) && !edges.has(o.graphId)) problems.push(`${o.id}: unknown graphId ${o.graphId}`);
    if (o.steps.length < 2) problems.push(`${o.id}: needs at least 2 steps`);
    if (o.rationale.trim().length < 20) problems.push(`${o.id}: rationale too thin`);
    if (!o.risk.trim()) problems.push(`${o.id}: missing risk`);
    if (!o.outcomes.length) problems.push(`${o.id}: no outcomes`);
    if (o.kind !== "wait" && o.kind !== "reset" && !o.outcomes.some(x => x.label !== "success")) problems.push(`${o.id}: no failure branch (stuffed/countered/partial/reversal)`);
    for (const x of o.outcomes) {
      if (!(x.weight > 0)) problems.push(`${o.id}: outcome weight must be > 0`);
      if (!sits.has(x.to) && !opts.allowDangling) problems.push(`${o.id}: outcome to ${x.to} is not a situation`);
    }
    for (const p of o.principles) if (nodes.get(p)?.kind !== "principle") problems.push(`${o.id}: unknown principle ${p}`);
  }
  for (const b of world.blocked) {
    dup(b.id);
    if (!sits.has(b.from)) problems.push(`${b.id}: from ${b.from} is not a situation`);
    if (b.reason.trim().length < 20) problems.push(`${b.id}: reason too thin`);
    if (b.graphId && !nodes.has(b.graphId) && !edges.has(b.graphId)) problems.push(`${b.id}: unknown graphId ${b.graphId}`);
  }
  for (const t of world.threats) {
    dup(t.id);
    if (!sits.has(t.from)) problems.push(`${t.id}: from ${t.from} is not a situation`);
    if (!sits.has(t.to) && !opts.allowDangling) problems.push(`${t.id}: to ${t.to} is not a situation`);
    const own = new Set(optionsFrom.get(t.from) ?? []);
    for (const a of t.answers) if (!own.has(a)) problems.push(`${t.id}: answer ${a} is not an option from ${t.from}`);
  }
  for (const s of world.situations) {
    if (s.terminal) continue;
    if (!(optionsFrom.get(s.id)?.length)) problems.push(`${s.id}: non-terminal situation with no options`);
    if (s.initiative === "them" && !world.threats.some(t => t.from === s.id)) problems.push(`${s.id}: initiative "them" but no threats`);
  }
  if (!opts.allowDangling) {
    // every situation reachable from start
    const seen = new Set([world.start]);
    const queue = [world.start];
    const next = new Map<string, string[]>();
    for (const o of world.options) for (const x of o.outcomes) (next.get(o.from) ?? next.set(o.from, []).get(o.from)!).push(x.to);
    for (const t of world.threats) (next.get(t.from) ?? next.set(t.from, []).get(t.from)!).push(t.to);
    while (queue.length) for (const n of next.get(queue.shift()!) ?? []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
    for (const s of world.situations) if (!seen.has(s.id)) problems.push(`${s.id}: unreachable from start`);
  }
  return problems;
}
