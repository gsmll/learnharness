import {
  FAMILY_LABEL, type DilemmaEdge, type Graph, type GraphEdge, type GraphNode, type Hub, type Legal, type Overlay, type PositionNode,
  type PrincipleNode, type Ruleset, type Settings, type SubmissionNode, type TechniqueEdge,
} from "./types.ts";

/** A base graph plus the user overlay. Overlay entries (taught, user, debrief) replace base entries with the same id. */
export function mergeInto(seed: Graph, overlay: Overlay | undefined): Graph {
  const nodes = new Map<string, GraphNode>(seed.nodes.map(n => [n.id, n]));
  const edges = new Map<string, GraphEdge>(seed.edges.map(e => [e.id, e]));
  for (const [id, n] of Object.entries(overlay?.nodes ?? {})) nodes.set(id, n);
  for (const [id, e] of Object.entries(overlay?.edges ?? {})) edges.set(id, e);
  return { hubs: seed.hubs, nodes: [...nodes.values()], edges: [...edges.values()] };
}

export interface GraphIndex {
  graph: Graph;
  node: Map<string, GraphNode>;
  edge: Map<string, GraphEdge>;
  hub: Map<string, Hub>;
  out: Map<string, GraphEdge[]>;
  inc: Map<string, GraphEdge[]>;
}
export function indexGraph(graph: Graph): GraphIndex {
  const node = new Map(graph.nodes.map(n => [n.id, n]));
  const edge = new Map(graph.edges.map(e => [e.id, e]));
  const out = new Map<string, GraphEdge[]>();
  const inc = new Map<string, GraphEdge[]>();
  for (const e of graph.edges) {
    (out.get(e.from) ?? out.set(e.from, []).get(e.from)!).push(e);
    (inc.get(e.to) ?? inc.set(e.to, []).get(e.to)!).push(e);
  }
  return { graph, node, edge, hub: new Map(graph.hubs.map(h => [h.id, h])), out, inc };
}

export type Item = GraphNode | GraphEdge;
export function itemName(ix: GraphIndex, id: string): string {
  const n = ix.node.get(id);
  if (n) return n.name;
  const e = ix.edge.get(id);
  if (!e) return id;
  return e.kind === "technique" ? e.name : `${nodeName(ix, e.from)} → ${nodeName(ix, e.to)} (${e.reaction})`;
}
function nodeName(ix: GraphIndex, id: string): string { return ix.node.get(id)?.name ?? id; }
/** "if …" label for a dilemma reaction. Seed reactions name their subject ("defender posts…");
 * taught ones may not ("posts…"), so those get one ("opponent posts…"). */
export function reactionLabel(reaction: string): string {
  const r = reaction.trim();
  return /^(the )?(defender|opponent|they|he|she)\b/i.test(r) ? `if ${r}` : `if opponent ${r}`;
}

/** Legality of a node or edge under a ruleset; items without explicit legality are legal. */
export function legalityOf(item: Item, ruleset: Ruleset): Legal {
  if (item.kind === "submission") return item.legality[ruleset];
  if (item.kind === "technique") return item.legality?.[ruleset] ?? "legal";
  if (item.kind === "position") return item.legality?.[ruleset] ?? "legal";
  return "legal";
}
/** Dilemma edges inherit legality from their destination when it is a submission. */
export function effectiveLegality(ix: GraphIndex, item: Item, ruleset: Ruleset): Legal {
  const own = legalityOf(item, ruleset);
  if (own !== "legal") return own;
  if (item.kind === "dilemma" || item.kind === "technique") {
    const to = ix.node.get(item.to);
    if (to) {
      const l = legalityOf(to, ruleset);
      if (l !== "legal") return l;
    }
  }
  return "legal";
}

export function isSub(n: GraphNode | undefined): n is SubmissionNode { return n?.kind === "submission"; }
export function isPosition(n: GraphNode | undefined): n is PositionNode { return n?.kind === "position"; }
export function isPrinciple(n: GraphNode | undefined): n is PrincipleNode { return n?.kind === "principle"; }
export function isTechnique(e: GraphEdge): e is TechniqueEdge { return e.kind === "technique"; }
export function isDilemma(e: GraphEdge): e is DilemmaEdge { return e.kind === "dilemma"; }

export function nodesByKind<K extends GraphNode["kind"]>(g: Graph, kind: K): Extract<GraphNode, { kind: K }>[] {
  return g.nodes.filter((n): n is Extract<GraphNode, { kind: K }> => n.kind === kind);
}

/** Case/diacritic-insensitive match over names, aliases and ids. */
export function searchNodes(ix: GraphIndex, query: string, limit = 8): GraphNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: [number, GraphNode][] = [];
  for (const n of ix.graph.nodes) {
    const names = [n.name, n.id, ...(n.aliases ?? [])].map(s => s.toLowerCase());
    let best = 0;
    for (const s of names) {
      if (s === q) best = Math.max(best, 100);
      else if (s.startsWith(q)) best = Math.max(best, 70);
      else if (s.includes(q)) best = Math.max(best, 50);
    }
    if (!best) {
      const words = q.split(/\s+/);
      if (words.length > 1 && words.every(w => names.some(s => s.includes(w)))) best = 30;
    }
    if (best) scored.push([best, n]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(s => s[1]);
}

export function resolveNode(ix: GraphIndex, ref: string): GraphNode | undefined {
  return ix.node.get(ref) ?? searchNodes(ix, ref, 1)[0];
}

export interface Subgraph {
  center: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}
/** Breadth-first neighbourhood (both directions) around a node, including linked principles. */
export function subgraph(ix: GraphIndex, centerId: string, depth = 1, maxNodes = 60): Subgraph {
  const seen = new Set<string>([centerId]);
  let frontier = [centerId];
  const edges = new Map<string, GraphEdge>();
  for (let d = 0; d < depth; d++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const e of [...(ix.out.get(id) ?? []), ...(ix.inc.get(id) ?? [])]) {
        if (seen.size >= maxNodes) break;
        edges.set(e.id, e);
        for (const end of [e.from, e.to]) if (!seen.has(end)) { seen.add(end); next.push(end); }
      }
    }
    frontier = next;
  }
  const principles = new Set<string>();
  for (const e of edges.values()) for (const p of e.principles) principles.add(p);
  const center = ix.node.get(centerId);
  if (center?.kind === "submission") for (const p of center.principles) principles.add(p);
  const nodes = [...seen, ...principles].map(id => ix.node.get(id)).filter((n): n is GraphNode => !!n);
  return { center: centerId, nodes, edges: [...edges.values()] };
}

/** Compact, model-readable description of a subgraph. */
export function describeSubgraph(ix: GraphIndex, sg: Subgraph): string {
  const lines: string[] = [];
  const c = ix.node.get(sg.center);
  if (c) lines.push(describeNode(ix, c), "");
  lines.push("Neighbours:");
  for (const n of sg.nodes) {
    if (n.id === sg.center) continue;
    lines.push(`- ${n.id} [${n.kind}${n.kind === "position" ? "/" + n.perspective : n.kind === "submission" ? "/" + n.family : ""}] ${n.name}`);
  }
  lines.push("", "Edges:");
  for (const e of sg.edges) {
    if (e.kind === "technique") lines.push(`- ${e.id}: ${e.from} --${e.type}: ${e.name}--> ${e.to}`);
    else lines.push(`- ${e.id}: ${e.from} --[opponent: ${e.reaction}]--> ${e.to}`);
  }
  return lines.join("\n");
}
export function describeNode(ix: GraphIndex, n: GraphNode): string {
  if (n.kind === "position") {
    const hub = ix.hub.get(n.hub)?.name ?? n.hub;
    return `${n.id}: ${n.name} (${n.perspective}, hub: ${hub}, source: ${n.source})\n${n.summary}${n.keyPoints?.length ? "\nKey points: " + n.keyPoints.join("; ") : ""}`;
  }
  if (n.kind === "principle") return `${n.id}: ${n.name} (principle, source: ${n.source})\n${n.summary}`;
  return [
    `${n.id}: ${n.name} (${FAMILY_LABEL[n.family]}, source: ${n.source})`, n.summary,
    `Control prerequisites: ${n.controlPrerequisites.join("; ")}`, `Mechanism: ${n.mechanism}`,
    `Early counter: ${n.earlyCounter}`, `Late escape: ${n.lateEscape}`,
    `Legality (IBJJF white / ADCC / sub-only): ${n.legality["ibjjf-white"]} / ${n.legality.adcc} / ${n.legality["sub-only"]}`,
  ].join("\n");
}

/** `id: name` lines for prompts: lets a model reference graph ids without hallucinating them. */
export function catalogText(g: Graph): string {
  const lines: string[] = ["POSITIONS (id | name | perspective):"];
  for (const n of g.nodes) if (n.kind === "position") lines.push(`${n.id} | ${n.name} | ${n.perspective}`);
  lines.push("SUBMISSIONS (id | name | family):");
  for (const n of g.nodes) if (n.kind === "submission") lines.push(`${n.id} | ${n.name} | ${n.family}`);
  lines.push("PRINCIPLES (id | name):");
  for (const n of g.nodes) if (n.kind === "principle") lines.push(`${n.id} | ${n.name}`);
  lines.push("TECHNIQUE EDGES (id | from -> to | name):");
  for (const e of g.edges) if (e.kind === "technique") lines.push(`${e.id} | ${e.from} -> ${e.to} | ${e.name}`);
  return lines.join("\n");
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "item";
}

export type Availability = "ok" | "check" | "blocked";
/** Whether an item can be used under the learner's ruleset and gi/no-gi setting. Blocked items are illegal or need the other kit. */
export function availability(ix: GraphIndex, item: Item, settings: Pick<Settings, "ruleset" | "gi">): Availability {
  const l = effectiveLegality(ix, item, settings.ruleset);
  if (l === "illegal") return "blocked";
  const sub = item.kind === "submission" ? item : item.kind === "technique" || item.kind === "dilemma" ? ix.node.get(item.to) : undefined;
  if (sub?.kind === "submission") {
    if (sub.gi === "gi-only" && settings.gi === "nogi") return "blocked";
    if (sub.gi === "nogi-only" && settings.gi === "gi") return "blocked";
  }
  return l === "check" ? "check" : "ok";
}
