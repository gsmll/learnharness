import { test } from "node:test";
import assert from "node:assert/strict";
import { GUARDS } from "../src/rpg/world/guards.ts";
import { GUARDS_SIM } from "../src/sim/annot/guards.ts";
import { mergeWorld } from "../src/rpg/validate.ts";
import { validateSim } from "../src/sim/validate.ts";
import { BODY_PARTS, CONTROL_KINDS, type Body } from "../src/sim/types.ts";

const sim = GUARDS_SIM;
const world = GUARDS;

const situationIds = new Set(world.situations.map(s => s.id));
const optionIds = new Set(world.options.map(o => o.id));
const threatIds = new Set(world.threats.map(t => t.id));

const CONTROL = new Set<string>(CONTROL_KINDS);
const PART = new Set<string>(BODY_PARTS);
const HEADS = new Set<Body["head"]>(["inside", "outside", "above", "below", "neutral"]);
const DIRECTIONS = new Set(["push-away", "pull-in", "drive-down", "lift", "twist", "drive-forward", "drag-across", "squeeze", "pry-open"]);
const DIALS = ["posture", "base", "square", "pressure", "mobility", "fatigue"] as const;

const unique = (ids: string[], label: string) => {
  const seen = new Set<string>();
  for (const id of ids) {
    assert.ok(!seen.has(id), `${label} duplicate id ${id}`);
    seen.add(id);
  }
};

const checkBody = (who: string, b: Body, where: string) => {
  for (const dial of DIALS) {
    assert.ok(Number.isFinite(b[dial]) && b[dial] >= 0 && b[dial] <= 1, `${where}: ${who}.${dial} out of range (${b[dial]})`);
  }
  assert.ok(HEADS.has(b.head), `${where}: ${who}.head invalid (${b.head})`);
};

const checkNeed = (n: unknown, where: string) => {
  const need = n as Record<string, unknown>;
  if (need.kind === "control" || need.kind === "no-control") {
    assert.ok(CONTROL.has(String(need.control)), `${where}: need control not in vocabulary (${String(need.control)})`);
    if (need.kind === "control" && need.minQuality !== undefined) {
      assert.ok(need.minQuality === 1 || need.minQuality === 2 || need.minQuality === 3, `${where}: minQuality invalid (${String(need.minQuality)})`);
    }
  } else if (need.kind === "body") {
    assert.ok(DIALS.includes(need.dial as (typeof DIALS)[number]), `${where}: need dial invalid`);
    assert.ok(typeof need.value === "number" && need.value >= 0 && need.value <= 1, `${where}: need value out of range`);
  } else if (need.kind === "head") {
    assert.ok(HEADS.has(need.is as Body["head"]), `${where}: need head invalid`);
  } else {
    assert.fail(`${where}: unknown need kind`);
  }
  assert.equal(typeof need.why, "string");
  assert.ok(String(need.why).length > 3, `${where}: need why missing`);
};

const checkEffects = (effects: unknown[] | undefined, where: string) => {
  for (const raw of effects ?? []) {
    const e = raw as Record<string, unknown>;
    if (e.kind === "gain") {
      assert.ok(CONTROL.has(String(e.control)), `${where}: gain control invalid`);
      assert.ok(e.quality === 1 || e.quality === 2 || e.quality === 3, `${where}: gain quality invalid`);
    } else if (e.kind === "lose") {
      assert.ok(CONTROL.has(String(e.control)), `${where}: lose control invalid`);
    } else if (e.kind === "dial") {
      assert.ok(DIALS.includes(e.dial as (typeof DIALS)[number]), `${where}: effect dial invalid`);
      assert.ok(typeof e.delta === "number", `${where}: effect delta missing`);
    } else if (e.kind === "head") {
      assert.ok(HEADS.has(e.to as Body["head"]), `${where}: effect head invalid`);
    } else {
      assert.fail(`${where}: unknown effect kind`);
    }
  }
};

const checkForces = (forces: unknown[] | undefined, where: string) => {
  for (const raw of forces ?? []) {
    const f = raw as Record<string, unknown>;
    assert.ok(PART.has(String(f.from)), `${where}: force from invalid (${String(f.from)})`);
    assert.ok(PART.has(String(f.on)), `${where}: force on invalid (${String(f.on)})`);
    assert.ok(DIRECTIONS.has(String(f.dir)), `${where}: force direction invalid (${String(f.dir)})`);
    assert.ok(typeof f.magnitude === "number" && f.magnitude >= 0 && f.magnitude <= 1, `${where}: force magnitude invalid`);
    assert.ok(typeof f.label === "string" && f.label.length > 3, `${where}: force label missing`);
  }
};

test("guards sim annotates every situation, option and threat", () => {
  assert.equal(sim.situations.length, 114, "situation annotation count");
  assert.equal(sim.options.length, 315, "option annotation count");
  assert.equal(sim.threats.length, 100, "threat annotation count");
  assert.equal(sim.situations.length, world.situations.length, "every situation annotated");
  assert.equal(sim.options.length, world.options.length, "every option annotated");
  assert.equal(sim.threats.length, world.threats.length, "every threat annotated");

  unique(sim.situations.map(s => s.situationId), "situation");
  unique(sim.options.map(o => o.optionId), "option");
  unique(sim.threats.map(t => t.threatId), "threat");

  for (const s of sim.situations) assert.ok(situationIds.has(s.situationId), `unknown situation ${s.situationId}`);
  for (const o of sim.options) assert.ok(optionIds.has(o.optionId), `unknown option ${o.optionId}`);
  for (const t of sim.threats) assert.ok(threatIds.has(t.threatId), `unknown threat ${t.threatId}`);
});

test("guards situation states use valid micro vocabulary and ranges", () => {
  for (const s of sim.situations) {
    const where = s.situationId;
    for (const c of s.state.controls) {
      assert.ok(CONTROL.has(c.kind), `${where}: control invalid (${c.kind})`);
      assert.ok(c.quality === 1 || c.quality === 2 || c.quality === 3, `${where}: control quality invalid`);
      if (c.side !== undefined) assert.ok(["near", "far", "left", "right"].includes(c.side), `${where}: control side invalid`);
    }
    checkBody("you", s.state.you, where);
    checkBody("them", s.state.them, where);
  }
});

test("guards options have real tags, needs, effects, counters, forces and costs", () => {
  const byOption = new Map(world.options.map(o => [o.id, o]));
  for (const o of sim.options) {
    const where = o.optionId;
    const authored = byOption.get(o.optionId)!;
    assert.ok(o.tag.length > 1, `${where}: missing tag`);
    assert.ok(authored.outcomes.every(x => typeof x.opponentAction === "string"), `${where}: authored outcome missing opponentAction`);
    for (const chi of o.needs) checkNeed(chi, where);
    checkEffects(o.effects, where);
    checkEffects(o.failEffects, where);
    checkForces(o.forces, where);
    assert.ok(o.beats === 1 || o.beats === 2 || o.beats === 3, `${where}: beats invalid`);
    assert.ok(o.effort >= 0 && o.effort <= 1, `${where}: effort invalid`);
    assert.ok(o.counteredBy.every(t => typeof t === "string" && t.length > 1), `${where}: invalid counter tag`);
  }
});

test("guards threats have real tags, needs, counters and forces", () => {
  for (const t of sim.threats) {
    const where = t.threatId;
    assert.ok(t.tag.length > 1, `${where}: missing tag`);
    for (const chi of t.needs) checkNeed(chi, where);
    checkForces(t.forces, where);
    assert.ok(t.effort >= 0 && t.effort <= 1, `${where}: effort invalid`);
    assert.ok(t.counteredBy.every(x => typeof x === "string" && x.length > 1), `${where}: invalid counter tag`);
  }
});

test("guards counters refer to tags emitted inside the region", () => {
  const emitted = new Set<string>([...sim.options.map(o => o.tag), ...sim.threats.map(t => t.tag)]);
  for (const o of sim.options) {
    for (const tag of o.counteredBy) assert.ok(emitted.has(tag), `${o.optionId}: counter tag ${tag} is never emitted`);
  }
  for (const t of sim.threats) {
    for (const tag of t.counteredBy) assert.ok(emitted.has(tag), `${t.threatId}: counter tag ${tag} is never emitted`);
  }
});

test("shared validateSim accepts every guards annotation", () => {
  const problems = validateSim(mergeWorld([GUARDS]), { ...sim, micro: [] });
  assert.deepEqual(problems, []);
});
