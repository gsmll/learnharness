/**
 * Numeric pose refinement: soft world-space targets for individual joints (knees, ankles, pelvis, wrists, chest).
 * Used where analytic hand/foot IK picks an anatomically wrong bend plane — ground positions where a knee must sit
 * inside a thigh pair or an elbow over a shoulder. Coordinate descent, joint limits enforced, weak prior to the
 * authored angles.
 */
import * as THREE from "three";
import type { FigurePose } from "../../types.ts";
import { JOINT_BY_NAME, JOINT_NAMES, clampJoint, jointTriple, jointValue, type JointName, type Vec3 } from "../rig.ts";
import { applyFigurePose, createSkeleton, jointPoint, quaternionToRoot, rootQuaternion } from "../../../three/skeleton.ts";

export interface JointTarget {
  joint: JointName | "pelvis";
  /** World position the joint origin should reach. */
  to: Vec3;
  /** Relative importance (default 1). Use 3–5 for body anchors, 1 for limb tips. */
  weight?: number;
}

interface Param {
  kind: "root" | "joint";
  index: number;
  joint?: JointName;
}

const ROOT_PARAMS: Param[] = [0, 1, 2].map(index => ({ kind: "root", index }));
// Root ORIENTATION is authored and must stay put: letting the numeric refine roll or flip the whole figure to
// reach a joint target is what produced upside-down mounts and barrels for pins. Joints below carry the pose.
const ALL_JOINTS: Param[] = JOINT_NAMES.flatMap(joint => {
  const n = JOINT_BY_NAME[joint].kind === "hinge" ? 1 : 3;
  return Array.from({ length: n }, (_, index) => ({ kind: "joint" as const, index, joint }));
});

function read(pose: FigurePose, param: Param): number {
  if (param.kind === "root") {
    if (param.index < 3) return pose.position[param.index] ?? 0;
    return quaternionToRoot(rootQuaternion(pose.rotation))[param.index - 3] ?? 0;
  }
  return jointTriple(jointValue(param.joint!, pose.joints))[param.index] ?? 0;
}

function write(pose: FigurePose, param: Param, value: number): FigurePose {
  if (param.kind === "root") {
    const next: FigurePose = { position: [...pose.position], rotation: [...pose.rotation], joints: { ...pose.joints } };
    if (param.index < 3) next.position[param.index] = value;
    else {
      const rotation = quaternionToRoot(rootQuaternion(pose.rotation));
      rotation[param.index - 3] = value;
      next.rotation = rotation;
    }
    return next;
  }
  const valueNow = jointTriple(jointValue(param.joint!, pose.joints));
  valueNow[param.index] = value;
  const def = JOINT_BY_NAME[param.joint!];
  return { position: [...pose.position], rotation: [...pose.rotation], joints: { ...pose.joints, [param.joint!]: clampJoint(param.joint!, def.kind === "hinge" ? valueNow[0] : valueNow) } };
}

function stepOf(param: Param): number {
  if (param.kind === "root") return param.index < 3 ? 0.015 : 2.5;
  return 3;
}

const scratch = createSkeleton();

function objective(candidate: FigurePose, targets: readonly JointTarget[], original: FigurePose): number {
  applyFigurePose(scratch, candidate);
  let loss = 0;
  for (const target of targets) {
    const point = target.joint === "pelvis" ? scratch.root.getWorldPosition(new THREE.Vector3()) : jointPoint(scratch, target.joint);
    loss += (target.weight ?? 1) * point.distanceToSquared(new THREE.Vector3(...target.to));
  }
  // A figure must not be refined through the mat: knees, feet, hands and head stay on or above it.
  for (const joint of ["l_knee", "r_knee", "l_ankle", "r_ankle", "l_wrist", "r_wrist", "head"] as const) {
    const y = jointPoint(scratch, joint).y;
    if (y < 0.02) loss += Math.pow(0.02 - y, 2) * 200;
  }
  // Weak prior: keep the authored posture unless a target really wants otherwise. Strong enough that a
  // plausible extra joint bend wins over rolling the torso into a different anatomy.
  for (const param of ALL_JOINTS) {
    const delta = read(candidate, param) - read(original, param);
    loss += 0.0006 * Math.pow(delta / 5, 2);
  }
  return loss;
}

/** Refine one figure toward joint targets. Returns a new pose; the input is not modified. */
export function refineFigure(pose: FigurePose, targets: readonly JointTarget[], sweeps = 10): FigurePose {
  if (!targets.length) return pose;
  let best = { position: [...pose.position], rotation: [...pose.rotation], joints: { ...pose.joints } } as FigurePose;
  let bestLoss = objective(best, targets, pose);
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let improved = false;
    for (const param of [...ROOT_PARAMS, ...ALL_JOINTS]) {
      const base = read(best, param);
      const step = stepOf(param) / (1 + sweep * 0.35);
      for (const delta of [step, -step, step * 0.4, -step * 0.4]) {
        const candidate = write(best, param, base + delta);
        const loss = objective(candidate, targets, pose);
        if (loss + 1e-9 < bestLoss) {
          best = candidate;
          bestLoss = loss;
          improved = true;
          break;
        }
      }
    }
    if (!improved) break;
  }
  return best;
}
