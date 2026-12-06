import type { Graph } from "./types.ts";

export interface XY { x: number; y: number }
export interface HubBox extends XY { r: number }
export interface Layout {
  pos: Record<string, XY>;
  hubs: Record<string, HubBox>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

/** Deterministic PRNG so the map looks the same every time. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MIN_NODE_GAP = 44;
const HUB_GAP = 60;

interface Local { ids: string[]; x: Float64Array; y: Float64Array; radius: number }

/** Lay out one hub in its own frame: top positions up, bottom positions down, submissions pushed outward. */
function layoutHub(graph: Graph, members: string[], rand: () => number): Local {
  const n = members.length;
  const nodeById = new Map(graph.nodes.map(x => [x.id, x]));
  const index = new Map(members.map((id, i) => [id, i]));
  const base = 40 + 34 * Math.sqrt(n);
  const x = new Float64Array(n), y = new Float64Array(n), tx = new Float64Array(n), ty = new Float64Array(n);
  members.forEach((id, i) => {
    const node = nodeById.get(id)!;
    const side = (rand() - 0.5) * 2;
    const persp = node.kind === "position" || node.kind === "submission" ? node.perspective : "neutral";
    const vertical = persp === "top" ? -0.5 : persp === "bottom" ? 0.5 : 0;
    tx[i] = side * base * (node.kind === "submission" ? 0.9 : 0.55);
    ty[i] = vertical * base * (node.kind === "submission" ? 1.5 : 0.9);
    x[i] = tx[i]! + (rand() - 0.5) * 30; y[i] = ty[i]! + (rand() - 0.5) * 30;
  });
  const springs = graph.edges.filter(e => index.has(e.from) && index.has(e.to)).map(e => [index.get(e.from)!, index.get(e.to)!] as const);
  for (let it = 0; it < 400; it++) {
    const cool = Math.max(0.05, 1 - it / 400);
    const fx = new Float64Array(n), fy = new Float64Array(n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = x[j]! - x[i]!, dy = y[j]! - y[i]!;
      let d = Math.hypot(dx, dy);
      if (d >= 120) continue;
      if (d < 0.5) { dx = rand() - 0.5; dy = rand() - 0.5; d = Math.hypot(dx, dy) + 0.01; }
      const f = (120 - d) * 0.07;
      fx[i]! -= (dx / d) * f; fy[i]! -= (dy / d) * f; fx[j]! += (dx / d) * f; fy[j]! += (dy / d) * f;
    }
    for (const [a, b] of springs) {
      const dx = x[b]! - x[a]!, dy = y[b]! - y[a]!;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - 90) * 0.01;
      fx[a]! += (dx / d) * f; fy[a]! += (dy / d) * f; fx[b]! -= (dx / d) * f; fy[b]! -= (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      fx[i]! += (tx[i]! - x[i]!) * 0.03; fy[i]! += (ty[i]! - y[i]!) * 0.05;
      x[i]! += fx[i]! * cool * 1.3; y[i]! += fy[i]! * cool * 1.3;
    }
  }
  for (let it = 0; it < 100; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = x[j]! - x[i]!, dy = y[j]! - y[i]!;
      const d = Math.hypot(dx, dy);
      if (d >= MIN_NODE_GAP) continue;
      const push = (MIN_NODE_GAP - d) / 2 + 0.01;
      const ux = d > 0.01 ? dx / d : rand() - 0.5, uy = d > 0.01 ? dy / d : rand() - 0.5;
      x[i]! -= ux * push; y[i]! -= uy * push; x[j]! += ux * push; y[j]! += uy * push;
      moved = true;
    }
    if (!moved) break;
  }
  const cx = x.reduce((s, v) => s + v, 0) / Math.max(1, n), cy = y.reduce((s, v) => s + v, 0) / Math.max(1, n);
  let radius = 30;
  for (let i = 0; i < n; i++) { x[i]! -= cx; y[i]! -= cy; radius = Math.max(radius, Math.hypot(x[i]!, y[i]!)); }
  return { ids: members, x, y, radius: radius + 50 };
}

/** Clustered layout: each hub is settled on its own, then the hubs are placed so clusters never overlap. */
export function computeLayout(graph: Graph): Layout {
  const rand = rng(1337);
  const hubIds = graph.hubs.map(h => h.id);
  const members = new Map<string, string[]>(hubIds.map(id => [id, []]));
  const nodeHub = new Map<string, string>();
  for (const n of graph.nodes) if (n.kind !== "principle") { members.get(n.hub)?.push(n.id); nodeHub.set(n.id, n.hub); }
  const local = new Map(hubIds.map(id => [id, layoutHub(graph, members.get(id)!, rand)]));

  const link = new Map<string, number>();
  for (const e of graph.edges) {
    const a = nodeHub.get(e.from), b = nodeHub.get(e.to);
    if (!a || !b || a === b) continue;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    link.set(key, (link.get(key) ?? 0) + 1);
  }
  const hubPos = new Map<string, XY>();
  const totalR = hubIds.reduce((s, id) => s + local.get(id)!.radius, 0);
  const ringR = Math.max(300, totalR / Math.PI);
  hubIds.forEach((id, i) => {
    const ang = (i / hubIds.length) * Math.PI * 2 - Math.PI / 2;
    hubPos.set(id, { x: Math.cos(ang) * ringR, y: Math.sin(ang) * ringR });
  });
  for (let it = 0; it < 900; it++) {
    const cool = 1 - it / 900 * 0.9;
    const force = new Map<string, XY>(hubIds.map(id => [id, { x: 0, y: 0 }]));
    for (let i = 0; i < hubIds.length; i++) for (let j = i + 1; j < hubIds.length; j++) {
      const a = hubIds[i]!, b = hubIds[j]!;
      const pa = hubPos.get(a)!, pb = hubPos.get(b)!;
      let dx = pb.x - pa.x, dy = pb.y - pa.y;
      let d = Math.hypot(dx, dy);
      if (d < 1) { dx = rand() - 0.5; dy = rand() - 0.5; d = Math.hypot(dx, dy); }
      const min = local.get(a)!.radius + local.get(b)!.radius + HUB_GAP;
      const weight = link.get(a < b ? `${a}|${b}` : `${b}|${a}`) ?? 0;
      let f = 0;
      if (d < min) f = -(min - d) * 0.6;
      else if (weight) f = Math.min(weight, 10) * (d - min - 40) * 0.0025;
      const fx = (dx / d) * f, fy = (dy / d) * f;
      force.get(a)!.x += fx; force.get(a)!.y += fy; force.get(b)!.x -= fx; force.get(b)!.y -= fy;
    }
    for (const id of hubIds) {
      const p = hubPos.get(id)!, f = force.get(id)!;
      f.x -= p.x * 0.0006; f.y -= p.y * 0.0006;
      p.x += f.x * cool; p.y += f.y * cool;
    }
  }
  // hard overlap resolution
  for (let it = 0; it < 200; it++) {
    let moved = false;
    for (let i = 0; i < hubIds.length; i++) for (let j = i + 1; j < hubIds.length; j++) {
      const a = hubIds[i]!, b = hubIds[j]!;
      const pa = hubPos.get(a)!, pb = hubPos.get(b)!;
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const min = local.get(a)!.radius + local.get(b)!.radius + HUB_GAP * 0.5;
      if (d >= min) continue;
      const push = (min - d) / 2 + 0.5;
      pa.x -= (dx / d) * push; pa.y -= (dy / d) * push; pb.x += (dx / d) * push; pb.y += (dy / d) * push;
      moved = true;
    }
    if (!moved) break;
  }

  const pos: Record<string, XY> = {};
  const hubs: Record<string, HubBox> = {};
  for (const id of hubIds) {
    const l = local.get(id)!, c = hubPos.get(id)!;
    l.ids.forEach((nid, i) => { pos[nid] = { x: Math.round(c.x + l.x[i]!), y: Math.round(c.y + l.y[i]!) }; });
    hubs[id] = { x: Math.round(c.x), y: Math.round(c.y), r: Math.round(l.radius) };
  }

  // principles on an outer ring
  const principles = graph.nodes.filter(n => n.kind === "principle");
  const maxR = Math.max(200, ...Object.values(hubs).map(b => Math.hypot(b.x, b.y) + b.r)) + 120;
  principles.forEach((n, i) => {
    const ang = (i / principles.length) * Math.PI * 2 - Math.PI / 2;
    pos[n.id] = { x: Math.round(Math.cos(ang) * maxR), y: Math.round(Math.sin(ang) * maxR) };
  });
  const xs = Object.values(pos).map(p => p.x), ys = Object.values(pos).map(p => p.y);
  return { pos, hubs, bounds: { minX: Math.min(...xs) - 90, minY: Math.min(...ys) - 90, maxX: Math.max(...xs) + 90, maxY: Math.max(...ys) + 90 } };
}
