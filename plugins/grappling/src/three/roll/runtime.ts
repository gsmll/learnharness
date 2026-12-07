/**
 * The roll scene: two humanoid figures, active ragdolls, beat playback, force arrows, control glows and a follow
 * camera. Loaded lazily by `index.ts`; three, the GLB loader and Rapier stay out of the initial plugin bundle.
 */
import * as THREE from "three";
import type { RollSceneHandle, RollSceneOptions } from "../../sim/api.ts";
import type { BeatResult, Force, MicroState, Side } from "../../sim/types.ts";
import type { FigurePose, Pose } from "../../rpg/types.ts";
import { resolvePose } from "../../rpg/poses/index.ts";
import { jointTriple, jointValue } from "../../rpg/poses/rig.ts";
import { applyView, cloneView, DEFAULT_AZ, DEFAULT_EL, fitView, MAX_DIST, MAX_EL, MIN_DIST, MIN_EL, viewFromHint, type ViewState } from "../camera.ts";
import { readTheme, Stage, type Theme } from "../stage.ts";
import type { RendererLike } from "../runtime.ts";
import { lerpPose, poseDistance, samplePath } from "../tween.ts";
import { disposeFighterModel, instantiateFighter, loadFighterModel, type Fighter, type FighterModel } from "./model.ts";
import { applyRetarget, buildRetargetModel, createSourceRig, retargetPose, type RetargetModel, type SourceRig } from "./retarget.ts";
import { createRagdoll, type BodyForce, type PhysicsTargets, type Ragdoll, type RagdollOptions } from "./physics.ts";
import { BONE_SEGMENT, partSegment, SEGMENTS, type SegmentKey } from "./segments.ts";
import { controlMarks, forceImpulse, partPosition, resolveSide, SIDE_COLOR, SIDE_CSS, type ForceImpulse, type PartAnchor } from "./forces.ts";
import { lockGrips, sharedContacts } from "./gripLock.ts";

const DEG = Math.PI / 180;
const LEARNER_KG = 66;
const DEFAULT_OPPONENT_KG = 75;
const BEAT_MS = 1800;

export interface RollRuntimeDeps {
  createRenderer?(canvas: HTMLCanvasElement): RendererLike;
  requestFrame?(cb: (now: number) => void): number;
  cancelFrame?(id: number): void;
  now?(): number;
  loadModel?(url: string): Promise<FighterModel>;
  createRagdoll?(options: RagdollOptions): Promise<Ragdoll | null>;
  modelUrl?: string;
  /** Tests set false to exercise the kinematic path without WASM. */
  physics?: boolean;
}

/** Everything a test needs to observe; not part of the public API. */
export interface RollInternals {
  renderer: RendererLike | null;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  ready: Promise<void>;
  step(now: number): void;
  disposed(): boolean;
  figures(): { you: Fighter | null; them: Fighter | null };
  ragdolls(): { you: Ragdoll | null; them: Ragdoll | null };
  currentPose(): Pose | null;
  currentSituation(): string | null;
  showForces(): boolean;
  view(): ViewState;
  error(): string | null;
  targets(): { you: PhysicsTargets; them: PhysicsTargets } | null;
}

interface PlayFigure {
  fighter: Fighter;
  retarget: RetargetModel;
  scale: number;
  ragdoll: Ragdoll | null;
}

interface TimedForce {
  force: Force;
  /** Normalized beat window, [0, 1]. */
  start: number;
  end: number;
}

interface Playback {
  keys: Pose[];
  t0: number;
  dur: number;
  beat: BeatResult;
  from: Pose;
  to: Pose;
  stateBefore: MicroState;
  stateAfter: MicroState;
  forces: TimedForce[];
  grips: ReturnType<typeof sharedContacts>;
  resolve: () => void;
}

interface DisplayForce {
  force: Force;
  impulse: ForceImpulse;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** `Promise.withResolvers` is ES2024; the plugin targets ES2023. */
function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}
const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a;
  d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return a + d * t;
};
/** Body-scale from mass; the model is ~1.81 m, the learner 1.75 m. */
const scaleFor = (kg: number) => clamp(Math.cbrt(kg / 70), 0.9, 1.18);

function modelUrlFromModule(): string {
  return new URL("./models/quaternius-fighter.glb", import.meta.url).href;
}

export function createRuntime(container: HTMLElement, opts: RollSceneOptions, deps: RollRuntimeDeps = {}): { handle: RollSceneHandle; internals: RollInternals } {
  const doc = container.ownerDocument;
  const win = doc.defaultView;
  const requestFrame = deps.requestFrame ?? ((cb: (now: number) => void) => requestAnimationFrame(cb));
  const cancelFrame = deps.cancelFrame ?? ((id: number) => cancelAnimationFrame(id));
  const now = deps.now ?? (() => performance.now());
  const loadModel = deps.loadModel ?? loadFighterModel;
  const makeRagdoll = deps.createRagdoll ?? createRagdoll;
  const modelUrl = deps.modelUrl ?? modelUrlFromModule();

  const wrap = doc.createElement("div");
  wrap.className = "gr-roll-scene";
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "application");
  wrap.setAttribute("aria-label", "3D roll scene");
  Object.assign(wrap.style, { position: "relative", width: "100%", height: "100%", minHeight: "260px", overflow: "hidden", outline: "none" });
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
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
  const view: ViewState = { target: new THREE.Vector3(0, 0.7, 0), az: DEFAULT_AZ, el: DEFAULT_EL, dist: 3.8 };
  let auto: ViewState = cloneView(view);
  let userOrbit = false;

  let disposed = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let last = 0;
  let showForces = opts.showForces === true;
  let opponentKg = opts.opponentKg ?? DEFAULT_OPPONENT_KG;
  const learnerKg = opts.learnerKg ?? LEARNER_KG;
  let source: SourceRig | null = null;
  let baseModel: FighterModel | null = null;
  let figYou: PlayFigure | null = null;
  let figThem: PlayFigure | null = null;
  // Physics ragdolls jitter and fling bodies in live use; kinematic tweening is the default until they are stable.
  let kinematic = deps.physics !== true;
  let ragdollsTried = false;
  let currentPose: Pose | null = null;
  let currentId: string | null = null;
  let state: MicroState | null = null;
  let staticForces: Force[] = [];
  let playback: Playback | null = null;
  let loadError: string | null = null;
  let lastTargets: { you: PhysicsTargets; them: PhysicsTargets } | null = null;
  let generation = 0;
  /** Monotonic command token: a stale set/playBeat continuation must never override a newer command. */
  let commandSeq = 0;
  const cleanups: Array<() => void> = [];

  // ---- overlays ------------------------------------------------------------------------------------------------
  const arrows = new ArrowLayer(doc);
  const glows = new GlowLayer();
  stage.scene.add(arrows.group, glows.group);

  function errorPanel(message: string): void {
    loadError = message;
    const panel = doc.createElement("div");
    panel.textContent = message;
    Object.assign(panel.style, { position: "absolute", inset: "0", display: "grid", placeItems: "center", padding: "16px", textAlign: "center", fontSize: "13px", opacity: "0.75", color: "var(--foreground, #e5e7eb)" });
    wrap.append(panel);
  }

  // ---- loading -------------------------------------------------------------------------------------------------
  const ready: Promise<void> = (async () => {
    try {
      const base = await loadModel(modelUrl);
      if (disposed) { disposeFighterModel(base); return; }
      baseModel = base;
      source = createSourceRig();
      const you = instantiateFighter(base, "you", { tint: theme.you });
      const them = instantiateFighter(base, "them", { tint: theme.them });
      figYou = { fighter: you, retarget: buildRetargetModel(you.model.scene, source), scale: scaleFor(learnerKg), ragdoll: null };
      figThem = { fighter: them, retarget: buildRetargetModel(them.model.scene, source), scale: scaleFor(opponentKg), ragdoll: null };
      stage.scene.add(you.group, them.group);
      // A first neutral pose so the figures are visible before the caller's first `set`.
      const neutral = resolvePose("stand.neutral", opts.userPoses).pose;
      applyPose(neutral);
      auto = autoView(neutral);
      view.target.copy(auto.target);
      view.az = auto.az; view.el = auto.el; view.dist = auto.dist;
      requestRender();
    } catch (error) {
      if (disposed) return;
      console.error("[grappling] roll figures failed to load", error);
      errorPanel("3D roll figures could not load. The text roll still works.");
    }
  })();

  // ---- pose application ----------------------------------------------------------------------------------------
  function applyFigure(fig: PlayFigure, pose: FigurePose): PhysicsTargets {
    const result = retargetPose(fig.retarget, source!, pose, fig.scale);
    applyRetarget(fig.retarget, result, fig.fighter.group);
    fig.fighter.group.updateMatrixWorld(true);
    const targets: PhysicsTargets = new Map();
    for (const def of SEGMENTS) {
      const bone = fig.retarget.bones.get(def.bone);
      if (!bone) continue;
      targets.set(def.key, {
        position: bone.getWorldPosition(new THREE.Vector3()),
        quaternion: bone.getWorldQuaternion(new THREE.Quaternion()),
      });
    }
    return targets;
  }

  function applyPose(pose: Pose): { you: PhysicsTargets; them: PhysicsTargets } | null {
    if (!figYou || !figThem) return null;
    const you = applyFigure(figYou, pose.you);
    const them = applyFigure(figThem, pose.them);
    lastTargets = { you, them };
    return { you, them };
  }

  function boneWorld(fig: PlayFigure, name: string): THREE.Vector3 | null {
    const bone = fig.retarget.bones.get(name);
    return bone ? bone.getWorldPosition(new THREE.Vector3()) : null;
  }

  // ---- ragdolls ------------------------------------------------------------------------------------------------
  async function ensureRagdolls(targets: { you: PhysicsTargets; them: PhysicsTargets }): Promise<void> {
    if (kinematic || ragdollsTried || !figYou || !figThem) return;
    ragdollsTried = true;
    const create = makeRagdoll;
    const [you, them] = await Promise.all([
      create({ side: "you", totalKg: learnerKg, scale: figYou.scale, targets: targets.you }),
      create({ side: "them", totalKg: opponentKg, scale: figThem.scale, targets: targets.them }),
    ]);
    if (disposed) { you?.dispose(); them?.dispose(); return; }
    if (!you || !them) {
      you?.dispose(); them?.dispose();
      kinematic = true;
      return;
    }
    figYou.ragdoll = you;
    figThem.ragdoll = them;
    you.teleport(targets.you);
    them.teleport(targets.them);
  }

  function syncFigureFromPhysics(fig: PlayFigure): void {
    if (!fig.ragdoll) return;
    const snap = fig.ragdoll.snapshot();
    const pelvis = snap.get("pelvis");
    if (!pelvis) return;
    const group = fig.fighter.group;
    group.matrix.compose(pelvis.position, pelvis.quaternion, new THREE.Vector3(fig.scale, fig.scale, fig.scale));
    group.matrix.multiply(fig.retarget.pelvisBind.clone().invert());
    group.matrixWorldNeedsUpdate = true;
    const world = new Map<string, THREE.Quaternion>();
    world.set("pelvis", pelvis.quaternion.clone());
    for (const name of fig.retarget.order) {
      if (name === "pelvis") continue;
      const frame = fig.retarget.frames.get(name);
      if (!frame || !frame.parent) continue;
      const pw = world.get(frame.parent);
      if (!pw) continue;
      const bone = fig.retarget.bones.get(name);
      if (!bone) continue;
      const seg = BONE_SEGMENT[name];
      const body = seg ? snap.get(seg) : undefined;
      if (body) {
        bone.quaternion.copy(pw.clone().invert().multiply(body.quaternion));
        world.set(name, body.quaternion.clone());
      } else {
        world.set(name, pw.clone().multiply(bone.quaternion));
      }
    }
    group.updateMatrixWorld(true);
  }

  // ---- forces and highlights -----------------------------------------------------------------------------------
  function pelvisOf(fig: PlayFigure): THREE.Vector3 {
    return fig.retarget.bones.get("pelvis")?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
  }

  function anchorFor(fig: PlayFigure, part: Force["from"], reference: THREE.Vector3): { position: THREE.Vector3; side: "l" | "r" } {
    const probe: PartAnchor = { position: new THREE.Vector3(), reference };
    const left = partPosition(part, "l", name => boneWorld(fig, name));
    const right = partPosition(part, "r", name => boneWorld(fig, name));
    probe.left = left;
    probe.right = right;
    const side = resolveSide(part, probe);
    return { position: side === "l" ? left : right, side };
  }

  function displayImpulse(force: Force): ForceImpulse | null {
    if (!figYou || !figThem) return null;
    const actor = force.by === "you" ? figYou : figThem;
    const other = force.by === "you" ? figThem : figYou;
    const ref = pelvisOf(other);
    const from = anchorFor(actor, force.from, ref);
    const on = anchorFor(other, force.on, pelvisOf(actor));
    const group = actor.fighter.group;
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
    const fromSeg = requireSegment(force.from, from.side);
    const onSeg = requireSegment(force.on, on.side);
    const impulse = forceImpulse(force, from.position, on.position, { from: fromSeg, on: onSeg }, facing);
    return impulse;
  }

  function forceLists(fig: PlayFigure, forces: readonly TimedForce[], u: number, scale = 1): BodyForce[] {
    const out: BodyForce[] = [];
    for (const timed of forces) {
      const env = envelopeAt(timed, u);
      if (env <= 0) continue;
      const impulse = displayImpulse(timed.force);
      if (!impulse) continue;
      const isActor = (timed.force.by === "you") === (fig.fighter.side === "you");
      out.push({
        segment: isActor ? impulse.from : impulse.on,
        point: isActor ? impulse.arrowFrom : impulse.arrowTo,
        force: isActor ? impulse.actorForce : impulse.targetForce,
        torque: isActor ? undefined : impulse.targetTorque,
        envelope: env * scale,
      });
    }
    return out;
  }

  function updateOverlays(forces: readonly DisplayForce[], stateNow: MicroState | null, time: number): void {
    if (!figYou || !figThem) return;
    arrows.update(forces, showForces);
    if (!stateNow) { glows.update([], time); return; }
    const marks: Array<{ position: THREE.Vector3; color: number; side: Side }> = [];
    for (const control of stateNow.controls) {
      const m = controlMarks(control);
      for (const part of m.target.parts) {
        const fig = m.target.side === "you" ? figYou : figThem;
        const a = anchorFor(fig, part, pelvisOf(m.target.side === "you" ? figThem : figYou));
        marks.push({ position: a.position, color: SIDE_COLOR[m.holder.side], side: m.target.side });
      }
    }
    glows.update(marks, time);
  }

  // ---- beat playback -------------------------------------------------------------------------------------------
  function timedForcesFor(beat: BeatResult): TimedForce[] {
    const out: TimedForce[] = beat.forces.map(force => ({ force, start: 0.08, end: 0.92 }));
    const youFailed = beat.you.result === "failed" || beat.you.result === "countered";
    const themFailed = beat.them.result === "failed" || beat.them.result === "countered";
    const themWon = beat.them.result === "success" || beat.them.result === "partial";
    const youWon = beat.you.result === "success" || beat.you.result === "partial";
    if (youFailed && themWon) {
      out.push({ force: { by: "them", from: "near-arm", on: "chest", dir: "push-away", magnitude: 0.8, label: "counter" }, start: 0.4, end: 0.72 });
    } else if (themFailed && youWon) {
      out.push({ force: { by: "you", from: "near-arm", on: "chest", dir: "push-away", magnitude: 0.8, label: "counter" }, start: 0.4, end: 0.72 });
    }
    return out;
  }

  function envelopeAt(timed: TimedForce, u: number): number {
    if (u < timed.start || u > timed.end) return 0;
    const t = (u - timed.start) / Math.max(1e-6, timed.end - timed.start);
    return Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), 0.8);
  }

  /** Push one figure's pelvis along a horizontal unit direction. */
  function shift(pose: Pose, side: Side, amount: number, ux: number, uz: number): Pose {
    const f = side === "you" ? pose.you : pose.them;
    return { ...pose, [side]: { ...f, position: [f.position[0] + ux * amount, f.position[1], f.position[2] + uz * amount] } } as Pose;
  }

  /** Anticipation: dip the actor's hips away from the target and coil the spine before the main motion. */
  function coil(pose: Pose, actor: Side, away: THREE.Vector3): Pose {
    const f = actor === "you" ? pose.you : pose.them;
    const torso = jointTriple(jointValue("torso", f.joints));
    const chest = jointTriple(jointValue("chest", f.joints));
    const joints = {
      ...f.joints,
      torso: [torso[0] + 4, torso[1], torso[2]] as [number, number, number],
      chest: [chest[0] + 3, chest[1], chest[2]] as [number, number, number],
    };
    const position = [f.position[0] + away.x * 0.05, Math.max(0.08, f.position[1] - 0.015), f.position[2] + away.z * 0.05] as [number, number, number];
    return { ...pose, [actor]: { ...f, position, joints } } as Pose;
  }

  /** A small overshoot past the target, then the target: a settle instead of a dead stop. */
  function settle(pose: Pose, actor: Side, forward: THREE.Vector3): Pose {
    const f = actor === "you" ? pose.you : pose.them;
    return { ...pose, [actor]: { ...f, position: [f.position[0] + forward.x * 0.03, f.position[1], f.position[2] + forward.z * 0.03] } } as Pose;
  }

  /** Insert anticipation, a visible counter for a failed attempt, and a settle after the main motion. */
  function beatKeys(from: Pose, to: Pose, via: Pose[], beat: BeatResult): Pose[] {
    const youFailed = beat.you.result === "failed" || beat.you.result === "countered";
    const themFailed = beat.them.result === "failed" || beat.them.result === "countered";
    const themWon = beat.them.result === "success" || beat.them.result === "partial";
    const youWon = beat.you.result === "success" || beat.you.result === "partial";
    const dx = to.them.position[0] - to.you.position[0];
    const dz = to.them.position[2] - to.you.position[2];
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len;
    const travel = new THREE.Vector3(ux, 0, uz);
    const reversed = new THREE.Vector3(-ux, 0, -uz);
    const youMove = Math.hypot(to.you.position[0] - from.you.position[0], to.you.position[2] - from.you.position[2]) + poseDistance(from.you, to.you) / 120;
    const themMove = Math.hypot(to.them.position[0] - from.them.position[0], to.them.position[2] - from.them.position[2]) + poseDistance(from.them, to.them) / 120;
    const actor: Side = youMove >= themMove ? "you" : "them";
    const keys: Pose[] = [from, coil(from, actor, reversed)];
    keys.push(...via);
    if (youFailed && themWon) {
      keys.push(shift(lerpPose(from, to, 0.66), "you", 0.11, ux, uz));
      keys.push(shift(lerpPose(from, to, 0.3), "you", -0.09, ux, uz));
    } else if (themFailed && youWon) {
      keys.push(shift(lerpPose(from, to, 0.66), "them", -0.11, ux, uz));
      keys.push(shift(lerpPose(from, to, 0.3), "them", 0.09, ux, uz));
    }
    keys.push(to, settle(to, actor, travel), to);
    return keys;
  }

  function playBeat(beat: BeatResult, o: { durationMs?: number; via?: string[] } = {}): Promise<void> {
    const { promise, resolve } = deferred<void>();
    const seq = ++commandSeq;
    void (async () => {
      await ready;
      if (disposed || seq !== commandSeq || !figYou || !figThem) return resolve();
      const from = currentPose ?? resolvePose(beat.fromSituation, opts.userPoses).pose;
      const to = resolvePose(beat.toSituation, opts.userPoses).pose;
      const fromId = currentPose?.id ?? beat.fromSituation;
      const grips = sharedContacts(fromId, to.id);
      const via = (o.via ?? []).map(id => resolvePose(id, opts.userPoses).pose);
      playback?.resolve();
      playback = null;
      const startTargets = applyPose(from)!;
      await ensureRagdolls(startTargets);
      if (disposed || seq !== commandSeq) return resolve();
      const keys = beatKeys(from, to, via, beat);
      const duration = o.durationMs ?? BEAT_MS;
      playback = {
        keys, t0: now(), dur: Math.max(1, duration), beat, from, to,
        stateBefore: beat.stateBefore, stateAfter: beat.stateAfter, forces: timedForcesFor(beat), grips, resolve,
      };
      currentId = beat.toSituation;
      state = beat.stateBefore;
      staticForces = [];
      auto = autoView(from);
      requestRender();
    })();
    return promise;
  }

  function set(situationId: string, nextState: MicroState, forces?: Force[]): Promise<void> {
    const { promise, resolve } = deferred<void>();
    const seq = ++commandSeq;
    void (async () => {
      await ready;
      if (disposed || seq !== commandSeq || !figYou || !figThem) return resolve();
      const pose = resolvePose(situationId, opts.userPoses).pose;
      playback?.resolve();
      playback = null;
      currentPose = pose;
      currentId = situationId;
      state = nextState;
      staticForces = forces ?? [];
      const targets = applyPose(pose)!;
      await ensureRagdolls(targets);
      if (disposed || seq !== commandSeq) return resolve();
      figYou.ragdoll?.teleport(targets.you);
      figThem.ragdoll?.teleport(targets.them);
      if (figYou.ragdoll && figThem.ragdoll) { syncFigureFromPhysics(figYou); syncFigureFromPhysics(figThem); }
      auto = autoView(pose);
      view.target.copy(auto.target);
      view.az = auto.az; view.el = auto.el; view.dist = auto.dist;
      requestRender();
      resolve();
    })();
    return promise;
  }

  // ---- camera --------------------------------------------------------------------------------------------------
  function samplePoints(): THREE.Vector3[] {
    const points: THREE.Vector3[] = [];
    if (!figYou || !figThem) return points;
    for (const fig of [figYou, figThem]) {
      for (const bone of fig.retarget.bones.values()) points.push(bone.getWorldPosition(new THREE.Vector3()));
      const head = fig.retarget.bones.get("Head");
      if (head) points.push(head.localToWorld(new THREE.Vector3(0, 0.14, 0)));
    }
    return points;
  }

  function autoView(pose: Pose): ViewState {
    const ground = pose.you.position[1] < 0.72 || pose.them.position[1] < 0.72;
    const dx = pose.them.position[0] - pose.you.position[0];
    const dz = pose.them.position[2] - pose.you.position[2];
    let az = DEFAULT_AZ;
    let el = ground ? 38 * DEG : 12 * DEG;
    if (Math.hypot(dx, dz) > 0.05) az = Math.atan2(dz, -dx);
    az += ground ? 30 * DEG : 16 * DEG;
    // Authored poses carry a camera hint; use its direction and let fitView choose the target/distance.
    if (pose.camera) {
      const hint = viewFromHint(pose.camera.position, pose.camera.target);
      az = hint.az;
      el = hint.el;
    }
    const points = samplePoints();
    if (points.length < 3) {
      return { target: new THREE.Vector3(0, ground ? 0.35 : 0.9, 0), az, el, dist: ground ? 2.4 : 3.6 };
    }
    const fitted = fitView(points, az, el, camera.fov, Math.max(0.4, camera.aspect));
    fitted.dist = clamp(fitted.dist * 1.24, MIN_DIST, MAX_DIST);
    fitted.target.y = Math.max(0.2, fitted.target.y);
    return fitted;
  }

  function updateCamera(dt: number): void {
    if (!figYou || !figThem) return;
    const center = pelvisOf(figYou).add(pelvisOf(figThem)).multiplyScalar(0.5);
    center.y = Math.max(0.18, center.y + 0.15);
    let desired: ViewState;
    if (userOrbit) {
      desired = cloneView(view);
      desired.target.lerp(center, 1);
    } else {
      const points = samplePoints();
      const fitted = points.length > 2 ? fitView(points, auto.az, auto.el, camera.fov, Math.max(0.4, camera.aspect)) : { ...auto, target: center };
      desired = { target: fitted.target, az: auto.az, el: auto.el, dist: clamp(fitted.dist * 1.18, MIN_DIST, MAX_DIST) };
    }
    const k = 1 - Math.exp(-dt / 0.2);
    view.target.lerp(desired.target, k);
    view.dist += (desired.dist - view.dist) * k;
    if (userOrbit) {
      view.el = clamp(view.el, MIN_EL, MAX_EL);
    } else {
      view.az = lerpAngle(view.az, desired.az, k);
      view.el += (desired.el - view.el) * k;
    }
    applyView(camera, view);
  }

  // ---- the frame loop ------------------------------------------------------------------------------------------
  function requestRender(): void {
    if (disposed || raf) return;
    raf = requestFrame(frame);
  }

  function frame(t: number): void {
    raf = 0;
    step(t);
    if (!disposed) requestRender();
  }

  function step(t: number): void {
    if (disposed) return;
    const dt = last === 0 ? 1 / 60 : clamp((t - last) / 1000, 0.001, 0.05);
    last = t;
    if (playback) {
      const u = clamp((t - playback.t0) / playback.dur, 0, 1);
      const pose = lockGrips(samplePath(playback.keys, u), playback.grips);
      applyPose(pose);
      state = u < 0.56 ? playback.stateBefore : playback.stateAfter;
      const timed = playback.forces;
      const impulses: DisplayForce[] = [];
      for (const f of timed) if (envelopeAt(f, u) > 0) {
        const imp = displayImpulse(f.force);
        if (imp) impulses.push({ force: f.force, impulse: imp });
      }
      if (figYou?.ragdoll && figThem?.ragdoll) {
        figYou.ragdoll.drive(targetsFor(figYou), forceLists(figYou, timed, u), dt);
        figThem.ragdoll.drive(targetsFor(figThem), forceLists(figThem, timed, u), dt);
        syncFigureFromPhysics(figYou);
        syncFigureFromPhysics(figThem);
      }
      updateOverlays(impulses, state, t / 1000);
      if (u >= 1) {
        const done = playback.resolve;
        currentPose = playback.to;
        state = playback.stateAfter;
        auto = autoView(playback.to);
        playback = null;
        done();
      }
    } else if (currentPose) {
      const targets = applyPose(currentPose);
      if (targets && figYou?.ragdoll && figThem?.ragdoll) {
        const timed: TimedForce[] = staticForces.map(force => ({ force, start: 0, end: 1 }));
        // Static intent forces are a readout of where he is pushing, not a full committed action: gentle lean only.
        figYou.ragdoll.drive(targets.you, forceLists(figYou, timed, 0.5, 0.35), dt);
        figThem.ragdoll.drive(targets.them, forceLists(figThem, timed, 0.5, 0.35), dt);
        syncFigureFromPhysics(figYou);
        syncFigureFromPhysics(figThem);
      }
      const impulses: DisplayForce[] = [];
      for (const force of staticForces) {
        const imp = displayImpulse(force);
        if (imp) impulses.push({ force, impulse: imp });
      }
      updateOverlays(impulses, state, t / 1000);
    }
    updateCamera(dt);
    renderer?.render(stage.scene, camera);
  }

  function targetsFor(fig: PlayFigure): PhysicsTargets {
    const targets: PhysicsTargets = new Map();
    for (const def of SEGMENTS) {
      const bone = fig.retarget.bones.get(def.bone);
      if (!bone) continue;
      targets.set(def.key, { position: bone.getWorldPosition(new THREE.Vector3()), quaternion: bone.getWorldQuaternion(new THREE.Quaternion()) });
    }
    return targets;
  }

  // ---- size ----------------------------------------------------------------------------------------------------
  function setOpponentKg(kg: number): void {
    if (!Number.isFinite(kg) || kg <= 0) return;
    if (Math.abs(kg - opponentKg) < 0.01) return;
    opponentKg = clamp(kg, 30, 250);
    if (!figThem) return;
    figThem.scale = scaleFor(opponentKg);
    const old = figThem.ragdoll;
    figThem.ragdoll = null;
    old?.dispose();
    // Rebuild at the current pose with the new size and mass.
    const gen = ++generation;
    void (async () => {
      await ready;
      if (disposed || gen !== generation || !figThem || !currentPose) return;
      const targets = applyPose(currentPose);
      if (!targets) return;
      if (kinematic || deps.physics === false) return;
      const them = await makeRagdoll({ side: "them", totalKg: opponentKg, scale: figThem.scale, targets: targets.them });
      if (disposed || gen !== generation || !figThem) { them?.dispose(); return; }
      if (!them) { kinematic = true; return; }
      figThem.ragdoll = them;
      them.teleport(targets.them);
      requestRender();
    })();
  }

  // ---- input ---------------------------------------------------------------------------------------------------
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
    el.addEventListener(type, fn as EventListener, options);
    cleanups.push(() => el.removeEventListener(type, fn as EventListener, options));
  };
  on(canvas, "pointerdown", e => {
    wrap.focus({ preventScroll: true });
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture?.(e.pointerId);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  on(canvas, "pointermove", e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) { view.dist = clamp(view.dist * (pinch / d), MIN_DIST, MAX_DIST); }
      pinch = d;
    } else if (e.buttons & 2 || e.buttons & 4 || e.shiftKey) {
      const scale = (2 * view.dist * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      view.target.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
      view.target.y = Math.max(0, view.target.y);
    } else {
      view.az -= dx * 0.007;
      view.el = clamp(view.el + dy * 0.007, MIN_EL, MAX_EL);
    }
    userOrbit = true;
    requestRender();
  });
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pinch = 0;
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  on(canvas, "pointerup", up);
  on(canvas, "pointercancel", up);
  on(canvas, "contextmenu", e => e.preventDefault());
  on(canvas, "wheel", e => {
    e.preventDefault();
    view.dist = clamp(view.dist * Math.exp(e.deltaY * 0.0015), MIN_DIST, MAX_DIST);
    userOrbit = true;
    requestRender();
  }, { passive: false });
  on(canvas, "dblclick", () => {
    userOrbit = false;
    if (currentPose) auto = autoView(currentPose);
  });

  // ---- observers -----------------------------------------------------------------------------------------------
  function resize(): void {
    const w = Math.max(1, Math.floor(wrap.clientWidth || container.clientWidth || 640));
    const h = Math.max(1, Math.floor(wrap.clientHeight || container.clientHeight || 380));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer?.setPixelRatio(Math.min(win?.devicePixelRatio ?? 1, 2));
    renderer?.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }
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
      if (figYou) setShellColor(figYou, theme.you);
      if (figThem) setShellColor(figThem, theme.them);
    });
    mo.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    cleanups.push(() => mo.disconnect());
  }
  function setShellColor(fig: PlayFigure, color: string): void {
    const material = fig.fighter.shell.material as THREE.MeshStandardMaterial;
    material.color.set(color);
  }
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  resize();
  applyView(camera, view);

  // ---- lifecycle -----------------------------------------------------------------------------------------------
  function dispose(): void {
    if (disposed) return;
    disposed = true;
    if (raf) cancelFrame(raf);
    raf = 0;
    playback?.resolve();
    playback = null;
    for (const c of cleanups) c();
    cleanups.length = 0;
    figYou?.ragdoll?.dispose();
    figThem?.ragdoll?.dispose();
    if (figYou) figYou.ragdoll = null;
    if (figThem) figThem.ragdoll = null;
    figYou?.fighter.dispose();
    figThem?.fighter.dispose();
    if (baseModel) disposeFighterModel(baseModel);
    baseModel = null;
    arrows.dispose();
    glows.dispose();
    stage.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss?.();
    wrap.remove();
  }
  opts.signal.addEventListener("abort", dispose, { once: true });
  if (opts.signal.aborted) dispose();

  const handle: RollSceneHandle = {
    set,
    playBeat,
    setShowForces(on) { showForces = on; },
    setOpponentKg,
    dispose,
  };

  return {
    handle,
    internals: {
      renderer, scene: stage.scene, camera, ready, step,
      disposed: () => disposed,
      figures: () => ({ you: figYou?.fighter ?? null, them: figThem?.fighter ?? null }),
      ragdolls: () => ({ you: figYou?.ragdoll ?? null, them: figThem?.ragdoll ?? null }),
      currentPose: () => currentPose,
      currentSituation: () => currentId,
      showForces: () => showForces,
      view: () => view,
      error: () => loadError,
      targets: () => lastTargets,
    },
  };
}

// ---- renderer-side helpers -------------------------------------------------------------------------------------

/** Solid force arrows + billboard labels, pooled and reused. */
class ArrowLayer {
  readonly group = new THREE.Group();
  private readonly arrows: ForceArrow[] = [];
  private readonly labels: THREE.Sprite[] = [];
  private readonly cache = new Map<string, THREE.CanvasTexture>();
  private readonly textures: THREE.CanvasTexture[] = [];
  private readonly doc: Document;
  private readonly shaftGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
  private readonly headGeometry = new THREE.ConeGeometry(1, 1, 10, 1);

  constructor(doc: Document) {
    this.doc = doc;
    this.group.name = "roll.forces";
    this.group.renderOrder = 5;
  }

  update(forces: readonly DisplayForce[], visible: boolean): void {
    this.group.visible = visible;
    if (!visible) return;
    let count = 0;
    for (const { force, impulse } of forces) {
      const dir = impulse.arrowTo.clone().sub(impulse.arrowFrom);
      const distance = dir.length();
      if (distance < 0.02) continue;
      dir.normalize();
      const arrow = this.arrowAt(count);
      arrow.set(impulse.arrowFrom, dir, distance, SIDE_COLOR[force.by], impulse.strength);
      arrow.group.visible = true;
      const label = this.labelAt(count);
      label.visible = true;
      label.position.copy(impulse.arrowFrom).addScaledVector(dir, Math.min(distance * 0.55, 0.42)).add(new THREE.Vector3(0, 0.11 + (count % 3) * 0.05, 0));
      const texture = this.textureFor(`${force.by}:${force.label}`, force.label, SIDE_CSS[force.by]);
      if (label.material.map !== texture) {
        label.material.map = texture;
        label.material.needsUpdate = true;
      }
      count++;
    }
    for (let i = count; i < this.arrows.length; i++) this.arrows[i]!.group.visible = false;
    for (let i = count; i < this.labels.length; i++) this.labels[i]!.visible = false;
  }

  private arrowAt(i: number): ForceArrow {
    let arrow = this.arrows[i];
    if (!arrow) {
      arrow = new ForceArrow(this.shaftGeometry, this.headGeometry);
      this.arrows.push(arrow);
      this.group.add(arrow.group);
    }
    return arrow;
  }

  private labelAt(i: number): THREE.Sprite {
    let sprite = this.labels[i];
    if (!sprite) {
      const material = new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
      sprite = new THREE.Sprite(material);
      // Screen-space labels: constant readable size in the live roll and the review replay alike.
      sprite.scale.set(0.16, 0.04, 1);
      sprite.renderOrder = 8;
      this.labels.push(sprite);
      this.group.add(sprite);
    }
    return sprite;
  }

  private textureFor(key: string, text: string, css: string): THREE.CanvasTexture {
    const existing = this.cache.get(key);
    if (existing) return existing;
    const canvas = this.doc.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    // Fit the authored label inside the 512 px atlas: shrink the font instead of clipping mid-word.
    let fontSize = 46;
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    let textWidth = ctx.measureText(text).width;
    if (textWidth > 470) {
      fontSize = Math.max(18, Math.floor((46 * 470) / textWidth));
      ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
      textWidth = ctx.measureText(text).width;
    }
    const boxWidth = Math.min(504, Math.max(120, textWidth + 44));
    ctx.fillStyle = "rgba(10,14,20,0.88)";
    ctx.beginPath();
    ctx.roundRect(256 - boxWidth / 2, 22, boxWidth, 84, 18);
    ctx.fill();
    ctx.strokeStyle = css;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#f5f7fb";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.cache.set(key, texture);
    this.textures.push(texture);
    return texture;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const arrow of this.arrows) arrow.dispose();
    for (const label of this.labels) label.material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.shaftGeometry.dispose();
    this.headGeometry.dispose();
    this.cache.clear();
    this.arrows.length = 0;
    this.labels.length = 0;
  }
}

/** One solid shaft + cone, oriented from the applying part toward the target part. */
class ForceArrow {
  readonly group = new THREE.Group();
  private readonly shaftMaterial = new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.95 });
  private readonly headMaterial = new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.95 });
  private readonly shaft: THREE.Mesh;
  private readonly head: THREE.Mesh;

  constructor(shaftGeometry: THREE.BufferGeometry, headGeometry: THREE.BufferGeometry) {
    this.shaft = new THREE.Mesh(shaftGeometry, this.shaftMaterial);
    this.head = new THREE.Mesh(headGeometry, this.headMaterial);
    this.shaft.renderOrder = 6;
    this.head.renderOrder = 6;
    this.group.add(this.shaft, this.head);
    this.group.visible = false;
  }

  set(from: THREE.Vector3, dir: THREE.Vector3, distance: number, color: number, strength: number): void {
    const length = clamp(0.16 + (strength / 190) * 0.55, 0.2, Math.min(distance, 0.9));
    const headLength = Math.min(0.14, length * 0.3);
    const shaftLength = Math.max(0.02, length - headLength);
    const radius = 0.013 + (strength / 190) * 0.01;
    this.shaftMaterial.color.setHex(color);
    this.headMaterial.color.setHex(color);
    this.shaft.scale.set(radius, shaftLength, radius);
    this.head.scale.set(radius * 3.8, headLength, radius * 3.8);
    this.group.position.copy(from);
    this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    // The shaft and head are placed along the group's local +y.
    this.shaft.position.set(0, shaftLength / 2, 0);
    this.head.position.set(0, length - headLength / 2, 0);
  }

  dispose(): void {
    this.shaftMaterial.dispose();
    this.headMaterial.dispose();
    this.group.removeFromParent();
  }
}

interface GlowMark { position: THREE.Vector3; color: number; side: Side }

/** Small pulsing spheres on the controlled body parts. */
class GlowLayer {
  readonly group = new THREE.Group();
  private readonly glows: THREE.Mesh[] = [];
  private readonly geometry = new THREE.SphereGeometry(0.026, 12, 8);

  constructor() {
    this.group.name = "roll.controls";
    this.group.renderOrder = 4;
  }

  update(marks: readonly GlowMark[], time: number): void {
    let i = 0;
    for (const mark of marks) {
      const mesh = this.glowAt(i);
      mesh.visible = true;
      mesh.position.copy(mark.position);
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.color.setHex(mark.color);
      const pulse = 1 + Math.sin(time * 5 + i) * 0.16;
      mesh.scale.setScalar(pulse);
      i++;
    }
    for (; i < this.glows.length; i++) this.glows[i]!.visible = false;
  }

  private glowAt(i: number): THREE.Mesh {
    let mesh = this.glows[i];
    if (!mesh) {
      const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
      mesh = new THREE.Mesh(this.geometry, material);
      mesh.renderOrder = 5;
      this.glows.push(mesh);
      this.group.add(mesh);
    }
    return mesh;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const glow of this.glows) (glow.material as THREE.Material).dispose();
    this.geometry.dispose();
    this.glows.length = 0;
  }
}

function requireSegment(part: Force["from"], side: "l" | "r"): SegmentKey {
  return partSegment(part, side);
}
