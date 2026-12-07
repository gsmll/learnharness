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
import { MATCH_THRESHOLD, alignLine, matchAnswer, sampleReply, similarity, weighReplies, wordsOf } from "../src/journey/core.ts";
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
	assert.equal(CHAINS.length, 8);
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
	assert.equal(root[0]!.id, "arrive");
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

test("answer matching accepts hanzi, tone-marked and tone-less pinyin, and near misses", () => {
	assert.equal(similarity("我要一张票", line), 1);
	assert.ok(similarity("wo yao yi zhang piao", line) >= 0.95);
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

function newJourney(dir: string, host = fakeHost()) {
	const service = serviceAt(dir);
	const journey = new Journey(service, host, { signal: new AbortController().signal, rng: () => 0, clock: () => new Date("2026-01-02T03:04:05Z") });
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
	assert.ok(service.store.state.cards["word:地铁|recognize"]);
	assert.ok(service.store.state.journey.mined["word:地铁"]);

	const sentence = journey.mine("sentence", "我要一张票。", "Wǒ yào yì zhāng piào.", "I want one ticket.");
	assert.equal(sentence.added.length, 1);
	assert.ok(service.store.state.cards[`${sentence.added[0]!.id}|hear`]);
});

test("the optional model check runs only when called, with an explicit model and purpose user", async () => {
	const host = fakeHost({ verdict: "understandable", feedback: "Clear, but 请 is missing.", correction: "请再说一遍。", pinyin: "Qǐng zài shuō yí biàn." });
	const { journey } = newJourney(tempDir(), host);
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
