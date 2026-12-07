import { nextUnit, unitProgress, type CurriculumUnit } from "../curriculum.ts";
import { itemName } from "../graph.ts";
import { App, mountButton, STATE_COLOR } from "./app.ts";
import { openGamePlan } from "./gameplan.ts";
import { h } from "./dom.ts";

const expanded = new WeakMap<App, Set<string>>();

export function mountCurriculum(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const open = expanded.get(app) ?? new Set<string>();
  expanded.set(app, open);
  const root = h("div", { class: "gr-curr" });
  container.append(root);
  let aborts: AbortController[] = [];

  const render = () => {
    for (const a of aborts) a.abort();
    aborts = [];
    root.replaceChildren();
    const views = app.state.mastery;
    const focus = nextUnit(app.units, views);
    const total = app.units.length;
    const done = app.units.filter(u => unitProgress(u, views).fraction >= 0.8).length;
    root.append(h("header", { class: "gr-curr-head" },
      h("h3", { text: "Curriculum" }),
      h("p", { class: "gr-muted", text: `Breadth first: recognize every hub and every submission family, then go deep one dilemma system at a time. ${done} of ${total} units are mostly learned (80%+ of items at least "learned").` }),
      focus ? h("p", { class: "gr-focus-note", text: `Next up: ${focus.title}` }) : h("p", { class: "gr-focus-note", text: "Every unit is mostly learned. Time for live rounds." })));
    const gpA = new AbortController();
    aborts.push(gpA);
    const gpHost = h("div", { class: "gr-actions" });
    root.querySelector(".gr-curr-head")!.append(gpHost);
    mountButton(app, gpHost, { label: "Export game plan", size: "sm", variant: "outline", title: "A one-page flowchart of your A-game as Mermaid and SVG", onClick: () => openGamePlan(app, signal) }, gpA.signal);
    for (const phase of ["skeleton", "system"] as const) {
      const units = app.units.filter(u => u.phase === phase);
      const done = units.filter(u => unitProgress(u, views).fraction >= 0.8).length;
      const sec = h("section", { class: "gr-phase" }, h("h4", { text: phase === "skeleton" ? `Phase 1: breadth-first skeleton (${done}/${units.length})` : `Phase 2: dilemma systems (${done}/${units.length})` }));
      for (const u of units) {
        const a = new AbortController();
        aborts.push(a);
        sec.append(unit(u, u.id === focus?.id, a.signal));
      }
      root.append(sec);
    }
  };

  const unit = (u: CurriculumUnit, isFocus: boolean, sig: AbortSignal): HTMLElement => {
    const p = unitProgress(u, app.state.mastery);
    const el = h("article", { class: `gr-unit${isFocus ? " gr-unit-focus" : ""}` });
    const bar = h("div", { class: "gr-bar", attrs: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(p.fraction * 100)), "aria-label": `${u.title} progress` } });
    const seg = (n: number, color: string) => h("span", { style: `width:${u.items.length ? (n / u.items.length) * 100 : 0}%;background:${color}` });
    bar.append(seg(p.live, STATE_COLOR["hit-live"]), seg(p.drilled - p.live, STATE_COLOR.drilled), seg(p.known - p.drilled, STATE_COLOR.learned), seg(p.failing, STATE_COLOR.failing));
    const header = h("div", { class: "gr-unit-head" },
      h("div", {}, h("strong", { text: u.title }), h("div", { class: "gr-muted", text: u.summary })),
      h("div", { class: "gr-unit-stat", text: `${p.known}/${p.total} · ${Math.round(p.fraction * 100)}%${p.live ? ` · ${p.live} live` : ""}${p.failing ? ` · ${p.failing} failing` : ""}` }));
    const toggleHost = h("span");
    header.append(toggleHost);
    el.append(header, bar);
    const isOpen = open.has(u.id);
    mountButton(app, toggleHost, { label: isOpen ? "Hide items" : "Items", size: "xs", variant: "ghost", onClick: () => { if (open.has(u.id)) open.delete(u.id); else open.add(u.id); render(); } }, sig);
    const actions = h("div", { class: "gr-actions" });
    const teach = h("span"), map = h("span");
    actions.append(teach, map);
    mountButton(app, teach, { label: "Teach me this unit", size: "sm", variant: "secondary", title: "Opens a new teaching session with this goal prefilled. On older hosts it copies the goal and opens Home instead.", onClick: () => app.teachUnit(u) }, sig);
    mountButton(app, map, { label: "Open in map", size: "sm", variant: "ghost", disabled: !u.focus.length, onClick: () => { const first = u.focus[0]; if (first) app.showOnMap(first); } }, sig);
    el.append(actions);
    if (isOpen) {
      const items = h("div", { class: "gr-unit-items" });
      for (const id of u.items) {
        const v = app.state.mastery[id];
        items.append(h("button", { class: "gr-item", attrs: { type: "button" }, on: { click: () => app.showOnMap(id) } },
          h("span", { class: "gr-dot", style: `background:${STATE_COLOR[v?.state ?? "unknown"]}` }), itemName(app.graph, id)));
      }
      el.append(items);
    }
    return el;
  };

  app.subscribe(topic => { if (topic === "state") render(); }, signal);
  render();
  return () => { for (const a of aborts) a.abort(); root.remove(); };
}
