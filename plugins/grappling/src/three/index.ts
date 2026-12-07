/**
 * Public API of the 3D figure viewer. three.js and the pose library are loaded lazily, on the first mount, so the
 * plugin's initial bundle only contains this file, the pose id list and the pose resolver.
 */
import type { Pose } from "../rpg/types.ts";
import { POSE_IDS } from "../rpg/poses/ids.ts";
import { matchPoseId } from "../rpg/poses/resolve.ts";

export interface FigureSceneOptions {
  signal: AbortSignal;
  editable?: boolean;
  /** Called (debounced) with the full edited pose; its `id` is the id last passed to `show`. */
  onPoseEdited?(pose: Pose): void;
  /** User overrides keyed by the pose id passed to `show`. Win over the library. */
  userPoses?: Record<string, Pose>;
}

export interface FigureSceneHandle {
  /** Resolve `poseId` (user override, exact, position, hub, fallback) and show it, tweening through optional `via` keyframe ids. Resolves when the motion ends. */
  show(poseId: string, opts?: { animate?: boolean; via?: string[]; durationMs?: number }): Promise<void>;
  setEditable(on: boolean): void;
  /** The figures as they are right now (including edits), or null before the first `show`. */
  currentPose(): Pose | null;
  /** Release the canvas, WebGL context and all GPU resources. Also runs when `signal` aborts. */
  dispose(): void;
}

const IDS = new Set(POSE_IDS);

/** True if the library has a pose for this id itself or for its position (not just a hub default or the neutral fallback). */
export function hasPose(poseId: string): boolean {
  const kind = matchPoseId(poseId, id => IDS.has(id), POSE_IDS).kind;
  return kind === "exact" || kind === "position";
}

export function mountFigureScene(container: HTMLElement, opts: FigureSceneOptions): FigureSceneHandle {
  let inner: FigureSceneHandle | null = null;
  let disposed = false;
  let editable = opts.editable === true;
  const pending: Array<() => void> = [];
  const queued: Array<{ args: Parameters<FigureSceneHandle["show"]>; resolve: () => void }> = [];

  const fail = (err: unknown) => { console.error("[grappling] 3D viewer failed to load", err); for (const q of queued.splice(0)) q.resolve(); };
  void import("./runtime.ts").then(({ createRuntime }) => {
    if (disposed || opts.signal.aborted) { for (const q of queued.splice(0)) q.resolve(); return; }
    inner = createRuntime(container, { ...opts, editable }).handle;
    inner.setEditable(editable);
    for (const q of queued.splice(0)) void inner.show(...q.args).then(q.resolve);
    for (const f of pending.splice(0)) f();
  }, fail);

  const dispose = () => { disposed = true; inner?.dispose(); for (const q of queued.splice(0)) q.resolve(); };
  opts.signal.addEventListener("abort", dispose, { once: true });

  return {
    show(poseId, o) {
      if (disposed) return Promise.resolve();
      if (inner) return inner.show(poseId, o);
      // Only the latest pending show matters: earlier ones resolve at once.
      for (const q of queued.splice(0)) q.resolve();
      return new Promise<void>(resolve => { queued.push({ args: [poseId, o], resolve }); });
    },
    setEditable(on) { editable = on; inner?.setEditable(on); },
    currentPose() { return inner?.currentPose() ?? null; },
    dispose,
  };
}
