/**
 * The articulated figure's skeleton as pure data (no three.js), shared by the viewer, the pose resolver,
 * the joint-limit clamp and the pose authoring tool.
 *
 * Frames. Metres, y up, the mat is y = 0. A figure at rest faces +z; its LEFT side is +x. Each joint has a
 * local frame inside its parent bone. Spine and head bones point +y from their joint, limbs point -y, and the
 * foot points +z.
 *
 * Joint values (`FigurePose.joints`). Ball joints are `[flex, side, twist]` in degrees, composed as
 * `Rx(flex) · Rz(side) · Ry(twist)` (three.js Euler order "XZY") after applying per-joint signs so the numbers
 * read naturally and left/right use the same numbers:
 *   spine/neck/head: flex + = bend forward, side + = bend to the figure's left, twist + = turn to the left.
 *   arm / hip:       flex + = raise forward, side + = away from the body (abduct), twist + = outward rotation.
 *   wrist:           flex + = hand forward, side + = hand away from the body, twist + = outward rotation.
 *   ankle:           flex + = toes down (plantarflex), side + = sole turns inward (inversion), twist + = toe out.
 * Hinges (elbow, knee) are a single number: flexion in degrees (0 = straight), or `[flex, 0, 0]`.
 * Unset joints take `DEFAULT_JOINTS`.
 *
 * Root. `position` is the pelvis centre; `rotation` is `[pitch, yaw, roll]` in degrees applied as three.js
 * Euler order "YXZ" (yaw about world y outermost): pitch +90 = lying face-down with the head toward +z (before
 * yaw), -90 = lying face-up with the head toward -z.
 */

export type JointName =
  | "torso" | "chest" | "neck" | "head"
  | "l_arm" | "l_elbow" | "l_wrist" | "r_arm" | "r_elbow" | "r_wrist"
  | "l_leg" | "l_knee" | "l_ankle" | "r_leg" | "r_knee" | "r_ankle";

export type Vec3 = [number, number, number];

export interface JointDef {
  name: JointName;
  parent: JointName | "root";
  /** Position of this joint's origin in the parent's frame, metres. */
  offset: Vec3;
  kind: "ball" | "hinge";
  /** Multiplies [flex, side, twist] before they become Rx, Rz, Ry radians. For hinges only [0] counts. */
  signs: Vec3;
  /** Inclusive limits in the NATURAL (pre-sign) convention. Hinges use index 0 only. */
  min: Vec3;
  max: Vec3;
  /** Natural default values. */
  rest: Vec3;
}

const at = <T extends object>(j: T, offset: Vec3) => ({ ...j, offset });
const SPINE = (min: Vec3, max: Vec3) => ({ kind: "ball" as const, signs: [1, -1, 1] as Vec3, min, max, rest: [0, 0, 0] as Vec3 });
const limb = (side: 1 | -1, min: Vec3, max: Vec3, rest: Vec3 = [0, 0, 0]) => ({ kind: "ball" as const, signs: [-1, side, side] as Vec3, min, max, rest });
const hinge = (sign: 1 | -1, min: number, max: number, rest = 0) => ({ kind: "hinge" as const, signs: [sign, 0, 0] as Vec3, min: [min, 0, 0] as Vec3, max: [max, 0, 0] as Vec3, rest: [rest, 0, 0] as Vec3 });

/**
 * Bone lengths, matched to the realistic CC0 Quaternius skeleton (assets/models/quaternius-fighter.glb) so a data-rig
 * IK target lands on the same body point after retargeting. Real bind lengths: thigh 0.429, shin 0.459, foot 0.159,
 * upper arm 0.251, forearm 0.244; pelvis→spine_01 0.123, spine_01→spine_03 0.234, spine_03→neck 0.209.
 */
export const DIMS = {
  pelvisWidth: 0.21,
  hipDrop: 0.03,
  abdomen: 0.234,
  chest: 0.209,
  shoulderHalf: 0.212,
  shoulderRise: 0.144,
  shoulderBack: 0.072,
  neck: 0.08,
  headCentre: 0.10,
  upperArm: 0.251,
  forearm: 0.244,
  hand: 0.12,
  thigh: 0.429,
  shin: 0.459,
  ankleHeight: 0.085,
  footForward: 0.159,
  /** Pelvis centre height when standing with straight legs. */
  standHeight: 0.085 + 0.459 + 0.429 + 0.03,
} as const;

function side(prefix: "l" | "r"): JointDef[] {
  const s: 1 | -1 = prefix === "l" ? 1 : -1;
  const x = s * DIMS.shoulderHalf;
  return [
    { name: `${prefix}_arm`, parent: "chest", ...at(limb(s, [-70, -80, -150], [185, 95, 150], [0, 7, 0]), [x, DIMS.shoulderRise, -DIMS.shoulderBack]) },
    { name: `${prefix}_elbow`, parent: `${prefix}_arm`, ...at(hinge(-1, -5, 152, 14), [0, -DIMS.upperArm, 0]) },
    { name: `${prefix}_wrist`, parent: `${prefix}_elbow`, ...at(limb(s, [-85, -45, -90], [85, 45, 90]), [0, -DIMS.forearm, 0]) },
    { name: `${prefix}_leg`, parent: "root", ...at(limb(s, [-35, -50, -50], [145, 85, 65]), [s * DIMS.pelvisWidth / 2, -DIMS.hipDrop, 0]) },
    { name: `${prefix}_knee`, parent: `${prefix}_leg`, ...at(hinge(1, -3, 158, 2), [0, -DIMS.thigh, 0]) },
    { name: `${prefix}_ankle`, parent: `${prefix}_knee`, ...at({ kind: "ball", signs: [1, s, s], min: [-50, -35, -60], max: [70, 35, 60], rest: [0, 0, 0] }, [0, -DIMS.shin, 0]) },
  ] as JointDef[];
}

const [lArm, lElbow, lWrist, lLeg, lKnee, lAnkle] = side("l") as [JointDef, JointDef, JointDef, JointDef, JointDef, JointDef];
const [rArm, rElbow, rWrist, rLeg, rKnee, rAnkle] = side("r") as [JointDef, JointDef, JointDef, JointDef, JointDef, JointDef];

/** Parents always come before children. */
export const JOINT_DEFS: readonly JointDef[] = [
  { name: "torso", parent: "root", offset: [0, 0.09, 0], ...SPINE([-35, -30, -35], [75, 30, 35]) },
  { name: "chest", parent: "torso", offset: [0, DIMS.abdomen, 0], ...SPINE([-25, -28, -45], [45, 28, 45]) },
  { name: "neck", parent: "chest", offset: [0, DIMS.chest, 0], ...SPINE([-45, -40, -70], [60, 40, 70]) },
  { name: "head", parent: "neck", offset: [0, DIMS.neck, 0], ...SPINE([-35, -30, -45], [40, 30, 45]) },
  lArm, lElbow, lWrist, rArm, rElbow, rWrist,
  lLeg, lKnee, lAnkle, rLeg, rKnee, rAnkle,
];

export const JOINT_NAMES: readonly JointName[] = JOINT_DEFS.map(j => j.name);
export const JOINT_BY_NAME: Readonly<Record<JointName, JointDef>> = Object.fromEntries(JOINT_DEFS.map(j => [j.name, j])) as Record<JointName, JointDef>;

/** Default pose of every joint (relaxed standing): natural convention, ball joints as triples, hinges as a number. */
export const DEFAULT_JOINTS: Readonly<Record<JointName, Vec3 | number>> = Object.fromEntries(
  JOINT_DEFS.map(j => [j.name, j.kind === "hinge" ? j.rest[0] : [...j.rest]]),
) as Record<JointName, Vec3 | number>;

export const ROOT_ROTATION_ORDER = "YXZ" as const;
export const BALL_ORDER = "XZY" as const;

export function isJointName(name: string): name is JointName {
  return Object.hasOwn(JOINT_BY_NAME, name);
}

/** Mirror a joint name to the other body side (`l_arm` ↔ `r_arm`); central joints map to themselves. */
export function mirrorJoint(name: JointName): JointName {
  if (name.startsWith("l_")) return `r_${name.slice(2)}` as JointName;
  if (name.startsWith("r_")) return `l_${name.slice(2)}` as JointName;
  return name;
}

// ---- joint value helpers (pure) --------------------------------------------------------------------

const num = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);

/** A joint value as a natural triple: hinges become `[flex, 0, 0]`. Missing or non-finite components are 0. */
export function jointTriple(value: Vec3 | number | undefined): Vec3 {
  if (typeof value === "number") return [num(value), 0, 0];
  if (!value) return [0, 0, 0];
  return [num(value[0]), num(value[1]), num(value[2])];
}

/** The pose value of a joint with defaults applied, in the joint's own shape (number for hinges, triple for ball joints). */
export function jointValue(name: JointName, joints: Record<string, Vec3 | number> | undefined): Vec3 | number {
  const given = joints?.[name];
  if (given === undefined) return DEFAULT_JOINTS[name];
  const t = jointTriple(given);
  return JOINT_BY_NAME[name].kind === "hinge" ? t[0] : t;
}

/** Clamp one joint to its anatomical limits. Hinges stay numbers, ball joints stay triples. */
export function clampJoint(name: JointName, value: Vec3 | number): Vec3 | number {
  const def = JOINT_BY_NAME[name];
  const t = jointTriple(value);
  const c = (i: 0 | 1 | 2) => Math.min(def.max[i], Math.max(def.min[i], t[i]));
  return def.kind === "hinge" ? c(0) : [c(0), c(1), c(2)];
}

/** True when every component is inside the joint's limits (with a small epsilon). */
export function withinLimits(name: JointName, value: Vec3 | number, eps = 0.5): boolean {
  const def = JOINT_BY_NAME[name];
  const t = jointTriple(value);
  const n = def.kind === "hinge" ? 1 : 3;
  for (let i = 0; i < n; i++) if (t[i]! < def.min[i]! - eps || t[i]! > def.max[i]! + eps) return false;
  return true;
}
