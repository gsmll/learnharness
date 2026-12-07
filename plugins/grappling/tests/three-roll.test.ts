import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { BONE_MAP, MAPPED_JOINTS, applyRetarget, buildRetargetModel, createSourceRig, retargetPose, retargetedBoneDirection, sourceBoneDirection, type RetargetModel, type SourceRig } from "../src/three/roll/retarget.ts";

import { resolvePose } from "../src/rpg/poses/index.ts";
import { POSES } from "../src/rpg/poses/index.ts";
import { BODY_PARTS, CONTROL_KINDS, type Control, type MicroState } from "../src/sim/types.ts";
import { CONTROL_MARKS, controlMarks, forceImpulse, FORCE_NEWTONS, resolveSide } from "../src/three/roll/forces.ts";
import { SEGMENTS, partSegment as segmentForPart } from "../src/three/roll/segments.ts";
import { createRuntime, type RollRuntimeDeps } from "../src/three/roll/runtime.ts";
import { prepareModel, type FighterModel } from "../src/three/roll/model.ts";

// ---- a synthetic humanoid that mirrors the real GLB's bone names and T-pose axes ------------------------------

const X_TO_Y = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
const X_TO_NEG_Y = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
const Y_TO_NEG_Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const X_TO_NEG_X = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));

interface BoneSpec { name: string; parent: string | null; pos: [number, number, number]; quat?: THREE.Quaternion }

function boneSpecs(): BoneSpec[] {
  const specs: BoneSpec[] = [
    { name: "root", parent: null, pos: [0, 0, 0] },
    { name: "pelvis", parent: "root", pos: [0, 0.95, 0] },
    { name: "spine_01", parent: "pelvis", pos: [0, 0.12, 0] },
    { name: "spine_02", parent: "spine_01", pos: [0, 0.10, 0] },
    { name: "spine_03", parent: "spine_02", pos: [0, 0.13, 0] },
    { name: "neck_01", parent: "spine_03", pos: [0, 0.21, 0] },
    { name: "Head", parent: "neck_01", pos: [0, 0.08, 0] },
    { name: "clavicle_l", parent: "spine_03", pos: [0.03, 0.17, 0.06] },
    { name: "upperarm_l", parent: "clavicle_l", pos: [0.18, 0, 0], quat: X_TO_Y },
    { name: "lowerarm_l", parent: "upperarm_l", pos: [0.25, 0, 0] },
    { name: "hand_l", parent: "lowerarm_l", pos: [0.24, 0, 0] },
    { name: "clavicle_r", parent: "spine_03", pos: [-0.03, 0.17, 0.06] },
    { name: "upperarm_r", parent: "clavicle_r", pos: [-0.18, 0, 0], quat: X_TO_NEG_X },
    { name: "lowerarm_r", parent: "upperarm_r", pos: [-0.25, 0, 0] },
    { name: "hand_r", parent: "lowerarm_r", pos: [-0.24, 0, 0] },
    { name: "thigh_l", parent: "pelvis", pos: [0.11, -0.02, 0], quat: Y_TO_NEG_Y },
    { name: "calf_l", parent: "thigh_l", pos: [0, 0.43, 0] },
    { name: "foot_l", parent: "calf_l", pos: [0, 0.46, 0] },
    { name: "thigh_r", parent: "pelvis", pos: [-0.11, -0.02, 0], quat: Y_TO_NEG_Y },
    { name: "calf_r", parent: "thigh_r", pos: [0, 0.43, 0] },
    { name: "foot_r", parent: "calf_r", pos: [0, 0.46, 0] },
  ];
  return specs;
}

interface SyntheticModel { scene: THREE.Group; wrapper: THREE.Group; skeleton: THREE.Skeleton; model: FighterModel }

function syntheticModel(): SyntheticModel {
  const scene = new THREE.Group();
  scene.name = "synthetic-figure";
  const bones = new Map<string, THREE.Bone>();
  for (const spec of boneSpecs()) {
    const bone = new THREE.Bone();
    bone.name = spec.name;
    bone.position.set(...spec.pos);
    if (spec.quat) bone.quaternion.copy(spec.quat);
    if (spec.parent) bones.get(spec.parent)!.add(bone);
    else scene.add(bone);
    bones.set(spec.name, bone);
  }
  const order = [...bones.values()];
  const skeleton = new THREE.Skeleton(order);
  // One small patch of skin in the shirt region, enough for the shell cutter.
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-0.1, 1.05, 0.08, 0.1, 1.05, 0.08, 0, 1.25, 0.08], 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setIndex([0, 1, 2]);
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial());
  mesh.bind(skeleton);
  scene.add(mesh);
  const wrapper = new THREE.Group();
  wrapper.add(scene);
  scene.updateMatrixWorld(true);
  const model = prepareModel(scene);
  return { scene, wrapper, skeleton, model };
}

function applyToWrapper(sm: SyntheticModel, model: RetargetModel, pose: Parameters<typeof retargetPose>[2], scale = 1) {
  const result = retargetPose(model, createSourceRig(), pose, scale);
  applyRetarget(model, result, sm.wrapper);
  sm.wrapper.updateMatrixWorld(true);
  return result;
}

// ---- retarget math -------------------------------------------------------------------------------------------

test("the bone map covers every joint exactly once and every bone exists", () => {
  assert.equal(MAPPED_JOINTS.length, 16);
  assert.equal(new Set(Object.values(BONE_MAP)).size, 16);
  for (const joint of MAPPED_JOINTS) assert.ok(BONE_MAP[joint].length > 0);
  const sm = syntheticModel();
  for (const joint of MAPPED_JOINTS) assert.ok(sm.model.bones.get(BONE_MAP[joint]), `missing ${BONE_MAP[joint]}`);
});

test("retargeted bone directions match the source rig for standing, guard, pin and back poses", () => {
  const source = createSourceRig();
  for (const id of ["stand.neutral", "closed.bottom", "side.top", "mount.top", "back.seatbelt.top"].filter(id => POSES[id])) {
    const sm = syntheticModel();
    const model = buildRetargetModel(sm.scene, source);
    const pose = POSES[id]!;
    for (const side of ["you", "them"] as const) {
      const result = retargetPose(model, source, pose[side], 1);
      for (const joint of MAPPED_JOINTS) {
        const expected = sourceBoneDirection(source.skeleton, joint);
        const actual = retargetedBoneDirection(result, joint);
        assert.ok(actual.distanceTo(expected) < 1e-4, `${id} ${side} ${joint} direction ${actual.toArray()} vs ${expected.toArray()}`);
      }
    }
  }
});

test("the pelvis lands at the pose position and the figure scale is applied", () => {
  const source = createSourceRig();
  const sm = syntheticModel();
  const model = buildRetargetModel(sm.scene, source);
  const pose = POSES["stand.neutral"]!;
  const one = applyToWrapper(sm, model, pose.you, 1);
  const pelvis = sm.model.bones.get("pelvis")!;
  const head = sm.model.bones.get("Head")!;
  const firstHead = head.getWorldPosition(new THREE.Vector3()).sub(pelvis.getWorldPosition(new THREE.Vector3())).length();
  assert.ok(firstHead > 0.2);
  const big = applyToWrapper(sm, model, pose.you, 1.1);
  const scaledHead = head.getWorldPosition(new THREE.Vector3()).sub(pelvis.getWorldPosition(new THREE.Vector3())).length();
  assert.ok(scaledHead > firstHead * 1.09);
  assert.ok(big.pelvisPosition.distanceTo(new THREE.Vector3(...pose.you.position)) < 1e-6);
  // The group matrix carries the 1.1 uniform scale on its three basis columns.
  assert.ok(Math.abs(big.group.elements[0]! - 1.1) < 0.02);
  assert.ok(Math.abs(one.group.elements[0]! - 1) < 0.02);
});

test("pose resolution: user override, exact, position, hub, fallback", () => {
  const user = { ...POSES["mount.top"]!, id: "sit.mount.top.armbar", source: "user" as const };
  assert.equal(resolvePose("sit.mount.top.armbar", { "sit.mount.top.armbar": user }).kind, "user");
  assert.equal(resolvePose("mount.top").kind, "exact");
  assert.equal(resolvePose("sit.closed.bottom.posture-broken").kind, "position");
  assert.equal(resolvePose("sit.closed.mystery.slug").kind, "hub");
  assert.equal(resolvePose("nowhere.at.all").kind, "fallback");
});

// ---- forces ----------------------------------------------------------------------------------------------------

const AT = new THREE.Vector3(0, 1, 0);
const ON = new THREE.Vector3(0, 1, 1);

test("force directions and magnitudes map to physical impulses", () => {
  const segments = { from: "hand_l" as const, on: "chest" as const };
  const push = forceImpulse({ by: "you", from: "near-wrist", on: "chest", dir: "push-away", magnitude: 0.5, label: "frame" }, AT, ON, segments);
  const half = FORCE_NEWTONS * 0.5;
  assert.ok(push.targetForce.z > half * 0.95 && push.targetForce.z <= half * 1.01, `push ${push.targetForce.z}`);
  assert.ok(push.actorForce.z < -half * 0.25 && push.actorForce.z > -half * 0.35);
  const pull = forceImpulse({ by: "you", from: "near-wrist", on: "chest", dir: "pull-in", magnitude: 0.5, label: "grip" }, AT, ON, segments);
  assert.ok(pull.targetForce.z < -half * 0.95);
  const down = forceImpulse({ by: "them", from: "chest", on: "chest", dir: "drive-down", magnitude: 0.7, label: "pressure" }, AT, ON, segments);
  assert.ok(down.targetForce.y < -FORCE_NEWTONS * 0.65 && Math.abs(down.targetForce.z) < 1e-9);
  const lift = forceImpulse({ by: "them", from: "near-arm", on: "near-arm", dir: "lift", magnitude: 0.4, label: "lift" }, AT, ON, segments);
  assert.ok(lift.targetForce.y > FORCE_NEWTONS * 0.35);
  const twist = forceImpulse({ by: "you", from: "near-wrist", on: "neck", dir: "twist", magnitude: 0.8, label: "collar" }, AT, ON, segments);
  assert.ok(twist.targetTorque.y > FORCE_NEWTONS * 0.8 * 0.12);
  const squeeze = forceImpulse({ by: "you", from: "near-arm", on: "chest", dir: "squeeze", magnitude: 0.5, label: "squeeze" }, AT, ON, segments);
  assert.ok(squeeze.targetForce.z < 0 && squeeze.actorForce.z > 0);
  const pry = forceImpulse({ by: "you", from: "near-arm", on: "chest", dir: "pry-open", magnitude: 0.5, label: "pry" }, AT, ON, segments);
  assert.ok(pry.targetForce.z > 0 && pry.actorForce.z < 0);
  assert.ok(push.arrowFrom.distanceTo(AT) < 1e-9 && push.arrowTo.distanceTo(ON) < 1e-9);
  assert.equal(push.strength, half);
});

test("near/far resolve to the limb closest to the reference", () => {
  const left = new THREE.Vector3(0.4, 0, 0);
  const right = new THREE.Vector3(-0.4, 0, 0);
  const ref = new THREE.Vector3(0.35, 0, 0);
  assert.equal(resolveSide("near-wrist", { position: left, left, right, reference: ref }), "l");
  assert.equal(resolveSide("far-wrist", { position: left, left, right, reference: ref }), "r");
  const refRight = new THREE.Vector3(-0.35, 0, 0);
  assert.equal(resolveSide("near-wrist", { position: left, left, right, reference: refRight }), "r");
  assert.equal(resolveSide("chest", { position: left, left, right, reference: refRight }), "l");
});

test("every control kind has anatomical marks with valid body parts", () => {
  assert.deepEqual(Object.keys(CONTROL_MARKS).sort(), [...CONTROL_KINDS].sort());
  for (const kind of CONTROL_KINDS) {
    const mark = CONTROL_MARKS[kind];
    assert.ok(mark.holder.length > 0, kind);
    assert.ok(mark.target.length > 0, kind);
    for (const part of [...mark.holder, ...mark.target]) assert.ok(BODY_PARTS.includes(part), `${kind}: ${part}`);
  }
  const control: Control = { by: "you", kind: "closed-guard", quality: 3 };
  const marks = controlMarks(control);
  assert.equal(marks.holder.side, "you");
  assert.equal(marks.target.side, "them");
  assert.deepEqual(marks.target.parts, ["hips", "chest"]);
});

test("body parts map to physical segments and every segment has a bone", () => {
  for (const part of BODY_PARTS) {
    const seg = segmentForPart(part, "r");
    assert.ok(SEGMENTS.some(s => s.key === seg), `${part} → ${seg}`);
  }
  assert.equal(segmentForPart("near-wrist", "r"), "hand_r");
  assert.equal(segmentForPart("chest", "l"), "chest");
  for (const def of SEGMENTS) assert.ok(def.bone.length > 0);
});

// ---- runtime: kinematic playback and lifecycle ---------------------------------------------------------------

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
  getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360, x: 0, y: 0 }; }
  setPointerCapture(): void {}
  releasePointerCapture(): void {}
  hasPointerCapture(): boolean { return false; }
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
  return {
    calls,
    renderer: {
      setPixelRatio() {},
      setSize(w: number, h: number) { calls.setSize.push([w, h]); },
      render() { calls.render++; },
      dispose() { calls.dispose++; },
      forceContextLoss() { calls.forceContextLoss++; },
      shadowMap: { enabled: false, type: THREE.PCFSoftShadowMap },
    },
  };
}

function testState(): MicroState {
  const body = () => ({ posture: 0.7, base: 0.7, square: 0.7, pressure: 0.5, mobility: 0.6, fatigue: 0.1, head: "inside" as const });
  return { controls: [{ by: "you", kind: "closed-guard", quality: 2 }], you: body(), them: body() };
}

function setupRuntime(extra: Partial<RollRuntimeDeps> = {}) {
  const doc = new FakeDoc();
  const container = doc.createElement("div");
  const { renderer, calls } = mockRenderer();
  const ac = new AbortController();
  let t = 0;
  const sm = syntheticModel();
  const deps: RollRuntimeDeps = {
    createRenderer: () => renderer,
    requestFrame: () => 0,
    cancelFrame: () => {},
    now: () => t,
    loadModel: async () => sm.model,
    physics: false,
    ...extra,
  };
  const rt = createRuntime(container as unknown as HTMLElement, { signal: ac.signal, showForces: true }, deps);
  return { doc, container, calls, ac, rt, sm, setNow: (v: number) => { t = v; } };
}

test("mounting loads figures and set resolves the situation pose", async () => {
  const { rt, container } = setupRuntime();
  await rt.internals.ready;
  assert.ok(container.find(e => e.tag === "canvas"));
  await rt.handle.set("stand.neutral", testState());
  assert.equal(rt.internals.currentSituation(), "stand.neutral");
  assert.equal(rt.internals.currentPose()?.id, "stand.neutral");
  assert.equal(rt.internals.figures().you !== null, true);
  rt.handle.dispose();
});

test("playBeat interpolates from the current pose to the target and resolves", async () => {
  const { rt, setNow } = setupRuntime();
  await rt.internals.ready;
  await rt.handle.set("mount.top", testState());
  const beat = {
    index: 1, t: 2.5,
    you: { choice: { kind: "option" as const, id: "x" }, name: "Armbar", tag: "armbar", result: "failed" as const },
    them: { name: "Bump", tag: "bump", result: "success" as const, intent: "bumps you" },
    fromSituation: "mount.top", toSituation: "mount.bottom",
    stateBefore: testState(), stateAfter: testState(),
    forces: [{ by: "you" as const, from: "far-wrist" as const, on: "near-arm" as const, dir: "pull-in" as const, magnitude: 0.6, label: "grip" }],
    reasons: [], score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
  };
  setNow(0);
  const p = rt.handle.playBeat(beat, { durationMs: 1000, via: [] });
  let done = false;
  void p.then(() => { done = true; });
  await new Promise(resolve => setTimeout(resolve, 0));
  rt.internals.step(50);
  await Promise.resolve();
  assert.equal(done, false);
  const mid = rt.internals.currentPose()?.id;
  assert.equal(mid, "mount.top");
  setNow(1000);
  rt.internals.step(1000);
  await p;
  assert.equal(done, true);
  assert.equal(rt.internals.currentPose()?.id, "mount.bottom");
  rt.handle.dispose();
});

test("showForces toggles and opponent weight can change without throwing", async () => {
  const { rt } = setupRuntime();
  await rt.internals.ready;
  await rt.handle.set("closed.bottom", testState());
  rt.handle.setShowForces(false);
  assert.equal(rt.internals.showForces(), false);
  rt.handle.setShowForces(true);
  assert.equal(rt.internals.showForces(), true);
  rt.handle.setOpponentKg(96);
  await rt.handle.set("mount.top", testState());
  assert.equal(rt.internals.currentPose()?.id, "mount.top");
  rt.handle.dispose();
});

test("dispose releases the renderer, DOM and physics and is idempotent", async () => {
  let ragdolls = 0;
  let disposed = 0;
  const { rt, container, calls } = setupRuntime({
    physics: true,
    createRagdoll: async options => {
      ragdolls++;
      const targets = options.targets;
      return {
        kind: "rapier" as const,
        snapshot: () => targets,
        drive: () => {},
        teleport: () => {},
        dispose: () => { disposed++; },
        counts: () => ({ bodies: 16, joints: 15 }),
      };
    },
  });
  await rt.internals.ready;
  await rt.handle.set("stand.neutral", testState());
  assert.equal(ragdolls, 2);
  rt.handle.dispose();
  assert.equal(calls.dispose, 1);
  assert.equal(calls.forceContextLoss, 1);
  assert.equal(disposed, 2);
  assert.equal(rt.internals.disposed(), true);
  assert.equal(container.children.length, 0);
  rt.handle.dispose();
  assert.equal(calls.dispose, 1);
});

test("aborting the signal disposes the scene", async () => {
  const { rt, ac, calls, container } = setupRuntime();
  await rt.internals.ready;
  ac.abort();
  assert.equal(rt.internals.disposed(), true);
  assert.equal(calls.dispose, 1);
  assert.equal(container.children.length, 0);
});
