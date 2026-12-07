import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { POSES } from "../src/rpg/poses/index.ts";
import { DEFAULT_JOINTS, JOINT_BY_NAME, JOINT_NAMES, clampJoint, jointTriple, jointValue, mirrorJoint, withinLimits, type Vec3 } from "../src/rpg/poses/rig.ts";
import { jointQuaternion, quaternionToJoint, quaternionToRoot, rootQuaternion } from "../src/three/skeleton.ts";
import { easeInOutCubic, lerpFigure, lerpPose, poseDistance, samplePath } from "../src/three/tween.ts";
import { fitView, viewFromHint, applyView } from "../src/three/camera.ts";
import type { FigurePose } from "../src/rpg/types.ts";

const near = (a: number, b: number, eps = 0.05) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

function fig(partial: Partial<FigurePose> = {}): FigurePose {
  return { position: [0, 1, 0], rotation: [0, 0, 0], joints: {}, ...partial };
}

test("easing is monotonic with exact endpoints and symmetric midpoint", () => {
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(1), 1);
  near(easeInOutCubic(0.5), 0.5, 1e-9);
  let prev = -1;
  for (let i = 0; i <= 100; i++) { const v = easeInOutCubic(i / 100); assert.ok(v >= prev); prev = v; }
  assert.equal(easeInOutCubic(-3), 0);
  assert.equal(easeInOutCubic(7), 1);
});

test("lerpFigure returns the endpoints exactly and blends positions and hinges linearly", () => {
  const a = fig({ position: [0, 1, 0], joints: { l_elbow: 20 } });
  const b = fig({ position: [2, 0.2, -4], joints: { l_elbow: 100 } });
  assert.equal(lerpFigure(a, b, 0), a);
  assert.equal(lerpFigure(a, b, 1), b);
  const mid = lerpFigure(a, b, 0.5);
  assert.deepEqual(mid.position.map(n => Math.round(n * 1000) / 1000), [1, 0.6, -2]);
  near(mid.joints.l_elbow as number, 60, 1e-9);
});

test("ball joints interpolate by rotation, not by raw angles (slerp)", () => {
  // Swing the left arm 0 → 90 degrees forward: the midpoint is a 45 degree forward raise.
  const a = fig({ joints: { l_arm: [0, 0, 0] } });
  const b = fig({ joints: { l_arm: [90, 0, 0] } });
  const mid = lerpFigure(a, b, 0.5).joints.l_arm as Vec3;
  near(mid[0], 45);
  near(mid[1], 0);
  // The angle between orientations at t = 0.5 is exactly half the full angle.
  const qa = jointQuaternion("l_arm", [0, 0, 0]), qb = jointQuaternion("l_arm", [90, 30, 20]);
  const qm = jointQuaternion("l_arm", lerpFigure(fig({ joints: { l_arm: [0, 0, 0] } }), fig({ joints: { l_arm: [90, 30, 20] } }), 0.5).joints.l_arm as Vec3);
  near(qa.angleTo(qm), qa.angleTo(qb) / 2, 0.01);
});

test("root rotation slerps through the short way", () => {
  const a = fig({ rotation: [0, 170, 0] });
  const b = fig({ rotation: [0, -170, 0] });
  const mid = lerpFigure(a, b, 0.5);
  // Halfway between +170 and -170 yaw is 180, not 0.
  near(Math.abs(mid.rotation[1]), 180, 0.5);
});

test("samplePath hits every keyframe in order and eases only over the whole path", () => {
  const key = (x: number) => ({ id: `k${x}`, you: fig({ position: [x, 1, 0] }), them: fig(), source: "seed" as const });
  const keys = [key(0), key(1), key(2)];
  assert.equal(samplePath(keys, 0).you.position[0], 0);
  assert.equal(samplePath(keys, 1).you.position[0], 2);
  near(samplePath(keys, 0.5).you.position[0], 1, 1e-9);
  assert.equal(samplePath([keys[0]!], 0.7), keys[0]);
  let prev = -1;
  for (let i = 0; i <= 50; i++) { const x = samplePath(keys, i / 50).you.position[0]; assert.ok(x >= prev - 1e-12); prev = x; }
});

test("lerpPose blends both figures and keeps the target's id", () => {
  const a = POSES["stand.neutral"]!, b = POSES["mount.top"]!;
  const p = lerpPose(a, b, 0.4);
  assert.equal(p.id, "mount.top");
  assert.ok(p.you.position[1] < a.you.position[1] && p.you.position[1] > b.you.position[1] - 1);
  assert.equal(lerpPose(a, b, 1).you, b.you);
});

test("poseDistance is the largest joint change", () => {
  near(poseDistance(fig({ joints: { l_elbow: 10 } }), fig({ joints: { l_elbow: 70 } })), 60, 1e-9);
  assert.equal(poseDistance(POSES["closed.bottom"]!.you, POSES["closed.bottom"]!.you), 0);
});

test("joint values round-trip through rotations for every joint", () => {
  for (const name of JOINT_NAMES) {
    const def = JOINT_BY_NAME[name];
    const v: Vec3 | number = def.kind === "hinge" ? 77 : [def.max[0] * 0.5, def.max[1] * 0.4, def.min[2] * 0.3];
    const back = quaternionToJoint(name, jointQuaternion(name, v));
    const a = jointTriple(v), b = jointTriple(back);
    for (let i = 0; i < 3; i++) near(a[i]!, b[i]!, 0.01);
  }
});

test("root rotation round-trips", () => {
  for (const r of [[0, 0, 0], [-90, 180, 0], [90, 35, -10], [-125, 0, 0]] as Vec3[]) {
    const back = quaternionToRoot(rootQuaternion(r));
    const q1 = rootQuaternion(r), q2 = rootQuaternion(back);
    near(q1.angleTo(q2), 0, 1e-6);
  }
});

test("joint limits clamp each axis and leave in-range values alone", () => {
  const e = JOINT_BY_NAME.l_elbow;
  assert.equal(clampJoint("l_elbow", 400), e.max[0]);
  assert.equal(clampJoint("l_elbow", -90), e.min[0]);
  assert.equal(clampJoint("l_elbow", 60), 60);
  const knee = clampJoint("r_knee", 999);
  assert.equal(knee, JOINT_BY_NAME.r_knee.max[0]);
  const arm = clampJoint("l_arm", [999, -999, 500]) as Vec3;
  assert.deepEqual(arm, [JOINT_BY_NAME.l_arm.max[0], JOINT_BY_NAME.l_arm.min[1], JOINT_BY_NAME.l_arm.max[2]]);
  assert.deepEqual(clampJoint("head", [10, 5, -5]), [10, 5, -5]);
  assert.ok(withinLimits("l_elbow", 60));
  assert.ok(!withinLimits("l_elbow", 200));
  assert.ok(!withinLimits("torso", [0, 80, 0]));
  assert.deepEqual(clampJoint("neck", [Number.NaN, 0, 0]), [0, 0, 0]);
});

test("defaults apply to unset joints and mirrored joints map to the other side", () => {
  assert.deepEqual(jointValue("l_arm", undefined), DEFAULT_JOINTS.l_arm);
  assert.equal(jointValue("r_knee", {}), DEFAULT_JOINTS.r_knee);
  assert.deepEqual(jointValue("l_arm", { l_arm: [1, 2, 3] }), [1, 2, 3]);
  assert.equal(jointValue("l_elbow", { l_elbow: [40, 0, 0] }), 40);
  assert.equal(mirrorJoint("l_wrist"), "r_wrist");
  assert.equal(mirrorJoint("chest"), "chest");
});

test("camera helpers: hint round-trip and fitting keeps every point in frame", () => {
  const v = viewFromHint([3, 2, 0], [0, 0.5, 0]);
  near(v.az * 180 / Math.PI, 90, 1e-6);
  const pts = [new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1.8, 1), new THREE.Vector3(0.5, 0.2, 1.4)];
  const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 50);
  const fit = fitView(pts, Math.PI / 3, 0.3, 35, 16 / 9);
  applyView(cam, fit);
  for (const p of pts) {
    const ndc = p.clone().project(cam);
    assert.ok(Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1, `${ndc.x},${ndc.y}`);
  }
});
