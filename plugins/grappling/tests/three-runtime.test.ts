import { test, mock } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createRuntime, type RendererLike, type RuntimeDeps, type RuntimeInternals } from "../src/three/runtime.ts";
import { Figure } from "../src/three/figure.ts";
import { swing, twist, ccd } from "../src/three/ik.ts";
import { applyFigurePose, readFigurePose } from "../src/three/skeleton.ts";
import { JOINT_NAMES, withinLimits, type JointName, type Vec3 } from "../src/rpg/poses/rig.ts";
import { POSES } from "../src/rpg/poses/index.ts";
import type { Pose } from "../src/rpg/types.ts";

// ---- minimal DOM fakes: enough for the runtime, no browser ---------------------------------------------------

class FakeEl {
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  children: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Array<(e: unknown) => void>>();
  className = "";
  tabIndex = 0;
  textContent = "";
  title = "";
  type = "";
  disabled = false;
  clientWidth = 640;
  clientHeight = 360;
  constructor(readonly ownerDocument: FakeDoc, readonly tag: string) {}
  append(...nodes: FakeEl[]): void { for (const n of nodes) { n.parent = this; this.children.push(n); } }
  remove(): void { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null; }
  setAttribute(): void {}
  focus(): void {}
  addEventListener(type: string, fn: (e: unknown) => void): void { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  removeEventListener(type: string, fn: (e: unknown) => void): void { this.listeners.set(type, (this.listeners.get(type) ?? []).filter(f => f !== fn)); }
  listenerCount(): number { let n = 0; for (const l of this.listeners.values()) n += l.length; return n; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360, x: 0, y: 0 }; }
  setPointerCapture(): void {}
  releasePointerCapture(): void {}
  hasPointerCapture(): boolean { return false; }
  fire(type: string, e: unknown): void { for (const f of this.listeners.get(type) ?? []) f(e); }
  find(pred: (el: FakeEl) => boolean): FakeEl | null {
    if (pred(this)) return this;
    for (const c of this.children) { const f = c.find(pred); if (f) return f; }
    return null;
  }
}
class FakeDoc {
  defaultView = null;
  documentElement = Object.assign(new FakeEl(this, "html"), { classList: { contains: (c: string) => c === "dark" } });
  createElement(tag: string): FakeEl { return new FakeEl(this, tag); }
}

function mockRenderer() {
  const calls = { render: 0, dispose: 0, forceContextLoss: 0, setSize: [] as Array<[number, number]> };
  const renderer: RendererLike = {
    setPixelRatio() {},
    setSize(w, h) { calls.setSize.push([w, h]); },
    render() { calls.render++; },
    dispose() { calls.dispose++; },
    forceContextLoss() { calls.forceContextLoss++; },
    shadowMap: { enabled: false, type: THREE.PCFSoftShadowMap },
  };
  return { renderer, calls };
}

function setup(opts: { editable?: boolean; userPoses?: Record<string, Pose>; onPoseEdited?(p: Pose): void } = {}, depsExtra: Partial<RuntimeDeps> = {}) {
  const doc = new FakeDoc();
  const container = doc.createElement("div");
  const { renderer, calls } = mockRenderer();
  const ac = new AbortController();
  let t = 0;
  const frames: Array<(now: number) => void> = [];
  const deps: RuntimeDeps = {
    createRenderer: () => renderer,
    requestFrame: cb => frames.push(cb),
    cancelFrame: () => {},
    now: () => t,
    // Node has no browser/DOM for the GLB loader: exercise the mannequin fallback explicitly unless overridden.
    realistic: false,
    ...depsExtra,
  };
  const rt = createRuntime(container as unknown as HTMLElement, { signal: ac.signal, ...opts }, deps);
  return { doc, container, calls, ac, rt, frames, tick: (to: number) => { t = to; rt.internals.step(to); } };
}

/** Collect every geometry and material under the scene and count their `dispose` events. */
function trackDisposal(scene: THREE.Scene) {
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.geometry) resources.add(m.geometry);
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) resources.add(mat);
  });
  const disposed = new Set<unknown>();
  for (const r of resources) (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener("dispose", () => disposed.add(r));
  return { resources, disposed };
}

test("mounting builds two figures and a canvas, and sizes the renderer", () => {
  const { container, rt, calls } = setup();
  assert.equal(container.children.length, 1);
  assert.ok(container.children[0]!.find(e => e.tag === "canvas"));
  assert.deepEqual(calls.setSize.at(-1), [640, 360]);
  assert.ok(rt.internals.figures.you.meshes.length > 10);
  assert.equal(rt.internals.renderer, calls ? rt.internals.renderer : null);
  rt.handle.dispose();
});

test("dispose releases every GPU resource, the renderer and the DOM, and is idempotent", () => {
  const { container, calls, rt } = setup({ editable: true });
  const { resources, disposed } = trackDisposal(rt.internals.scene);
  assert.ok(resources.size > 20);
  const canvasEl = container.children[0]!;
  rt.handle.dispose();
  assert.equal(calls.dispose, 1);
  assert.equal(calls.forceContextLoss, 1);
  assert.equal(container.children.length, 0);
  assert.equal(rt.internals.disposed(), true);
  const missing = [...resources].filter(r => !disposed.has(r));
  assert.equal(missing.length, 0, `${missing.length} resource(s) never disposed`);
  assert.equal(rt.internals.scene.children.length, 0);
  // Event listeners are removed from the canvas.
  assert.equal(canvasEl.find(e => e.tag === "canvas")!.listenerCount(), 0);
  rt.handle.dispose();
  assert.equal(calls.dispose, 1);
});

test("aborting the signal disposes the scene", () => {
  const { ac, rt, calls, container } = setup();
  ac.abort();
  assert.equal(rt.internals.disposed(), true);
  assert.equal(calls.dispose, 1);
  assert.equal(container.children.length, 0);
});

test("an already aborted signal never leaves anything mounted", () => {
  const doc = new FakeDoc();
  const container = doc.createElement("div");
  const { renderer, calls } = mockRenderer();
  const ac = new AbortController();
  ac.abort();
  const rt = createRuntime(container as unknown as HTMLElement, { signal: ac.signal }, { createRenderer: () => renderer, requestFrame: () => 0, cancelFrame() {}, realistic: false });
  assert.equal(rt.internals.disposed(), true);
  assert.equal(container.children.length, 0);
  assert.equal(calls.dispose, 1);
});

test("a failed realistic-model load keeps the mannequin visible as the fallback", async () => {
  const { rt } = setup({}, { realistic: true, loadModel: async () => { throw new Error("no model in this test"); } });
  for (let i = 0; i < 20 && rt.internals.realistic() === "loading"; i++) await new Promise(resolve => setTimeout(resolve, 1));
  assert.equal(rt.internals.realistic(), "failed");
  assert.equal(rt.internals.fighters(), null);
  assert.ok(rt.internals.figures.you.meshes.every(mesh => mesh.visible), "mannequin meshes stay visible");
  rt.handle.dispose();
});

test("show without animation applies the resolved pose at once; unknown ids fall back", async () => {
  const { rt } = setup();
  await rt.handle.show("sit.mount.top.settled", { animate: false });
  const cp = rt.handle.currentPose()!;
  assert.equal(cp.id, "sit.mount.top.settled");
  assert.equal(cp.source, "seed");
  assert.deepEqual(cp.you.position, POSES["mount.top"]!.you.position);
  await rt.handle.show("zzz.unknown", { animate: false });
  assert.deepEqual(rt.handle.currentPose()!.you.position, POSES["stand.neutral"]!.you.position);
  rt.handle.dispose();
  assert.equal(rt.handle.currentPose(), null);
});

test("user pose overrides win over the library", async () => {
  const custom: Pose = { ...POSES["mount.top"]!, id: "sit.mount.top.settled", you: { ...POSES["mount.top"]!.you, position: [0.9, 0.5, 0.1] }, source: "user" };
  const { rt } = setup({ userPoses: { "sit.mount.top.settled": custom } });
  await rt.handle.show("sit.mount.top.settled", { animate: false });
  assert.deepEqual(rt.handle.currentPose()!.you.position, [0.9, 0.5, 0.1]);
  rt.handle.dispose();
});

test("an animated show tweens through via keyframes and resolves at the end", async () => {
  const { rt, tick } = setup();
  await rt.handle.show("stand.neutral", { animate: false });
  const start = POSES["stand.neutral"]!.you.position;
  const p = rt.handle.show("mount.top", { via: ["kf.double-leg.1"], durationMs: 1000 });
  let settled = false;
  void p.then(() => { settled = true; });
  tick(0);
  tick(300);
  const mid = readFigurePose(rt.internals.figures.you.skeleton).position;
  assert.notDeepEqual(mid, start);
  assert.notDeepEqual(mid, POSES["mount.top"]!.you.position);
  await Promise.resolve();
  assert.equal(settled, false);
  tick(1200);
  await p;
  assert.equal(settled, true);
  assert.deepEqual(readFigurePose(rt.internals.figures.you.skeleton).position, POSES["mount.top"]!.you.position);
  rt.handle.dispose();
});

test("a new show interrupts a running tween and resolves the old promise", async () => {
  const { rt, tick } = setup();
  await rt.handle.show("stand.neutral", { animate: false });
  const first = rt.handle.show("mount.top", { durationMs: 5000 });
  tick(10);
  const second = rt.handle.show("closed.bottom", { animate: false });
  await Promise.all([first, second]);
  assert.equal(rt.handle.currentPose()!.id, "closed.bottom");
  rt.handle.dispose();
});

// ---- editing --------------------------------------------------------------------------------------------------

function pointerAt(rt: { internals: RuntimeInternals }, world: THREE.Vector3, extra: Partial<PointerEvent> = {}): PointerEvent {
  rt.internals.camera.updateMatrixWorld(true);
  const ndc = world.clone().project(rt.internals.camera);
  return { clientX: (ndc.x * 0.5 + 0.5) * 640, clientY: (-ndc.y * 0.5 + 0.5) * 360, button: 0, pointerId: 1, altKey: false, shiftKey: false, ...extra } as PointerEvent;
}

/** Look at the opponent's back from +z at pelvis height so the pelvis is the first thing a ray from the camera meets. */
function lookFromBehind(rt: { internals: RuntimeInternals }, tick: (to: number) => void): THREE.Vector3 {
  const view = rt.internals.view();
  view.az = 0;
  view.el = 0.02;
  tick(1);
  rt.internals.figures.them.skeleton.root.updateMatrixWorld(true);
  return rt.internals.figures.them.skeleton.root.localToWorld(new THREE.Vector3(0, -0.02, 0));
}

test("dragging the pelvis moves a figure; Undo, Redo and Reset restore it; the edit is reported after the debounce", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const edits: Pose[] = [];
    const { rt, tick, container } = setup({ editable: true, onPoseEdited: p => edits.push(p) });
    await rt.handle.show("stand.neutral", { animate: false });
    const pelvis = lookFromBehind(rt, tick);
    const { editor, figures } = rt.internals;
    const fig = figures.them;
    const before = fig.skeleton.root.position.clone();
    assert.equal(editor.pointerDown(pointerAt(rt, pelvis)), true);
    assert.equal(editor.selected?.joint, "pelvis");
    const target = pelvis.clone().add(new THREE.Vector3(0.4, 0, 0));
    editor.pointerMove(pointerAt(rt, target));
    const moved = fig.skeleton.root.position.clone();
    assert.ok(moved.distanceTo(before) > 0.1, `moved ${moved.distanceTo(before)}`);
    assert.equal(edits.length, 0, "debounced");
    editor.pointerUp(pointerAt(rt, target));
    mock.timers.tick(450);
    assert.equal(edits.length, 1);
    assert.equal(edits[0]!.id, "stand.neutral");
    assert.equal(edits[0]!.source, "user");
    assert.deepEqual(edits[0]!.them.position, [moved.x, moved.y, moved.z].map(n => Math.round(n * 1000) / 1000));
    const press = (label: string) => container.find(e => e.tag === "button" && e.textContent === label)!.fire("click", {});
    press("Undo");
    assert.ok(fig.skeleton.root.position.distanceTo(before) < 1e-3, "undo");
    press("Redo");
    assert.ok(fig.skeleton.root.position.distanceTo(moved) < 1e-3, "redo");
    press("Reset");
    assert.ok(fig.skeleton.root.position.distanceTo(before) < 1e-3, "reset");
    mock.timers.tick(450);
    assert.ok(edits.length >= 2);
    rt.handle.dispose();
  } finally {
    mock.timers.reset();
  }
});

test("dragging a hand solves the limb with IK and keeps it inside the joint limits", async () => {
  const { rt, tick } = setup({ editable: true });
  await rt.handle.show("stand.neutral", { animate: false });
  tick(1);
  const { editor, figures } = rt.internals;
  const fig = figures.you;
  const hand = fig.skeleton.joints.l_wrist.localToWorld(new THREE.Vector3(0, -0.06, 0));
  assert.equal(editor.pointerDown(pointerAt(rt, hand)), true);
  assert.equal(editor.selected?.joint, "l_wrist");
  const wristBefore = fig.skeleton.joints.l_wrist.getWorldPosition(new THREE.Vector3());
  editor.pointerMove(pointerAt(rt, hand.clone().add(new THREE.Vector3(0, 0.2, 0.05))));
  const wristAfter = fig.skeleton.joints.l_wrist.getWorldPosition(new THREE.Vector3());
  assert.ok(wristAfter.y - wristBefore.y > 0.05, `wrist rose ${wristAfter.y - wristBefore.y}`);
  editor.pointerUp(pointerAt(rt, hand));
  assert.deepEqual(allWithinLimits(fig), []);
  rt.handle.dispose();
});

test("the yaw knob turns a figure about the vertical axis", async () => {
  const { rt, tick } = setup({ editable: true });
  await rt.handle.show("stand.neutral", { animate: false });
  const pelvis = lookFromBehind(rt, tick);
  const { editor, figures } = rt.internals;
  assert.equal(editor.pointerDown(pointerAt(rt, pelvis)), true);
  editor.pointerUp(pointerAt(rt, pelvis));
  const root = figures.them.skeleton.root;
  const startYaw = new THREE.Euler().setFromQuaternion(root.quaternion, "YXZ").y;
  const knob = new THREE.Vector3(root.position.x + Math.sin(startYaw) * 0.52, 0.012, root.position.z + Math.cos(startYaw) * 0.52);
  rt.internals.view().el = 1.45;
  rt.internals.view().az = 0;
  tick(2);
  assert.equal(editor.pointerDown(pointerAt(rt, knob)), true, "knob picked");
  editor.pointerMove(pointerAt(rt, new THREE.Vector3(root.position.x + 0.52, 0.012, root.position.z)));
  const yaw = new THREE.Euler().setFromQuaternion(root.quaternion, "YXZ").y;
  assert.ok(Math.abs(yaw - startYaw) > 0.3, `yaw changed by ${yaw - startYaw}`);
  rt.handle.dispose();
});

test("setEditable toggles the toolbar and clears the selection", async () => {
  const { rt, container } = setup();
  assert.equal(container.find(e => e.tag === "button"), null);
  rt.handle.setEditable(true);
  assert.ok(container.find(e => e.tag === "button"));
  rt.handle.setEditable(false);
  assert.equal(container.find(e => e.tag === "button"), null);
  assert.equal(rt.internals.editor.selected, null);
  rt.handle.dispose();
});

test("a read-only scene ignores pointer presses on bodies", async () => {
  const { rt, tick } = setup({ editable: false });
  await rt.handle.show("stand.neutral", { animate: false });
  tick(0);
  const p = rt.internals.figures.them.skeleton.root.localToWorld(new THREE.Vector3(0, 0, 0));
  assert.equal(rt.internals.editor.pointerDown(pointerAt(rt, p)), false);
  rt.handle.dispose();
});

// ---- joint manipulation ------------------------------------------------------------------------------------------

function standingFigure(): Figure {
  const f = new Figure("you", "#3366ff");
  applyFigurePose(f.skeleton, POSES["stand.neutral"]!.you);
  return f;
}
function allWithinLimits(f: Figure): string[] {
  const fp = readFigurePose(f.skeleton);
  return JOINT_NAMES.filter(n => !withinLimits(n, fp.joints[n] as Vec3 | number, 1.5));
}

test("swinging or twisting a joint never leaves its anatomical limits", () => {
  const f = standingFigure();
  const targets = [new THREE.Vector3(0, 3, 0), new THREE.Vector3(0, -3, 0), new THREE.Vector3(3, 1, -3), new THREE.Vector3(-2, 0.3, 4), new THREE.Vector3(0, 1, -5)];
  for (const name of ["l_elbow", "r_knee", "neck", "l_arm", "r_leg", "torso", "head", "l_ankle"] as JointName[]) {
    for (const t of targets) { swing(f, name, t); assert.deepEqual(allWithinLimits(f), [], `${name} → ${t.toArray()}`); }
    for (const a of [3, -3, 8, -8]) { twist(f, name, a); assert.deepEqual(allWithinLimits(f), [], `twist ${name} ${a}`); }
  }
  f.dispose();
});

test("an elbow is a hinge: swinging it cannot twist or hyperextend the forearm", () => {
  const f = standingFigure();
  swing(f, "l_elbow", new THREE.Vector3(5, 1, -4));
  const v = readFigurePose(f.skeleton).joints.l_elbow;
  assert.equal(typeof v, "number");
  assert.ok((v as number) >= -5 && (v as number) <= 152);
  f.dispose();
});

test("CCD moves a hand toward a reachable target and stops at full reach for an unreachable one", () => {
  const f = standingFigure();
  f.skeleton.root.updateMatrixWorld(true);
  const wrist = f.skeleton.joints.l_wrist;
  const start = wrist.getWorldPosition(new THREE.Vector3());
  const reachable = start.clone().add(new THREE.Vector3(0.08, 0.08, 0.08));
  const rest = ccd(f, "l_wrist", reachable);
  assert.ok(rest < 0.05, `residual ${rest}`);
  assert.deepEqual(allWithinLimits(f), []);
  const far = new THREE.Vector3(4, 1, 4);
  const shoulder = f.skeleton.joints.l_arm.getWorldPosition(new THREE.Vector3());
  const rest2 = ccd(f, "l_wrist", far);
  assert.ok(rest2 > 2, "cannot reach 5 m away");
  const reach = wrist.getWorldPosition(new THREE.Vector3()).distanceTo(shoulder);
  assert.ok(reach < 0.7, `arm length ${reach}`);
  assert.deepEqual(allWithinLimits(f), []);
  f.dispose();
});

test("figure disposal releases its own geometry and materials", () => {
  const f = new Figure("them", "#ff8800");
  const scene = new THREE.Scene();
  scene.add(f.group);
  const { resources, disposed } = trackDisposal(scene);
  f.dispose();
  assert.equal([...resources].filter(r => !disposed.has(r)).length, 0);
  assert.equal(f.group.parent, null);
});
