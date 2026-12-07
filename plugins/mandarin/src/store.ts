/** Versioned plugin state under ctx.dataDirectory with atomic writes, lossless migrations,
 * unified evidence, confusion matrices and missions. Node-only. */
import * as fs from "node:fs";
import * as path from "node:path";
import { buildQueue, channelsFor, isKnown, localDate, masteryOf, newFsrs, retrievability, reviewCard } from "./srs.ts";
import { confusionPairKey, ratingForEvidence } from "./evidence.ts";
import { emptyJourney } from "./journey/types.ts";
import {
	DEFAULT_CHANNELS, DEFAULT_SETTINGS, SCHEMA_VERSION, VOICES, cardKey,
	type CardRecord, type Channel, type ChannelConfig, type ConfusionInput, type ConfusionKind, type ConfusionPair, type EvidenceEntry, type EvidenceInput, type EvidenceResult, type Item, type ItemKind, type ItemSummary, type Mission, type PersistedState, type QueueEntry, type Rating, type ReviewLogEntry, type Settings, type TodayCounts,
} from "./types.ts";

export class StoreError extends Error {}

const MAX_EVIDENCE = 5000;

export function emptyState(now: Date): PersistedState {
	return {
		schema: SCHEMA_VERSION, settings: { ...DEFAULT_SETTINGS, channels: { ...DEFAULT_CHANNELS } }, items: {}, cards: {}, daily: { date: localDate(now), introduced: 0 },
		datasets: {}, conversations: [], stories: [], exposure: {}, evidence: [], confusions: { pairs: {} }, study: {}, missions: [],
		definitions: [], journey: emptyJourney(), updatedAt: now.toISOString(),
	};
}

/** Validate and clamp settings input; unknown keys are ignored. */
export function sanitizeSettings(input: unknown, base: Settings): Settings {
	if (!input || typeof input !== "object") throw new StoreError("Settings must be an object");
	const s = input as Record<string, unknown>;
	const next: Settings = { ...base };
	if (s.voice !== undefined) {
		if (typeof s.voice !== "string" || !(VOICES as readonly string[]).includes(s.voice)) throw new StoreError(`Unknown voice: ${String(s.voice)}`);
		next.voice = s.voice;
	}
	if (s.rate !== undefined) {
		if (typeof s.rate !== "number" || !Number.isFinite(s.rate)) throw new StoreError("rate must be a number");
		next.rate = Math.round(Math.min(300, Math.max(80, s.rate)));
	}
	if (s.dailyNewLimit !== undefined) {
		if (typeof s.dailyNewLimit !== "number" || !Number.isFinite(s.dailyNewLimit)) throw new StoreError("dailyNewLimit must be a number");
		next.dailyNewLimit = Math.round(Math.min(100, Math.max(0, s.dailyNewLimit)));
	}
	if (s.maxReviews !== undefined) {
		if (typeof s.maxReviews !== "number" || !Number.isFinite(s.maxReviews)) throw new StoreError("maxReviews must be a number");
		next.maxReviews = Math.round(Math.min(500, Math.max(5, s.maxReviews)));
	}
	if (s.pinyinDisplay !== undefined) {
		if (s.pinyinDisplay !== "show" && s.pinyinDisplay !== "hide" && s.pinyinDisplay !== "tap") throw new StoreError("pinyinDisplay must be show, hide or tap");
		next.pinyinDisplay = s.pinyinDisplay;
	}
	if (s.autoPlay !== undefined) {
		if (typeof s.autoPlay !== "boolean") throw new StoreError("autoPlay must be boolean");
		next.autoPlay = s.autoPlay;
	}
	if (s.channels !== undefined) {
		if (!s.channels || typeof s.channels !== "object" || Array.isArray(s.channels)) throw new StoreError("channels must be an object");
		const channels: ChannelConfig = {};
		for (const [key, value] of Object.entries(s.channels as Record<string, unknown>)) {
			if (!(key in DEFAULT_CHANNELS)) throw new StoreError(`Unknown channel: ${key}`);
			if (typeof value !== "boolean") throw new StoreError(`channels.${key} must be boolean`);
			channels[key as Channel] = value;
		}
		next.channels = channels;
	}
	if (s.calibration !== undefined) {
		const c = s.calibration as { lowHz?: unknown; highHz?: unknown } | null;
		if (c === null) delete next.calibration;
		else if (c && typeof c.lowHz === "number" && typeof c.highHz === "number" && c.lowHz > 40 && c.highHz < 1000 && c.highHz > c.lowHz * 1.1) next.calibration = { lowHz: c.lowHz, highHz: c.highHz };
		else throw new StoreError("Invalid calibration range");
	}
	return next;
}

const readingsFromPinyin = (pinyin: string | undefined): string[] | undefined => {
	if (!pinyin) return undefined;
	const parts = pinyin.split(/\s*[\/|]\s*/).map(p => p.trim()).filter(Boolean);
	return parts.length > 1 ? parts : undefined;
};

/** Schema 1 shape: like today's state but with no fields added in schema 2 and a loose schema number. */
type LegacyState = Omit<Partial<PersistedState>, "schema" | "settings" | "items" | "cards"> & {
	schema: number;
	settings?: Partial<Settings>;
	items?: Record<string, Item>;
	cards?: Record<string, CardRecord>;
};

/** Schema 1 → 2, lossless: every item, card, setting, story, conversation and Journey byte is kept.
 * Adds channels, evidence, confusions, study, missions; splits multi-reading pinyin; backfills the last
 * rating of already-reviewed cards from reviews.jsonl (the only record of it in schema 1). */
function migrateV1(parsed: LegacyState, log: ReviewLogEntry[], now: Date): PersistedState {
	const base = emptyState(now);
	const settings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}), channels: { ...DEFAULT_CHANNELS, ...(parsed.settings?.channels ?? {}) } };
	const lastRatings = new Map<string, Rating>();
	for (const entry of log) lastRatings.set(cardKey(entry.itemId, entry.channel), entry.rating);
	const items: Record<string, Item> = {};
	for (const [id, item] of Object.entries(parsed.items ?? {})) {
		const readings = item.readings ?? readingsFromPinyin(item.pinyin);
		items[id] = { ...item, ...(readings ? { readings } : {}) };
	}
	const cards: Record<string, CardRecord> = {};
	for (const [key, card] of Object.entries(parsed.cards ?? {})) {
		const lastRating = card.lastRating ?? lastRatings.get(key) ?? (card.fsrs.reps > 0 ? 3 : undefined);
		cards[key] = { ...card, ...(lastRating !== undefined ? { lastRating } : {}) };
	}
	return {
		...base, ...parsed, schema: SCHEMA_VERSION, settings, items, cards,
		exposure: parsed.exposure ?? {}, evidence: parsed.evidence ?? [], confusions: parsed.confusions ?? { pairs: {} },
		study: parsed.study ?? {}, missions: parsed.missions ?? [], journey: { ...emptyJourney(), ...(parsed.journey ?? {}) },
		updatedAt: parsed.updatedAt ?? now.toISOString(),
	};
}

export class Store {
	readonly file: string;
	readonly logFile: string;
	state: PersistedState;
	constructor(readonly directory: string, private readonly clock: () => Date = () => new Date()) {
		fs.mkdirSync(directory, { recursive: true });
		this.file = path.join(directory, "state.json");
		this.logFile = path.join(directory, "reviews.jsonl");
		const loaded = this.load();
		this.state = loaded.state;
		if (loaded.migrated) this.save();
	}

	private load(): { state: PersistedState; migrated: boolean } {
		let raw: string;
		try { raw = fs.readFileSync(this.file, "utf8"); }
		catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { state: emptyState(this.clock()), migrated: false }; throw error; }
		let parsed: LegacyState;
		try { parsed = JSON.parse(raw) as LegacyState; }
		catch {
			const aside = `${this.file}.corrupt-${Date.now()}`;
			fs.renameSync(this.file, aside);
			console.error(`[mandarin] state.json unreadable; moved to ${aside}`);
			return { state: emptyState(this.clock()), migrated: false };
		}
		if (typeof parsed.schema !== "number") throw new StoreError("state.json has no schema version");
		if (parsed.schema > SCHEMA_VERSION) throw new StoreError(`state.json is schema ${parsed.schema}; this plugin understands ${SCHEMA_VERSION}. Update the plugin; refusing to overwrite.`);
		if (parsed.schema !== 1 && parsed.schema !== SCHEMA_VERSION) throw new StoreError(`state.json is schema ${parsed.schema}; this plugin understands ${SCHEMA_VERSION}.`);
		if (parsed.schema === 1) return { state: migrateV1(parsed, this.readLogFromDisk(), this.clock()), migrated: true };
		// Current schema: fill fields added by later releases without discarding anything.
		const current = parsed as unknown as PersistedState;
		return {
			state: {
				...emptyState(this.clock()), ...current,
				settings: { ...DEFAULT_SETTINGS, ...current.settings, channels: { ...DEFAULT_CHANNELS, ...(current.settings?.channels ?? {}) } },
				study: current.study ?? {}, evidence: current.evidence ?? [], confusions: current.confusions ?? { pairs: {} }, missions: current.missions ?? [],
				journey: { ...emptyJourney(), ...(current.journey ?? {}) },
			},
			migrated: false,
		};
	}

	private readLogFromDisk(): ReviewLogEntry[] {
		let text: string;
		try { text = fs.readFileSync(this.logFile, "utf8"); } catch { return []; }
		const out: ReviewLogEntry[] = [];
		for (const line of text.split("\n")) {
			if (!line) continue;
			try { out.push(JSON.parse(line) as ReviewLogEntry); } catch { /* skip partial line */ }
		}
		return out;
	}

	save(): void {
		this.state.updatedAt = this.clock().toISOString();
		const temp = `${this.file}.${process.pid}.tmp`;
		const fd = fs.openSync(temp, "w");
		try { fs.writeSync(fd, JSON.stringify(this.state)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
		fs.renameSync(temp, this.file);
	}

	get settings(): Settings { return this.state.settings; }
	updateSettings(patch: unknown): Settings {
		this.state.settings = sanitizeSettings(patch, this.state.settings);
		this.save();
		return this.state.settings;
	}

	private rollDaily(now: Date) {
		const today = localDate(now);
		if (this.state.daily.date !== today) this.state.daily = { date: today, introduced: 0 };
	}

	cardsOf(itemId: string): CardRecord[] {
		return Object.values(this.state.cards).filter(c => c.itemId === itemId);
	}
	allCards(): CardRecord[] { return Object.values(this.state.cards); }

	/** Store (or update) items without creating cards. Existing introduced items keep their `introducedAt`;
	 * an unintroduced item is refreshed by the new record (a conversation/reader addition may improve its
	 * provenance and gloss), while an introduced one keeps what the learner saw. */
	upsertItems(items: Item[]): void {
		for (const item of items) {
			const existing = this.state.items[item.id];
			const readings = item.readings ?? existing?.readings ?? readingsFromPinyin(item.pinyin);
			const next = { ...item, ...(readings ? { readings } : {}) };
			this.state.items[item.id] = existing
				? { ...existing, ...next, ...(existing.introducedAt ? { introducedAt: existing.introducedAt } : {}) }
				: next;
		}
		this.save();
	}

	/** Create cards for an item (one per enabled channel, due now). `countsToLimit` charges today's new-item allowance. */
	introduce(item: Item, countsToLimit: boolean): CardRecord[] {
		const now = this.clock();
		this.rollDaily(now);
		const stored = this.state.items[item.id] ?? item;
		if (stored.introducedAt) return this.cardsOf(item.id);
		const iso = now.toISOString();
		this.state.items[item.id] = { ...stored, introducedAt: iso };
		const created: CardRecord[] = [];
		for (const channel of channelsFor(stored, this.state.settings.channels)) {
			const record: CardRecord = { itemId: item.id, channel, fsrs: newFsrs(now), createdAt: iso };
			this.state.cards[cardKey(item.id, channel)] = record;
			created.push(record);
		}
		if (countsToLimit) this.state.daily.introduced++;
		this.save();
		return created;
	}

	private markStudied(itemId: string, channel: Channel, now: Date) {
		const date = localDate(now);
		const prior = this.state.study[itemId];
		const channels = prior?.date === date ? [...prior.channels] : [];
		if (!channels.includes(channel)) channels.push(channel);
		this.state.study[itemId] = { date, channels };
	}

	grade(itemId: string, channel: Channel, rating: Rating, detail?: ReviewLogEntry["detail"]): CardRecord {
		if (![1, 2, 3, 4].includes(rating)) throw new StoreError("rating must be 1-4");
		const key = cardKey(itemId, channel);
		const card = this.state.cards[key];
		if (!card) throw new StoreError(`No card for ${itemId} / ${channel}`);
		const now = this.clock();
		card.fsrs = reviewCard(card.fsrs, rating, now);
		card.lastRating = rating;
		this.markStudied(itemId, channel, now);
		const entry: ReviewLogEntry = { at: now.toISOString(), itemId, channel, rating, ...(detail ? { detail } : {}) };
		fs.appendFileSync(this.logFile, JSON.stringify(entry) + "\n");
		this.save();
		return card;
	}

	/** One exposure to a word in any modality. Not an FSRS signal. */
	recordExposure(hanzi: string, at: Date = this.clock()): number {
		const prior = this.state.exposure[hanzi];
		const count = (prior?.count ?? 0) + 1;
		this.state.exposure[hanzi] = { count, last: at.toISOString() };
		return count;
	}

	/** Record one piece of learner evidence. True retrieval updates FSRS; exposure only bumps the
	 * unified counter. The item must already exist in state (the service upserts catalog items first). */
	recordEvidence(input: EvidenceInput): EvidenceResult {
		const item = this.state.items[input.itemId];
		if (!item) return { ok: false, itemId: input.itemId, channel: input.channel, outcome: input.outcome, reason: "unknown-item" };
		const now = input.at ? new Date(input.at) : this.clock();
		if (!Number.isFinite(now.getTime())) return { ok: false, itemId: input.itemId, channel: input.channel, outcome: input.outcome, reason: "bad-time" };
		const at = now.toISOString();
		if (input.confusion) this.recordConfusion(input.confusion, now);
		if (input.outcome === "exposure") {
			const count = this.recordExposure(item.hanzi ?? item.id, now);
			this.state.evidence.push({ at, itemId: item.id, channel: input.channel, outcome: "exposure", ...(input.confidence !== undefined ? { confidence: input.confidence } : {}), source: input.source });
			this.trimEvidence();
			this.save();
			return { ok: true, itemId: item.id, channel: input.channel, outcome: "exposure", exposure: count };
		}
		const confidence = input.confidence === undefined ? 1 : Math.max(0, Math.min(1, input.confidence));
		const rating = ratingForEvidence(input.outcome, confidence)!;
		if (!item.introducedAt) this.introduce(item, false);
		let card = this.state.cards[cardKey(item.id, input.channel)];
		if (!card) {
			card = { itemId: item.id, channel: input.channel, fsrs: newFsrs(now), createdAt: at };
			this.state.cards[cardKey(item.id, input.channel)] = card;
		}
		card.fsrs = reviewCard(card.fsrs, rating, now);
		card.lastRating = rating;
		this.markStudied(item.id, input.channel, now);
		const logEntry: ReviewLogEntry = { at, itemId: item.id, channel: input.channel, rating, detail: { source: input.source, outcome: input.outcome } };
		fs.appendFileSync(this.logFile, JSON.stringify(logEntry) + "\n");
		this.state.evidence.push({ at, itemId: item.id, channel: input.channel, outcome: input.outcome, confidence, source: input.source, rating });
		this.trimEvidence();
		this.save();
		return { ok: true, itemId: item.id, channel: input.channel, outcome: input.outcome, rating, due: card.fsrs.due };
	}

	private trimEvidence() {
		if (this.state.evidence.length > MAX_EVIDENCE) this.state.evidence = this.state.evidence.slice(-MAX_EVIDENCE);
	}

	recordConfusion(input: ConfusionInput, now = this.clock()): ConfusionPair {
		const key = confusionPairKey(input);
		const prior = this.state.confusions.pairs[key];
		const pair: ConfusionPair = { kind: input.kind, expected: input.expected, heard: input.heard, n: (prior?.n ?? 0) + 1, last: now.toISOString() };
		this.state.confusions.pairs[key] = pair;
		this.save();
		return pair;
	}

	/** Most frequent confusions, strongest first. */
	topConfusions(kind?: ConfusionKind, limit = 5): ConfusionPair[] {
		return Object.values(this.state.confusions.pairs)
			.filter(p => !kind || p.kind === kind)
			.sort((a, b) => b.n - a.n || b.last.localeCompare(a.last))
			.slice(0, limit);
	}

	counts(candidates: number): TodayCounts {
		const now = this.clock();
		this.rollDaily(now);
		const due = this.allCards().filter(c => new Date(c.fsrs.due) <= now).length;
		const newLimit = this.state.settings.dailyNewLimit;
		return {
			due, newToday: this.state.daily.introduced, newLimit, newAvailable: candidates,
			introduced: Object.values(this.state.items).filter(i => i.introducedAt).length, totalItems: Object.keys(this.state.items).length,
		};
	}

	queue(newCandidates: Item[]): { entries: QueueEntry[]; counts: TodayCounts } {
		const now = this.clock();
		this.rollDaily(now);
		const remaining = Math.max(0, this.state.settings.dailyNewLimit - this.state.daily.introduced);
		const entries = buildQueue({
			cards: this.allCards(), now, maxReviews: this.state.settings.maxReviews, newCandidates, newRemaining: remaining,
			items: this.state.items, study: this.state.study, channels: this.state.settings.channels,
		});
		return { entries, counts: this.counts(newCandidates.length) };
	}

	/** Items that meet the strict "known" definition (see `isKnown`). */
	knownItems(kinds: ItemKind[] = ["word", "character"]): Item[] {
		const now = this.clock();
		return Object.values(this.state.items).filter(i => kinds.includes(i.kind) && i.introducedAt && isKnown(this.cardsOf(i.id), now, i.introducedAt));
	}

	summary(item: Item): ItemSummary {
		const now = this.clock();
		const cards = this.cardsOf(item.id);
		const reviewed = cards.filter(c => c.fsrs.reps > 0);
		const r = reviewed.length ? reviewed.reduce((s, c) => s + retrievability(c.fsrs, now), 0) / reviewed.length : undefined;
		return {
			id: item.id, kind: item.kind, hanzi: item.hanzi, pinyin: item.pinyin, gloss: item.gloss, level: item.level,
			mastery: masteryOf(item, cards), ...(r !== undefined ? { retrievability: Math.round(r * 100) / 100 } : {}),
			dueCount: cards.filter(c => new Date(c.fsrs.due) <= now).length, source: item.source,
		};
	}

	// ---- missions -------------------------------------------------------------------------------

	addMission(mission: Omit<Mission, "createdAt" | "status"> & { createdAt?: string }): Mission {
		const entry: Mission = { ...mission, createdAt: mission.createdAt ?? this.clock().toISOString(), status: "pending" };
		this.state.missions = [...this.state.missions.filter(m => m.id !== entry.id), entry].slice(-50);
		this.save();
		return entry;
	}

	pendingMission(): Mission | undefined {
		return this.state.missions.filter(m => m.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
	}

	completeMission(id: string): Mission | undefined {
		const mission = this.state.missions.find(m => m.id === id);
		if (!mission) return undefined;
		mission.status = "done";
		mission.doneAt = this.clock().toISOString();
		this.save();
		return mission;
	}

	/** Review log lines (most recent last), bounded for stats. */
	readLog(limit = 5000): ReviewLogEntry[] {
		let text: string;
		try { text = fs.readFileSync(this.logFile, "utf8"); } catch { return []; }
		const lines = text.split("\n").filter(Boolean).slice(-limit);
		const out: ReviewLogEntry[] = [];
		for (const line of lines) { try { out.push(JSON.parse(line) as ReviewLogEntry); } catch { /* skip partial line */ } }
		return out;
	}
}
