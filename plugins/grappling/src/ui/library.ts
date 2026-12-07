import { rankUnits, unitProgress, type CurriculumUnit } from "../curriculum.ts";
import { availability, itemName } from "../graph.ts";
import { FAMILIES, FAMILY_LABEL, type DilemmaEdge, type Family, type SubmissionNode } from "../types.ts";
import { App, mountButton, STATE_COLOR } from "./app.ts";
import { h } from "./dom.ts";
import { openGamePlan } from "./gameplan.ts";
import { actionRow, chip, legalityBadges, legalityNote, sourceTag, statePill } from "./widgets.ts";

interface Filter { q: string; family: "all" | Family; legalOnly: boolean; open: Set<string>; units: Set<string> }
const state = new WeakMap<App, Filter>();

const words = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);
function subText(s: SubmissionNode): string {
  return [s.name, ...(s.aliases ?? []), s.summary, ...s.controlPrerequisites, s.mechanism, s.earlyCounter, s.lateEscape, s.family].join(" ").toLowerCase();
}
function unitText(app: App, u: CurriculumUnit): string {
  return [u.title, u.summary, ...u.items.map(id => itemName(app.graph, id))].join(" ").toLowerCase();
}

/** One searchable library: the curriculum and every submission by family, in collapsible sections. */
export function mountLibrary(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const f: Filter = state.get(app) ?? { q: "", family: "all", legalOnly: false, open: new Set(["curriculum"]), units: new Set() };
  state.set(app, f);
  const root = h("div", { class: "gr-lib" });
  const bar = h("div", { class: "gr-toolbar" });
  const body = h("div", { class: "gr-lib-body" });
  root.append(bar, body);
  container.append(root);

  const search = h("input", { class: "gr-search", attrs: { type: "search", placeholder: "Search techniques, prerequisites, counters, units…", "aria-label": "Search the library" } });
  search.value = f.q;
  const fam = h("select", { attrs: { "aria-label": "Family" } });
  fam.append(h("option", { text: "All families", attrs: { value: "all" } }), ...FAMILIES.map(x => h("option", { text: FAMILY_LABEL[x], attrs: { value: x } })));
  fam.value = f.family;
  const legal = h("input", { attrs: { type: "checkbox" } });
  legal.checked = f.legalOnly;
  const count = h("span", { class: "gr-muted gr-count" });
  bar.append(search, fam, h("label", { class: "gr-check" }, legal, "Only legal for me"), count);

  let aborts: AbortController[] = [];
  const fresh = (): AbortSignal => { const a = new AbortController(); aborts.push(a); return AbortSignal.any([a.signal, signal]); };

  /** A collapsible section. While searching, sections with matches open themselves. */
  const section = (id: string, title: string, meta: string, content: () => HTMLElement[], forceOpen: boolean): HTMLElement => {
    const el = h("details", { class: "gr-fold", dataset: { section: id } });
    el.open = forceOpen || f.open.has(id);
    el.append(h("summary", {}, h("span", { class: "gr-fold-title", text: title }), h("span", { class: "gr-muted", text: meta })));
    const inner = h("div", { class: "gr-fold-body" });
    el.append(inner);
    let built = false;
    const build = () => { if (built) return; built = true; inner.append(...content()); };
    if (el.open) build();
    el.addEventListener("toggle", () => { if (el.open) { f.open.add(id); build(); } else if (!forceOpen) f.open.delete(id); });
    return el;
  };

  const render = () => {
    for (const a of aborts) a.abort();
    aborts = [];
    body.replaceChildren();
    const q = words(f.q);
    const searching = q.length > 0;
    const subs = app.graph.graph.nodes.filter((n): n is SubmissionNode => n.kind === "submission");
    let shown = 0;

    // Curriculum
    const views = app.state.mastery;
    const units = app.units.filter(u => !searching || q.every(w => unitText(app, u).includes(w)));
    if ((f.family === "all") && units.length) {
      shown += units.length;
      const report = app.report;
      const ranked = rankUnits(app.graph, app.units, { views, mastery: undefined, ...(report ? { holes: report } : {}), settings: app.settings, now: app.state.now });
      const focus = ranked.find(r => !r.blocked);
      const done = app.units.filter(u => unitProgress(u, views).fraction >= 0.8).length;
      body.append(section("curriculum", "Curriculum", `${done} of ${app.units.length} units mostly learned${focus ? ` · next: ${focus.unit.title}` : ""}`, () => {
        const sig = fresh();
        const head = h("div", { class: "gr-lib-lead" },
          h("p", { class: "gr-muted", text: "Breadth first is a recognition track, not a gate: hubs and families are cheap recall, in parallel. Depth comes from one dilemma system at a time, ranked by your holes, due items and current game. Progress comes from your evidence." }));
        const gp = h("span");
        head.append(gp);
        mountButton(app, gp, { label: "Export game plan", size: "sm", variant: "outline", title: "A one-page flowchart of your A-game as Mermaid and SVG", onClick: () => openGamePlan(app, signal) }, sig);
        const out: HTMLElement[] = [head];
        for (const phase of ["skeleton", "system"] as const) {
          const list = units.filter(u => u.phase === phase);
          if (!list.length) continue;
          out.push(h("h4", { class: "gr-h", text: phase === "skeleton" ? "Recognition track (parallel, not a gate)" : "Dilemma systems (ranked for your game)" }));
          for (const u of list) {
            const rank = ranked.find(r => r.unit.id === u.id);
            out.push(unitCard(u, u.id === focus?.unit.id, fresh(), rank?.reasons ?? []));
          }
        }
        return out;
      }, searching));
    }

    // Submissions by family
    for (const family of FAMILIES) {
      if (f.family !== "all" && f.family !== family) continue;
      const group = subs.filter(s => s.family === family && (!searching || q.every(w => subText(s).includes(w))) && (!f.legalOnly || availability(app.graph, s, app.settings) !== "blocked"))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!group.length) continue;
      shown += group.length;
      const total = subs.filter(s => s.family === family).length;
      body.append(section(`family:${family}`, FAMILY_LABEL[family], `${group.length}${group.length !== total ? ` of ${total}` : ""}`, () => group.map(s => card(s, fresh())), searching));
    }
    count.textContent = searching || f.family !== "all" || f.legalOnly ? `${shown} matches` : "";
    if (!shown) body.append(h("div", { class: "gr-empty" }, h("p", { text: "Nothing matches. Try fewer words or clear the filters." })));
  };

  const dilemmaRows = (s: SubmissionNode): HTMLElement[] => {
    const out: HTMLElement[] = [];
    const pivot = (e: DilemmaEdge, from: boolean): HTMLElement => h("div", { class: "gr-edge-row" },
      h("span", { class: "gr-tag", style: "--tag:#e879f9", text: from ? "if" : "reached if" }),
      chip(e.reaction, () => app.showOnMap(e.id), e.summary), h("span", { class: "gr-arrow", text: from ? "→" : "←" }),
      chip(itemName(app.graph, from ? e.to : e.from), () => app.showOnMap(from ? e.to : e.from)));
    for (const e of app.graph.out.get(s.id) ?? []) if (e.kind === "dilemma") out.push(pivot(e, true));
    for (const e of app.graph.inc.get(s.id) ?? []) if (e.kind === "dilemma") out.push(pivot(e, false));
    return out;
  };

  const card = (s: SubmissionNode, sig: AbortSignal): HTMLElement => {
    const el = h("article", { class: "gr-card" });
    if (availability(app.graph, s, app.settings) === "blocked") el.classList.add("gr-blocked");
    const entries = (app.graph.inc.get(s.id) ?? []).filter(e => e.kind === "technique");
    el.append(
      h("header", { class: "gr-card-head" }, h("h4", { text: s.name }), statePill(app.view(s.id)), sourceTag(s.source), s.gi !== "both" ? h("span", { class: "gr-tag", text: s.gi }) : null),
      legalityBadges(app, s.legality),
    );
    const warn = legalityNote(app, s);
    if (warn) el.append(warn);
    if (s.note) el.append(h("p", { class: "gr-warn gr-warn-check", text: s.note }));
    if (s.aliases?.length) el.append(h("p", { class: "gr-muted", text: `Also: ${s.aliases.join(", ")}` }));
    el.append(h("p", { text: s.summary }));
    el.append(h("div", { class: "gr-attrs" },
      h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Control prerequisites" }), h("ul", {}, ...s.controlPrerequisites.map(x => h("li", { text: x })))),
      h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Mechanism" }), h("p", { text: s.mechanism })),
      h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Early-stage counter" }), h("p", { text: s.earlyCounter })),
      h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Late-stage escape" }), h("p", { text: s.lateEscape }))));
    if (entries.length) el.append(h("div", { class: "gr-subrow" }, h("strong", { text: "Entries from: " }), ...entries.map(e => chip(`${itemName(app.graph, e.from)} · ${e.kind === "technique" ? e.name : ""}`, () => app.showOnMap(e.id), e.summary))));
    const dil = dilemmaRows(s);
    if (dil.length) el.append(h("div", { class: "gr-subrow-col" }, h("strong", { text: "Dilemma pivots" }), ...dil));
    if (s.principles.length) el.append(h("div", { class: "gr-subrow" }, h("strong", { text: "Principles: " }), ...s.principles.map(p => chip(itemName(app.graph, p), () => app.showOnMap(p)))));
    const actions = actionRow(app, s.id, sig, { map: true });
    el.append(actions.el);
    sig.addEventListener("abort", actions.dispose, { once: true });
    return el;
  };

  const unitCard = (u: CurriculumUnit, isFocus: boolean, sig: AbortSignal, reasons: string[] = []): HTMLElement => {
    const p = unitProgress(u, app.state.mastery);
    const el = h("article", { class: `gr-unit${isFocus ? " gr-unit-focus" : ""}` });
    const bar = h("div", { class: "gr-bar", attrs: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(p.fraction * 100)), "aria-label": `${u.title} progress` } });
    const seg = (n: number, color: string) => h("span", { style: `width:${u.items.length ? (n / u.items.length) * 100 : 0}%;background:${color}` });
    bar.append(seg(p.live, STATE_COLOR["hit-live"]), seg(Math.max(0, p.drilled - p.live), STATE_COLOR.drilled), seg(Math.max(0, p.canRead - p.drilled), STATE_COLOR.read), seg(Math.max(0, p.known - p.drilled - p.canRead), STATE_COLOR.learned), seg(p.failing, STATE_COLOR.failing));
    const toggleHost = h("span");
    el.append(h("div", { class: "gr-unit-head" },
      h("div", {}, h("strong", { text: u.title }), isFocus ? h("span", { class: "gr-badge", text: "next up" }) : null, h("div", { class: "gr-muted", text: u.summary }),
        reasons.length ? h("div", { class: "gr-muted gr-small", text: reasons.join(" · ") }) : null),
      h("div", { class: "gr-unit-stat", text: `${p.known}/${p.total} · can read ${p.canRead} · can do ${p.canDo}${p.failing ? ` · ${p.failing} failing` : ""}` }), toggleHost), bar);
    const isOpen = f.units.has(u.id);
    mountButton(app, toggleHost, { label: isOpen ? "Hide items" : "Items", size: "xs", variant: "ghost", onClick: () => { if (f.units.has(u.id)) f.units.delete(u.id); else f.units.add(u.id); render(); } }, sig);
    const actions = h("div", { class: "gr-actions" });
    const teach = h("span"), map = h("span"), study = h("span"), roll = h("span");
    actions.append(teach, study, roll, map);
    mountButton(app, teach, { label: "Teach me this unit", size: "sm", variant: "secondary", title: "Opens a new teaching session with this goal prefilled. On older hosts it copies the goal and opens Home instead.", onClick: () => app.teachUnit(u) }, sig);
    const first = u.focus[0];
    mountButton(app, study, { label: "Study first position", size: "sm", variant: "outline", disabled: !first, onClick: () => { if (first) void app.studyAt(first).catch(() => undefined); } }, sig);
    mountButton(app, roll, { label: "Roll from here", size: "sm", variant: "ghost", disabled: !first, onClick: () => { if (first) void app.rollFrom(first).catch(() => undefined); } }, sig);
    mountButton(app, map, { label: "Open in map", size: "sm", variant: "ghost", disabled: !u.focus.length, onClick: () => { if (first) app.showOnMap(first); } }, sig);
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

  search.addEventListener("input", () => { f.q = search.value; render(); });
  fam.addEventListener("change", () => { f.family = fam.value as Filter["family"]; render(); });
  legal.addEventListener("change", () => { f.legalOnly = legal.checked; render(); });
  app.subscribe(topic => { if (topic === "state") render(); }, signal);
  render();
  return () => { for (const a of aborts) a.abort(); root.remove(); };
}
