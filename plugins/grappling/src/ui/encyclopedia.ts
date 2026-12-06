import { availability, itemName } from "../graph.ts";
import { FAMILIES, FAMILY_LABEL, type DilemmaEdge, type Family, type SubmissionNode } from "../types.ts";
import { App } from "./app.ts";
import { h } from "./dom.ts";
import { actionRow, chip, legalityBadges, legalityNote, sourceTag, statePill } from "./widgets.ts";

interface Filter { q: string; family: "all" | Family; legalOnly: boolean }
const state = new WeakMap<App, Filter>();

function haystack(s: SubmissionNode): string {
  return [s.name, ...(s.aliases ?? []), s.summary, ...s.controlPrerequisites, s.mechanism, s.earlyCounter, s.lateEscape, s.family].join(" ").toLowerCase();
}

export function mountEncyclopedia(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const f: Filter = state.get(app) ?? { q: "", family: "all", legalOnly: false };
  state.set(app, f);
  const root = h("div", { class: "gr-ency" });
  const bar = h("div", { class: "gr-toolbar" });
  const body = h("div", { class: "gr-ency-body" });
  root.append(bar, body);
  container.append(root);

  const search = h("input", { class: "gr-search", attrs: { type: "search", placeholder: "Search names, prerequisites, counters, mechanisms…", "aria-label": "Search submissions" } });
  search.value = f.q;
  const fam = h("select", { attrs: { "aria-label": "Family" } });
  fam.append(h("option", { text: "All families", attrs: { value: "all" } }), ...FAMILIES.map(x => h("option", { text: FAMILY_LABEL[x], attrs: { value: x } })));
  fam.value = f.family;
  const legal = h("input", { attrs: { type: "checkbox" } });
  legal.checked = f.legalOnly;
  const count = h("span", { class: "gr-muted" });
  bar.append(search, fam, h("label", { class: "gr-check" }, legal, "Only legal under my ruleset / kit"), count);

  let cards: { abort: AbortController }[] = [];
  const render = () => {
    for (const c of cards) c.abort.abort();
    cards = [];
    body.replaceChildren();
    const q = f.q.trim().toLowerCase();
    const subs = app.graph.graph.nodes.filter((n): n is SubmissionNode => n.kind === "submission");
    let shown = 0;
    for (const family of FAMILIES) {
      if (f.family !== "all" && f.family !== family) continue;
      const group = subs.filter(s => s.family === family && (!q || q.split(/\s+/).every(w => haystack(s).includes(w))) && (!f.legalOnly || availability(app.graph, s, app.settings) !== "blocked"))
        .sort((a, b) => a.name.localeCompare(b.name));
      const total = subs.filter(s => s.family === family).length;
      if (!group.length) continue;
      shown += group.length;
      const section = h("section", { class: "gr-family" }, h("h3", { text: `${FAMILY_LABEL[family]} (${group.length}${group.length !== total ? ` of ${total}` : ""})` }));
      for (const s of group) {
        const abort = new AbortController();
        cards.push({ abort });
        section.append(card(s, abort.signal));
      }
      body.append(section);
    }
    count.textContent = `${shown} of ${subs.length} submissions`;
    if (!shown) body.append(h("p", { class: "gr-muted", text: "No submission matches the filters." }));
  };

  const dilemmaRows = (s: SubmissionNode, sig: AbortSignal): HTMLElement[] => {
    void sig;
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
    const avail = availability(app.graph, s, app.settings);
    if (avail === "blocked") el.classList.add("gr-blocked");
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
    const dil = dilemmaRows(s, sig);
    if (dil.length) el.append(h("div", { class: "gr-subrow-col" }, h("strong", { text: "Dilemma pivots" }), ...dil));
    if (s.principles.length) el.append(h("div", { class: "gr-subrow" }, h("strong", { text: "Principles: " }), ...s.principles.map(p => chip(itemName(app.graph, p), () => app.showOnMap(p)))));
    const actions = actionRow(app, s.id, sig, { map: true });
    el.append(actions.el);
    sig.addEventListener("abort", actions.dispose, { once: true });
    return el;
  };

  search.addEventListener("input", () => { f.q = search.value; render(); });
  fam.addEventListener("change", () => { f.family = fam.value as Filter["family"]; render(); });
  legal.addEventListener("change", () => { f.legalOnly = legal.checked; render(); });
  app.subscribe(topic => { if (topic === "state") render(); }, signal);
  render();
  return () => { for (const c of cards) c.abort.abort(); root.remove(); };
}
