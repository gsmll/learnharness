import { test } from "node:test";
import assert from "node:assert/strict";
import { applyEvent, applyMark, deriveState, outcomeToEvent, viewOf, EVENT_WEIGHT, DECAY_THRESHOLD } from "../src/mastery.ts";

const DAY = 86400000;
const T0 = Date.UTC(2026, 0, 1);

test("unknown until evidence exists", () => {
  assert.equal(deriveState(undefined), "unknown");
  assert.equal(viewOf(undefined, T0).state, "unknown");
});

test("tiers: review → learned, drill → drilled, live → hit-live", () => {
  const learned = applyEvent(undefined, { kind: "review", rating: 3, source: "practice" }, T0);
  assert.equal(deriveState(learned), "learned");
  const drilled = applyEvent(learned, { kind: "drill", rating: 3, source: "matlog" }, T0 + DAY);
  assert.equal(deriveState(drilled), "drilled");
  const live = applyEvent(drilled, { kind: "live", rating: 4, source: "matlog" }, T0 + 2 * DAY);
  assert.equal(deriveState(live), "hit-live");
});

test("sim successes are rehearsed, never drilled or hit-live", () => {
  const m = applyEvent(undefined, { kind: "sim", rating: 3, source: "spar" }, T0);
  assert.equal(deriveState(m), "rehearsed");
  assert.equal(viewOf(m, T0 + 1000).canDo, false, "a simulator rep is not a mat rep");
  assert.equal(viewOf(m, T0 + 1000).canRead, true);
});

test("channels keep can-read and can-do apart, each with its own card", () => {
  const read = applyEvent(undefined, { kind: "decide", rating: 3, source: "practice" }, T0);
  assert.equal(deriveState(read), "read");
  assert.equal(viewOf(read, T0 + 1000).canRead, true);
  assert.equal(viewOf(read, T0 + 1000).canDo, false);
  const drilled = applyEvent(read, { kind: "drill", rating: 3, source: "matlog" }, T0 + DAY);
  assert.equal(deriveState(drilled), "drilled");
  assert.equal(viewOf(drilled, T0 + 2 * DAY).canDo, true);
  assert.ok(drilled.channels.decide.card.stability > 0);
  assert.ok(drilled.channels.drill.card.stability > 0);
  assert.notEqual(drilled.channels.decide.card.due, drilled.channels.drill.card.due);
});

test("a recent live failure flips an item to failing, a later success recovers it", () => {
  let m = applyEvent(undefined, { kind: "live", rating: 3, source: "matlog" }, T0);
  m = applyEvent(m, { kind: "live", rating: 1, source: "matlog" }, T0 + DAY);
  assert.equal(deriveState(m), "failing");
  m = applyEvent(m, { kind: "live", rating: 3, source: "matlog" }, T0 + 2 * DAY);
  m = applyEvent(m, { kind: "live", rating: 3, source: "matlog" }, T0 + 3 * DAY);
  assert.equal(deriveState(m), "hit-live");
});

test("a live success increases stability more than a drilled or simulated one", () => {
  const first = (kind: "live" | "drill" | "sim") => applyEvent(undefined, { kind, rating: 3, source: "matlog" }, T0).card.stability;
  assert.ok(EVENT_WEIGHT.live > EVENT_WEIGHT.drill && EVENT_WEIGHT.drill > EVENT_WEIGHT.sim);
  assert.ok(first("live") > first("drill"));
  assert.ok(first("drill") > first("sim"));
  const again = (kind: "live" | "drill" | "sim") => {
    const m0 = applyEvent(undefined, { kind: "review", rating: 3, source: "practice" }, T0);
    return applyEvent(m0, { kind, rating: 3, source: "matlog" }, T0 + 3 * DAY).card.stability;
  };
  assert.ok(again("live") > again("drill"));
  assert.ok(again("drill") > again("sim"));
});

test("decay is derived from retrievability and shows up as time passes", () => {
  const m = applyEvent(undefined, { kind: "drill", rating: 3, source: "matlog" }, T0);
  const fresh = viewOf(m, T0 + 1000);
  assert.ok(fresh.retrievability! > 0.95);
  assert.equal(fresh.decaying, false);
  const late = viewOf(m, T0 + 60 * DAY);
  assert.ok(late.retrievability! < DECAY_THRESHOLD);
  assert.equal(late.decaying, true);
  assert.equal(late.state, "drilled");
});

test("manual marks translate into evidence; unknown resets", () => {
  let m = applyMark(undefined, "hit-live", T0);
  assert.equal(deriveState(m), "hit-live");
  assert.equal(m!.events[0]!.source, "manual");
  m = applyMark(m, "failing", T0 + DAY);
  assert.equal(deriveState(m), "failing");
  assert.equal(applyMark(m, "unknown", T0 + 2 * DAY), undefined);
});

test("debrief outcomes map to evidence: live success defaults to Good, stall is Hard, a tougher partner is Harder", () => {
  assert.deepEqual(outcomeToEvent("live", "success"), { kind: "live", rating: 3 });
  assert.deepEqual(outcomeToEvent("drilled", "success"), { kind: "drill", rating: 3 });
  assert.deepEqual(outcomeToEvent("sim", "failure"), { kind: "sim", rating: 1 });
  assert.equal(outcomeToEvent("live", "stall").rating, 2);
  assert.equal(outcomeToEvent("live", "success", "Sam, black belt").rating, 2);
  assert.equal(outcomeToEvent("live", "success", "a first-week white belt").rating, 3);
});

test("event history is capped but counters persist", () => {
  let m = applyEvent(undefined, { kind: "drill", rating: 3, source: "matlog" }, T0);
  for (let i = 1; i < 60; i++) m = applyEvent(m, { kind: "drill", rating: 3, source: "matlog" }, T0 + i * DAY);
  assert.ok(m.events.length <= 40);
  assert.equal(m.counts.drill, 60);
});
