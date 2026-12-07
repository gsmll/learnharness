import type { PluginFrontendContext, PluginSettingsRow, PluginWidgetHandle, PluginSettingsSchema } from "learnharness-plugin-api";
import { RULESET_LABEL, RULESETS, type GiMode, type Ruleset, type Settings } from "./types.ts";
import { App, type TabId } from "./ui/app.ts";
import { h } from "./ui/dom.ts";
import { mountLibrary } from "./ui/library.ts";
import { mountMap } from "./ui/map.ts";
import { mountMatLog } from "./ui/matlog.ts";
import { mountPlay } from "./ui/play/index.ts";
import { mountRoll } from "./ui/roll/index.ts";
import { mountSpar } from "./ui/spar.ts";
import { mountToday } from "./ui/today/index.ts";
import { mountMore } from "./ui/today/more.ts";
import { registerPracticeRenderers } from "./ui/practice.ts";

const TABS: { id: TabId; label: string }[] = [
  { id: "today", label: "Today" }, { id: "study", label: "Study" }, { id: "roll", label: "Roll" }, { id: "map", label: "Map" }, { id: "matlog", label: "Log" }, { id: "more", label: "More" },
];
/** Tabs reachable through More, not rendered in the tab row. */
const HIDDEN_TABS: TabId[] = ["library", "spar"];
const VIEW_ID = "grappling";
const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="8" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.2 7l9.6.8M6.3 8.2l4.6 7.7M17.7 10.2l-4.4 5.8"/></svg>';

export function activate(ctx: PluginFrontendContext): () => void {
  const app = new App(ctx);
  const disposers: (() => void)[] = [];

  // ---- settings ---------------------------------------------------------------------------------------------------
  const save = async (patch: (s: Settings) => Settings): Promise<void> => {
    const next = patch(structuredClone(app.settings));
    await ctx.call("settings.save", { settings: next });
    await app.refresh();
    settingsHandle.update({ rows: settingsRows() });
  };
  const settingsRows = (): PluginSettingsRow[] => {
    const s = app.settings;
    return [
      { key: "ruleset", label: "Ruleset", type: "dropdown", value: s.ruleset, description: "Gates leg locks, cranks and slams: illegal techniques are dimmed or hidden on the Map and in the Encyclopedia.",
        options: RULESETS.map(r => ({ value: r, label: RULESET_LABEL[r] })), onChange: v => save(x => ({ ...x, ruleset: v as Ruleset })) },
      { key: "gi", label: "Kit", type: "dropdown", value: s.gi, description: "No-gi is the default. Gi-only techniques are dimmed in no-gi.", options: [{ value: "nogi", label: "No-gi" }, { value: "gi", label: "Gi" }], onChange: v => save(x => ({ ...x, gi: v as GiMode })) },
      { key: "belt", label: "Belt", type: "text", value: s.profile.belt, onChange: v => save(x => ({ ...x, profile: { ...x.profile, belt: v } })) },
      { key: "weight", label: "Weight (lb)", type: "number", value: s.profile.weightLb, min: 60, max: 500, step: 1, onChange: v => save(x => ({ ...x, profile: { ...x.profile, weightLb: v } })) },
      { key: "height", label: "Height (inches)", type: "number", value: s.profile.heightIn, min: 40, max: 90, step: 1, onChange: v => save(x => ({ ...x, profile: { ...x.profile, heightIn: v } })) },
      { key: "notes", label: "Body notes", type: "text", value: s.profile.notes, description: "For example: flexible legs, bad left shoulder.", onChange: v => save(x => ({ ...x, profile: { ...x.profile, notes: v } })) },
      { key: "game", label: "Current game", type: "text", value: s.profile.currentGame, description: "Included in the teaching goals this plugin generates.", onChange: v => save(x => ({ ...x, profile: { ...x.profile, currentGame: v } })) },
    ];
  };
  const settingsHandle: PluginWidgetHandle<PluginSettingsSchema> = ctx.registerSettings({ rows: settingsRows() }) as PluginWidgetHandle<PluginSettingsSchema>;
  disposers.push(() => settingsHandle.dispose());

  // ---- live state --------------------------------------------------------------------------------------------------
  let refreshing = false, again: { graph: boolean } | null = null;
  const refresh = async (graph = false): Promise<void> => {
    if (refreshing) { again = { graph: graph || !!again?.graph }; return; }
    refreshing = true;
    try {
      await app.refresh({ graph });
      settingsHandle.update({ rows: settingsRows() });
    } finally {
      refreshing = false;
      if (again) { const g = again.graph; again = null; void refresh(g); }
    }
  };
  disposers.push(ctx.onNotification(ev => {
    app.emit(`notify:${ev.topic}`);
    if (ev.topic === "graph-changed") void refresh(true);
    else if (["spar-changed", "matlog-changed", "settings-changed", "agents-changed", "mastery-changed", "roll-changed", "play-changed", "today-changed"].includes(ev.topic)) void refresh();
  }));
  disposers.push(ctx.onResync(() => void refresh(true)));
  void refresh(true).catch(() => undefined);
  // Native practice renderers for the grappling_scenario / grappling_sequence / grappling_dilemma problem types.
  disposers.push(...registerPracticeRenderers(ctx, app));

  // ---- view ---------------------------------------------------------------------------------------------------------
  ctx.registerView({
    id: VIEW_ID,
    name: "Grappling",
    mount(container, signal) {
      const root = h("div", { class: "gr-root" });
      container.append(root);
      const tabs = h("div", { class: "gr-tabs", attrs: { role: "tablist", "aria-label": "Grappling sections" } });
      const body = h("div", { class: "gr-body" });
      const notice = h("span", { class: "gr-notice", text: "AI-authored seed · unverified", title: "Seed content is AI-authored and unverified. Check it with your coach; corrections you teach override it." });
      tabs.append(h("span", { class: "gr-spacer" }), notice);
      root.append(tabs, body);
      let child: AbortController | undefined;
      let cleanup: (() => void) | undefined;
      let alive = true;
      const buttons = new Map<TabId, HTMLButtonElement>();
      for (const t of TABS) {
        const b = h("button", { class: "gr-tab", text: t.label, attrs: { role: "tab", type: "button", "aria-selected": "false" }, on: { click: () => show(t.id) } });
        buttons.set(t.id, b);
        tabs.insertBefore(b, tabs.querySelector(".gr-spacer"));
      }
      const liveDot = h("span", { class: "gr-live-dot", title: "A text roll is in progress", attrs: { hidden: "" } });
      buttons.get("more")!.append(liveDot);
      const rollDot = h("span", { class: "gr-live-dot", title: "A roll is in progress", attrs: { hidden: "" } });
      buttons.get("roll")!.append(rollDot);
      const mounts: Record<TabId, (a: App, c: HTMLElement, s: AbortSignal) => () => void> = {
        today: mountToday, roll: mountRoll, study: mountPlay, map: mountMap, library: mountLibrary, matlog: mountMatLog, spar: mountSpar, more: mountMore,
      };
      function show(tab: TabId): void {
        if (!alive) return;
        child?.abort();
        cleanup?.();
        body.replaceChildren();
        app.tab = tab;
        const shown = HIDDEN_TABS.includes(tab) ? "more" : tab;
        for (const [id, b] of buttons) { b.classList.toggle("gr-tab-active", id === shown); b.setAttribute("aria-selected", String(id === shown)); }
        child = new AbortController();
        const sig = AbortSignal.any([child.signal, signal]);
        const host = h("div", { class: "gr-tabbody" });
        body.append(host);
        try { cleanup = mounts[tab](app, host, sig); } catch (e) { host.append(h("p", { class: "gr-error", text: e instanceof Error ? e.message : String(e) })); }
      }
      app.registerTabSwitcher(show);
      const syncLive = () => {
        liveDot.toggleAttribute("hidden", !app.state.activeSpar);
        rollDot.toggleAttribute("hidden", !app.state.activeRoll || app.state.activeRoll.over);
      };
      app.subscribe(topic => { if (topic === "state") syncLive(); }, signal);
      body.append(h("p", { class: "gr-muted", text: "Loading the graph…" }));
      void refresh(true).then(() => { syncLive(); show(app.tab); }, e => { body.replaceChildren(h("p", { class: "gr-error", text: e instanceof Error ? e.message : String(e) })); });
      return () => { alive = false; app.registerTabSwitcher(undefined); child?.abort(); cleanup?.(); root.remove(); };
    },
  });
  ctx.registerAction({ id: "open", name: "Grappling", icon: ICON, run: () => ctx.app.openView(VIEW_ID) });
  ctx.placeAction({ id: "sidebar-open", actionId: "open", location: "sidebar" });
  return () => { for (const d of disposers.splice(0).reverse()) { try { d(); } catch { /* best effort */ } } };
}
