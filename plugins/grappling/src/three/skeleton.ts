/** The figure's joint hierarchy as three.js groups, plus conversion between pose data and rotations. No meshes, no renderer. */
import * as THREE from "three";
import type { FigurePose } from "../rpg/types.ts";
import { BALL_ORDER, JOINT_BY_NAME, JOINT_DEFS, ROOT_ROTATION_ORDER, jointTriple, jointValue, type JointName, type Vec3 } from "../rpg/poses/rig.ts";

const DEG = Math.PI / 180;
const _euler = new THREE.Euler();

export interface Skeleton {
  /** Pelvis centre. Its children are the joints below. */
  root: THREE.Group;
  joints: Record<JointName, THREE.Group>;
}

export function createSkeleton(): Skeleton {
  const root = new THREE.Group();
  root.name = "pelvis";
  const joints = {} as Record<JointName, THREE.Group>;
  for (const def of JOINT_DEFS) {
    const g = new THREE.Group();
    g.name = def.name;
    g.position.set(...def.offset);
    (def.parent === "root" ? root : joints[def.parent]).add(g);
    joints[def.name] = g;
  }
  return { root, joints };
}

/** Rotation of a joint from a pose value (natural degrees, signs applied). */
export function jointQuaternion(name: JointName, value: Vec3 | number, out = new THREE.Quaternion()): THREE.Quaternion {
  const def = JOINT_BY_NAME[name];
  const [a, b, c] = jointTriple(value);
  if (def.kind === "hinge") return out.setFromAxisAngle(_X, def.signs[0] * a * DEG);
  _euler.set(def.signs[0] * a * DEG, def.signs[2] * c * DEG, def.signs[1] * b * DEG, BALL_ORDER);
  return out.setFromEuler(_euler);
}
const _X = new THREE.Vector3(1, 0, 0);

/** Inverse of `jointQuaternion`: natural degrees (hinge: a number). */
export function quaternionToJoint(name: JointName, q: THREE.Quaternion): Vec3 | number {
  const def = JOINT_BY_NAME[name];
  _euler.setFromQuaternion(q, BALL_ORDER);
  if (def.kind === "hinge") return def.signs[0] * _euler.x / DEG;
  // setFromQuaternion yields x about X, z about Z, y about Y.
  return [def.signs[0] * _euler.x / DEG, def.signs[1] * _euler.z / DEG, def.signs[2] * _euler.y / DEG];
}

export function rootQuaternion(rotation: Vec3, out = new THREE.Quaternion()): THREE.Quaternion {
  _euler.set(rotation[0] * DEG, rotation[1] * DEG, rotation[2] * DEG, ROOT_ROTATION_ORDER);
  return out.setFromEuler(_euler);
}

export function quaternionToRoot(q: THREE.Quaternion): Vec3 {
  _euler.setFromQuaternion(q, ROOT_ROTATION_ORDER);
  return [_euler.x / DEG, _euler.y / DEG, _euler.z / DEG];
}

export function applyFigurePose(sk: Skeleton, fp: FigurePose): void {
  sk.root.position.set(...fp.position);
  rootQuaternion(fp.rotation, sk.root.quaternion);
  for (const def of JOINT_DEFS) jointQuaternion(def.name, jointValue(def.name, fp.joints), sk.joints[def.name].quaternion);
  sk.root.updateMatrixWorld(true);
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const rv = (v: Vec3): Vec3 => [r1(v[0]), r1(v[1]), r1(v[2])];

/** Read the skeleton back into pose data. Joints at their default are still written, so the result is self-contained. */
export function readFigurePose(sk: Skeleton): FigurePose {
  const joints: FigurePose["joints"] = {};
  for (const def of JOINT_DEFS) {
    const v = quaternionToJoint(def.name, sk.joints[def.name].quaternion);
    joints[def.name] = typeof v === "number" ? r1(v) : rv(v);
  }
  const p = sk.root.position;
  return { position: [r3(p.x), r3(p.y), r3(p.z)], rotation: rv(quaternionToRoot(sk.root.quaternion)), joints };
}

/** World position of a point given in a joint's frame. Needs fresh world matrices. */
export function jointPoint(sk: Skeleton, name: JointName | "pelvis", local: Vec3 = [0, 0, 0], out = new THREE.Vector3()): THREE.Vector3 {
  const g = name === "pelvis" ? sk.root : sk.joints[name];
  return out.set(...local).applyMatrix4(g.matrixWorld);
}
