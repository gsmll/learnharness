/** Loads the optional 3D roll scene (`src/three/roll/index.ts`) and falls back to a calm placeholder. */
import type { MountRollScene, RollSceneHandle } from "../../sim/api.ts";
import type { BeatResult, Force, MicroState } from "../../sim/types.ts";
import type { Pose } from "../../rpg/types.ts";
import { h } from "../dom.ts";

interface RollSceneModule {
  mountRollScene: MountRollScene;
}
interface RollSceneOptions {
  showForces: boolean;
  userPoses: Record<string, Pose>;
  opponentKg: number;
}

let loading: Promise<RollSceneModule | null> | undefined;
function loadRollScene(): Promise<RollSceneModule | null> {
  loading ??= (async () => {
    try {
      // The scene is an optional module built in parallel; a build without it still works.
      // @ts-ignore optional until src/three/roll/index.ts exists
      const m = (await import("../../three/roll/index.ts")) as Partial<RollSceneModule>;
      return typeof m.mountRollScene === "function" ? (m as RollSceneModule) : null;
    } catch { return null; }
  })();
  return loading;
}

export interface RollScene {
  live: boolean;
  set(situationId: string, state: MicroState, forces?: Force[]): Promise<void>;
  playBeat(beat: BeatResult, opts?: { durationMs?: number; via?: string[] }): Promise<void>;
  setShowForces(on: boolean): void;
  setOpponentKg(kg: number): void;
  dispose(): void;
}

function placeholder(note: string): HTMLElement {
  const el = h("div", { class: "gr-roll-scene-fallback" });
  el.innerHTML = '<svg viewBox="0 0 240 140" aria-hidden="true">'
    + '<ellipse cx="120" cy="122" rx="86" ry="10"/>'
    + '<circle cx="86" cy="52" r="13"/><path d="M86 65v30m-20-16l20 10 20-10m-20 16l-12 26m12-26l14 26"/>'
    + '<circle cx="158" cy="64" r="13" class="gr-fig-them"/><path class="gr-fig-them" d="M158 77v26m-18-14l18 8 18-8m-18 14l-11 22m11-22l12 22"/>'
    + '</svg>';
  el.append(h("p", { class: "gr-muted", text: note }));
  return el;
}

/** Never throws: without the 3D module a placeholder holds the space. */
export async function mountRollSceneHost(container: HTMLElement, signal: AbortSignal, opts: RollSceneOptions): Promise<RollScene> {
  const inert: RollScene = {
    live: false,
    set: async () => undefined,
    playBeat: async () => undefined,
    setShowForces: () => undefined,
    setOpponentKg: () => undefined,
    dispose: () => undefined,
  };
  const sceneModule = await loadRollScene();
  if (signal.aborted) return inert;
  if (!sceneModule) {
    container.replaceChildren(placeholder("The 3D roll scene is not part of this build yet. The roll still plays beat by beat."));
    return inert;
  }
  let handle: RollSceneHandle;
  try {
    handle = sceneModule.mountRollScene(container, { signal, showForces: opts.showForces, userPoses: opts.userPoses, opponentKg: opts.opponentKg });
  } catch (error) {
    container.replaceChildren(placeholder(`The roll scene could not start (${error instanceof Error ? error.message : String(error)}).`));
    return inert;
  }
  signal.addEventListener("abort", () => { try { handle.dispose(); } catch { /* best effort */ } }, { once: true });
  return {
    live: true,
    set: (situationId, state, forces) => handle.set(situationId, state, forces),
    playBeat: (beat, playOpts) => handle.playBeat(beat, playOpts),
    setShowForces: on => handle.setShowForces(on),
    setOpponentKg: kg => handle.setOpponentKg(kg),
    dispose: () => handle.dispose(),
  };
}
