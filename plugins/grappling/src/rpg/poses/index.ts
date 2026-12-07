/** The pose library: one pose per graph position plus transition keyframes, and id resolution. Loaded lazily with the 3D viewer. */
import type { Pose } from "../types.ts";
import { POSE_IDS } from "./ids.ts";
import { KEYFRAME_POSES } from "./keyframes.ts";
import { POSITION_POSES } from "./positions.ts";
import { FALLBACK_POSE_ID, matchPoseId, type MatchKind } from "./resolve.ts";

export { POSE_IDS, KEYFRAME_POSES, POSITION_POSES, FALLBACK_POSE_ID };
export const POSES: Readonly<Record<string, Pose>> = { ...POSITION_POSES, ...KEYFRAME_POSES };

/** Two standing figures at distance with default joints; only used if the library lacks `stand.neutral`. */
const EMERGENCY: Pose = {
  id: FALLBACK_POSE_ID,
  you: { position: [0, 0.965, -0.6], rotation: [0, 0, 0], joints: {} },
  them: { position: [0, 0.965, 0.6], rotation: [0, 180, 0], joints: {} },
  source: "seed",
};

export type ResolveKind = "user" | MatchKind;
export interface Resolution { pose: Pose; kind: ResolveKind; /** The pose id that supplied the data. */ id: string }

export function resolvePose(poseId: string, userPoses?: Record<string, Pose>): Resolution {
  const user = userPoses?.[poseId];
  if (user) return { pose: user, kind: "user", id: poseId };
  const m = matchPoseId(poseId, id => Object.hasOwn(POSES, id), POSE_IDS);
  return { pose: POSES[m.id] ?? EMERGENCY, kind: m.kind, id: m.id };
}
