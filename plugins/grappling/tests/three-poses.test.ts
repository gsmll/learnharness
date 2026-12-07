import { test } from "node:test";
import assert from "node:assert/strict";
import { POSES, POSE_IDS, POSITION_POSES, KEYFRAME_POSES, resolvePose } from "../src/rpg/poses/index.ts";
import { CHECKLISTS } from "../src/rpg/poses/checklists.ts";
import { matchPoseId, positionCandidates } from "../src/rpg/poses/resolve.ts";
import { JOINT_NAMES, withinLimits, type Vec3 } from "../src/rpg/poses/rig.ts";
import { hasPose } from "../src/three/index.ts";
import { SEED_GRAPH } from "../src/seed/index.ts";
import type { Pose } from "../src/rpg/types.ts";

const positions = SEED_GRAPH.nodes.filter(n => n.kind === "position").map(n => n.id);

test("every one of the 58 graph positions has a pose", () => {
  assert.equal(positions.length, 58);
  const missing = positions.filter(id => !POSITION_POSES[id]);
  assert.deepEqual(missing, [], `no pose for: ${missing.join(", ")}`);
  for (const id of positions) assert.equal(resolvePose(id).kind, "exact", id);
});

test("the pose id list matches the pose data and every pose is seed content with sane numbers", () => {
  assert.deepEqual([...POSE_IDS].sort(), Object.keys(POSES).sort());
  for (const [key, pose] of Object.entries(POSES)) {
    assert.equal(pose.id, key);
    assert.equal(pose.source, "seed");
    for (const who of [pose.you, pose.them]) {
      for (const n of [...who.position, ...who.rotation]) assert.ok(Number.isFinite(n), key);
      assert.ok(who.position[1] > 0.05 && who.position[1] < 1.2, `${key}: pelvis height ${who.position[1]}`);
      for (const name of JOINT_NAMES) assert.ok(who.joints[name] !== undefined, `${key}: ${name} missing`);
    }
  }
});

test("authored joints stay inside their anatomical limits", () => {
  const bad: string[] = [];
  for (const pose of Object.values(POSES)) {
    for (const [who, fp] of [["you", pose.you], ["them", pose.them]] as const) {
      for (const name of JOINT_NAMES) if (!withinLimits(name, fp.joints[name] as Vec3 | number, 1)) bad.push(`${pose.id} ${who}.${name}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("the two figures of a position never share the same pelvis spot", () => {
  for (const pose of Object.values(POSITION_POSES)) {
    const d = Math.hypot(pose.you.position[0] - pose.them.position[0], pose.you.position[1] - pose.them.position[1], pose.you.position[2] - pose.them.position[2]);
    assert.ok(d > 0.08, `${pose.id}: pelvises ${d.toFixed(2)} m apart`);
  }
});

test("every position has a 3-6 line visual checklist", () => {
  const missing = positions.filter(id => !CHECKLISTS[id]);
  assert.deepEqual(missing, [], `no checklist for: ${missing.join(", ")}`);
  for (const id of positions) {
    const lines = CHECKLISTS[id]!;
    assert.ok(lines.length >= 3 && lines.length <= 6, `${id}: ${lines.length} checklist lines`);
  }
});

test("keyframes exist for the documented transitions", () => {
  for (const id of ["kf.double-leg.1", "kf.double-leg.2", "kf.armbar-mount.1", "kf.armbar-mount.2", "kf.shrimp.1", "kf.bridge.1", "kf.guard-pull.1", "kf.hip-bump.1", "kf.snap-down.1", "kf.back-take.1", "kf.stand-up.1"]) {
    assert.ok(KEYFRAME_POSES[id], id);
  }
});

test("position candidates strip the situation prefix and trailing slugs", () => {
  assert.deepEqual(positionCandidates("sit.closed.bottom.posture-broken"), ["sit.closed.bottom.posture-broken", "closed.bottom.posture-broken", "closed.bottom"]);
  assert.deepEqual(positionCandidates("closed.bottom"), ["closed.bottom"]);
  assert.deepEqual(positionCandidates("sit.halfg.kneeshield.bottom.x"), ["sit.halfg.kneeshield.bottom.x", "halfg.kneeshield.bottom.x", "halfg.kneeshield.bottom", "halfg.kneeshield"]);
});

test("resolution order: user override, exact id, position id, hub default, neutral fallback", () => {
  const has = new Set(["stand.neutral", "closed.bottom", "closed.top", "sit.special.thing", "kf.a.1"]);
  const ids = [...has];
  const m = (id: string) => matchPoseId(id, x => has.has(x), ids);
  assert.deepEqual(m("kf.a.1"), { kind: "exact", id: "kf.a.1" });
  assert.deepEqual(m("sit.special.thing"), { kind: "exact", id: "sit.special.thing" });
  assert.deepEqual(m("sit.closed.bottom.posture-broken"), { kind: "position", id: "closed.bottom" });
  assert.deepEqual(m("closed.bottom"), { kind: "exact", id: "closed.bottom" });
  assert.deepEqual(m("sit.closed.mystery.slug"), { kind: "hub", id: "closed.bottom" });
  assert.deepEqual(m("sit.nowhere.at.all"), { kind: "fallback", id: "stand.neutral" });
  assert.deepEqual(m("kf.unknown.9"), { kind: "fallback", id: "stand.neutral" });
});

test("resolvePose prefers the user override for the exact id only", () => {
  const custom: Pose = { ...POSES["closed.bottom"]!, id: "sit.closed.bottom.posture-broken", source: "user" };
  assert.equal(resolvePose("sit.closed.bottom.posture-broken", { "sit.closed.bottom.posture-broken": custom }).kind, "user");
  assert.equal(resolvePose("sit.closed.bottom.posture-broken", { "sit.closed.bottom.posture-broken": custom }).pose, custom);
  // An override for the position does not leak into its situations.
  assert.equal(resolvePose("sit.closed.bottom.posture-broken", { "closed.bottom": custom }).kind, "position");
  assert.equal(resolvePose("sit.closed.bottom.posture-broken").pose, POSES["closed.bottom"]);
  assert.equal(resolvePose("sit.mount.top.settled").id, "mount.top");
  assert.equal(resolvePose("sit.mount.top.tap-armbar").id, "mount.top");
  assert.equal(resolvePose("totally-unknown").kind, "fallback");
});

test("hasPose is true for exact and position ids, false for hub defaults and unknown ids", () => {
  assert.equal(hasPose("mount.top"), true);
  assert.equal(hasPose("sit.mount.top.settled"), true);
  assert.equal(hasPose("kf.double-leg.1"), true);
  assert.equal(hasPose("sit.nowhere.at.all"), false);
  assert.equal(hasPose("kf.nope.1"), false);
});
