/** Shared building blocks for pose specs. World frame: y up, mat y = 0, the fight runs along z, the learner starts at -z. */
import { DIMS, type Vec3 } from "../rig.ts";
import * as THREE from "three";
import type { Anchor, Ctx, FigSpec, FigureKey, FootTarget, HandTarget, PoseSpec, Pt, TargetSpec } from "./solve.ts";
import type { ContactFrame } from "../contacts.ts";
import { quaternionToRoot } from "../../../three/skeleton.ts";

export const H = DIMS.standHeight;
/** Ankle height with the sole flat on the mat. */
export const ANKLE = 0.09;

const rad = (d: number) => (d * Math.PI) / 180;
/** Horizontal unit direction for a yaw angle (0 = +z, 90 = +x). */
export const yawDir = (deg: number): Vec3 => [Math.sin(rad(deg)), 0, Math.cos(rad(deg))];

/** Point on a body part in the part's own frame. */
export const on = (fig: FigureKey, joint: Anchor, local: Vec3 = [0, 0, 0]): Pt => (c: Ctx) => c.at(fig, joint, local);

const BONE_TIP: Record<Exclude<Anchor, "pelvis">, { joint?: Exclude<Anchor, "pelvis">; local?: Vec3 }> = {
  torso: { joint: "chest" }, chest: { joint: "neck" }, neck: { joint: "head" }, head: { local: [0, 0.12, 0] },
  l_arm: { joint: "l_elbow" }, l_elbow: { joint: "l_wrist" }, l_wrist: { local: [0, -0.12, 0] },
  r_arm: { joint: "r_elbow" }, r_elbow: { joint: "r_wrist" }, r_wrist: { local: [0, -0.12, 0] },
  l_leg: { joint: "l_knee" }, l_knee: { joint: "l_ankle" }, l_ankle: { local: [0, 0, 0.16] },
  r_leg: { joint: "r_knee" }, r_knee: { joint: "r_ankle" }, r_ankle: { local: [0, 0, 0.16] },
};

/**
 * A point on the body in anatomical terms: `along` from the joint toward its bone tip, plus an offset in the
 * figure's own frame (x = its left, y = up the body, z = forward). This is the same anchor semantics as the
 * contact data, so an authored target and its contact describe the same point.
 */
export const bodyPoint = (fig: FigureKey, joint: Anchor, along = 0, offset: Vec3 = [0, 0, 0], frame: ContactFrame = "body"): Pt => (c: Ctx) => {
  const origin = c.at(fig, joint);
  let tip: Vec3 = origin;
  if (joint !== "pelvis") {
    const spec = BONE_TIP[joint];
    tip = spec.joint ? c.at(fig, spec.joint) : c.at(fig, joint, spec.local!);
  }
  const point = origin.map((v, i) => v + (tip[i]! - v) * along) as Vec3;
  const base = c.at(fig, "pelvis");
  let shift = c.at(fig, "pelvis", offset);
  if (frame !== "body") shift = frameOffset(c, fig, joint, frame, tip, offset);
  return [point[0] + shift[0] - base[0], point[1] + shift[1] - base[1], point[2] + shift[2] - base[2]];
};

/** World displacement of an offset in a contact frame (body, chest or the anchored bone). */
function frameOffset(c: Ctx, fig: FigureKey, joint: Anchor, frame: ContactFrame, tip: Vec3, offset: Vec3): Vec3 {
  if (joint === "pelvis") return c.at(fig, "pelvis", offset);
  const origin = c.at(fig, joint);
  const up = frame === "chest"
    ? unit(c.at(fig, joint === "chest" || joint === "torso" ? "neck" : "head").map((v, i) => v - origin[i]!) as Vec3)
    : unit(tip.map((v, i) => v - origin[i]!) as Vec3);
  const left = unit((c.at(fig, "pelvis", [1, 0, 0]).map((v, i) => v - c.at(fig, "pelvis")[i]!) as Vec3));
  const x = unit(left.map((v, i) => v - up[i]! * dot(left, up)) as Vec3);
  const z = unit(cross(x, up));
  const world = [x[0] * offset[0] + up[0] * offset[1] + z[0] * offset[2], x[1] * offset[0] + up[1] * offset[1] + z[1] * offset[2], x[2] * offset[0] + up[2] * offset[1] + z[2] * offset[2]] as Vec3;
  return c.at(fig, "pelvis", world);
}

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v);
  return length < 1e-9 ? [0, 1, 0] : [v[0] / length, v[1] / length, v[2] / length];
};
/** Direction in a body part's frame. */
export const dirOf = (fig: FigureKey, joint: Anchor, local: Vec3): Pt => (c: Ctx) => c.dir(fig, joint, local);

export const hand = (to: Pt, elbow?: Pt, fingers?: Pt): HandTarget => ({ to, ...(elbow ? { elbow } : {}), ...(fingers ? { fingers } : {}) });
export const foot = (to: Pt, o: Omit<FootTarget, "to"> = {}): FootTarget => ({ to, ...o });
/** Sole flat on the mat at (x, z), toes along yaw. */
export const flat = (x: number, z: number, yaw: number, knee?: Pt): FootTarget => ({ to: [x, ANKLE, z], toe: yawDir(yaw), ...(knee ? { knee } : {}) });

/** Upright figure at (x, z) facing `yaw`. `crouch` lowers the pelvis. */
export function stand(x: number, z: number, yaw: number, o: Partial<FigSpec> = {}, crouch = 0): FigSpec {
  return { hips: [x, H - crouch, z], rot: [0, yaw, 0], ...o };
}

/** Face up. `head` is the horizontal direction (yaw convention above) the head points to. Pelvis rests on the mat. */
export function supine(x: number, z: number, head: number, o: Partial<FigSpec> = {}): FigSpec {
  return { hips: [x, 0.125, z], rot: [-90, head + 180, 0], ...o };
}
/** Face down, head toward `head`. */
export function prone(x: number, z: number, head: number, o: Partial<FigSpec> = {}): FigSpec {
  return { hips: [x, 0.125, z], rot: [90, head, 0], ...o };
}

/** The figure's left horizontal direction for a yaw (yaw 0 faces +z, left is +x). */
export const leftDir = (deg: number): Vec3 => [Math.cos(rad(deg)), 0, -Math.sin(rad(deg))];
const mix = (...parts: Array<[number, Vec3]>): Vec3 => parts.reduce<Vec3>((acc, [k, v]) => [acc[0] + k * v[0], acc[1] + k * v[1], acc[2] + k * v[2]], [0, 0, 0]);
export { mix };

/** Build a PoseSpec from the specs of two roles; `a` says who plays role A (`sa`). */
export function duo(a: FigureKey, sa: FigSpec, sb: FigSpec, extra: Omit<PoseSpec, "you" | "them" | "targets"> & { targets?: TargetSpec[] } = {}): PoseSpec {
  const b = other(a);
  const order = extra.order ?? [b, a].flatMap(k => ["lh", "rh", "lf", "rf"].map(p => `${k}.${p}`));
  const targets = extra.targets?.map(t => ({ fig: t.who === "a" ? a : b, joint: t.joint, to: t.to, ...(t.weight === undefined ? {} : { weight: t.weight }) }));
  const { targets: _targets, ...rest } = extra;
  void _targets;
  return a === "you" ? { you: sa, them: sb, ...rest, order, ...(targets ? { targets } : {}) } : { you: sb, them: sa, ...rest, order, ...(targets ? { targets } : {}) };
}
export const other = (k: FigureKey): FigureKey => (k === "you" ? "them" : "you");

/**
 * Kneeling upright at (x, z) facing `yaw`: both shins on the mat behind the knees. `width` is the knee spacing,
 * `lean` bends the spine forward. Per-leg overrides replace a leg with a posted foot, etc.
 */
export function kneel(x: number, z: number, yaw: number, o: Partial<FigSpec> = {}, opts: { width?: number; lean?: number; hipsY?: number; lf?: FootTarget | null; rf?: FootTarget | null } = {}): FigSpec {
  const width = opts.width ?? 0.24;
  const f = yawDir(yaw), l = leftDir(yaw);
  const hipsY = opts.hipsY ?? 0.54;
  const leg = (side: 1 | -1): FootTarget => {
    const kx = x + side * (width / 2) * l[0] , kz = z + side * (width / 2) * l[2];
    return { to: [kx - f[0] * 0.4, 0.1, kz - f[2] * 0.4], toe: mix([0.8, [-f[0], 0, -f[2]]], [0.6, [0, -1, 0]]), up: [0, -1, 0], knee: [f[0], -1, f[2]] };
  };
  const spec: FigSpec = { hips: [x, hipsY, z], rot: [0, yaw, 0], ...(opts.lean ? { bend: [opts.lean, 0, 0] as Vec3 } : {}), ...o };
  if (opts.lf !== null) spec.lf = opts.lf ?? leg(1);
  if (opts.rf !== null) spec.rf = opts.rf ?? leg(-1);
  return spec;
}

/**
 * Root rotation from where the figure's own axes should point in the world: `up` = head direction, `front` = chest direction.
 * Lets a pose say "lying on my left side, head toward -z, chest toward +x" without thinking in Euler angles.
 */
export function rotFromAxes(up: Vec3, front: Vec3): Vec3 {
  const y = new THREE.Vector3(...up).normalize();
  const f = new THREE.Vector3(...front);
  const z = f.sub(y.clone().multiplyScalar(f.dot(y))).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return quaternionToRoot(q).map(v => Math.round(v * 10) / 10) as Vec3;
}

/** Both legs straight out along the mat at (x, z) from a pelvis on the floor, toes up. `dir` is the unit direction (default +z). */
export function straightLegs(hipsX: number, hipsZ: number, dir: Vec3 = [0, 0, 1], spread = 0.17): { lf: FootTarget; rf: FootTarget } {
  const side = (s: 1 | -1): FootTarget => ({
    to: [hipsX + s * spread + dir[0] * 0.8, 0.1, hipsZ + dir[2] * 0.8],
    knee: [0, 1, 0], toe: [dir[0] * 0.3, 1, dir[2] * 0.3], up: [-dir[0], 0.2, -dir[2]],
  });
  return { lf: side(1), rf: side(-1) };
}
