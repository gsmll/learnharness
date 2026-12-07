/** Joint manipulation for the pose editor: world-space rotation with anatomical clamping, swing, twist and CCD IK. */
import * as THREE from "three";
import { JOINT_BY_NAME, clampJoint, type JointName, type Vec3 } from "../rpg/poses/rig.ts";
import type { Figure } from "./figure.ts";
import { jointQuaternion, quaternionToJoint } from "./skeleton.ts";

const DEG = Math.PI / 180;
const _p = new THREE.Quaternion();
const _w = new THREE.Quaternion();
const _n = new THREE.Quaternion();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

/** Hands and feet: dragging them solves the limb with IK instead of rotating one joint. */
export const END_EFFECTORS: Partial<Record<JointName, { chain: JointName[] }>> = {
  l_wrist: { chain: ["l_elbow", "l_arm"] },
  r_wrist: { chain: ["r_elbow", "r_arm"] },
  l_ankle: { chain: ["l_knee", "l_leg"] },
  r_ankle: { chain: ["r_knee", "r_leg"] },
};

/** The point a joint's drag moves: another joint's origin or a point in some joint's frame. */
const TIPS: Record<JointName, { joint: JointName; local: Vec3 }> = {
  torso: { joint: "neck", local: [0, 0, 0] },
  chest: { joint: "neck", local: [0, 0, 0] },
  neck: { joint: "head", local: [0, 0.2, 0] },
  head: { joint: "head", local: [0, 0.2, 0] },
  l_arm: { joint: "l_elbow", local: [0, 0, 0] }, r_arm: { joint: "r_elbow", local: [0, 0, 0] },
  l_elbow: { joint: "l_wrist", local: [0, 0, 0] }, r_elbow: { joint: "r_wrist", local: [0, 0, 0] },
  l_wrist: { joint: "l_wrist", local: [0, -0.15, 0] }, r_wrist: { joint: "r_wrist", local: [0, -0.15, 0] },
  l_leg: { joint: "l_knee", local: [0, 0, 0] }, r_leg: { joint: "r_knee", local: [0, 0, 0] },
  l_knee: { joint: "l_ankle", local: [0, 0, 0] }, r_knee: { joint: "r_ankle", local: [0, 0, 0] },
  l_ankle: { joint: "l_ankle", local: [0, -0.05, 0.22] }, r_ankle: { joint: "r_ankle", local: [0, -0.05, 0.22] },
};

export function tipWorld(fig: Figure, joint: JointName, out = new THREE.Vector3()): THREE.Vector3 {
  const t = TIPS[joint];
  fig.skeleton.root.updateMatrixWorld(true);
  return out.set(...t.local).applyMatrix4(fig.skeleton.joints[t.joint].matrixWorld);
}

/** Swing-twist angle of `q` about the local X axis (a hinge). */
function hingeAngle(q: THREE.Quaternion): number {
  let a = 2 * Math.atan2(q.x, q.w);
  if (a > Math.PI) a -= 2 * Math.PI;
  if (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Natural joint value for a new local rotation, clamped to the joint's limits. */
function clampedLocal(name: JointName, local: THREE.Quaternion): THREE.Quaternion {
  const def = JOINT_BY_NAME[name];
  const raw: Vec3 | number = def.kind === "hinge" ? def.signs[0] * hingeAngle(local) / DEG : quaternionToJoint(name, local);
  return jointQuaternion(name, clampJoint(name, raw), _n);
}

/** Rotate a joint by a world-space rotation, then clamp to its limits. Returns true if the joint changed. */
export function applyWorldDelta(fig: Figure, name: JointName, delta: THREE.Quaternion): boolean {
  const g = fig.skeleton.joints[name];
  g.parent!.updateWorldMatrix(true, false);
  g.parent!.getWorldQuaternion(_p);
  _w.copy(_p).multiply(g.quaternion);
  const local = _p.clone().invert().multiply(delta).multiply(_w);
  const before = g.quaternion.clone();
  g.quaternion.copy(clampedLocal(name, local));
  fig.skeleton.root.updateMatrixWorld(true);
  return before.angleTo(g.quaternion) > 1e-5;
}

/** Rotation taking direction v1 to v2 about a joint; hinges only turn about their own axis. */
function deltaFor(fig: Figure, name: JointName, v1: THREE.Vector3, v2: THREE.Vector3): THREE.Quaternion {
  if (JOINT_BY_NAME[name].kind !== "hinge") return new THREE.Quaternion().setFromUnitVectors(v1.clone().normalize(), v2.clone().normalize());
  const g = fig.skeleton.joints[name];
  g.getWorldQuaternion(_w);
  const axis = _a.set(1, 0, 0).applyQuaternion(_w);
  const p1 = v1.clone().addScaledVector(axis, -v1.dot(axis));
  const p2 = v2.clone().addScaledVector(axis, -v2.dot(axis));
  if (p1.lengthSq() < 1e-8 || p2.lengthSq() < 1e-8) return new THREE.Quaternion();
  const angle = Math.atan2(axis.dot(_b.crossVectors(p1, p2)), p1.dot(p2));
  return new THREE.Quaternion().setFromAxisAngle(axis.clone(), angle);
}

/** Swing one joint so its tip heads toward `target`. */
export function swing(fig: Figure, name: JointName, target: THREE.Vector3): boolean {
  const j = fig.skeleton.joints[name].getWorldPosition(new THREE.Vector3());
  const v1 = tipWorld(fig, name).sub(j);
  const v2 = target.clone().sub(j);
  if (v1.lengthSq() < 1e-8 || v2.lengthSq() < 1e-8) return false;
  return applyWorldDelta(fig, name, deltaFor(fig, name, v1, v2));
}

/** Rotate about the bone axis (the joint's local y) by `angle` radians. */
export function twist(fig: Figure, name: JointName, angle: number): boolean {
  const g = fig.skeleton.joints[name];
  g.updateWorldMatrix(true, false);
  const axis = _c.set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(_w));
  return applyWorldDelta(fig, name, new THREE.Quaternion().setFromAxisAngle(axis.clone(), angle));
}

/** Cyclic coordinate descent over `chain` (nearest the effector first). Returns the remaining distance to the target. */
export function ccd(fig: Figure, effector: JointName, target: THREE.Vector3, iterations = 16): number {
  const chain = END_EFFECTORS[effector]?.chain ?? [];
  const e = new THREE.Vector3();
  for (let i = 0; i < iterations; i++) {
    for (const name of chain) {
      fig.skeleton.root.updateMatrixWorld(true);
      const j = fig.skeleton.joints[name].getWorldPosition(new THREE.Vector3());
      fig.skeleton.joints[effector].getWorldPosition(e);
      const v1 = e.clone().sub(j), v2 = target.clone().sub(j);
      if (v1.lengthSq() < 1e-8 || v2.lengthSq() < 1e-8) continue;
      applyWorldDelta(fig, name, deltaFor(fig, name, v1, v2));
    }
    fig.skeleton.root.updateMatrixWorld(true);
    fig.skeleton.joints[effector].getWorldPosition(e);
    if (e.distanceTo(target) < 0.004) break;
  }
  return fig.skeleton.joints[effector].getWorldPosition(e).distanceTo(target);
}
