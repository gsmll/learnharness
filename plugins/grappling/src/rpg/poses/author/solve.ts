/**
 * Pose authoring: describe each figure by pelvis placement, spine angles and WORLD-SPACE targets for hands and
 * feet (optionally relative to the other figure's body), and solve the limbs by analytic two-bone IK into the
 * plain joint-angle data the viewer and the pose library use. Node/dev tool only: never imported by the
 * plugin bundle. Run with `npm run poses:build` (see ../README.md).
 */
import * as THREE from "three";
import type { FigurePose, Pose } from "../../types.ts";
import { DIMS, JOINT_BY_NAME, JOINT_NAMES, clampJoint, withinLimits, type JointName, type Vec3 } from "../rig.ts";
import { applyFigurePose, createSkeleton, jointQuaternion, quaternionToJoint, readFigurePose, rootQuaternion, type Skeleton } from "../../../three/skeleton.ts";
import { refineFigure, type JointTarget } from "./refine.ts";

export type FigureKey = "you" | "them";
export type Anchor = JointName | "pelvis";
export type Pt = Vec3 | ((c: Ctx) => Vec3);

export interface Ctx {
  /** World position of a point given in a joint's local frame (x left, y up along the bone's rest axis, z forward). Needs that figure's spine to be solved, limbs only if already solved. */
  at(fig: FigureKey, joint: Anchor, local?: Vec3): Vec3;
  /** World direction of a joint-local direction. */
  dir(fig: FigureKey, joint: Anchor, local: Vec3): Vec3;
}

export interface HandTarget {
  /** Hand centre (palm). */
  to: Pt;
  /** World direction the elbow should point (default: behind and out of the chest). */
  elbow?: Pt;
  /** World point the elbow should aim at; supersedes `elbow` and puts the elbow on that ray while the hand still reaches `to`. */
  elbowAt?: Pt;
  /** World direction the fingers should point. */
  fingers?: Pt;
}
export interface FootTarget {
  /** Ankle joint position. Flat on the mat the ankle is at y ≈ 0.09. */
  to: Pt;
  /** World direction the knee should point (default: the pelvis' front). */
  knee?: Pt;
  /** World point the knee should aim at; supersedes `knee` and puts the knee on that ray while the ankle still reaches `to`. */
  kneeAt?: Pt;
  /** World direction the toes point; `up` is the direction of the top of the foot (default world up). */
  toe?: Pt;
  up?: Pt;
}

export interface FigSpec {
  /** Pelvis centre. */
  hips: Vec3;
  /** [pitch, yaw, roll] degrees, see rig.ts. Default upright facing +z. */
  rot?: Vec3;
  /** Total spine bend [flex, side, twist] split between torso and chest; ignored per joint if torso/chest given. */
  bend?: Vec3;
  torso?: Vec3; chest?: Vec3; neck?: Vec3; head?: Vec3;
  /** Point the face at this. Overrides neck/head. */
  look?: Pt;
  lh?: HandTarget; rh?: HandTarget; lf?: FootTarget; rf?: FootTarget;
  /** Direct joint values applied before IK (limb tips set by IK win). Also used for wrists/ankles. */
  joints?: Partial<Record<JointName, Vec3 | number>>;
  /** Do not lean the spine to reach hand targets (default: lean within joint limits). */
  noReach?: boolean;
}

/** A soft world-space target for one joint, written in role terms and resolved by `duo`. */
export interface TargetSpec extends Omit<JointTarget, "to"> {
  who: "a" | "b";
  to: Pt;
}

export interface ResolvedTarget extends Omit<JointTarget, "to"> {
  fig: FigureKey;
  to: Pt;
}

export interface PoseSpec {
  you: FigSpec;
  them: FigSpec;
  /** Joint-position targets applied after the analytic IK, for ground contacts with a specific knee/elbow path. */
  targets?: ResolvedTarget[];
  /** Solve order of limbs, e.g. ["them.lh", "you.rh"]. Default: their arms, your arms, their legs, your legs. */
  order?: string[];
  camera?: { az: number; el: number; dist?: number; target?: Vec3 };
}

const D2R = Math.PI / 180;
const v3 = (a: Vec3) => new THREE.Vector3(...a);
const arr = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];
const HAND_OFFSET = 0.06;

interface Figs { you: Skeleton; them: Skeleton }

function ctxFor(figs: Figs): Ctx {
  const joint = (k: FigureKey, a: Anchor) => (a === "pelvis" ? figs[k].root : figs[k].joints[a]);
  return {
    at: (k, a, local = [0, 0, 0]) => arr(v3(local).applyMatrix4(joint(k, a).matrixWorld)),
    dir: (k, a, local) => arr(v3(local).transformDirection(joint(k, a).matrixWorld)),
  };
}

function resolve(pt: Pt, c: Ctx): Vec3 { return typeof pt === "function" ? pt(c) : pt; }

function applyJoint(sk: Skeleton, name: JointName, value: Vec3 | number) {
  jointQuaternion(name, value, sk.joints[name].quaternion);
}

function setSpine(sk: Skeleton, s: FigSpec) {
  if (s.bend) {
    const [f, side, t] = s.bend;
    applyJoint(sk, "torso", [f * 0.45, side * 0.45, t * 0.35]);
    applyJoint(sk, "chest", [f * 0.55, side * 0.55, t * 0.65]);
  }
  if (s.torso) applyJoint(sk, "torso", s.torso);
  if (s.chest) applyJoint(sk, "chest", s.chest);
  if (s.neck) applyJoint(sk, "neck", s.neck);
  if (s.head) applyJoint(sk, "head", s.head);
}

function basis(x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

function worldQuat(g: THREE.Object3D) { return g.getWorldQuaternion(new THREE.Quaternion()); }
function worldPos(g: THREE.Object3D) { return g.getWorldPosition(new THREE.Vector3()); }

function solveLook(sk: Skeleton, target: Vec3) {
  sk.root.updateMatrixWorld(true);
  const head = sk.joints.head;
  const eye = head.localToWorld(new THREE.Vector3(0, DIMS.headCentre, 0));
  const z = v3(target).sub(eye).normalize();
  const chestQ = worldQuat(sk.joints.chest);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(chestQ);
  const x = new THREE.Vector3().crossVectors(up, z);
  if (x.lengthSq() < 1e-6) return;
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const rel = chestQ.clone().invert().multiply(basis(x, y, z));
  const half = new THREE.Quaternion().slerp(rel, 0.5);
  sk.joints.neck.quaternion.copy(half);
  sk.joints.head.quaternion.copy(half.clone().invert().multiply(rel));
}

interface LimbNames { root: JointName; mid: JointName; tip: JointName; parent: JointName | "pelvis"; l1: number; l2: number; knee: boolean }
const limbNames = (side: "l" | "r", kind: "arm" | "leg"): LimbNames => kind === "arm"
  ? { root: `${side}_arm`, mid: `${side}_elbow`, tip: `${side}_wrist`, parent: "chest", l1: DIMS.upperArm, l2: DIMS.forearm, knee: false }
  : { root: `${side}_leg`, mid: `${side}_knee`, tip: `${side}_ankle`, parent: "pelvis", l1: DIMS.thigh, l2: DIMS.shin, knee: true };

/** Two-bone IK. Returns the residual distance from the achieved tip to the wanted tip, metres. */
function solveLimb(sk: Skeleton, n: LimbNames, target: THREE.Vector3, hint: THREE.Vector3, handOffset: number): number {
  const rootJ = sk.joints[n.root];
  const midJ = sk.joints[n.mid];
  const parent = n.parent === "pelvis" ? sk.root : sk.joints[n.parent];
  sk.root.updateMatrixWorld(true);
  const S = worldPos(rootJ);
  let tip = target.clone();
  let result = 0;
  for (let pass = 0; pass < 3; pass++) {
    const d = tip.clone().sub(S);
    const dist = THREE.MathUtils.clamp(d.length(), Math.abs(n.l1 - n.l2) + 0.01, n.l1 + n.l2 - 0.002);
    const a = d.clone().normalize();
    const x = (n.l1 * n.l1 - n.l2 * n.l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, n.l1 * n.l1 - x * x));
    let p = hint.clone().sub(a.clone().multiplyScalar(hint.dot(a)));
    if (p.lengthSq() < 1e-6) p = new THREE.Vector3(0, 1, 0).sub(a.clone().multiplyScalar(a.y));
    if (p.lengthSq() < 1e-6) p = new THREE.Vector3(1, 0, 0);
    p.normalize();
    const E = S.clone().add(a.clone().multiplyScalar(x)).add(p.clone().multiplyScalar(h));
    const W = S.clone().add(a.clone().multiplyScalar(dist));
    const u = E.clone().sub(S).normalize();
    const f = W.clone().sub(E).normalize();
    // Bend plane axis: forearm folds toward +z (elbow) or -z (knee) of the upper bone's frame.
    let zb = p.clone().sub(u.clone().multiplyScalar(p.dot(u))).normalize();
    if (!n.knee) zb.negate();
    const yb = u.clone().negate();
    const xb = new THREE.Vector3().crossVectors(yb, zb).normalize();
    zb = new THREE.Vector3().crossVectors(xb, yb).normalize();
    const qw = basis(xb, yb, zb);
    rootJ.quaternion.copy(worldQuat(parent).invert().multiply(qw));
    const theta = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1)) / D2R;
    applyJoint(sk, n.mid, theta);
    sk.root.updateMatrixWorld(true);
    const wrist = worldPos(sk.joints[n.tip]);
    const fdir = wrist.clone().sub(worldPos(midJ)).normalize();
    result = wrist.clone().add(fdir.clone().multiplyScalar(handOffset)).distanceTo(target);
    if (handOffset === 0) break;
    tip = target.clone().sub(fdir.multiplyScalar(handOffset));
  }
  return result;
}

/**
 * Two-bone IK with the middle joint biased toward a world-space aim point: the knee (or elbow) sits on the reachable
 * circle closest to that aim, while the tip reaches `target` exactly. Ground contacts need this — a knee inside a
 * thigh pair, an elbow over a shoulder — where a free bend plane picks anatomically wrong solutions.
 */
function solveAimedLimb(sk: Skeleton, n: LimbNames, aim: THREE.Vector3, target: THREE.Vector3): number {
  const rootJ = sk.joints[n.root];
  const parent = n.parent === "pelvis" ? sk.root : sk.joints[n.parent];
  sk.root.updateMatrixWorld(true);
  const S = worldPos(rootJ);
  const d = target.clone().sub(S);
  const dist = THREE.MathUtils.clamp(d.length(), Math.abs(n.l1 - n.l2) + 0.005, n.l1 + n.l2 - 0.002);
  const dHat = d.normalize();
  const x = (n.l1 * n.l1 - n.l2 * n.l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, n.l1 * n.l1 - x * x));
  const base = S.clone().addScaledVector(dHat, x);
  let p = aim.clone().sub(S);
  p.addScaledVector(dHat, -p.dot(dHat));
  if (p.lengthSq() < 1e-8) p.set(0, 1, 0);
  p.normalize();
  const K = base.clone().addScaledVector(p, h);
  const A = S.clone().addScaledVector(dHat, dist);
  const u = K.clone().sub(S).normalize();
  const f = A.clone().sub(K).normalize();
  let z = f.clone().negate();
  z.addScaledVector(u, -z.dot(u));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1);
  z.normalize();
  const y = u.clone().negate();
  const xAxis = new THREE.Vector3().crossVectors(y, z).normalize();
  z.crossVectors(xAxis, y).normalize();
  const q = basis(xAxis, y, z);
  rootJ.quaternion.copy(worldQuat(parent).invert().multiply(q));
  applyJoint(sk, n.mid, Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1)) / D2R);
  sk.root.updateMatrixWorld(true);
  return worldPos(sk.joints[n.tip]).distanceTo(target);
}

/** Rotate a joint by a world-space rotation and clamp the result to its limits. */
function rotateJointWorld(sk: Skeleton, name: JointName, dq: THREE.Quaternion): void {
  const g = sk.joints[name];
  const pq = worldQuat(g.parent!);
  const local = pq.clone().invert().multiply(dq).multiply(pq.clone().multiply(g.quaternion));
  const natural = JOINT_BY_NAME[name].kind === "hinge" ? 0 : quaternionToJoint(name, local);
  jointQuaternion(name, clampJoint(name, natural), g.quaternion);
}

/** Lean the spine (chest, then torso) toward a hand target that is out of the arm's reach, within joint limits. */
function reachSpine(sk: Skeleton, shoulder: JointName, target: THREE.Vector3, reach: number): void {
  for (let i = 0; i < 16; i++) {
    sk.root.updateMatrixWorld(true);
    const s = worldPos(sk.joints[shoulder]);
    if (s.distanceTo(target) <= reach) return;
    const want = target.clone().add(s.clone().sub(target).normalize().multiplyScalar(reach * 0.96));
    for (const name of ["chest", "torso"] as const) {
      sk.root.updateMatrixWorld(true);
      const j = worldPos(sk.joints[name]);
      const v1 = worldPos(sk.joints[shoulder]).sub(j), v2 = want.clone().sub(j);
      if (v1.lengthSq() < 1e-8 || v2.lengthSq() < 1e-8) continue;
      const dq = new THREE.Quaternion().setFromUnitVectors(v1.normalize(), v2.normalize());
      rotateJointWorld(sk, name, new THREE.Quaternion().slerp(dq, 0.6));
    }
  }
}
export interface SolveReport { warnings: string[] }

export function solvePose(id: string, spec: PoseSpec, report: SolveReport): Pose {
  const figs: Figs = { you: createSkeleton(), them: createSkeleton() };
  const warn = (m: string) => report.warnings.push(`${id}: ${m}`);
  for (const key of ["you", "them"] as const) {
    const s = spec[key];
    const sk = figs[key];
    sk.root.position.set(...s.hips);
    rootQuaternion(s.rot ?? [0, 0, 0], sk.root.quaternion);
    for (const [name, value] of Object.entries(s.joints ?? {})) applyJoint(sk, name as JointName, value as Vec3 | number);
    setSpine(sk, s);
    sk.root.updateMatrixWorld(true);
  }
  const c = ctxFor(figs);
  for (const key of ["you", "them"] as const) {
    const s = spec[key];
    if (s.look) solveLook(figs[key], resolve(s.look, c));
    figs[key].root.updateMatrixWorld(true);
  }
  const order = spec.order ?? ["them.lh", "them.rh", "you.lh", "you.rh", "them.lf", "them.rf", "you.lf", "you.rf"];
  const solvedHands: Record<FigureKey, string[]> = { you: [], them: [] };
  const misses = new Map<string, number>();

  const solveToken = (token: string, allowReach: boolean) => {
    const [key, part] = token.split(".") as [FigureKey, "lh" | "rh" | "lf" | "rf"];
    const s = spec[key];
    const t = s[part] as (HandTarget & FootTarget) | undefined;
    if (!t) return;
    const sk = figs[key];
    sk.root.updateMatrixWorld(true);
    const side = part[0] as "l" | "r";
    const arm = part[1] === "h";
    const names = limbNames(side, arm ? "arm" : "leg");
    const to = v3(resolve(t.to, c));
    if (arm && allowReach && !s.noReach) {
      const before = sk.joints.chest.quaternion.clone().toArray().concat(sk.joints.torso.quaternion.toArray());
      reachSpine(sk, names.root, to, (names.l1 + names.l2) * 0.93 + 0.07);
      const after = sk.joints.chest.quaternion.toArray().concat(sk.joints.torso.quaternion.toArray());
      if (before.some((v, i) => Math.abs(v - after[i]!) > 1e-6)) {
        if (s.look) solveLook(sk, resolve(s.look, c));
        for (const prev of solvedHands[key]) solveToken(prev, false);
      }
    }
    const q = worldQuat(sk.root);
    const sx = side === "l" ? 1 : -1;
    let hint: THREE.Vector3;
    if (arm) {
      hint = v3(t.elbow ? resolve(t.elbow, c) : arr(new THREE.Vector3(sx * 0.45, 0.1, -1).applyQuaternion(worldQuat(sk.joints.chest))));
    } else {
      hint = v3(t.knee ? resolve(t.knee, c) : arr(new THREE.Vector3(sx * 0.25, 0, 1).applyQuaternion(q)));
    }
    const handOffset = arm ? HAND_OFFSET : 0;
    const rootOk = () => withinLimits(names.root, quaternionToJoint(names.root, sk.joints[names.root].quaternion), 0.5);
    const aim = arm ? t.elbowAt : (t as FootTarget).kneeAt;
    let miss = aim
      ? solveAimedLimb(sk, names, v3(resolve(aim, c)), arm ? to.clone().add(to.clone().sub(worldPos(sk.joints[names.root])).normalize().multiplyScalar(handOffset)) : to)
      : solveLimb(sk, names, to, hint, handOffset);
    if (!aim && !rootOk()) {
      // The bend plane decides the twist about the upper bone: rotate the hint around the limb axis until the joint fits.
      const axis = to.clone().sub(worldPos(sk.joints[names.root])).normalize();
      for (const deg of [20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 120, -120, 140, -140, 160, -160, 180]) {
        const m2 = solveLimb(sk, names, to, hint.clone().applyAxisAngle(axis, deg * D2R), handOffset);
        if (rootOk()) { miss = m2; break; }
      }
      if (!rootOk()) miss = solveLimb(sk, names, to, hint, handOffset);
    }
    misses.set(token, miss);
    if (arm && t.fingers) {
      sk.root.updateMatrixWorld(true);
      const forearmQ = worldQuat(sk.joints[names.mid]);
      const cur = new THREE.Vector3(0, -1, 0).applyQuaternion(forearmQ);
      const rot = new THREE.Quaternion().setFromUnitVectors(cur, v3(resolve(t.fingers, c)).normalize());
      sk.joints[names.tip].quaternion.copy(forearmQ.clone().invert().multiply(rot).multiply(forearmQ));
    }
    if (!arm && t.toe) {
      sk.root.updateMatrixWorld(true);
      const z = v3(resolve(t.toe, c)).normalize();
      const up = v3(t.up ? resolve(t.up, c) : [0, 1, 0]);
      const x = new THREE.Vector3().crossVectors(up, z).normalize();
      const y = new THREE.Vector3().crossVectors(z, x).normalize();
      sk.joints[names.tip].quaternion.copy(worldQuat(sk.joints[names.mid]).invert().multiply(basis(x, y, z)));
    }
    sk.root.updateMatrixWorld(true);
    if (arm && !solvedHands[key].includes(token)) solvedHands[key].push(token);
  };
  for (const token of order) solveToken(token, true);
  for (const [token, miss] of misses) if (miss > 0.025) warn(`${token} misses its target by ${(miss * 100).toFixed(0)} cm`);
  // Wrists, ankles, neck, head and hinges take whatever the targets imply: clamp them (the error is a few degrees at most).
  for (const key of ["you", "them"] as const) {
    const sk = figs[key];
    for (const name of ["l_wrist", "r_wrist", "l_ankle", "r_ankle", "neck", "head", "l_elbow", "r_elbow", "l_knee", "r_knee", "torso", "chest", "l_arm", "r_arm", "l_leg", "r_leg"] as const) {
      const v = quaternionToJoint(name, sk.joints[name].quaternion);
      if (!withinLimits(name, v, 0.2)) jointQuaternion(name, clampJoint(name, v), sk.joints[name].quaternion);
    }
  }
  if (spec.targets?.length) {
    for (const key of ["you", "them"] as const) {
      const targets = spec.targets.filter(t => t.fig === key).map(t => ({ joint: t.joint, weight: t.weight, to: resolve(t.to, c) }));
      if (!targets.length) continue;
      const refined = refineFigure(readFigurePose(figs[key]), targets);
      applyFigurePose(figs[key], refined);
    }
  }
  const out = {} as Record<FigureKey, FigurePose>;
  for (const key of ["you", "them"] as const) {
    // The numeric refiner may start from an out-of-limit IK fallback; clamp every joint before reading the pose.
    for (const name of JOINT_NAMES) {
      const value = quaternionToJoint(name, figs[key].joints[name].quaternion);
      if (!withinLimits(name, value, 0.2)) jointQuaternion(name, clampJoint(name, value), figs[key].joints[name].quaternion);
    }
    applyFigurePose(figs[key], readFigurePose(figs[key]));
    out[key] = readFigurePose(figs[key]);
    for (const name of JOINT_NAMES) {
      const v = out[key].joints[name]!;
      if (!withinLimits(name, v, 1)) warn(`${key}.${name} = ${JSON.stringify(v)} outside limits [${JOINT_BY_NAME[name].min}] .. [${JOINT_BY_NAME[name].max}]`);
    }
  }
  const pose: Pose = { id, you: out.you, them: out.them, source: "seed" };
  if (spec.camera) {
    const { az, el, dist = 3.2 } = spec.camera;
    const mid = spec.camera.target ?? [(out.you.position[0] + out.them.position[0]) / 2, 0.45, (out.you.position[2] + out.them.position[2]) / 2];
    const a = az * D2R, e = el * D2R;
    pose.camera = { position: [mid[0] + dist * Math.sin(a) * Math.cos(e), mid[1] + dist * Math.sin(e), mid[2] + dist * Math.cos(a) * Math.cos(e)], target: mid };
  }
  return pose;
}
