/** Real-world missions and the voice-dump debrief.
 *
 * A chain ending suggests one concrete thing to do in the world this week. After doing it (or after a tutor
 * session), the learner voice-dumps what happened; a worker extracts what they used, what failed and what they
 * needed, and that becomes evidence: passes and lapses on the involved items, plus new items for the needs.
 * Logs live beside the plugin data in `missions-log.json` so a failed debrief survives a restart.
 */
import type { TSchema } from "typebox";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { MandarinService } from "./service.ts";
import type { EvidenceInput, Mission } from "./types.ts";

export class MissionsError extends Error {}

type Model = { provider: string; id: string; thinkingLevel?: string };
interface TaskSnapshot { id: string; status: string; result?: unknown; error?: { message: string } }
type TaskOutcome = { id: string; status: "succeeded"; result: unknown } | { id: string; status: "failed" | "cancelled" | "interrupted"; error: { message: string } };
export interface MissionHost {
	workers: {
		register(definition: { id: string; instructions: string; resultSchema: TSchema; validateResult?: (result: unknown) => void }): () => void;
		start(definitionId: string, options: { requestId: string; input: unknown; prompt: string; model: Model; purpose: "user" | "background"; maxTurns?: number; timeoutMs?: number }): TaskSnapshot;
		get(id: string): TaskSnapshot;
		wait(id: string, signal?: AbortSignal): Promise<TaskOutcome>;
	};
	inference: { catalog(): Promise<{ models: { provider: string; id: string }[] }> };
}

export interface VoiceDumpWord { h: string; p?: string; g?: string; note?: string }
export interface VoiceDumpResult {
	summary: string;
	used: VoiceDumpWord[];
	failed: VoiceDumpWord[];
	needs: VoiceDumpWord[];
}
export interface VoiceLog {
	id: string;
	kind: "mission" | "tutor";
	missionId?: string;
	at: string;
	text: string;
	worker: { taskId: string; requestId: string; status: "running" | "succeeded" | "failed"; error?: string; result?: VoiceDumpResult };
}

export const VOICE_DUMP_WORKER_ID = "mandarin-voice-dump";

const wordSchema = {
	type: "object", additionalProperties: false, required: ["h"],
	properties: { h: { type: "string", minLength: 1 }, p: { type: "string" }, g: { type: "string" }, note: { type: "string" } },
};
export const VOICE_DUMP_SCHEMA = {
	type: "object", additionalProperties: false, required: ["summary", "used", "failed", "needs"],
	properties: {
		summary: { type: "string", minLength: 1 },
		used: { type: "array", maxItems: 30, items: wordSchema },
		failed: { type: "array", maxItems: 30, items: wordSchema },
		needs: { type: "array", maxItems: 20, items: wordSchema },
	},
} as unknown as TSchema;

export const VOICE_DUMP_INSTRUCTIONS = [
	"You are a Mandarin teacher turning a beginner's spoken diary of a real conversation into learning evidence.",
	"The learner voice-dumps what happened (in English, Chinese, or both): a mission they tried, or an italki/tutor session. The prompt gives the mission and their known words.",
	"Return: summary (2 sentences, specific, no praise); used (words or phrases they successfully used — only what the dump says they said; h is simplified hanzi, p tone-marked pinyin, g a short English gloss); failed (things they tried and were not understood, or got wrong — same fields, note says what happened); needs (things they needed but did not know).",
	"Never invent words the learner did not mention. If they only describe the situation in English, put the Chinese they wished they had in needs. Keep lists short (0–8 each). Pinyin must match the hanzi.",
].join("\n");

const MISSION_TEMPLATES: Record<string, { title: string; detail: string }> = {
	first: { title: "Greet three people this week", detail: "Use 你好 and 我叫… once each, then 谢谢 and 再见. Three short exchanges; no English." },
	arrive: { title: "Ask a hotel desk two questions", detail: "Ask 早饭几点？ (what time is breakfast) and 电梯在哪儿？ (where is the lift). Understand the answer or ask 请再说一遍." },
	food: { title: "Order bubble tea with 少冰 and 半糖", detail: "Ask for 一杯奶茶，少冰，半糖. If they ask a follow-up, answer or say 请再说一遍." },
	directions: { title: "Ask a stranger for the metro", detail: "Ask 地铁站在哪儿？ and repeat the answer back: 一直走，然后往右？ Confirm before you walk away." },
	market: { title: "Haggle for one small thing", detail: "Ask 多少钱？, then 太贵了，便宜一点. Accept or walk away; either is a success." },
	friend: { title: "Introduce yourself to someone new", detail: "Use 我叫…, 我是…人, and 你呢？ at least twice. Find out one thing they like." },
	health: { title: "Describe a symptom at a pharmacy", detail: "Say 我头疼 or 我咳嗽, ask 有药吗？, and understand the dosage." },
	booking: { title: "Book a table by phone", detail: "Say 我想预订, give a time, and confirm with 几点？ / 好的，谢谢." },
	gym: { title: "Ask the coach about the next class", detail: "Ask 下周三几点？ and confirm the time back. Use 谢谢 at the end." },
};

export function missionForChain(chainId: string, chainTitle: string): Omit<Mission, "createdAt" | "status"> {
	const template = MISSION_TEMPLATES[chainId] ?? { title: `Use ${chainTitle} in the real world`, detail: "Do one exchange from the chain with a real person this week, then voice-dump it here." };
	return { id: `mission-${chainId}`, title: template.title, detail: template.detail, chain: chainId };
}

interface ValidateContext { input: unknown }

export class Missions {
	private logFile: string;
	private logs: VoiceLog[] = [];
	constructor(private readonly service: MandarinService, private readonly host: MissionHost, private readonly options: { dataDirectory: string; signal: AbortSignal; uuid?: () => string; clock?: () => Date }) {
		this.logFile = path.join(options.dataDirectory, "missions-log.json");
		try {
			const raw = JSON.parse(fs.readFileSync(this.logFile, "utf8")) as { logs?: VoiceLog[] };
			this.logs = Array.isArray(raw.logs) ? raw.logs.slice(-80) : [];
		} catch { this.logs = []; }
	}

	private get store() { return this.service.store; }
	private uuid() { return (this.options.uuid ?? randomUUID)(); }
	private now() { return (this.options.clock ?? (() => new Date()))().toISOString(); }
	private save() {
		fs.mkdirSync(path.dirname(this.logFile), { recursive: true });
		fs.writeFileSync(this.logFile, JSON.stringify({ logs: this.logs.slice(-80) }, null, 2));
	}

	init(): () => void {
		return this.host.workers.register({
			id: VOICE_DUMP_WORKER_ID, instructions: VOICE_DUMP_INSTRUCTIONS, resultSchema: VOICE_DUMP_SCHEMA,
			validateResult: (result: unknown) => {
				const r = result as VoiceDumpResult;
				for (const list of [r.used ?? [], r.failed ?? [], r.needs ?? []]) for (const word of list) {
					if (!/[\u3400-\u9fff]/.test(word.h)) throw new Error(`"${word.h}" has no Chinese characters`);
					if (word.p && /[\u3400-\u9fff]/.test(word.p)) throw new Error(`pinyin for "${word.h}" contains hanzi`);
				}
			},
		});
	}

	list(): { pending: Mission[]; done: Mission[]; logs: VoiceLog[] } {
		const pending = this.store.state.missions.filter(mission => mission.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
		const done = this.store.state.missions.filter(mission => mission.status === "done").sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? "")).slice(0, 8);
		return { pending, done, logs: [...this.logs].reverse() };
	}

	/** Make sure a mission exists for a chain ending. */
	ensure(input: { chain?: string; title?: string }): Mission | undefined {
		const pending = this.store.pendingMission();
		if (!input.chain) return pending;
		const existing = this.store.state.missions.find(mission => mission.id === `mission-${input.chain}`);
		if (existing) return existing;
		return this.store.addMission(missionForChain(input.chain, input.title ?? input.chain));
	}

	complete(input: { id: string }): Mission | undefined { return this.store.completeMission(input.id); }

	private async model(input: unknown): Promise<Model> {
		const m = input as Partial<Model> | undefined;
		if (!m || typeof m.provider !== "string" || typeof m.id !== "string") throw new MissionsError("Choose a model first.");
		const catalog = await this.host.inference.catalog();
		if (!catalog.models.some(x => x.provider === m.provider && x.id === m.id)) throw new MissionsError("That model is not available in your configured connections.");
		return { provider: m.provider, id: m.id };
	}

	async submit(input: { kind: "mission" | "tutor"; missionId?: string; text: string; model: unknown; requestId?: string }): Promise<VoiceLog> {
		const text = input.text.trim();
		if (!text) throw new MissionsError("Say or type what happened first.");
		if (text.length > 6000) throw new MissionsError("That dump is too long; keep it under 6000 characters.");
		const model = await this.model(input.model);
		const known = this.service.knownWords().map(word => word.hanzi).slice(0, 600).join(" ");
		const mission = input.missionId ? this.store.state.missions.find(m => m.id === input.missionId) : this.store.pendingMission();
		const requestId = input.requestId ?? this.uuid();
		const prompt = [
			input.kind === "tutor" ? "A real tutor session (italki or similar)." : `Mission: ${mission?.title ?? "real-world practice"} — ${mission?.detail ?? ""}`,
			`The learner's known words: ${known || "(almost none)"}`,
			"The learner's voice dump:",
			text,
			"Extract the evidence and submit the result.",
		].join("\n");
		const task = this.host.workers.start(VOICE_DUMP_WORKER_ID, {
			requestId, input: { kind: input.kind, missionId: mission?.id ?? null }, prompt, model,
			purpose: "user", maxTurns: 3, timeoutMs: 4 * 60_000,
		});
		const log: VoiceLog = { id: this.uuid(), kind: input.kind, ...(mission?.id ? { missionId: mission.id } : {}), at: this.now(), text, worker: { taskId: task.id, requestId, status: "running" } };
		this.logs.push(log);
		this.save();
		void this.watch(log, model);
		return log;
	}

	private async watch(log: VoiceLog, model: Model) {
		try {
			const outcome = await this.host.workers.wait(log.worker.taskId, this.options.signal);
			this.apply(log, outcome);
		} catch { /* aborted: get() re-reads the task */ }
	}

	get(id: string): VoiceLog {
		const log = this.logs.find(entry => entry.id === id);
		if (!log) throw new MissionsError("Unknown log entry");
		if (log.worker.status === "running") {
			try {
				const task = this.host.workers.get(log.worker.taskId);
				if (task.status === "succeeded") this.apply(log, { id: task.id, status: "succeeded", result: task.result });
				else if (task.status === "failed" || task.status === "cancelled" || task.status === "interrupted") this.apply(log, { id: task.id, status: task.status, error: { message: task.error?.message ?? `Debrief ${task.status}` } });
			} catch {
				log.worker = { ...log.worker, status: "failed", error: "The debrief task was lost (plugin restarted). Submit the dump again." };
				this.save();
			}
		}
		return log;
	}

	private apply(log: VoiceLog, outcome: TaskOutcome) {
		if ("result" in outcome) {
			log.worker = { ...log.worker, status: "succeeded", result: outcome.result as VoiceDumpResult };
			this.record(log, outcome.result as VoiceDumpResult);
		} else {
			log.worker = { ...log.worker, status: "failed", error: outcome.error.message };
		}
		this.save();
	}

	/** Write the debrief into the learner model: used = a production pass, failed = a production lapse, needs = a new item. */
	private record(log: VoiceLog, result: VoiceDumpResult) {
		// MandarinService.recordEvidence is the backend seam; a host built before it exists falls back to grading.
		const serviceWithEvidence = this.service as unknown as { recordEvidence?: (event: EvidenceInput) => unknown };
		const recordWord = (word: VoiceDumpWord, outcome: "pass" | "fail") => {
			if (!word?.h) return;
			const existing = this.service.getItem(`word:${word.h}`) ?? this.service.getItem(`char:${word.h}`);
			let itemId = existing?.id;
			if (!itemId) {
				const added = this.service.addItems([{ kind: "word", hanzi: word.h, pinyin: word.p ?? "", gloss: word.g ?? "(from a real conversation)" }], "user", { introduce: false });
				itemId = added.added[0]?.id;
			}
			if (!itemId) return;
			if (serviceWithEvidence.recordEvidence) serviceWithEvidence.recordEvidence.call(this.service, { itemId, channel: "say", outcome, confidence: 0.7, source: "mission" });
			else if (this.service.store.cardsOf(itemId).some(card => card.channel === "say")) this.service.grade(itemId, "say", outcome === "pass" ? 3 : 1, { source: "mission" });
		};
		for (const word of result.used ?? []) recordWord(word, "pass");
		for (const word of result.failed ?? []) recordWord(word, "fail");
		for (const word of result.needs ?? []) {
			if (!word?.h) continue;
			if (!this.service.getItem(`word:${word.h}`)) this.service.addItems([{ kind: "word", hanzi: word.h, pinyin: word.p ?? "", gloss: word.g ?? "(needed in a real conversation)" }], "user", { introduce: false });
		}
	}
}

function record(input: unknown): Record<string, unknown> {
	return input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
}
function required(value: unknown, what: string): string {
	if (typeof value !== "string" || !value.trim()) throw new MissionsError(`${what} is required`);
	return value;
}

export function missionsApi(missions: Missions) {
	return {
		"missions.list": () => missions.list(),
		"missions.ensure": (input: unknown) => missions.ensure({ ...(typeof record(input).chain === "string" ? { chain: record(input).chain as string } : {}), ...(typeof record(input).title === "string" ? { title: record(input).title as string } : {}) }),
		"missions.complete": (input: unknown) => missions.complete({ id: required(record(input).id, "id") }),
		"missions.submit": (input: unknown) => {
			const value = record(input);
			return missions.submit({
				kind: value.kind === "tutor" ? "tutor" : "mission",
				...(typeof value.missionId === "string" ? { missionId: value.missionId } : {}),
				text: required(value.text, "text"), model: value.model,
				...(typeof value.requestId === "string" ? { requestId: value.requestId } : {}),
			});
		},
		"missions.get": (input: unknown) => missions.get(required(record(input).id, "id")),
	};
}
