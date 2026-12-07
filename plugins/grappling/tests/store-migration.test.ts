import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { deriveState, migrateItemMastery, viewOf } from "../src/mastery.ts";
import { DEFAULT_SETTINGS } from "../src/types.ts";
import { emptyStore, localDate, migrateStore, STORE_VERSION, StoreFile, trainingAt } from "../src/store.ts";
import { tempDir } from "./fakes.ts";

const T0 = Date.UTC(2026, 5, 1, 12);
const DAY = 86400000;

/** A complete v1 store: one mixed mastery card, a mat log entry and the v1 containers. */
function v1Store() {
  return {
    version: 1,
    settings: structuredClone(DEFAULT_SETTINGS),
    mastery: {
      "side.bottom": {
        card: { due: T0 + 5 * DAY, stability: 5, difficulty: 4, scheduled_days: 5, learning_steps: 0, reps: 2, lapses: 1, state: 2, last_review: T0 },
        events: [
          { t: T0 - DAY, kind: "live", rating: 1, source: "matlog", note: "got pinned" },
          { t: T0, kind: "review", rating: 3, source: "practice", note: "named the frames" },
        ],
        counts: { review: 1, drill: 0, live: 1, sim: 0, fail: 1, success: 1 },
      },
      "t.side-frame-shrimp": {
        card: { due: T0 + 2 * DAY, stability: 2, difficulty: 5, scheduled_days: 2, learning_steps: 0, reps: 1, lapses: 0, state: 2, last_review: T0 - DAY },
        events: [{ t: T0 - DAY, kind: "sim", rating: 3, source: "roll" }],
        counts: { review: 0, drill: 0, live: 0, sim: 1, fail: 0, success: 1 },
      },
    },
    overlay: { nodes: {}, edges: {} },
    proposals: [],
    matlog: [{ id: "m1", date: "2026-06-01", partnerNotes: "", text: "rolled", createdAt: T0 }],
    spar: [],
    clips: [],
    journey: { runs: [], fog: { situations: {}, options: {}, outcomes: {} }, poses: {}, prefs: { mode: "explore", level: "equal" } },
    rolls: [],
  };
}

test("v1 → v2 is lossless: every event, counter and the mixed card survive", () => {
  const raw = v1Store();
  const store = migrateStore(raw);
  assert.equal(store.version, 2);
  const item = store.mastery["side.bottom"]!;
  assert.deepEqual(item.events, raw.mastery["side.bottom"]!.events);
  assert.deepEqual(item.counts, { ...raw.mastery["side.bottom"]!.counts, decide: 0 });
  assert.deepEqual(item.card, raw.mastery["side.bottom"]!.card);
  // The last event was a review: the old mixed card is kept on the know channel.
  assert.deepEqual(item.channels.know.card, raw.mastery["side.bottom"]!.card);
  assert.equal(item.channels.know.events.length, 1);
  assert.equal(item.channels.live.events.length, 1);
  assert.equal(item.channels.live.events[0]!.rating, 1);
  assert.equal(item.channels.decide.events.length, 0);
  assert.equal(item.channels.drill.events.length, 0);
  // The simulator item becomes a decide-channel rehearsal, not a mat drill.
  const sim = store.mastery["t.side-frame-shrimp"]!;
  assert.equal(sim.channels.decide.events.length, 1);
  assert.equal(sim.channels.decide.events[0]!.kind, "sim");
  assert.deepEqual(sim.card, raw.mastery["t.side-frame-shrimp"]!.card);
  assert.equal(deriveState(sim), "rehearsed");
  // Existing evidence means placement is already done, not pending.
  assert.equal(store.today.placement?.status, "done");
});

test("each migrated channel has its own FSRS card and due date", () => {
  const store = migrateStore(v1Store());
  const item = store.mastery["side.bottom"]!;
  for (const ch of ["know", "decide", "drill", "live"] as const) {
    assert.ok(item.channels[ch].card, ch);
    assert.equal(typeof item.channels[ch].card.due, "number");
  }
  assert.ok(item.channels.know.card.due > 0);
  assert.ok(item.channels.live.card.due > 0);
  const view = viewOf(item, T0 + 1000);
  assert.equal(view.canDo, false);
  assert.equal(view.canRead, false);
  assert.equal(view.due, Math.min(item.channels.know.card.due, item.channels.live.card.due));
});

test("a v2 store round-trips without changing its channel cards", () => {
  const once = migrateStore(v1Store());
  const twice = migrateStore(JSON.parse(JSON.stringify(once)));
  assert.deepEqual(twice.mastery["side.bottom"]!.channels.know.card, once.mastery["side.bottom"]!.channels.know.card);
  assert.deepEqual(twice.mastery["side.bottom"]!.channels.live.events, once.mastery["side.bottom"]!.channels.live.events);
  assert.deepEqual(twice.mastery["side.bottom"]!.counts, once.mastery["side.bottom"]!.counts);
  assert.deepEqual(twice.today, once.today);
});

test("a fresh store starts placement pending; a newer schema is refused", () => {
  assert.equal(emptyStore().today.placement?.status, "pending");
  assert.throws(() => migrateStore({ version: STORE_VERSION + 1 }), /newer than this plugin supports/);
  assert.throws(() => migrateStore({}), /no version/);
});

test("StoreFile migrates a v1 file on load and writes v2 atomically", () => {
  const dir = tempDir();
  fs.writeFileSync(path.join(dir, "store.json"), JSON.stringify(v1Store()));
  const file = new StoreFile(dir).load();
  assert.equal(file.data.version, 2);
  assert.equal(file.data.mastery["side.bottom"]!.channels.live.events.length, 1);
  file.save();
  const reloaded = new StoreFile(dir).load();
  assert.equal(reloaded.data.version, 2);
  assert.equal(reloaded.data.mastery["side.bottom"]!.counts.live, 1);
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith(".tmp")), []);
});

test("training dates are local noon, and localDate is the calendar day rather than the UTC day", () => {
  const evening = new Date(2026, 5, 1, 23, 30, 0, 0).getTime();
  assert.equal(localDate(evening), "2026-06-01");
  const noon = trainingAt("2026-06-01", 0);
  assert.equal(new Date(noon).getHours(), 12);
  assert.equal(new Date(noon).getDate(), 1);
  assert.equal(trainingAt("not-a-date", 123), 123);
});

test("migrateItemMastery tolerates a missing or empty v1 record", () => {
  const empty = migrateItemMastery({ card: undefined, events: [], counts: {} });
  assert.equal(deriveState(empty), "unknown");
  assert.equal(empty.channels.know.events.length, 0);
  assert.equal(deriveState(migrateItemMastery(undefined)), "unknown");
});
