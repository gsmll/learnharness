/** Conversation simulator service over ctx.agents (NPC) and ctx.workers (debrief). Host services are injected. */
import type { TSchema } from "typebox";
import { createHash, randomUUID } from "node:crypto";
import {
	BEGIN_MARKER, DEBRIEF_INSTRUCTIONS, DEBRIEF_SCHEMA, DEBRIEF_WORKER_ID, NPC_TOOL_NAME, chatTurns, classifyTokens, debriefPrompt, npcInstructions, tokenize, validateDebrief, withNote,
	type ChatTurn, type DebriefWithGist, type StatusToken,
} from "./converse-core.ts";
import { SCENARIOS, scenarioById } from "./scenarios.ts";
import type { MandarinService, NewItemInput } from "./service.ts";
import type { ConversationMeta, Debrief, Scenario } from "./types.ts";

export class ConverseError extends Error {}

type Model = ConversationMeta["model"];
interface Message { role: string; content?: unknown }
interface AgentSnapshot { id: string; status: string; error?: string; messages: Message[]; pending?: unknown[] }
interface TaskSnapshot { id: string; status: string; result?: unknown; error?: { message: string } }
type TaskOutcome = { id: string; status: "succeeded"; result: unknown } | { id: string; status: "failed" | "cancelled" | "interrupted"; error: { message: string } };

/** The slice of ctx.agents / ctx.workers / ctx.inference this module uses (structurally compatible with the host's). */
export interface HostLike {
	agents: {
		register(definition: { id: string; instructions: string; model: Model; tools?: unknown[]; maxTurns?: number }): () => void;
		create(definitionId: string): AgentSnapshot;
		get(id: string): AgentSnapshot;
		send(id: string, text: string, options: { requestId: string; purpose?: "user" | "background" }): Promise<AgentSnapshot>;
		abort(id: string): void;
	};
	workers: {
		register(definition: { id: string; instructions: string; resultSchema: TSchema; validateResult?: (result: unknown) => void }): () => void;
		start(definitionId: string, options: { requestId: string; input: unknown; prompt: string; model: Model; purpose: "user" | "background"; maxTurns?: number; timeoutMs?: number }): TaskSnapshot;
		get(id: string): TaskSnapshot;
		wait(id: string, signal?: AbortSignal): Promise<TaskOutcome>;
	};
	inference: { catalog(): Promise<{ models: { provider: string; id: string }[] }> };
}

const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];

export interface ConversationView {
	id: string;
	scenario: Scenario;
	model: Model;
	status: string;
	error?: string;
	endedAt?: string;
	turns: (ChatTurn & { tokens?: StatusToken[]; unexpected?: string[] })[];
	gist: Record<number, string>;
	debrief?: ConversationMeta["debrief"];
	knownWordCount: number;
}

export class Converse {
	private registered = new Map<string, () => void>();
	constructor(private readonly host: HostLike, private readonly service: MandarinService, private readonly options: { signal: AbortSignal; emit: (topic: string, data?: unknown) => void; uuid?: () => string; clock?: () => Date }) {}

	private get store() { return this.service.store; }
	private uuid() { return (this.options.uuid ?? randomUUID)(); }
	private now() { return (this.options.clock ?? (() => new Date()))().toISOString(); }

	/** Register the debrief worker and every saved NPC definition (definitions are not durable host state). */
	init(): () => void {
		const offWorker = this.host.workers.register({ id: DEBRIEF_WORKER_ID, instructions: DEBRIEF_INSTRUCTIONS, resultSchema: DEBRIEF_SCHEMA, validateResult: validateDebrief });
		for (const definition of this.store.state.definitions) this.register(definition.id, definition.instructions, definition.model);
		return () => { offWorker(); for (const off of this.registered.values()) off(); this.registered.clear(); };
	}

	private register(id: string, instructions: string, model: Model) {
		if (this.registered.has(id)) return;
		this.registered.set(id, this.host.agents.register({
			id, instructions, model, maxTurns: 3,
			tools: [{
				name: NPC_TOOL_NAME, endRun: true,
				description: "Say your line in the scene. Call exactly once per turn with the hanzi, matching tone-marked pinyin, an English gloss, and any words outside the learner's known list.",
				parameters: {
					type: "object", additionalProperties: false, required: ["hanzi", "pinyin", "english", "new_words"],
					properties: {
						hanzi: { type: "string", minLength: 1 }, pinyin: { type: "string" }, english: { type: "string" },
						new_words: { type: "array", maxItems: 4, items: { type: "object", additionalProperties: false, required: ["h", "p", "g"], properties: { h: { type: "string" }, p: { type: "string" }, g: { type: "string" } } } },
					},
				},
				execute: async () => ({ content: [{ type: "text", text: "Delivered." }], details: {} }),
			}],
		}));
	}

	scenarios(): Scenario[] { return SCENARIOS; }

	private async validateModel(model: unknown): Promise<Model> {
		const m = model as Partial<Model> | undefined;
		if (!m || typeof m.provider !== "string" || typeof m.id !== "string") throw new ConverseError("Choose a model in the composer first.");
		if (m.thinkingLevel !== undefined && !THINKING.includes(m.thinkingLevel)) throw new ConverseError("Invalid thinking level");
		const catalog = await this.host.inference.catalog();
		if (!catalog.models.some(x => x.provider === m.provider && x.id === m.id)) throw new ConverseError("That model is not available in your configured connections.");
		return { provider: m.provider, id: m.id, ...(m.thinkingLevel !== undefined ? { thinkingLevel: m.thinkingLevel } : {}) };
	}

	async start(input: { scenarioId?: string; custom?: Partial<Scenario>; model: unknown }): Promise<ConversationView> {
		const model = await this.validateModel(input.model);
		let scenario: Scenario | undefined;
		if (input.custom) {
			const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
			const setting = clip(input.custom.setting, 400);
			if (!setting) throw new ConverseError("Describe the scenario.");
			scenario = { id: `custom-${createHash("sha1").update(setting).digest("hex").slice(0, 8)}`, title: clip(input.custom.title, 80) || "Custom scenario", setting, npc: clip(input.custom.npc, 120) || "a friendly local", goal: clip(input.custom.goal, 300) || "Have a natural conversation." };
		} else scenario = input.scenarioId ? scenarioById(input.scenarioId) : undefined;
		if (!scenario) throw new ConverseError("Pick a scenario.");

		const { words, supplemented } = this.service.knownForConversation();
		const instructions = npcInstructions(scenario, words, supplemented);
		const definitionId = "npc_" + createHash("sha256").update(JSON.stringify([model, instructions])).digest("hex").slice(0, 24);
		if (!this.store.state.definitions.some(d => d.id === definitionId)) {
			this.store.state.definitions = [...this.store.state.definitions, { id: definitionId, scenario, model, instructions }].slice(-30);
		}
		this.register(definitionId, instructions, model);
		const snapshot = this.host.agents.create(definitionId);
		this.store.state.conversations.push({ agentId: snapshot.id, definitionId, scenario, model, createdAt: this.now(), learnerWhy: {}, gist: {}, knownWordCount: words.length });
		this.store.save();
		await this.host.agents.send(snapshot.id, BEGIN_MARKER, { requestId: this.uuid(), purpose: "user" });
		return this.view(snapshot.id);
	}

	private meta(id: string): ConversationMeta {
		const meta = this.store.state.conversations.find(c => c.agentId === id);
		if (!meta) throw new ConverseError("Unknown conversation");
		return meta;
	}

	list(): { id: string; scenario: Scenario; createdAt: string; endedAt?: string; turns: number; debriefStatus?: string }[] {
		return [...this.store.state.conversations].reverse().map(m => {
			let turns = 0;
			try { turns = chatTurns(this.host.agents.get(m.agentId).messages).length; } catch { /* history unavailable */ }
			return { id: m.agentId, scenario: m.scenario, createdAt: m.createdAt, endedAt: m.endedAt, turns, debriefStatus: m.debrief?.status };
		});
	}

	view(id: string): ConversationView {
		const meta = this.meta(id);
		const snapshot = this.host.agents.get(id);
		const known = new Set(this.service.knownForConversation().words);
		const inVocab = this.service.vocabulary();
		const turns = chatTurns(snapshot.messages).map(turn => {
			if (turn.who !== "npc") return turn;
			const declared = turn.newWords.map(w => w.h);
			const { tokens, unexpected } = classifyTokens(tokenize(turn.hanzi, w => inVocab(w) || known.has(w) || declared.includes(w)), known, declared);
			return { ...turn, tokens, unexpected };
		});
		this.syncDebrief(meta);
		return { id, scenario: meta.scenario, model: meta.model, status: snapshot.status, error: snapshot.error, endedAt: meta.endedAt, turns, gist: meta.gist, debrief: meta.debrief, knownWordCount: meta.knownWordCount };
	}

	async send(id: string, text: string, why: string | undefined, requestId: string): Promise<ConversationView> {
		const meta = this.meta(id);
		if (meta.endedAt) throw new ConverseError("This conversation has ended.");
		if (typeof text !== "string" || !text.trim()) throw new ConverseError("Write or dictate a reply first.");
		if (text.length > 600) throw new ConverseError("Reply is too long.");
		await this.host.agents.send(id, withNote(text, why), { requestId, purpose: "user" });
		return this.view(id);
	}

	abort(id: string): void { this.meta(id); this.host.agents.abort(id); }

	setGist(id: string, turn: number, text: string): void {
		const meta = this.meta(id);
		if (!Number.isInteger(turn) || turn < 0) throw new ConverseError("Invalid turn");
		meta.gist[turn] = String(text).slice(0, 300);
		this.store.save();
	}

	/** Mark the conversation ended and start the debrief worker. The model is the learner's explicit choice. */
	async end(id: string, modelInput?: unknown): Promise<ConversationView> {
		const meta = this.meta(id);
		const turns = chatTurns(this.host.agents.get(id).messages);
		if (!turns.some(t => t.who === "you")) { meta.endedAt = this.now(); this.store.save(); return this.view(id); }
		const model = modelInput ? await this.validateModel(modelInput) : meta.model;
		if (!meta.endedAt) meta.endedAt = this.now();
		if (!meta.debrief || meta.debrief.status === "failed") {
			const requestId = this.uuid();
			const task = this.host.workers.start(DEBRIEF_WORKER_ID, {
				requestId, input: { conversation: id }, prompt: debriefPrompt(meta.scenario, turns, meta.gist), model, purpose: "user", maxTurns: 3, timeoutMs: 2 * 60_000,
			});
			meta.debrief = { taskId: task.id, requestId, status: "running" };
			void this.watch(meta, task.id);
		}
		this.store.save();
		return this.view(id);
	}

	private async watch(meta: ConversationMeta, taskId: string) {
		try {
			const outcome = await this.host.workers.wait(taskId, this.options.signal);
			this.apply(meta, outcome);
		} catch { /* aborted or storage failure: syncDebrief re-reads the task on demand */ }
		this.options.emit("converse-changed", { id: meta.agentId });
	}

	private apply(meta: ConversationMeta, outcome: TaskOutcome) {
		if (!meta.debrief) return;
		if ("result" in outcome) {
			const result = outcome.result as DebriefWithGist;
			meta.debrief = { ...meta.debrief, status: "succeeded", result: result as Debrief, error: undefined };
			this.recordDebrief(meta, result);
		} else meta.debrief = { ...meta.debrief, status: "failed", error: outcome.error.message };
		this.store.save();
	}

	/** The debrief is evidence, not just text: errors are production lapses on the words involved, and a judged
	 * gist guess is a comprehension result on the NPC line's words. Unknown words are created un-introduced and the
	 * evidence recorder decides whether to introduce them. */
	private recordDebrief(meta: ConversationMeta, result: DebriefWithGist) {
		const serviceWithEvidence = this.service as unknown as { recordEvidence?: (event: { itemId: string; channel: "hear" | "say"; outcome: "pass" | "hard" | "fail"; confidence?: number; source: "converse" }) => unknown };
		if (!serviceWithEvidence.recordEvidence) return;
		const recordLine = (hanzi: string, channel: "hear" | "say", outcome: "pass" | "hard" | "fail", confidence: number) => {
			const words = [...new Set(tokenize(hanzi, this.service.vocabulary()).filter(token => token.han).map(token => token.text))];
			for (const word of words) {
				const item = this.service.getItem(`word:${word}`) ?? this.service.getItem(`char:${word}`);
				if (!item) continue;
				serviceWithEvidence.recordEvidence!.call(this.service, { itemId: item.id, channel, outcome, confidence, source: "converse" });
			}
		};
		for (const error of result.errors ?? []) recordLine(error.learner || error.correction, "say", "fail", 0.5);
		const turns = chatTurns(this.host.agents.get(meta.agentId).messages);
		for (const gist of result.gist ?? []) {
			const turn = turns[gist.turn];
			if (!turn || turn.who !== "npc") continue;
			recordLine(turn.hanzi, "hear", gist.verdict === "correct" ? "pass" : gist.verdict === "partial" ? "hard" : "fail", gist.verdict === "correct" ? 0.9 : gist.verdict === "partial" ? 0.6 : 0.3);
		}
	}

	/** Pull a finished task into the saved conversation, e.g. after a restart that dropped the waiter. */
	private syncDebrief(meta: ConversationMeta) {
		if (meta.debrief?.status !== "running") return;
		try {
			const task = this.host.workers.get(meta.debrief.taskId);
			if (task.status === "succeeded") this.apply(meta, { id: task.id, status: "succeeded", result: task.result });
			else if (task.status === "failed" || task.status === "cancelled" || task.status === "interrupted") this.apply(meta, { id: task.id, status: task.status, error: { message: task.error?.message ?? `Debrief ${task.status}` } });
		} catch {
			meta.debrief = { ...meta.debrief, status: "failed", error: "The debrief task was lost (the plugin restarted). End the conversation again to retry." };
			this.store.save();
		}
	}

	/** Add accepted debrief sentences and NPC new words to the review deck. */
	accept(id: string, selection: { sentences?: number[]; words?: { h: string; p: string; g?: string }[] }) {
		const meta = this.meta(id);
		const items: NewItemInput[] = [];
		for (const index of selection.sentences ?? []) {
			const mined = meta.debrief?.result?.mined[index];
			if (mined) items.push({ kind: "sentence", hanzi: mined.hanzi, pinyin: mined.pinyin, gloss: mined.english, note: mined.reason });
		}
		for (const w of selection.words ?? []) if (w?.h) items.push({ kind: "word", hanzi: w.h, pinyin: w.p, gloss: w.g || "(from conversation)" });
		const result = this.service.addItems(items, "conversation");
		const counts = this.service.queue().counts;
		return { ...result, forecast: { newToday: counts.newToday, newLimit: counts.newLimit, remaining: Math.max(0, counts.newLimit - counts.newToday) } };
	}
}
