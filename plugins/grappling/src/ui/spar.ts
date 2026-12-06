import type { PluginStandardComposerProps, PluginWidgetHandle } from "learnharness-plugin-api";
import { OPPONENT_STYLES } from "../opponents.ts";
import { itemName } from "../graph.ts";
import type { DebriefResult, SparSession } from "../types.ts";
import { App, mountButton } from "./app.ts";
import { h } from "./dom.ts";
import { chip } from "./widgets.ts";

interface RollMessage { idx: number; role: string; text: string; tools: string[]; opening: boolean }
interface RollView { session: SparSession; status: string; error: string | null; messages: RollMessage[]; partial: string }
interface RollSummary { id: string; startPosition: string; status: "active" | "ended"; startedAt: number; currentPosition: string; style: string }

const STYLE_LABEL: Record<string, string> = {
  balanced: "Balanced", "pressure-passer": "Pressure passer", "guard-puller": "Guard puller", "leg-locker": "Leg-lock hunter",
  "front-headlock-wrestler": "Front-headlock wrestler", "judo-thrower": "Judo thrower", "back-hunter": "Back hunter",
};
const setup = new WeakMap<App, { position: string; perspective: "top" | "bottom"; style: string; draft: string; viewing: string | null }>();

export function mountSpar(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const st = setup.get(app) ?? { position: "closed.bottom", perspective: "bottom" as const, style: "balanced", draft: "", viewing: null };
  setup.set(app, st);
  const root = h("div", { class: "gr-spar" });
  container.append(root);
  let alive = true;
  let busy = false;
  let rolls: RollSummary[] = [];
  let view: RollView | null = null;
  let composer: PluginWidgetHandle<PluginStandardComposerProps> | null = null;
  let widgetAbort = new AbortController();
  const error = h("p", { class: "gr-error", attrs: { role: "alert" } });
  const guard = async (fn: () => Promise<void>) => {
    error.textContent = "";
    try { await fn(); } catch (e) { if (alive) error.textContent = e instanceof Error ? e.message : String(e); }
  };

  async function load(): Promise<void> {
    rolls = await app.ctx.call<RollSummary[]>("spar.list");
    const active = rolls.find(r => r.status === "active");
    const id = active?.id ?? st.viewing;
    view = id && rolls.some(r => r.id === id) ? await app.ctx.call<RollView>("spar.get", { id }) : null;
    if (active) st.viewing = active.id;
    if (alive) render();
  }

  function composerProps(): PluginStandardComposerProps {
    const running = view?.status === "running";
    const active = view?.session.status === "active";
    return {
      composer: {
        value: st.draft, busy: busy || running, canSend: active && !!st.draft.trim() && !busy && !running,
        placeholder: "Your move: say what you do and what you control (grips, angle, head, hips)…",
        onChange: v => { st.draft = v; composer?.update(composerProps()); },
        onSend: send,
        onStop: () => guard(async () => { if (view) await app.ctx.call("spar.abort", { id: view.session.id }); }),
      },
      model: { value: view ? { provider: view.session.model.provider, id: view.session.model.id } : app.model, disabled: true, onChange: () => undefined },
      thinking: { model: view ? { provider: view.session.model.provider, id: view.session.model.id } : app.model, value: view?.session.model.thinkingLevel, disabled: true, onChange: () => undefined },
      dictation: { disabled: !active, onTranscript: t => { st.draft += (st.draft ? " " : "") + t; composer?.update(composerProps()); } },
    };
  }
  async function send(): Promise<void> {
    await guard(async () => {
      if (!view || !st.draft.trim()) return;
      const text = st.draft;
      busy = true; composer?.update(composerProps());
      try {
        await app.ctx.call("spar.send", { id: view.session.id, text, requestId: crypto.randomUUID() });
        if (st.draft === text) st.draft = "";
        await load();
      } finally { busy = false; composer?.update(composerProps()); }
    });
  }

  function render(): void {
    widgetAbort.abort();
    widgetAbort = new AbortController();
    composer = null;
    root.replaceChildren();
    const sig = widgetAbort.signal;
    root.append(h("div", { class: "gr-spar-head" }, h("h3", { text: "Roll simulator" }),
      h("p", { class: "gr-muted", text: "A text roll against a model opponent that always plays the highest-percentage counter from your graph and never lets a finish land on the first attempt. Strip the defense (say the mechanical fix) or pivot along a dilemma edge. Runs on the model you pick, only when you start the roll or send a move." })), error);
    if (view?.session.status === "active") root.append(activeRoll(view, sig));
    else {
      root.append(setupPanel(sig));
      if (view) root.append(finished(view, sig));
    }
    root.append(history(sig));
  }

  function setupPanel(sig: AbortSignal): HTMLElement {
    const el = h("section", { class: "gr-section gr-setup" }, h("h4", { text: "New roll" }));
    const posSelect = h("select", { attrs: { "aria-label": "Start position" } });
    for (const hub of [...app.graph.graph.hubs].sort((a, b) => a.order - b.order)) {
      const group = h("optgroup", { attrs: { label: hub.name } });
      for (const n of app.graph.graph.nodes) if (n.kind === "position" && n.hub === hub.id) group.append(h("option", { text: `${n.name} [${n.perspective}]`, attrs: { value: n.id } }));
      if (group.children.length) posSelect.append(group);
    }
    posSelect.value = st.position;
    const persp = h("select", { attrs: { "aria-label": "Your perspective" } }, h("option", { text: "I am on top", attrs: { value: "top" } }), h("option", { text: "I am on the bottom", attrs: { value: "bottom" } }));
    persp.value = st.perspective;
    const style = h("select", { attrs: { "aria-label": "Opponent style" } });
    for (const key of Object.keys(OPPONENT_STYLES)) style.append(h("option", { text: STYLE_LABEL[key] ?? key, attrs: { value: key } }));
    style.value = st.style;
    posSelect.addEventListener("change", () => {
      st.position = posSelect.value;
      const n = app.graph.node.get(st.position);
      if (n?.kind === "position" && n.perspective !== "neutral") { st.perspective = n.perspective; persp.value = n.perspective; }
    });
    persp.addEventListener("change", () => { st.perspective = persp.value as "top" | "bottom"; });
    style.addEventListener("change", () => { st.style = style.value; });
    const modelHost = h("div"), thinkHost = h("div"), startHost = h("div", { class: "gr-actions" });
    el.append(h("div", { class: "gr-row" }, posSelect, persp, style), h("div", { class: "gr-row" }, modelHost, thinkHost), startHost);
    const mp = app.ctx.ui.mountModelPicker(modelHost, { value: app.model, onChange: v => { app.model = v; app.thinking = undefined; mp.update({ value: app.model }); tp.update({ model: app.model, value: undefined }); } }, { signal: sig });
    const tp = app.ctx.ui.mountThinkingPicker(thinkHost, { model: app.model, value: app.thinking, onChange: v => { app.thinking = v; tp.update({ value: v }); } }, { signal: sig });
    mountButton(app, startHost, {
      label: "Start roll", size: "default",
      onClick: () => guard(async () => {
        const model = app.modelSpec();
        if (!model) throw new Error("Choose a model first.");
        const s = await app.ctx.call<SparSession>("spar.start", { startPosition: st.position, perspective: st.perspective, style: st.style, model });
        st.viewing = s.id; st.draft = "";
        await app.refresh();
        await load();
      }),
    }, sig);
    return el;
  }

  function activeRoll(v: RollView, sig: AbortSignal): HTMLElement {
    const el = h("div", { class: "gr-roll" });
    const left = h("div", { class: "gr-roll-main" });
    const side = h("aside", { class: "gr-roll-side" });
    el.append(left, side);
    const transcript = h("div", { class: "gr-transcript", attrs: { "aria-live": "polite" } });
    for (const m of v.messages) {
      if (m.opening) transcript.append(h("div", { class: "gr-msg gr-msg-system", text: `Roll started at ${itemName(app.graph, v.session.startPosition)} · you are ${v.session.perspective} · opponent: ${STYLE_LABEL[v.session.style] ?? v.session.style}` }));
      else if (m.role === "user") transcript.append(h("div", { class: "gr-msg gr-msg-you" }, h("strong", { text: "You" }), h("p", { text: m.text })));
      else if (m.text) transcript.append(h("div", { class: "gr-msg gr-msg-opp" }, h("strong", { text: "Opponent" }), h("p", { text: m.text })));
    }
    if (v.partial) transcript.append(h("div", { class: "gr-msg gr-msg-opp gr-partial" }, h("strong", { text: "Opponent" }), h("p", { text: v.partial })));
    if (v.status === "running" && !v.partial) transcript.append(h("div", { class: "gr-msg gr-msg-system", text: "Opponent is thinking…" }));
    if (v.error) transcript.append(h("div", { class: "gr-error", text: v.error }));
    const composerHost = h("div", { class: "gr-composer" });
    left.append(transcript, composerHost);
    composer = app.ctx.ui.mountStandardComposer(composerHost, composerProps(), { signal: sig });
    const cur = v.session.currentPosition;
    const end = h("span"), map = h("span");
    side.append(h("h4", { text: "Current position" }), h("div", { class: "gr-live-pos" }, chip(itemName(app.graph, cur), () => app.showOnMap(cur))),
      h("div", { class: "gr-actions" }, map, end),
      h("h4", { text: "Trail" }),
      h("ol", { class: "gr-trail" }, ...v.session.trail.map(t => h("li", { text: `${itemName(app.graph, t.position)}${t.technique ? ` via ${itemName(app.graph, t.technique)}` : ""} · ${t.outcome}${t.note ? ` (${t.note})` : ""}` }))),
      h("p", { class: "gr-muted", text: "The model is fixed for the roll. Ending it runs a short debrief that records simulated evidence (weighted below live rolling)." }));
    mountButton(app, map, { label: "Watch on map", size: "sm", variant: "secondary", onClick: () => app.showOnMap(cur) }, sig);
    mountButton(app, end, { label: "End roll & debrief", size: "sm", variant: "outline", onClick: () => guard(async () => { await app.ctx.call("spar.end", { id: v.session.id }); await app.refresh(); await load(); }) }, sig);
    queueMicrotask(() => { transcript.scrollTop = transcript.scrollHeight; });
    return el;
  }

  function finished(v: RollView, sig: AbortSignal): HTMLElement {
    const s = v.session;
    const el = h("section", { class: "gr-section" }, h("h4", { text: `Last roll: from ${itemName(app.graph, s.startPosition)}, you as ${s.perspective}` }));
    const d = s.debrief;
    if (!d) el.append(h("p", { class: "gr-muted", text: "No debrief recorded." }));
    else if (d.status === "running") el.append(h("p", { class: "gr-muted", text: "Debrief running…" }));
    else if (d.status === "failed") {
      el.append(h("p", { class: "gr-error", text: d.error ?? "Debrief failed" }));
      const retry = h("span"); el.append(retry);
      mountButton(app, retry, { label: "Retry debrief", size: "sm", variant: "secondary", onClick: () => guard(async () => { await app.ctx.call("spar.debrief", { id: s.id }); await load(); }) }, sig);
    } else if (d.result) el.append(simResult(d.result));
    return el;
  }
  function simResult(r: DebriefResult): HTMLElement {
    const el = h("div", { class: "gr-debrief" }, h("p", { class: "gr-debrief-summary", text: r.summary }), h("p", { class: "gr-muted", text: "Recorded as simulated evidence:" }));
    el.append(h("ul", {}, ...r.events.map(ev => h("li", {}, `${itemName(app.graph, ev.target)}: ${ev.outcome}`, ev.missingPrerequisite ? ` · missing: ${ev.missingPrerequisite}` : ""))));
    return el;
  }

  function history(sig: AbortSignal): HTMLElement {
    const past = rolls.filter(r => r.status === "ended");
    const sec = h("section", { class: "gr-section" }, h("h4", { text: `Past rolls (${past.length})` }));
    if (!past.length) sec.append(h("p", { class: "gr-muted", text: "No rolls yet." }));
    for (const r of past.slice().sort((a, b) => b.startedAt - a.startedAt)) {
      const row = h("div", { class: "gr-edge-row" }, h("span", { text: `${new Date(r.startedAt).toLocaleString()} · ${itemName(app.graph, r.startPosition)} · ${STYLE_LABEL[r.style] ?? r.style}` }));
      const open = h("span"); row.append(open);
      mountButton(app, open, { label: "View", size: "xs", variant: "ghost", onClick: () => guard(async () => { st.viewing = r.id; await load(); }) }, sig);
      sec.append(row);
    }
    return sec;
  }

  app.subscribe(topic => { if (topic === "state" || topic.startsWith("notify:")) void guard(load); }, signal);
  const offResync = app.ctx.onResync(() => void guard(load));
  void guard(load);
  return () => { alive = false; widgetAbort.abort(); offResync(); root.remove(); };
}
