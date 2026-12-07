import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { MANDARIN_INSTRUCTIONS, TOOL_ADD, TOOL_EVIDENCE, TOOL_KNOWN, TOOL_LOOKUP, createTools } from "../src/agent-integration.ts";
import { converseApi } from "../src/converse-api.ts";
import { BEGIN_MARKER, DEBRIEF_SCHEMA, NPC_TOOL_NAME, chatTurns, classifyTokens, normalizeNpcTurn, npcInstructions, parseNpcText, splitNote, tokenize, validateDebrief, withNote } from "../src/converse-core.ts";
import { Converse, ConverseError, type HostLike } from "../src/converse.ts";
import { Datasets } from "../src/datasets.ts";
import { SCENARIOS } from "../src/scenarios.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";
import { TONE_PROBLEM_SCHEMA, expectedTones, observe, validatePayload, validateSubmission } from "../src/tone-problem.ts";
import type { Debrief } from "../src/types.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-conv-"));
const MODEL = { provider: "fake", id: "model-1" };

/** A fake host: the "model" answers each user message by calling npc_say with a scripted line. No network, no model. */
function fakeHost(script: string[] = ["你好！你叫什么名字？", "我也很高兴。你喝茶吗？", "再见！"]) {
	const agents = new Map<string, { id: string; status: string; messages: { role: string; content: unknown }[] }>();
	const registered: { id: string; instructions: string; tools?: unknown[]; model: unknown }[] = [];
	let spoken = 0;
	const sends: { text: string; purpose?: string }[] = [];
	const tasks = new Map<string, { id: string; status: string; result?: unknown; error?: { message: string } }>();
	const waiters = new Map<string, (outcome: { id: string; status: "succeeded"; result: unknown }) => void>();
	const taskStarts: { id: string; prompt: string; model: unknown; purpose: string }[] = [];
	const line = (hanzi: string, turn: number) => ({ role: "assistant", content: [{ type: "toolCall", id: `c${turn}`, name: NPC_TOOL_NAME, arguments: { hanzi, pinyin: "nǐ hǎo", english: "Hello", new_words: turn === 1 ? [{ h: "高兴", p: "gāoxìng", g: "happy" }] : [] } }] });
	const host: HostLike = {
		agents: {
			register: def => { registered.push(def); return () => {}; },
			create: definitionId => { assert.ok(registered.some(r => r.id === definitionId), "definition registered before create"); const id = `agent-${agents.size + 1}`; agents.set(id, { id, status: "idle", messages: [] }); return { ...agents.get(id)!, pending: [] }; },
			get: id => ({ ...agents.get(id)!, pending: [] }),
			async send(id, text, options) {
				sends.push({ text, purpose: options.purpose });
				const agent = agents.get(id)!;
				agent.messages.push({ role: "user", content: text }, line(script[spoken] ?? "好的。", spoken));
				spoken++;
				return { ...agent, pending: [] };
			},
			abort: () => {},
		},
		workers: {
			register: () => () => {},
			start(_definition, options) {
				const task = { id: `task-${tasks.size + 1}`, status: "running" };
				tasks.set(task.id, task);
				taskStarts.push({ id: task.id, prompt: options.prompt, model: options.model, purpose: options.purpose });
				return task;
			},
			get: id => tasks.get(id)!,
			wait(id) { const waiter = Promise.withResolvers<{ id: string; status: "succeeded"; result: unknown }>(); waiters.set(id, waiter.resolve); return waiter.promise; },
		},
		inference: { catalog: async () => ({ models: [MODEL] }) },
	};
	const complete = (id: string, result: unknown) => { const t = tasks.get(id)!; t.status = "succeeded"; t.result = result; waiters.get(id)?.({ id, status: "succeeded", result }); };
	return { host, registered, sends, tasks, taskStarts, agents, complete };
}

function build(host: HostLike, dir = tmp()) {
	const store = new Store(dir);
	const service = new MandarinService(store, new Datasets(dir));
	const emitted: string[] = [];
	const converse = new Converse(host, service, { signal: new AbortController().signal, emit: t => { emitted.push(t); }, uuid: (() => { let n = 0; return () => `req-${++n}`; })() });
	converse.init();
	return { converse, service, store, dir, emitted };
}

test("instructions: known words, ~2% budget, structured output contract, domain-neutral scene", () => {
	const text = npcInstructions(SCENARIOS[1]!, ["你", "好", "茶"], false);
	assert.match(text, /KNOWN WORDS[^\n]*你 好 茶/);
	assert.match(text, /about 2%/);
	assert.match(text, new RegExp(`call the ${NPC_TOOL_NAME} tool exactly once`));
	assert.match(text, /new_words/);
	assert.match(text, /not textbook/);
	assert.match(text, new RegExp(BEGIN_MARKER.replace(/[[\]]/g, "\\$&")));
	assert.match(npcInstructions(SCENARIOS[0]!, [], true), /barely started/);
});

test("structured reply parsing: tool args, JSON, labelled lines, plain text, rejection", () => {
	assert.deepEqual(normalizeNpcTurn({ hanzi: "你好", pinyin: "nǐ hǎo", english: "hi", new_words: [{ h: "好", p: "hǎo", g: "good" }, { h: "bad", p: "" }] }),
		{ hanzi: "你好", pinyin: "nǐ hǎo", english: "hi", newWords: [{ h: "好", p: "hǎo", g: "good" }] });
	assert.equal(normalizeNpcTurn({ hanzi: "hello" }), null);
	assert.equal(parseNpcText('```json\n{"hanzi":"谢谢","pinyin":"xièxie","english":"thanks","new_words":[]}\n```')?.hanzi, "谢谢");
	assert.equal(parseNpcText('Sure! {"hanzi":"再见","pinyin":"zàijiàn","english":"bye"}')?.english, "bye");
	const labelled = parseNpcText("HANZI: 你好吗？\nPINYIN: nǐ hǎo ma?\nENGLISH: How are you?\nNEW: 吗 ma = question particle");
	assert.equal(labelled?.hanzi, "你好吗？");
	assert.equal(labelled?.pinyin, "nǐ hǎo ma?");
	assert.equal(labelled?.newWords[0]?.h, "吗");
	assert.equal(parseNpcText("**Hanzi:** 好的\n**English:** ok")?.hanzi, "好的");
	assert.equal(parseNpcText("Just English here"), null);
	assert.equal(parseNpcText("Here: 好的，没问题")?.hanzi, "Here: 好的，没问题");
});

test("transcript turns hide the begin trigger and carry the learner's why note", () => {
	assert.deepEqual(splitNote(withNote("我要一个苹果", "个 is the default measure")), { text: "我要一个苹果", why: "个 is the default measure" });
	assert.deepEqual(splitNote("你好"), { text: "你好" });
	const turns = chatTurns([
		{ role: "user", content: BEGIN_MARKER },
		{ role: "assistant", content: [{ type: "text", text: "HANZI: 你好\nPINYIN: nǐ hǎo\nENGLISH: hi" }] },
		{ role: "user", content: [{ type: "text", text: withNote("你好", "greeting") }] },
		{ role: "toolResult", content: "ignored" },
	]);
	assert.deepEqual(turns.map(t => t.who), ["npc", "you"]);
	assert.equal((turns[1] as { why?: string }).why, "greeting");
});

test("tokenising and vocabulary budget classification", () => {
	const vocab = new Set(["你好", "老板", "茶"]);
	const tokens = tokenize("老板，你好！喝茶吗", w => vocab.has(w));
	assert.deepEqual(tokens.map(t => t.text), ["老板", "，", "你好", "！", "喝", "茶", "吗"]);
	const result = classifyTokens(tokens, new Set(["你好", "茶", "喝"]), ["老板"]);
	assert.deepEqual(result.tokens.filter(t => t.han).map(t => `${t.text}:${t.status}`), ["老板:new", "你好:known", "喝:known", "茶:known", "吗:unknown"]);
	assert.deepEqual(result.unexpected, ["吗"]);
});

test("model run with a fake agent: start → NPC reply → learner reply → end → debrief → mine", async () => {
	const { host, registered, sends, taskStarts, complete } = fakeHost();
	const { converse, service, store } = build(host);
	service.introduce("word:你"); service.introduce("word:好");
	service.grade("word:你", "recognize", 3); service.grade("word:好", "recognize", 3);

	await assert.rejects(converse.start({ scenarioId: "greeting", model: { provider: "fake", id: "missing" } }), ConverseError);
	await assert.rejects(converse.start({ scenarioId: "greeting", model: undefined }), /Choose a model/);
	await assert.rejects(converse.start({ scenarioId: "nope", model: MODEL }), /Pick a scenario/);
	assert.equal(registered.length, 0, "nothing registered or run for rejected starts");

	const started = await converse.start({ scenarioId: "greeting", model: { ...MODEL, thinkingLevel: "low" } });
	assert.equal(sends[0]!.text, BEGIN_MARKER);
	assert.equal(sends[0]!.purpose, "user", "only user-initiated work");
	assert.match(registered[0]!.instructions, /你/);
	assert.deepEqual((registered[0]!.tools as { name: string; endRun: boolean }[]).map(t => [t.name, t.endRun]), [[NPC_TOOL_NAME, true]]);
	assert.equal(started.turns.length, 1);
	const npc = started.turns[0]!;
	assert.equal(npc.who, "npc");
	assert.ok(npc.who === "npc" && npc.tokens!.some(t => t.text === "你" && t.status === "known"));
	assert.ok(npc.who === "npc" && npc.unexpected!.length > 0, "words outside the known list are reported, not hidden");

	const reply = await converse.send(started.id, "我叫大卫", "I used 叫 for names", "req-x");
	assert.equal(sends[1]!.text, "我叫大卫\n[note: I used 叫 for names]");
	assert.deepEqual(reply.turns.map(t => t.who), ["npc", "you", "npc"]);
	const second = reply.turns[2]!;
	assert.ok(second.who === "npc" && second.newWords[0]!.h === "高兴");
	assert.ok((reply.turns[1] as { why?: string }).why === "I used 叫 for names");
	await assert.rejects(converse.send(started.id, "  ", undefined, "r"), /reply/);

	converse.setGist(started.id, 0, "she asks my name");
	assert.equal(converse.view(started.id).gist[0], "she asks my name");

	const ended = await converse.end(started.id, MODEL);
	assert.equal(ended.debrief?.status, "running");
	assert.match(taskStarts[0]!.prompt, /LEARNER \[1\]: 我叫大卫/);
	assert.match(taskStarts[0]!.prompt, /learner's guess at the gist: she asks my name/);
	assert.equal(taskStarts[0]!.purpose, "user");
	await assert.rejects(converse.send(started.id, "再见", undefined, "r2"), /ended/);

	const result: Debrief = { summary: "Good.", errors: [{ learner: "我叫大卫", correction: "我叫大卫。", explanation: "Add a full stop." }], register: [{ phrase: "你叫什么名字", note: "Natural: 你叫什么？", register: "both" }], mined: [{ hanzi: "你叫什么名字？", pinyin: "nǐ jiào shénme míngzi?", english: "What's your name?", reason: "core question" }] };
	complete("task-1", result);
	await new Promise(r => setImmediate(r));
	const finished = converse.view(started.id);
	assert.equal(finished.debrief?.status, "succeeded");
	assert.deepEqual(finished.debrief?.result, result);

	const accepted = converse.accept(started.id, { sentences: [0, 5], words: [{ h: "高兴", p: "gāoxìng", g: "happy" }] });
	assert.equal(accepted.added.length, 2);
	assert.equal(store.state.items["sentence:你叫什么名字？"]!.source, "conversation");
	assert.ok(!store.state.items["sentence:你叫什么名字？"]!.introducedAt, "mined items enter the new-item queue");
	assert.equal(service.newCandidates(1)[0]!.source, "conversation");
});

test("saved definitions are re-registered after a restart and the debrief task is re-read", async () => {
	const dir = tmp();
	const first = fakeHost();
	const a = build(first.host, dir);
	const started = await a.converse.start({ scenarioId: "taxi", model: MODEL });
	await a.converse.send(started.id, "你好", undefined, "r");
	await a.converse.end(started.id);
	assert.equal(first.registered.length, 1);

	const second = fakeHost();
	second.agents.set(started.id, { ...first.agents.get(started.id)! });
	const b = build(second.host, dir);
	assert.equal(second.registered.length, 1, "definition re-registered from saved state");
	assert.equal(second.registered[0]!.id, first.registered[0]!.id);
	assert.equal(b.converse.view(started.id).debrief?.status, "failed", "a lost task is reported, with a retry path");
	assert.equal(b.converse.list()[0]!.id, started.id);
});

test("custom scenarios need a description; debrief schema/validator contract", async () => {
	const { host } = fakeHost();
	const { converse } = build(host);
	await assert.rejects(converse.start({ custom: { title: "x" }, model: MODEL }), /Describe/);
	const view = await converse.start({ custom: { setting: "A rainy bus stop", goal: "ask about the bus" }, model: MODEL });
	assert.match(view.scenario.id, /^custom-/);
	assert.equal(view.scenario.npc, "a friendly local");
	assert.deepEqual(DEBRIEF_SCHEMA && (DEBRIEF_SCHEMA as unknown as { required: string[] }).required, ["summary", "errors", "register", "mined"]);
	assert.doesNotThrow(() => validateDebrief({ summary: "s", errors: [], register: [], mined: [{ hanzi: "你好", pinyin: "nǐ hǎo", english: "hi", reason: "r" }] }));
	assert.throws(() => validateDebrief({ summary: "s", errors: [], register: [], mined: [{ hanzi: "hello", pinyin: "x", english: "hi", reason: "r" }] }), /no Chinese/);
	assert.throws(() => validateDebrief({ summary: "s", errors: [{ learner: "a", correction: "a", explanation: "e" }], register: [], mined: [] }), /identical/);
});

test("converse API rejects malformed input and routes calls", async () => {
	const { host } = fakeHost();
	const { converse } = build(host);
	const api = converseApi(converse);
	assert.throws(() => api["converse.start"]!({ scenarioId: "greeting", model: MODEL }), /requestId/);
	const view = await api["converse.start"]!({ requestId: "r", scenarioId: "greeting", model: MODEL }) as { id: string };
	assert.equal((api["converse.list"]!({}) as unknown[]).length, 1);
	assert.throws(() => api["converse.get"]!({}), /id is required/);
	await assert.rejects(Promise.resolve().then(() => api["converse.get"]!({ id: "nope" })), /Unknown conversation/);
	assert.equal(api["converse.gist"]!({ id: view.id, turn: 0, text: "g" }), null);
});

test("agent instructions are domain-gated and cover input/output predictions, counterexamples and display rules", () => {
	assert.match(MANDARIN_INSTRUCTIONS, /Apply this section only when the session's subject is Mandarin/);
	assert.match(MANDARIN_INSTRUCTIONS, /otherwise|For any other subject, ignore this entire section/);
	assert.match(MANDARIN_INSTRUCTIONS, /Input-mode predictions[\s\S]*segment[\s\S]*sandhi[\s\S]*meaning/);
	assert.match(MANDARIN_INSTRUCTIONS, /Output-mode predictions[\s\S]*dictating[\s\S]*measure word[\s\S]*了/);
	assert.match(MANDARIN_INSTRUCTIONS, /Counterexample probing/);
	assert.match(MANDARIN_INSTRUCTIONS, /tone marks/);
	for (const tool of [TOOL_LOOKUP, TOOL_KNOWN, TOOL_ADD]) assert.ok(MANDARIN_INSTRUCTIONS.includes(tool) && tool.startsWith("mandarin_"));
});

test("agent tools: lookup, known words, add items (taught items enter the deck immediately)", async () => {
	const dir = tmp();
	const store = new Store(dir);
	const service = new MandarinService(store, new Datasets(dir));
	const controller = new AbortController();
	const tools = createTools(service, controller.signal);
	const by = (name: string) => tools.find(t => t.name === name)!;
	assert.deepEqual(tools.map(t => t.name), [TOOL_LOOKUP, TOOL_KNOWN, TOOL_EVIDENCE, TOOL_ADD]);

	const text = (r: { content: { type: string; text?: string }[] }) => r.content.map(c => c.text).join("");
	assert.match(text(await by(TOOL_LOOKUP).execute("1", { query: "老师" })), /老师 lǎoshī — teacher/);
	assert.match(text(await by(TOOL_KNOWN).execute("2", {})), /complete beginner/);
	const added = text(await by(TOOL_ADD).execute("3", { items: [{ kind: "word", hanzi: "老板", pinyin: "lǎobǎn", gloss: "boss" }, { kind: "grammar", gloss: "把", pattern: "S + 把 + O + V" }, { kind: "word", gloss: "bad" }] }));
	assert.match(added, /Added 2 item/);
	assert.match(added, /Skipped/);
	assert.ok(store.state.items["word:老板"]!.introducedAt, "taught words get cards right away");
	assert.equal(store.state.items["word:老板"]!.source, "teacher");
	assert.equal(store.state.daily.introduced, 0, "teacher additions do not use the daily allowance");
	service.grade("word:老板", "recognize", 3);
	assert.match(text(await by(TOOL_KNOWN).execute("4", {})), /no words that meet the known definition/, "one same-day review is not enough for the strict known set");
	assert.ok(!/老板 lǎobǎn/.test(text(await by(TOOL_KNOWN).execute("4", {}))), "unproven items are not presented as known");
	controller.abort();
	await assert.rejects(by(TOOL_KNOWN).execute("5", {}), /disabled/);
});

test("mandarin_tone problem: sandhi-aware expectations, validation and per-syllable observations", () => {
	assert.deepEqual(expectedTones({ hanzi: "你好", pinyin: "nǐ hǎo" }).tones, [2, 3]);
	assert.deepEqual(expectedTones({ hanzi: "不是", pinyin: "bù shì" }).tones, [2, 4]);
	assert.deepEqual(expectedTones({ hanzi: "一个", pinyin: "yī gè" }).tones, [2, 4]);
	assert.equal(validatePayload({ hanzi: "你好", pinyin: "nǐ hǎo" }), undefined);
	assert.match(validatePayload({ hanzi: "你好吗", pinyin: "nǐ hǎo" })![0]!, /hanzi count/);
	assert.match(validatePayload({ hanzi: "你好", pinyin: "nǐ hxo" })![0]!, /invalid syllable/);
	assert.deepEqual(validateSubmission({ hanzi: "你好", pinyin: "nǐ hǎo" }, { tones: [3] }), ["Pick one tone for each of the 2 syllables."]);
	const wrong = observe({ hanzi: "你好", pinyin: "nǐ hǎo" }, { tones: [3, 3], pitch: { score: 80, syllables: [70, 90] } });
	assert.equal(wrong.correctCount, 1);
	assert.equal(wrong.missedSandhi, true);
	assert.equal(wrong.perSyllable[0]!.expectedPinyin, "ní");
	assert.deepEqual(wrong.pitch, { score: 80, syllables: [70, 90] });
	assert.equal(observe({ hanzi: "你好", pinyin: "nǐ hǎo" }, { tones: [2, 3] }).allCorrect, true);
	assert.ok((TONE_PROBLEM_SCHEMA as unknown as { required: string[] }).required.includes("pinyin"));
});
