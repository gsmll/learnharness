/**
 * Orientation constraints: the geometric facts a contact test cannot see. Contacts are satisfied by anchors being
 * close; these checks say which way the bodies face, which body is on its back, whose hips are above whose, and
 * whether a named limb is on the correct side of the opponent. They run on the realistic GLB skeleton in the build
 * and in `tests/three-orientation.test.ts`, so a pose that keeps its contacts while rolling upside-down fails.
 *
 * Bone axes: "up" is pelvis→neck_01 (the head direction for a lying figure), "facing" is the chest normal from the
 * real body frame. World y is up, the mat is y = 0.
 */
import * as THREE from "three";
import type { Pose } from "../types.ts";
import type { FigureKey } from "./author/solve.ts";
import { applyRealPose, bodyFrame, bonePosition, type RealPair } from "./author/realRig.ts";

export interface BoneRef { fig: FigureKey; bone: string }

export interface PoseConstraint {
  id: string;
  /** World y of each figure's torso axis (1 upright, 0 lying). */
  torsoUpY?: Partial<Record<FigureKey, { min?: number; max?: number }>>;
  /** Angle in degrees between the two torso up axes. */
  torsoAngle?: { min?: number; max?: number };
  /** Dot product of the two chest-facing normals (1 same way, -1 facing each other). */
  facingDot?: { min?: number; max?: number };
  /** Dot product of the horizontal head directions (1 head-to-head, -1 opposite). */
  headDirectionDot?: { min?: number; max?: number };
  /** Bone world-height limits. */
  height?: Array<{ fig: FigureKey; bone: string; min?: number; max?: number }>;
  /** Hip-height relation: high pelvis at least `min` metres above low pelvis. */
  hipAbove?: { high: FigureKey; low: FigureKey; min: number };
  /** `bone` is behind `refBone` along the reference figure's facing direction by at least `min` metres. */
  behind?: { fig: FigureKey; bone: string; ref: FigureKey; refBone: string; min: number };
  /** Distance between two bones. */
  distance?: { a: BoneRef; b: BoneRef; min?: number; max?: number };
}

interface FigureGeometry {
  up: THREE.Vector3;
  facing: THREE.Vector3;
  head: THREE.Vector3;
}

function geometry(pair: RealPair, fig: FigureKey): FigureGeometry {
  const figure = fig === "you" ? pair.you : pair.them;
  const pelvis = bonePosition(figure, "pelvis");
  const up = bonePosition(figure, "neck_01").sub(pelvis).normalize();
  const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(bodyFrame(figure)).normalize();
  const head = bonePosition(figure, "Head").sub(pelvis);
  head.y = 0;
  return { up, facing, head: head.lengthSq() > 1e-8 ? head.normalize() : head };
}

function point(pair: RealPair, fig: FigureKey, name: string): THREE.Vector3 {
  return bonePosition(fig === "you" ? pair.you : pair.them, name);
}

function angleDeg(a: THREE.Vector3, b: THREE.Vector3): number {
  return (Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)) * 180) / Math.PI;
}

/** Evaluate one constraint. Returns the value and whether it holds. */
export function checkConstraint(pair: RealPair, pose: Pose, constraint: PoseConstraint): { ok: boolean; detail: string } {
  applyRealPose(pair, pair.you, pose.you);
  applyRealPose(pair, pair.them, pose.them);
  const you = geometry(pair, "you");
  const them = geometry(pair, "them");
  const geo = { you, them } as const;
  const notes: string[] = [];
  const ok = (condition: boolean, note: string) => { notes.push(`${condition ? "ok" : "FAIL"} ${note}`); return condition; };
  let pass = true;

  if (constraint.torsoAngle) {
    const value = angleDeg(you.up, them.up);
    const good = (constraint.torsoAngle.min === undefined || value >= constraint.torsoAngle.min) && (constraint.torsoAngle.max === undefined || value <= constraint.torsoAngle.max);
    pass = ok(good, `torso angle ${value.toFixed(0)}°`) && pass;
  }
  if (constraint.facingDot) {
    const value = you.facing.dot(them.facing);
    const good = (constraint.facingDot.min === undefined || value >= constraint.facingDot.min) && (constraint.facingDot.max === undefined || value <= constraint.facingDot.max);
    pass = ok(good, `facing dot ${value.toFixed(2)}`) && pass;
  }
  if (constraint.headDirectionDot) {
    const value = you.head.dot(them.head);
    const good = (constraint.headDirectionDot.min === undefined || value >= constraint.headDirectionDot.min) && (constraint.headDirectionDot.max === undefined || value <= constraint.headDirectionDot.max);
    pass = ok(good, `head direction dot ${value.toFixed(2)}`) && pass;
  }
  for (const [fig, limits] of Object.entries(constraint.torsoUpY ?? {}) as Array<[FigureKey, { min?: number; max?: number }]>) {
    const value = geo[fig].up.y;
    const good = (limits.min === undefined || value >= limits.min) && (limits.max === undefined || value <= limits.max);
    pass = ok(good, `${fig} torso up y ${value.toFixed(2)}`) && pass;
  }
  for (const item of constraint.height ?? []) {
    const value = point(pair, item.fig, item.bone).y;
    const good = (item.min === undefined || value >= item.min) && (item.max === undefined || value <= item.max);
    pass = ok(good, `${item.fig}.${item.bone} y ${value.toFixed(2)}`) && pass;
  }
  if (constraint.hipAbove) {
    const high = point(pair, constraint.hipAbove.high, "pelvis").y;
    const low = point(pair, constraint.hipAbove.low, "pelvis").y;
    pass = ok(high - low >= constraint.hipAbove.min, `hips ${high.toFixed(2)} > ${low.toFixed(2)} by ${(high - low).toFixed(2)}`) && pass;
  }
  if (constraint.behind) {
    const pointBone = point(pair, constraint.behind.fig, constraint.behind.bone);
    const refBone = point(pair, constraint.behind.ref, constraint.behind.refBone);
    const depth = pointBone.clone().sub(refBone).dot(geo[constraint.behind.ref].facing);
    pass = ok(-depth >= constraint.behind.min, `${constraint.behind.fig}.${constraint.behind.bone} ${(-depth).toFixed(2)} m behind ${constraint.behind.ref}.${constraint.behind.refBone}`) && pass;
  }
  if (constraint.distance) {
    const a = point(pair, constraint.distance.a.fig, constraint.distance.a.bone);
    const b = point(pair, constraint.distance.b.fig, constraint.distance.b.bone);
    const value = a.distanceTo(b);
    const good = (constraint.distance.min === undefined || value >= constraint.distance.min) && (constraint.distance.max === undefined || value <= constraint.distance.max);
    pass = ok(good, `distance ${value.toFixed(2)} m`) && pass;
  }
  return { ok: pass, detail: `${constraint.id}: ${notes.join("; ")}` };
}

const roles = (id: string): { top: FigureKey; bottom: FigureKey } =>
  id.endsWith(".bottom") ? { top: "them", bottom: "you" } : { top: "you", bottom: "them" };

/** Hub-shaped orientation rules. `top` is the figure on top / behind / passing; `bottom` is underneath. */
function guardBottom(top: FigureKey, bottom: FigureKey, tight = false): PoseConstraint[] {
  return [
    { id: "guard-on-back", torsoUpY: { [bottom]: { max: 0.4 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.28 }, { fig: bottom, bone: "spine_03", max: 0.45 }] },
    { id: "top-above", torsoUpY: { [top]: { min: tight ? 0.15 : 0.35 } }, height: [{ fig: top, bone: "pelvis", min: 0.25 }] },
    { id: "top-head-above-guard", height: [{ fig: top, bone: "Head", min: 0.5 }, { fig: bottom, bone: "Head", max: 0.45 }] },
  ];
}

function topPlayer(top: FigureKey, bottom: FigureKey): PoseConstraint[] {
  return [
    { id: "bottom-on-back", torsoUpY: { [bottom]: { max: 0.45 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }] },
    { id: "top-above-bottom", hipAbove: { high: top, low: bottom, min: 0.08 } },
    { id: "top-head-above", height: [{ fig: top, bone: "Head", min: 0.35 }] },
  ];
}

/** Constraints for a position; empty when none are defined yet. */
export function constraintsForPosition(id: string): PoseConstraint[] {
  const { top, bottom } = roles(id);
  switch (id) {
    case "stand.neutral":
    case "stand.collar-tie":
    case "stand.underhook":
    case "stand.bodylock": {
      const standing: PoseConstraint[] = [
        { id: "both-upright", torsoUpY: { you: { min: 0.65 }, them: { min: 0.65 } } },
        { id: "heads-high", height: [{ fig: "you", bone: "Head", min: 1.2 }, { fig: "them", bone: "Head", min: 1.2 }] },
      ];
      if (id === "stand.neutral") standing.push({ id: "arm's-length", distance: { a: { fig: "you", bone: "pelvis" }, b: { fig: "them", bone: "pelvis" }, min: 0.9, max: 1.6 } });
      return standing;
    }
    case "stand.single-leg":
      return [
        { id: "attacker-bent", torsoUpY: { you: { max: 0.8 } }, height: [{ fig: "you", bone: "Head", max: 1.35 }] },
        { id: "defender-one-legged", torsoUpY: { them: { min: 0.7 } }, height: [{ fig: "them", bone: "foot_r", min: 0.3 }] },
      ];
    case "fh.top":
    case "fh.bottom": {
      const attacker = id === "fh.top" ? "you" : "them";
      const defender = id === "fh.top" ? "them" : "you";
      return [
        { id: "defender-folded", torsoUpY: { [defender]: { max: 0.55 } }, height: [{ fig: defender, bone: "Head", max: 1.25 }] },
        { id: "head-below-hips", height: [{ fig: defender, bone: "Head", max: 1.25 }] },
        { id: "attacker-over-head", height: [{ fig: attacker, bone: "Head", min: 1.3 }] },
      ];
    }
    case "turtle.top":
    case "turtle.bottom": {
      const rider = id === "turtle.top" ? "you" : "them";
      const shell = id === "turtle.top" ? "them" : "you";
      return [
        { id: "shell-horizontal", torsoUpY: { [shell]: { max: 0.7 } }, height: [{ fig: shell, bone: "spine_03", max: 0.72 }] },
        { id: "rider-above", hipAbove: { high: rider, low: shell, min: 0 }, height: [{ fig: rider, bone: "spine_03", min: 0.4 }] },
      ];
    }
    case "closed.bottom":
    case "closed.top": {
      const guard = id === "closed.bottom" ? "you" : "them";
      const kneeling = id === "closed.bottom" ? "them" : "you";
      return [
        { id: "guard-on-back", torsoUpY: { [guard]: { max: 0.35 } }, height: [{ fig: guard, bone: "pelvis", max: 0.28 }] },
        { id: "top-upright-inside", torsoUpY: { [kneeling]: { min: 0.45 } }, height: [{ fig: kneeling, bone: "pelvis", min: 0.35 }] },
        { id: "left-ankle-behind-top-pelvis", behind: { fig: guard, bone: "foot_l", ref: kneeling, refBone: "pelvis", min: 0.06 } },
        { id: "right-ankle-behind-top-pelvis", behind: { fig: guard, bone: "foot_r", ref: kneeling, refBone: "pelvis", min: 0.06 } },
      ];
    }
    case "halfg.bottom":
    case "halfg.top":
      return [
        { id: "bottom-on-back", torsoUpY: { [bottom]: { max: 0.55 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.3 }] },
        { id: "top-chest-above", height: [{ fig: top, bone: "spine_03", min: 0.35 }] },
        { id: "trapped-leg-between-thighs", distance: { a: { fig: top, bone: "calf_r" }, b: { fig: bottom, bone: "thigh_l" }, max: 0.45 } },
      ];
    case "halfg.kneeshield.bottom":
      return guardBottom("them", "you", true).concat([
        { id: "shield-knee-at-chest", distance: { a: { fig: "you", bone: "calf_l" }, b: { fig: "them", bone: "spine_03" }, max: 0.45 } },
        { id: "foot-on-hip", distance: { a: { fig: "you", bone: "foot_r" }, b: { fig: "them", bone: "pelvis" }, max: 0.35 } },
      ]);
    case "halfg.deep.bottom":
      return [
        { id: "bottom-underneath", height: [{ fig: "you", bone: "pelvis", max: 0.25 }, { fig: "them", bone: "pelvis", min: 0.3 }] },
        { id: "head-under-hips", height: [{ fig: "you", bone: "Head", max: 0.45 }] },
        { id: "hugging-thigh", distance: { a: { fig: "you", bone: "hand_l" }, b: { fig: "them", bone: "calf_r" }, max: 0.35 } },
      ];
    case "butterfly.bottom":
    case "butterfly.top":
      return [
        { id: "bottom-seated", torsoUpY: { [bottom]: { min: 0.4 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }] },
        { id: "top-over", torsoUpY: { [top]: { min: 0.4 } }, height: [{ fig: top, bone: "spine_03", min: 0.45 }] },
        { id: "left-hook-inside-thigh", distance: { a: { fig: bottom, bone: "foot_l" }, b: { fig: top, bone: "thigh_l" }, max: 0.35 } },
        { id: "right-hook-inside-thigh", distance: { a: { fig: bottom, bone: "foot_r" }, b: { fig: top, bone: "thigh_r" }, max: 0.35 } },
      ];
    case "open.bottom":
    case "open.top":
      return [
        { id: "bottom-on-back", torsoUpY: { [bottom]: { max: 0.8 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.3 }] },
        { id: "top-above", height: [{ fig: top, bone: "pelvis", min: 0.35 }] },
        { id: "feet-on-hips", distance: { a: { fig: bottom, bone: "foot_l" }, b: { fig: top, bone: "pelvis" }, max: 0.35 } },
      ];
    case "dlr.bottom":
      return [
        { id: "bottom-on-back", height: [{ fig: "you", bone: "pelvis", max: 0.28 }] },
        { id: "top-standing", height: [{ fig: "them", bone: "pelvis", min: 0.45 }] },
        { id: "hook-behind-knee", distance: { a: { fig: "you", bone: "foot_l" }, b: { fig: "them", bone: "calf_r" }, max: 0.32 } },
        { id: "foot-on-hip", distance: { a: { fig: "you", bone: "foot_r" }, b: { fig: "them", bone: "pelvis" }, max: 0.35 } },
      ];
    case "slx.bottom":
    case "slx.top":
      return [
        { id: "bottom-on-back", height: [{ fig: bottom, bone: "pelvis", max: 0.28 }] },
        { id: "top-standing", height: [{ fig: top, bone: "pelvis", min: 0.42 }] },
        { id: "inside-leg-behind-knee", distance: { a: { fig: bottom, bone: "foot_l" }, b: { fig: top, bone: "calf_r" }, max: 0.32 } },
        { id: "foot-on-far-hip", distance: { a: { fig: bottom, bone: "foot_r" }, b: { fig: top, bone: "pelvis" }, max: 0.35 } },
      ];
    case "ashi.bottom":
    case "ashi.top":
      return [
        { id: "bottom-on-ground", height: [{ fig: bottom, bone: "pelvis", max: 0.28 }] },
        { id: "top-over", height: [{ fig: top, bone: "pelvis", min: 0.42 }] },
        { id: "leg-between-thighs", distance: { a: { fig: top, bone: "calf_r" }, b: { fig: bottom, bone: "thigh_l" }, max: 0.8 } },
      ];
    case "saddle.bottom":
    case "saddle.top":
      return [
        { id: "bottom-under", height: [{ fig: bottom, bone: "pelvis", max: 0.28 }] },
        { id: "top-over", height: [{ fig: top, bone: "pelvis", min: 0.32 }] },
        { id: "thigh-across-hips", distance: { a: { fig: top, bone: "calf_r" }, b: { fig: bottom, bone: "pelvis" }, max: 0.4 } },
      ];
    case "fifty.neutral":
      return [
        { id: "both-on-back", height: [{ fig: "you", bone: "pelvis", max: 0.28 }, { fig: "them", bone: "pelvis", max: 0.28 }] },
        { id: "heads-opposite", headDirectionDot: { max: -0.4 } },
        { id: "mirrored-legs", distance: { a: { fig: "you", bone: "pelvis" }, b: { fig: "them", bone: "pelvis" }, max: 1.2 } },
      ];
    case "kguard.bottom":
      return [
        { id: "bottom-on-back", height: [{ fig: "you", bone: "pelvis", max: 0.28 }] },
        { id: "top-over", height: [{ fig: "them", bone: "pelvis", min: 0.4 }] },
        { id: "shield-knee-across-thigh", distance: { a: { fig: "you", bone: "calf_l" }, b: { fig: "them", bone: "calf_r" }, max: 0.7 } },
        { id: "foot-on-far-hip", distance: { a: { fig: "you", bone: "foot_r" }, b: { fig: "them", bone: "pelvis" }, max: 0.35 } },
      ];
    case "xguard.bottom":
    case "xguard.top":
      return [
        { id: "bottom-under", height: [{ fig: bottom, bone: "pelvis", max: 0.28 }] },
        { id: "top-over", height: [{ fig: top, bone: "pelvis", min: 0.4 }] },
        { id: "leg-under-thigh", distance: { a: { fig: bottom, bone: "thigh_l" }, b: { fig: top, bone: "thigh_r" }, max: 0.9 } },
      ];
    case "pass.hq.top":
    case "pass.kneeslice.top":
    case "pass.overunder.top":
    case "pass.legdrag.top":
      return topPlayer("you", "them");
    case "pass.stack.top":
      return [
        { id: "bottom-stacked", height: [{ fig: "them", bone: "pelvis", min: 0.25 }, { fig: "them", bone: "Head", max: 0.45 }] },
        { id: "top-over", height: [{ fig: "you", bone: "spine_03", min: 0.35 }] },
      ];
    case "side.top":
    case "side.bottom":
    case "side.kimura.top":
      return [
        { id: "right-angle-torso", torsoAngle: { min: 60, max: 120 } },
        { id: "bottom-flat", torsoUpY: { [bottom]: { max: 0.4 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }, { fig: bottom, bone: "spine_03", max: 0.4 }] },
        { id: "top-over", height: [{ fig: top, bone: "pelvis", min: 0.2 }, { fig: top, bone: "spine_03", min: 0.3 }] },
        { id: "chest-on-chest", distance: { a: { fig: top, bone: "spine_03" }, b: { fig: bottom, bone: "spine_03" }, max: 0.55 } },
      ];
    case "kesa.top":
    case "kesa.bottom":
    case "ushiro-kesa.top":
    case "ushiro-kesa.bottom":
    case "kuzure-kesa.top":
    case "kuzure-kesa.bottom":
      return [
        { id: "bottom-flat", torsoUpY: { [bottom]: { max: 0.35 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }, { fig: bottom, bone: "spine_03", max: 0.4 }] },
        { id: "top-seated-at-side", torsoAngle: { min: 40, max: 120 } },
        { id: "hip-at-ribs", distance: { a: { fig: top, bone: "pelvis" }, b: { fig: bottom, bone: "pelvis" }, min: 0.12, max: 0.62 } },
        { id: "top-head-over-chest", height: [{ fig: top, bone: "Head", max: 0.9 }] },
      ];
    case "kob.top":
    case "kob.bottom":
      return [
        { id: "bottom-flat", torsoUpY: { [bottom]: { max: 0.35 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }] },
        { id: "top-over", height: [{ fig: top, bone: "pelvis", min: 0.25 }], torsoUpY: { [top]: { min: 0.35 } } },
        { id: "knee-on-belly", height: [{ fig: top, bone: "calf_r", max: 0.45 }] },
      ];
    case "ns.top":
    case "ns.bottom":
      return [
        { id: "heads-opposite", headDirectionDot: { max: -0.6 } },
        { id: "bottom-flat", torsoUpY: { [bottom]: { max: 0.35 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }] },
        { id: "top-chest-above", height: [{ fig: top, bone: "spine_03", min: 0.2 }] },
      ];
    case "mount.top":
    case "mount.bottom":
    case "mount.high.top":
    case "mount.low.top":
    case "mount.smount.top":
    case "mount.technical.top": {
      const high = id === "mount.high.top";
      return [
        { id: "hips-above-bottom-pelvis", hipAbove: { high: top, low: bottom, min: 0.1 } },
        { id: "bottom-on-back", torsoUpY: { [bottom]: { max: 0.35 } }, height: [{ fig: bottom, bone: "pelvis", max: 0.25 }, { fig: bottom, bone: "spine_03", max: 0.45 }] },
        { id: "top-upright", torsoUpY: { [top]: { min: 0.3 } } },
        { id: "torso-perpendicular", torsoAngle: { min: 55, max: 125 } },
        { id: "knees-at-ribs-height", height: [{ fig: top, bone: "calf_l", max: high ? 0.55 : 0.35 }, { fig: top, bone: "calf_r", max: high ? 0.55 : 0.35 }] },
      ];
    }
    case "back.seatbelt.top":
    case "back.hooks.top":
    case "back.bodytri.top":
    case "back.bottom": {
      const rear = id === "back.bottom" ? "them" : "you";
      const front = id === "back.bottom" ? "you" : "them";
      const base: PoseConstraint[] = [
        { id: "same-facing", facingDot: { min: 0.75 } },
        { id: "rear-pelvis-behind", behind: { fig: rear, bone: "pelvis", ref: front, refBone: "pelvis", min: 0.14 } },
        { id: "rear-chest-on-back", distance: { a: { fig: rear, bone: "spine_03" }, b: { fig: front, bone: "spine_03" }, max: 0.32 } },
        { id: "rear-head-up", height: [{ fig: rear, bone: "Head", min: 0.6 }] },
      ];
      if (id === "back.hooks.top" || id === "back.bottom") {
        base.push({ id: "left-hook-inside-thigh", distance: { a: { fig: rear, bone: "foot_l" }, b: { fig: front, bone: "thigh_l" }, max: 0.3 } });
        base.push({ id: "right-hook-inside-thigh", distance: { a: { fig: rear, bone: "foot_r" }, b: { fig: front, bone: "thigh_r" }, max: 0.3 } });
      }
      if (id === "back.bodytri.top") {
        base.push({ id: "triangle-over-waist", distance: { a: { fig: rear, bone: "foot_l" }, b: { fig: front, bone: "pelvis" }, max: 0.4 } });
      }
      return base;
    }
    default:
      return [];
  }
}

