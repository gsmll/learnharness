import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { buildApi } from "../src/api.ts";
import { emptyState, Store } from "../src/store.ts";
import { Datasets } from "../src/datasets.ts";
import { MandarinService, } from "../src/service.ts";
import { ensureSceneItem, nextJourneyStep, planToday, resolveChunks, stepChunks } from "../src/plan.ts";
import { channelOpen, channelsFor, isKnown } from "../src/srs.ts";
import { Tts } from "../src/tts.ts";
import { emptyJourney } from "../src/journey/types.ts";
import type { CardRecord, Item, PersistedState } from "../src/types.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-plugin-test-"));
const day = (n: number) => new Date(`2026-06-${String(n).padStart(2, "0")}T09:00:00Z`);

function make(start = day(1)) {
	let clock = start;
	const dir = tmp();
	const store = new Store(dir, () => clock);
	const datasets = new Datasets(dir, { now: () => clock });
	const service = new MandarinService(store, datasets, () => clock);
	return { dir, store, service, advance: (to: Date) => { clock = to; }, now: () => clock };
}

const card = (item: Item, channel: CardRecord["channel"], overrides: Partial<CardRecord["fsrs"]> = {}, extra: Partial<CardRecord> = {}): CardRecord => ({
	itemId: item.id, channel, createdAt: item.introducedAt ?? "2026-06-01T09:00:00Z",
	fsrs: { due: "2026-06-01T09:00:00Z", stability: 0, difficulty: 0, scheduled_days: 0, learning_steps: 0, reps: 0, lapses: 0, state: 0, ...overrides },
	...extra,
});

test("plan: a finished run moves to the lead-in chain, not the step that just ended", () => {
	const { service, store } = make();
	const at = "2026-06-01T09:00:00.000Z";
	store.state.journey.chains.first = { started: at, completed: 1, last: at };
	store.state.journey.steps["first.bye"] = { visits: 1, first: at, last: at };
	store.state.journey.run = {
		chain: "first", mode: "challenge", path: [{ step: "first.bye" }], startedAt: at, updatedAt: at,
		ending: { reply: "end", step: "first.bye", ending: { title: "See you tomorrow", text: "You said goodbye.", outcome: "great" } },
	};
	const next = nextJourneyStep(store.state.journey)!;
	assert.equal(next.chain.id, "arrive", "the chain after the finished one");
	assert.equal(next.step.id, next.chain.start);
	assert.notEqual(next.step.id, "first.bye");
	const plan = planToday(service);
	assert.equal(plan.nextStep?.chain, "arrive");
	assert.notEqual(plan.nextStep?.step, "first.bye");
});

test("plan.today: day 1 starts with the tone foundation, the first scene and a tone primer", () => {
	const { service } = make();
	const plan = planToday(service);
	assert.deepEqual(plan.items.map(i => i.kind), ["review", "new", "challenge", "tone"]);
	assert.equal(plan.newChunks.length, 5);
	assert.deepEqual(plan.newChunks.map(c => c.id), ["syllable:tone-1", "syllable:tone-2", "syllable:tone-3", "syllable:tone-4", "sentence:好吗"]);
	assert.ok(plan.newChunks.every(c => c.kind === "syllable" || c.kind === "sentence"));
	assert.ok(plan.nextStep, "a beginner is taken into the first Journey step");
	assert.equal(plan.nextStep!.chain, "first");
	assert.ok(plan.nextStep!.options.length >= 2);
	assert.ok(plan.nextStep!.itemId.startsWith("sentence:scene:"), "the scene card exists");
	const scene = service.store.state.items[plan.nextStep!.itemId]!;
	assert.ok(scene.scene);
	assert.equal(channelsFor(scene).includes("respond"), true, "scene cards get the respond channel");
	assert.equal(plan.queue.filter(e => e.type === "intro").length, 5);
	assert.equal(plan.counts.newLimit >= 5, true);
	assert.equal(plan.toneWarmup.drill, "tone");
});

test("plan.today: after the foundation, new chunks come from the next Journey step and the tone warm-up follows confusions", () => {
	const { service, store } = make();
	for (const item of service.catalogItems().filter(i => i.pos === "foundation")) service.introduce(item.id, { countsToLimit: false });
	const plan = planToday(service);
	assert.equal(plan.newChunks.length, 5);
	assert.ok(plan.newChunks.every(c => !c.id.includes("tone-") && !c.id.includes("contrast-")), "foundation is done");
	const next = nextJourneyStep(service.store.state.journey)!;
	const stepWords = new Set(stepChunks(next.step));
	assert.ok(plan.newChunks.some(chunk => chunk.hanzi && stepWords.has(chunk.hanzi)), "the next Journey step is pre-taught");
	store.recordConfusion({ kind: "tone", expected: "3", heard: "2" });
	store.recordConfusion({ kind: "tone", expected: "3", heard: "2" });
	const warmer = planToday(service).toneWarmup;
	assert.equal(warmer.drill, "minimal-tone");
	assert.deepEqual(warmer.pair, { kind: "tone", expected: "3", heard: "2" });
	assert.match(warmer.detail, /2 times/);
});

test("evidence.record: true retrieval becomes a grade, exposure bumps the merged counter, confusion is stored", () => {
	const { service, store } = make();
	assert.equal(service.recordEvidence({ itemId: "word:nope", channel: "recognize", outcome: "pass", source: "today" }).ok, false);
	const pass = service.recordEvidence({ itemId: "word:我", channel: "recognize", outcome: "pass", confidence: 0.9, source: "journey" });
	assert.equal(pass.ok, true);
	assert.equal(pass.rating, 3);
	assert.ok(pass.due);
	const item = store.state.items["word:我"]!;
	assert.ok(item.introducedAt, "an existing un-introduced item is introduced without spending the allowance");
	assert.equal(store.state.cards["word:我|recognize"]!.lastRating, 3);
	assert.equal(store.state.evidence.length, 1);
	assert.equal(store.readLog().length, 1);
	const low = service.recordEvidence({ itemId: "word:我", channel: "recognize", outcome: "pass", confidence: 0.2, source: "sayit" });
	assert.equal(low.rating, 2, "low confidence turns a pass into Hard");
	assert.equal(service.recordEvidence({ itemId: "word:我", channel: "recognize", outcome: "fail", source: "challenge" }).rating, 1);
	const before = store.state.exposure["我"]?.count ?? 0;
	const exposure = service.recordEvidence({ itemId: "word:我", channel: "hear", outcome: "exposure", source: "journey" });
	assert.equal(exposure.exposure, before + 1);
	assert.equal(store.state.exposure["我"]!.count, before + 1);
	assert.equal(store.state.cards["word:我|hear"]?.fsrs.reps ?? 0, 0, "exposure never grades a card");
	service.recordEvidence({
		itemId: "word:我", channel: "hear", outcome: "pass", source: "drill",
		confusion: { kind: "initial", expected: "zh", heard: "z" },
	});
	assert.deepEqual(store.topConfusions()[0], { kind: "initial", expected: "zh", heard: "z", n: 1, last: "2026-06-01T09:00:00.000Z" });
	assert.equal(service.recordConfusion({ kind: "tone", expected: "2", heard: "3" }).n, 1);
	assert.equal(service.confusions("tone").length, 1);
});

test("queue: one channel per item per day, staged channels, and settings turn channels off", () => {
	const { service, store, advance } = make();
	const intro = service.introduce("word:你好");
	assert.equal(intro.cards.length, 4, "multi-character words are written through their characters, so no write card");
	const today = () => service.queue().entries.filter(e => e.type === "card" && e.itemId === "word:你好");
	const first = today();
	assert.equal(first.length, 1, "only one channel is queued on the introduction day");
	assert.equal(first[0]!.type === "card" && first[0]!.channel, "recognize");
	store.grade("word:你好", "recognize", 3);
	assert.equal(today().length, 0, "other channels are buried for the rest of the day");
	store.grade("word:你好", "recognize", 3, undefined);
	advance(day(2));
	const second = today();
	assert.equal(second.length, 1);
	assert.equal(second[0]!.type === "card" && second[0]!.channel, "hear", "a comprehension channel, not read/say/write");
	const item = store.state.items["word:你好"]!;
	const cards = store.cardsOf("word:你好");
	assert.equal(channelOpen(item, cards, "read", day(2)), true, "read opened after a Review comprehension");
	assert.equal(channelOpen(item, cards, "say", day(2)), true);
	assert.equal(channelOpen(item, cards, "write", day(2)), false, "write waits for day 3");
	assert.equal(channelOpen(item, cards, "respond", day(2)), true);
	const sentence = service.catalogItems().find(i => i.kind === "sentence")!;
	store.upsertItems([sentence]);
	assert.equal(channelsFor(sentence).includes("respond"), true);
	store.updateSettings({ channels: { write: false } });
	const cardsWithoutWrite = store.introduce(service.getItem("word:好")!, false);
	assert.deepEqual(cardsWithoutWrite.map(c => c.channel).sort(), ["hear", "read", "recognize", "say"].sort());
	assert.equal(store.settings.channels?.write, false);
	assert.throws(() => store.updateSettings({ channels: { bogus: true } }));
});

test("items.forChunks: resolves existing items, creates un-introduced words and sentence respond cards, idempotent", () => {
	const { service, store } = make();
	const first = resolveChunks(service, ["您", "护照", "请喝茶。", "你好", "zzz"]);
	assert.equal(first.items.filter(i => i.hanzi === "您")[0]!.kind, "word");
	assert.equal(first.items.filter(i => i.hanzi === "请喝茶。")[0]!.kind, "sentence");
	assert.ok(first.created.includes("word:您"));
	assert.ok(first.unmatched.includes("zzz"));
	assert.equal(store.state.items["word:您"]!.introducedAt, undefined, "created un-introduced");
	assert.equal(first.items.length, 4, "existing 你好 is not re-created as a different kind");
	const again = resolveChunks(service, ["您", "护照"]);
	assert.deepEqual(again.created, [], "idempotent");
	assert.deepEqual(again.items.map(i => i.introduced), [false, false]);
	assert.ok(again.items.every(i => i.pinyin), "Journey words carry pinyin");
	const sentence = store.state.items["sentence:请喝茶。"]!;
	assert.ok(sentence.pinyin && sentence.gloss);
	assert.equal(channelsFor(sentence).includes("respond"), true);
});

test("items.sceneCard: idempotent scene item with the NPC line and every acceptable reply", () => {
	const { service, store } = make();
	const first = ensureSceneItem(service, "first", "first.hello")!;
	assert.ok(first.scene);
	assert.equal(first.scene!.chain, "first");
	assert.equal(first.scene!.step, "first.hello");
	assert.ok(first.scene!.options.length >= 2);
	const again = ensureSceneItem(service, "first", "first.hello")!;
	assert.equal(again.id, first.id);
	assert.equal(Object.keys(store.state.items).filter(id => id === first.id).length, 1);
	assert.equal(ensureSceneItem(service, "first", "nope"), undefined);
	const sceneChannel = service.detail(first.id).channels;
	assert.ok(sceneChannel.includes("respond"));
});

test("store migration: schema 1 is preserved byte for byte and upgraded to 2 with last ratings and readings", () => {
	const dir = tmp();
	const intro = "2026-05-01T09:00:00.000Z";
	const journal = "2026-05-02T09:00:00.000Z";
	const card = (channel: CardRecord["channel"]): CardRecord => ({
		itemId: "word:可能", channel, createdAt: intro,
		fsrs: { due: "2026-05-10T09:00:00.000Z", stability: 5, difficulty: 4, scheduled_days: 3, learning_steps: 0, reps: 2, lapses: 0, state: 2, last_review: journal },
	});
	const story = { id: "s1", createdAt: intro, topic: "tea", length: "short" as const, model: { provider: "p", id: "m" }, task: { id: "t", requestId: "r" }, status: "ready" as const, readCount: 2 };
	const v1: Record<string, unknown> = {
		schema: 1,
		settings: { voice: "Eddy", rate: 140, dailyNewLimit: 7, pinyinDisplay: "show", maxReviews: 40, autoPlay: false },
		items: {
			"word:可能": { id: "word:可能", kind: "word", hanzi: "可能", pinyin: "kěnéng", gloss: "possible; maybe", source: "teacher", createdAt: intro, introducedAt: intro, rank: 3 },
			"char:了": { id: "char:了", kind: "character", hanzi: "了", pinyin: "le / liǎo", gloss: "complete; finish", source: "seed", createdAt: intro },
		},
		cards: { "word:可能|recognize": card("recognize"), "word:可能|read": card("read") },
		daily: { date: "2026-05-02", introduced: 1 },
		datasets: {}, conversations: [{ agentId: "a", definitionId: "d", scenario: { id: "s", title: "t", setting: "x", npc: "n", goal: "g" }, model: { provider: "p", id: "m" }, createdAt: intro, learnerWhy: {}, gist: {}, knownWordCount: 3 }],
		stories: [story], exposure: { 可能: { count: 2, last: journal } },
		definitions: [], journey: { ...emptyJourney(), steps: { "first.hello": { visits: 3, first: intro, last: journal } } },
		updatedAt: journal,
	};
	fs.writeFileSync(path.join(dir, "state.json"), JSON.stringify(v1));
	fs.writeFileSync(path.join(dir, "reviews.jsonl"), JSON.stringify({ at: journal, itemId: "word:可能", channel: "recognize", rating: 2 }) + "\n");
	const store = new Store(dir, () => new Date("2026-06-01T09:00:00Z"));
	assert.equal(store.state.schema, 2);
	assert.equal(store.state.settings.voice, "Eddy");
	assert.equal(store.state.settings.dailyNewLimit, 7);
	assert.deepEqual(store.state.settings.channels, { recognize: true, read: true, hear: true, say: true, write: true, respond: true });
	assert.deepEqual(store.state.items["word:可能"], (v1.items as Record<string, unknown>)["word:可能"]);
	assert.deepEqual(store.state.items["char:了"]!.readings, ["le", "liǎo"]);
	assert.equal(store.state.cards["word:可能|recognize"]!.lastRating, 2, "backfilled from reviews.jsonl");
	assert.equal(store.state.cards["word:可能|read"]!.lastRating, 3, "a card with no log line assumes a pass");
	assert.deepEqual(store.state.stories, [story]);
	assert.deepEqual(store.state.journey.steps["first.hello"], { visits: 3, first: intro, last: journal });
	assert.deepEqual(store.state.exposure["可能"], { count: 2, last: journal });
	assert.deepEqual(store.state.evidence, []);
	assert.deepEqual(store.state.missions, []);
	assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "state.json"), "utf8")).schema, 2, "migrated file is written back");
	// Lossless known semantics: the backfilled Review card counts as known only when reviewed a day later.
	assert.ok(isKnown(store.cardsOf("word:可能"), new Date("2026-06-01T09:00:00Z"), intro));
	assert.equal(emptyState(new Date()).schema, 2);
});

test("missions: a pending mission appears in the plan and completing it removes it", () => {
	const { service, store } = make();
	store.addMission({ id: "m1", title: "Order bubble tea", detail: "Use 少冰 and 半糖 this week.", chain: "food" });
	assert.equal(planToday(service).items.filter(i => i.kind === "mission").length, 1);
	assert.equal(store.pendingMission()?.id, "m1");
	store.completeMission("m1");
	assert.equal(store.pendingMission(), undefined);
	assert.equal(planToday(service).items.some(i => i.kind === "mission"), false);
});

test("API: plan.today, evidence.record, items.forChunks, items.sceneCard, confusions", async () => {
	const { service, dir } = make();
	const api = buildApi({ service, datasets: service.datasets, tts: new Tts(dir, { platform: "linux" }), signal: new AbortController().signal, emit: () => {} });
	const plan = await api["plan.today"]!({}) as { newChunks: unknown[]; nextStep?: { itemId: string } };
	assert.equal(plan.newChunks.length, 5);
	assert.ok(plan.nextStep);
	const evidence = await api["evidence.record"]!({ itemId: "word:我", channel: "recognize", outcome: "pass", source: "today" }) as { ok: boolean; rating?: number };
	assert.equal(evidence.ok, true);
	assert.equal(evidence.rating, 3);
	await assert.rejects(Promise.resolve().then(() => api["evidence.record"]!({ itemId: "word:我", channel: "bogus", outcome: "pass", source: "today" })), /Unknown channel/);
	const chunks = await api["items.forChunks"]!({ chunks: ["您", "护照"] }) as { created: string[] };
	assert.deepEqual(chunks.created.sort(), ["word:您", "word:护照"]);
	const scene = await api["items.sceneCard"]!({ chain: "first", step: "first.hello" }) as { itemId: string };
	assert.ok(scene.itemId);
	const sceneCards = await api["items.introduceScene"]!({ chain: "first", step: "first.hello" }) as { itemId: string; cards: { channel: string }[] };
	assert.equal(sceneCards.itemId, scene.itemId);
	assert.ok(sceneCards.cards.some(card => card.channel === "respond"));
	const confusion = await api["confusions.record"]!({ kind: "final", expected: "an", heard: "ang" }) as { n: number };
	assert.equal(confusion.n, 1);
	assert.equal((await api["confusions.list"]!({ kind: "final" }) as unknown[]).length, 1);
	const mission = await api["missions.add"]!({ id: "m2", title: "Say thanks", detail: "Thank the barista out loud.", chain: "food" }) as { id: string };
	assert.equal(mission.id, "m2");
	assert.equal((await api["missions.pending"]!({}) as { id: string }).id, "m2");
	assert.equal((await api["missions.complete"]!({ id: "m2" }) as { status: string }).status, "done");
});
