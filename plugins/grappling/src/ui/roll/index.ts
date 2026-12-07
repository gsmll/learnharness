/**
 * The Roll tab: boot the persisted roll or the setup screen, run beats against the backend sim, mount the
 * optional 3D scene, and route to the review. All mechanics live in the backend; this file only drives it.
 */
import type { App } from "../app.ts";
import { h } from "../dom.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { BeatResult, Choice, PlanStep } from "../../sim/types.ts";
import type { DecisionScore } from "../../rpg/decide.ts";
import { createPlayScreen, type PlayScreen } from "./play.ts";
import { createReviewScreen } from "./review.ts";
import { mountRollSceneHost, type RollScene } from "./scene.ts";
import { createSetupScreen } from "./setup.ts";
import { formFromPrefs, resumePhase, rollState, setupToRequest } from "./state.ts";
import type {
  RollListEntry, RollReviewResponse, RollSetupForm, RollSetupResponse, RollStepResponse, RollViewResponse,
  RollWhatIfResponse,
} from "./wire.ts";

const ENGINE_LATE = "The roll engine is not part of this build yet.";

export function mountRoll(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const st = rollState(app);
  const root = h("div", { class: "gr-rolltab" });
  const banner = h("p", { class: "gr-roll-banner", attrs: { role: "alert", hidden: "" } });
  const phaseHost = h("div", { class: "gr-rolltab-body" });
  root.append(banner, phaseHost);
  container.append(root);

  let alive = true;
  let phaseAbort = new AbortController();
  let scene: RollScene | null = null;
  let playScreen: PlayScreen | null = null;
  /** Calls into the scene are serialised: a new pose never lands while a beat is still animating. */
  let sceneQueue: Promise<void> = Promise.resolve();
  /** Resolves once the current scene handle is mounted and parked on the view's pose. */
  let sceneReady: Promise<void> = Promise.resolve();
  let sceneEpoch = 0;
  let reviewLoading = false;
  let animating = false;
  /** Which operation owns the shared busy flag; a finishing step must not clear a newer start. */
  let busySeq = 0;

  function claimBusy(): number {
    st.busy = true;
    return ++busySeq;
  }
  function releaseBusy(token: number): void {
    if (busySeq === token) st.busy = false;
  }

  function setError(message: string): void {
    st.error = message;
    banner.textContent = message;
    banner.toggleAttribute("hidden", !message);
  }
  function phaseSignal(): AbortSignal { return AbortSignal.any([signal, phaseAbort.signal]); }

  function teardownPhase(): void {
    playScreen?.stopTimer();
    playScreen = null;
    scene = null;
    sceneEpoch++;
    phaseAbort.abort();
    phaseAbort = new AbortController();
    phaseHost.replaceChildren();
  }

  // ---- backend --------------------------------------------------------------------------------------------------
  async function refreshHistory(): Promise<void> {
    try { st.history = await app.ctx.call<RollListEntry[]>("roll.list"); } catch { /* history is optional */ }
  }

  async function boot(): Promise<void> {
    try {
      const [setup, session, history] = await Promise.all([
        app.ctx.call<RollSetupResponse>("roll.setup"),
        app.ctx.call<RollViewResponse>("roll.view"),
        app.ctx.call<RollListEntry[]>("roll.list"),
      ]);
      if (!alive) return;
      st.ready = setup.ready;
      st.error = setup.error ?? "";
      st.situations = setup.situations;
      st.worldStart = setup.start;
      st.poses = setup.poses ?? {};
      st.history = history;
      if (!st.booted) { st.setup = formFromPrefs(setup.prefs); st.booted = true; }
      if (session.view) {
        st.session = session;
        st.view = session.view;
        st.phase = resumePhase(session);
      } else {
        st.session = null;
        st.view = null;
        st.phase = "setup";
      }
      render();
    } catch (error) {
      if (!alive) return;
      st.phase = "setup";
      setError(error instanceof Error ? error.message : String(error));
      render();
    }
  }

  function enterSession(session: RollViewResponse): void {
    if (!session.view) {
      st.session = null;
      st.view = null;
      st.phase = "setup";
      setError(session.error ?? ENGINE_LATE);
      render();
      return;
    }
    st.session = session;
    st.view = session.view;
    st.lastBeat = null;
    st.hypothetical = null;
    st.whatIf = false;
    st.whatIfTag = "";
    st.review = null;
    st.reviewRecorded = 0;
    st.phase = resumePhase(session);
    render();
  }

  function kickReview(): void {
    if (alive && st.phase === "review" && !st.review && !st.error) void loadReview();
  }

  async function startRoll(form: RollSetupForm): Promise<void> {
    if (st.busy) return;
    const busy = claimBusy();
    setError("");
    try {
      const session = await app.ctx.call<RollViewResponse>("roll.start", setupToRequest(form));
      if (!alive) return;
      enterSession(session);
      await refreshHistory();
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally { releaseBusy(busy); kickReview(); }
  }

  async function openRoll(id: string): Promise<void> {
    if (st.busy) return;
    const busy = claimBusy();
    setError("");
    try {
      const session = await app.ctx.call<RollViewResponse>("roll.resume", { id });
      if (!alive) return;
      enterSession(session);
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally { releaseBusy(busy); kickReview(); }
  }

  /** Leave the current roll in history as ended and return to setup. */
  async function abandonRoll(): Promise<void> {
    if (st.busy) return;
    const busy = claimBusy();
    setError("");
    try {
      if (st.session?.id) await app.ctx.call("roll.abandon", { id: st.session.id });
      st.phase = "setup";
      st.session = null;
      st.view = null;
      st.review = null;
      st.reviewRecorded = 0;
      st.lastBeat = null;
      st.hypothetical = null;
      st.whatIf = false;
      render();
      void refreshHistory();
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally { releaseBusy(busy); }
  }

  async function loadReview(): Promise<void> {
    if (!alive || !st.session?.id || reviewLoading || st.review) return;
    reviewLoading = true;
    const busy = claimBusy();
    setError("");
    render();
    try {
      const response = await app.ctx.call<RollReviewResponse>("roll.review", { id: st.session.id });
      if (!alive) return;
      st.review = response.review;
      st.reviewRecorded = response.recorded;
      st.view = response.view;
      st.session = { ...st.session, view: response.view, status: response.view.over ? "over" : "active" };
      render();
      void app.refresh();
      void refreshHistory();
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally {
      reviewLoading = false;
      releaseBusy(busy);
      if (alive && !st.review) render();
    }
  }

  async function submit(choice: Choice, opts: { timeout?: boolean } = {}): Promise<void> {
    if (!alive || st.busy || animating || st.phase !== "roll" || !st.session?.id || !st.view || st.view.over) return;
    const id = st.session.id;
    const busy = claimBusy();
    setError("");
    playScreen?.stopTimer();
    try {
      // A decision-clock timeout is a free beat for him: clear a queued plan first, or the wait would run it.
      if (opts.timeout && st.view.plan.length) {
        try {
          const cleared = await app.ctx.call<RollViewResponse>("roll.plan", { id, plan: [] });
          if (!alive) return;
          st.session = cleared;
          st.view = cleared.view;
          if (st.view) playScreen?.update(st.view, st, st.situations);
        } catch { /* a failed clear still leaves the wait as the timeout beat */ }
      }
      if (st.whatIf && st.whatIfTag && choice.kind !== "wait" && st.session.mode === "practice") {
        const result = await app.ctx.call<RollWhatIfResponse>("roll.whatif", { id, choice, opponentTag: st.whatIfTag });
        if (!alive) return;
        st.hypothetical = result.beat;
        st.view = result.view;
        playScreen?.update(st.view, st, st.situations);
        playScreen?.feedback(result.beat, true);
        armTimer();
        return;
      }
      const result = await app.ctx.call<RollStepResponse>("roll.step", { id, choice });
      if (!alive) return;
      st.session = result;
      st.view = result.view;
      st.lastBeat = result.beat;
      st.hypothetical = null;
      st.review = null;
      releaseBusy(busy);
      if (st.view) playScreen?.update(st.view, st, st.situations);
      playScreen?.feedback(result.beat, false);
      animating = true;
      await animate(result.beat);
      if (!alive || st.phase !== "roll" || st.session?.id !== result.id) return;
      if (st.view?.over) playScreen?.stopTimer();
      else armTimer();
    } catch (error) {
      if (!alive) return;
      setError(error instanceof Error ? error.message : String(error));
      playScreen?.feedback(st.lastBeat, false);
      armTimer();
    } finally { releaseBusy(busy); animating = false; }
  }

  async function setPlan(plan: PlanStep[]): Promise<void> {
    if (!alive || st.busy || !st.session?.id) return;
    const busy = claimBusy();
    setError("");
    try {
      const session = await app.ctx.call<RollViewResponse>("roll.plan", { id: st.session.id, plan });
      if (!alive) return;
      st.session = session;
      st.view = session.view;
      if (st.view) playScreen?.update(st.view, st, st.situations);
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally { releaseBusy(busy); }
  }

  async function rewind(): Promise<void> {
    if (!alive || st.busy || animating || !st.session?.id || st.session.mode !== "practice") return;
    const busy = claimBusy();
    setError("");
    playScreen?.stopTimer();
    try {
      const session = await app.ctx.call<RollViewResponse>("roll.rewind", { id: st.session.id });
      if (!alive) return;
      st.session = session;
      st.view = session.view;
      st.lastBeat = null;
      st.hypothetical = null;
      st.review = null;
      if (st.view) {
        playScreen?.update(st.view, st, st.situations);
        playScreen?.feedback(null, false);
        await enqueueScene(handle => handle.set(st.view!.situationId, st.view!.state, st.view!.opponentIntent.forces));
        armTimer();
      }
    } catch (error) {
      if (alive) setError(error instanceof Error ? error.message : String(error));
    } finally { releaseBusy(busy); }
  }

  /** Queue one scene command behind the previous one, so `set` never lands in the middle of `playBeat`. */
  function enqueueScene(task: (handle: RollScene) => Promise<void>): Promise<void> {
    const handle = scene;
    if (!handle) return Promise.resolve();
    const run = sceneQueue.then(() => task(handle).catch(() => undefined));
    sceneQueue = run;
    return run;
  }

  async function animate(beat: BeatResult): Promise<void> {
    const epoch = sceneEpoch;
    await sceneReady.catch(() => undefined);
    if (!alive || epoch !== sceneEpoch || !scene) return;
    playScreen?.setPlaying(true);
    try {
      await enqueueScene(handle => handle.playBeat(beat));
    } finally {
      if (alive && epoch === sceneEpoch) playScreen?.setPlaying(false);
    }
  }

  async function openReview(): Promise<void> {
    if (!alive || !st.session?.id) return;
    playScreen?.stopTimer();
    await sceneQueue.catch(() => undefined);
    if (!alive) return;
    st.phase = "review";
    setError("");
    render();
  }

  async function againRoll(): Promise<void> {
    if (!alive || st.busy) return;
    const config = st.view?.config;
    if (!config) return;
    await sceneQueue.catch(() => undefined);
    if (!alive) return;
    await startRoll({
      start: config.start, style: config.style, level: config.level, opponentKg: config.opponentKg,
      roundMinutes: Math.max(1, Math.round(config.roundSeconds / 60)), decisionSeconds: config.decisionSeconds,
      ruleset: config.ruleset, mode: st.session?.mode ?? "practice",
    });
  }

  async function study(beat: BeatResult): Promise<void> {
    try {
      await app.ctx.call("play.start", { start: beat.fromSituation });
      app.go("study");
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    }
  }

  async function practiceFrom(beat: BeatResult): Promise<void> {
    const config = st.view?.config;
    if (!config) return;
    await startRoll({
      start: beat.fromSituation, style: config.style, level: config.level, opponentKg: config.opponentKg,
      roundMinutes: Math.max(1, Math.round(config.roundSeconds / 60)), decisionSeconds: config.decisionSeconds,
      ruleset: config.ruleset, mode: "practice",
    });
  }

  async function practiceFromKey(beat: BeatResult): Promise<void> {
    await sceneQueue.catch(() => undefined);
    if (!alive) return;
    await practiceFrom(beat);
  }

  // ---- timers ---------------------------------------------------------------------------------------------------
  function armTimer(): void {
    if (!playScreen) return;
    if (!st.view || st.view.over || !st.session) { playScreen.stopTimer(); return; }
    const seconds = st.view.config.decisionSeconds;
    if (seconds > 0) playScreen.armTimer(seconds, () => { void submit({ kind: "wait" }, { timeout: true }); });
    else playScreen.stopTimer();
  }

  // ---- rendering ------------------------------------------------------------------------------------------------
  function render(): void {
    if (!alive) return;
    teardownPhase();
    if (st.phase === "setup") {
      phaseHost.append(createSetupScreen(app, st, { start: form => void startRoll(form), open: id => void openRoll(id) }));
      return;
    }
    if (st.phase === "review") { renderReview(); return; }
    renderRoll();
  }

  function renderRoll(): void {
    if (!st.view || !st.session) { st.phase = "setup"; render(); return; }
    const screen = createPlayScreen({
      choose: choice => void submit(choice),
      wait: () => void submit({ kind: "wait" }),
      setPlan: plan => void setPlan(plan),
      rewind: () => void rewind(),
      reviewRoll: () => void openReview(),
      whatIf: (choice, tag) => { st.whatIf = true; st.whatIfTag = tag; st.phase = "roll"; void submit(choice); },
      newRoll: () => void abandonRoll(),
      again: () => void againRoll(),
      practiceFromKey: beat => void practiceFromKey(beat),
      blind: async (text: string) => {
        const id = st.session?.id;
        if (!id) throw new Error("No active roll.");
        return app.ctx.call<{ score: DecisionScore; choice: Choice | null }>("roll.blind", { id, text });
      },
    }, app);
    playScreen = screen;
    phaseHost.append(screen.root);
    screen.update(st.view, st, st.situations);
    screen.feedback(st.lastBeat, false);
    attachScene(screen.sceneHost, "roll");
    armTimer();
  }

  function renderReview(): void {
    if (!st.view || !st.session) { st.phase = "setup"; render(); return; }
    if (!st.review) {
      const loading = h("div", { class: "gr-empty gr-empty-big" },
        h("p", { class: st.error ? "gr-error" : "gr-muted", text: st.error || "Building the review…" }),
      );
      if (st.error && !st.busy) {
        loading.append(h("button", { class: "gr-btn gr-btn-secondary", text: "Retry", attrs: { type: "button" }, on: { click: () => void loadReview() } }));
      }
      if (!st.error && !reviewLoading) void loadReview();
      phaseHost.append(loading);
      return;
    }
    const screen = createReviewScreen(st.review, st.view, st.reviewRecorded, st.situations, st, {
      replay: beat => void replayBeat(beat),
      study: beat => void study(beat),
      practiceFrom: beat => void practiceFrom(beat),
      again: () => void againRoll(),
    });
    phaseHost.append(screen.root);
    attachScene(screen.sceneHost, "review");
  }

  function attachScene(host: HTMLElement, phase: "roll" | "review"): void {
    const sig = phaseSignal();
    const view = st.view;
    if (!view) return;
    const epoch = ++sceneEpoch;
    const weight = view.config.opponentKg;
    const showForces = phase === "roll" ? st.showForces : false;
    const ready = (async () => {
      const handle = await mountRollSceneHost(host, sig, { showForces, userPoses: st.poses, opponentKg: weight });
      if (!alive || sig.aborted || epoch !== sceneEpoch) { handle.dispose(); return; }
      scene = handle;
      handle.setOpponentKg(weight);
      handle.setShowForces(showForces);
      // The first pose waits behind any command that was queued while the scene was loading.
      await enqueueScene(async h => {
        const current = st.view;
        if (!current) return;
        await (phase === "roll"
          ? h.set(current.situationId, current.state, current.opponentIntent.forces)
          : h.set(current.situationId, current.state));
      });
    })();
    sceneReady = ready.catch(() => undefined);
  }

  async function replayBeat(beat: BeatResult): Promise<void> {
    const epoch = sceneEpoch;
    await sceneReady.catch(() => undefined);
    if (!alive || epoch !== sceneEpoch || !scene) return;
    try { await enqueueScene(handle => handle.playBeat(beat, { durationMs: 1200 })); } catch { /* keep the review usable */ }
  }

  // ---- keys -----------------------------------------------------------------------------------------------------
  document.addEventListener("keydown", event => {
    if (!alive || !root.isConnected || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (st.phase !== "roll" || !st.view) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (/^[1-9]$/.test(event.key)) {
      const choice = playScreen?.keyChoice(Number(event.key)) ?? null;
      if (choice) { event.preventDefault(); void submit(choice.choice); }
    } else if (event.code === "Space" || event.key === " ") {
      event.preventDefault();
      void submit({ kind: "wait" });
    } else if (event.key.toLowerCase() === "r" && st.session?.mode === "practice") {
      event.preventDefault();
      void rewind();
    } else if (event.key === "Escape") {
      st.openCue = "";
      if (playScreen && st.view) playScreen.update(st.view, st, st.situations);
    }
  }, { signal });

  void boot();
  return () => {
    alive = false;
    playScreen?.stopTimer();
    phaseAbort.abort();
    root.remove();
  };
}
