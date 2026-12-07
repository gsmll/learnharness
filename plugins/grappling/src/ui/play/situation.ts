import { itemName } from "../../graph.ts";
import type { PlayView } from "../../rpg/view.ts";
import type { PluginWidgetHandle, PluginModelPickerProps } from "learnharness-plugin-api";
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";
import { chip, sourceTag } from "../widgets.ts";
import { DANGER_TEXT, type PlayActions, type PlayState } from "./state.ts";

export function dangerMeter(danger: number): HTMLElement {
  const el = h("div", { class: `gr-danger gr-danger-${danger}`, attrs: { role: "meter", "aria-valuemin": "0", "aria-valuemax": "3", "aria-valuenow": String(danger), "aria-label": `Danger: ${DANGER_TEXT[danger]}` } });
  for (let i = 0; i < 3; i++) el.append(h("span", { class: i < danger ? "gr-danger-on" : "" }));
  el.append(h("span", { class: "gr-danger-text", text: DANGER_TEXT[danger] }));
  return el;
}

function gripList(title: string, grips: string[], cls: string): HTMLElement {
  return h("div", { class: `gr-grips ${cls}` }, h("span", { class: "gr-grips-title", text: title }),
    grips.length ? h("ul", {}, ...grips.map(g => h("li", { text: g }))) : h("span", { class: "gr-muted", text: "no grips" }));
}

/** Situation name, detail, grips, danger, priority and principles, plus the explainer controls. */
export function situationCard(app: App, view: PlayView, st: PlayState, actions: PlayActions, sig: AbortSignal): HTMLElement {
  const s = view.situation;
  const card = h("section", { class: "gr-sit" });
  if (!s) {
    card.append(h("h3", { text: "Not written yet" }), h("p", { class: "gr-muted", text: "This situation has not been authored yet, so there is nothing to show here. Rewind and take another route." }));
    return card;
  }
  const pos = app.graph.node.get(s.positionId);
  card.append(
    h("div", { class: "gr-sit-head" },
      h("div", {}, h("div", { class: "gr-kicker", text: pos ? `${pos.name}${pos.kind === "position" ? ` · ${pos.perspective}` : ""}` : s.positionId }), h("h3", { text: s.name })),
      h("div", { class: "gr-sit-badges" }, dangerMeter(s.danger), h("span", { class: `gr-badge gr-init-${s.initiative}`, text: s.initiative === "you" ? "Your move" : s.initiative === "them" ? "Their move" : "Contested", title: "Who has the initiative here" }))),
    h("p", { class: "gr-sit-detail", text: s.detail }),
    h("div", { class: "gr-grips-row" }, gripList("You", s.grips.you, "gr-grips-you"), gripList("Them", s.grips.them, "gr-grips-them")),
    h("p", { class: "gr-priority" }, h("strong", { text: "Priority " }), s.priority),
  );
  if (s.principles.length) card.append(h("div", { class: "gr-chips" }, ...s.principles.map(p => chip(itemName(app.graph, p), () => app.showOnMap(p), "Show this principle on the Map"))));
  card.append(explainRow(app, view, st, actions, undefined, sig), h("div", { class: "gr-sit-foot" }, sourceTag(s.source)));
  return card;
}

/** "Why?" / "Go deeper" with a compact model picker. The model only runs on click; the answer is host-rendered Markdown. */
export function explainRow(app: App, view: PlayView, st: PlayState, actions: PlayActions, optionId: string | undefined, sig: AbortSignal): HTMLElement {
  const sid = view.situation?.id ?? "";
  const key = (depth: string) => `${sid}|${optionId ?? ""}|${depth}`;
  const wrap = h("div", { class: "gr-explain" });
  const bar = h("div", { class: "gr-explain-bar" });
  const out = h("div", { class: "gr-explain-out", attrs: { "aria-live": "polite" } });
  wrap.append(bar, out);
  let md: PluginWidgetHandle<{ text: string }> | null = null;
  const show = (text: string) => {
    out.replaceChildren();
    md?.dispose();
    md = app.ctx.ui.mountMarkdown(out, { text }, { signal: sig });
  };
  for (const depth of ["why", "deeper"] as const) if (st.explained.has(key(depth))) show(st.explained.get(key(depth))!);
  const run = async (depth: "why" | "deeper") => {
    const cached = st.explained.get(key(depth));
    if (cached) { show(cached); return; }
    if (!app.model) { out.replaceChildren(h("p", { class: "gr-error", text: "Choose a model first (picker on the right)." })); return; }
    out.replaceChildren(h("p", { class: "gr-muted", text: depth === "why" ? "Thinking it through…" : "Digging deeper…" }));
    try {
      const text = await actions.explain(optionId, depth);
      st.explained.set(key(depth), text);
      if (!sig.aborted) show(text);
    } catch (e) { if (!sig.aborted) out.replaceChildren(h("p", { class: "gr-error", text: e instanceof Error ? e.message : String(e) })); }
  };
  const mk = (label: string, variant: "secondary" | "ghost", onClick: () => void | Promise<void>, title: string) => {
    const host = h("span"); bar.append(host);
    mountButton(app, host, { label, size: "sm", variant, title, onClick }, sig);
  };
  mk(optionId ? "Why does this work?" : "Why?", "secondary", () => run("why"), "Ask the model you picked to explain this. Runs only when you click.");
  mk("Go deeper", "ghost", () => run("deeper"), "A longer explanation with principle, common mistake and a drill.");
  if (!optionId) mk("Teach me this", "ghost", () => app.teach(teachGoal(app, view)), "Opens a new teaching session with this situation as the goal.");
  if (!optionId) {
    const pickHost = h("span", { class: "gr-model" }); bar.append(pickHost);
    const mp: PluginWidgetHandle<PluginModelPickerProps> = app.ctx.ui.mountModelPicker(pickHost, { value: app.model, onChange: v => { app.model = v; app.thinking = undefined; mp.update({ value: v }); } }, { signal: sig });
  }
  return wrap;
}

export function teachGoal(app: App, view: PlayView): string {
  const s = view.situation!;
  const p = app.settings.profile;
  const options = view.options.map(o => o.option.name).slice(0, 6).join(", ");
  return `Teach me how to handle this grappling situation as a ${p.belt} belt (${p.weightLb} lb, ${p.heightIn} in, ${app.settings.gi === "gi" ? "gi" : "no-gi"}): "${s.name}". ${s.detail} Priority: ${s.priority}${options ? ` Options to cover: ${options}.` : ""} Probe my reading of the position first, then teach the mechanics and what the opponent does when each option fails.`.slice(0, 1900);
}
