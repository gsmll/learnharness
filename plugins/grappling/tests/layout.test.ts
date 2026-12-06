import { test } from "node:test";
import assert from "node:assert/strict";
import { computeLayout } from "../src/layout.ts";
import { SEED_GRAPH } from "../src/seed/index.ts";

test("layout places every node deterministically, without overlaps", () => {
  const a = computeLayout(SEED_GRAPH);
  const b = computeLayout(SEED_GRAPH);
  assert.deepEqual(a.pos, b.pos);
  const ids = SEED_GRAPH.nodes.map(n => n.id);
  for (const id of ids) {
    const p = a.pos[id];
    assert.ok(p && Number.isFinite(p.x) && Number.isFinite(p.y), id);
  }
  const nonPrinciple = SEED_GRAPH.nodes.filter(n => n.kind !== "principle").map(n => a.pos[n.id]!);
  let closest = Infinity;
  for (let i = 0; i < nonPrinciple.length; i++) for (let j = i + 1; j < nonPrinciple.length; j++) closest = Math.min(closest, Math.hypot(nonPrinciple[i]!.x - nonPrinciple[j]!.x, nonPrinciple[i]!.y - nonPrinciple[j]!.y));
  assert.ok(closest >= 25, `closest pair ${closest}`);
});

test("hub clusters are separated and contain their members", () => {
  const l = computeLayout(SEED_GRAPH);
  const hubs = Object.entries(l.hubs);
  assert.equal(hubs.length, SEED_GRAPH.hubs.length);
  for (const n of SEED_GRAPH.nodes) {
    if (n.kind === "principle") continue;
    const box = l.hubs[n.hub]!;
    assert.ok(Math.hypot(l.pos[n.id]!.x - box.x, l.pos[n.id]!.y - box.y) <= box.r + 1, `${n.id} outside ${n.hub}`);
  }
  // clusters do not overlap: centres are at least the sum of their radii apart
  let overlaps = 0;
  for (let i = 0; i < hubs.length; i++) for (let j = i + 1; j < hubs.length; j++) {
    if (Math.hypot(hubs[i]![1].x - hubs[j]![1].x, hubs[i]![1].y - hubs[j]![1].y) < hubs[i]![1].r + hubs[j]![1].r) overlaps++;
  }
  assert.equal(overlaps, 0);
});
