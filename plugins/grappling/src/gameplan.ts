import { itemName, reactionLabel, type GraphIndex } from "./graph.ts";
import type { GraphEdge, MasteryState, MasteryView } from "./types.ts";

/** The game the learner declared (guillotine, kimura, buggy, hip escape; mount triad on top). Used until mastery data shows more. */
export const DECLARED_GAME: string[] = [
  "s.guillotine", "s.kimura", "s.buggy", "t.side-frame-shrimp", "t.side-recover-guard",
  "mount.top", "s.arm-triangle-mount", "s.mounted-triangle", "s.armbar-mount", "t.smount-armbar", "t.mount-arm-triangle",
];

export interface GamePlan {
  nodes: string[];
  edges: string[];
}

const STATE_RANK: Record<MasteryState, number> = { unknown: 0, failing: 1, learned: 2, read: 3, rehearsed: 3, drilled: 4, "hit-live": 5 };
const KNOWN: Record<string, boolean> = { learned: true, read: true, rehearsed: true, drilled: true, "hit-live": true };

/** The A-game tree: what the learner has declared or has shown evidence of, joined by the edges between them. */
export function buildGamePlan(ix: GraphIndex, views: Record<string, MasteryView>, extra: string[] = [], maxEdges = 48): GamePlan {
  const core = new Set<string>([...DECLARED_GAME, ...extra].filter(id => ix.node.has(id) || ix.edge.has(id)));
  for (const [id, v] of Object.entries(views)) if (KNOWN[v.state] && (ix.node.has(id) || ix.edge.has(id))) core.add(id);
  const rank = (e: GraphEdge) => STATE_RANK[views[e.id]?.state ?? "unknown"] * 2 + (core.has(e.id) ? 3 : 0) + (e.kind === "dilemma" ? 1 : 0);
  const chosen = new Map<string, GraphEdge>();
  const nodeSet = new Set<string>([...core].filter(id => ix.node.has(id)));
  // edges that are in the game, or that connect two nodes of the game
  for (const e of ix.graph.edges) {
    const inGame = core.has(e.id);
    const joins = nodeSet.has(e.from) && nodeSet.has(e.to) && (e.kind === "dilemma" || KNOWN[views[e.id]?.state ?? "unknown"] || e.type === "submission-entry");
    const entry = e.kind === "technique" && e.type === "submission-entry" && nodeSet.has(e.to) && ix.node.get(e.to)?.kind === "submission";
    if (inGame || joins || entry) chosen.set(e.id, e);
  }
  let edges = [...chosen.values()];
  if (edges.length > maxEdges) edges = edges.sort((a, b) => rank(b) - rank(a)).slice(0, maxEdges);
  const nodes = new Set<string>();
  for (const e of edges) { nodes.add(e.from); nodes.add(e.to); }
  for (const id of nodeSet) if (ix.node.get(id)?.kind !== "principle") nodes.add(id);
  return { nodes: [...nodes].filter(id => ix.node.get(id)?.kind !== "principle"), edges: edges.map(e => e.id) };
}

const CLASS_DEF: Record<MasteryState | "decaying", string> = {
  unknown: "fill:#2a2f3a,stroke:#8b93a1,color:#e6e8ee",
  learned: "fill:#1d3f7a,stroke:#4c8dff,color:#e6e8ee",
  read: "fill:#243a66,stroke:#7aa7ff,color:#e6e8ee",
  rehearsed: "fill:#3b2a5c,stroke:#a78bfa,color:#e6e8ee",
  drilled: "fill:#0e4a4a,stroke:#16b3b3,color:#e6e8ee",
  "hit-live": "fill:#175c31,stroke:#2fb457,color:#e6e8ee",
  failing: "fill:#6b1f22,stroke:#e5484d,color:#e6e8ee",
  decaying: "fill:#5c4310,stroke:#f0a020,color:#e6e8ee",
};

const clean = (s: string) => s.replace(/["\n\r]/g, "'").replace(/[<>]/g, "").slice(0, 70);

/** Mermaid flowchart for the plan: positions are boxes, submissions hexagons, dilemmas dashed with the opponent's reaction. */
export function toMermaid(ix: GraphIndex, plan: GamePlan, views: Record<string, MasteryView>): string {
  const idx = new Map(plan.nodes.map((id, i) => [id, `n${i}`]));
  const lines = ["flowchart LR"];
  const byClass = new Map<string, string[]>();
  for (const id of plan.nodes) {
    const n = ix.node.get(id);
    if (!n) continue;
    const v = views[id];
    const cls = v?.decaying ? "decaying" : v?.state ?? "unknown";
    const key = idx.get(id)!;
    lines.push(n.kind === "submission" ? `  ${key}{{"${clean(n.name)}"}}` : `  ${key}["${clean(n.name)}"]`);
    (byClass.get(cls) ?? byClass.set(cls, []).get(cls)!).push(key);
  }
  for (const id of plan.edges) {
    const e = ix.edge.get(id);
    const a = e && idx.get(e.from), b = e && idx.get(e.to);
    if (!e || !a || !b) continue;
    lines.push(e.kind === "technique" ? `  ${a} -->|"${clean(e.name)}"| ${b}` : `  ${a} -. "${clean(reactionLabel(e.reaction))}" .-> ${b}`);
  }
  for (const [cls, ids] of byClass) lines.push(`  classDef ${cls.replace("-", "")} ${CLASS_DEF[cls as MasteryState | "decaying"]}`, `  class ${ids.join(",")} ${cls.replace("-", "")}`);
  return lines.join("\n");
}

/** Short text outline: one line per source node. Useful when Mermaid is not available. */
export function toOutline(ix: GraphIndex, plan: GamePlan): string {
  const out = new Map<string, string[]>();
  for (const id of plan.edges) {
    const e = ix.edge.get(id);
    if (!e) continue;
    const label = e.kind === "technique" ? `${e.name} → ${itemName(ix, e.to)}` : `${reactionLabel(e.reaction)} → ${itemName(ix, e.to)}`;
    (out.get(e.from) ?? out.set(e.from, []).get(e.from)!).push(label);
  }
  return [...out].map(([from, items]) => `${itemName(ix, from)}\n${items.map(i => `  - ${i}`).join("\n")}`).join("\n");
}
