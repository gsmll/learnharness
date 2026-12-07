import { test } from "node:test";
import assert from "node:assert/strict";
import { BODY_PARTS, CONTROL_KINDS, type Body, type Effect, type MicroState } from "../src/sim/types.ts";
import { PINS_SIM } from "../src/sim/annot/pins.ts";
import { PINS } from "../src/rpg/world/pins.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { mergeWorld } from "../src/rpg/validate.ts";
import { validateSim } from "../src/sim/validate.ts";
import { RULESETS } from "../src/types.ts";

const CONTROL_SET = new Set<string>(CONTROL_KINDS);
const PART_SET = new Set<string>(BODY_PARTS);
const DIALS: Record<string, true> = { posture: true, base: true, square: true, pressure: true, mobility: true, fatigue: true };
const HEADS: Record<string, true> = { inside: true, outside: true, above: true, below: true, neutral: true };
const SIDES: Record<string, true> = { you: true, them: true };
const CONTROL_SIDES: Record<string, true> = { near: true, far: true, left: true, right: true };

const pinsSituations = PINS.situations;
const pinsOptions = PINS.options;
const pinsThreats = PINS.threats;
const worldSits = new Set(WORLD.situations.map(s => s.id));
const worldOpts = new Set(WORLD.options.map(o => o.id));
const worldThreats = new Set(WORLD.threats.map(t => t.id));

const simSits = new Map(PINS_SIM.situations.map(s => [s.situationId, s]));
const simOpts = new Map(PINS_SIM.options.map(o => [o.optionId, o]));
const simThreats = new Map(PINS_SIM.threats.map(t => [t.threatId, t]));

function assertBody(where: string, who: "you" | "them", b: Body) {
  for (const d of ["posture", "base", "square", "pressure", "mobility", "fatigue"] as const) {
    const v = b[d];
    assert.equal(typeof v, "number", `${where}: ${who}.${d} must be a number`);
    assert.ok(v >= 0 && v <= 1, `${where}: ${who}.${d} out of range: ${v}`);
  }
  assert.ok(HEADS[b.head] === true, `${where}: bad head ${b.head}`);
}

function assertState(where: string, state: MicroState) {
  assert.ok(state.controls.length > 0, `${where}: no controls`);
  for (const c of state.controls) {
    assert.ok(SIDES[c.by] === true, `${where}: bad control side ${c.by}`);
    assert.ok(CONTROL_SET.has(c.kind), `${where}: unknown control ${c.kind}`);
    assert.ok(c.quality === 1 || c.quality === 2 || c.quality === 3, `${where}: bad quality ${c.quality}`);
    if (c.side !== undefined) assert.ok(CONTROL_SIDES[c.side] === true, `${where}: bad control side ${c.side}`);
  }
  assertBody(where, "you", state.you);
  assertBody(where, "them", state.them);
}

test("every pins situation has exactly one state annotation", () => {
  assert.equal(PINS_SIM.situations.length, pinsSituations.length, "annotation count");
  for (const s of pinsSituations) {
    assert.ok(worldSits.has(s.id), `situation not in WORLD: ${s.id}`);
    const sim = simSits.get(s.id);
    assert.ok(sim, `missing situation annotation ${s.id}`);
    assert.equal(PINS_SIM.situations.filter(x => x.situationId === s.id).length, 1, `duplicate annotation ${s.id}`);
    assertState(s.id, sim!.state);
    if (sim!.points) {
      for (const rs of Object.keys(sim!.points)) {
        assert.ok((RULESETS as readonly string[]).includes(rs), `${s.id}: bad ruleset ${rs}`);
        assert.ok(sim!.points![rs as (typeof RULESETS)[number]]!.label.trim(), `${s.id}: points label empty`);
      }
    }
  }
  assert.equal(simSits.size, 128, "expected 128 pins situations");
});

test("every pins option has exactly one annotation with a legal micro contract", () => {
  assert.equal(PINS_SIM.options.length, pinsOptions.length, "annotation count");
  const emitted = new Set<string>([...PINS_SIM.options.map(o => o.tag), ...PINS_SIM.threats.map(t => t.tag)]);
  for (const o of pinsOptions) {
    assert.ok(worldOpts.has(o.id), `option not in WORLD: ${o.id}`);
    const sim = simOpts.get(o.id);
    assert.ok(sim, `missing option annotation ${o.id}`);
    assert.equal(PINS_SIM.options.filter(x => x.optionId === o.id).length, 1, `duplicate annotation ${o.id}`);
    assert.ok(sim!.tag.trim().length > 0, `${o.id}: empty tag`);
    assert.ok(sim!.beats === 1 || sim!.beats === 2 || sim!.beats === 3, `${o.id}: bad beats ${sim!.beats}`);
    assert.ok(sim!.effort >= 0 && sim!.effort <= 1, `${o.id}: effort out of range ${sim!.effort}`);
    assert.ok(sim!.forces.length > 0, `${o.id}: no forces`);
    assert.ok(sim!.counteredBy.length > 0, `${o.id}: no counters`);
    for (const c of sim!.counteredBy) {
      assert.ok(c.trim().length > 0, `${o.id}: empty counter tag`);
      assert.ok(emitted.has(c), `${o.id}: counter tag "${c}" is never emitted as an action tag`);
    }
    for (const nd of sim!.needs) {
      assert.ok(nd.why.trim().length > 10, `${o.id}: need without a real why`);
      if (nd.kind === "control" || nd.kind === "no-control") {
        assert.ok(SIDES[nd.by] === true, `${o.id}: bad need side`);
        assert.ok(CONTROL_SET.has(nd.control), `${o.id}: unknown need control ${nd.control}`);
        if (nd.kind === "control") assert.ok([1, 2, 3].includes(nd.minQuality ?? 1), `${o.id}: bad minQuality`);
      } else if (nd.kind === "body") {
        assert.ok(SIDES[nd.who] === true, `${o.id}: bad body need side`);
        assert.ok(DIALS[nd.dial] === true, `${o.id}: unknown dial ${nd.dial}`);
        assert.ok(nd.value >= 0 && nd.value <= 1, `${o.id}: need value out of range`);
      } else {
        assert.ok(SIDES[nd.who] === true, `${o.id}: bad head need side`);
        assert.ok(HEADS[nd.is] === true, `${o.id}: bad head need ${nd.is}`);
      }
    }
    const checkEffects = (list: Effect[], kind: string) => {
      for (const e of list) {
        if (e.kind === "gain" || e.kind === "lose") {
          assert.ok(SIDES[e.by] === true, `${o.id}: bad ${kind} side`);
          assert.ok(CONTROL_SET.has(e.control), `${o.id}: unknown ${kind} control ${e.control}`);
          if (e.kind === "gain") assert.ok([1, 2, 3].includes(e.quality), `${o.id}: bad ${kind} quality`);
        } else if (e.kind === "dial") {
          assert.ok(SIDES[e.who] === true, `${o.id}: bad ${kind} dial side`);
          assert.ok(DIALS[e.dial] === true, `${o.id}: unknown ${kind} dial`);
        } else {
          assert.ok(SIDES[e.who] === true, `${o.id}: bad ${kind} head side`);
          assert.ok(HEADS[e.to] === true, `${o.id}: bad ${kind} head ${e.to}`);
        }
      }
    };
    checkEffects(sim!.effects, "effect");
    checkEffects(sim!.failEffects ?? [], "failEffect");
    for (const force of sim!.forces) {
      assert.ok(SIDES[force.by] === true, `${o.id}: bad force side`);
      assert.ok(PART_SET.has(force.from), `${o.id}: bad force part ${force.from}`);
      assert.ok(PART_SET.has(force.on), `${o.id}: bad force target ${force.on}`);
      assert.ok(force.magnitude >= 0 && force.magnitude <= 1, `${o.id}: force magnitude out of range`);
      assert.ok(force.label.trim().length > 10, `${o.id}: force label too thin`);
    }
  }
  assert.equal(simOpts.size, 347, "expected 347 pins options");
});

test("every pins threat has exactly one annotation and answers map to counters", () => {
  assert.equal(PINS_SIM.threats.length, pinsThreats.length, "annotation count");
  for (const t of pinsThreats) {
    assert.ok(worldThreats.has(t.id), `threat not in WORLD: ${t.id}`);
    const sim = simThreats.get(t.id);
    assert.ok(sim, `missing threat annotation ${t.id}`);
    assert.equal(PINS_SIM.threats.filter(x => x.threatId === t.id).length, 1, `duplicate annotation ${t.id}`);
    assert.ok(sim!.tag.trim().length > 0, `${t.id}: empty tag`);
    assert.ok(sim!.counteredBy.length > 0, `${t.id}: no counters`);
    assert.ok(sim!.effort >= 0 && sim!.effort <= 1, `${t.id}: effort out of range`);
    assert.ok(sim!.forces.length > 0, `${t.id}: no forces`);
    for (const nd of sim!.needs) assert.ok(nd.why.trim().length > 10, `${t.id}: need without a real why`);
  }
  assert.equal(simThreats.size, 158, "expected 158 pins threats");
});

test("hard needs are satisfied by the situation's own annotated state", () => {
  for (const o of pinsOptions) {
    const state = simSits.get(o.from)!.state;
    for (const nd of simOpts.get(o.id)!.needs) {
      if (!nd.hard) continue;
      if (nd.kind === "control") {
        assert.ok(
          state.controls.some(c => c.by === nd.by && c.kind === nd.control && c.quality >= (nd.minQuality ?? 1)),
          `${o.id}: hard need ${nd.by}/${nd.control}>=${nd.minQuality} not in ${o.from}`,
        );
      } else if (nd.kind === "no-control") {
        assert.ok(!state.controls.some(c => c.by === nd.by && c.kind === nd.control), `${o.id}: hard no-control ${nd.by}/${nd.control} violated`);
      } else if (nd.kind === "body") {
        const v = state[nd.who][nd.dial];
        assert.ok(nd.op === ">=" ? v >= nd.value : v <= nd.value, `${o.id}: hard body need ${nd.who}.${nd.dial} ${nd.op} ${nd.value} fails (${v})`);
      } else {
        assert.equal(state[nd.who].head, nd.is, `${o.id}: hard head need ${nd.who}=${nd.is} fails (${state[nd.who].head})`);
      }
    }
  }
});

test("points mention both scoring rulesets and use the right values", () => {
  for (const id of ["sit.mount.top.settled", "sit.mount.high.top.settled", "sit.mount.smount.top.settled", "sit.mount.technical.top.settled", "sit.mount.low.top.settled"]) {
    const p = simSits.get(id)!.points!;
    assert.equal(p["ibjjf-white"]!.you, 4, `${id}: IBJJF mount is 4`);
    assert.equal(p.adcc!.you, 2, `${id}: ADCC mount is 2`);
  }
  for (const id of ["sit.mount.bottom.flat", "sit.mount.bottom.high", "sit.mount.bottom.technical"]) {
    const p = simSits.get(id)!.points!;
    assert.equal(p["ibjjf-white"]!.them, 4, `${id}: IBJJF mount against you is 4`);
    assert.equal(p.adcc!.them, 2, `${id}: ADCC mount against you is 2`);
  }
  for (const id of ["sit.kob.top.settled", "sit.kob.top.pushing-knee"]) {
    const p = simSits.get(id)!.points!;
    assert.equal(p["ibjjf-white"]!.you, 2, `${id}: IBJJF KOB is 2`);
    assert.equal(p.adcc!.you, 2, `${id}: ADCC KOB is 2`);
  }
  for (const id of ["sit.kob.bottom.pinned", "sit.kob.bottom.knee-framed"]) {
    const p = simSits.get(id)!.points!;
    assert.equal(p["ibjjf-white"]!.them, 2, `${id}: IBJJF KOB against you is 2`);
    assert.equal(p.adcc!.them, 2, `${id}: ADCC KOB against you is 2`);
  }
  for (const s of PINS_SIM.situations) {
    if (!s.points) continue;
    for (const rs of ["ibjjf-white", "adcc"] as const) assert.ok(s.points[rs], `${s.situationId}: missing ${rs} point note`);
  }
});

test("every non-terminal situation in the region has annotated options", () => {
  for (const s of pinsSituations) {
    if (s.terminal) continue;
    assert.ok(PINS_SIM.options.some(o => pinsOptions.find(p => p.id === o.optionId)?.from === s.id), `${s.id}: no annotated options`);
  }
});

test("shared validateSim accepts every pins annotation", () => {
  const problems = validateSim(mergeWorld([PINS]), { ...PINS_SIM, micro: [] });
  assert.deepEqual(problems, []);
});
