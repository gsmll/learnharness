/**
 * Node/dev-side realistic rig: parses the shipped Quaternius GLB skeleton (no DOM, no WebGL) and evaluates the same
 * retargeting the browser uses. The pose builder needs the real bone lengths and bind orientations to author and
 * validate contacts.
 */
import * as fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import type { FigurePose } from "../../types.ts";
import type { JointName, Vec3 } from "../rig.ts";
import type { ContactFrame, ContactJoint } from "../contacts.ts";
import { BONE_MAP, applyRetarget, buildRetargetModel, createSourceRig, retargetPose, type RetargetModel, type SourceRig } from "../../../three/roll/retarget.ts";

interface GltfNode {
  name?: string;
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
  children?: number[];
  mesh?: number;
}

interface Gltf {
  nodes?: GltfNode[];
  skins?: Array<{ joints?: number[] }>;
}

export interface RealFigure {
  /** The Armature node: root of the loaded model hierarchy. */
  scene: THREE.Group;
  bones: Map<string, THREE.Bone>;
  model: RetargetModel;
}

export interface RealPair {
  source: SourceRig;
  you: RealFigure;
  them: RealFigure;
}

const MODEL = fileURLToPath(new URL("../../../../assets/models/quaternius-fighter.glb", import.meta.url));

function readGltf(file: string): Gltf {
  const buffer = fs.readFileSync(file);
  if (buffer.toString("utf8", 0, 4) !== "glTF") throw new Error(`${file} is not a GLB`);
  const jsonLength = buffer.readUInt32LE(12);
  const json = buffer.toString("utf8", 20, 20 + jsonLength);
  return JSON.parse(json) as Gltf;
}

/** Build one independent copy of the GLB node hierarchy, with the skin's joints as Bones. */
function buildFigure(gltf: Gltf): RealFigure {
  const nodes = gltf.nodes ?? [];
  const joints = new Set(gltf.skins?.[0]?.joints ?? []);
  if (!nodes.length || !joints.size) throw new Error("GLB has no skeleton nodes");
  const objects = nodes.map((node, index) => {
    const object: THREE.Object3D = joints.has(index) ? new THREE.Bone() : new THREE.Group();
    object.name = node.name ?? `node_${index}`;
    if (node.translation) object.position.set(...node.translation);
    if (node.rotation) object.quaternion.set(...node.rotation);
    if (node.scale) object.scale.set(...node.scale);
    object.userData.mesh = node.mesh;
    return object;
  });
  const roots = new Set(nodes.map((_, index) => index));
  nodes.forEach((node, index) => {
    for (const child of node.children ?? []) {
      objects[index]!.add(objects[child]!);
      roots.delete(child);
    }
  });
  const top = [...roots][0];
  if (top === undefined) throw new Error("GLB nodes form a cycle");
  const scene = objects[top] as THREE.Group;
  scene.updateMatrixWorld(true);
  const bones = new Map<string, THREE.Bone>();
  scene.traverse(object => {
    if ((object as THREE.Bone).isBone) bones.set(object.name, object as THREE.Bone);
  });
  const source = createSourceRig();
  const model = buildRetargetModel(scene, source);
  // Derived armatures are not part of buildRetargetModel; the caller keeps scene + model together.
  return { scene, bones, model };
}

export function createRealPair(file = MODEL): RealPair {
  const gltf = readGltf(file);
  const source = createSourceRig();
  const make = (): RealFigure => {
    const figure = buildFigure(gltf);
    figure.model = buildRetargetModel(figure.scene, source);
    return figure;
  };
  return { source, you: make(), them: make() };
}

/** Bind-pose bone world positions, for calibration and tests. */
export function bindPositions(figure: RealFigure): Map<string, THREE.Vector3> {
  figure.scene.updateMatrixWorld(true);
  const out = new Map<string, THREE.Vector3>();
  for (const [name, bone] of figure.bones) out.set(name, bone.getWorldPosition(new THREE.Vector3()));
  return out;
}

export function applyRealPose(pair: RealPair, figure: RealFigure, pose: FigurePose): void {
  const result = retargetPose(figure.model, pair.source, pose, 1);
  applyRetarget(figure.model, result, figure.scene);
  figure.scene.updateMatrixWorld(true);
}

/** World position of a bone's origin. Needs fresh matrices. */
export function bonePosition(figure: RealFigure, bone: string): THREE.Vector3 {
  const b = figure.bones.get(bone);
  if (!b) throw new Error(`GLB has no bone ${bone}`);
  return b.getWorldPosition(new THREE.Vector3());
}

export const REAL_BONE: Readonly<Record<JointName, string>> = BONE_MAP;

/** Anatomical frame of a figure: x = figure's left, y = up the body, z = forward out of the chest. */
export function bodyFrame(figure: RealFigure): THREE.Quaternion {
  const pelvis = bonePosition(figure, "pelvis");
  const spine = bonePosition(figure, "spine_01").sub(pelvis);
  const left = bonePosition(figure, "upperarm_l").sub(bonePosition(figure, "upperarm_r"));
  const up = spine.lengthSq() > 1e-8 ? spine.normalize() : new THREE.Vector3(0, 1, 0);
  let x = left.sub(up.clone().multiplyScalar(left.dot(up)));
  if (x.lengthSq() < 1e-8) x = new THREE.Vector3(1, 0, 0);
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, up).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
}

export interface ProxySphere { center: THREE.Vector3; radius: number; bone: string }

const SEGMENT_RADII: ReadonlyArray<{ bone: string; child: string | null; radius: number; samples: number }> = [
  { bone: "pelvis", child: null, radius: 0.13, samples: 1 },
  { bone: "spine_01", child: "spine_03", radius: 0.115, samples: 3 },
  { bone: "spine_03", child: "neck_01", radius: 0.125, samples: 3 },
  { bone: "Head", child: null, radius: 0.105, samples: 1 },
  { bone: "thigh_l", child: "calf_l", radius: 0.075, samples: 3 }, { bone: "calf_l", child: "foot_l", radius: 0.06, samples: 3 }, { bone: "foot_l", child: "ball_l", radius: 0.05, samples: 2 },
  { bone: "thigh_r", child: "calf_r", radius: 0.075, samples: 3 }, { bone: "calf_r", child: "foot_r", radius: 0.06, samples: 3 }, { bone: "foot_r", child: "ball_r", radius: 0.05, samples: 2 },
  { bone: "upperarm_l", child: "lowerarm_l", radius: 0.055, samples: 3 }, { bone: "lowerarm_l", child: "hand_l", radius: 0.045, samples: 3 }, { bone: "hand_l", child: null, radius: 0.042, samples: 1 },
  { bone: "upperarm_r", child: "lowerarm_r", radius: 0.055, samples: 3 }, { bone: "lowerarm_r", child: "hand_r", radius: 0.045, samples: 3 }, { bone: "hand_r", child: null, radius: 0.042, samples: 1 },
];

/** Coarse sphere proxies for a collision/interpenetration check. */
export function proxySpheres(figure: RealFigure): ProxySphere[] {
  const out: ProxySphere[] = [];
  for (const def of SEGMENT_RADII) {
    const start = bonePosition(figure, def.bone);
    const end = def.child ? bonePosition(figure, def.child) : start;
    const samples = def.samples;
    for (let i = 0; i < samples; i++) {
      const t = samples === 1 ? 0 : i / (samples - 1);
      out.push({ center: start.clone().lerp(end, t), radius: def.radius, bone: def.bone });
    }
  }
  return out;
}

/** A point on a body part, in the same terms the contact data uses. `along` goes from the joint toward its bone tip. */
export function realPoint(figure: RealFigure, joint: ContactJoint, along = 0, offset: Vec3 = [0, 0, 0], frame: ContactFrame = "body"): THREE.Vector3 {
  const origin = joint === "pelvis" ? bonePosition(figure, "pelvis") : bonePosition(figure, REAL_BONE[joint]);
  const tip = joint === "pelvis" ? origin : realTip(figure, joint);
  const point = origin.clone().addScaledVector(tip.clone().sub(origin), along);
  point.add(new THREE.Vector3(...offset).applyQuaternion(frameAt(figure, joint, frame)));
  return point;
}

/** The anatomical frame a contact offset is expressed in. */
function frameAt(figure: RealFigure, joint: ContactJoint, frame: ContactFrame): THREE.Quaternion {
  const body = bodyFrame(figure);
  if (frame === "body" || joint === "pelvis") return body;
  const origin = bonePosition(figure, REAL_BONE[joint]);
  const up = frame === "chest"
    ? bonePosition(figure, joint === "chest" || joint === "torso" ? "neck_01" : "Head").sub(origin)
    : realTip(figure, joint).sub(origin);
  if (up.lengthSq() < 1e-8) return body;
  up.normalize();
  const left = new THREE.Vector3(1, 0, 0).applyQuaternion(body);
  left.addScaledVector(up, -left.dot(up));
  if (left.lengthSq() < 1e-8) left.set(1, 0, 0);
  left.normalize();
  const forward = new THREE.Vector3().crossVectors(left, up).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, forward));
}

const TIP: Record<JointName, { joint?: JointName; local?: Vec3 }> = {
  torso: { joint: "chest" },
  chest: { joint: "neck" },
  neck: { joint: "head" },
  head: { local: [0, 0.12, 0] },
  l_arm: { joint: "l_elbow" },
  l_elbow: { joint: "l_wrist" },
  l_wrist: { local: [0, 0.12, 0] },
  r_arm: { joint: "r_elbow" },
  r_elbow: { joint: "r_wrist" },
  r_wrist: { local: [0, 0.12, 0] },
  l_leg: { joint: "l_knee" },
  l_knee: { joint: "l_ankle" },
  l_ankle: { local: [0, 0.16, 0] },
  r_leg: { joint: "r_knee" },
  r_knee: { joint: "r_ankle" },
  r_ankle: { local: [0, 0.16, 0] },
};

function realTip(figure: RealFigure, joint: JointName): THREE.Vector3 {
  const spec = TIP[joint];
  if (spec.joint) return bonePosition(figure, REAL_BONE[spec.joint]);
  const bone = figure.bones.get(REAL_BONE[joint]);
  if (!bone) throw new Error(`GLB has no bone ${REAL_BONE[joint]}`);
  return bone.localToWorld(new THREE.Vector3(...(spec.local ?? [0, 0, 0])));
}
