/**
 * Retargeting our data rig (`src/rpg/poses/rig.ts`) onto a humanoid GLB skeleton.
 *
 * The GLB is a T-pose Unreal-style skeleton: every bone points along its local +y, the spine points up, the arms
 * point sideways and the legs point down. Our rig is a data skeleton whose limbs point along local -y and whose
 * spine points +y. Rather than copying Euler values across (which breaks on the differing bone axes), this module
 * computes, once at load:
 *
 *   N_i = correction_i * (B_pelvis^-1 * B_i)
 *
 * the target bone's neutral orientation *relative to the pelvis*, where `correction_i` is the minimal rotation
 * taking the bind bone direction to our rest-pose bone direction. At runtime the target bone's world orientation is
 *
 *   W_i = M * (M^-1 P_i * R_i^-1) * N_i
 *
 * where M is our pose's pelvis world rotation, P_i the posed source bone rotation and R_i the rest source bone
 * rotation. The bone direction therefore equals our posed bone direction exactly, while the shortest-arc
 * correction avoids twisting the mesh around the bone axis. Local rotations are then resolved down the target's
 * own hierarchy, so skipped or extra bones (spine_02, clavicles, fingers) do not matter.
 *
 * Pure three.js math: no renderer, no DOM, no GLB loading.
 */
import * as THREE from "three";
import type { FigurePose } from "../../rpg/types.ts";
import type { JointName } from "../../rpg/poses/rig.ts";
import { applyFigurePose, createSkeleton, type Skeleton } from "../skeleton.ts";

/** Our joint → the GLB bone that carries it. Extra GLB bones stay at their bind local rotation. */
export const BONE_MAP = {
  torso: "spine_01",
  chest: "spine_03",
  neck: "neck_01",
  head: "Head",
  l_arm: "upperarm_l",
  l_elbow: "lowerarm_l",
  l_wrist: "hand_l",
  r_arm: "upperarm_r",
  r_elbow: "lowerarm_r",
  r_wrist: "hand_r",
  l_leg: "thigh_l",
  l_knee: "calf_l",
  l_ankle: "foot_l",
  r_leg: "thigh_r",
  r_knee: "calf_r",
  r_ankle: "foot_r",
} as const satisfies Record<JointName, string>;

export const MAPPED_JOINTS = Object.keys(BONE_MAP) as JointName[];
/** GLB bone → our joint, for rendering and physics. */
export const JOINT_BY_BONE = Object.fromEntries(MAPPED_JOINTS.map(j => [BONE_MAP[j], j])) as Record<string, JointName>;

/** The bone's local +y direction in the bind pose, in model space, for the loaded T-pose. */
export const BIND_BONE_DIR = new THREE.Vector3(0, 1, 0);

/** A point in a joint's local frame that defines where the bone points (our rig points limbs along -y). */
const CHILD: Record<JointName, { joint?: JointName; local?: [number, number, number] }> = {
  torso: { joint: "chest" },
  chest: { joint: "neck" },
  neck: { joint: "head" },
  head: { local: [0, 0.12, 0] },
  l_arm: { joint: "l_elbow" },
  l_elbow: { joint: "l_wrist" },
  l_wrist: { local: [0, -0.15, 0] },
  r_arm: { joint: "r_elbow" },
  r_elbow: { joint: "r_wrist" },
  r_wrist: { local: [0, -0.15, 0] },
  l_leg: { joint: "l_knee" },
  l_knee: { joint: "l_ankle" },
  l_ankle: { local: [0, -0.02, 0.18] },
  r_leg: { joint: "r_knee" },
  r_knee: { joint: "r_ankle" },
  r_ankle: { local: [0, -0.02, 0.18] },
};

export interface BoneFrame {
  name: string;
  /** Bind world orientation inside the model. */
  bindWorld: THREE.Quaternion;
  /** Bind local orientation (relative to the parent bone). */
  bindLocal: THREE.Quaternion;
  /** Bind local position. */
  bindPos: THREE.Vector3;
  parent: string | null;
  joint: JointName | null;
}

export interface RetargetModel {
  bones: Map<string, THREE.Bone>;
  frames: Map<string, BoneFrame>;
  /** Target bones in parent-before-child order (only bones under the pelvis chain). */
  order: string[];
  /** Bind pelvis world matrix, for placing the whole figure. */
  pelvisBind: THREE.Matrix4;
  /** Neutral orientation relative to the pelvis, per mapped bone. */
  neutral: Map<string, THREE.Quaternion>;
  /** Rest source world rotations, pelvis at identity. */
  rest: Map<JointName, THREE.Quaternion>;
  /** Rest source bone directions, pelvis at identity. */
  restDir: Map<JointName, THREE.Vector3>;
}

/** One reusable source skeleton and its rest-pose rotations. */
export interface SourceRig {
  skeleton: Skeleton;
  rest: Map<JointName, THREE.Quaternion>;
  restDir: Map<JointName, THREE.Vector3>;
}

export const REST_POSE: FigurePose = { position: [0, 0, 0], rotation: [0, 0, 0], joints: {} };

/** Build the data skeleton used to read source bone rotations. */
export function createSourceRig(): SourceRig {
  const skeleton = createSkeleton();
  applyFigurePose(skeleton, REST_POSE);
  const rest = new Map<JointName, THREE.Quaternion>();
  const restDir = new Map<JointName, THREE.Vector3>();
  for (const joint of MAPPED_JOINTS) {
    rest.set(joint, skeleton.joints[joint].getWorldQuaternion(new THREE.Quaternion()));
    restDir.set(joint, sourceBoneDirection(skeleton, joint));
  }
  return { skeleton, rest, restDir };
}

/** Direction of the source bone in world space: joint origin → the child joint / end effector. */
export function sourceBoneDirection(sk: Skeleton, joint: JointName): THREE.Vector3 {
  const from = sk.joints[joint].getWorldPosition(new THREE.Vector3());
  const spec = CHILD[joint];
  let to: THREE.Vector3;
  if (spec.joint) to = sk.joints[spec.joint].getWorldPosition(new THREE.Vector3());
  else to = sk.joints[joint].localToWorld(new THREE.Vector3(...spec.local!));
  const dir = to.sub(from);
  if (dir.lengthSq() < 1e-10) return new THREE.Vector3(0, 0, 1);
  return dir.normalize();
}

/** Collect the humanoid bones and their bind frames from a loaded model. `scene` must be at its rest pose. */
export function readBoneFrames(scene: THREE.Object3D): { bones: Map<string, THREE.Bone>; frames: Map<string, BoneFrame>; order: string[]; pelvisBind: THREE.Matrix4 } {
  scene.updateMatrixWorld(true);
  const bones = new Map<string, THREE.Bone>();
  const frames = new Map<string, BoneFrame>();
  const order: string[] = [];
  scene.traverse(o => {
    if (!(o as THREE.Bone).isBone) return;
    const bone = o as THREE.Bone;
    bones.set(bone.name, bone);
    frames.set(bone.name, {
      name: bone.name,
      bindWorld: bone.getWorldQuaternion(new THREE.Quaternion()),
      bindLocal: bone.quaternion.clone(),
      bindPos: bone.position.clone(),
      parent: (bone.parent as THREE.Bone | null)?.isBone ? bone.parent!.name : null,
      joint: JOINT_BY_BONE[bone.name] ?? null,
    });
    order.push(bone.name);
  });
  const pelvis = bones.get("pelvis");
  if (!pelvis) throw new Error("GLB has no pelvis bone");
  return { bones, frames, order, pelvisBind: pelvis.matrixWorld.clone() };
}

/** Precompute the neutral target orientations for the loaded GLB. */
export function buildRetargetModel(scene: THREE.Object3D, source: SourceRig): RetargetModel {
  const { bones, frames, order, pelvisBind } = readBoneFrames(scene);
  const pelvisBindWorld = frames.get("pelvis")!.bindWorld;
  const invPelvis = pelvisBindWorld.clone().invert();
  const neutral = new Map<string, THREE.Quaternion>();
  for (const joint of MAPPED_JOINTS) {
    const name = BONE_MAP[joint];
    const frame = frames.get(name);
    if (!frame) throw new Error(`GLB is missing bone ${name} (for ${joint})`);
    // Bind direction relative to the pelvis, then the shortest rotation onto our rest bone direction.
    const rel = invPelvis.clone().multiply(frame.bindWorld);
    const bindDir = BIND_BONE_DIR.clone().applyQuaternion(rel).normalize();
    const targetDir = source.restDir.get(joint)!;
    const correction = new THREE.Quaternion().setFromUnitVectors(bindDir, targetDir);
    neutral.set(name, correction.multiply(rel));
  }
  return { bones, frames, order, pelvisBind, neutral, rest: source.rest, restDir: source.restDir };
}

export interface RetargetResult {
  /** Pelvis world position, source rig. */
  pelvisPosition: THREE.Vector3;
  /** Pelvis world rotation, source rig. */
  pelvisRotation: THREE.Quaternion;
  /** World rotation for each mapped GLB bone. */
  world: Map<string, THREE.Quaternion>;
  /** Local rotation to write on each mapped GLB bone. */
  local: Map<string, THREE.Quaternion>;
  /** Group matrix for the figure (pelvis placed, model scaled). */
  group: THREE.Matrix4;
}

const _q = new THREE.Quaternion();
const _inv = new THREE.Quaternion();
const _parent = new THREE.Quaternion();

/**
 * Compute the target local rotations and the figure transform for one source pose.
 * Mutates nothing except the caller-provided scratch rig (which is advanced to `pose`).
 */
export function retargetPose(model: RetargetModel, source: SourceRig, pose: FigurePose, scale = 1): RetargetResult {
  applyFigurePose(source.skeleton, pose);
  const root = source.skeleton.root;
  const pelvisPosition = root.position.clone();
  const pelvisRotation = root.getWorldQuaternion(new THREE.Quaternion());
  const invPelvisPose = pelvisRotation.clone().invert();
  const world = new Map<string, THREE.Quaternion>();
  const local = new Map<string, THREE.Quaternion>();

  for (const joint of MAPPED_JOINTS) {
    const name = BONE_MAP[joint];
    const posed = source.skeleton.joints[joint].getWorldQuaternion(new THREE.Quaternion());
    // Pose world relative to the pelvis, then remove the rest world rotation.
    _inv.copy(invPelvisPose).multiply(posed);
    _inv.multiply(_q.copy(model.rest.get(joint)!).invert());
    world.set(name, pelvisRotation.clone().multiply(_inv).multiply(model.neutral.get(name)!));
  }

  // Resolve local rotations down the target hierarchy, starting from the pelvis.
  const boneWorld = new Map<string, THREE.Quaternion>();
  boneWorld.set("pelvis", pelvisRotation.clone());
  for (const name of model.order) {
    if (name === "pelvis") continue;
    const frame = model.frames.get(name)!;
    if (!frame.parent) continue;
    const parentWorld = boneWorld.get(frame.parent);
    if (!parentWorld) continue;
    const mapped = world.get(name);
    if (mapped) {
      local.set(name, parentWorld.clone().invert().multiply(mapped));
      boneWorld.set(name, mapped.clone());
    } else {
      // Unmapped bones keep their bind local rotation; their world follows the mapped parent.
      boneWorld.set(name, parentWorld.clone().multiply(frame.bindLocal));
    }
  }

  const group = new THREE.Matrix4().compose(pelvisPosition, pelvisRotation, new THREE.Vector3(scale, scale, scale));
  group.multiply(model.pelvisBind.clone().invert());
  return { pelvisPosition, pelvisRotation, world, local, group };
}

/** Write a retarget result onto the actual GLB bones (and the figure group). */
export function applyRetarget(model: RetargetModel, result: RetargetResult, group: THREE.Object3D): void {
  group.matrixAutoUpdate = false;
  group.matrix.copy(result.group);
  group.matrixWorldNeedsUpdate = true;
  for (const [name, q] of result.local) {
    const bone = model.bones.get(name);
    if (bone) bone.quaternion.copy(q);
  }
}

/** Sanity helper used by tests: the world direction of a mapped bone after a retarget. */
export function retargetedBoneDirection(result: RetargetResult, joint: JointName): THREE.Vector3 {
  return BIND_BONE_DIR.clone().applyQuaternion(result.world.get(BONE_MAP[joint])!).normalize();
}

