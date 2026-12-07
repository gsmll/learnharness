import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_GRAPH } from "../src/seed/index.ts";
import { mergeWorld, validateWorld } from "../src/rpg/validate.ts";
import { PINS } from "../src/rpg/world/pins.ts";

const OWN_CANONICAL = [
  "sit.side.top.settled", "sit.side.bottom.flat", "sit.side.bottom.framed", "sit.mount.top.settled", "sit.mount.bottom.flat",
  "sit.kesa.top.settled", "sit.kesa.bottom.trapped", "sit.kob.top.settled", "sit.kob.bottom.pinned", "sit.ns.top.settled", "sit.ns.bottom.pinned",
];
const STANDING_CANONICAL = [
  "sit.stand.neutral.distance", "sit.fh.top.snapped", "sit.fh.bottom.caught", "sit.turtle.top.riding", "sit.turtle.bottom.turtled",
  "sit.back.seatbelt.top.secured", "sit.back.hooks.top.hooks-in", "sit.back.bottom.seatbelt-on",
];
const GUARDS_CANONICAL = [
  "sit.closed.bottom.posture-broken", "sit.closed.bottom.they-postured", "sit.closed.top.postured", "sit.halfg.bottom.underhook",
  "sit.halfg.bottom.flattened", "sit.halfg.top.crossface-underhook", "sit.butterfly.bottom.seated", "sit.open.bottom.seated",
  "sit.open.top.standing", "sit.pass.hq.top.entered", "sit.ashi.bottom.entangled", "sit.ashi.top.caught", "sit.saddle.top.caught",
];

const world = mergeWorld([PINS]);

test("pins region validates in isolation", () => {
  assert.deepEqual(validateWorld(world, SEED_GRAPH, { allowDangling: true }), []);
});

test("pins defines every canonical pin id", () => {
  const ids = new Set(world.situations.map(s => s.id));
  for (const id of OWN_CANONICAL) assert.ok(ids.has(id), `missing ${id}`);
});

test("every dangling target is a canonical id of another region", () => {
  const ids = new Set(world.situations.map(s => s.id));
  const allowed = new Set([...STANDING_CANONICAL, ...GUARDS_CANONICAL]);
  const targets = [...world.options.flatMap(o => o.outcomes.map(x => x.to)), ...world.threats.map(t => t.to)];
  for (const to of targets) assert.ok(ids.has(to) || allowed.has(to), `dangling target ${to}`);
});

test("terminal ids follow sit.<positionId>.tap-/tapped- and match the result", () => {
  for (const s of world.situations.filter(x => x.terminal)) {
    assert.match(s.id, new RegExp(`^sit\\.${s.positionId.replace(/\./g, "\\.")}\\.(tap|tapped)-`), s.id);
    assert.equal(s.id.includes(".tapped-"), s.terminal!.kind === "you-lose", s.id);
  }
});

test("pins covers the mount family and the declared top-game attacks", () => {
  const ids = new Set(world.situations.map(s => s.id));
  for (const id of [
    "sit.mount.top.settled", "sit.mount.high.top.settled", "sit.mount.smount.top.settled", "sit.mount.technical.top.settled",
    "sit.mount.low.top.settled", "sit.mount.bottom.flat", "sit.mount.top.arm-triangle-set",
  ]) {
    assert.ok(ids.has(id), `missing ${id}`);
  }
  const subs = new Set(world.situations.filter(s => s.terminal?.submissionId).map(s => s.terminal!.submissionId));
  for (const sub of ["s.arm-triangle-mount", "s.armbar-mount", "s.mounted-triangle", "s.americana", "s.kimura", "s.arm-triangle-side", "s.armbar-kesa", "s.ns-choke"]) {
    assert.ok(subs.has(sub), `no terminal for ${sub}`);
  }
});

test("pins content is deep enough", () => {
  assert.ok(world.situations.length >= 60, `situations ${world.situations.length}`);
  assert.ok(world.options.length >= 250, `options ${world.options.length}`);
  assert.ok(world.blocked.length >= world.situations.length / 2, `blocked ${world.blocked.length}`);
  assert.ok(world.threats.length >= world.situations.length / 2, `threats ${world.threats.length}`);
});

test("the mount family alone is deep", () => {
  const mountSits = world.situations.filter(s => s.id.startsWith("sit.mount."));
  const mountOpts = world.options.filter(o => o.from.startsWith("sit.mount."));
  assert.ok(mountSits.length >= 30, `mount situations ${mountSits.length}`);
  assert.ok(mountOpts.length >= 90, `mount options ${mountOpts.length}`);
});

test("turning to the knees is weighted below the elbow-knee and the upa", () => {
  const success = (id: string) => {
    const option = world.options.find(o => o.id === id);
    assert.ok(option, `missing ${id}`);
    const total = option!.outcomes.reduce((s, x) => s + x.weight, 0);
    const win = option!.outcomes.filter(x => x.label === "success").reduce((s, x) => s + x.weight, 0);
    return win / total;
  };
  const turn = success("opt.mount.bottom.flat.turn-to-knees");
  assert.ok(turn < success("opt.mount.bottom.flat.elbow-knee"), "turn-to-knees must be below the elbow-knee");
  assert.ok(turn < success("opt.mount.bottom.flat.upa"), "turn-to-knees must be below the upa");
  const dilemma = SEED_GRAPH.edges.find(e => e.id === "d.mount-climbs");
  assert.ok(dilemma && dilemma.kind === "dilemma" && dilemma.to === "halfg.bottom", "high mount is answered with half guard, not turtle");
});
