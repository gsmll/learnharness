/** Graded reader over ctx.workers: generate a story from the learner's known words, measure it deterministically,
 * keep a library, record reading exposure, check comprehension answers, and mine words or sentences. Host services are injected. */
import type { TSchema } from "typebox";
import { randomUUID } from "node:crypto";
import {
	CHECK_INSTRUCTIONS, CHECK_SCHEMA, CHECK_WORKER_ID, COVERAGE_TARGET, LENGTH_CHARS, READER_INSTRUCTIONS, READER_WORKER_ID, STORY_SCHEMA,
	checkPrompt, frameSentences, knownPromptLists, measureCoverage, normalizeStory, splitSentences, storyPrompt, validateCheck, validateStory,
	type StoryToken, type StoryWorkerInput,
} from "./reader-core.ts";
import type { MandarinService } from "./service.ts";
import type { Coverage, ItemSummary, Mastery, Story, StoryLength, StoryQuestion } from "./types.ts";

export class ReaderError extends Error {}

type Model = Story["model"];
interface TaskSnapshot { id: string; status: string; result?: unknown; error?: { message: string } }
type TaskOutcome = { id: string; status: "succeeded"; result: unknown } | { id: string; status: "failed" | "cancelled" | "interrupted"; error: { message: string } };
interface WorkerContext { taskId: string; input: unknown }

/** The slice of ctx.workers / ctx.inference this module uses (structurally compatible with the host's). */
export interface ReaderHost {
	workers: {
		register(definition: { id: string; instructions: string; resultSchema: TSchema; validateResult?: (result: unknown, context: WorkerContext) => void | Promise<void> }): () => void;
		start(definitionId: string, options: { requestId: string; input: unknown; prompt: string; model: Model; purpose: "user" | "background"; maxTurns?: number; timeoutMs?: number }): TaskSnapshot;
		get(id: string): TaskSnapshot;
		wait(id: string, signal?: AbortSignal): Promise<TaskOutcome>;
	};
	inference: { catalog(): Promise<{ models: { provider: string; id: string }[] }> };
}

const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
const MAX_STORIES = 60;

export interface StoryView {
	id: string;
	createdAt: string;
	topic: string;
	length: StoryLength;
	model: Model;
	status: Story["status"];
	error?: string;
	title?: string;
	hanzi?: string;
	pinyin?: string;
	/** Hidden by the UI until the learner has guessed the gist. */
	english?: string;
	summary?: string;
	newWords: { h: string; p: string; g: string }[];
	questions: { q: string }[];
	/** Reference answers are only sent once the questions have been checked. */
	reference?: StoryQuestion[];
	sentences: { text: string; tokens: (StoryToken & { pinyin?: string })[] }[];
	coverage?: Coverage;
	/** Same measurement against what the learner knows now. */
	coverageNow?: Pick<Coverage, "knownPct" | "understoodPct" | "unexplained" | "unexplainedWords">;
	readCount: number;
	lastReadAt?: string;
	gist?: string;
	check?: Story["check"];
}
export interface StorySummary { id: string; createdAt: string; title: string; topic: string; length: StoryLength; status: Story["status"]; error?: string; knownPct?: number; understoodPct?: number; met?: boolean; readCount: number; lastReadAt?: string }

export class Reader {
	/** In-memory count of validator calls per task, so only the first rejection is for coverage. */
	private attempts = new Map<string, number>();
	constructor(private readonly host: ReaderHost, private readonly service: MandarinService, private readonly options: { signal: AbortSignal; emit: (topic: string, data?: unknown) => void; uuid?: () => string; clock?: () => Date }) {}

	private get store() { return this.service.store; }
	private uuid() { return (this.options.uuid ?? randomUUID)(); }
	private now() { return (this.options.clock ?? (() => new Date()))().toISOString(); }

	init(): () => void {
		const offStory = this.host.workers.register({
			id: READER_WORKER_ID, instructions: READER_INSTRUCTIONS, resultSchema: STORY_SCHEMA,
			validateResult: (result, context) => {
				const input = context.input as StoryWorkerInput;
				const attempt = (this.attempts.get(context.taskId) ?? 0) + 1;
				this.attempts.set(context.taskId, attempt);
				validateStory(result, { known: new Set(input.known), inVocab: this.service.vocabulary(), chars: input.chars, segmenter: this.service.segmenterKind(), assumedStarter: input.assumedStarter }, attempt);
			},
		});
		const offCheck = this.host.workers.register({
			id: CHECK_WORKER_ID, instructions: CHECK_INSTRUCTIONS, resultSchema: CHECK_SCHEMA,
			validateResult: (result, context) => validateCheck(result, (context.input as { questions: number }).questions),
		});
		for (const story of this.store.state.stories) if (story.status === "running") void this.watch(story, story.task.id);
		return () => { offStory(); offCheck(); this.attempts.clear(); };
	}

	private async validateModel(model: unknown): Promise<Model> {
		const m = model as Partial<Model> | undefined;
		if (!m || typeof m.provider !== "string" || typeof m.id !== "string") throw new ReaderError("Choose a model in the composer first.");
		if (m.thinkingLevel !== undefined && !THINKING.includes(m.thinkingLevel)) throw new ReaderError("Invalid thinking level");
		const catalog = await this.host.inference.catalog();
		if (!catalog.models.some(x => x.provider === m.provider && x.id === m.id)) throw new ReaderError("That model is not available in your configured connections.");
		return { provider: m.provider, id: m.id, ...(m.thinkingLevel !== undefined ? { thinkingLevel: m.thinkingLevel } : {}) };
	}

	private find(id: string): Story {
		const story = this.store.state.stories.find(s => s.id === id);
		if (!story) throw new ReaderError("Unknown story");
		return story;
	}

	/** The learner's known words as a set (with the starter supplement for very new learners). */
	private knownSet(): { known: Set<string>; assumedStarter: boolean; words: { hanzi: string; mastery: Mastery; exposures: number }[] } {
		const { words, supplemented } = this.service.readerKnown();
		return { known: new Set(words.map(w => w.hanzi)), assumedStarter: supplemented, words };
	}

	/** Start generating a story. The model is the learner's explicit choice and the task is a user-initiated call. */
	async generate(input: { topic?: string; length?: string; model: unknown; requestId?: string }): Promise<StorySummary> {
		const model = await this.validateModel(input.model);
		const length: StoryLength = input.length === "short" || input.length === "long" ? input.length : "medium";
		const topic = typeof input.topic === "string" ? input.topic.trim().slice(0, 200) : "";
		const chars = LENGTH_CHARS[length];
		const { known, assumedStarter, words } = this.knownSet();
		const lists = knownPromptLists(words);
		const workerInput: StoryWorkerInput = { kind: "graded-story", known: [...known].slice(0, 2500), chars, topic, length, assumedStarter };
		const requestId = input.requestId ?? this.uuid();
		const task = this.host.workers.start(READER_WORKER_ID, {
			requestId, input: workerInput, prompt: storyPrompt({ topic, length, chars, lists, assumedStarter }), model, purpose: "user", maxTurns: 4, timeoutMs: 6 * 60_000,
		});
		const story: Story = { id: this.uuid(), createdAt: this.now(), topic, length, model, task: { id: task.id, requestId }, status: "running", readCount: 0 };
		this.store.state.stories.push(story);
		if (this.store.state.stories.length > MAX_STORIES) this.store.state.stories = this.store.state.stories.slice(-MAX_STORIES);
		this.store.save();
		void this.watch(story, task.id);
		return this.summarize(story);
	}

	private async watch(story: Story, taskId: string) {
		try { this.apply(story, await this.host.workers.wait(taskId, this.options.signal)); }
		catch { /* aborted or storage failure: sync() re-reads the task on demand */ }
		this.options.emit("reader-changed", { id: story.id });
	}

	/** Measure the finished story with the current dictionary and known words, and store it. */
	private apply(story: Story, outcome: TaskOutcome) {
		if (story.status !== "running") return;
		this.attempts.delete(story.task.id);
		if (!("result" in outcome)) { story.status = "failed"; story.error = outcome.error.message; this.store.save(); return; }
		const content = normalizeStory(outcome.result);
		const { known, assumedStarter } = this.knownSet();
		const measured = measureCoverage({
			text: content.hanzi, known, newWords: content.newWords.map(w => w.h), names: content.names, inVocab: this.service.vocabulary(),
			segmenter: this.service.segmenterKind(), assumedStarter, chars: LENGTH_CHARS[story.length], target: COVERAGE_TARGET,
		});
		story.content = content;
		story.coverage = measured.coverage;
		story.status = "ready";
		this.store.save();
	}

	/** Pull a finished task into the library, e.g. after a restart that dropped the waiter. */
	private sync(story: Story) {
		if (story.status !== "running") return;
		try {
			const task = this.host.workers.get(story.task.id);
			if (task.status === "succeeded") this.apply(story, { id: task.id, status: "succeeded", result: task.result });
			else if (task.status === "failed" || task.status === "cancelled" || task.status === "interrupted") this.apply(story, { id: task.id, status: task.status, error: { message: task.error?.message ?? `Story ${task.status}` } });
		} catch {
			story.status = "failed"; story.error = "The story task was lost (the plugin restarted). Generate it again."; this.store.save();
		}
	}

	private summarize(story: Story): StorySummary {
		return {
			id: story.id, createdAt: story.createdAt, title: story.content?.title ?? (story.status === "running" ? "Writing…" : "(failed)"), topic: story.topic, length: story.length, status: story.status, error: story.error,
			knownPct: story.coverage?.knownPct, understoodPct: story.coverage?.understoodPct, met: story.coverage?.met, readCount: story.readCount, lastReadAt: story.lastReadAt,
		};
	}

	list(): StorySummary[] {
		for (const s of this.store.state.stories) this.sync(s);
		return [...this.store.state.stories].reverse().map(s => this.summarize(s));
	}

	view(id: string): StoryView {
		const story = this.find(id);
		this.sync(story);
		const base = { id: story.id, createdAt: story.createdAt, topic: story.topic, length: story.length, model: story.model, status: story.status, error: story.error, readCount: story.readCount, lastReadAt: story.lastReadAt, gist: story.gist, check: story.check };
		const content = story.content;
		if (!content) return { ...base, newWords: [], questions: [], sentences: [] };
		const { known } = this.knownSet();
		const measured = measureCoverage({ text: content.hanzi, known, newWords: content.newWords.map(w => w.h), names: content.names, inVocab: this.service.vocabulary(), segmenter: this.service.segmenterKind(), chars: LENGTH_CHARS[story.length] });
		const sentences = splitSentences(content.hanzi).map(text => ({
			text,
			tokens: measureCoverage({ text, known, newWords: content.newWords.map(w => w.h), names: content.names, inVocab: this.service.vocabulary(), segmenter: this.service.segmenterKind() }).tokens
				.map(t => ({ ...t, ...(t.han ? { pinyin: this.service.wordInfo(t.text)?.pinyin } : {}) })),
		}));
		return {
			...base, title: content.title, hanzi: content.hanzi, pinyin: content.pinyin, english: content.english, summary: content.summary, newWords: content.newWords,
			questions: content.questions.map(q => ({ q: q.q })), ...(story.check?.status === "succeeded" ? { reference: content.questions } : {}),
			sentences, coverage: story.coverage,
			coverageNow: { knownPct: measured.coverage.knownPct, understoodPct: measured.coverage.understoodPct, unexplained: measured.coverage.unexplained, unexplainedWords: measured.coverage.unexplainedWords },
		};
	}

	remove(id: string): void {
		this.find(id);
		this.store.state.stories = this.store.state.stories.filter(s => s.id !== id);
		this.store.save();
	}

	setGist(id: string, text: string): void {
		this.find(id).gist = String(text).slice(0, 400);
		this.store.save();
	}

	/**
	 * Reading evidence. Finishing a story adds one exposure to each distinct word the learner knows (or has declared as new)
	 * and bumps the story's read count. This is a plain counter: it never changes an FSRS card, because passive reading is not
	 * a graded recall and would inflate stability. The counter lowers the word's priority in the next story prompt (words read
	 * less come first) and shows next to the word in lookups.
	 */
	finish(id: string): { exposed: number; readCount: number } {
		const story = this.find(id);
		if (!story.content) throw new ReaderError("The story is not ready.");
		const { known } = this.knownSet();
		const declared = new Set(story.content.newWords.map(w => w.h));
		const measured = measureCoverage({ text: story.content.hanzi, known, newWords: [...declared], names: story.content.names, inVocab: this.service.vocabulary(), segmenter: this.service.segmenterKind() });
		const words = new Set(measured.tokens.filter(t => t.status === "known").map(t => t.text));
		const at = this.now();
		for (const w of words) { const prior = this.store.state.exposure[w]; this.store.state.exposure[w] = { count: (prior?.count ?? 0) + 1, last: at }; }
		story.readCount++; story.lastReadAt = at;
		this.store.save();
		return { exposed: words.size, readCount: story.readCount };
	}

	/** Check the learner's answers with a small worker on the model they selected. */
	async check(id: string, answers: unknown, modelInput: unknown): Promise<StoryView> {
		const story = this.find(id);
		if (!story.content) throw new ReaderError("The story is not ready.");
		if (!Array.isArray(answers) || answers.length !== story.content.questions.length) throw new ReaderError("Answer every question first.");
		const texts = answers.map(a => (typeof a === "string" ? a.trim().slice(0, 500) : ""));
		if (!texts.some(Boolean)) throw new ReaderError("Write or dictate at least one answer.");
		if (story.check?.status === "running") return this.view(id);
		const model = modelInput ? await this.validateModel(modelInput) : story.model;
		const requestId = this.uuid();
		const task = this.host.workers.start(CHECK_WORKER_ID, {
			requestId, input: { story: story.id, questions: story.content.questions.length }, prompt: checkPrompt(story.content, texts), model, purpose: "user", maxTurns: 3, timeoutMs: 3 * 60_000,
		});
		story.check = { taskId: task.id, status: "running", answers: texts };
		this.store.save();
		void this.watchCheck(story, task.id);
		return this.view(id);
	}

	private async watchCheck(story: Story, taskId: string) {
		try { this.applyCheck(story, await this.host.workers.wait(taskId, this.options.signal)); }
		catch { /* aborted */ }
		this.options.emit("reader-changed", { id: story.id });
	}

	private applyCheck(story: Story, outcome: TaskOutcome) {
		if (!story.check || story.check.taskId !== outcome.id) return;
		if ("result" in outcome) story.check = { ...story.check, status: "succeeded", verdicts: (outcome.result as { verdicts: { correct: boolean; feedback: string }[] }).verdicts, error: undefined };
		else story.check = { ...story.check, status: "failed", error: outcome.error.message };
		this.store.save();
	}

	/** Add a word or sentence from a story to the deck with FSRS cards (one-click mining). */
	mine(id: string, target: { word?: string; sentence?: string }): { added: ItemSummary[]; skipped: string[]; forecast?: { newToday: number; newLimit: number; remaining: number } } {
		const story = this.find(id);
		const content = story.content;
		if (!content) throw new ReaderError("The story is not ready.");
		if (target.word) {
			const word = target.word.trim();
			if (!content.hanzi.includes(word)) throw new ReaderError("That word is not in this story.");
			const declared = content.newWords.find(w => w.h === word);
			const info = this.service.wordInfo(word);
			const gloss = declared?.g || info?.gloss;
			if (!gloss) throw new ReaderError(`No meaning found for ${word}; download CC-CEDICT in the Library tab, or look it up first.`);
			const result = this.service.addItems([{ kind: "word", hanzi: word, pinyin: declared?.p || info?.pinyin, gloss, note: `From the story "${content.title}".` }], "reader", { introduce: false });
			const counts = this.service.queue().counts;
			return { ...result, forecast: { newToday: counts.newToday, newLimit: counts.newLimit, remaining: Math.max(0, counts.newLimit - counts.newToday) } };
		}
		if (target.sentence) {
			const sentence = target.sentence.trim();
			if (!splitSentences(content.hanzi).includes(sentence)) throw new ReaderError("That sentence is not in this story.");
			const sentences = splitSentences(content.hanzi);
			const index = sentences.indexOf(sentence);
			const pinyinLines = content.pinyin.split(/(?<=[.!?。！？])\s+/).filter(Boolean);
			const pinyin = pinyinLines.length === sentences.length ? pinyinLines[index]! : this.pinyinOf(sentence);
			const englishLines = content.english.split("\n").map(l => l.trim()).filter(Boolean);
			const gloss = englishLines.length === sentences.length ? englishLines[index]! : content.english.replace(/\s+/g, " ").slice(0, 200);
			const result = this.service.addItems([{ kind: "sentence", hanzi: sentence, pinyin, gloss, note: `Mined from the graded story "${content.title}".` }], "reader", { introduce: false });
			const counts = this.service.queue().counts;
			return { ...result, forecast: { newToday: counts.newToday, newLimit: counts.newLimit, remaining: Math.max(0, counts.newLimit - counts.newToday) } };
		}
		throw new ReaderError("Choose a word or a sentence.");
	}

	private pinyinOf(sentence: string): string {
		const { known } = this.knownSet();
		return measureCoverage({ text: sentence, known, inVocab: this.service.vocabulary(), segmenter: this.service.segmenterKind() }).tokens
			.map(t => (t.han ? this.service.wordInfo(t.text)?.pinyin ?? "" : t.text.trim())).filter(Boolean).join(" ");
	}

	/**
	 * Model-free graded passage for in-session drills: whole sentences from saved stories that are fully inside the learner's
	 * known words right now, topped up with sentences from the starter set and hand-written frames.
	 */
	passage(count = 4, seed = 1): { sentences: { hanzi: string; pinyin: string; source: "story" | "starter" | "frame" }[]; glosses: { hanzi: string; pinyin: string; gloss: string }[]; knownCount: number; assumedStarter: boolean } {
		const { known, assumedStarter } = this.knownSet();
		const inVocab = this.service.vocabulary();
		const segmenter = this.service.segmenterKind();
		const fully = (text: string, names: string[] = []) => { const c = measureCoverage({ text, known, names, inVocab, segmenter }).coverage; return c.total > 0 && c.unexplained === 0 && c.declared === 0; };
		const picked: { hanzi: string; source: "story" | "starter" | "frame" }[] = [];
		const add = (hanzi: string, source: "story" | "starter" | "frame") => { if (picked.length < count && !picked.some(p => p.hanzi === hanzi)) picked.push({ hanzi, source }); };
		for (const story of [...this.store.state.stories].reverse()) {
			if (!story.content) continue;
			for (const s of splitSentences(story.content.hanzi)) if (fully(s, story.content.names)) add(s, "story");
		}
		for (const item of Object.values(this.store.state.items)) if (item.kind === "sentence" && item.hanzi && item.introducedAt && fully(item.hanzi)) add(item.hanzi, "starter");
		for (const s of frameSentences(known, count, seed)) add(s, "frame");
		for (const s of this.starterSentences()) if (fully(s)) add(s, "starter");
		const wordsSeen = new Set<string>();
		const glosses: { hanzi: string; pinyin: string; gloss: string }[] = [];
		for (const p of picked) for (const t of measureCoverage({ text: p.hanzi, known, inVocab, segmenter }).tokens) {
			if (!t.han || wordsSeen.has(t.text)) continue;
			wordsSeen.add(t.text);
			const info = this.service.wordInfo(t.text);
			if (info) glosses.push({ hanzi: t.text, pinyin: info.pinyin, gloss: info.gloss.split(";")[0]! });
		}
		return { sentences: picked.map(p => ({ ...p, pinyin: this.pinyinOf(p.hanzi) })), glosses, knownCount: known.size, assumedStarter };
	}

	private starterSentences(): string[] {
		return this.service.list({ kind: "sentence", limit: 200 }).items.flatMap(i => (i.hanzi ? [i.hanzi] : []));
	}
}
