import { test } from "node:test";
import assert from "node:assert/strict";
import { roundTitle } from "../src/ui/matlog.ts";

test("round titles read naturally whatever the model put in the partner field", () => {
  assert.equal(roundTitle("R2", 1), "Round 2");
  assert.equal(roundTitle("Blue belt R1", 0), "Round 1 · Blue belt");
  assert.equal(roundTitle("Round 3", 2), "Round 3");
  assert.equal(roundTitle("Alex", 3), "Round 4 · Alex");
  assert.equal(roundTitle(undefined, 0), "Round 1");
  assert.equal(roundTitle("with a purple belt", 1), "Round 2 · a purple belt");
});
