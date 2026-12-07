import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_GRAPH } from "../src/seed/index.ts";
import { mergeWorld, validateWorld } from "../src/rpg/validate.ts";
import { GUARDS } from "../src/rpg/world/guards.ts";

const GUARDS_CANONICAL = [
  "sit.closed.bottom.posture-broken", "sit.closed.bottom.they-postured", "sit.closed.top.postured",
  "sit.halfg.bottom.underhook", "sit.halfg.bottom.flattened", "sit.halfg.top.crossface-underhook",
  "sit.butterfly.bottom.seated", "sit.open.bottom.seated", "sit.open.top.standing", "sit.pass.hq.top.entered",
  "sit.ashi.bottom.entangled", "sit.ashi.top.caught", "sit.saddle.top.caught",
];
// Canonical entries owned by the other two regions: the only legal dangling targets for this one.
const OTHER_CANONICAL = [
  "sit.stand.neutral.distance", "sit.fh.top.snapped", "sit.fh.bottom.caught", "sit.turtle.top.riding",
  "sit.turtle.bottom.turtled", "sit.back.seatbelt.top.secured", "sit.back.hooks.top.hooks-in", "sit.back.bottom.seatbelt-on",
  "sit.side.top.settled", "sit.side.bottom.flat", "sit.side.bottom.framed", "sit.side.bottom.buggy", "sit.mount.top.settled",
  "sit.mount.bottom.flat", "sit.kesa.top.settled", "sit.kesa.bottom.trapped", "sit.kob.top.settled",
  "sit.kob.bottom.pinned", "sit.ns.top.settled", "sit.ns.bottom.pinned",
];

const world = mergeWorld([GUARDS]);

test("guards region validates in isolation", () => {
  assert.deepEqual(validateWorld(world, SEED_GRAPH, { allowDangling: true }), []);
});

test("guards defines every canonical guard id", () => {
  const ids = new Set(world.situations.map(s => s.id));
  for (const id of GUARDS_CANONICAL) assert.ok(ids.has(id), `missing ${id}`);
});

test("every dangling target is a canonical id of another region", () => {
  const ids = new Set(world.situations.map(s => s.id));
  const allowed = new Set(OTHER_CANONICAL);
  const targets = [...world.options.flatMap(o => o.outcomes.map(x => x.to)), ...world.threats.map(t => t.to)];
  for (const to of targets) assert.ok(ids.has(to) || allowed.has(to), `dangling target ${to}`);
});

test("terminal ids follow sit.<position>.tap-/tapped- and the direction matches", () => {
  for (const s of world.situations.filter(x => x.terminal)) {
    assert.match(s.id, new RegExp(`^sit\\.${s.positionId.replace(/\./g, "\\.")}\\.(tap|tapped)-`));
    assert.equal(s.id.includes(".tapped-"), s.terminal!.kind === "you-lose");
  }
});

test("guards content is deep enough", () => {
  assert.ok(world.situations.length >= 80 && world.situations.length <= 118, `situations ${world.situations.length}`);
  assert.ok(world.options.length >= 300, `options ${world.options.length}`);
  assert.ok(world.blocked.length >= world.situations.length, `blocked ${world.blocked.length}`);
});
