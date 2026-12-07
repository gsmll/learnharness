/** Versioned plugin state under ctx.dataDirectory with atomic writes. Node-only. */
import * as fs from "node:fs";
import * as path from "node:path";
import { buildQueue, channelsFor, isKnown, localDate, masteryOf, newFsrs, retrievability, reviewCard } from "./srs.ts";
import { emptyJourney } from "./journey/types.ts";
import {
	DEFAULT_SETTINGS, SCHEMA_VERSION, VOICES, cardKey,
	type CardRecord, type Channel, type Item, type ItemKind, type ItemSummary, type PersistedState, type QueueEntry, type Rating, type ReviewLogEntry, type Settings, type TodayCounts,
} from "./types.ts";

export class StoreError extends Error {}

export function emptyState(now: Date): PersistedState {
	return {
		schema: SCHEMA_VERSION, settings: { ...DEFAULT_SETTINGS }, items: {}, cards: {}, daily: { date: localDate(now), introduced: 0 },
		datasets: {}, conversations: [], stories: [], exposure: {}, definitions: [], journey: emptyJourney(), updatedAt: now.toISOString(),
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
	if (s.calibration !== undefined) {
		const c = s.calibration as { lowHz?: unknown; highHz?: unknown } | null;
		if (c === null) delete next.calibration;
		else if (c && typeof c.lowHz === "number" && typeof c.highHz === "number" && c.lowHz > 40 && c.highHz < 1000 && c.highHz > c.lowHz * 1.1) next.calibration = { lowHz: c.lowHz, highHz: c.highHz };
		else throw new StoreError("Invalid calibration range");
	}
	return next;
}

export class Store {
	readonly file: string;
	readonly logFile: string;
	state: PersistedState;
	constructor(readonly directory: string, private readonly clock: () => Date = () => new Date()) {
		fs.mkdirSync(directory, { recursive: true });
		this.file = path.join(directory, "state.json");
		this.logFile = path.join(directory, "reviews.jsonl");
		this.state = this.load();
	}

	private load(): PersistedState {
		let raw: string;
		try { raw = fs.readFileSync(this.file, "utf8"); }
		catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState(this.clock()); throw error; }
		let parsed: PersistedState;
		try { parsed = JSON.parse(raw) as PersistedState; }
		catch {
			const aside = `${this.file}.corrupt-${Date.now()}`;
			fs.renameSync(this.file, aside);
			console.error(`[mandarin] state.json unreadable; moved to ${aside}`);
			return emptyState(this.clock());
		}
		if (typeof parsed.schema !== "number") throw new StoreError("state.json has no schema version");
		if (parsed.schema > SCHEMA_VERSION) throw new StoreError(`state.json is schema ${parsed.schema}; this plugin understands ${SCHEMA_VERSION}. Update the plugin; refusing to overwrite.`);
		return { ...emptyState(this.clock()), ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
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

	/** Store (or update) items without creating cards. Existing introduced items keep their `introducedAt`. */
	upsertItems(items: Item[]): void {
		for (const item of items) {
			const existing = this.state.items[item.id];
			this.state.items[item.id] = existing ? { ...item, ...existing, ...(item.source === "teacher" || item.source === "user" ? { note: item.note ?? existing.note } : {}) } : item;
		}
		this.save();
	}

	/** Create cards for an item (one per channel, due now). `countsToLimit` charges today's new-item allowance. */
	introduce(item: Item, countsToLimit: boolean): CardRecord[] {
		const now = this.clock();
		this.rollDaily(now);
		const stored = this.state.items[item.id] ?? item;
		if (stored.introducedAt) return this.cardsOf(item.id);
		const iso = now.toISOString();
		this.state.items[item.id] = { ...stored, introducedAt: iso };
		const created: CardRecord[] = [];
		for (const channel of channelsFor(stored)) {
			const record: CardRecord = { itemId: item.id, channel, fsrs: newFsrs(now), createdAt: iso };
			this.state.cards[cardKey(item.id, channel)] = record;
			created.push(record);
		}
		if (countsToLimit) this.state.daily.introduced++;
		this.save();
		return created;
	}

	grade(itemId: string, channel: Channel, rating: Rating, detail?: ReviewLogEntry["detail"]): CardRecord {
		if (![1, 2, 3, 4].includes(rating)) throw new StoreError("rating must be 1-4");
		const key = cardKey(itemId, channel);
		const card = this.state.cards[key];
		if (!card) throw new StoreError(`No card for ${itemId} / ${channel}`);
		const now = this.clock();
		card.fsrs = reviewCard(card.fsrs, rating, now);
		const entry: ReviewLogEntry = { at: now.toISOString(), itemId, channel, rating, ...(detail ? { detail } : {}) };
		fs.appendFileSync(this.logFile, JSON.stringify(entry) + "\n");
		this.save();
		return card;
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
		const entries = buildQueue({ cards: this.allCards(), now, maxReviews: this.state.settings.maxReviews, newCandidates, newRemaining: remaining });
		return { entries, counts: this.counts(newCandidates.length) };
	}

	/** Items the learner has been introduced to and answered at least once on a comprehension channel. */
	knownItems(kinds: ItemKind[] = ["word", "character"]): Item[] {
		return Object.values(this.state.items).filter(i => kinds.includes(i.kind) && i.introducedAt && isKnown(this.cardsOf(i.id)));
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
