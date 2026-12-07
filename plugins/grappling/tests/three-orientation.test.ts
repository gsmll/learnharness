import { test } from "node:test";
import assert from "node:assert/strict";
import { POSITION_POSES } from "../src/rpg/poses/index.ts";
import { checkConstraint, constraintsForPosition } from "../src/rpg/poses/constraints.ts";
import { createRealPair, applyRealPose, bonePosition } from "../src/rpg/poses/author/realRig.ts";
import { SEED_GRAPH } from "../src/seed/index.ts";

const pair = createRealPair();
const positions = SEED_GRAPH.nodes.filter(n => n.kind === "position").map(n => n.id);

test("every graph position declares orientation constraints", () => {
  const missing = positions.filter(id => constraintsForPosition(id).length === 0);
  assert.deepEqual(missing, [], `no orientation constraints for: ${missing.join(", ")}`);
});

test("orientation constraints hold on the shipped poses", () => {
  const failures: string[] = [];
  for (const id of positions) {
    const pose = POSITION_POSES[id];
    assert.ok(pose, id);
    for (const constraint of constraintsForPosition(id)) {
      const result = checkConstraint(pair, pose, constraint);
      if (!result.ok) failures.push(`${id} ${result.detail}`);
    }
  }
  assert.deepEqual(failures, []);
});

test("no key bone sinks through the mat", () => {
  const failures: string[] = [];
  for (const id of positions) {
    const pose = POSITION_POSES[id]!;
    applyRealPose(pair, pair.you, pose.you);
    applyRealPose(pair, pair.them, pose.them);
    for (const [side, figure] of [["you", pair.you], ["them", pair.them]] as const) {
      for (const bone of ["pelvis", "spine_03", "Head", "calf_l", "calf_r", "foot_l", "foot_r", "hand_l", "hand_r"]) {
        const y = bonePosition(figure, bone).y;
        if (y < -0.06) failures.push(`${id} ${side}.${bone} y=${y.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("mount: top hips are above the bottom pelvis with the bodies head-to-head", () => {
  const pose = POSITION_POSES["mount.top"]!;
  const checks = [
    { id: "hips", hipAbove: { high: "you" as const, low: "them" as const, min: 0.1 } },
    { id: "right-angle", torsoAngle: { min: 55, max: 125 } },
    { id: "bottom-flat", height: [{ fig: "them" as const, bone: "spine_03", max: 0.45 }] },
  ];
  for (const check of checks) assert.ok(checkConstraint(pair, pose, check).ok, check.id);
});

test("closed guard: both ankle markers are behind the top player's pelvis", () => {
  const pose = POSITION_POSES["closed.bottom"]!;
  for (const foot of ["foot_l", "foot_r"]) {
    const result = checkConstraint(pair, pose, { id: foot, behind: { fig: "you", bone: foot, ref: "them", refBone: "pelvis", min: 0.06 } });
    assert.ok(result.ok, result.detail);
  }
});

test("side control: the torsos are at 60-120 degrees", () => {
  const result = checkConstraint(pair, POSITION_POSES["side.top"]!, { id: "T", torsoAngle: { min: 60, max: 120 } });
  assert.ok(result.ok, result.detail);
});
