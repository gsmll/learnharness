/** Journey runtime: persisted runs, situation views, weighted replies, Challenge matching, mining into FSRS,
 * and the optional model coach. Content and pure logic live in ./journey/*; host services are injected. */
import type { TSchema } from "typebox";
import { randomUUID } from "node:crypto";
import type { MandarinService } from "./service.ts";
import {
	LIFELINES, alignLine, matchAnswer, repliesFor, sampleReply, sampleReplyWithIntelligibility, weighReplies, wordsOf, type Vocab,
} from "./journey/core.ts";
import { CHAINS, VOCAB, chainOf, stepOf } from "./journey/index.ts";
import { missionForChain } from "./missions.ts";
import type {
	AvoidView, ChainInfo, ChallengeCheck, Ending, HistoryEntry, JourneyState, JourneyView, LineView, Mode, OptionView, Pending,
	PendingView, PinyinMode, Reply, ReplyView, RunState, RunView, StepView,
} from "./journey/types.ts";
import { emptyJourney } from "./journey/types.ts";

export class JourneyError extends Error {}

type Model = { provider: string; id: string; thinkingLevel?: string };
interface TaskSnapshot { id: string; status: string; result?: unknown; error?: { message: string } }
type TaskOutcome = { id: string; status: "succeeded"; result: unknown } | { id: string; status: "failed" | "cancelled" | "interrupted"; error: { message: string } };
interface JobHost {
	workers: {
		register(definition: { id: string; instructions: string; resultSchema: TSchema; validateResult?: (result: unknown) => void }): () => void;
		start(definitionId: string, options: { requestId: string; input: unknown; prompt: string; model: Model; purpose: "user" | "background"; maxTurns?: number; timeoutMs?: number }): TaskSnapshot;
		wait(id: string, signal?: AbortSignal): Promise<TaskOutcome>;
	};
	inference: { catalog(): Promise<{ models: { provider: string; id: string }[] }> };
}

export const JOURNEY_LIFELINES = LIFELINES.map(l => ({ id: l.id, say: l.say, why: l.why }));

export const COACH_WORKER_ID = "mandarin-journey-coach";
const COACH_INSTRUCTIONS = [
	"You are a Mandarin teacher checking one answer a beginner gave in a real-life role-play. The prompt gives the scene, what the other person said, the lines the learner could have said (with glosses), and the learner's own sentence.",
	"Judge whether a native speaker would understand the learner and whether the line fits the situation and register. Ignore small transcription noise from speech recognition. Do not ask for a different task.",
	"Return verdict: natural (a native speaker would say this), understandable (clear but noticeably foreign or slightly off), or awkward (wrong meaning, wrong register, or would confuse the listener).",
	"feedback: at most two short English sentences: what works and the single most useful correction. correction: the learner's sentence rewritten in natural Mandarin (same meaning), or an empty string when it is already natural. pinyin: tone-marked pinyin of the correction, or empty.",
].join("\n");
export const COACH_SCHEMA = {
	type: "object", additionalProperties: false, required: ["verdict", "feedback", "correction", "pinyin"],
	properties: {
		verdict: { type: "string", enum: ["natural", "understandable", "awkward"] },
		feedback: { type: "string", minLength: 1, maxLength: 400 },
		correction: { type: "string", maxLength: 200 },
		pinyin: { type: "string", maxLength: 400 },
	},
} as unknown as TSchema;

export interface CoachReply { verdict: "natural" | "understandable" | "awkward"; feedback: string; correction?: string; pinyin?: string }

export interface JourneyHost { workers: JobHost["workers"]; inference: JobHost["inference"] }

export class Journey {
	private rng: () => number;
	constructor(private readonly service: MandarinService, private readonly host: JourneyHost, private readonly options: { signal: AbortSignal; uuid?: () => string; clock?: () => Date; rng?: () => number }) {
		this.rng = options.rng ?? Math.random;
	}

	private get store() { return this.service.store; }
	private get progress(): JourneyState { return this.store.state.journey; }
	private now() { return (this.options.clock ?? (() => new Date()))().toISOString(); }

	init(): () => void {
		return this.host.workers.register({ id: COACH_WORKER_ID, instructions: COACH_INSTRUCTIONS, resultSchema: COACH_SCHEMA });
	}

	// ---- views ---------------------------------------------------------------------------------

	/** Pinyin fading: unseen words show it; once the read card is reviewed it needs a tap; once it is stable it is
	 * hidden. The display setting is handled by the UI's own toggle; it must never make a fresh word look stable. */
	private pinyinMode(words: readonly string[]): PinyinMode {
		let stability = -1;
		for (const word of words) {
			const item = this.service.getItem(`word:${word}`) ?? this.service.getItem(`char:${word}`);
			if (!item) continue;
			const read = this.store.cardsOf(item.id).find(card => card.channel === "read");
			if (!read || read.fsrs.reps === 0) continue;
			stability = Math.max(stability, read.fsrs.stability);
		}
		if (stability < 0) return "show";
		return stability < 7 ? "show" : stability < 21 ? "tap" : "hide";
	}

	private lineView(line: { h: string; p: string; g: string }, vocab: Vocab, pinyinMode?: PinyinMode): LineView {
		const aligned = alignLine(line, vocab);
		const words = aligned.tokens.filter(t => t.han).map(t => t.t);
		return { ...line, tokens: aligned.tokens, pinyinMode: pinyinMode ?? this.pinyinMode(words) };
	}

	/** Grading is against the learner model only. A fresh profile's lines are honestly "new vocabulary"; the
	 * starter/HSK assumptions moved into the pre-teach and the first micro-chain. */
	private knownSet(): Set<string> {
		const service = this.service as unknown as { knownForGrading?: () => string[] };
		return new Set(service.knownForGrading?.() ?? []);
	}

	private optionView(stepId: string, optionId: string, vocab: Vocab): OptionView {
		const found = stepOf(stepId)?.step.options.find(o => o.id === optionId);
		if (!found) throw new JourneyError(`Unknown option ${optionId} in ${stepId}`);
		const known = this.knownSet();
		const words = wordsOf(found.say, vocab);
		const unknown = words.filter(w => !known.has(w));
		return {
			id: found.id, say: this.lineView(found.say, vocab), register: found.register, why: found.why, ...(found.grammar ? { grammar: found.grammar } : {}),
			grade: unknown.length === 0 ? "easy" : unknown.length <= 2 ? "reach" : "stretch", unknown, chosen: this.progress.chosen[stepId]?.[found.id] ?? 0,
			pinyinMode: this.pinyinMode(unknown.length ? unknown : words), ...(found.swap ? { swap: found.swap } : {}),
		};
	}

	private avoidView(stepId: string, avoidId: string, vocab: Vocab): AvoidView {
		const found = stepOf(stepId)?.step.avoid.find(a => a.id === avoidId);
		if (!found) throw new JourneyError(`Unknown avoid ${avoidId} in ${stepId}`);
		return { id: found.id, say: this.lineView(found.say, vocab), kind: found.kind, why: found.why, ...(found.heard ? { heard: found.heard } : {}), ...(found.instead ? { instead: found.instead } : {}) };
	}

	private replyView(stepId: string, replies: readonly Reply[], reply: Reply, optionId: string | undefined, vocab: Vocab): ReplyView {
		const pct = weighReplies(replies, optionId).find(r => r.reply.id === reply.id)?.pct ?? 0;
		return {
			id: reply.id, kind: reply.kind, pct, say: this.lineView(reply.say, vocab), ...(reply.slow ? { slow: this.lineView(reply.slow, vocab) } : {}), pinyinMode: this.pinyinMode(wordsOf(reply.say, vocab)),
			fast: reply.fast === true, ...(reply.note ? { note: reply.note } : {}), leadsTo: reply.next ?? stepId, ends: !!reply.end, ...(reply.end ? { ending: reply.end } : {}),
		};
	}

	private stepView(stepId: string, vocab: Vocab, mode: Mode): StepView {
		const found = stepOf(stepId);
		if (!found) throw new JourneyError(`Unknown step ${stepId}`);
		const { step, chain } = found;
		const options = mode === "challenge" ? [] : step.options.map(o => this.optionView(step.id, o.id, vocab));
		return {
			id: step.id, chain: chain.id, leg: step.leg, title: step.title, scene: step.scene, who: step.who,
			say: this.lineView(step.say, vocab), options, avoid: step.avoid.map(a => this.avoidView(step.id, a.id, vocab)),
		};
	}

	private chainInfo(chainId: string): ChainInfo {
		const chain = chainOf(chainId);
		if (!chain) throw new JourneyError(`Unknown chain ${chainId}`);
		let visited = 0, endings = 0;
		for (const step of chain.steps) if (this.progress.steps[step.id]) visited++;
		for (const key of Object.keys(this.progress.endings)) if (key.startsWith(`${chainId}.`)) endings += this.progress.endings[key]!.count;
		const completed = this.progress.chains[chainId]?.completed ?? 0;
		const latestComplete = Object.entries(this.progress.chains).filter(([, c]) => c.completed > 0).sort((a, b) => b[1].last.localeCompare(a[1].last))[0]?.[0];
		const pre = this.progress.preteach[chain.id];
		const priorDone = chain.after ? (this.progress.chains[chain.after]?.completed ?? 0) > 0 : false;
		const locked = !!chain.after && !priorDone && !pre;
		const preteachChunks = this.preteachCandidates(chain.id);
		return {
			id: chain.id, title: chain.title, blurb: chain.blurb, level: chain.level, ...(chain.after ? { after: chain.after } : {}),
			...(chain.after ? { locked, preteach: { done: !!pre, size: preteachChunks.length, chunks: preteachChunks } } : {}),
			legs: chain.legs.map(name => ({
				name,
				steps: chain.steps.filter(s => s.leg === name).map(s => ({
					id: s.id, title: s.title,
					status: this.progress.steps[s.id] ? "visited" : this.progress.glimpsed[s.id] || s.id === chain.start ? "glimpsed" : "hidden",
					visits: this.progress.steps[s.id]?.visits ?? 0,
				})),
			})),
			total: chain.steps.length, visited, started: !!this.progress.chains[chainId], completed, endings,
			next: !this.progress.chains[chainId] && !!chain.after && chain.after === latestComplete,
			...(this.progress.chains[chainId]?.last ? { last: this.progress.chains[chainId]!.last } : {}),
		};
	}

	private pendingView(run: RunState, vocab: Vocab): PendingView | undefined {
		const p = run.pending;
		if (!p) return undefined;
		const step = stepOf(run.path[run.path.length - 1]!.step)?.step;
		if (!step) return undefined;
		const option = p.option ? this.optionView(step.id, p.option, vocab) : undefined;
		const allReplies = repliesFor(option ? step.options.find(o => o.id === p.option) : undefined, step.hear);
		const replies = allReplies;
		const sampled = replies.some(r => r.id === p.sampled) ? p.sampled : replies[0]!.id;
		return {
			...(option ? { option } : {}), ...(p.text ? { text: p.text } : {}), how: p.how, ...(p.score !== undefined ? { score: p.score } : {}),
			...(p.intelligibility !== undefined ? { intelligibility: p.intelligibility } : {}),
			...(p.tonesPass !== undefined ? { tonesPass: p.tonesPass } : {}), ...(p.soundsPass !== undefined ? { soundsPass: p.soundsPass } : {}),
			...(p.verdict ? { verdict: p.verdict } : {}), ...(p.avoid ? { avoid: this.avoidView(step.id, p.avoid, vocab) } : {}),
			replies: replies.map(r => this.replyView(step.id, replies, r, p.option, vocab)), replyIds: replies.map(r => r.id), sampled,
		};
	}

	private runView(vocab: Vocab): RunView | undefined {
		const run = this.progress.run;
		if (!run) return undefined;
		const pending = this.pendingView(run, vocab);
		return {
			chain: this.chainInfo(run.chain), mode: run.mode, step: this.stepView(run.path[run.path.length - 1]!.step, vocab, run.mode),
			...(pending ? { pending } : {}),
			...(run.ending ? { ending: { step: run.ending.step, title: run.ending.ending.title, text: run.ending.ending.text, outcome: run.ending.ending.outcome, ...(run.ending.ending.nextChain ? { nextChain: run.ending.ending.nextChain } : {}) } } : {}),
			path: run.path.map((entry, index): HistoryEntry => {
				const step = stepOf(entry.step)?.step;
				return {
					step: entry.step, title: step?.title ?? entry.step, leg: step?.leg ?? "",
					...(entry.choice ? { choice: entry.choice } : {}), ...(entry.heard ? { heard: entry.heard.reply } : {}),
				};
			}),
		};
	}

	view(): JourneyView {
		const vocab = VOCAB;
		const exposure = Object.values(this.progress.exposure);
		return {
			chains: CHAINS.map(c => this.chainInfo(c.id)), lifelines: JOURNEY_LIFELINES,
			exposure: { uniqueWords: exposure.length, seen: exposure.reduce((n, e) => n + e.seen, 0), used: exposure.reduce((n, e) => n + e.used, 0) },
			challenge: { ...this.progress.challenge }, mined: Object.keys(this.progress.mined).length,
			...(this.runView(vocab) ? { run: this.runView(vocab)! } : {}),
		};
	}

	// ---- progress helpers -----------------------------------------------------------------------

	private get run(): RunState {
		const run = this.progress.run;
		if (!run) throw new JourneyError("Start a situation first.");
		return run;
	}

	private currentStep(): { run: RunState; stepId: string } {
		const run = this.run;
		const stepId = run.path[run.path.length - 1]?.step;
		if (!stepId || !stepOf(stepId)) throw new JourneyError("The saved run points at a missing step.");
		return { run, stepId };
	}

	private touch(stepId: string) {
		const now = this.now();
		const prior = this.progress.steps[stepId];
		this.progress.steps[stepId] = { visits: (prior?.visits ?? 0) + 1, first: prior?.first ?? now, last: now };
		delete this.progress.glimpsed[stepId];
	}

	private expose(line: { h: string; p: string; g: string }, kind: "seen" | "used") {
		const now = this.now();
		for (const word of wordsOf(line, VOCAB)) {
			const entry = this.progress.exposure[word] ?? { seen: 0, used: 0, last: now };
			if (kind === "seen") entry.seen++; else entry.used++;
			entry.last = now;
			this.progress.exposure[word] = entry;
			// Journey listening and speaking counts toward the one exposure map the reader and agent tools read.
			this.store.recordExposure(word, new Date(now));
		}
	}

	/** The 8–12 chunks a chain assumes before its first scene: its own lines' content words, in scene order. */
	private preteachCandidates(chainId: string): string[] {
		const chain = chainOf(chainId);
		if (!chain) return [];
		const known = this.knownSet();
		const out: string[] = [];
		const add = (line: { h: string; p: string; g: string }) => {
			for (const word of wordsOf(line, VOCAB)) {
				if (out.length >= 10 || known.has(word) || out.includes(word)) continue;
				const entry = VOCAB.get(word);
				if (!entry || [...word].length > 3) continue;
				out.push(word);
			}
		};
		for (const step of chain.steps) {
			for (const option of step.options) add(option.say);
			if (out.length >= 10) break;
		}
		if (out.length < 8) for (const step of chain.steps) for (const reply of step.hear) add(reply.say);
		return out.slice(0, 12);
	}

	private chainOpen(chainId: string): boolean {
		const chain = chainOf(chainId);
		if (!chain) throw new JourneyError(`Unknown chain ${chainId}`);
		if (!chain.after) return true;
		return (this.progress.chains[chain.after]?.completed ?? 0) > 0 || !!this.progress.preteach[chainId];
	}

	/** Introduce a chain's 8–12 pre-teach chunks as real cards (without spending the daily new allowance). */
	preteach(chainId: string) {
		const chain = chainOf(chainId);
		if (!chain) throw new JourneyError(`Unknown chain ${chainId}`);
		const chunks = this.preteachCandidates(chainId);
		const inputs = chunks.flatMap(hanzi => {
			const entry = VOCAB.get(hanzi);
			return entry ? [{ kind: "word" as const, hanzi, pinyin: entry.readings[0] ?? "", gloss: entry.g }] : [];
		});
		const result = inputs.length ? this.service.addItems(inputs, "user", { introduce: true }) : { added: [], skipped: [] };
		const done = [...new Set([...(this.progress.preteach[chainId]?.chunks ?? []), ...result.added.map(item => item.hanzi ?? "").filter(Boolean)])];
		this.progress.preteach[chainId] = { at: this.now(), chunks: done };
		this.store.save();
		return { chain: chainId, introduced: result.added.length, skipped: result.skipped, chunks: done };
	}

		// ---- commands -------------------------------------------------------------------------------

	start(chainId: string, mode: Mode): JourneyView {
		const chain = chainOf(chainId);
		if (!chain) throw new JourneyError(`Unknown chain ${chainId}`);
		if (mode !== "explore" && mode !== "challenge") throw new JourneyError("Unknown mode");
		if (!this.chainOpen(chainId)) throw new JourneyError(`Pre-teach ${this.preteachCandidates(chainId).length} chunks for “${chain.title}” first.`);
		const now = this.now();
		if (!this.progress.chains[chainId]) this.progress.chains[chainId] = { started: now, completed: 0, last: now };
		else this.progress.chains[chainId]!.last = now;
		this.progress.run = { chain: chainId, mode, path: [{ step: chain.start }], startedAt: now, updatedAt: now };
		this.touch(chain.start);
		this.expose(chain.steps.find(s => s.id === chain.start)!.say, "seen");
		this.store.save();
		return this.view();
	}

	/** Start (or restart) a run at an arbitrary step: the Today plan's "play this step in Challenge" door. */
	jump(chainId: string, stepId: string, mode: Mode): JourneyView {
		const chain = chainOf(chainId);
		if (!chain) throw new JourneyError(`Unknown chain ${chainId}`);
		if (!chain.steps.some(step => step.id === stepId)) throw new JourneyError(`Unknown step ${stepId} in ${chainId}`);
		if (mode !== "explore" && mode !== "challenge") throw new JourneyError("Unknown mode");
		// Today's plan pre-teaches this exact step through the new-item queue, so jumping into it is exempt from
		// the whole-chain pre-teach gate; walking a chain cold is not.
		const now = this.now();
		this.progress.run = { chain: chainId, mode, path: [{ step: stepId }], startedAt: now, updatedAt: now };
		this.progress.chains[chainId] = { started: this.progress.chains[chainId]?.started ?? now, completed: this.progress.chains[chainId]?.completed ?? 0, last: now };
		this.touch(stepId);
		this.expose(chain.steps.find(step => step.id === stepId)!.say, "seen");
		this.store.save();
		return this.view();
	}

	choose(optionId: string, how: "pick" | "say" | "challenge" | "type", score?: number, text?: string, intelligibility?: number): JourneyView {
		const { run, stepId } = this.currentStep();
		if (run.pending) throw new JourneyError("Finish the current exchange first.");
		const step = stepOf(stepId)!.step;
		const option = step.options.find(o => o.id === optionId);
		if (!option) throw new JourneyError(`Unknown option ${optionId}`);
		const allReplies = repliesFor(option, step.hear);
		// A Challenge answer was matched from text, so "they did not understand you" would contradict the result.
		const replies = allReplies;
		const sampled = sampleReplyWithIntelligibility(replies, option.id, this.rng, intelligibility);
		const pending: Pending = { option: optionId, how, sampled: sampled.id, ...(score !== undefined ? { score } : {}), ...(text ? { text } : {}), ...(intelligibility !== undefined ? { intelligibility } : {}) };
		run.pending = pending;
		run.path[run.path.length - 1]!.choice = { option: optionId, how, ...(score !== undefined ? { score } : {}), ...(text ? { text } : {}) };
		this.progress.chosen[stepId] = { ...(this.progress.chosen[stepId] ?? {}), [optionId]: (this.progress.chosen[stepId]?.[optionId] ?? 0) + 1 };
		for (const reply of replies) if (reply.next) this.progress.glimpsed[reply.next] = true;
		this.expose(option.say, "used");
		run.updatedAt = this.now();
		this.store.save();
		return this.view();
	}

	/** Challenge mode: match a typed or dictated answer against the options (and the listed mistakes). */
	answer(text: string, how: "type" | "say"): { view: JourneyView; check: ChallengeCheck } {
		const { run, stepId } = this.currentStep();
		if (run.pending) throw new JourneyError("Finish the current exchange first.");
		if (!text.trim()) throw new JourneyError("Say or type an answer first.");
		const step = stepOf(stepId)!.step;
		const result = matchAnswer(text, step.options, step.avoid);
		this.progress.challenge.attempts++;
		if (result.avoid) {
			this.progress.challenge.stumbled++;
			const confused = step.hear.find(r => r.kind === "confused") ?? step.hear.find(r => r.retry) ?? step.hear[0]!;
			run.pending = { text, how: "challenge", sampled: confused.id, avoid: result.avoid.id, verdict: "none" };
			run.path[run.path.length - 1]!.choice = { text, how: "challenge" };
			this.expose({ h: text, p: "", g: "" }, "used");
			run.updatedAt = this.now();
			this.store.save();
			return { view: this.view(), check: { others: result.others, avoid: result.avoid, verdict: "none" } };
		}
		if (result.option && result.verdict === "matched") {
			this.progress.challenge.matched++;
			return { view: this.choose(result.option.id, "challenge", result.option.score, text), check: { option: result.option, others: result.others, verdict: "matched" } };
		}
		if (result.verdict === "close" && result.option) {
			const choices = [result.option, ...result.others].flatMap(c => (step.options.some(o => o.id === c.id) ? [this.optionView(stepId, c.id, VOCAB)] : []));
			run.updatedAt = this.now();
			this.store.save(); // a close verdict is an attempt: keep it even if the app restarts here.
			return { view: this.view(), check: { option: result.option, others: result.others, choices, verdict: "close" } };
		}
		this.progress.challenge.stumbled++;
		const confused = step.hear.find(r => r.kind === "confused") ?? step.hear.find(r => r.retry) ?? step.hear[0]!;
		run.pending = { text, how: "challenge", sampled: confused.id, verdict: "none" };
		run.path[run.path.length - 1]!.choice = { text, how: "challenge" };
		this.expose({ h: text, p: "", g: "" }, "used");
		run.updatedAt = this.now();
		this.store.save();
		return { view: this.view(), check: { others: result.others, verdict: "none" } };
	}

	/** Say it: intelligibility sets the weight of the confused reply. Re-samples the pending outcome in either mode. */
	sayit(input: { score: number; tonesPass?: boolean; soundsPass?: boolean }): JourneyView {
		const { run, stepId } = this.currentStep();
		const pending = run.pending;
		if (!pending) throw new JourneyError("Say a line first.");
		const step = stepOf(stepId)!.step;
		const option = pending.option ? step.options.find(o => o.id === pending.option) : undefined;
		if (!option) throw new JourneyError("The chosen line is gone.");
		const intelligibility = Math.max(0, Math.min(1, input.score));
		pending.intelligibility = intelligibility;
		if (input.tonesPass !== undefined) pending.tonesPass = input.tonesPass;
		if (input.soundsPass !== undefined) pending.soundsPass = input.soundsPass;
		pending.sampled = sampleReplyWithIntelligibility(repliesFor(option, step.hear), option.id, this.rng, intelligibility).id;
		run.updatedAt = this.now();
		this.store.save();
		return this.view();
	}

	/** Switch the current run to Challenge without restarting the chain: options hide from this step on. */
	challengeFrom(): JourneyView {
		const run = this.run;
		run.mode = "challenge";
		run.pending = undefined;
		run.path[run.path.length - 1]!.choice = undefined;
		run.updatedAt = this.now();
		this.store.save();
		return this.view();
	}

	/** Explore mode: listen to a different weighted reply for the chosen option. */
	whatif(replyId: string): JourneyView {
		const { run, stepId } = this.currentStep();
		if (!run.pending?.option) throw new JourneyError("Choose a line first.");
		if (run.mode !== "explore") throw new JourneyError("What-ifs are for Explore mode.");
		const step = stepOf(stepId)!.step;
		const option = step.options.find(o => o.id === run.pending!.option);
		if (!option) throw new JourneyError("The chosen option is gone.");
		if (!repliesFor(option, step.hear).some(r => r.id === replyId)) throw new JourneyError("That reply does not belong to this line.");
		run.pending.sampled = replyId;
		run.updatedAt = this.now();
		this.store.save();
		return this.view();
	}

	/** Commit the sampled reply: retry the step, move to the next step, or end the chain. */
	next(): JourneyView {
		const { run, stepId } = this.currentStep();
		const pending = run.pending;
		if (!pending) throw new JourneyError("Nothing to continue from.");
		const step = stepOf(stepId)!.step;
		run.updatedAt = this.now();
		if (!pending.option) { run.pending = undefined; this.store.save(); return this.view(); }
		const option = step.options.find(o => o.id === pending.option);
		if (!option) throw new JourneyError("The chosen option is gone.");
		const reply = repliesFor(option, step.hear).find(r => r.id === pending.sampled);
		if (!reply) throw new JourneyError("The sampled reply is gone.");
		this.progress.heard[stepId] = { ...(this.progress.heard[stepId] ?? {}), [reply.id]: (this.progress.heard[stepId]?.[reply.id] ?? 0) + 1 };
		if (reply.slow) this.expose(reply.slow, "seen"); else this.expose(reply.say, "seen");
		run.pending = undefined;
		if (reply.retry) { this.store.save(); return this.view(); }
		if (reply.end) {
			run.ending = { reply: reply.id, step: stepId, ending: reply.end };
			this.progress.endings[`${stepId}/${reply.id}`] = { count: (this.progress.endings[`${stepId}/${reply.id}`]?.count ?? 0) + 1, last: this.now() };
			this.progress.chains[run.chain] = { started: this.progress.chains[run.chain]?.started ?? this.now(), completed: (this.progress.chains[run.chain]?.completed ?? 0) + 1, last: this.now() };
			// A chain ending suggests one thing to do with a real person this week; a replay must not reset it.
			const missionId = `mission-${run.chain}`;
			if (!this.store.state.missions.some(mission => mission.id === missionId)) {
				this.store.addMission(missionForChain(run.chain, stepOf(stepId)?.chain.title ?? run.chain));
			}
			this.store.save();
			return this.view();
		}
		if (reply.next) {
			run.path.push({ step: reply.next, heard: { reply: reply.id, from: stepId } });
			run.path[run.path.length - 1]!.choice = undefined;
			const nextStep = stepOf(reply.next);
			if (!nextStep) throw new JourneyError("The reply points at a missing step.");
			this.touch(reply.next);
			this.expose(nextStep.step.say, "seen");
		}
		this.store.save();
		return this.view();
	}

	/** Explore mode: return to an earlier step in this run. */
	rewind(index: number): JourneyView {
		const run = this.run;
		if (run.mode !== "explore") throw new JourneyError("Rewind is for Explore mode.");
		if (!Number.isInteger(index) || index < 0 || index >= run.path.length) throw new JourneyError("No such step in this run.");
		run.path = run.path.slice(0, index + 1);
		run.path[run.path.length - 1]!.choice = undefined;
		run.pending = undefined;
		run.ending = undefined;
		run.updatedAt = this.now();
		this.store.save();
		return this.view();
	}

	reset(): JourneyView {
		if (this.progress.run) this.progress.run = null;
		this.store.save();
		return this.view();
	}

	/** Add one word or one whole line to review. One rule everywhere (Journey, Read, Converse): a mined item joins
	 * the new-item queue un-introduced, so it is taught by the normal allowance rather than exploding today's load.
	 * Punctuation is kept so TTS gets the question intonation. */
	mine(kind: "word" | "sentence", hanzi: string, pinyin: string, gloss: string) {
		const h = hanzi.trim().replace(/\s+/g, " ");
		const chars = [...h].filter(c => /[\u3400-\u9fff]/.test(c));
		if (!chars.length) throw new JourneyError("Nothing to add.");
		if (kind === "word" && chars.length > 12) throw new JourneyError("That is a sentence; add it as a sentence.");
		const result = this.service.addItems([{ kind, hanzi: h, pinyin, gloss }], "user", { introduce: false });
		const key = `${kind}:${h}`;
		this.progress.mined[key] = this.now();
		this.store.save();
		const counts = this.service.queue().counts;
		return { ...result, forecast: { newToday: counts.newToday, newLimit: counts.newLimit, remaining: Math.max(0, counts.newLimit - counts.newToday) } };
	}

	// ---- optional model check --------------------------------------------------------------------

	private async model(input: unknown): Promise<Model> {
		const m = input as Partial<Model> | undefined;
		if (!m || typeof m.provider !== "string" || typeof m.id !== "string") throw new JourneyError("Choose a model first.");
		const catalog = await this.host.inference.catalog();
		if (!catalog.models.some(x => x.provider === m.provider && x.id === m.id)) throw new JourneyError("That model is not available in your configured connections.");
		return { provider: m.provider, id: m.id };
	}

	/** Runs only on an explicit click. The prompt includes the scene and every acceptable line, but not the answer key. */
	async check(text: string, modelInput: unknown): Promise<CoachReply> {
		const model = await this.model(modelInput);
		const { run, stepId } = this.currentStep();
		const step = stepOf(stepId)!.step;
		const lines = step.options.map(o => `- ${o.say.h} (${o.say.p}) — ${o.say.g} [${o.register}]`).join("\n");
		const prompt = [
			`Scene: ${step.scene}`,
			`Other person (${step.who}): ${step.say.h} — ${step.say.g}`,
			`Acceptable lines:\n${lines}`,
			`Learner's answer: ${text.trim() || "(empty)"}`,
			`Mode: ${run.mode}.`,
			"Judge only this answer and submit the result.",
		].join("\n");
		const requestId = (this.options.uuid ?? randomUUID)();
		const task = this.host.workers.start(COACH_WORKER_ID, { requestId, input: { step: stepId, text }, prompt, model, purpose: "user", maxTurns: 2, timeoutMs: 90_000 });
		const outcome = await this.host.workers.wait(task.id, this.options.signal);
		if (outcome.status !== "succeeded") throw new JourneyError(outcome.error?.message ?? "The model check did not finish.");
		// The host has already validated the worker result against COACH_SCHEMA; read it as a record for the
		// optional fields, and keep the verdict to the three known values regardless.
		const raw = (outcome.result ?? {}) as Record<string, unknown>;
		const verdict = raw.verdict === "natural" || raw.verdict === "awkward" ? raw.verdict : "understandable";
		const field = (key: string, max: number) => (typeof raw[key] === "string" ? (raw[key] as string).trim().slice(0, max) : "");
		const feedback = field("feedback", 400);
		const correction = field("correction", 200);
		const pinyin = field("pinyin", 400);
		return { verdict, feedback, ...(correction ? { correction } : {}), ...(pinyin ? { pinyin } : {}) };
	}
}
