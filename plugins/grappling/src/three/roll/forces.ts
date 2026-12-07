/**
 * Semantic sim forces → physical forces and arrows. `Force` says who pushes what, in words; this module turns
 * that into an impulse on the target segment, the equal-and-opposite reaction on the actor, a torque for twists,
 * and a display arrow. Pure vectors: no three.js objects, no physics engine.
 */
import * as THREE from "three";
import type { BodyPart, Control, ControlKind, Force, ForceDir, Side } from "../../sim/types.ts";
import { PART_BONE, partSegment, type SegmentKey } from "./segments.ts";

export interface PartAnchor {
  position: THREE.Vector3;
  /** Left/right limb candidate positions, for near/far resolution. */
  left?: THREE.Vector3;
  right?: THREE.Vector3;
  /** Reference point that "near" is measured against (the other athlete's pelvis). */
  reference?: THREE.Vector3;
}

/**
 * Resolve near/far to a concrete side: near = the limb closest to the other athlete, far = the farthest.
 * Central parts return "l" (the segment ignores the side).
 */
export function resolveSide(part: BodyPart, anchor: PartAnchor): "l" | "r" {
  const side = part.startsWith("near-") ? "near" : part.startsWith("far-") ? "far" : null;
  if (!side || !anchor.left || !anchor.right) return "l";
  const ref = anchor.reference ?? new THREE.Vector3();
  const dl = anchor.left.distanceToSquared(ref);
  const dr = anchor.right.distanceToSquared(ref);
  if (side === "near") return dl <= dr ? "l" : "r";
  return dl > dr ? "l" : "r";
}

/** Where a semantic body part is, for arrows and highlights. */
export function partPosition(part: BodyPart, side: "l" | "r", boneWorld: (bone: string) => THREE.Vector3 | null): THREE.Vector3 {
  let bone = PART_BONE[part];
  if (part.startsWith("near-") || part.startsWith("far-")) bone = bone.replace(/_l$/, `_${side}`);
  return boneWorld(bone)?.clone() ?? new THREE.Vector3();
}

export interface ForceImpulse {
  /** Segment that receives the main push. */
  on: SegmentKey;
  /** Segment that applies it (and may receive the reaction). */
  from: SegmentKey;
  /** Force on the target body, newtons. */
  targetForce: THREE.Vector3;
  /** Reaction on the actor, newtons. */
  actorForce: THREE.Vector3;
  /** Torque on the target body, N·m. */
  targetTorque: THREE.Vector3;
  /** Display arrow endpoints. */
  arrowFrom: THREE.Vector3;
  arrowTo: THREE.Vector3;
  /** Peak force magnitude in newtons (for arrow thickness). */
  strength: number;
}

/** Newtons at magnitude 1. A solid grip or frame is ~0.6; a hard drive ~0.9. */
export const FORCE_NEWTONS = 140;

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();
const _side = new THREE.Vector3();
const _f = new THREE.Vector3();

/**
 * Convert one semantic force into target/actor forces and arrow endpoints.
 * `fromPos` is on the actor, `onPos` on the other athlete; `facing` is the actor's forward direction.
 */
export function forceImpulse(force: Force, fromPos: THREE.Vector3, onPos: THREE.Vector3, segments: { from: SegmentKey; on: SegmentKey }, facing = new THREE.Vector3(0, 0, 1)): ForceImpulse {
  const strength = Math.max(0, Math.min(1, force.magnitude)) * FORCE_NEWTONS;
  _d.copy(onPos).sub(fromPos);
  if (_d.lengthSq() < 1e-8) _d.copy(facing);
  _d.normalize();
  _side.crossVectors(_d, UP);
  if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0);
  _side.normalize();
  const targetForce = new THREE.Vector3();
  const actorForce = new THREE.Vector3();
  const targetTorque = new THREE.Vector3();

  const dir: ForceDir = force.dir;
  switch (dir) {
    case "push-away":
      targetForce.copy(_d).multiplyScalar(strength);
      actorForce.copy(_d).multiplyScalar(-strength * 0.3);
      break;
    case "pull-in":
      targetForce.copy(_d).multiplyScalar(-strength);
      actorForce.copy(_d).multiplyScalar(strength * 0.4);
      break;
    case "drive-down":
      targetForce.set(0, -strength, 0);
      break;
    case "lift":
      targetForce.set(0, strength, 0);
      break;
    case "drive-forward":
      _f.copy(facing).setY(0);
      if (_f.lengthSq() < 1e-6) _f.copy(_d);
      _f.normalize();
      targetForce.copy(_f).multiplyScalar(strength);
      break;
    case "drag-across":
      targetForce.copy(_side).multiplyScalar(strength);
      break;
    case "twist":
      // Twist about the line through the target's trunk, like a collar tie or a hip switch.
      targetTorque.copy(UP).multiplyScalar(strength * 0.16);
      targetForce.copy(_d).multiplyScalar(strength * 0.25);
      break;
    case "squeeze":
      // Both are pulled toward the midpoint between the two contact points.
      targetForce.copy(_d).multiplyScalar(-strength * 0.7);
      actorForce.copy(_d).multiplyScalar(strength * 0.7);
      break;
    case "pry-open":
      targetForce.copy(_d).multiplyScalar(strength * 0.8);
      actorForce.copy(_d).multiplyScalar(-strength * 0.8);
      break;
  }

  return {
    ...segments,
    targetForce,
    actorForce,
    targetTorque,
    arrowFrom: fromPos.clone(),
    arrowTo: onPos.clone(),
    strength,
  };
}

/** Colour for an athlete's arrows (CSS hex) and its highlight. */
export const SIDE_COLOR: Record<Side, number> = { you: 0x4f8dff, them: 0xff8a3d };
export const SIDE_CSS: Record<Side, string> = { you: "#4f8dff", them: "#ff8a3d" };

// ---- control highlights --------------------------------------------------------------------------------------

export interface ControlMark {
  /** The holder's own body parts that apply the control. */
  holder: BodyPart[];
  /** The opponent's parts being controlled. */
  target: BodyPart[];
}

/**
 * Where a control physically is, for the subtle glow. `target` parts belong to the opponent of the holder.
 * This is anatomy, not strategy: a closed guard is ankles on the back, a wrist tie is a hand on a wrist.
 */
export const CONTROL_MARKS: Record<ControlKind, ControlMark> = {
  "wrist-tie": { holder: ["near-wrist"], target: ["near-wrist"] },
  "two-on-one": { holder: ["near-wrist", "far-wrist"], target: ["near-wrist", "near-elbow"] },
  "collar-tie": { holder: ["near-wrist"], target: ["neck"] },
  "underhook": { holder: ["near-arm"], target: ["chest"] },
  "overhook": { holder: ["near-arm"], target: ["far-arm"] },
  "whizzer": { holder: ["near-arm"], target: ["near-arm"] },
  "bodylock": { holder: ["near-arm", "far-arm"], target: ["hips"] },
  "head-position-inside": { holder: ["head"], target: ["neck"] },
  "single-leg": { holder: ["near-arm", "far-arm"], target: ["near-leg"] },
  "double-leg": { holder: ["near-arm", "far-arm"], target: ["near-leg", "far-leg"] },
  "front-headlock": { holder: ["near-arm"], target: ["neck", "head"] },
  "chin-strap": { holder: ["near-wrist"], target: ["chin"] },
  "arm-drag-angle": { holder: ["near-wrist"], target: ["near-wrist"] },
  "crossface": { holder: ["near-arm"], target: ["chin"] },
  "head-control": { holder: ["near-arm"], target: ["head"] },
  "near-hip-block": { holder: ["near-arm"], target: ["near-hip"] },
  "knee-on-belly": { holder: ["near-knee"], target: ["chest"] },
  "chest-pressure": { holder: ["chest"], target: ["chest"] },
  "mount-base": { holder: ["near-arm", "far-arm"], target: ["hips"] },
  "seatbelt": { holder: ["near-arm", "far-arm"], target: ["chest"] },
  "back-hooks": { holder: ["near-leg", "far-leg"], target: ["near-hip", "far-hip"] },
  "body-triangle": { holder: ["near-leg", "far-leg"], target: ["hips"] },
  "turtle-ride": { holder: ["chest"], target: ["back"] },
  "closed-guard": { holder: ["near-ankle", "far-ankle"], target: ["hips", "chest"] },
  "knee-shield": { holder: ["near-knee"], target: ["near-hip"] },
  "half-guard-lockdown": { holder: ["near-leg"], target: ["near-leg"] },
  "butterfly-hook": { holder: ["near-ankle"], target: ["near-leg"] },
  "dlr-hook": { holder: ["near-ankle"], target: ["near-leg"] },
  "reverse-dlr-hook": { holder: ["near-ankle"], target: ["far-leg"] },
  "foot-on-hip": { holder: ["near-ankle"], target: ["near-hip"] },
  "foot-on-bicep": { holder: ["near-ankle"], target: ["near-arm"] },
  "collar-sleeve": { holder: ["near-wrist", "far-wrist"], target: ["neck", "near-wrist"] },
  "posture-break": { holder: ["near-arm", "far-arm"], target: ["neck"] },
  "deep-half-underhook": { holder: ["near-arm"], target: ["near-leg"] },
  "frame-neck": { holder: ["near-wrist"], target: ["neck"] },
  "frame-hip": { holder: ["near-wrist"], target: ["near-hip"] },
  "frame-bicep": { holder: ["near-wrist"], target: ["near-arm"] },
  "elbow-knee-connection": { holder: ["near-knee"], target: ["near-elbow"] },
  "inside-position": { holder: ["near-arm"], target: ["near-arm"] },
  "hand-fight-neck": { holder: ["near-wrist", "far-wrist"], target: ["near-wrist"] },
  "leg-entanglement": { holder: ["near-leg", "far-leg"], target: ["near-leg", "far-leg"] },
  "heel-exposed": { holder: ["near-heel"], target: ["near-ankle"] },
  "knee-line-passed": { holder: ["near-knee"], target: ["near-knee"] },
  "arm-isolated": { holder: ["near-wrist", "far-wrist"], target: ["near-arm"] },
  "figure-four": { holder: ["near-wrist", "far-wrist"], target: ["near-arm"] },
  "triangle-lock": { holder: ["near-leg", "far-leg"], target: ["neck"] },
  "armbar-fulcrum": { holder: ["near-hip", "near-knee"], target: ["near-arm"] },
  "kimura-grip": { holder: ["near-wrist", "far-wrist"], target: ["near-wrist", "near-arm"] },
  "guillotine-grip": { holder: ["near-wrist", "far-wrist"], target: ["neck"] },
  "darce-grip": { holder: ["near-wrist", "far-wrist"], target: ["neck"] },
  "anaconda-grip": { holder: ["near-wrist", "far-wrist"], target: ["neck"] },
  "rnc-grip": { holder: ["near-wrist", "far-wrist"], target: ["neck"] },
};

/** Controls grouped for the renderer: the holder's parts on the holder, the target parts on the other athlete. */
export function controlMarks(control: Control): { holder: { side: Side; parts: BodyPart[] }; target: { side: Side; parts: BodyPart[] } } {
  const mark = CONTROL_MARKS[control.kind];
  const other: Side = control.by === "you" ? "them" : "you";
  return { holder: { side: control.by, parts: mark.holder }, target: { side: other, parts: mark.target } };
}

/** Every segment a body part can resolve to, for tests and physics. */
export function forceSegments(force: Force): { from: SegmentKey; on: SegmentKey } {
  return { from: partSegment(force.from, "l"), on: partSegment(force.on, "l") };
}
