/**
 * Contact fitting for the pose build: after the ordinary IK authoring, nudge the data-rig parameters until every
 * named contact is within its tolerance on the REAL Quaternius skeleton (real bone lengths, real bind frames).
 *
 * The fit is a coordinate-descent pass over only the joints on the path to each moved anchor plus the pelvis
 * transform. It stays close to the authored pose (a weak prior) and clamps every joint to its anatomical limits.
 */
import * as THREE from "three";
import type { Pose, FigurePose } from "../../types.ts";
import { JOINT_BY_NAME, clampJoint, jointTriple, jointValue, type JointName, type Vec3 } from "../rig.ts";
import { quaternionToRoot, rootQuaternion } from "../../../three/skeleton.ts";
import type { Contact, ContactAnchor, ContactJoint } from "../contacts.ts";
import { applyRealPose, realPoint, type RealFigure, type RealPair } from "./realRig.ts";

export interface ContactDistance {
  id: string;
  distance: number;
  tol: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
}

export interface ContactFitResult {
  pose: Pose;
  distances: ContactDistance[];
  maxDistance: number;
  /** Number of solver moves accepted, for the build log. */
  moves: number;
}

const PATH: Readonly<Record<ContactJoint, readonly JointName[]>> = {
  pelvis: [],
  torso: ["torso"],
  chest: ["torso", "chest"],
  neck: ["torso", "chest", "neck"],
  head: ["torso", "chest", "neck", "head"],
  l_arm: ["torso", "chest", "l_arm"], r_arm: ["torso", "chest", "r_arm"],
  l_elbow: ["torso", "chest", "l_arm", "l_elbow"], r_elbow: ["torso", "chest", "r_arm", "r_elbow"],
  l_wrist: ["torso", "chest", "l_arm", "l_elbow", "l_wrist"], r_wrist: ["torso", "chest", "r_arm", "r_elbow", "r_wrist"],
  l_leg: ["l_leg"], r_leg: ["r_leg"],
  l_knee: ["l_leg", "l_knee"], r_knee: ["r_leg", "r_knee"],
  l_ankle: ["l_leg", "l_knee", "l_ankle"], r_ankle: ["r_leg", "r_knee", "r_ankle"],
};

function distanceOf(pair: RealPair, contact: Contact): ContactDistance {
  const [a, b] = contactPoints(pair, contact);
  return { id: contact.id, distance: Math.max(0, a.distanceTo(b) - (contact.pad ?? 0.1)), tol: contact.tol, a, b };
}

/** The closest points for a contact, by kind: point-point, point-bone, or bone-bone. */
function contactPoints(pair: RealPair, contact: Contact): [THREE.Vector3, THREE.Vector3] {
  const figureA = contact.a.fig === "you" ? pair.you : pair.them;
  const figureB = contact.b.fig === "you" ? pair.you : pair.them;
  const pointA = () => pointOf(pair, contact.a);
  const pointB = () => pointOf(pair, contact.b);
  if (contact.kind === "segment") {
    const [a0, a1] = segmentOf(figureA, contact.a);
    const [b0, b1] = segmentOf(figureB, contact.b);
    const [pa, pb] = closestSegments(a0, a1, b0, b1);
    return [pa, pb];
  }
  if (contact.kind === "point-segment") {
    const a = pointA();
    const [b0, b1] = segmentOf(figureB, contact.b);
    return [a, closestOnSegment(a, b0, b1)];
  }
  return [pointA(), pointB()];
}

const segmentOf = (figure: RealFigure, anchor: ContactAnchor): [THREE.Vector3, THREE.Vector3] => {
  const origin = realPoint(figure, anchor.joint, 0, anchor.offset ?? [0, 0, 0], anchor.frame ?? "body");
  const tip = realPoint(figure, anchor.joint, 1, anchor.offset ?? [0, 0, 0], anchor.frame ?? "body");
  return [origin, tip];
};

function pointOf(pair: RealPair, anchor: ContactAnchor): THREE.Vector3 {
  const figure = anchor.fig === "you" ? pair.you : pair.them;
  return realPoint(figure, anchor.joint, anchor.along ?? 0, anchor.offset ?? [0, 0, 0], anchor.frame ?? "body");
}

/** Measure every contact after applying both figures. Leaves the pair posed. */
export function measureContacts(pair: RealPair, pose: Pose, contacts: readonly Contact[]): ContactDistance[] {
  applyRealPose(pair, pair.you, pose.you);
  applyRealPose(pair, pair.them, pose.them);
  return contacts.map(contact => distanceOf(pair, contact));
}

type Axis = "pitch" | "yaw" | "roll";

interface Param {
  kind: "root" | "joint";
  index: number;
  axis?: Axis;
  joint?: JointName;
}

const ROOT_AXES: Axis[] = ["pitch", "yaw", "roll"];
const ROOT_ORIGIN = new THREE.Vector3(0, 0, 0);

const TIP_JOINT: Partial<Record<ContactJoint, JointName>> = {
  torso: "chest", chest: "neck", neck: "head", l_arm: "l_elbow", l_elbow: "l_wrist",
  r_arm: "r_elbow", r_elbow: "r_wrist", l_leg: "l_knee", l_knee: "l_ankle", r_leg: "r_knee", r_knee: "r_ankle",
};

function paramsFor(pose: FigurePose, anchors: readonly ContactAnchor[], extraJoints: readonly JointName[] = []): Param[] {
  const joints = new Set<JointName>(extraJoints);
  for (const anchor of anchors) for (const joint of PATH[anchor.joint]) joints.add(joint);
  const params: Param[] = [0, 1, 2].map(index => ({ kind: "root", index }));
  // Root ORIENTATION is authored, not fitted: a contact must never satisfy itself by tipping a figure over.
  // The contact data carries the orientation constraints (see constraints.ts) and the tests catch a wrong root.
  void ROOT_AXES;
  for (const joint of joints) {
    const def = JOINT_BY_NAME[joint];
    const n = def.kind === "hinge" ? 1 : 3;
    for (let i = 0; i < n; i++) params.push({ kind: "joint", index: i, joint });
  }
  // `pose` documents the parameterization for future extensions; the compile-time check keeps it honest.
  void pose;
  return params;
}

function readParam(pose: FigurePose, param: Param): number {
  if (param.kind === "root") {
    if (param.axis) return quaternionToRoot(rootQuaternion(pose.rotation))[ROOT_AXES.indexOf(param.axis)] ?? 0;
    return pose.position[param.index] ?? 0;
  }
  return jointTriple(jointValue(param.joint!, pose.joints))[param.index] ?? 0;
}

function writeParam(pose: FigurePose, param: Param, value: number): FigurePose {
  const next: FigurePose = { position: [...pose.position], rotation: [...pose.rotation], joints: { ...pose.joints } };
  if (param.kind === "root") {
    if (param.axis) {
      const euler = quaternionToRoot(rootQuaternion(pose.rotation));
      euler[ROOT_AXES.indexOf(param.axis)] = value;
      next.rotation = euler;
    } else {
      next.position[param.index] = value;
    }
    return next;
  }
  const name = param.joint!;
  const current = jointTriple(jointValue(name, pose.joints));
  current[param.index] = value;
  const def = JOINT_BY_NAME[name];
  const clamped = clampJoint(name, def.kind === "hinge" ? current[0] : current);
  next.joints[name] = clamped;
  return next;
}

function scaleOf(param: Param): number {
  if (param.kind === "root") return param.axis ? 1.5 : 0.01;
  return 2.5;
}

interface Term { contact: Contact; anchor: ContactAnchor; reference: ContactAnchor }

function termsMovedBy(contacts: readonly Contact[], side: "you" | "them"): Term[] {
  const out: Term[] = [];
  for (const contact of contacts) {
    if (contact.move === "both" || (contact.move === "a" && contact.a.fig === side) || (contact.move === "b" && contact.b.fig === side)) {
      const anchor = contact.a.fig === side ? contact.a : contact.b;
      const reference = contact.a.fig === side ? contact.b : contact.a;
      out.push({ contact, anchor, reference });
    }
  }
  return out;
}

/**
 * Fit contacts by coordinate descent. Returns the corrected pose and the measured residuals. The pair is left at
 * the final pose, so a caller that renders immediately sees the result.
 */
export function fitContacts(pair: RealPair, pose: Pose, contacts: readonly Contact[], options: { sweeps?: number } = {}): ContactFitResult {
  const current: Pose = { ...pose, you: structuredClone(pose.you), them: structuredClone(pose.them) };
  applyRealPose(pair, pair.you, current.you);
  applyRealPose(pair, pair.them, current.them);
  if (!contacts.length) return { pose: current, distances: [], maxDistance: 0, moves: 0 };

  const sweepCount = options.sweeps ?? 60;
  let moves = 0;
  for (const side of ["you", "them"] as const) {
    const terms = termsMovedBy(contacts, side);
    if (!terms.length) continue;
    const anchors = terms.map(t => t.anchor);
    // A segment anchor on the moving figure also needs the joint that bends its far end (a thigh needs the
    // knee, a torso the chest). The reference figure never contributes parameters.
    const extra = terms.flatMap(t => {
      if (t.contact.kind !== "segment" && t.contact.kind !== "point-segment") return [];
      const tip = TIP_JOINT[t.anchor.joint];
      return tip ? [tip] : [];
    });
    const params = paramsFor(side === "you" ? current.you : current.them, anchors, extra);
    const original = side === "you" ? pose.you : pose.them;
    const regularize = (candidate: FigurePose): number => {
      let loss = 0;
      for (const param of params) {
        const delta = readParam(candidate, param) - readParam(original, param);
        loss += 0.00001 * Math.pow(delta / scaleOf(param), 2);
      }
      return loss;
    };
    const loss = (candidate: FigurePose): number => {
      applyRealPose(pair, side === "you" ? pair.you : pair.them, candidate);
      let total = regularize(candidate);
      for (const term of terms) {
        const [a, b] = contactPoints(pair, term.contact);
        total += Math.pow(Math.max(0, a.distanceTo(b) - (term.contact.pad ?? 0.1) - Math.min(term.contact.tol * 0.45, 0.02)), 2);
      }
      const pelvis = side === "you" ? pair.you : pair.them;
      const y = pelvis.bones.get("pelvis")?.getWorldPosition(new THREE.Vector3()).y ?? 0;
      if (y < 0.08) total += Math.pow(0.08 - y, 2) * 20;
      // A contact must never be bought by pushing a knee, foot, hand or head through the mat: hidden limbs make
      // the pose unreadable even when the named anchors are close.
      for (const bone of ["calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r", "hand_l", "hand_r", "Head"]) {
        const p = pelvis.bones.get(bone)?.getWorldPosition(new THREE.Vector3());
        if (p && p.y < 0.02) total += Math.pow(0.02 - p.y, 2) * 200;
      }
      return total;
    };
    let best = side === "you" ? current.you : current.them;
    let bestLoss = loss(best);
    for (let sweep = 0; sweep < sweepCount; sweep++) {
      let improved = false;
      for (const param of params) {
        const base = readParam(best, param);
        const step = scaleOf(param) / (1 + sweep * 0.55);
        for (const delta of [step, -step, step * 0.45, -step * 0.45]) {
          const candidate = writeParam(best, param, base + delta);
          const candidateLoss = loss(candidate);
          if (candidateLoss + 1e-9 < bestLoss) {
            best = candidate;
            bestLoss = candidateLoss;
            improved = true;
            moves++;
            break;
          }
        }
      }
      applyRealPose(pair, side === "you" ? pair.you : pair.them, best);
      if (!improved) break;
    }
    if (side === "you") current.you = best; else current.them = best;
  }
  applyRealPose(pair, pair.you, current.you);
  applyRealPose(pair, pair.them, current.them);
  const distances = contacts.map(contact => distanceOf(pair, contact));
  return { pose: current, distances, maxDistance: Math.max(0, ...distances.map(d => d.distance)), moves };
}

/** Closest point on segment [a, b] to p. */
function closestOnSegment(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 {
  const ab = b.clone().sub(a);
  const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / Math.max(1e-12, ab.lengthSq()), 0, 1);
  return a.clone().addScaledVector(ab, t);
}

/** Closest points between two segments (Ericson, Real-Time Collision Detection, 5.1.9). */
function closestSegments(p1: THREE.Vector3, q1: THREE.Vector3, p2: THREE.Vector3, q2: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s: number, t: number;
  const EPS = 1e-9;
  if (a <= EPS && e <= EPS) return [p1.clone(), p2.clone()];
  if (a <= EPS) {
    s = 0;
    t = THREE.MathUtils.clamp(f / e, 0, 1);
  } else {
    const c = d1.dot(r);
    if (e <= EPS) {
      t = 0;
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else {
      const b = d1.dot(d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1); }
    }
  }
  return [p1.clone().addScaledVector(d1, s), p2.clone().addScaledVector(d2, t)];
}

/** Round-trip a fitted pose through the plain JSON the generated file stores, so `npm run poses:build` is stable. */
export function tidyFigure(figure: FigurePose): FigurePose {
  const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
  const joints: FigurePose["joints"] = {};
  for (const [name, value] of Object.entries(figure.joints)) {
    joints[name] = typeof value === "number" ? round(value, 1) : (value as Vec3).map(n => round(n, 1)) as Vec3;
  }
  return { position: figure.position.map(n => round(n, 3)) as Vec3, rotation: figure.rotation.map(n => round(n, 1)) as Vec3, joints };
}
