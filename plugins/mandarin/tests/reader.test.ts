import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { MANDARIN_INSTRUCTIONS, TOOL_GRADED, createTools, formatGradedText } from "../src/agent-integration.ts";
import { Datasets } from "../src/datasets.ts";
import {
	CHECK_SCHEMA, COVERAGE_TARGET, FRAMES, LENGTH_CHARS, STORY_SCHEMA, frameSentences, knownPromptLists, measureCoverage, newWordCap, normalizeStory, splitSentences, storyPrompt, validateCheck, validateStory,
} from "../src/reader-core.ts";
import { Reader, ReaderError, type ReaderHost } from "../src/reader.ts";
import { readerApi } from "../src/reader-api.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";
import type { Story } from "../src/types.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-reader-"));
const MODEL = { provider: "fake", id: "model-1" };
const KNOWN = ["我", "你", "他", "是", "的", "学生", "老师", "好", "很", "在", "家", "学校"];

// ---- pure functions ---------------------------------------------------------------------------------

test("splitSentences keeps closing punctuation and quotes and drops blanks", () => {
	assert.deepEqual(splitSentences("我是学生。你好！\n你是老师吗？“好。”再见"), ["我是学生。", "你好！", "你是老师吗？", "“好。”", "再见"]);
	assert.deepEqual(splitSentences(""), []);
});

test("newWordCap is three per hundred characters, at least one", () => {
	assert.equal(newWordCap(120), 3);
	assert.equal(newWordCap(250), 7);
	assert.equal(newWordCap(30), 1);
});

test("coverage: max-match segmentation, known / declared / name / unexplained", () => {
	const vocab = new Set(["我", "是", "学生", "老师", "医生", "朋友", "你", "他", "北京", "烤鸭", "北京烤鸭"]);
	const known = new Set(["我", "是", "学生", "你", "老师"]);
	const { coverage, tokens } = measureCoverage({ text: "我是学生。你是老师。他是医生。", known, inVocab: w => vocab.has(w), segmenter: "starter" });
	assert.equal(coverage.total, 9);
	assert.equal(coverage.known, 7);
	assert.equal(coverage.unexplained, 2);
	assert.deepEqual(coverage.unexplainedWords.sort(), ["他", "医生"].sort());
	assert.equal(coverage.knownPct, 77.8);
	assert.equal(coverage.met, false);
	assert.deepEqual(tokens.filter(t => t.status === "unknown").map(t => t.text), ["他", "医生"]);
	// Declaring the word moves it from unexplained to declared; names leave the denominator.
	const declared = measureCoverage({ text: "小明是学生。他是医生。", known: new Set([...known, "他"]), newWords: ["医生"], names: ["小明"], inVocab: w => vocab.has(w) || w === "小明", segmenter: "starter" });
	assert.equal(declared.coverage.names, 1);
	assert.equal(declared.coverage.total, 5);
	assert.equal(declared.coverage.declared, 1);
	assert.equal(declared.coverage.declaredCount, 1);
	assert.equal(declared.coverage.understoodPct, 100);
	assert.equal(declared.coverage.knownPct, 80);
	assert.equal(declared.coverage.met, true);
	// The longest dictionary word wins over its parts; unknown parts of a known compound stay known only when every character is known.
	const long = measureCoverage({ text: "我是北京烤鸭", known: new Set(["我", "是"]), inVocab: w => vocab.has(w), segmenter: "cedict" });
	assert.deepEqual(long.tokens.filter(t => t.han).map(t => t.text), ["我", "是", "北京烤鸭"]);
	assert.equal(long.coverage.segmenter, "cedict");
	const compound = measureCoverage({ text: "我是北京", known: new Set(["我", "是", "北", "京"]), inVocab: w => vocab.has(w), segmenter: "starter" });
	assert.equal(compound.coverage.knownPct, 100);
	// Empty / non-Chinese text is never "met".
	assert.equal(measureCoverage({ text: "hello", known, inVocab: () => false, segmenter: "starter" }).coverage.met, false);
});

test("coverage: too many declared new words fails even at 100% understood", () => {
	const words = ["医生", "朋友", "北京", "美国"];
	const result = measureCoverage({ text: "医生朋友北京美国", known: new Set(), newWords: words, inVocab: w => words.includes(w), segmenter: "starter", chars: 30 });
	assert.equal(result.coverage.understoodPct, 100);
	assert.equal(result.coverage.declaredCap, 1);
	assert.equal(result.coverage.met, false);
});

function story(han: string, extra: Partial<Record<string, unknown>> = {}) {
	return {
		title: "题目", hanzi: han, pinyin: "wǒ shì xuésheng", english: "I am a student.", summary: "A student.", new_words: [], names: [],
		questions: [{ q: "Who?", answer: "A student." }, { q: "Where?", answer: "School." }, { q: "When?", answer: "Now." }], ...extra,
	};
}
const GOOD = "我是学生。你是老师。".repeat(8);
const BAD = GOOD + "他是医生。".repeat(2);
const validation = { known: new Set(KNOWN), inVocab: (w: string) => ["医生", ...KNOWN].includes(w), chars: LENGTH_CHARS.short, segmenter: "starter" as const };

test("validateStory: coverage rejected once with measured feedback, then accepted so the true number is shown", () => {
	validateStory(story(GOOD), validation, 1);
	assert.throws(() => validateStory(story(BAD), validation, 1), /Measured coverage: .*医生.*Replace each/);
	validateStory(story(BAD), validation, 2);
	// An unknown word the model declares inside the cap is fine.
	validateStory(story(GOOD + "我是你的医生。", { new_words: [{ h: "医生", p: "yīshēng", g: "doctor" }] }), validation, 1);
});

test("validateStory: structure is enforced on every attempt", () => {
	assert.throws(() => validateStory(story("我是学生。"), validation, 2), /only \d+ Chinese characters/);
	assert.throws(() => validateStory(story(GOOD, { pinyin: "我是" }), validation, 2), /pinyin must not contain hanzi/);
	assert.throws(() => validateStory(story(GOOD, { questions: [{ q: "a", answer: "b" }] }), validation, 2), /exactly three questions/);
	assert.throws(() => validateStory(story(GOOD, { new_words: [{ h: "朋友", p: "péngyou", g: "friend" }] }), validation, 2), /does not appear in the passage/);
	assert.throws(() => validateStory(story("abc def ghi jkl mno pqr"), validation, 2), /no Chinese text|only 0/);
});

test("normalizeStory maps the snake_case result and clips", () => {
	const s = normalizeStory(story(GOOD, { new_words: [{ h: "朋友", p: "péngyou", g: "friend" }, { h: "abc", p: "", g: "x" }], names: ["小明", ""] }));
	assert.deepEqual(s.newWords, [{ h: "朋友", p: "péngyou", g: "friend" }]);
	assert.deepEqual(s.names, ["小明"]);
	assert.equal(s.questions.length, 3);
});

test("schemas and prompts: new-word cap, practice words first, three questions", () => {
	const schema = STORY_SCHEMA as unknown as { required: string[]; properties: { questions: { minItems: number; maxItems: number } } };
	assert.ok(schema.required.includes("new_words") && schema.required.includes("names"));
	assert.equal(schema.properties.questions.minItems, 3);
	assert.equal(schema.properties.questions.maxItems, 3);
	assert.ok((CHECK_SCHEMA as unknown as { required: string[] }).required.includes("verdicts"));
	const lists = knownPromptLists([
		{ hanzi: "好", mastery: "mature", exposures: 5 }, { hanzi: "吃", mastery: "learning", exposures: 3 }, { hanzi: "喝", mastery: "learning", exposures: 0 }, { hanzi: "水", mastery: "known", exposures: 0 },
	]);
	assert.deepEqual(lists.practice, ["喝", "吃"]);
	assert.deepEqual(lists.comfortable, ["水", "好"]);
	const prompt = storyPrompt({ topic: "market", length: "short", chars: 120, lists, assumedStarter: false });
	assert.match(prompt, /at most 3 declared new words/);
	assert.match(prompt, /PRACTICE words[^\n]*喝 吃/);
	assert.match(prompt, /Topic or genre: market/);
	assert.throws(() => validateCheck({ verdicts: [] }, 3), /exactly 3 verdicts/);
	validateCheck({ verdicts: [{}, {}, {}] }, 3);
	assert.equal(COVERAGE_TARGET, 0.98);
});

test("frame sentences use only known words, are deterministic per seed and skip impossible frames", () => {
	const known = new Set(KNOWN);
	const a = frameSentences(known, 4, 7), b = frameSentences(known, 4, 7);
	assert.deepEqual(a, b);
	assert.ok(a.length >= 3);
	for (const s of a) assert.ok(measureCoverage({ text: s, known, inVocab: w => known.has(w), segmenter: "starter" }).coverage.unexplained === 0, s);
	assert.deepEqual(frameSentences(new Set(["猫"]), 4, 1), []);
	assert.ok(FRAMES.length >= 8);
});

// ---- the worker flow with a fake host ---------------------------------------------------------------

interface Def { id: string; validateResult?: (result: unknown, context: { taskId: string; input: unknown }) => void | Promise<void> }
function fakeHost() {
	const defs = new Map<string, Def>();
	const tasks = new Map<string, { id: string; status: string; result?: unknown; error?: { message: string } }>();
	const waiters = new Map<string, (o: never) => void>();
	const starts: { definition: string; requestId: string; input: unknown; prompt: string; model: unknown; purpose: string; maxTurns?: number }[] = [];
	const host: ReaderHost = {
		workers: {
			register: def => { defs.set(def.id, def); return () => defs.delete(def.id); },
			start(definition, options) {
				assert.ok(defs.has(definition), "definition registered before start");
				const task = { id: `task-${tasks.size + 1}`, status: "running" };
				tasks.set(task.id, task);
				starts.push({ definition, ...options });
				return task;
			},
			get: id => { const t = tasks.get(id); if (!t) throw new Error("unknown task"); return t; },
			wait(id) { const w = Promise.withResolvers<never>(); waiters.set(id, w.resolve); return w.promise; },
		},
		inference: { catalog: async () => ({ models: [MODEL] }) },
	};
	/** Simulate the host loop: the model submits each result in turn; the validator may reject (correction turn). */
	const submit = async (id: string, definition: string, ...results: unknown[]) => {
		const def = defs.get(definition)!;
		const start = starts.find(s => s.requestId && tasks.get(id) && starts.indexOf(s) === Number(id.split("-")[1]) - 1)!;
		const feedback: string[] = [];
		for (const result of results) {
			try { await def.validateResult!(result, { taskId: id, input: start.input }); const t = tasks.get(id)!; t.status = "succeeded"; t.result = result; waiters.get(id)?.({ id, status: "succeeded", result } as never); return { accepted: result, feedback }; }
			catch (error) { feedback.push((error as Error).message); }
		}
		const t = tasks.get(id)!; t.status = "failed"; t.error = { message: "no result accepted" };
		waiters.get(id)?.({ id, status: "failed", error: t.error } as never);
		return { accepted: undefined, feedback };
	};
	return { host, defs, starts, tasks, submit };
}

async function learner(dir: string) {
	let clock = new Date("2026-05-01T09:00:00Z");
	const store = new Store(dir, () => clock);
	const service = new MandarinService(store, new Datasets(dir, { now: () => clock }), () => clock);
	for (const w of KNOWN) {
		service.addItems([{ kind: "word", hanzi: w, pinyin: "x", gloss: `gloss of ${w}` }], "user", { introduce: true });
		service.grade(`word:${w}`, "recognize", 3);
	}
	// Graduate the cards to Review and review once more on a later day: the strict known definition.
	clock = new Date("2026-05-01T09:10:00Z");
	for (const w of KNOWN) service.grade(`word:${w}`, "recognize", 3);
	clock = new Date("2026-05-03T09:10:00Z");
	for (const w of KNOWN) service.grade(`word:${w}`, "recognize", 3);
	return { store, service };
}
let idCounter = 0;
function build(host: ReaderHost, dir: string, service: MandarinService) {
	const emitted: string[] = [];
	const reader = new Reader(host, service, { signal: new AbortController().signal, emit: t => { emitted.push(t); }, uuid: () => `id-${++idCounter}` });
	const off = reader.init();
	return { reader, emitted, off };
}
/** Let resolved waiters run their continuations (no wall-clock delay). */
const settle = () => new Promise<void>(resolve => setImmediate(resolve));

test("generate: explicit user model, validated input, correction turn, honest measurement, library, restart", async () => {
	const dir = tmp();
	const { service, store } = await learner(dir);
	const fake = fakeHost();
	const { reader, emitted } = build(fake.host, dir, service);

	await assert.rejects(reader.generate({ topic: "x", model: undefined }), ReaderError);
	await assert.rejects(reader.generate({ model: { provider: "other", id: "nope" } }), /not available/);
	assert.equal(fake.starts.length, 0, "no worker is started without a valid explicit model");

	const summary = await reader.generate({ topic: "a day at school", length: "short", model: { ...MODEL, thinkingLevel: "low" } });
	assert.equal(summary.status, "running");
	const start = fake.starts[0]!;
	assert.equal(start.definition, "mandarin-reader");
	assert.equal(start.purpose, "user");
	assert.deepEqual(start.model, { ...MODEL, thinkingLevel: "low" });
	assert.match(start.prompt, /a day at school/);
	assert.match(start.prompt, /PRACTICE words/);
	assert.ok((start.input as { known: string[] }).known.includes("学生"));

	// First submit is below coverage (correction turn), the second still is: it is accepted and shown as measured.
	const outcome = await fake.submit("task-1", "mandarin-reader", story(BAD), story(BAD, { title: "再来" }));
	assert.equal(outcome.feedback.length, 1);
	assert.match(outcome.feedback[0]!, /医生/);
	await settle();
	assert.ok(emitted.includes("reader-changed"));
	const view = reader.view(summary.id);
	assert.equal(view.status, "ready");
	assert.equal(view.coverage?.met, false);
	assert.equal(view.coverage!.unexplained, 2);
	assert.ok(view.coverage!.knownPct < 98);
	assert.equal(view.sentences.length, 18);
	assert.ok(view.sentences[0]!.tokens.some(t => t.han && t.status === "known" && t.pinyin === "x"));
	assert.ok(view.sentences.at(-1)!.tokens.some(t => t.status === "unknown"));
	assert.equal(view.reference, undefined, "reference answers stay hidden until the check");
	assert.deepEqual(view.questions.map(q => q.q), ["Who?", "Where?", "When?"]);

	// A second story that passes the first time.
	const second = await reader.generate({ topic: "", length: "short", model: MODEL });
	const ok = await fake.submit("task-2", "mandarin-reader", story(GOOD + "我是你的朋友。", { new_words: [{ h: "朋友", p: "péngyou", g: "friend" }] }));
	assert.deepEqual(ok.feedback, []);
	await settle();
	const good = reader.view(second.id);
	assert.equal(good.coverage?.met, true);
	assert.equal(good.coverage?.declaredCount, 1);
	assert.equal(good.coverage?.understoodPct, 100);
	assert.equal(good.coverage?.knownPct < 100, true);
	assert.equal(good.length, "short");

	const list = reader.list();
	assert.deepEqual(list.map(s => [s.id, s.met]), [[second.id, true], [summary.id, false]]);

	// One mining rule across Journey, Read and Converse: the item joins the new-item queue un-introduced.
	const mined = reader.mine(second.id, { word: "朋友" });
	assert.equal(mined.added[0]!.source, "reader");
	assert.equal(mined.added[0]!.gloss, "friend");
	assert.equal(store.cardsOf("word:朋友").length, 0);
	assert.equal(store.state.items["word:朋友"]?.introducedAt, undefined);
	assert.ok(mined.forecast && mined.forecast.newLimit > 0);
	assert.throws(() => reader.mine(second.id, { word: "猫" }), /not in this story/);
	assert.throws(() => reader.mine(second.id, { sentence: "不在故事里。" }), /not in this story/);
	const sentence = reader.mine(second.id, { sentence: "我是学生。" });
	assert.equal(sentence.added[0]!.id, "sentence:我是学生。");
	assert.equal(store.cardsOf("sentence:我是学生。").length, 0);
	assert.equal(reader.mine(second.id, { word: "朋友" }).skipped.length, 1, "mining twice is a no-op");

	// Reading evidence: exposure counter only; no card is touched.
	const before = JSON.stringify(store.cardsOf("word:学生"));
	const finished = reader.finish(second.id);
	assert.ok(finished.exposed >= 4);
	assert.equal(store.state.exposure["学生"]!.count, 1);
	assert.equal(reader.finish(second.id).readCount, 2);
	assert.equal(store.state.exposure["学生"]!.count, 2);
	assert.equal(JSON.stringify(store.cardsOf("word:学生")), before);
	assert.equal(store.state.exposure["朋友"], undefined, "a declared new word is not exposure of a known word");

	reader.setGist(second.id, "A student talks about a friend");

	// Everything persists across a restart.
	const restarted = await (async () => {
		const store2 = new Store(dir);
		const service2 = new MandarinService(store2, new Datasets(dir));
		return { store2, reader2: build(fake.host, dir, service2).reader };
	})();
	const again = restarted.reader2.view(second.id);
	assert.equal(again.status, "ready");
	assert.equal(again.readCount, 2);
	assert.equal(again.gist, "A student talks about a friend");
	assert.equal(restarted.store2.cardsOf("word:朋友").length, 0, "mining queues the item; it does not create cards");
	assert.equal(restarted.store2.state.stories.length, 2);
	// Lookup API: word info and exposure.
	const api = readerApi(restarted.reader2, new MandarinService(restarted.store2, new Datasets(dir)));
	assert.deepEqual(await api["reader.word"]!({ word: "学生" }), { hanzi: "学生", pinyin: "x", gloss: "gloss of 学生", mastery: "known", inDeck: true, exposures: 2 });
	await assert.rejects(Promise.resolve().then(() => api["reader.generate"]!({ topic: "x", model: MODEL })), /requestId is required/);
	restarted.reader2.remove(summary.id);
	assert.equal(restarted.reader2.list().length, 1);
});

test("a task finished while the plugin was down is picked up; lost and failed tasks surface an error", async () => {
	const dir = tmp();
	const { service, store } = await learner(dir);
	const fake = fakeHost();
	const first = build(fake.host, dir, service);
	const summary = await first.reader.generate({ model: MODEL, length: "short" });
	first.off();
	// The task completed (host persisted the result) but nobody was waiting.
	const t = fake.tasks.get("task-1")!;
	t.status = "succeeded"; t.result = story(GOOD);
	const service2 = new MandarinService(new Store(dir), new Datasets(dir));
	const second = build({ ...fake.host, workers: { ...fake.host.workers, wait: () => new Promise(() => {}) } }, dir, service2);
	assert.equal(second.reader.view(summary.id).status, "ready");
	assert.equal(second.reader.view(summary.id).coverage?.met, true);

	const failedSummary = await second.reader.generate({ model: MODEL, length: "short" });
	const f = fake.tasks.get("task-2")!;
	f.status = "failed"; f.error = { message: "max turns" };
	assert.deepEqual([second.reader.view(failedSummary.id).status, second.reader.view(failedSummary.id).error], ["failed", "max turns"]);

	const lost = await second.reader.generate({ model: MODEL, length: "short" });
	fake.tasks.delete("task-3");
	assert.match(second.reader.view(lost.id).error!, /lost/);
	assert.equal(store.state.stories.length >= 1, true);
});

test("comprehension check runs a second small worker on the user's model and reveals reference answers afterwards", async () => {
	const dir = tmp();
	const { service } = await learner(dir);
	const fake = fakeHost();
	const { reader } = build(fake.host, dir, service);
	const summary = await reader.generate({ model: MODEL, length: "short" });
	await fake.submit("task-1", "mandarin-reader", story(GOOD));
	await settle();
	await assert.rejects(reader.check(summary.id, ["a"], MODEL), /Answer every question/);
	await assert.rejects(reader.check(summary.id, ["", "", ""], MODEL), /at least one answer/);
	const running = await reader.check(summary.id, ["A student", "At school", ""], MODEL);
	assert.equal(running.check?.status, "running");
	const start = fake.starts[1]!;
	assert.equal(start.definition, "mandarin-reader-check");
	assert.equal(start.purpose, "user");
	assert.match(start.prompt, /Learner's answer: A student/);
	assert.match(start.prompt, /Learner's answer: \(no answer\)/);
	await fake.submit("task-2", "mandarin-reader-check", { verdicts: [{ correct: true, feedback: "Yes." }, { correct: true, feedback: "Yes." }, { correct: false, feedback: "It says now." }] });
	await settle();
	const done = reader.view(summary.id);
	assert.equal(done.check?.status, "succeeded");
	assert.deepEqual(done.check?.verdicts?.map(v => v.correct), [true, true, false]);
	assert.equal(done.reference?.[2]?.answer, "Now.");
	// A verdict count that does not match is rejected by the worker's validator (correction turn).
	assert.throws(() => validateCheck({ verdicts: [{ correct: true, feedback: "x" }] }, 3));
});

// ---- teaching tool ------------------------------------------------------------------------------------

test("mandarin_graded_text: model-free, known words only, uses saved stories first, deterministic", async () => {
	const dir = tmp();
	const { service } = await learner(dir);
	const fake = fakeHost();
	const { reader } = build(fake.host, dir, service);
	await reader.generate({ model: MODEL, length: "short" });
	await fake.submit("task-1", "mandarin-reader", story(BAD), story(BAD));
	await settle();
	const starts = fake.starts.length;
	const p = reader.passage(4, 3);
	assert.equal(fake.starts.length, starts, "no model call");
	assert.equal(p.sentences.length, 4);
	assert.ok(p.sentences.every(s => s.source === "story" || s.source === "frame" || s.source === "starter"));
	assert.ok(p.sentences.some(s => s.source === "story"));
	assert.ok(!p.sentences.some(s => s.hanzi.includes("医生")), "a sentence with an unknown word is never returned");
	for (const s of p.sentences) assert.ok(s.pinyin.length > 0);
	assert.deepEqual(reader.passage(4, 3), p);
	assert.ok(p.glosses.some(g => g.hanzi === "学生"));

	const tools = createTools(service, new AbortController().signal, reader);
	const tool = tools.find(t => t.name === TOOL_GRADED)!;
	assert.ok(tool, "graded text tool is registered for practice/teacher");
	const text = await tool.execute("c1", { sentences: 3, seed: 1 }, undefined as never, undefined as never) as { content: { text: string }[] };
	assert.match(text.content[0]!.text, /every word is in the learner's known set/);
	assert.match(formatGradedText(reader, 2, 1), /Drill suggestion/);
	assert.ok(!createTools(service, new AbortController().signal).some(t => t.name === TOOL_GRADED), "no reader, no tool");
	assert.match(MANDARIN_INSTRUCTIONS, /Read tab/);
	assert.match(MANDARIN_INSTRUCTIONS, new RegExp(TOOL_GRADED));
	assert.match(MANDARIN_INSTRUCTIONS, /Apply this section only when the session's subject is Mandarin/);
});

test("a brand-new learner gets starter words, flagged, and passages from them", async () => {
	const dir = tmp();
	const store = new Store(dir);
	const service = new MandarinService(store, new Datasets(dir));
	const fake = fakeHost();
	const { reader } = build(fake.host, dir, service);
	const p = reader.passage(3, 1);
	assert.equal(p.assumedStarter, true);
	assert.ok(p.sentences.length >= 1);
	const summary = await reader.generate({ model: MODEL });
	assert.match(fake.starts[0]!.prompt, /very few words/);
	assert.equal((fake.starts[0]!.input as { assumedStarter: boolean }).assumedStarter, true);
	assert.ok(summary.id);
});

test("segmentation uses CC-CEDICT when installed and the starter list otherwise", async () => {
	const dir = tmp();
	const store = new Store(dir);
	const plain = new MandarinService(store, new Datasets(dir));
	assert.equal(plain.segmenterKind(), "starter");
	assert.equal(plain.vocabulary()("拖拉机"), false);
	fs.mkdirSync(path.join(dir, "datasets"), { recursive: true });
	fs.writeFileSync(path.join(dir, "datasets", "cedict.txt"), "# CC-CEDICT\n拖拉機 拖拉机 [tuo1 la1 ji1] /tractor/\n");
	fs.writeFileSync(path.join(dir, "datasets", "cedict.meta.json"), JSON.stringify({ installedAt: new Date().toISOString(), bytes: 40, count: 1 }));
	const full = new MandarinService(store, new Datasets(dir));
	assert.equal(full.segmenterKind(), "cedict");
	assert.equal(full.vocabulary()("拖拉机"), true);
	const m = measureCoverage({ text: "我是拖拉机", known: new Set(["我", "是"]), inVocab: full.vocabulary(), segmenter: full.segmenterKind() });
	assert.deepEqual(m.tokens.filter(t => t.han).map(t => t.text), ["我", "是", "拖拉机"]);
	assert.equal(m.coverage.segmenter, "cedict");
	assert.deepEqual(full.wordInfo("拖拉机"), { hanzi: "拖拉机", pinyin: "tuō lā jī", gloss: "tractor" });
	const stories: Story[] = store.state.stories;
	assert.deepEqual(stories, []);
});
