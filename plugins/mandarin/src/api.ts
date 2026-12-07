/** Frontend-callable operations as a plain table, so they can be exercised without a host context. */
import { VOICE_NAMES, type Tts } from "./tts.ts";
import type { Datasets } from "./datasets.ts";
import type { MandarinService, NewItemInput } from "./service.ts";
import { parseConfusion, parseEvidenceInput } from "./evidence.ts";
import { ensureSceneItem, planToday, resolveChunks } from "./plan.ts";
import { ITEM_KINDS, CHANNELS, type Channel, type DatasetId, type ItemKind, type Mastery, type Rating } from "./types.ts";

export type Handler = (input: unknown) => unknown | Promise<unknown>;
export class InputError extends Error {}

export function object(input: unknown, what = "input"): Record<string, unknown> {
	if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError(`Expected ${what} object`);
	return input as Record<string, unknown>;
}
export function text(value: unknown, name: string, max = 500): string {
	if (typeof value !== "string" || !value.trim()) throw new InputError(`${name} is required`);
	if (value.length > max) throw new InputError(`${name} is too long`);
	return value;
}
const optionalInt = (value: unknown, min: number, max: number): number | undefined => (typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : undefined);

export interface ApiDeps {
	service: MandarinService;
	tts: Tts;
	datasets: Datasets;
	signal: AbortSignal;
	emit: (topic: string, data?: unknown) => void;
	/** Operations contributed by other modules (conversations, etc.). */
	extra?: Record<string, Handler>;
}

export function buildApi(deps: ApiDeps): Record<string, Handler> {
	const { service, tts, datasets } = deps;
	const store = service.store;
	const api: Record<string, Handler> = {
		async state() {
			return {
				settings: store.settings, voices: Object.keys(VOICE_NAMES), installedVoices: await tts.installedVoices(), ttsAvailable: tts.available,
				datasets: datasets.status(), stats: service.stats(), schema: store.state.schema,
			};
		},
		"settings.set"(input) { return store.updateSettings(object(input)); },

		async tts(input) {
			const v = object(input);
			return tts.speak({ text: text(v.text, "text", 2000), voice: typeof v.voice === "string" ? v.voice : undefined, rate: optionalInt(v.rate, 80, 300) }, { voice: store.settings.voice, rate: store.settings.rate });
		},

		"review.queue"() { return service.queue(); },
		"review.introduce"(input) { return service.introduce(text(object(input).itemId, "itemId", 300)); },
		"review.grade"(input) {
			const v = object(input);
			const channel = v.channel as Channel, rating = v.rating as Rating;
			if (!CHANNELS.includes(channel)) throw new InputError("Unknown channel");
			const detail = v.detail && typeof v.detail === "object" ? Object.fromEntries(Object.entries(v.detail as Record<string, unknown>).filter(([, x]) => typeof x === "number" || typeof x === "string").slice(0, 10) as [string, number | string][]) : undefined;
			return service.grade(text(v.itemId, "itemId", 300), channel, rating, detail);
		},
		"item.get"(input) { return service.detail(text(object(input).itemId, "itemId", 300)); },
		"items.list"(input) {
			const v = object(input ?? {});
			const kind = v.kind as ItemKind | undefined;
			if (kind !== undefined && !ITEM_KINDS.includes(kind)) throw new InputError("Unknown kind");
			return service.list({ kind, mastery: v.mastery as Mastery | undefined, q: typeof v.q === "string" ? v.q : undefined, limit: optionalInt(v.limit, 1, 200), offset: optionalInt(v.offset, 0, 1e6) });
		},
		"items.add"(input) {
			const v = object(input);
			return service.addItems(v.items as NewItemInput[], "user", { introduce: v.introduce === true });
		},
		"known.words"() { return service.knownWords(); },

		"plan.today"() { return planToday(service); },

		"evidence.record"(input) {
			const event = parseEvidenceInput(object(input));
			return service.recordEvidence(event);
		},
		"confusions.record"(input) {
			const v = object(input);
			const confusion = parseConfusion(v);
			if (!confusion) throw new InputError("confusion is required");
			return service.recordConfusion(confusion);
		},
		"confusions.list"(input) {
			const v = object(input ?? {});
			const kind = v.kind === "tone" || v.kind === "initial" || v.kind === "final" ? v.kind : undefined;
			return service.confusions(kind, optionalInt(v.limit, 1, 50));
		},
		"items.forChunks"(input) {
			const v = object(input);
			if (!Array.isArray(v.chunks) || v.chunks.some(chunk => typeof chunk !== "string")) throw new InputError("chunks must be an array of strings");
			return resolveChunks(service, v.chunks as string[]);
		},
		"items.sceneCard"(input) {
			const v = object(input);
			const chain = text(v.chain, "chain", 80), step = text(v.step, "step", 120);
			const item = ensureSceneItem(service, chain, step);
			if (!item?.scene) throw new InputError("No such Journey step");
			return { itemId: item.id, scene: item.scene };
		},
		"items.introduceScene"(input) {
			const v = object(input);
			const chain = text(v.chain, "chain", 80), step = text(v.step, "step", 120);
			const item = ensureSceneItem(service, chain, step);
			if (!item?.scene) throw new InputError("No such Journey step");
			const cards = store.introduce(item, false);
			return { itemId: item.id, cards: cards.map(card => ({ itemId: card.itemId, channel: card.channel, due: card.fsrs.due, isNew: card.fsrs.reps === 0 })) };
		},
		"missions.add"(input) {
			const v = object(input);
			return store.addMission({ id: text(v.id, "id", 120), title: text(v.title, "title", 200), detail: typeof v.detail === "string" ? v.detail.slice(0, 1000) : "", ...(typeof v.chain === "string" ? { chain: v.chain.slice(0, 80) } : {}) });
		},
		"missions.pending"() { return store.pendingMission() ?? null; },
		"missions.complete"(input) { return store.completeMission(text(object(input).id, "id", 120)) ?? null; },

		"char.info"(input) { return service.charInfo(text(object(input).char, "char", 8)); },
		"char.strokes"(input) { return service.strokeData(text(object(input).char, "char", 8)); },
		lookup(input) { const v = object(input); return service.lookup(text(v.q, "q", 80), optionalInt(v.limit, 1, 50)); },

		"calibration.set"(input) {
			const v = object(input);
			return store.updateSettings({ calibration: v.range === null ? null : v.range });
		},

		"datasets.status"() { return datasets.status(); },
		async "datasets.download"(input) {
			const id = text(object(input).id, "id", 40) as DatasetId;
			const status = await datasets.download(id, deps.signal);
			service.invalidateCatalog();
			deps.emit("datasets-changed", { id });
			return status;
		},
		...deps.extra,
	};
	return api;
}
