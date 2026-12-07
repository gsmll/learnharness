/** Physical body segments shared by the ragdoll, the force arrows and the control highlights. */
import type { BodyPart } from "../../sim/types.ts";

export const SEGMENT_KEYS = [
  "pelvis", "torso", "chest", "head",
  "upperarm_l", "forearm_l", "hand_l", "upperarm_r", "forearm_r", "hand_r",
  "thigh_l", "shin_l", "foot_l", "thigh_r", "shin_r", "foot_r",
] as const;
export type SegmentKey = (typeof SEGMENT_KEYS)[number];

export interface SegmentDef {
  key: SegmentKey;
  /** GLB bone whose origin is the segment's proximal joint. */
  bone: string;
  parent: SegmentKey | null;
  /** Capsule radius (metres, before the athlete's scale). */
  radius: number;
  /** Fraction of body mass. */
  mass: number;
  /** Segment length fallback when the skeleton is unavailable. */
  length: number;
}

export const SEGMENTS: readonly SegmentDef[] = [
  { key: "pelvis", bone: "pelvis", parent: null, radius: 0.13, mass: 0.13, length: 0.125 },
  { key: "torso", bone: "spine_01", parent: "pelvis", radius: 0.115, mass: 0.16, length: 0.235 },
  { key: "chest", bone: "spine_03", parent: "torso", radius: 0.125, mass: 0.19, length: 0.21 },
  { key: "head", bone: "Head", parent: "chest", radius: 0.105, mass: 0.07, length: 0.2 },
  { key: "upperarm_l", bone: "upperarm_l", parent: "chest", radius: 0.055, mass: 0.028, length: 0.25 },
  { key: "forearm_l", bone: "lowerarm_l", parent: "upperarm_l", radius: 0.045, mass: 0.018, length: 0.24 },
  { key: "hand_l", bone: "hand_l", parent: "forearm_l", radius: 0.042, mass: 0.006, length: 0.14 },
  { key: "upperarm_r", bone: "upperarm_r", parent: "chest", radius: 0.055, mass: 0.028, length: 0.25 },
  { key: "forearm_r", bone: "lowerarm_r", parent: "upperarm_r", radius: 0.045, mass: 0.018, length: 0.24 },
  { key: "hand_r", bone: "hand_r", parent: "forearm_r", radius: 0.042, mass: 0.006, length: 0.14 },
  { key: "thigh_l", bone: "thigh_l", parent: "pelvis", radius: 0.075, mass: 0.095, length: 0.43 },
  { key: "shin_l", bone: "calf_l", parent: "thigh_l", radius: 0.06, mass: 0.045, length: 0.46 },
  { key: "foot_l", bone: "foot_l", parent: "shin_l", radius: 0.05, mass: 0.014, length: 0.17 },
  { key: "thigh_r", bone: "thigh_r", parent: "pelvis", radius: 0.075, mass: 0.095, length: 0.43 },
  { key: "shin_r", bone: "calf_r", parent: "thigh_r", radius: 0.06, mass: 0.045, length: 0.46 },
  { key: "foot_r", bone: "foot_r", parent: "shin_r", radius: 0.05, mass: 0.014, length: 0.17 },
];

export const SEGMENT_BY_KEY: Readonly<Record<SegmentKey, SegmentDef>> = Object.fromEntries(SEGMENTS.map(s => [s.key, s])) as Record<SegmentKey, SegmentDef>;
export const BONE_SEGMENT: Readonly<Record<string, SegmentKey>> = Object.fromEntries(SEGMENTS.map(s => [s.bone, s.key]));

/** Which side of the body a semantic body part sits on, if any. */
export function partSide(part: BodyPart): "near" | "far" | null {
  if (part.startsWith("near-")) return "near";
  if (part.startsWith("far-")) return "far";
  return null;
}

/** Segment for a body part given a resolved left/right side. Central parts ignore the side. */
export function partSegment(part: BodyPart, side: "l" | "r" = "l"): SegmentKey {
  switch (part) {
    case "head": case "neck": case "chin": return "head";
    case "near-shoulder": case "far-shoulder": return `upperarm_${side}`;
    case "chest": case "back": return "chest";
    case "near-arm": return `upperarm_${side}`;
    case "far-arm": return `upperarm_${side}`;
    case "near-elbow": case "far-elbow": return `forearm_${side}`;
    case "near-wrist": case "far-wrist": return `hand_${side}`;
    case "hips": case "near-hip": case "far-hip": return "pelvis";
    case "near-leg": case "far-leg": return `thigh_${side}`;
    case "near-knee": case "far-knee": return `shin_${side}`;
    case "near-ankle": case "far-ankle": case "near-heel": case "far-heel": return `foot_${side}`;
  }
}

/** The bone that renders a body part (used for highlight placement). */
export const PART_BONE: Readonly<Record<BodyPart, string>> = {
  "head": "Head", "neck": "neck_01", "chin": "Head",
  "near-shoulder": "upperarm_l", "far-shoulder": "upperarm_r",
  "chest": "spine_03", "back": "spine_03",
  "near-arm": "upperarm_l", "far-arm": "upperarm_r",
  "near-wrist": "hand_l", "far-wrist": "hand_r",
  "near-elbow": "lowerarm_l", "far-elbow": "lowerarm_r",
  "hips": "pelvis", "near-hip": "pelvis", "far-hip": "pelvis",
  "near-leg": "thigh_l", "far-leg": "thigh_r",
  "near-knee": "calf_l", "far-knee": "calf_r",
  "near-ankle": "foot_l", "far-ankle": "foot_r",
  "near-heel": "foot_l", "far-heel": "foot_r",
};
