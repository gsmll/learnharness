import { itemName } from "../../graph.ts";
import type { Pose } from "../../rpg/types.ts";
import type { PlayChoiceResponse, PlayViewResponse, SituationListItem } from "../../rpg/view.ts";
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";
import { dontSection, optionCard, revealCard, threatSection } from "./options.ts";
import { mountScene, type Scene } from "./scene.ts";
import { situationCard } from "./situation.ts";
import { playState, type PlayActions } from "./state.ts";
import { topbar } from "./topbar.ts";

/** The Play tab: walk through live situations. Scene and situation on the left, decisions on the right. */
export function mountPlay(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const st = playState(app);
  const root = h("div", { class: "gr-play" });
  const topHost = h("div", { class: "gr-play-tophost" });
  const sceneEl = h("div", { class: "gr-scene", attrs: { "aria-label": "Figures for this situation" } });
  const sceneTools = h("div", { class: "gr-scene-tools" });
  const sitHost = h("div", { class: "gr-sit-host" });
  const right = h("div", { class: "gr-play-right", attrs: { "aria-label": "Your decisions" } });
  const left = h("div", { class: "gr-play-left" }, h("div", { class: "gr-scene-wrap" }, sceneEl, sceneTools), sitHost);
  root.append(topHost, h("div", { class: "gr-play-main" }, left, right));
  container.append(root);

  let alive = true;
  let busy = false;
  let widgets = new AbortController();
  let scene: Scene | null = null;
  let shownKey = "";

  // ---- backend calls -----------------------------------------------------------------------------------------------------
  const apply = (r: PlayViewResponse): void => {
    st.view = r.view; st.ready = r.ready; st.empty = !r.view;
  };
  const loadSituations = async (): Promise<void> => { st.situations = await app.ctx.call<SituationListItem[]>("play.situations"); };
  const load = async (): Promise<void> => {
    apply(await app.ctx.call<PlayViewResponse>("play.view"));
    await loadSituations();
    if (!st.view && st.ready) { apply(await app.ctx.call<PlayViewResponse>("play.start", {})); await loadSituations(); }
  };
  const guard = async (fn: () => Promise<void>): Promise<void> => {
    if (busy) return;
    busy = true;
    st.error = "";
    try { await fn(); } catch (e) { st.error = e instanceof Error ? e.message : String(e); }
    finally { busy = false; if (alive) { render(); void syncScene(); } }
  };
  const runId = (): string => st.view!.run.id;
  const actions: PlayActions = {
    choose: (optionId, outcomeIndex) => guard(async () => {
      const r = await app.ctx.call<PlayChoiceResponse>("play.choose", { runId: runId(), optionId, ...(outcomeIndex !== undefined ? { outcomeIndex } : {}) });
      await afterMove(r);
    }),
    hesitate: threatId => guard(async () => {
      await afterMove(await app.ctx.call<PlayChoiceResponse>("play.hesitate", { runId: runId(), ...(threatId ? { threatId } : {}) }));
    }),
    rewind: to => guard(async () => {
      apply(await app.ctx.call<PlayViewResponse>("play.rewind", { runId: runId(), ...(to !== undefined ? { to } : {}) }));
      st.reveal = null; st.pendingPose = null; shownKey = "";
    }),
    configure: patch => guard(async () => {
      apply(await app.ctx.call<PlayViewResponse>("play.configure", { runId: runId(), ...patch }));
    }),
    start: start => guard(async () => {
      apply(await app.ctx.call<PlayViewResponse>("play.start", start ? { start } : {}));
      st.reveal = null; st.pendingPose = null; shownKey = "";
      await loadSituations();
    }),
    explain: async (optionId, depth) => {
      const model = app.modelSpec();
      if (!model) throw new Error("Choose a model first (picker under the situation).");
      const view = st.view!;
      const r = await app.ctx.call<{ markdown: string }>("play.explain", { situationId: view.situation!.id, ...(optionId ? { optionId } : {}), depth, model, requestId: crypto.randomUUID() });
      return r.markdown;
    },
  };
  let lastKeyframes: string[] = [];
  async function afterMove(r: PlayChoiceResponse): Promise<void> {
    apply(r);
    st.reveal = r.reveal;
    st.pendingPose = null;
    lastKeyframes = r.reveal.keyframes;
    await loadSituations();
    if (r.reveal.evidence) void app.refresh();
  }

  // ---- rendering ---------------------------------------------------------------------------------------------------------
  function render(): void {
    widgets.abort();
    widgets = new AbortController();
    const sig = AbortSignal.any([widgets.signal, signal]);
    topHost.replaceChildren();
    sitHost.replaceChildren();
    right.replaceChildren();
    sceneTools.replaceChildren();
    const view = st.view;
    if (!view) {
      left.classList.add("gr-play-left-empty");
      right.append(emptyState(sig));
      return;
    }
    left.classList.remove("gr-play-left-empty");
    topHost.append(topbar(app, view, st, actions, sig));
    sitHost.append(situationCard(app, view, st, actions, sig));
    renderSceneTools(sig);
    if (st.error) right.append(h("p", { class: "gr-error", attrs: { role: "alert" }, text: st.error }));
    if (st.reveal) right.append(revealCard(app, st.reveal, view, actions, st, sig));
    const terminal = view.run.terminal;
    if (terminal && !st.reveal?.terminal) right.append(terminalBlock(sig));
    if (view.missing) {
      right.append(h("section", { class: "gr-block" }, h("h4", { class: "gr-h", text: "Not written yet" }), h("p", { class: "gr-muted", text: "This position is on the map of the world but has not been authored yet. Rewind or start somewhere else." })));
      return;
    }
    if (terminal) return;
    right.append(h("div", { class: "gr-h-row" }, h("h4", { class: "gr-h", text: "Your options" }), h("span", { class: "gr-muted gr-keyhint", text: "Press 1–9 to act · Backspace to rewind" })));
    if (view.hints.length) right.append(h("ul", { class: "gr-hints" }, ...view.hints.map(x => h("li", { text: x }))));
    const list = h("div", { class: "gr-opts" });
    view.options.forEach((o, i) => list.append(optionCard(app, o, i, view, st, actions, sig)));
    right.append(list);
    if (view.stuck) {
      const host = h("span");
      right.append(h("div", { class: "gr-empty" }, h("p", { text: "No legal option is written for this ruleset here. That is a gap in the world, not in you." }), host));
      mountButton(app, host, { label: "Reset to standing", size: "sm", onClick: () => actions.start(view.run.start) }, sig);
    } else if (!view.options.length) right.append(h("p", { class: "gr-muted", text: "No options are written for this situation yet." }));
    const dont = dontSection(view);
    if (dont) right.append(dont);
    const threats = threatSection(app, view, actions, sig);
    if (threats) right.append(threats);
  }

  function emptyState(sig: AbortSignal): HTMLElement {
    const el = h("div", { class: "gr-empty gr-empty-big" });
    if (!st.ready) {
      el.append(h("h3", { text: "The situations are still being written" }), h("p", { class: "gr-muted", text: "Play walks you through live situations from standing. The starting situation is not authored yet, so there is nothing to play. The Map and Library work as usual." }));
      const host = h("span"); el.append(host);
      mountButton(app, host, { label: "Open the Map", size: "sm", variant: "secondary", onClick: () => app.go("map") }, sig);
    } else el.append(h("p", { class: "gr-muted", text: st.error || "Loading your run…" }));
    return el;
  }

  function terminalBlock(sig: AbortSignal): HTMLElement {
    const view = st.view!;
    const t = view.run.terminal!;
    const title = t.kind === "you-win" ? `Tap! You win${t.submissionId ? ` with ${itemName(app.graph, t.submissionId)}` : ""}.` : t.kind === "you-lose" ? "You were finished." : "Reset to standing.";
    const act = h("div", { class: "gr-actions" });
    const a = h("span"), b = h("span"); act.append(a, b);
    mountButton(app, a, { label: "Start again", size: "sm", onClick: () => actions.start() }, sig);
    if (view.run.canRewind) mountButton(app, b, { label: "Take the last move back", size: "sm", variant: "outline", onClick: () => actions.rewind() }, sig);
    return h("section", { class: `gr-terminal gr-terminal-${t.kind}` }, h("strong", { text: title }), h("p", { text: t.note }), act);
  }

  // ---- 3D scene ------------------------------------------------------------------------------------------------------------
  function renderSceneTools(sig: AbortSignal): void {
    if (!scene?.live) return;
    const editHost = h("span");
    sceneTools.append(editHost);
    mountButton(app, editHost, {
      label: st.poseEdit ? "Done posing" : "Pose", size: "sm", variant: st.poseEdit ? "default" : "outline",
      title: "Make the figures editable: drag joints to show a position, then save it as your own version of this situation.",
      onClick: () => { st.poseEdit = !st.poseEdit; scene?.setEditable(st.poseEdit); render(); },
    }, sig);
    if (!st.poseEdit) {
      if (st.view?.userPose) {
        const resetHost = h("span"); sceneTools.append(resetHost);
        mountButton(app, resetHost, { label: "Reset to authored", size: "sm", variant: "ghost", onClick: async () => { await app.ctx.call("play.pose.reset", { situationId: st.view!.situation!.id }); await load(); shownKey = ""; render(); void syncScene(); } }, sig);
      }
      return;
    }
    const saveHost = h("span"); sceneTools.append(saveHost);
    mountButton(app, saveHost, {
      label: st.pendingPose ? "Save pose" : "Drag a joint to edit", size: "sm", disabled: !st.pendingPose,
      onClick: async () => {
        const pose = st.pendingPose ?? scene?.currentPose();
        if (!pose || !st.view?.situation) return;
        await app.ctx.call("play.pose.save", { situationId: st.view.situation.id, pose });
        st.pendingPose = null;
        await load();
        render();
      },
    }, sig);
  }

  async function syncScene(): Promise<void> {
    const view = st.view;
    if (!scene?.live || !view?.situation) return;
    const key = `${view.situation.id}|${view.userPose ? "u" : "a"}`;
    if (key === shownKey) return;
    shownKey = key;
    const via = lastKeyframes;
    lastKeyframes = [];
    const animate = !!st.reveal;
    if (view.userPose) scene.userPoses[view.situation.id] = view.userPose; else delete scene.userPoses[view.situation.id];
    await scene.show([...(view.userPose ? [view.situation.id] : []), view.poseId, view.situation.id, view.situation.positionId], { animate, ...(via.length ? { via, durationMs: 1400 } : {}) });
  }

  // ---- keyboard ----------------------------------------------------------------------------------------------------------------
  document.addEventListener("keydown", e => {
    if (!alive || !root.isConnected || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const view = st.view;
    if (!view) return;
    if (/^[1-9]$/.test(e.key)) {
      const o = view.options[Number(e.key) - 1];
      if (o && !view.run.terminal) { e.preventDefault(); void actions.choose(o.option.id); }
    } else if (e.key === "Backspace") {
      e.preventDefault();
      if (view.run.canRewind) void actions.rewind();
    } else if (e.key === "Escape" && st.reveal) { st.reveal = null; render(); }
  }, { signal });

  // ---- lifecycle -----------------------------------------------------------------------------------------------------------------
  app.subscribe(topic => { if (topic === "state" && !busy) void load().then(() => { if (alive) render(); void syncScene(); }, () => undefined); }, signal);
  render();
  // The decisions never wait for the 3D module: load the run and the scene in parallel.
  const sceneReady = mountScene(sceneEl, signal, (pose: Pose) => { st.pendingPose = pose; if (alive && st.poseEdit) render(); }).then(s => {
    scene = s;
    if (scene.live) scene.setEditable(st.poseEdit);
  });
  void (async () => {
    try { await load(); } catch (e) { st.error = e instanceof Error ? e.message : String(e); }
    if (!alive) return;
    render();
    await sceneReady;
    if (!alive) return;
    render();
    await syncScene();
  })();
  return () => { alive = false; widgets.abort(); root.remove(); };
}
