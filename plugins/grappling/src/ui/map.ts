import { availability, itemName, reactionLabel, searchNodes, type GraphIndex } from "../graph.ts";
import { computeLayout, type Layout } from "../layout.ts";
import { FAMILIES, FAMILY_LABEL, type DilemmaEdge, type Family, type GraphEdge, type GraphNode, type Perspective } from "../types.ts";
import { placeLabels, type Box } from "./labels.ts";
import { App, STATE_COLOR } from "./app.ts";
import { clipsSection } from "./clips.ts";
import { h, svg, clear, pct } from "./dom.ts";
import { actionRow, chip, legalityBadges, legalityNote, sourceTag, statePill } from "./widgets.ts";

export const EDGE_COLOR: Record<string, string> = {
  transition: "#8b93a1", pass: "#a78bfa", sweep: "#38bdf8", takedown: "#fb923c", throw: "#f97316",
  "submission-entry": "#f43f5e", escape: "#34d399", retention: "#60a5fa", "back-take": "#eab308", dilemma: "#e879f9",
};

interface Filters {
  persp: "all" | Exclude<Perspective, "neutral">;
  positions: boolean; subs: boolean; principles: boolean; techniques: boolean; dilemmas: boolean;
  family: "all" | Family;
  legal: "show" | "dim" | "hide";
  hub: string;
}
const DEFAULT_FILTERS: Filters = { persp: "all", positions: true, subs: true, principles: true, techniques: true, dilemmas: true, family: "all", legal: "dim", hub: "all" };
const filterState = new WeakMap<App, Filters>();
const layoutCache = new WeakMap<GraphIndex, Layout>();
const viewState = new WeakMap<App, { tx: number; ty: number; k: number; selected: string | null }>();

const NODE_R = 10;

export function mountMap(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const f: Filters = filterState.get(app) ?? { ...DEFAULT_FILTERS };
  filterState.set(app, f);
  const ix = app.graph;
  let layout = layoutCache.get(ix);
  if (!layout) { layout = computeLayout(ix.graph); layoutCache.set(ix, layout); }
  const L = layout;
  const saved = viewState.get(app) ?? { tx: 0, ty: 0, k: 1, selected: null };
  viewState.set(app, saved);
  const vp = saved;

  const root = h("div", { class: "gr-map" });
  const toolbar = h("div", { class: "gr-toolbar" });
  const stage = h("div", { class: "gr-stage" });
  const canvasWrap = h("div", { class: "gr-canvas" });
  const panel = h("aside", { class: "gr-panel", attrs: { "aria-label": "Details" } });
  stage.append(canvasWrap, panel);
  root.append(toolbar, stage);
  container.append(root);

  // ---- svg scaffold -----------------------------------------------------------------------------------------
  const canvas = svg("svg", { class: "gr-svg", width: "100%", height: "100%", role: "img", "aria-label": "Positional graph" });
  const defs = svg("defs");
  for (const [key, color] of Object.entries(EDGE_COLOR)) {
    defs.append(svg("marker", { id: `gr-arrow-${key}`, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, orient: "auto", markerUnits: "userSpaceOnUse" }, svg("path", { d: "M0,0 L10,5 L0,10 z", fill: color })));
  }
  const world = svg("g", { class: "gr-world" });
  const hubLayer = svg("g"), edgeLayer = svg("g"), tempLayer = svg("g"), nodeLayer = svg("g"), labelLayer = svg("g"), hoverLayer = svg("g");
  world.append(hubLayer, edgeLayer, tempLayer, nodeLayer, labelLayer, hoverLayer);
  canvas.append(defs, world);
  canvasWrap.append(canvas);

  const hubEls = new Map<string, SVGGElement>();
  for (const hub of ix.graph.hubs) {
    const box = L.hubs[hub.id]!;
    const g = svg("g", { class: "gr-hub", "data-hub": hub.id });
    g.append(svg("circle", { cx: box.x, cy: box.y, r: box.r, class: "gr-hub-shape" }));
    const label = svg("text", { x: box.x, y: box.y - box.r - 10, class: "gr-hub-label", "text-anchor": "middle" });
    label.textContent = hub.name;
    label.addEventListener("click", () => zoomToHub(hub.id));
    g.append(label);
    hubLayer.append(g);
    hubEls.set(hub.id, g);
  }

  interface EdgeEl { edge: GraphEdge; line: SVGLineElement; hit: SVGLineElement; dot: SVGCircleElement }
  const edgeEls = new Map<string, EdgeEl>();
  for (const e of ix.graph.edges) {
    const a = L.pos[e.from], b = L.pos[e.to];
    if (!a || !b) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const x1 = a.x + (dx / d) * NODE_R, y1 = a.y + (dy / d) * NODE_R, x2 = b.x - (dx / d) * (NODE_R + 3), y2 = b.y - (dy / d) * (NODE_R + 3);
    const key = e.kind === "dilemma" ? "dilemma" : e.type;
    const line = svg("line", { x1, y1, x2, y2, class: `gr-edge gr-edge-${e.kind}`, stroke: EDGE_COLOR[key] ?? "#888", "marker-end": `url(#gr-arrow-${key})` });
    const hit = svg("line", { x1, y1, x2, y2, class: "gr-edge-hit" });
    const dot = svg("circle", { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, r: 4, class: "gr-edge-dot" });
    hit.addEventListener("click", ev => { ev.stopPropagation(); select(e.id); });
    if (e.kind === "dilemma") {
      const full = svg("title");
      full.textContent = reactionLabel(e.reaction);
      hit.append(full);
      hit.addEventListener("pointerenter", () => {
        const t = svg("text", { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 6, class: "gr-edge-label gr-edge-hover", "text-anchor": "middle" });
        t.textContent = reactionLabel(e.reaction);
        clear(hoverLayer);
        hoverLayer.append(t);
      });
      hit.addEventListener("pointerleave", () => clear(hoverLayer));
    }
    edgeLayer.append(line, hit, dot);
    edgeEls.set(e.id, { edge: e, line, hit, dot });
  }

  interface NodeEl { node: GraphNode; g: SVGGElement; shape: SVGElement; label: SVGTextElement }
  const nodeEls = new Map<string, NodeEl>();
  for (const n of ix.graph.nodes) {
    const p = L.pos[n.id];
    if (!p) continue;
    const g = svg("g", { class: `gr-node gr-node-${n.kind}`, transform: `translate(${p.x},${p.y})`, tabindex: 0, role: "button", "aria-label": n.name });
    let shape: SVGElement;
    if (n.kind === "submission") shape = svg("path", { d: "M0,-13 L13,0 L0,13 L-13,0 z", class: "gr-shape" });
    else if (n.kind === "principle") shape = svg("path", { d: "M-10,0 L-5,-9 L5,-9 L10,0 L5,9 L-5,9 z", class: "gr-shape" });
    else shape = svg("circle", { r: NODE_R, class: "gr-shape" });
    const label = svg("text", { y: 25, "text-anchor": "middle", class: "gr-label" });
    label.textContent = n.kind === "position" ? `${n.perspective === "top" ? "▲ " : n.perspective === "bottom" ? "▼ " : ""}${n.name}` : n.name;
    g.append(shape, label);
    g.addEventListener("click", ev => { ev.stopPropagation(); select(n.id); });
    g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(n.id); } });
    nodeLayer.append(g);
    nodeEls.set(n.id, { node: n, g, shape, label });
  }
  const sparRing = svg("circle", { r: 20, class: "gr-spar-ring", display: "none" });
  nodeLayer.append(sparRing);

  // ---- toolbar -----------------------------------------------------------------------------------------------
  const select_ = (label: string, options: [string, string][], value: string, on: (v: string) => void) => {
    const s = h("select", { attrs: { "aria-label": label }, title: label });
    for (const [v, t] of options) s.append(h("option", { text: t, attrs: { value: v } }));
    s.value = value;
    s.addEventListener("change", () => on(s.value));
    return s;
  };
  const toggle = (label: string, key: "positions" | "subs" | "principles" | "techniques" | "dilemmas") => {
    const input = h("input", { attrs: { type: "checkbox" } });
    input.checked = f[key];
    input.addEventListener("change", () => { f[key] = input.checked; restyle(); });
    return h("label", { class: "gr-check" }, input, label);
  };
  const search = h("input", { class: "gr-search", attrs: { type: "search", placeholder: "Find a position or technique…", "aria-label": "Find a node" } });
  const results = h("div", { class: "gr-results" });
  search.addEventListener("input", () => {
    clear(results);
    for (const n of searchNodes(ix, search.value, 7)) results.append(h("button", { class: "gr-result", text: n.name, attrs: { type: "button" }, on: { click: () => { search.value = ""; clear(results); select(n.id); centerOn(n.id); } } }));
  });
  toolbar.append(
    h("div", { class: "gr-search-wrap" }, search, results),
    select_("Perspective", [["all", "Top + bottom"], ["top", "Top only"], ["bottom", "Bottom only"]], f.persp, v => { f.persp = v as Filters["persp"]; restyle(); }),
    select_("Submission family", [["all", "All families"], ...FAMILIES.map((x): [string, string] => [x, FAMILY_LABEL[x]])], f.family, v => { f.family = v as Filters["family"]; restyle(); }),
    select_("Hub", [["all", "All hubs"], ...ix.graph.hubs.map((x): [string, string] => [x.id, x.name])], f.hub, v => { f.hub = v; restyle(); if (v !== "all") zoomToHub(v); else fit(); }),
    select_("Legality under your ruleset", [["dim", "Dim illegal"], ["hide", "Hide illegal"], ["show", "Show all"]], f.legal, v => { f.legal = v as Filters["legal"]; restyle(); }),
    toggle("Positions", "positions"), toggle("Submissions", "subs"), toggle("Principles", "principles"), toggle("Techniques", "techniques"), toggle("Dilemmas", "dilemmas"),
    h("button", { class: "gr-btn", text: "Fit", attrs: { type: "button" }, on: { click: () => fit() } }),
  );
  /** Where the learner is right now: a running Spar, else an unfinished Roll. */
  const livePosition = (): string | undefined => app.state.activeSpar?.currentPosition ?? (app.state.activeRoll && !app.state.activeRoll.over ? app.state.activeRoll.positionId : undefined);
  const live = h("button", { class: "gr-btn gr-live", attrs: { type: "button" }, on: { click: () => { const p = livePosition(); if (p) { select(p); centerOn(p); } } } });
  toolbar.append(live);
  const legend = h("div", { class: "gr-legend" });
  for (const s of ["unknown", "learned", "read", "rehearsed", "drilled", "hit-live", "failing"] as const) legend.append(h("span", { class: "gr-legend-item" }, h("span", { class: "gr-dot", style: `background:${STATE_COLOR[s]}` }), s.replace("-", " ")));
  legend.append(h("span", { class: "gr-legend-item" }, h("span", { class: "gr-dot gr-dot-decay", style: `border-color:${STATE_COLOR.decaying}` }), "decaying"), h("span", { class: "gr-legend-item" }, "◆ submission · ● position · ⬢ principle · ▲ top · ▼ bottom"));
  canvasWrap.append(legend);

  // ---- viewport ---------------------------------------------------------------------------------------------
  const size = () => ({ w: canvasWrap.clientWidth || 800, h: canvasWrap.clientHeight || 600 });
  let labelledAt = 0;
  function applyView(): void {
    world.setAttribute("transform", `translate(${vp.tx},${vp.ty}) scale(${vp.k})`);
    canvas.style.setProperty("--gr-inv", String(1 / vp.k));
    canvas.style.setProperty("--gr-node-scale", String(Math.max(1, Math.min(2.4, 0.7 / vp.k))));
    canvas.classList.toggle("gr-lod-pos", vp.k >= 0.55);
    canvas.classList.toggle("gr-lod-sub", vp.k >= 0.8);
    canvas.classList.toggle("gr-lod-edge", vp.k >= 1.1);
    canvas.classList.toggle("gr-lod-far", vp.k < 0.55);
    if (vp.k !== labelledAt) { labelledAt = vp.k; drawLabels(); }
  }
  function fit(): void {
    const { w, h: hh } = size();
    const b = L.bounds;
    vp.k = Math.min(w / (b.maxX - b.minX), hh / (b.maxY - b.minY));
    vp.tx = w / 2 - ((b.minX + b.maxX) / 2) * vp.k;
    vp.ty = hh / 2 - ((b.minY + b.maxY) / 2) * vp.k;
    applyView();
  }
  function zoomTo(cx: number, cy: number, radius: number): void {
    const { w, h: hh } = size();
    vp.k = Math.max(0.3, Math.min(2.4, Math.min(w, hh) / (radius * 2.1)));
    vp.tx = w / 2 - cx * vp.k;
    vp.ty = hh / 2 - cy * vp.k;
    applyView();
  }
  function zoomToHub(id: string): void { const b = L.hubs[id]; if (b) zoomTo(b.x, b.y, b.r); }
  function centerOn(id: string): void {
    const p = L.pos[id];
    if (!p) return;
    const { w, h: hh } = size();
    vp.k = Math.max(vp.k, 0.9);
    vp.tx = w / 2 - p.x * vp.k;
    vp.ty = hh / 2 - p.y * vp.k;
    applyView();
  }
  canvas.addEventListener("wheel", ev => {
    ev.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
    const k2 = Math.max(0.2, Math.min(3, vp.k * Math.exp(-ev.deltaY * 0.0015)));
    vp.tx = mx - ((mx - vp.tx) / vp.k) * k2;
    vp.ty = my - ((my - vp.ty) / vp.k) * k2;
    vp.k = k2;
    applyView();
  }, { passive: false });
  let drag: { x: number; y: number; tx: number; ty: number; moved: boolean } | null = null;
  canvas.addEventListener("pointerdown", ev => {
    if ((ev.target as Element).closest(".gr-node, .gr-edge-hit")) return;
    drag = { x: ev.clientX, y: ev.clientY, tx: vp.tx, ty: vp.ty, moved: false };
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener("pointermove", ev => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    vp.tx = drag.tx + dx; vp.ty = drag.ty + dy;
    applyView();
  });
  canvas.addEventListener("pointerup", ev => {
    if (drag && !drag.moved && !(ev.target as Element).closest(".gr-node, .gr-edge-hit")) select(null);
    drag = null;
  });
  const zoomBtns = h("div", { class: "gr-zoom" },
    h("button", { class: "gr-btn", text: "+", attrs: { type: "button", "aria-label": "Zoom in" }, on: { click: () => { const { w, h: hh } = size(); zoomBy(1.3, w / 2, hh / 2); } } }),
    h("button", { class: "gr-btn", text: "−", attrs: { type: "button", "aria-label": "Zoom out" }, on: { click: () => { const { w, h: hh } = size(); zoomBy(1 / 1.3, w / 2, hh / 2); } } }));
  canvasWrap.append(zoomBtns);
  function zoomBy(factor: number, mx: number, my: number): void {
    const k2 = Math.max(0.2, Math.min(3, vp.k * factor));
    vp.tx = mx - ((mx - vp.tx) / vp.k) * k2; vp.ty = my - ((my - vp.ty) / vp.k) * k2; vp.k = k2;
    applyView();
  }

  // ---- visibility and styling -----------------------------------------------------------------------------------
  const neighbours = (id: string): Set<string> => {
    const s = new Set<string>();
    for (const e of [...(ix.out.get(id) ?? []), ...(ix.inc.get(id) ?? [])]) { s.add(e.from); s.add(e.to); }
    return s;
  };
  function nodeVisible(n: GraphNode, hubSet: Set<string> | null): boolean {
    if (n.kind === "position" && !f.positions) return false;
    if (n.kind === "submission" && !f.subs) return false;
    if (n.kind === "principle") return f.principles;
    if (f.persp !== "all" && n.perspective !== "neutral" && n.perspective !== f.persp) return false;
    if (n.kind === "submission" && f.family !== "all" && n.family !== f.family) return false;
    if (f.legal === "hide" && availability(ix, n, app.settings) === "blocked") return false;
    if (hubSet && !hubSet.has(n.id)) return false;
    return true;
  }
  /** Dilemma labels only for the selection, placed so they overlap neither each other nor the nodes. Edges with no free spot show theirs on hover. */
  function drawLabels(): void {
    clear(labelLayer);
    const sel = vp.selected;
    if (!sel) return;
    const e = ix.edge.get(sel);
    const wanted = (e ? [e] : [...(ix.out.get(sel) ?? []), ...(ix.inc.get(sel) ?? [])])
      .filter((ed): ed is DilemmaEdge => ed.kind === "dilemma" && edgeEls.get(ed.id)?.line.style.display !== "none" && !!L.pos[ed.from] && !!L.pos[ed.to])
      .slice(0, 16);
    if (!wanted.length) return;
    const obstacles: Box[] = [];
    for (const [id, el] of nodeEls) {
      const p = L.pos[id];
      if (!p || el.g.style.display === "none") continue;
      const r = NODE_R * Math.max(1, Math.min(2.4, 0.7 / vp.k)) + 2;
      obstacles.push({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r });
      if (vp.k >= 0.55) {
        const nf = Math.min(30, Math.max(11, 11 / vp.k));
        const w = el.node.name.length * nf * 0.55;
        obstacles.push({ x: p.x - w / 2, y: p.y + 25 - nf, w, h: nf * 1.3 });
      }
    }
    const { placed } = placeLabels(wanted.map(ed => ({ id: ed.id, a: L.pos[ed.from]!, b: L.pos[ed.to]!, text: reactionLabel(ed.reaction) })), obstacles, vp.k);
    for (const lab of placed) {
      const t = svg("text", { x: lab.x, y: lab.y, class: "gr-edge-label", "text-anchor": "middle" });
      t.textContent = lab.text;
      labelLayer.append(t);
    }
  }
  function restyle(): void {
    const sel = vp.selected;
    let hubSet: Set<string> | null = null;
    if (f.hub !== "all") {
      hubSet = new Set<string>();
      for (const n of ix.graph.nodes) if (n.kind !== "principle" && n.hub === f.hub) { hubSet.add(n.id); for (const x of neighbours(n.id)) hubSet.add(x); }
      for (const n of ix.graph.nodes) if (n.kind === "principle") hubSet.add(n.id);
    }
    const visible = new Set<string>();
    const focusSet = new Set<string>();
    if (sel) {
      focusSet.add(sel);
      const e = ix.edge.get(sel);
      if (e) { focusSet.add(e.from); focusSet.add(e.to); for (const p of e.principles) focusSet.add(p); }
      else {
        for (const x of neighbours(sel)) focusSet.add(x);
        const node = ix.node.get(sel);
        if (node?.kind === "submission") for (const p of node.principles) focusSet.add(p);
        if (node?.kind === "principle") for (const ed of ix.graph.edges) if (ed.principles.includes(sel)) { focusSet.add(ed.from); focusSet.add(ed.to); }
      }
    }
    const incident = (e: GraphEdge) => sel === e.id || sel === e.from || sel === e.to || (!!sel && ix.node.get(sel)?.kind === "principle" && e.principles.includes(sel));
    for (const [id, el] of nodeEls) {
      const n = el.node;
      const vis = nodeVisible(n, hubSet);
      if (vis) visible.add(id);
      el.g.style.display = vis ? "" : "none";
      const v = app.view(id);
      const state = v?.state ?? "unknown";
      const avail = n.kind === "principle" ? "ok" : availability(ix, n, app.settings);
      el.shape.setAttribute("fill", STATE_COLOR[state]);
      el.g.classList.toggle("gr-selected", id === sel);
      el.g.classList.toggle("gr-decaying", !!v?.decaying);
      el.g.classList.toggle("gr-blocked", avail === "blocked");
      el.g.classList.toggle("gr-check", avail === "check");
      el.g.classList.toggle("gr-dim", !!sel && !focusSet.has(id));
      el.g.classList.toggle("gr-top", n.kind === "position" && n.perspective === "top");
      el.g.classList.toggle("gr-bottom", n.kind === "position" && n.perspective === "bottom");
    }
    for (const [id, el] of edgeEls) {
      const e = el.edge;
      const showKind = e.kind === "technique" ? f.techniques : f.dilemmas;
      const ends = visible.has(e.from) && visible.has(e.to);
      const avail = availability(ix, e, app.settings);
      const vis = showKind && ends && !(f.legal === "hide" && avail === "blocked");
      const d = vis ? "" : "none";
      el.line.style.display = d; el.hit.style.display = d;
      const v = app.view(id);
      const hasMastery = !!v && v.state !== "unknown";
      el.dot.style.display = vis && hasMastery ? "" : "none";
      if (hasMastery) el.dot.setAttribute("fill", STATE_COLOR[v.state]);
      const hot = incident(e);
      el.line.classList.toggle("gr-hot", hot);
      el.line.classList.toggle("gr-selected", id === sel);
      el.line.classList.toggle("gr-dim", !!sel && !hot);
      el.line.classList.toggle("gr-blocked", avail === "blocked");
      el.dot.classList.toggle("gr-dim", !!sel && !hot);
    }
    for (const [id, g] of hubEls) g.classList.toggle("gr-hub-hidden", f.hub !== "all" && f.hub !== id);
    // temporary principle links and dilemma labels for the selection
    clear(tempLayer);
    clear(labelLayer);
    if (sel) {
      const principleIds = new Set<string>();
      const e = ix.edge.get(sel);
      const node = ix.node.get(sel);
      if (e) e.principles.forEach(p => principleIds.add(p));
      else if (node?.kind === "submission") node.principles.forEach(p => principleIds.add(p));
      else if (node && node.kind !== "principle") for (const ed of [...(ix.out.get(sel) ?? []), ...(ix.inc.get(sel) ?? [])]) ed.principles.forEach(p => principleIds.add(p));
      const from = e ? e.from : sel;
      const a = L.pos[from];
      if (f.principles && a) for (const pid of principleIds) {
        const b = L.pos[pid];
        if (b) tempLayer.append(svg("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "gr-principle-link" }));
      }
    }
    drawLabels();
    // live roll highlight
    const live_ = livePosition();
    const lp = live_ ? L.pos[live_] : undefined;
    if (lp) { sparRing.setAttribute("cx", String(lp.x)); sparRing.setAttribute("cy", String(lp.y)); sparRing.setAttribute("display", ""); } else sparRing.setAttribute("display", "none");
    live.style.display = lp ? "" : "none";
    live.textContent = lp ? `● Live roll: ${itemName(ix, live_!)}` : "";
  }

  // ---- selection and panel ------------------------------------------------------------------------------------
  let panelAbort = new AbortController();
  const stopPanel = () => panelAbort.abort();
  signal.addEventListener("abort", stopPanel, { once: true });
  function select(id: string | null): void {
    vp.selected = id;
    restyle();
    renderPanel();
  }
  const ref = (id: string, label?: string) => chip(label ?? itemName(ix, id), () => { select(id); if (L.pos[id]) { /* keep view */ } }, id);
  const section = (title: string, ...children: (Node | null | false)[]) => { const s = h("section", { class: "gr-section" }, h("h4", { text: title })); for (const c of children) if (c) s.append(c); return s; };
  const list = (items: Node[]) => h("div", { class: "gr-list" }, ...items);

  function renderPanel(): void {
    panelAbort.abort();
    panelAbort = new AbortController();
    const sig = panelAbort.signal;
    clear(panel);
    const id = vp.selected;
    if (!id) {
      panel.append(h("h3", { text: "Positional map" }),
        h("p", { class: "gr-muted", text: `${ix.graph.nodes.filter(n => n.kind === "position").length} positions, ${ix.graph.nodes.filter(n => n.kind === "submission").length} submissions, ${ix.graph.nodes.filter(n => n.kind === "principle").length} principles, ${ix.graph.edges.length} edges. Click a node or edge for details. Scroll to zoom, drag to pan. Hub names zoom to their cluster.` }),
        h("p", { class: "gr-muted", text: "Seed content is AI-authored and unverified; verify with your coach. Corrections you teach override it." }));
      const pending = app.state.proposals.length;
      if (pending) panel.append(h("p", { class: "gr-warn gr-warn-check", text: `${pending} proposed technique${pending > 1 ? "s" : ""} from mat-log debriefs await confirmation on the Mat log tab.` }));
      return;
    }
    const node = ix.node.get(id);
    const edge = ix.edge.get(id);
    if (node) renderNode(node, sig); else if (edge) renderEdge(edge, sig);
  }
  function masteryBlock(id: string): HTMLElement {
    const v = app.view(id);
    const wrap = h("div", { class: "gr-mastery" }, statePill(v));
    if (v && v.state !== "unknown") {
      wrap.append(h("span", { class: "gr-muted", text: `recall ${pct(v.retrievability)} · can read ${v.canRead ? "yes" : "no"} · can do ${v.canDo ? "yes" : "no"} · live ${v.counts.live} · drill ${v.counts.drill} · decide ${v.counts.decide} · rehearsal ${v.counts.sim} · fails ${v.counts.fail}` }));
      wrap.append(h("span", { class: "gr-muted gr-small", text: "Can read is decision evidence; can do is mat drill or live rolling. A simulator rep is rehearsal, never a mat drill." }));
    }
    return wrap;
  }
  function edgeRow(e: GraphEdge, dir: "out" | "in"): HTMLElement {
    const other = dir === "out" ? e.to : e.from;
    const row = h("div", { class: "gr-edge-row" });
    if (e.kind === "technique") row.append(h("span", { class: "gr-tag", style: `--tag:${EDGE_COLOR[e.type]}`, text: e.type }), ref(e.id, e.name), h("span", { class: "gr-arrow", text: dir === "out" ? "→" : "←" }), ref(other));
    else row.append(h("span", { class: "gr-tag", style: `--tag:${EDGE_COLOR.dilemma}`, text: dir === "out" ? "if" : "reached if" }), ref(e.id, e.reaction), h("span", { class: "gr-arrow", text: dir === "out" ? "→" : "←" }), ref(other));
    const v = app.view(e.id);
    if (v && v.state !== "unknown") row.append(h("span", { class: "gr-dot", style: `background:${STATE_COLOR[v.state]}`, title: v.state }));
    if (availability(ix, e, app.settings) === "blocked") row.classList.add("gr-blocked");
    return row;
  }
  function renderNode(n: GraphNode, sig: AbortSignal): void {
    const head = h("div", { class: "gr-head" },
      h("div", { class: "gr-kicker", text: n.kind === "position" ? `Position · ${n.perspective} · ${ix.hub.get(n.hub)?.name ?? n.hub}` : n.kind === "submission" ? `Submission · ${FAMILY_LABEL[n.family]}${n.gi !== "both" ? ` · ${n.gi}` : ""}` : "Principle" }),
      h("h3", { text: n.name }));
    head.append(h("div", { class: "gr-row" }, masteryBlock(n.id), sourceTag(n.source)));
    panel.append(head);
    if (n.kind === "submission") panel.append(legalityBadges(app, n.legality));
    const warn = legalityNote(app, n);
    if (warn) panel.append(warn);
    const actions = actionRow(app, n.id, sig, { map: false, bridges: true });
    panel.append(actions.el);
    sig.addEventListener("abort", actions.dispose, { once: true });
    if (n.note) panel.append(h("p", { class: "gr-warn gr-warn-check", text: n.note }));
    panel.append(h("p", { text: n.summary }));
    if (n.kind === "position" && n.keyPoints?.length) panel.append(section("Key points", h("ul", {}, ...n.keyPoints.map(k => h("li", { text: k })))));
    if (n.kind === "submission") {
      panel.append(section("The four attributes",
        attr("Control prerequisites", h("ul", {}, ...n.controlPrerequisites.map(x => h("li", { text: x })))),
        attr("Mechanism", h("p", { text: n.mechanism })),
        attr("Early-stage counter", h("p", { text: n.earlyCounter })),
        attr("Late-stage escape", h("p", { text: n.lateEscape }))));
    }
    const outTech = (ix.out.get(n.id) ?? []).filter(e => e.kind === "technique");
    const outDil = (ix.out.get(n.id) ?? []).filter(e => e.kind === "dilemma");
    const inEdges = ix.inc.get(n.id) ?? [];
    if (outTech.length) panel.append(section(`Techniques from here (${outTech.length})`, list(outTech.map(e => edgeRow(e, "out")))));
    if (outDil.length) panel.append(section(`Dilemmas: what their reaction opens (${outDil.length})`, list(outDil.map(e => edgeRow(e, "out")))));
    if (inEdges.length) panel.append(section(`Reached from (${inEdges.length})`, list(inEdges.map(e => edgeRow(e, "in")))));
    if (n.kind === "principle") {
      const users = ix.graph.edges.filter(e => e.principles.includes(n.id));
      const subsUsing = ix.graph.nodes.filter(x => x.kind === "submission" && x.principles.includes(n.id));
      panel.append(section(`Used by (${users.length + subsUsing.length})`, list([...subsUsing.map(x => h("div", { class: "gr-edge-row" }, ref(x.id))), ...users.slice(0, 40).map(e => h("div", { class: "gr-edge-row" }, ref(e.id, itemName(ix, e.id))))])));
    } else {
      const pids = new Set<string>(n.kind === "submission" ? n.principles : []);
      for (const e of [...(ix.out.get(n.id) ?? []), ...inEdges]) e.principles.forEach(p => pids.add(p));
      if (pids.size) panel.append(section("Principles", h("div", { class: "gr-chips" }, ...[...pids].map(p => ref(p)))));
    }
    panel.append(section("Clips", clipsSection(app, n.id, sig)));
  }
  function attr(title: string, body: HTMLElement): HTMLElement { return h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: title }), body); }
  function renderEdge(e: GraphEdge, sig: AbortSignal): void {
    const head = h("div", { class: "gr-head" },
      h("div", { class: "gr-kicker", text: e.kind === "technique" ? `Technique · ${e.type}` : "Dilemma edge" }),
      h("h3", { text: e.kind === "technique" ? e.name : `If they ${e.reaction}` }));
    head.append(h("div", { class: "gr-row" }, masteryBlock(e.id), sourceTag(e.source)));
    panel.append(head);
    panel.append(h("div", { class: "gr-chips" }, ref(e.from), h("span", { class: "gr-arrow", text: "→" }), ref(e.to)));
    const warn = legalityNote(app, e);
    if (warn) panel.append(warn);
    if (e.kind === "technique" && e.flags?.includes("slam")) panel.append(h("p", { class: "gr-warn gr-warn-check", text: "Slam-type technique: gated by ruleset. Check your division's rules." }));
    const actions = actionRow(app, e.id, sig, { bridges: true });
    panel.append(actions.el);
    sig.addEventListener("abort", actions.dispose, { once: true });
    panel.append(h("p", { text: e.summary }));
    if (e.kind === "dilemma") panel.append(h("p", { class: "gr-muted", text: "A dilemma edge: when the opponent makes this reaction, this is the branch that punishes it. Attack so that every defense opens another option." }));
    if (e.principles.length) panel.append(section("Principles", h("div", { class: "gr-chips" }, ...e.principles.map(p => ref(p)))));
    if (e.systems.length) panel.append(section("Systems", h("div", { class: "gr-chips" }, ...e.systems.map(s => h("span", { class: "gr-tag", text: s })))));
    panel.append(section("Clips", clipsSection(app, e.id, sig)));
  }

  // ---- lifecycle ----------------------------------------------------------------------------------------------------
  const onTopic = (topic: string) => {
    if (topic === "state" || topic === "focus") {
      if (topic === "focus" && app.pendingFocus) { const id = app.pendingFocus; app.pendingFocus = null; select(id); centerOn(id); return; }
      restyle();
      if (vp.selected) renderPanel();
    }
  };
  app.subscribe(onTopic, signal);
  restyle();
  renderPanel();
  requestAnimationFrame(() => {
    if (vp.k === 1 && vp.tx === 0 && vp.ty === 0) fit(); else applyView();
    if (app.pendingFocus) { const id = app.pendingFocus; app.pendingFocus = null; select(id); centerOn(id); }
  });
  const resize = new ResizeObserver(() => applyView());
  resize.observe(canvasWrap);
  return () => { stopPanel(); resize.disconnect(); root.remove(); };
}
