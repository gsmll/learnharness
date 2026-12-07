import { effectiveLegality, itemName, legalityOf, type Item } from "../graph.ts";
import { RULESET_LABEL, RULESETS, type Legality, type Mark, type MasteryView, type Source } from "../types.ts";
import { App, mountButton, STATE_COLOR, STATE_LABEL } from "./app.ts";
import { h, pct } from "./dom.ts";
import { coveredRecall } from "./today/recall.ts";

export function statePill(view: MasteryView | undefined): HTMLElement {
  const state = view?.state ?? "unknown";
  const color = STATE_COLOR[state];
  const el = h("span", { class: "gr-pill", style: `--pill:${color}` });
  el.append(h("span", { class: "gr-dot" }), h("span", { text: STATE_LABEL[state] }));
  if (view?.decaying) el.append(h("span", { class: "gr-decay", text: `decaying ${pct(view.retrievability)}`, title: "Estimated recall has dropped (FSRS retrievability). Revisit it soon." }));
  return el;
}

export function sourceTag(source: Source): HTMLElement {
  const label = source === "seed" ? "seed · unverified" : source === "taught" ? "taught" : source === "debrief" ? "from debrief" : "you";
  return h("span", { class: `gr-tag gr-src-${source}`, text: label, title: source === "seed" ? "AI-authored seed content. Verify with your coach; corrections you teach override it." : "" });
}

const LEGAL_MARK = { legal: "✓", illegal: "✗", check: "?" } as const;
export function legalityBadges(app: App, legality: Legality): HTMLElement {
  const wrap = h("span", { class: "gr-legal" });
  for (const r of RULESETS) {
    const v = legality[r];
    wrap.append(h("span", { class: `gr-legal-chip gr-legal-${v}${r === app.settings.ruleset ? " gr-legal-active" : ""}`, text: `${shortRuleset(r)} ${LEGAL_MARK[v]}`, title: `${RULESET_LABEL[r]}: ${v === "check" ? "verify the current rulebook" : v}` }));
  }
  return wrap;
}
function shortRuleset(r: (typeof RULESETS)[number]): string { return r === "ibjjf-white" ? "IBJJF-W" : r === "adcc" ? "ADCC" : "Sub-only"; }

export function chip(text: string, onClick?: () => void, title?: string): HTMLElement {
  const el = h("button", { class: "gr-chip", text, attrs: { type: "button" }, ...(title ? { title } : {}) });
  if (onClick) el.addEventListener("click", onClick); else el.disabled = true;
  return el;
}

const MARKS: [Mark, string][] = [["unknown", "Unknown (reset)"], ["learned", "Learned"], ["drilled", "Drilled"], ["hit-live", "Hit it live"], ["failing", "Failing"]];

/** The position a graph item can be studied or rolled from. */
function bridgePosition(app: App, id: string): string | undefined {
  const node = app.graph.node.get(id);
  if (node?.kind === "position") return node.id;
  if (node?.kind === "submission") return (app.graph.inc.get(id) ?? []).find(e => app.graph.node.get(e.from)?.kind === "position")?.from;
  const edge = app.graph.edge.get(id);
  if (edge) return app.graph.node.get(edge.from)?.kind === "position" ? edge.from : undefined;
  return undefined;
}

/** "Mark…", "Teach me this", covered recall, and (on the Map) Study/Roll bridges for any graph id. */
export function actionRow(app: App, id: string, signal: AbortSignal, opts: { map?: boolean; bridges?: boolean } = {}): { el: HTMLElement; dispose: () => void } {
  const el = h("div", { class: "gr-actions" });
  const handles: { dispose(): void }[] = [];
  const markHost = h("span");
  const teachHost = h("span");
  el.append(markHost, teachHost);
  const mark = mountButton(app, markHost, {
    label: "Mark…", variant: "outline", size: "sm", title: "Record your own assessment of this item",
    onClick: () => {
      const m = app.ctx.ui.openMenu(markHost, {
        label: "Mark mastery",
        items: MARKS.map(([value, label]) => ({ key: value, label, onSelect: async () => { await app.mark(id, value); } })),
      }, { signal });
      handles.push(m);
    },
  }, signal);
  handles.push(mark);
  handles.push(mountButton(app, teachHost, {
    label: "Teach me this", variant: "secondary", size: "sm",
    title: "Opens a new teaching session with this goal prefilled. On older hosts it copies the goal and opens Home instead.",
    onClick: () => app.teachNode(id),
  }, signal));
  if (opts.map) {
    const mapHost = h("span");
    el.append(mapHost);
    handles.push(mountButton(app, mapHost, { label: "Show on map", variant: "ghost", size: "sm", onClick: () => app.showOnMap(id) }, signal));
  }
  const status = h("span", { class: "gr-error gr-small" });
  if (opts.bridges) {
    const position = bridgePosition(app, id);
    if (position) {
      const studyHost = h("span"), rollHost = h("span");
      el.append(studyHost, rollHost);
      handles.push(mountButton(app, studyHost, {
        label: "Study this", variant: "secondary", size: "sm",
        title: "Open the authored situation for this position in Study.",
        onClick: async () => { try { await app.studyAt(position); } catch (e) { status.textContent = e instanceof Error ? e.message : String(e); } },
      }, signal));
      handles.push(mountButton(app, rollHost, {
        label: "Roll from here", variant: "outline", size: "sm",
        title: "Start a practice roll from this position with your saved setup.",
        onClick: async () => { try { await app.rollFrom(position); } catch (e) { status.textContent = e instanceof Error ? e.message : String(e); } },
      }, signal));
    }
  }
  // Covered recall: the prompt is shown, the answer only after the learner commits an attempt.
  const recallHost = h("span");
  const recallWrap = h("div", { class: "gr-recall-slot" });
  el.append(recallHost, recallWrap);
  let recallOpen = false;
  handles.push(mountButton(app, recallHost, {
    label: "Recall…", variant: "ghost", size: "sm",
    title: "A covered recall check: say or type the answer, then reveal and rate it.",
    onClick: () => {
      recallOpen = !recallOpen;
      recallWrap.replaceChildren(...(recallOpen ? [coveredRecall(app, id, signal)] : []));
    },
  }, signal));
  el.append(status);
  return { el, dispose: () => { for (const hd of handles) hd.dispose(); } };
}

export function legalityNote(app: App, item: Item): HTMLElement | null {
  const l = effectiveLegality(app.graph, item, app.settings.ruleset);
  if (l === "legal") return null;
  const own = legalityOf(item, app.settings.ruleset);
  return h("div", { class: `gr-warn gr-warn-${l}`, text: l === "illegal" ? `Not legal under ${RULESET_LABEL[app.settings.ruleset]}${own === "legal" ? " (it ends in an illegal submission)" : ""}.` : `Legality under ${RULESET_LABEL[app.settings.ruleset]} is uncertain: verify the current rulebook.` });
}

export function nameOf(app: App, id: string): string { return itemName(app.graph, id); }
