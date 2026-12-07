/** Pose interpolation: slerp for ball joints and the root, linear for hinges and positions, eased paths through keyframes. */
import * as THREE from "three";
import type { FigurePose, Pose } from "../rpg/types.ts";
import { JOINT_BY_NAME, JOINT_NAMES, jointTriple, jointValue, type Vec3 } from "../rpg/poses/rig.ts";
import { jointQuaternion, quaternionToJoint, quaternionToRoot, rootQuaternion } from "./skeleton.ts";

export function easeInOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const round = (n: number) => Math.round(n * 100) / 100;

/** Blend two figure poses; t = 0 gives `a`, t = 1 gives `b` (exactly, no float drift). */
export function lerpFigure(a: FigurePose, b: FigurePose, t: number): FigurePose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const position = [0, 1, 2].map(i => a.position[i]! + (b.position[i]! - a.position[i]!) * t) as Vec3;
  const q = rootQuaternion(a.rotation, qa).slerp(rootQuaternion(b.rotation, qb), t);
  const rotation = quaternionToRoot(q).map(round) as Vec3;
  const joints: FigurePose["joints"] = {};
  for (const name of JOINT_NAMES) {
    const va = jointValue(name, a.joints), vb = jointValue(name, b.joints);
    if (JOINT_BY_NAME[name].kind === "hinge") {
      joints[name] = (va as number) + ((vb as number) - (va as number)) * t;
    } else {
      const slerped = jointQuaternion(name, va, qa).slerp(jointQuaternion(name, vb, qb), t);
      const e = quaternionToJoint(name, slerped) as Vec3;
      joints[name] = [round(e[0]), round(e[1]), round(e[2])];
    }
  }
  return { position, rotation, joints };
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return { ...b, id: b.id, you: lerpFigure(a.you, b.you, t), them: lerpFigure(a.them, b.them, t) };
}

/**
 * Sample a keyframe path at progress u in [0, 1]. Progress is eased once over the whole path so the motion keeps its
 * speed through intermediate keyframes and only slows at the ends.
 */
export function samplePath(keys: readonly Pose[], u: number): Pose {
  if (keys.length === 1) return keys[0]!;
  const e = easeInOutCubic(u) * (keys.length - 1);
  const i = Math.min(keys.length - 2, Math.floor(e));
  return lerpPose(keys[i]!, keys[i + 1]!, e - i);
}

/** Largest joint rotation, in degrees, between two figure poses. Used to size durations. */
export function poseDistance(a: FigurePose, b: FigurePose): number {
  let max = 0;
  for (const name of JOINT_NAMES) {
    const ta = jointTriple(jointValue(name, a.joints)), tb = jointTriple(jointValue(name, b.joints));
    max = Math.max(max, Math.abs(ta[0] - tb[0]), Math.abs(ta[1] - tb[1]), Math.abs(ta[2] - tb[2]));
  }
  return max;
}
