/** The figure scene: renderer, stage, two figures, orbit camera, pose tweening, editing and teardown. Loaded lazily. */
import * as THREE from "three";
import type { FigurePose, Pose } from "../rpg/types.ts";
import { resolvePose } from "../rpg/poses/index.ts";
import type { Source } from "../types.ts";
import { applyView, cloneView, DEFAULT_AZ, DEFAULT_EL, fitView, lerpView, MAX_DIST, MAX_EL, MIN_DIST, MIN_EL, viewFromHint, type ViewState } from "./camera.ts";
import { Editor, type FigureSnapshot } from "./editor.ts";
import { Figure, type FigureId, type PartJoint } from "./figure.ts";
import type { FigureSceneHandle, FigureSceneOptions } from "./index.ts";
import { applyFigurePose, readFigurePose } from "./skeleton.ts";
import { DARK_THEME, LIGHT_THEME, readTheme, Stage, type Theme } from "./stage.ts";
import { easeInOutCubic, poseDistance, samplePath } from "./tween.ts";
import { disposeFighterModel, instantiateFighter, loadFighterModel, type Fighter, type FighterModel } from "./roll/model.ts";
import { applyRetarget, buildRetargetModel, createSourceRig, retargetPose, type RetargetModel, type SourceRig } from "./roll/retarget.ts";

/** The slice of THREE.WebGLRenderer the runtime uses; tests pass a mock. */
export interface RendererLike {
  setPixelRatio(ratio: number): void;
  setSize(w: number, h: number, updateStyle?: boolean): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
  forceContextLoss?(): void;
  shadowMap: { enabled: boolean; type: THREE.ShadowMapType };
}

export interface RuntimeDeps {
  createRenderer?(canvas: HTMLCanvasElement): RendererLike;
  requestFrame?(cb: (now: number) => void): number;
  cancelFrame?(id: number): void;
  now?(): number;
  /** False in the Node tests: the mannequin path is exercised without a browser or the GLB. */
  realistic?: boolean;
  loadModel?(url: string): Promise<FighterModel>;
  modelUrl?: string;
}

/** Everything a test needs to observe; not part of the public API. */
export interface RuntimeInternals {
  renderer: RendererLike | null;
  scene: THREE.Scene;
  figures: Record<FigureId, Figure>;
  stage: Stage;
  editor: Editor;
  /** The realistic GLB fighters, once loaded; null while loading, on failure, or in the Node tests. */
  fighters(): { you: Fighter; them: Fighter } | null;
  realistic(): "loading" | "ready" | "failed" | "off";
  /** Advance time and render one frame. */
  step(now: number): void;
  disposed(): boolean;
  view(): ViewState;
  camera: THREE.PerspectiveCamera;
}

const EDIT_DEBOUNCE_MS = 400;
const MAX_UNDO = 60;

export function createRuntime(container: HTMLElement, opts: FigureSceneOptions, deps: RuntimeDeps = {}): { handle: FigureSceneHandle; internals: RuntimeInternals } {
  const doc = container.ownerDocument;
  const win = doc.defaultView;
  const requestFrame = deps.requestFrame ?? ((cb: (now: number) => void) => requestAnimationFrame(cb));
  const cancelFrame = deps.cancelFrame ?? ((id: number) => cancelAnimationFrame(id));
  const now = deps.now ?? (() => performance.now());

  const wrap = doc.createElement("div");
  wrap.className = "gr-figure-scene";
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "application");
  wrap.setAttribute("aria-label", "3D figure view");
  Object.assign(wrap.style, { position: "relative", width: "100%", height: "100%", minHeight: "240px", overflow: "hidden", outline: "none" });
  const canvas = doc.createElement("canvas");
  Object.assign(canvas.style, { display: "block", width: "100%", height: "100%", touchAction: "none" });
  wrap.append(canvas);
  container.append(wrap);

  let renderer: RendererLike | null = null;
  try {
    renderer = deps.createRenderer?.(canvas) ?? new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    renderer = null;
  }

  let theme: Theme = readTheme(container);
  const stage = new Stage(theme);
  const figures: Record<FigureId, Figure> = { you: new Figure("you", theme.you), them: new Figure("them", theme.them) };
  stage.scene.add(figures.you.group, figures.them.group);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);

  let disposed = false;
  let raf = 0;
  let width = 0, height = 0;
  let view: ViewState = { target: new THREE.Vector3(0, 0.6, 0), az: DEFAULT_AZ, el: DEFAULT_EL, dist: 3.6 };
  let viewTween: { from: ViewState; to: ViewState; t0: number; dur: number } | null = null;
  let userMovedCamera = false;
  let editable = opts.editable === true;
  let currentId: string | null = null;
  let base: Pose | null = null;
  let edited = false;
  let anim: { keys: Pose[]; t0: number; dur: number; done: () => void } | null = null;
  let editTimer: ReturnType<typeof setTimeout> | null = null;
  const undoStack: FigureSnapshot[] = [];
  const redoStack: FigureSnapshot[] = [];
  const cleanups: Array<() => void> = [];

  // ---- realistic figures ----------------------------------------------------------------------------------
  // The Study view shows the same CC0 Quaternius bodies as the Roll view. The mannequin rig stays alive (hidden)
  // as the pose data and the editor's pick proxies; if the GLB fails to load, it stays visible as the fallback.
  type Realistic = "off" | "loading" | "ready" | "failed";
  let realistic: Realistic = deps.realistic === false ? "off" : "loading";
  let fighters: { you: Fighter; them: Fighter } | null = null;
  let baseModel: FighterModel | null = null;
  let sourceRig: SourceRig | null = null;
  let retargetYou: RetargetModel | null = null;
  let retargetThem: RetargetModel | null = null;

  function applyPoseToFighters(pose: Pose): void {
    if (!fighters || !sourceRig || !retargetYou || !retargetThem) return;
    const a = retargetPose(retargetYou, sourceRig, pose.you, 1);
    applyRetarget(retargetYou, a, fighters.you.group);
    const b = retargetPose(retargetThem, sourceRig, pose.them, 1);
    applyRetarget(retargetThem, b, fighters.them.group);
    fighters.you.group.updateMatrixWorld(true);
    fighters.them.group.updateMatrixWorld(true);
  }

  /** Push the current data-skeleton pose onto the realistic figures (no-op before load / on the fallback path). */
  function syncFighters(): void {
    if (!fighters) return;
    applyPoseToFighters({ id: currentId ?? "", ...snapshot(), source: "seed" });
  }

  const modelUrl = deps.modelUrl ?? new URL("./models/quaternius-fighter.glb", import.meta.url).href;
  if (realistic === "loading") {
    void (async () => {
      try {
        const load = deps.loadModel ?? loadFighterModel;
        const base = await load(modelUrl);
        if (disposed) { disposeFighterModel(base); return; }
        baseModel = base;
        sourceRig = createSourceRig();
        const you = instantiateFighter(base, "you", { tint: theme.you });
        const them = instantiateFighter(base, "them", { tint: theme.them });
        retargetYou = buildRetargetModel(you.model.scene, sourceRig);
        retargetThem = buildRetargetModel(them.model.scene, sourceRig);
        stage.scene.add(you.group, them.group);
        for (const figure of [figures.you, figures.them]) for (const mesh of figure.meshes) mesh.visible = false;
        fighters = { you, them };
        realistic = "ready";
        wrap.dataset.realistic = "ready";
        syncFighters();
        requestRender();
      } catch (error) {
        console.error("[grappling] realistic figures failed to load; using the mannequin fallback", error);
        realistic = "failed";
        wrap.dataset.realistic = "failed";
      }
    })();
  }

  const reducedMotion = () => typeof win?.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- overlay (only when editable) ------------------------------------------------------------------------
  let overlay: HTMLElement | null = null;
  let selLabel: HTMLElement | null = null;
  const buttons: Record<string, HTMLButtonElement> = {};
  function buildOverlay(): void {
    if (overlay) return;
    overlay = doc.createElement("div");
    Object.assign(overlay.style, {
      position: "absolute", top: "8px", right: "8px", display: "flex", gap: "6px", alignItems: "center", fontSize: "12px",
      padding: "4px 6px", borderRadius: "8px", border: "1px solid var(--border, rgba(128,128,128,.4))",
      background: `color-mix(in oklab, var(--background, ${theme.dark ? "#14161a" : "#fff"}) 82%, transparent)`, color: `var(--foreground, ${theme.dark ? "#e5e7eb" : "#111827"})`, backdropFilter: "blur(6px)",
    });
    selLabel = doc.createElement("span");
    selLabel.style.opacity = "0.75";
    selLabel.textContent = "Drag a body part";
    overlay.append(selLabel);
    for (const [key, label, action] of [["undo", "Undo", () => undo()], ["redo", "Redo", () => redo()], ["reset", "Reset", () => reset()]] as const) {
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.title = key === "reset" ? "Reset both figures to the library pose" : key === "undo" ? "Undo (Ctrl/Cmd+Z)" : "Redo (Ctrl/Cmd+Shift+Z)";
      Object.assign(b.style, { font: "inherit", padding: "2px 8px", borderRadius: "6px", cursor: "pointer", border: "1px solid var(--border, rgba(128,128,128,.4))", background: "transparent", color: "inherit" });
      b.addEventListener("click", () => { action(); wrap.focus({ preventScroll: true }); });
      buttons[key] = b;
      overlay.append(b);
    }
    const hint = doc.createElement("div");
    hint.textContent = "Drag hands and feet to pose limbs · other parts swing · Shift twists · pelvis moves (Shift lifts, Alt tilts) · yellow knob turns";
    Object.assign(hint.style, { position: "absolute", left: "8px", bottom: "6px", fontSize: "11px", opacity: "0.7", color: `var(--foreground, ${theme.dark ? "#e5e7eb" : "#111827"})`, pointerEvents: "none", maxWidth: "calc(100% - 280px)" });
    overlay.dataset.hint = "1";
    wrap.append(overlay, hint);
    overlayExtras.push(hint);
    syncButtons();
  }
  const overlayExtras: HTMLElement[] = [];
  function syncButtons(): void {
    if (!overlay) return;
    buttons.undo!.disabled = undoStack.length === 0;
    buttons.redo!.disabled = redoStack.length === 0;
    buttons.reset!.disabled = !base;
  }
  function removeOverlay(): void {
    overlay?.remove();
    for (const e of overlayExtras) e.remove();
    overlayExtras.length = 0;
    overlay = null;
    selLabel = null;
  }

  // ---- rendering --------------------------------------------------------------------------------------------
  function requestRender(): void {
    if (disposed || raf) return;
    raf = requestFrame(frame);
  }

  function frame(t: number): void {
    raf = 0;
    step(t);
    if (anim || viewTween) requestRender();
  }

  function step(t: number): void {
    if (disposed) return;
    if (anim) {
      const u = anim.dur <= 0 ? 1 : (t - anim.t0) / anim.dur;
      const pose = samplePath(anim.keys, Math.min(1, u));
      applyFigurePose(figures.you.skeleton, pose.you);
      applyFigurePose(figures.them.skeleton, pose.them);
      syncFighters();
      if (u >= 1) { const done = anim.done; anim = null; done(); }
    }
    if (viewTween) {
      const u = viewTween.dur <= 0 ? 1 : (t - viewTween.t0) / viewTween.dur;
      lerpView(viewTween.from, viewTween.to, easeInOutCubic(Math.min(1, u)), view);
      if (u >= 1) viewTween = null;
    }
    editor.syncRing();
    applyView(camera, view);
    renderer?.render(stage.scene, camera);
  }

  function resize(): void {
    const w = Math.max(1, Math.floor(wrap.clientWidth || container.clientWidth || 640));
    const h = Math.max(1, Math.floor(wrap.clientHeight || container.clientHeight || 360));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer?.setPixelRatio(Math.min(win?.devicePixelRatio ?? 1, 2));
    renderer?.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }

  // ---- poses ------------------------------------------------------------------------------------------------
  const snapshot = (): FigureSnapshot => ({ you: readFigurePose(figures.you.skeleton), them: readFigurePose(figures.them.skeleton) });
  function restore(s: FigureSnapshot): void {
    applyFigurePose(figures.you.skeleton, s.you);
    applyFigurePose(figures.them.skeleton, s.them);
    editor.syncRing();
    syncFighters();
    requestRender();
  }
  const liveAsPose = (id: string): Pose => ({ id, ...snapshot(), source: base?.source ?? "seed" });

  function framing(pose: Pose, keepAngles: boolean): ViewState {
    applyFigurePose(figures.you.skeleton, pose.you);
    applyFigurePose(figures.them.skeleton, pose.them);
    const pts = [...figures.you.samplePoints(), ...figures.them.samplePoints()];
    let az = DEFAULT_AZ, el = DEFAULT_EL;
    if (keepAngles) { az = view.az; el = view.el; }
    else if (pose.camera) { const h = viewFromHint(pose.camera.position, pose.camera.target); az = h.az; el = h.el; }
    return fitView(pts, az, el, camera.fov, camera.aspect);
  }

  function show(poseId: string, o: { animate?: boolean; via?: string[]; durationMs?: number } = {}): Promise<void> {
    if (disposed) return Promise.resolve();
    anim?.done();
    anim = null;
    const target = resolvePose(poseId, opts.userPoses).pose;
    const via = (o.via ?? []).map(id => resolvePose(id, opts.userPoses).pose);
    const from = currentId === null ? null : liveAsPose(poseId);
    const toView = framing(target, userMovedCamera);
    const animate = o.animate !== false && from !== null && !reducedMotion();
    currentId = poseId;
    base = target;
    edited = false;
    undoStack.length = 0;
    redoStack.length = 0;
    editor.select(null);
    syncButtons();
    if (editTimer) { clearTimeout(editTimer); editTimer = null; }
    if (!animate || !from) {
      applyFigurePose(figures.you.skeleton, target.you);
      applyFigurePose(figures.them.skeleton, target.them);
      syncFighters();
      view = toView;
      viewTween = null;
      requestRender();
      return Promise.resolve();
    }
    applyFigurePose(figures.you.skeleton, from.you);
    applyFigurePose(figures.them.skeleton, from.them);
    syncFighters();
    const keys = [from, ...via, target];
    const travel = keys.slice(1).reduce((sum, k, i) => sum + Math.max(poseDistance(keys[i]!.you, k.you), poseDistance(keys[i]!.them, k.them)), 0);
    const dur = o.durationMs ?? Math.min(2600, 550 + travel * 5 + via.length * 250);
    return new Promise<void>(resolve => {
      const t0 = now();
      anim = { keys, t0, dur, done: resolve };
      viewTween = { from: cloneView(view), to: toView, t0, dur: Math.min(dur, 900) };
      requestRender();
    });
  }

  // ---- editing ----------------------------------------------------------------------------------------------
  function emitEdited(): void {
    if (editTimer) clearTimeout(editTimer);
    editTimer = setTimeout(() => {
      editTimer = null;
      const p = handle.currentPose();
      if (!disposed && p) opts.onPoseEdited?.(p);
    }, EDIT_DEBOUNCE_MS);
  }
  function changed(): void {
    edited = true;
    syncFighters();
    emitEdited();
  }
  function pushUndo(before: FigureSnapshot): void {
    undoStack.push(before);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack.length = 0;
    syncButtons();
  }
  function undo(): void {
    const prev = undoStack.pop();
    if (!prev) return;
    redoStack.push(snapshot());
    restore(prev);
    changed();
    syncButtons();
  }
  function redo(): void {
    const next = redoStack.pop();
    if (!next) return;
    undoStack.push(snapshot());
    restore(next);
    changed();
    syncButtons();
  }
  function reset(): void {
    if (!currentId) return;
    const lib = resolvePose(currentId).pose;
    pushUndo(snapshot());
    restore({ you: lib.you, them: lib.them });
    changed();
  }

  const editor = new Editor({
    figures, camera, dom: canvas, scene: stage.scene, requestRender, changed, pushUndo,
    onSelect(sel) { if (selLabel) selLabel.textContent = sel ? `${sel.figure === "you" ? "You" : "Opponent"}: ${sel.joint.replace("_", " ")}` : "Drag a body part"; },
  });
  editor.setEditable(editable);
  if (editable) buildOverlay();

  // ---- camera input -----------------------------------------------------------------------------------------
  const pointers = new Map<number, { x: number; y: number }>();
  const markCamera = () => { userMovedCamera = true; viewTween = null; };
  function orbit(dx: number, dy: number): void {
    view.az -= dx * 0.007;
    view.el = Math.min(MAX_EL, Math.max(MIN_EL, view.el + dy * 0.007));
    markCamera();
    requestRender();
  }
  function pan(dx: number, dy: number): void {
    const scale = (2 * view.dist * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    view.target.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
    view.target.y = Math.max(0, view.target.y);
    markCamera();
    requestRender();
  }
  function zoom(factor: number): void {
    view.dist = Math.min(MAX_DIST, Math.max(MIN_DIST, view.dist * factor));
    markCamera();
    requestRender();
  }

  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
    el.addEventListener(type, fn as EventListener, options);
    cleanups.push(() => el.removeEventListener(type, fn as EventListener, options));
  };
  let pinch = 0;
  on(canvas, "pointerdown", e => {
    wrap.focus({ preventScroll: true });
    if (editor.pointerDown(e)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  on(canvas, "pointermove", e => {
    if (editor.dragging) { editor.pointerMove(e); return; }
    const p = pointers.get(e.pointerId);
    if (!p) { editor.pointerMove(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) zoom(pinch / d);
      pinch = d;
      pan(dx / 2, dy / 2);
    } else if (e.buttons & 2 || e.buttons & 4 || e.shiftKey) pan(dx, dy);
    else orbit(dx, dy);
  });
  const up = (e: PointerEvent) => {
    editor.pointerUp(e);
    pointers.delete(e.pointerId);
    pinch = 0;
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  on(canvas, "pointerup", up);
  on(canvas, "pointercancel", up);
  on(canvas, "contextmenu", e => e.preventDefault());
  on(canvas, "wheel", e => {
    e.preventDefault();
    const mouseNotch = e.deltaMode === 1 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY));
    if (e.ctrlKey) zoom(Math.exp(e.deltaY * 0.01));
    else if (mouseNotch) zoom(Math.exp((e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * 0.0015));
    else orbit(-e.deltaX, -e.deltaY);
  }, { passive: false });
  on(canvas, "dblclick", () => {
    if (!base || disposed) return;
    const target = framing(liveAsPose(currentId ?? base.id), false);
    userMovedCamera = false;
    viewTween = { from: cloneView(view), to: target, t0: now(), dur: 450 };
    requestRender();
  });
  on(wrap, "keydown", e => {
    if (!editable) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    else if (e.key === "Escape") editor.select(null);
  });
  on(canvas, "webglcontextlost" as keyof HTMLElementEventMap, (e: Event) => e.preventDefault());
  on(canvas, "webglcontextrestored" as keyof HTMLElementEventMap, () => requestRender());

  // ---- observers --------------------------------------------------------------------------------------------
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    cleanups.push(() => ro.disconnect());
  }
  if (typeof MutationObserver !== "undefined") {
    const mo = new MutationObserver(() => {
      const next = readTheme(container);
      if (next === theme) return;
      theme = next;
      stage.applyTheme(theme);
      figures.you.setTint(theme.you);
      figures.them.setTint(theme.them);
      for (const [fighter, color] of [[fighters?.you, theme.you], [fighters?.them, theme.them]] as const) {
        if (fighter) (fighter.shell.material as THREE.MeshStandardMaterial).color.set(color);
      }
      requestRender();
    });
    mo.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    cleanups.push(() => mo.disconnect());
  }

  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  } else {
    const msg = doc.createElement("div");
    msg.textContent = "3D view unavailable: WebGL could not start in this window.";
    Object.assign(msg.style, { position: "absolute", inset: "0", display: "grid", placeItems: "center", opacity: "0.7", fontSize: "13px", textAlign: "center", padding: "12px" });
    wrap.append(msg);
  }
  resize();
  applyView(camera, view);

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    if (raf) cancelFrame(raf);
    raf = 0;
    if (editTimer) clearTimeout(editTimer);
    editTimer = null;
    anim?.done();
    anim = null;
    viewTween = null;
    for (const c of cleanups) c();
    cleanups.length = 0;
    editor.dispose();
    fighters?.you.dispose();
    fighters?.them.dispose();
    if (baseModel) disposeFighterModel(baseModel);
    baseModel = null;
    fighters = null;
    figures.you.dispose();
    figures.them.dispose();
    stage.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss?.();
    removeOverlay();
    wrap.remove();
  }
  opts.signal.addEventListener("abort", dispose, { once: true });
  if (opts.signal.aborted) dispose();

  const handle: FigureSceneHandle = {
    show,
    setEditable(on) {
      if (disposed) return;
      editable = on;
      editor.setEditable(on);
      if (on) buildOverlay(); else removeOverlay();
    },
    currentPose() {
      if (disposed || !currentId || !base) return null;
      const s = snapshot();
      const source: Source = edited ? "user" : base.source;
      return { id: currentId, you: s.you, them: s.them, source, camera: { position: [camera.position.x, camera.position.y, camera.position.z], target: [view.target.x, view.target.y, view.target.z] } };
    },
    dispose,
  };

  return {
    handle,
    internals: { renderer, scene: stage.scene, figures, stage, editor, fighters: () => fighters, realistic: () => realistic, step, disposed: () => disposed, view: () => view, camera },
  };
}

export type { FigurePose, PartJoint };
export { DARK_THEME, LIGHT_THEME };
