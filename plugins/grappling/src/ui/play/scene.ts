import type { Pose } from "../../rpg/types.ts";
import { h } from "../dom.ts";

/** The API the 3D viewer module exposes (src/three/index.ts). Coded against and feature-detected: the module may be absent. */
export interface FigureSceneHandle {
  show(poseId: string, opts?: { animate?: boolean; via?: string[]; durationMs?: number }): Promise<void>;
  setEditable(on: boolean): void;
  currentPose(): Pose | null;
  dispose(): void;
}
interface ThreeModule {
  mountFigureScene(container: HTMLElement, opts: { signal: AbortSignal; editable?: boolean; onPoseEdited?(pose: Pose): void; userPoses?: Record<string, Pose> }): FigureSceneHandle;
  hasPose(poseId: string): boolean;
}

let loading: Promise<ThreeModule | null> | undefined;
/** Load the viewer lazily; null when it does not exist in this build or fails to load (for example no WebGL). */
function loadThree(): Promise<ThreeModule | null> {
  loading ??= (async () => {
    try {
      // Dynamic on purpose: three.js is heavy (lazy chunk) and the viewer is an optional module that may be absent from a build.
      // @ts-ignore the shape is declared above, so a missing module must not break type checking.
      const m = (await import("../../three/index.ts")) as unknown as Partial<ThreeModule>;
      return typeof m.mountFigureScene === "function" && typeof m.hasPose === "function" ? (m as ThreeModule) : null;
    } catch { return null; }
  })();
  return loading;
}

export interface Scene {
  /** Show a situation's pose (falls back to the position's pose). Resolves false when no pose exists. */
  show(candidates: string[], opts?: { animate?: boolean; via?: string[]; durationMs?: number }): Promise<boolean>;
  /** Saved user overrides keyed by situation id; the viewer reads this object live, so mutate it before `show`. */
  readonly userPoses: Record<string, Pose>;
  setEditable(on: boolean): void;
  currentPose(): Pose | null;
  /** True when a 3D viewer is running. */
  readonly live: boolean;
}

const PLACEHOLDER = (note: string) => {
  const el = h("div", { class: "gr-scene-fallback" });
  el.innerHTML = '<svg viewBox="0 0 200 110" aria-hidden="true"><circle cx="62" cy="38" r="11"/><path d="M62 49v26m-22-12l22 8 22-8m-22 12l-14 24m14-24l14 24"/><circle cx="138" cy="38" r="11" class="gr-fig-them"/><path class="gr-fig-them" d="M138 49v26m-22-12l22 8 22-8m-22 12l-14 24m14-24l14 24"/></svg>';
  el.append(h("p", { class: "gr-muted", text: note }));
  return el;
};

/** Mount the scene in `container`. Never throws: without the 3D module a calm placeholder takes its place. */
export async function mountScene(container: HTMLElement, signal: AbortSignal, onPoseEdited: (pose: Pose) => void): Promise<Scene> {
  const three = await loadThree();
  if (signal.aborted) return inert();
  if (!three) {
    container.replaceChildren(PLACEHOLDER("The 3D figure view is not part of this build yet. The situation still works without it."));
    return inert();
  }
  let handle: FigureSceneHandle;
  const userPoses: Record<string, Pose> = {};
  try { handle = three.mountFigureScene(container, { signal, onPoseEdited, userPoses }); }
  catch (e) {
    container.replaceChildren(PLACEHOLDER(`The 3D view could not start (${e instanceof Error ? e.message : String(e)}).`));
    return inert();
  }
  signal.addEventListener("abort", () => { try { handle.dispose(); } catch { /* best effort */ } }, { once: true });
  return {
    live: true,
    userPoses,
    async show(candidates, opts) {
      const id = candidates.find(c => userPoses[c] || three.hasPose(c));
      if (!id) return false;
      try { await handle.show(id, opts); return true; } catch { return false; }
    },
    setEditable: on => handle.setEditable(on),
    currentPose: () => handle.currentPose(),
  };
}

function inert(): Scene {
  return { live: false, userPoses: {}, show: async () => false, setEditable: () => undefined, currentPose: () => null };
}
