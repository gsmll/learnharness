/**
 * Public entry point for the 3D roll scene. This file is intentionally tiny: three.js, the GLB loader, Rapier and the
 * pose library are all behind the dynamic import of `runtime.ts`, so the Roll tab's initial bundle only gains this
 * shim. Calls made before the scene is ready are queued and replayed in order.
 */
import type { RollSceneHandle, RollSceneOptions } from "../../sim/api.ts";

export type { RollSceneHandle, RollSceneOptions, MountRollScene } from "../../sim/api.ts";

/** `Promise.withResolvers` is ES2024; the plugin targets ES2023. */
function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

export function mountRollScene(container: HTMLElement, opts: RollSceneOptions): RollSceneHandle {
  let inner: RollSceneHandle | null = null;
  let disposed = false;
  let showForces = opts.showForces === true;
  let opponentKg = opts.opponentKg ?? 75;
  const queued: Array<(handle: RollSceneHandle) => void> = [];

  const flush = (handle: RollSceneHandle) => {
    inner = handle;
    for (const apply of queued.splice(0)) apply(handle);
  };

  void import("./runtime.ts").then(({ createRuntime }) => {
    if (disposed || opts.signal.aborted) { for (const apply of queued.splice(0)) apply(noopHandle()); return; }
    const runtime = createRuntime(container, { ...opts, showForces, opponentKg });
    runtime.handle.setOpponentKg(opponentKg);
    flush(runtime.handle);
  }, error => {
    console.error("[grappling] roll scene failed to load", error);
    for (const apply of queued.splice(0)) apply(noopHandle());
  });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    inner?.dispose();
    inner = null;
    queued.length = 0;
  };
  opts.signal.addEventListener("abort", dispose, { once: true });
  if (opts.signal.aborted) dispose();

  const forward = (fn: (handle: RollSceneHandle) => void) => {
    if (inner) fn(inner);
    else if (!disposed) queued.push(fn);
  };

  return {
    set(situationId, state, forces) {
      const { promise, resolve } = deferred<void>();
      forward(handle => { void handle.set(situationId, state, forces).then(resolve, resolve); });
      return promise;
    },
    playBeat(beat, o) {
      const { promise, resolve } = deferred<void>();
      forward(handle => { void handle.playBeat(beat, o).then(resolve, resolve); });
      return promise;
    },
    setShowForces(on) {
      showForces = on;
      inner?.setShowForces(on);
    },
    setOpponentKg(kg) {
      opponentKg = Number.isFinite(kg) && kg > 0 ? kg : 75;
      inner?.setOpponentKg(opponentKg);
    },
    dispose,
  };
}

/** Safe stand-in when the scene never loaded: every call resolves and disposal is a no-op. */
function noopHandle(): RollSceneHandle {
  return {
    set: () => Promise.resolve(),
    playBeat: () => Promise.resolve(),
    setShowForces: () => {},
    setOpponentKg: () => {},
    dispose: () => {},
  };
}
