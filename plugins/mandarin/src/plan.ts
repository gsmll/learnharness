/** Daily plan, Journey pre-teach candidates, scene cards and chunk resolution.
 *
 * New items are not a fixed list any more: the first days are the tone/sandhi/contrast foundation,
 * then the resequenced everyday curriculum interleaved with chunks from the next Journey step, so the
 * scene you are about to play is pre-taught. `plan.today` is the one call the Today view needs. */
import { CHAINS, VOCAB, chainOf, stepOf } from "./journey/index.ts";
import { wordsOf } from "./journey/core.ts";
import type { Chain, JourneyState, Line, Step } from "./journey/types.ts";
import { localDate } from "./srs.ts";
import type { MandarinService } from "./service.ts";
import type {
	ConfusionPair, Item, ItemKind, Mission, QueueEntry, SceneCard, SceneOption, TodayCounts,
} from "./types.ts";

export interface PlanNewChunk { id: string; hanzi?: string; pinyin?: string; gloss: string; kind: ItemKind; readings?: string[] }
export interface PlanStepOption { id: string; h: string; p: string; g: string; gloss: string; register?: string }
export interface PlanStep {
	chain: string;
	step: string;
	title: string;
	scene: string;
	who: string;
	say: { h: string; p: string; g: string };
	options: PlanStepOption[];
	itemId: string;
}
export interface PlanWarmup {
	drill: "tone" | "minimal-tone" | "contrast";
	label: string;
	detail: string;
	pair?: { kind: "tone" | "initial" | "final"; expected: string; heard: string };
}
export interface PlanItem {
	kind: "review" | "new" | "challenge" | "tone" | "mission";
	id: string;
	label: string;
	detail: string;
	count?: number;
	journey?: { chain: string; step: string };
	missionId?: string;
}
export interface Plan {
	date: string;
	counts: TodayCounts;
	items: PlanItem[];
	queue: QueueEntry[];
	nextStep?: PlanStep;
	newChunks: PlanNewChunk[];
	toneWarmup: PlanWarmup;
	mission?: Mission;
}

export interface ChunkItem { id: string; hanzi?: string; pinyin?: string; gloss: string; kind: ItemKind; introduced: boolean; readings?: string[] }
export interface ChunkResolution { items: ChunkItem[]; created: string[]; unmatched: string[] }

const firstUnvisited = (chain: Chain, journey: JourneyState): Step => chain.steps.find(step => !journey.steps[step.id]) ?? chain.steps[0]!;

/** The step the learner should meet next: the live run, else the chain they are on, else the next chain
 * whose lead-in is complete. */
export function nextJourneyStep(journey: JourneyState): { chain: Chain; step: Step } | undefined {
	if (journey.run && !journey.run.ending) {
		const chain = chainOf(journey.run.chain);
		const found = stepOf(journey.run.path[journey.run.path.length - 1]?.step ?? "");
		if (chain && found) return { chain, step: found.step };
	}
	// A finished run is not a place to stand: its ending has been recorded, so pick the lead-in chain
	// (or the chain after it) rather than replaying the step that just ended.
	const finishedChain = journey.run?.ending ? chainOf(journey.run.chain) : undefined;
	const started = Object.entries(journey.chains).sort((a, b) => b[1].last.localeCompare(a[1].last));
	for (const [id, record] of started) {
		const chain = chainOf(id);
		if (!chain) continue;
		if (record.completed === 0) return { chain, step: firstUnvisited(chain, journey) };
		const lead = CHAINS.find(candidate => candidate.after === id && !journey.chains[candidate.id]);
		if (lead) return { chain: lead, step: firstUnvisited(lead, journey) };
	}
	if (finishedChain) {
		const lead = CHAINS.find(candidate => candidate.after === finishedChain.id && !journey.chains[candidate.id]);
		if (lead) return { chain: lead, step: firstUnvisited(lead, journey) };
	}
	const fresh = CHAINS.find(chain => !journey.chains[chain.id]) ?? CHAINS[0]!;
	return { chain: fresh, step: firstUnvisited(fresh, journey) };
}

/** Every distinct word in a step's options, opening line, listed mistakes and replies, in that order. */
export function stepChunks(step: Step): string[] {
	const seen = new Set<string>();
	const add = (line: Line) => { for (const word of wordsOf(line, VOCAB)) seen.add(word); };
	for (const option of step.options) add(option.say);
	add(step.say);
	for (const avoid of step.avoid) add(avoid.say);
	for (const reply of step.hear) add(reply.say);
	return [...seen];
}

const LINE_INDEX: Map<string, Line> = (() => {
	const index = new Map<string, Line>();
	const add = (line: Line) => { if (!index.has(line.h)) index.set(line.h, line); };
	for (const chain of CHAINS) for (const step of chain.steps) {
		add(step.say);
		for (const option of step.options) add(option.say);
		for (const avoid of step.avoid) add(avoid.say);
		for (const reply of step.hear) { add(reply.say); if (reply.slow) add(reply.slow); }
	}
	return index;
})();

/** Words from the next Journey step that the learner has not met, as un-introduced items. Existing
 * catalog items are reused; missing words are created from the Journey lexicon (source: seed). */
export function journeyCandidates(service: MandarinService, limit = 20): Item[] {
	const next = nextJourneyStep(service.store.state.journey);
	if (!next) return [];
	const now = service.now().toISOString();
	const out: Item[] = [];
	const created: Item[] = [];
	for (const chunk of stepChunks(next.step)) {
		const existing = service.getItem(`word:${chunk}`) ?? service.getItem(`char:${chunk}`);
		if (existing) {
			if (!existing.introducedAt) out.push(existing);
		} else {
			const entry = VOCAB.get(chunk);
			const info = service.wordInfo(chunk);
			const pinyin = entry?.readings[0] ?? info?.pinyin ?? "";
			const gloss = entry?.g ?? info?.gloss ?? "";
			if (!pinyin || !gloss) continue;
			const readings = entry?.readings.length && entry.readings.length > 1 ? entry.readings : undefined;
			created.push({
				id: `word:${chunk}`, kind: "word", hanzi: chunk, pinyin, ...(readings ? { readings } : {}), gloss,
				level: entry?.lvl ?? 1, source: "seed", createdAt: now,
			});
		}
		if (out.length + created.length >= limit) break;
	}
	if (created.length) service.store.upsertItems(created);
	return [...out, ...created];
}

/** Teacher/user additions first, then the tone/sandhi/contrast foundation, then the resequenced
 * everyday curriculum interleaved with the next Journey step's chunks. */
export function curriculumCandidates(service: MandarinService, limit = 50): Item[] {
	const stateItems = Object.values(service.store.state.items);
	const catalog = service.catalogItems();
	const byId = new Map<string, Item>();
	for (const item of catalog) byId.set(item.id, item);
	for (const item of stateItems) byId.set(item.id, item);
	const pool = [...byId.values()].filter(item => !item.introducedAt);
	const added = pool.filter(item => item.source === "teacher" || item.source === "user" || item.source === "conversation" || item.source === "reader").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
	const foundation = pool.filter(item => item.pos === "foundation").sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
	const journey = journeyCandidates(service, limit).filter(item => !item.introducedAt);
	const chosenJourney = new Set(journey.map(item => item.id));
	const chosenFoundation = new Set(foundation.map(item => item.id));
	const chosenAdded = new Set(added.map(item => item.id));
	const core = pool
		.filter(item => !chosenJourney.has(item.id) && !chosenFoundation.has(item.id) && !chosenAdded.has(item.id))
		.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.createdAt.localeCompare(b.createdAt));
	// Words, patterns and sentences carry the curriculum. Characters and components are derived from the
	// words, so they get roughly one slot a day instead of one for every word and eating the allowance.
	const primary = core.filter(item => item.kind !== "character" && item.kind !== "component");
	const derived = core.filter(item => item.kind === "character" || item.kind === "component");
	const interleaved: Item[] = [];
	const max = Math.max(primary.length, journey.length);
	let derivedIndex = 0;
	for (let index = 0; index < max; index++) {
		if (journey[index]) interleaved.push(journey[index]!);
		if (primary[index]) interleaved.push(primary[index]!);
		if (index % 4 === 3 && derived[derivedIndex]) interleaved.push(derived[derivedIndex++]!);
	}
	while (derivedIndex < derived.length) interleaved.push(derived[derivedIndex++]!);
	const seen = new Set<string>();
	const out: Item[] = [];
	for (const item of [...added, ...foundation, ...interleaved]) {
		if (seen.has(item.id)) continue;
		seen.add(item.id);
		out.push(item);
		if (out.length >= limit) break;
	}
	return out;
}

export function sceneCardFor(chain: Chain, step: Step): SceneCard {
	const options: SceneOption[] = step.options.map(option => ({
		id: option.id, h: option.say.h, p: option.say.p, g: option.say.g, register: option.register,
		why: option.why, ...(option.grammar ? { grammar: option.grammar } : {}),
	}));
	return {
		chain: chain.id, step: step.id, title: step.title, scene: step.scene, who: step.who,
		say: { h: step.say.h, p: step.say.p, g: step.say.g }, options,
	};
}

/** Create (once) the respond-channel sentence item for a Journey step. */
export function ensureSceneItem(service: MandarinService, chainId: string, stepId: string): Item | undefined {
	const found = stepOf(stepId);
	if (!found || found.chain.id !== chainId) return undefined;
	const id = `sentence:scene:${stepId}`;
	const existing = service.store.state.items[id] ?? service.getItem(id);
	if (existing) return existing;
	const scene = sceneCardFor(found.chain, found.step);
	const item: Item = {
		id, kind: "sentence", hanzi: scene.say.h, pinyin: scene.say.p,
		gloss: `Respond: ${scene.scene}`,
		note: `${scene.who} says “${scene.say.h}”. Any of these works: ${scene.options.map(o => o.h).join(" / ")}.`,
		scene, source: "seed", createdAt: service.now().toISOString(),
	};
	service.store.upsertItems([item]);
	return service.store.state.items[id] ?? item;
}

const sentenceLike = (chunk: string): boolean => /[\p{P}]/u.test(chunk) || (!VOCAB.has(chunk) && LINE_INDEX.has(chunk)) || [...chunk].length > 4;

function chunkPinyin(service: MandarinService, hanzi: string): { pinyin: string; gloss: string; readings?: string[] } {
	const entry = VOCAB.get(hanzi);
	if (entry) return { pinyin: entry.readings[0]!, gloss: entry.g, ...(entry.readings.length > 1 ? { readings: entry.readings } : {}) };
	const info = service.wordInfo(hanzi);
	return { pinyin: info?.pinyin ?? "", gloss: info?.gloss ?? "" };
}

/** Resolve Journey lines and words to item ids. Missing items are created un-introduced (they enter
 * the new-item pool; this does not spend today's allowance) and are idempotent. Whole lines become
 * sentence items with the `respond` production channel; words become word items. */
export function resolveChunks(service: MandarinService, chunks: string[]): ChunkResolution {
	const result: ChunkResolution = { items: [], created: [], unmatched: [] };
	const now = service.now().toISOString();
	const created: Item[] = [];
	const byId = new Map<string, ChunkItem>();
	const order: string[] = [];
	const remember = (entry: ChunkItem) => {
		if (!byId.has(entry.id)) { byId.set(entry.id, entry); order.push(entry.id); }
	};
	for (const raw of chunks.slice(0, 60)) {
		const hanzi = String(raw ?? "").trim();
		if (!hanzi) continue;
		const sentence = sentenceLike(hanzi);
		const id = `${sentence ? "sentence" : "word"}:${hanzi}`;
		const existing = service.store.state.items[id] ?? service.getItem(id);
		if (existing) {
			remember({
				id: existing.id, ...(existing.hanzi ? { hanzi: existing.hanzi } : {}), ...(existing.pinyin ? { pinyin: existing.pinyin } : {}),
				gloss: existing.gloss, kind: existing.kind, introduced: !!existing.introducedAt, ...(existing.readings ? { readings: existing.readings } : {}),
			});
			continue;
		}
		if (sentence) {
			const line = LINE_INDEX.get(hanzi);
			const bare = hanzi.replace(/[\p{P}\s]/gu, "");
			const word = line ? undefined : VOCAB.get(bare);
			const info = line ? { pinyin: line.p, gloss: line.g } : word ? { pinyin: word.readings[0]!, gloss: word.g } : { pinyin: "", gloss: "" };
			if (!info.pinyin || !info.gloss) { result.unmatched.push(hanzi); continue; }
			created.push({ id, kind: "sentence", hanzi, pinyin: info.pinyin, gloss: info.gloss, source: "seed", createdAt: now });
		} else {
			const info = chunkPinyin(service, hanzi);
			if (!info.pinyin || !info.gloss) { result.unmatched.push(hanzi); continue; }
			created.push({ id, kind: "word", hanzi, pinyin: info.pinyin, ...(info.readings ? { readings: info.readings } : {}), gloss: info.gloss, source: "seed", createdAt: now });
		}
	}
	if (created.length) service.store.upsertItems(created);
	for (const item of created) {
		result.created.push(item.id);
		remember({
			id: item.id, ...(item.hanzi ? { hanzi: item.hanzi } : {}), ...(item.pinyin ? { pinyin: item.pinyin } : {}),
			gloss: item.gloss, kind: item.kind, introduced: false, ...(item.readings ? { readings: item.readings } : {}),
		});
	}
	result.items = order.map(id => byId.get(id)!);
	return result;
}

export function toneWarmup(service: MandarinService): PlanWarmup {
	const top = service.store.topConfusions(undefined, 1)[0];
	if (top) return warmupFor(top);
	const primer: PlanWarmup = {
		drill: "tone", label: "Tone primer",
		detail: "Hear the four tones and the neutral tone once, then pick the tone you hear. Two minutes; this seeds your confusion matrix.",
	};
	return primer;
}

function warmupFor(pair: ConfusionPair): PlanWarmup {
	const times = pair.n === 1 ? "once" : `${pair.n} times`;
	if (pair.kind === "tone") {
		return {
			drill: "minimal-tone", label: `Tone ${pair.expected} vs ${pair.heard}`,
			detail: `You have confused tone ${pair.expected} with tone ${pair.heard} ${times}. Listen to minimal pairs and say each one back.`,
			pair: { kind: "tone", expected: pair.expected, heard: pair.heard },
		};
	}
	return {
		drill: "contrast", label: `${pair.expected} vs ${pair.heard}`,
		detail: `You have heard ${pair.expected} as ${pair.heard} ${times}. Isolate the contrast, then use it in a word you know.`,
		pair: { kind: pair.kind, expected: pair.expected, heard: pair.heard },
	};
}

/** The whole daily loop, in order: reviews due, new chunks (foundation first, then the next Journey
 * step pre-teach), play that step in Challenge, a tone warm-up from the confusion matrix, and a
 * pending real-world mission. */
export function planToday(service: MandarinService): Plan {
	const store = service.store;
	const now = service.now();
	const queue = service.queue();
	const queuedCards = queue.entries.filter(entry => entry.type === "card").length;
	const counts = { ...queue.counts, due: queuedCards };
	const remainingNew = Math.max(0, counts.newLimit - counts.newToday);
	const newItems = service.newCandidates(5).slice(0, remainingNew);
	const next = nextJourneyStep(store.state.journey);
	const scene = next ? ensureSceneItem(service, next.chain.id, next.step.id) : undefined;
	const warmup = toneWarmup(service);
	const mission = store.pendingMission();
	const newChunks: PlanNewChunk[] = newItems.map(item => ({
		id: item.id, ...(item.hanzi ? { hanzi: item.hanzi } : {}), ...(item.pinyin ? { pinyin: item.pinyin } : {}),
		gloss: item.gloss, kind: item.kind, ...(item.readings ? { readings: item.readings } : {}),
	}));
	const items: PlanItem[] = [
		{
			kind: "review", id: "review", label: "Reviews due",
			detail: counts.due === 0 ? "Nothing is due yet." : `${counts.due} card${counts.due === 1 ? "" : "s"} due, at most one channel per item each day.`,
			count: counts.due,
		},
		{
			kind: "new", id: "new", label: "New chunks",
			detail: newChunks.length
				? newChunks.map(item => item.hanzi ?? item.pinyin ?? item.gloss).join(" · ")
				: counts.newToday >= counts.newLimit ? "Today's new-item allowance is used." : "No new items are available.",
			count: newChunks.length,
		},
	];
	if (next && scene) {
		items.push({
			kind: "challenge", id: "challenge", label: `Play: ${next.step.title}`,
			detail: `${next.chain.title} · ${next.step.scene}`,
			journey: { chain: next.chain.id, step: next.step.id },
		});
	}
	items.push({ kind: "tone", id: "tone", label: warmup.label, detail: warmup.detail });
	if (mission) items.push({ kind: "mission", id: mission.id, label: mission.title, detail: mission.detail, missionId: mission.id });
	return {
		date: localDate(now), counts, items, queue: queue.entries,
		...(next && scene ? {
			nextStep: {
				chain: next.chain.id, step: next.step.id, title: next.step.title, scene: next.step.scene, who: next.step.who,
				say: { h: next.step.say.h, p: next.step.say.p, g: next.step.say.g },
				options: next.step.options.map(option => ({ id: option.id, h: option.say.h, p: option.say.p, g: option.say.g, gloss: option.say.g, register: option.register })),
				itemId: scene.id,
			},
		} : {}),
		newChunks, toneWarmup: warmup, ...(mission ? { mission } : {}),
	};
}
