import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WORLD } from "../src/rpg/world/index.ts";
import { STANDING_SIM } from "../src/sim/annot/standing.ts";
import { BODY_PARTS, CONTROL_KINDS, type MicroState } from "../src/sim/types.ts";

const situations = new Set(WORLD.situations.map(s => s.id));
const options = new Set(WORLD.options.map(o => o.id));
const threats = new Set(WORLD.threats.map(t => t.id));
const controlKinds = new Set<string>(CONTROL_KINDS);
const bodyParts = new Set<string>(BODY_PARTS);
const bodyDials = ["posture", "base", "square", "pressure", "mobility", "fatigue"] as const;
const heads = ["inside", "outside", "above", "below", "neutral"];

function assertState(where: string, state: MicroState): void {
  for (const control of state.controls) {
    assert.ok(controlKinds.has(control.kind), `${where}: unknown control ${control.kind}`);
    assert.ok([1, 2, 3].includes(control.quality), `${where}: control quality ${control.quality}`);
  }
  for (const side of ["you", "them"] as const) {
    const body = state[side];
    for (const dial of bodyDials) {
      const value = body[dial];
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 1, `${where}: ${side}.${dial} out of 0..1: ${value}`);
    }
    assert.ok(heads.includes(body.head), `${where}: ${side}.head ${body.head}`);
  }
}

test("every standing situation is annotated exactly once and every state is valid", () => {
  const standingSituations = WORLD.situations.filter(s => s.id.startsWith("sit.stand.") || s.id.startsWith("sit.fh.") || s.id.startsWith("sit.turtle.") || s.id.startsWith("sit.back."));
  assert.equal(STANDING_SIM.situations.length, standingSituations.length);
  const seen = new Set<string>();
  for (const sim of STANDING_SIM.situations) {
    assert.ok(situations.has(sim.situationId), `annotation id not in WORLD: ${sim.situationId}`);
    assert.ok(!seen.has(sim.situationId), `duplicate situation annotation ${sim.situationId}`);
    seen.add(sim.situationId);
    assertState(sim.situationId, sim.state);
    for (const ruleset of Object.keys(sim.points ?? {})) {
      assert.ok(["ibjjf-white", "adcc", "sub-only"].includes(ruleset), `${sim.situationId}: unknown ruleset ${ruleset}`);
    }
  }
  for (const situation of standingSituations) assert.ok(seen.has(situation.id), `missing situation annotation ${situation.id}`);
});

test("every standing option is annotated exactly once with valid needs, effects and forces", () => {
  const standingOptions = WORLD.options.filter(o => o.from.startsWith("sit.stand.") || o.from.startsWith("sit.fh.") || o.from.startsWith("sit.turtle.") || o.from.startsWith("sit.back."));
  assert.equal(STANDING_SIM.options.length, standingOptions.length);
  const seen = new Set<string>();
  for (const sim of STANDING_SIM.options) {
    assert.ok(options.has(sim.optionId), `annotation id not in WORLD: ${sim.optionId}`);
    assert.ok(!seen.has(sim.optionId), `duplicate option annotation ${sim.optionId}`);
    seen.add(sim.optionId);
    assert.ok(sim.tag.trim().length > 0, `${sim.optionId}: empty tag`);
    assert.ok([1, 2, 3].includes(sim.beats), `${sim.optionId}: beats ${sim.beats}`);
    assert.ok(sim.effort >= 0 && sim.effort <= 1, `${sim.optionId}: effort ${sim.effort}`);
    assert.ok(sim.needs.length > 0, `${sim.optionId}: no needs`);
    assert.ok(sim.forces.length > 0, `${sim.optionId}: no forces`);
    for (const need of sim.needs) {
      if (need.kind === "control" || need.kind === "no-control") {
        assert.ok(controlKinds.has(need.control), `${sim.optionId}: unknown need control ${need.control}`);
      }
      if (need.kind === "body") assert.ok(bodyDials.includes(need.dial as never), `${sim.optionId}: unknown dial ${need.dial}`);
      assert.ok(need.why.trim().length > 0, `${sim.optionId}: need without why`);
    }
    for (const effect of sim.effects) {
      if (effect.kind === "gain" || effect.kind === "lose") assert.ok(controlKinds.has(effect.control), `${sim.optionId}: unknown effect control ${effect.control}`);
      if (effect.kind === "dial") assert.ok(bodyDials.includes(effect.dial as never), `${sim.optionId}: unknown effect dial ${effect.dial}`);
    }
    for (const force of sim.forces) {
      assert.ok(bodyParts.has(force.from), `${sim.optionId}: force from ${force.from}`);
      assert.ok(bodyParts.has(force.on), `${sim.optionId}: force on ${force.on}`);
      assert.ok(force.magnitude >= 0 && force.magnitude <= 1, `${sim.optionId}: force magnitude ${force.magnitude}`);
      assert.ok(force.label.trim().length > 0, `${sim.optionId}: force without label`);
    }
  }
  for (const option of standingOptions) assert.ok(seen.has(option.id), `missing option annotation ${option.id}`);
});

test("every standing threat is annotated exactly once with valid needs and forces", () => {
  const standingThreats = WORLD.threats.filter(t => t.from.startsWith("sit.stand.") || t.from.startsWith("sit.fh.") || t.from.startsWith("sit.turtle.") || t.from.startsWith("sit.back."));
  assert.equal(STANDING_SIM.threats.length, standingThreats.length);
  const seen = new Set<string>();
  for (const sim of STANDING_SIM.threats) {
    assert.ok(threats.has(sim.threatId), `annotation id not in WORLD: ${sim.threatId}`);
    assert.ok(!seen.has(sim.threatId), `duplicate threat annotation ${sim.threatId}`);
    seen.add(sim.threatId);
    assert.ok(sim.tag.trim().length > 0, `${sim.threatId}: empty tag`);
    assert.ok(sim.effort >= 0 && sim.effort <= 1, `${sim.threatId}: effort ${sim.effort}`);
    for (const need of sim.needs) {
      if (need.kind === "control" || need.kind === "no-control") assert.ok(controlKinds.has(need.control), `${sim.threatId}: unknown need control ${need.control}`);
      if (need.kind === "body") assert.ok(bodyDials.includes(need.dial as never), `${sim.threatId}: unknown dial ${need.dial}`);
      assert.ok(need.why.trim().length > 0, `${sim.threatId}: need without why`);
    }
    for (const force of sim.forces) {
      assert.ok(bodyParts.has(force.from), `${sim.threatId}: force from ${force.from}`);
      assert.ok(bodyParts.has(force.on), `${sim.threatId}: force on ${force.on}`);
      assert.ok(force.label.trim().length > 0, `${sim.threatId}: force without label`);
    }
  }
  for (const threat of standingThreats) assert.ok(seen.has(threat.id), `missing threat annotation ${threat.id}`);
});

test("every counteredBy tag is emitted by some standing option or threat", () => {
  const emitted = new Set([...STANDING_SIM.options.map(o => o.tag), ...STANDING_SIM.threats.map(t => t.tag)]);
  for (const sim of [...STANDING_SIM.options, ...STANDING_SIM.threats]) {
    for (const tag of sim.counteredBy) {
      assert.ok(emitted.has(tag), `${"optionId" in sim ? sim.optionId : sim.threatId}: counteredBy tag not emitted: ${tag}`);
    }
  }
});

test("validateSim agrees when the shared validator is present", async () => {
  // The validator is an optional cross-agent file: a static import would break typecheck before it exists.
  const path = fileURLToPath(new URL("../src/sim/validate.ts", import.meta.url));
  if (!existsSync(path)) return;
  const mod = (await import(pathToFileURL(path).href)) as { validateSim?: (world: unknown, sim: unknown) => string[] };
  if (typeof mod.validateSim !== "function") return;
  const problems = mod.validateSim(WORLD, { ...STANDING_SIM, micro: [] });
  assert.deepEqual(problems, []);
});
