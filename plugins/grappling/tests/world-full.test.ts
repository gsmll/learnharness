import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_GRAPH } from "../src/seed/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { validateWorld } from "../src/rpg/validate.ts";

test("full world validates: every situation is reachable and every target exists", () => {
  assert.deepEqual(validateWorld(WORLD, SEED_GRAPH), []);
});
