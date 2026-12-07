/**
 * Pose id resolution, independent of the pose data: callers pass a `has(id)` predicate. This keeps the plugin's
 * initial bundle free of pose data (only `ids.ts` is needed to answer `hasPose`).
 *
 * Order: user override for the exact id → built-in exact id → the situation's position id (strip `sit.` and trailing
 * slug segments, keep at least `<hub>.<side>`) → a default of the same hub (first pose whose id starts with the
 * same first segment) → the neutral standing fallback.
 */
export type MatchKind = "exact" | "position" | "hub" | "fallback";
export interface Match { kind: MatchKind; id: string }

export const FALLBACK_POSE_ID = "stand.neutral";

/** `sit.closed.bottom.posture-broken` → `["sit.closed.bottom.posture-broken", "closed.bottom.posture-broken", "closed.bottom"]`. */
export function positionCandidates(poseId: string): string[] {
  const out = [poseId];
  let rest = poseId.startsWith("sit.") ? poseId.slice(4) : poseId;
  if (rest !== poseId) out.push(rest);
  let parts = rest.split(".");
  while (parts.length > 2) {
    parts = parts.slice(0, -1);
    rest = parts.join(".");
    out.push(rest);
  }
  return out;
}

export function matchPoseId(poseId: string, has: (id: string) => boolean, ids: readonly string[]): Match {
  const chain = positionCandidates(poseId);
  if (has(chain[0]!)) return { kind: "exact", id: chain[0]! };
  for (const id of chain.slice(1)) if (has(id)) return { kind: "position", id };
  const head = (chain[chain.length - 1] ?? poseId).split(".")[0];
  const hub = head === "kf" ? undefined : ids.find(id => id.split(".")[0] === head && has(id));
  if (hub) return { kind: "hub", id: hub };
  return { kind: "fallback", id: FALLBACK_POSE_ID };
}
