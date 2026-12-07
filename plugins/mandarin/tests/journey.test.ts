import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseCedict } from "../src/catalog.ts";
import { Datasets } from "../src/datasets.ts";
import { CHAINS, VOCAB, chainOf, stepOf } from "../src/journey/index.ts";
import { CLOSE_THRESHOLD, MATCH_THRESHOLD, alignLine, matchAnswer, pinyinVerdict, sampleReply, sampleReplyWithIntelligibility, similarity, weighReplies, wordsOf } from "../src/journey/core.ts";
import { validateChains, verifyAgainstCedict } from "../src/journey/validate.ts";
import { Journey, type JourneyHost } from "../src/journey-run.ts";
import type { JourneyView, Reply } from "../src/journey/types.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CEDICT = path.join(HERE, "..", ".cache", "cedict.txt.gz");

function tempDir(): string {
	return fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-journey-"));
}
function serviceAt(dir: string) {
	const store = new Store(dir);
	return new MandarinService(store, new Datasets(dir));
}

function fakeHost(result: unknown = { verdict: "natural", feedback: "Good line.", correction: "", pinyin: "" }): JourneyHost & { starts: Record<string, unknown>[]; registered: string[] } {
	const starts: Record<string, unknown>[] = [];
	const registered: string[] = [];
	return {
		starts, registered,
		workers: {
			register(definition) { registered.push(definition.id); return () => {}; },
			start(_id, options) { starts.push(options); return { id: "task-1", status: "running" }; },
			wait: async () => ({ id: "task-1", status: "succeeded", result }),
		},
		inference: { catalog: async () => ({ models: [{ provider: "fake", id: "model-a" }] }) },
	};
}

// ---- content ------------------------------------------------------------------------------------

test("journey content validates: structure, segmentation, pinyin and reachability", () => {
	const problems = validateChains(CHAINS, VOCAB);
	assert.deepEqual(problems, []);
	assert.equal(CHAINS.length, 9);
	assert.ok(CHAINS.reduce((n, c) => n + c.steps.length, 0) >= 45);
	assert.equal(new Set(CHAINS.map(c => c.id)).size, CHAINS.length);
});

test("journey lexicon readings agree with CC-CEDICT when the cached dictionary is present", { skip: !fs.existsSync(CEDICT) }, () => {
	const entries = parseCedict(zlib.gunzipSync(fs.readFileSync(CEDICT)).toString());
	assert.deepEqual(verifyAgainstCedict(entries, VOCAB), []);
});

test("every chain starts with an HSK-1-heavy scene and every early chain uses mostly starter words", () => {
	for (const chain of CHAINS.filter(c => c.level === 1)) {
		const start = chain.steps.find(s => s.id === chain.start)!;
		const words = wordsOf(start.say, VOCAB);
		const starter = words.filter(w => VOCAB.get(w)?.starter).length;
		assert.ok(starter / Math.max(1, words.length) >= 0.5, `${chain.id} start should lean on starter words (${starter}/${words.length})`);
	}
});

test("level-1 chains are mostly starter and HSK-1 words", () => {
	for (const chain of CHAINS.filter(c => c.level === 1)) {
		let total = 0, easy = 0;
		const count = (line: { h: string; p: string; g: string }) => {
			for (const token of alignLine(line, VOCAB).tokens) {
				if (!token.han) continue;
				total++;
				const entry = VOCAB.get(token.t);
				if (entry && (entry.starter || entry.lvl === 1)) easy++;
			}
		};
		for (const step of chain.steps) {
			count(step.say);
			for (const option of step.options) { count(option.say); for (const reply of option.hear ?? []) count(reply.say); }
			for (const avoid of step.avoid) count(avoid.say);
			for (const reply of step.hear) count(reply.say);
		}
		assert.ok(easy / total >= 0.6, `${chain.id}: only ${Math.round((100 * easy) / total)}% starter/HSK-1 tokens`);
	}
});

test("canonical chain order is a tree and terminal situations suggest a real next chain", () => {
	const root = CHAINS.filter(c => !c.after);
	assert.equal(root.length, 1);
	assert.equal(root[0]!.id, "first");
	for (const chain of CHAINS) {
		if (!chain.after) continue;
		assert.ok(chainOf(chain.after), `${chain.id} follows missing ${chain.after}`);
	}
	for (const chain of CHAINS) for (const step of chain.steps) for (const reply of [...step.hear, ...step.options.flatMap(o => o.hear ?? [])]) {
		if (reply.end?.nextChain) assert.ok(chainOf(reply.end.nextChain), `${step.id}: unknown next chain ${reply.end.nextChain}`);
	}
});

// ---- pure logic ---------------------------------------------------------------------------------

const line = { h: "我要一张票。", p: "Wǒ yào yì zhāng piào.", g: "I want one ticket." };

test("answer matching accepts hanzi, tone-marked pinyin, and treats toneless or wrong-tone pinyin as close", () => {
	assert.equal(similarity("我要一张票", line), 1);
	assert.ok(similarity("wǒ yào yì zhāng piào", line) >= 0.95);
	assert.ok(similarity("wo3 yao4 yi4 zhang1 piao4", line) >= 0.95);
	const toneless = similarity("wo yao yi zhang piao", line);
	assert.ok(toneless >= CLOSE_THRESHOLD && toneless < MATCH_THRESHOLD, `toneless pinyin is a near miss (${toneless})`);
	const wrongTone = similarity("wó yào yì zhāng piào", line);
	assert.ok(wrongTone < MATCH_THRESHOLD, `a wrong tone is not a match (${wrongTone})`);
	assert.equal(pinyinVerdict("wo yao yi zhang piao", line).tonesMissing, true);
	assert.ok(pinyinVerdict("wó yào yì zhāng piào", line).toneErrors >= 1);
	assert.ok(similarity("我要一张票！", line) >= 0.99);
	assert.ok(similarity("我要票", line) < MATCH_THRESHOLD);
	const options = [{ id: "a", say: line, register: "neutral" as const, why: "x" }];
	const avoid = [{ id: "bad", say: { h: "我要两张票。", p: "Wǒ yào liǎng zhāng piào.", g: "Two tickets." }, kind: "word-choice" as const, why: "wrong number" }];
	const exact = matchAnswer("我要一张票", options, avoid);
	assert.equal(exact.verdict, "matched");
	assert.equal(exact.option?.id, "a");
	assert.equal(matchAnswer("我要一张", options, avoid).verdict, "matched");
	const near = matchAnswer("我一张票", options, avoid);
	assert.equal(near.verdict, "close");
	const none = matchAnswer("你好", options, avoid);
	assert.equal(none.verdict, "none");
});

test("weighted replies sum to 100 and weightFor can silence a branch", () => {
	const replies: Reply[] = [
		{ id: "a", weight: 6, kind: "expected", say: line, next: "x" },
		{ id: "b", weight: 2, kind: "fast", say: line, next: "x", weightFor: { pick: 0 } },
		{ id: "c", weight: 1, kind: "confused", say: line, retry: true },
	];
	const all = weighReplies(replies);
	assert.equal(all.reduce((n, r) => n + r.pct, 0), 100);
	const silenced = weighReplies(replies, "pick");
	assert.equal(silenced.find(r => r.reply.id === "b"), undefined);
	assert.equal(silenced.reduce((n, r) => n + r.pct, 0), 100);
	const zero = () => 0;
	assert.equal(sampleReply(replies, undefined, zero).id, "a");
	const last = () => 0.999999;
	assert.equal(sampleReply(replies, "pick", last).id, "c");
});

// ---- runtime + persistence ------------------------------------------------------------------------

function unlock(journey: Journey, ...chains: string[]) {
	for (const chain of chains) journey.preteach(chain);
}

function newJourney(dir: string, host = fakeHost(), rng: () => number = () => 0) {
	const service = serviceAt(dir);
	const journey = new Journey(service, host, { signal: new AbortController().signal, rng, clock: () => new Date("2026-01-02T03:04:05Z") });
	journey.init();
	return { service, journey, host };
}

function walkTo(journey: Journey, view: JourneyView, option: string): JourneyView {
	const step = view.run!.step;
	const chosen = step.options.find(o => o.id === option);
	assert.ok(chosen, `option ${option} should be offered`);
	assert.ok(chosen!.say.h.length > 0);
	const after = journey.choose(option, "pick");
	assert.ok(after.run?.pending);
	return journey.next();
}

test("a run advances through weighted replies, tracks exposure, ends and survives a restart", () => {
	const dir = tempDir();
	const first = newJourney(dir);
	unlock(first.journey, "directions");
	let view = first.journey.start("directions", "explore");
	assert.equal(view.run?.step.id, "directions.street");
	assert.equal(view.run?.mode, "explore");
	assert.ok(view.run!.step.options.length >= 3);
	assert.equal(view.chains.find(c => c.id === "directions")!.visited, 1);

	// rng 0 → the first (most likely) reply, which leads to the route step.
	view = walkTo(first.journey, view, "metro");
	assert.equal(view.run?.step.id, "directions.route");
	assert.ok(first.service.store.state.journey.steps["directions.route"]);
	assert.ok(Object.keys(first.service.store.state.journey.exposure).length > 0);
	view = walkTo(first.journey, view, "thanks");
	assert.equal(view.run?.step.id, "directions.metro");
	view = walkTo(first.journey, view, "place");
	assert.equal(view.run?.step.id, "directions.metro-pay");
	view = walkTo(first.journey, view, "one");
	assert.equal(view.run?.step.id, "directions.platform");
	view = walkTo(first.journey, view, "thanks");
	assert.equal(view.run?.step.id, "directions.platform");
	assert.equal(view.run?.ending?.title, "On the train");
	assert.equal(view.chains.find(c => c.id === "directions")!.completed, 1);

	const saved = first.service.store.state.journey;
	assert.equal(saved.endings["directions.platform/r1"]!.count, 1);

	const second = newJourney(dir);
	const reloaded = second.journey.view();
	assert.equal(reloaded.run?.ending?.title, "On the train");
	assert.equal(reloaded.chains.find(c => c.id === "directions")!.visited, 5);
	assert.ok(reloaded.exposure.uniqueWords > 0);
});

test("explore mode can rewind and audition a different reply without corrupting the path", () => {
	const { journey } = newJourney(tempDir());
	unlock(journey, "directions");
	let view = journey.start("directions", "explore");
	view = walkTo(journey, view, "metro");
	assert.equal(view.run?.step.id, "directions.route");
	view = journey.rewind(0);
	assert.equal(view.run?.step.id, "directions.street");
	assert.equal(view.run?.path.length, 1);

	view = journey.choose("metro", "pick");
	const pending = view.run!.pending!;
	assert.ok(pending.replies.length >= 2);
	assert.equal(pending.replies.reduce((n, r) => n + r.pct, 0), 100);
	const other = pending.replies.find(r => r.id !== pending.sampled);
	assert.ok(other);
	view = journey.whatif(other!.id);
	assert.equal(view.run!.pending!.sampled, other!.id);
});

test("challenge mode hides options, matches a typed line and explains a listed mistake", () => {
	const dir = tempDir();
	const { journey } = newJourney(dir);
	unlock(journey, "directions", "arrive");
	let view = journey.start("directions", "challenge");
	assert.equal(view.run?.step.options.length, 0);

	const exact = journey.answer("请问，地铁站怎么走？", "type");
	assert.equal(exact.check.verdict, "matched");
	assert.equal(exact.view.run?.pending?.option?.id, "ask");
	view = journey.next();
	assert.ok(view.run);

	// Arrive chain: "拿着" is a listed rude line and should be recognised as a mistake, not as an option.
	const arrived = journey.start("arrive", "challenge");
	assert.equal(arrived.run?.step.id, "arrive.passport");
	const mistake = journey.answer("拿着。", "type");
	assert.equal(mistake.check.verdict, "none");
	assert.equal(mistake.check.avoid?.id, "take");
	assert.ok(mistake.view.run?.pending?.avoid?.why.includes("imperative"));
	assert.equal(journey.view().challenge.stumbled, 1);

	// A near miss returns candidates instead of pretending it was understood.
	journey.start("directions", "challenge");
	const close = journey.answer("我在找地站", "type");
	assert.equal(close.check.verdict, "close");
	assert.equal(close.check.option?.id, "metro");
	assert.ok(close.check.choices?.some(c => c.id === "metro"));
});

test("mining a word or a line creates real FSRS cards and is recorded", () => {
	const { journey, service } = newJourney(tempDir());
	const word = journey.mine("word", "地铁", "dìtiě", "metro");
	assert.equal(word.added.length, 1);
	assert.equal(word.added[0]!.id, "word:地铁");
	// One mining rule: the item joins the new-item queue rather than exploding today's load.
	assert.equal(service.store.state.cards["word:地铁|recognize"], undefined);
	assert.equal(service.store.state.items["word:地铁"]?.introducedAt, undefined);
	assert.ok(service.store.state.journey.mined["word:地铁"]);
	assert.ok(word.forecast && word.forecast.newLimit > 0);

	const sentence = journey.mine("sentence", "我要一张票。", "Wǒ yào yì zhāng piào.", "I want one ticket.");
	assert.equal(sentence.added.length, 1);
	assert.equal(service.store.state.items[sentence.added[0]!.id]?.hanzi, "我要一张票。");
	assert.equal(service.store.state.cards[`${sentence.added[0]!.id}|hear`], undefined);
});

test("the optional model check runs only when called, with an explicit model and purpose user", async () => {
	const host = fakeHost({ verdict: "understandable", feedback: "Clear, but 请 is missing.", correction: "请再说一遍。", pinyin: "Qǐng zài shuō yí biàn." });
	const { journey } = newJourney(tempDir(), host);
	unlock(journey, "directions");
	journey.start("directions", "challenge");
	assert.equal(host.starts.length, 0);
	const reply = await journey.check("再说一遍", { provider: "fake", id: "model-a" });
	assert.equal(host.starts.length, 1);
	const started = host.starts[0]!;
	assert.equal(started.purpose, "user");
	assert.deepEqual(started.model, { provider: "fake", id: "model-a" });
	assert.equal(reply.verdict, "understandable");
	assert.equal(reply.correction, "请再说一遍。");
	await assert.rejects(() => journey.check("再说一遍", { provider: "fake", id: "missing" }), /not available/);
	await assert.rejects(() => journey.check("再说一遍", undefined), /Choose a model/);
});

test("pinyin is visible on a fresh profile: no read card is not the same as a stable read card", () => {
	const { journey } = newJourney(tempDir());
	const view = journey.start("first", "explore");
	assert.equal(view.run!.step.say.pinyinMode, "show");
	for (const option of view.run!.step.options) assert.equal(option.say.pinyinMode, "show");
	assert.equal(view.run!.step.options[0]!.pinyinMode, "show");
});

test("the first chain is a day-1 micro-chain of starter chunks, and other chains need a pre-teach", () => {
	const first = chainOf("first")!;
	assert.equal(first.after, undefined);
	assert.ok(first.steps.length >= 5);
	const words = new Set(first.steps.flatMap(step => [...wordsOf(step.say, VOCAB), ...step.options.flatMap(option => wordsOf(option.say, VOCAB))]));
	assert.ok(words.size <= 40, `first chain stays small (${words.size} words)`);
	const starter = [...words].filter(word => VOCAB.get(word)?.starter).length;
	assert.ok(starter / words.size >= 0.8, `first chain is starter-heavy (${starter}/${words.size})`);

	const { journey } = newJourney(tempDir());
	const view = journey.view();
	const firstInfo = view.chains.find(chain => chain.id === "first")!;
	const arrive = view.chains.find(chain => chain.id === "arrive")!;
	assert.equal(firstInfo.locked, undefined);
	assert.equal(arrive.locked, true);
	assert.ok((arrive.preteach?.size ?? 0) >= 8 && (arrive.preteach?.size ?? 0) <= 12);
	assert.throws(() => journey.start("arrive", "explore"), /Pre-teach/);

	const taught = journey.preteach("arrive");
	assert.ok(taught.introduced >= 8);
	assert.equal(journey.view().chains.find(chain => chain.id === "arrive")!.locked, false);
	journey.start("arrive", "explore");
});

test("challenge matching honours swap slots and does not flag a valid short greeting as the 你好吗 mistake", () => {
	const arrived = stepOf("arrive.passport")!.step;
	const hello = matchAnswer("你好", arrived.options, arrived.avoid);
	assert.equal(hello.option?.id, undefined);
	assert.notEqual(hello.avoid?.id, "howareyou");
	// The actual rude line is still flagged.
	assert.equal(matchAnswer("拿着。", arrived.options, arrived.avoid).avoid?.id, "take");

	const stay = stepOf("arrive.stay")!.step;
	const swapped = matchAnswer("我住十天", stay.options, stay.avoid);
	assert.equal(swapped.verdict, "matched");
	assert.equal(swapped.option?.id, "five");

	const pinyin = matchAnswer("wo zhu wu tian", stay.options, stay.avoid);
	assert.equal(pinyin.verdict, "close");
	assert.equal(pinyin.option?.tonesMissing, true);
});

test("intelligibility sets the weight of the confused reply", () => {
	const replies: Reply[] = [
		{ id: "ok", weight: 9, kind: "expected", say: line, next: "x" },
		{ id: "huh", weight: 1, kind: "confused", say: line, retry: true },
	];
	let confused = 0;
	const mulberry = () => {
		let a = 1 + Math.floor(Math.random() * 1000);
		return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	};
	const rng = mulberry();
	for (let i = 0; i < 500; i++) if (sampleReplyWithIntelligibility(replies, undefined, rng, 0.2).id === "huh") confused++;
	assert.ok(confused > 250, `a barely intelligible line is usually not understood (${confused}/500)`);
	confused = 0;
	for (let i = 0; i < 500; i++) if (sampleReplyWithIntelligibility(replies, undefined, rng, 0.98).id === "huh") confused++;
	assert.ok(confused < 30, `a clear line is rarely not understood (${confused}/500)`);
});

test("Say it re-samples the pending reply, and Challenge can start from a step without restarting", () => {
	const { journey } = newJourney(tempDir(), fakeHost(), () => 0.99);
	unlock(journey, "directions");
	let view = journey.start("directions", "explore");
	view = journey.choose("metro", "pick");
	const low = journey.sayit({ score: 0.1, tonesPass: false, soundsPass: true });
	assert.equal(low.run?.pending?.intelligibility, 0.1);
	assert.equal(low.run?.pending?.sampled, "r4");

	journey.start("directions", "explore");
	journey.choose("metro", "pick");
	journey.next();
	const before = journey.view().run!;
	const challenged = journey.challengeFrom();
	assert.equal(challenged.run?.mode, "challenge");
	assert.equal(challenged.run?.step.id, before.step.id);
	assert.equal(challenged.run?.path.length, before.path.length);
	assert.equal(challenged.run?.step.options.length, 0);
});

test("a close Challenge verdict persists its attempt", () => {
	const dir = tempDir();
	const first = newJourney(dir);
	unlock(first.journey, "directions");
	first.journey.start("directions", "challenge");
	const close = first.journey.answer("我在找地站", "type");
	assert.equal(close.check.verdict, "close");
	const second = newJourney(dir);
	assert.equal(second.journey.view().challenge.attempts, 1);
});

test("the worker is registered at activation and the seed registry is complete", () => {
	const { host } = newJourney(tempDir());
	assert.ok(host.registered.includes("mandarin-journey-coach"));
	for (const chain of CHAINS) {
		assert.ok(stepOf(chain.start), `${chain.id} start step is registered`);
		for (const step of chain.steps) {
			assert.ok(step.options.length >= 3 && step.options.length <= 6);
			assert.ok(step.avoid.length >= 2);
			assert.ok(step.options.some(o => o.grammar));
			assert.ok(step.hear.some(r => r.kind === "confused") || step.options.some(o => o.hear?.some(r => r.kind === "confused")));
		}
	}
});
