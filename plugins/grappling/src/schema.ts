import { EDGE_TYPES, FAMILIES, RULESETS, SYSTEM_IDS, type Graph, type GraphEdge, type GraphNode } from "./types.ts";

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}

const PERSPECTIVES = ["top", "bottom", "neutral"];
const SOURCES = ["seed", "taught", "user", "debrief"];
const LEGAL = ["legal", "illegal", "check"];
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const oneOf = (list: readonly string[], v: unknown): boolean => typeof v === "string" && list.includes(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === "string");

/** Shape-only validation of one node (no reference checks). */
export function validateNodeShape(n: GraphNode | unknown): string[] {
  const errs: string[] = [];
  if (!n || typeof n !== "object") return ["node is not an object"];
  const node = n as Record<string, unknown>;
  const id = String(node.id ?? "?");
  const e = (m: string) => errs.push(`${id}: ${m}`);
  if (!nonEmpty(node.id)) e("missing id");
  if (!nonEmpty(node.name)) e("missing name");
  if (typeof node.summary !== "string") e("missing summary");
  if (!oneOf(SOURCES, node.source)) e("invalid source");
  if (node.kind === "position") {
    if (!nonEmpty(node.hub)) e("position needs a hub");
    if (!oneOf(PERSPECTIVES, node.perspective)) e("invalid perspective");
  } else if (node.kind === "principle") {
    // nothing further
  } else if (node.kind === "submission") {
    if (!oneOf(FAMILIES, node.family)) e(`invalid family ${String(node.family)}`);
    if (!nonEmpty(node.hub)) e("submission needs a hub");
    if (!oneOf(PERSPECTIVES, node.perspective)) e("invalid perspective");
    const prereq = node.controlPrerequisites;
    if (!Array.isArray(prereq) || prereq.length === 0 || !prereq.every(nonEmpty)) e("missing controlPrerequisites");
    if (!nonEmpty(node.mechanism)) e("missing mechanism");
    if (!nonEmpty(node.earlyCounter)) e("missing earlyCounter");
    if (!nonEmpty(node.lateEscape)) e("missing lateEscape");
    const legality = node.legality && typeof node.legality === "object" ? (node.legality as Record<string, unknown>) : {};
    for (const r of RULESETS) if (!oneOf(LEGAL, legality[r])) e(`missing legality for ${r}`);
    if (!strings(node.principles)) e("principles must be an array");
  } else e(`unknown kind ${String(node.kind)}`);
  return errs;
}

export function validateEdgeShape(edge: GraphEdge | unknown): string[] {
  const errs: string[] = [];
  if (!edge || typeof edge !== "object") return ["edge is not an object"];
  const x = edge as Record<string, unknown>;
  const id = String(x.id ?? "?");
  const e = (m: string) => errs.push(`${id}: ${m}`);
  if (!nonEmpty(x.id)) e("missing id");
  if (!nonEmpty(x.from) || !nonEmpty(x.to)) e("missing from/to");
  if (!oneOf(SOURCES, x.source)) e("invalid source");
  if (!strings(x.principles)) e("principles must be an array");
  if (!strings(x.systems) || !x.systems.every(s => oneOf(SYSTEM_IDS, s))) e("invalid systems");
  if (x.kind === "technique") {
    if (!oneOf(EDGE_TYPES, x.type)) e(`invalid type ${String(x.type)}`);
    if (!nonEmpty(x.name)) e("missing name");
  } else if (x.kind === "dilemma") {
    if (!nonEmpty(x.reaction)) e("dilemma needs the opponent's reaction label");
  } else e(`unknown kind ${String(x.kind)}`);
  return errs;
}

/** Full referential and completeness validation of a graph (seed or merged). */
export function validateGraph(g: Graph): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const nodes = new Map<string, GraphNode>();
  const hubs = new Set(g.hubs.map(h => h.id));
  if (hubs.size !== g.hubs.length) errors.push("duplicate hub ids");
  for (const n of g.nodes) {
    if (nodes.has(n.id)) errors.push(`${n.id}: duplicate node id`);
    nodes.set(n.id, n);
    errors.push(...validateNodeShape(n));
    if ((n.kind === "position" || n.kind === "submission") && !hubs.has(n.hub)) errors.push(`${n.id}: unknown hub ${n.hub}`);
  }
  const ids = new Set(nodes.keys());
  const edgeIds = new Set<string>();
  const connected = new Set<string>();
  const entered = new Set<string>();
  for (const e of g.edges) {
    if (edgeIds.has(e.id) || ids.has(e.id)) errors.push(`${e.id}: duplicate id`);
    edgeIds.add(e.id);
    errors.push(...validateEdgeShape(e));
    for (const end of [e.from, e.to]) {
      const node = nodes.get(end);
      if (!node) errors.push(`${e.id}: dangling reference ${end}`);
      else if (node.kind === "principle") errors.push(`${e.id}: edge endpoint ${end} is a principle`);
    }
    connected.add(e.from); connected.add(e.to); entered.add(e.to);
    for (const p of e.principles ?? []) {
      const pn = nodes.get(p);
      if (!pn) errors.push(`${e.id}: dangling principle ${p}`);
      else if (pn.kind !== "principle") errors.push(`${e.id}: ${p} is not a principle`);
    }
  }
  for (const n of g.nodes) {
    if (n.kind === "submission") {
      for (const p of n.principles ?? []) {
        const pn = nodes.get(p);
        if (!pn) errors.push(`${n.id}: dangling principle ${p}`);
        else if (pn.kind !== "principle") errors.push(`${n.id}: ${p} is not a principle`);
      }
      if (!entered.has(n.id)) warnings.push(`${n.id}: submission has no entry edge`);
    }
    if (n.kind === "position" && !connected.has(n.id)) warnings.push(`${n.id}: position has no edges`);
  }
  return { errors, warnings };
}
