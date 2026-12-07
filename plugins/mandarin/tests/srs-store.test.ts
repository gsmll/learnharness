import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { FSRS_WEIGHT_COUNT, buildQueue, channelsFor, isKnown, masteryOf, newFsrs, retrievability, reviewCard } from "../src/srs.ts";
import { Store, StoreError, sanitizeSettings } from "../src/store.ts";
import { DEFAULT_SETTINGS, type CardRecord, type Item } from "../src/types.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-test-"));
const item = (id: string, kind: Item["kind"] = "word", hanzi = "你"): Item => ({ id, kind, hanzi, pinyin: "nǐ", gloss: "you", source: "seed", createdAt: "2026-01-01T00:00:00.000Z" });
const minutes = (n: number) => n * 60_000;

test("scheduler is FSRS-6 (21 weights) and Good on a new card enters learning", () => {
	assert.equal(FSRS_WEIGHT_COUNT, 21);
	const now = new Date("2026-01-01T10:00:00Z");
	const card = reviewCard(newFsrs(now), 3, now);
	assert.equal(card.state, 1);
	assert.equal(card.reps, 1);
	assert.ok(new Date(card.due).getTime() - now.getTime() <= minutes(15));
	const again = reviewCard(card, 1, new Date(now.getTime() + minutes(11)));
	assert.ok(again.lapses >= 0);
	assert.equal(retrievability(newFsrs(now), now), 0);
	// JSON round trip does not change scheduling.
	const clone = JSON.parse(JSON.stringify(card));
	assert.deepEqual(reviewCard(clone, 3, new Date(now.getTime() + minutes(12))), reviewCard(card, 3, new Date(now.getTime() + minutes(12))));
});

test("graduating through reviews grows stability and interval", () => {
	let now = new Date("2026-01-01T00:00:00Z");
	let card = newFsrs(now);
	for (let i = 0; i < 6; i++) { card = reviewCard(card, 3, now); now = new Date(card.due); }
	assert.equal(card.state, 2);
	assert.ok(card.scheduled_days >= 3, `interval ${card.scheduled_days}`);
});

test("channels per kind", () => {
	assert.deepEqual(channelsFor({ kind: "syllable" }), ["hear", "say"]);
	assert.deepEqual(channelsFor({ kind: "word", hanzi: "我" }), ["recognize", "read", "hear", "say", "write"]);
	assert.deepEqual(channelsFor({ kind: "word", hanzi: "老师" }), ["recognize", "read", "hear", "say"]);
	assert.deepEqual(channelsFor({ kind: "character", hanzi: "客" }), ["recognize", "read", "write"]);
	assert.deepEqual(channelsFor({ kind: "grammar" }), ["recognize"]);
});

test("queue: learning cards first, siblings spread, new items limited, max reviews", () => {
	const now = new Date("2026-01-02T00:00:00Z");
	const card = (itemId: string, channel: CardRecord["channel"], dueMinutesAgo: number, state: 0 | 1 | 2 | 3 = 2): CardRecord =>
		({ itemId, channel, createdAt: "x", fsrs: { ...newFsrs(now), due: new Date(now.getTime() - minutes(dueMinutesAgo)).toISOString(), state, reps: 1 } });
	const cards = [card("a", "read", 500), card("a", "hear", 400), card("b", "read", 300), card("c", "read", 10, 1), card("d", "read", -60)];
	const queue = buildQueue({ cards, now, maxReviews: 10, newCandidates: [item("n1"), item("n2"), item("n3")], newRemaining: 2 });
	const ids = queue.map(e => (e.type === "intro" ? `new:${e.itemId}` : `${e.itemId}/${e.type === "card" ? e.channel : ""}`));
	assert.equal(ids[0], "c/read", "learning step first");
	assert.ok(!ids.includes("d/read"), "not yet due");
	assert.notEqual(ids[1]!.split("/")[0], ids[2]!.split("/")[0], "siblings are not adjacent when avoidable");
	assert.deepEqual(ids.slice(-2), ["new:n1", "new:n2"]);
	assert.equal(buildQueue({ cards, now, maxReviews: 2, newCandidates: [], newRemaining: 0 }).length, 2);
});

test("mastery and known words: a day-later Review comprehension card with last rating >= 2", () => {
	const now = new Date("2026-01-04T00:00:00Z");
	const intro = "2026-01-01T00:00:00Z";
	const rec = (channel: CardRecord["channel"], reps: number, state: 0 | 1 | 2 | 3, stability: number, lastRating?: 1 | 2 | 3 | 4, lastReview?: string): CardRecord =>
		({ itemId: "w", channel, createdAt: intro, ...(lastRating ? { lastRating } : {}), fsrs: { ...newFsrs(now), reps, state, stability, ...(lastReview ? { last_review: lastReview } : {}) } });
	assert.equal(masteryOf({}, []), "new");
	assert.equal(masteryOf({ introducedAt: "x" }, [rec("recognize", 0, 0, 0)]), "learning");
	assert.equal(masteryOf({ introducedAt: "x" }, [rec("recognize", 3, 2, 10, 3, "2026-01-03T00:00:00Z")]), "known");
	assert.equal(masteryOf({ introducedAt: "x" }, [rec("recognize", 9, 2, 60, 3, "2026-01-03T00:00:00Z")]), "mature");
	assert.ok(!isKnown([rec("say", 5, 2, 9, 3, "2026-01-03T00:00:00Z")], now, intro), "production alone is not comprehension");
	assert.ok(!isKnown([rec("hear", 1, 1, 1, 3, "2026-01-02T00:00:00Z")], now, intro), "Learning state is not known");
	assert.ok(!isKnown([rec("recognize", 3, 2, 9, 1, "2026-01-03T00:00:00Z")], now, intro), "an Again is not known");
	assert.ok(!isKnown([rec("recognize", 3, 2, 9, 3, "2026-01-01T10:00:00Z")], now, intro), "same-day review is not known");
	assert.ok(!isKnown([rec("recognize", 3, 2, 9, 3, "2026-01-01T20:00:00Z")], now, intro), "review less than a day after intro is not known");
	assert.ok(isKnown([rec("recognize", 3, 2, 9, 2, "2026-01-02T00:00:00Z")], now, intro), "Hard on a later day counts");
});

test("store: introduce, grade, and state survives a restart", () => {
	const dir = tmp();
	let clock = new Date("2026-03-01T09:00:00Z");
	const store = new Store(dir, () => clock);
	const cards = store.introduce(item("word:你"), true);
	assert.equal(cards.length, 5);
	assert.equal(store.state.daily.introduced, 1);
	const graded = store.grade("word:你", "recognize", 3, { note: "test" });
	assert.equal(graded.fsrs.reps, 1);
	assert.equal(store.state.cards["word:你|recognize"]!.lastRating, 3);
	assert.deepEqual(store.state.study["word:你"], { date: "2026-03-01", channels: ["recognize"] });
	const before = JSON.stringify(store.state.cards["word:你|recognize"]);

	clock = new Date("2026-03-01T09:30:00Z");
	const reopened = new Store(dir, () => clock);
	assert.equal(JSON.stringify(reopened.state.cards["word:你|recognize"]), before, "FSRS state persisted");
	assert.equal(reopened.state.items["word:你"]!.introducedAt, "2026-03-01T09:00:00.000Z");
	assert.equal(reopened.readLog().length, 1);
	assert.equal(reopened.readLog()[0]!.detail?.note, "test");
	assert.ok(fs.readdirSync(dir).every(f => !f.endsWith(".tmp")), "no temp files left behind");
	assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "state.json"), "utf8")).schema, 2);
});

test("store: daily allowance resets on a new local day and gates the queue", () => {
	const dir = tmp();
	let clock = new Date(2026, 2, 1, 12, 0, 0);
	const store = new Store(dir, () => clock);
	store.updateSettings({ dailyNewLimit: 2 });
	const candidates = ["a", "b", "c"].map(k => item(`word:${k}`, "word", k));
	store.introduce(candidates[0]!, true); store.introduce(candidates[1]!, true);
	assert.equal(store.queue(candidates.slice(2)).entries.filter(e => e.type === "intro").length, 0);
	clock = new Date(2026, 2, 2, 8, 0, 0);
	assert.equal(store.queue(candidates.slice(2)).entries.filter(e => e.type === "intro").length, 1);
	assert.equal(store.queue([]).counts.newToday, 0);
});

test("store refuses a newer schema, quarantines corrupt JSON, rejects bad grades", () => {
	const dir = tmp();
	fs.writeFileSync(path.join(dir, "state.json"), JSON.stringify({ schema: 99 }));
	assert.throws(() => new Store(dir), (e: Error) => e instanceof StoreError && /schema 99/.test(e.message));
	assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "state.json"), "utf8")).schema, 99, "newer file untouched");

	const dir2 = tmp();
	fs.writeFileSync(path.join(dir2, "state.json"), "{not json");
	const store = new Store(dir2);
	assert.equal(store.state.schema, 2);
	assert.ok(fs.readdirSync(dir2).some(f => f.startsWith("state.json.corrupt-")));
	assert.throws(() => store.grade("nope", "read", 3), StoreError);
	store.introduce(item("word:x", "word", "x"), false);
	assert.throws(() => store.grade("word:x", "read", 7 as never), StoreError);
});

test("settings are validated and clamped", () => {
	assert.equal(sanitizeSettings({ voice: "Eddy" }, DEFAULT_SETTINGS).voice, "Eddy");
	assert.throws(() => sanitizeSettings({ voice: "Samantha" }, DEFAULT_SETTINGS), StoreError);
	assert.equal(sanitizeSettings({ rate: 9999 }, DEFAULT_SETTINGS).rate, 300);
	assert.equal(sanitizeSettings({ dailyNewLimit: -4 }, DEFAULT_SETTINGS).dailyNewLimit, 0);
	assert.throws(() => sanitizeSettings({ pinyinDisplay: "bold" }, DEFAULT_SETTINGS), StoreError);
	assert.deepEqual(sanitizeSettings({ calibration: { lowHz: 100, highHz: 220 } }, DEFAULT_SETTINGS).calibration, { lowHz: 100, highHz: 220 });
	assert.throws(() => sanitizeSettings({ calibration: { lowHz: 100, highHz: 101 } }, DEFAULT_SETTINGS), StoreError);
	assert.equal(sanitizeSettings({ calibration: null }, { ...DEFAULT_SETTINGS, calibration: { lowHz: 1e2, highHz: 2e2 } }).calibration, undefined);
});
