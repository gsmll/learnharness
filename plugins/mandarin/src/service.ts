/** Backend-independent application service: items, review queue, lookup, known words. */
import strokesStarter from "./data/strokes-starter.json";
import { etymologyNote, hskItems, starterCharInfo, starterComponentGloss, starterItems, type CedictEntry, type CharInfo } from "./catalog.ts";
import type { Datasets } from "./datasets.ts";
import { markedToNumbered, stripTone } from "./pinyin.ts";
import { curriculumCandidates } from "./plan.ts";
import { channelsFor, masteryOf } from "./srs.ts";
import type { Store } from "./store.ts";
import {
	ITEM_KINDS, type Channel, type ConfusionInput, type ConfusionPair, type EvidenceInput, type EvidenceResult, type Item, type ItemKind, type ItemSource, type ItemSummary, type Mastery, type QueueEntry, type Rating, type TodayCounts,
} from "./types.ts";

export class ServiceError extends Error {}

const STARTER_STROKES = strokesStarter as unknown as Record<string, unknown>;
const MAX_ADD = 30;
const clip = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

export interface NewItemInput { kind: ItemKind; hanzi?: string; pinyin?: string; gloss: string; note?: string; pattern?: string; pos?: string; examples?: { h: string; p: string; g: string }[] }

export interface LibraryListQuery { kind?: ItemKind; mastery?: Mastery; q?: string; limit?: number; offset?: number }
export interface LookupResult { source: "cedict" | "starter" | "none"; entries: { hanzi: string; traditional?: string; pinyin: string; definitions: string[]; level?: number; inLibrary?: ItemSummary }[] }

export class MandarinService {
	private catalogCache: { items: Item[]; map: Map<string, Item>; hskLoaded: boolean } | null = null;
	constructor(readonly store: Store, readonly datasets: Datasets, private readonly clock: () => Date = () => new Date()) {}

	// ---- catalog ----------------------------------------------------------------------------
	private catalog() {
		const hskInstalled = !!this.datasets.meta("hsk3");
		if (this.catalogCache && this.catalogCache.hskLoaded === hskInstalled) return this.catalogCache;
		const now = this.clock().toISOString();
		const items = starterItems(now);
		const exclude = new Set(items.filter(i => i.hanzi).map(i => i.hanzi!));
		const hsk = this.datasets.hsk();
		if (hsk) {
			let rank = items.length;
			for (const level of [...hsk.keys()].sort((a, b) => a - b)) {
				const more = hskItems(level, hsk.get(level)!, exclude, rank, now);
				for (const item of more) { exclude.add(item.hanzi!); items.push(item); }
				rank += more.length;
			}
		}
		this.catalogCache = { items, map: new Map(items.map(i => [i.id, i])), hskLoaded: hskInstalled };
		return this.catalogCache;
	}
	invalidateCatalog() { this.catalogCache = null; }

	/** Clock used by the service (injected in tests). */
	now(): Date { return this.clock(); }
	/** The bundled-plus-datasets catalog, in teaching order. */
	catalogItems(): Item[] { return this.catalog().items; }

	getItem(id: string): Item | undefined { return this.store.state.items[id] ?? this.catalog().map.get(id); }
	requireItem(id: string): Item {
		const item = this.getItem(id);
		if (!item) throw new ServiceError(`Unknown item: ${id}`);
		return item;
	}

	/** Unintroduced items in teaching order: teacher/user additions first, then the tone/sandhi/contrast
	 * foundation, then the resequenced everyday curriculum interleaved with the next Journey step's chunks. */
	newCandidates(limit = 50): Item[] {
		return curriculumCandidates(this, limit);
	}

	// ---- review ---------------------------------------------------------------------------------
	queue(): { entries: QueueEntry[]; counts: TodayCounts } {
		return this.store.queue(this.newCandidates(Math.max(this.store.settings.dailyNewLimit + 5, 10)));
	}

	private vocabCache: { cedict: boolean; hsk: boolean; words: Set<string> } | null = null;
	/** Predicate for "is this a dictionary word", used to segment Chinese text: catalog words plus CC-CEDICT when installed. */
	vocabulary(): (word: string) => boolean {
		const cedictOn = !!this.datasets.meta("cedict"), hskOn = !!this.datasets.meta("hsk3");
		if (!this.vocabCache || this.vocabCache.cedict !== cedictOn || this.vocabCache.hsk !== hskOn) {
			const words = new Set<string>();
			for (const item of this.catalog().items) if (item.hanzi) words.add(item.hanzi);
			for (const item of Object.values(this.store.state.items)) if (item.hanzi) words.add(item.hanzi);
			for (const e of this.datasets.cedict() ?? []) if ([...e.simplified].length <= 6) words.add(e.simplified);
			this.vocabCache = { cedict: cedictOn, hsk: hskOn, words };
		}
		return word => this.vocabCache!.words.has(word) || !!this.store.state.items[`word:${word}`];
	}
	/** Segmentation dictionary in use: the full CC-CEDICT when downloaded, otherwise the starter/catalog words. */
	segmenterKind(): "cedict" | "starter" { return this.datasets.meta("cedict") ? "cedict" : "starter"; }

	private cedictIndex: { source: CedictEntry[]; map: Map<string, CedictEntry> } | null = null;
	private cedictEntry(word: string): CedictEntry | undefined {
		const source = this.datasets.cedict();
		if (!source) return undefined;
		if (this.cedictIndex?.source !== source) {
			const map = new Map<string, CedictEntry>();
			for (const e of source) {
				const prior = map.get(e.simplified);
				// Prefer a common reading over a surname or variant entry.
				if (!prior || (/^(surname|variant of|old variant)/.test(prior.definitions[0] ?? "") && !/^(surname|variant of|old variant)/.test(e.definitions[0] ?? ""))) map.set(e.simplified, e);
			}
			this.cedictIndex = { source, map };
		}
		return this.cedictIndex.map.get(word);
	}
	/** Reading and gloss for a word from the learner's items, the catalog or CC-CEDICT; multi-character words fall back to per-character readings. */
	wordInfo(word: string): { hanzi: string; pinyin: string; gloss: string; item?: ItemSummary } | null {
		const item = this.getItem(`word:${word}`) ?? this.getItem(`char:${word}`);
		const entry = this.cedictEntry(word);
		if (item?.pinyin || entry) {
			return { hanzi: word, pinyin: item?.pinyin ?? entry!.pinyin, gloss: item?.gloss ?? entry!.definitions.slice(0, 3).join("; "), ...(item ? { item: this.summary(item) } : {}) };
		}
		const chars = [...word];
		if (chars.length > 1) {
			const parts = chars.map(c => this.wordInfo(c));
			if (parts.every(p => p?.pinyin)) return { hanzi: word, pinyin: parts.map(p => p!.pinyin).join(""), gloss: parts.map(p => `${p!.hanzi} ${p!.gloss.split(";")[0]}`).join(" + ") };
		}
		return item ? { hanzi: word, pinyin: item.pinyin ?? "", gloss: item.gloss, item: this.summary(item) } : null;
	}

	/** Words usable in graded text, with mastery and reading exposure. A learner with fewer than `minimum` reviewed words gets the first starter words (flagged). */
	readerKnown(minimum = 40): { words: { hanzi: string; mastery: Mastery; exposures: number }[]; supplemented: boolean } {
		const words = new Map<string, Mastery>(this.knownWords().map(w => [w.hanzi, w.mastery]));
		let supplemented = false;
		for (const item of this.catalog().items) {
			if (words.size >= minimum) break;
			if (item.kind === "word" && item.hanzi && !words.has(item.hanzi)) { words.set(item.hanzi, "new"); supplemented = true; }
		}
		return { words: [...words].map(([hanzi, mastery]) => ({ hanzi, mastery, exposures: this.store.state.exposure[hanzi]?.count ?? 0 })), supplemented };
	}

	introduce(itemId: string, opts: { countsToLimit?: boolean } = {}) {
		const item = this.requireItem(itemId);
		const cards = this.store.introduce(item, opts.countsToLimit ?? true);
		return { item: this.getItem(itemId)!, cards: cards.map(c => ({ itemId: c.itemId, channel: c.channel, due: c.fsrs.due, isNew: c.fsrs.reps === 0 })) };
	}
	grade(itemId: string, channel: Channel, rating: Rating, detail?: Record<string, number | string>) {
		const card = this.store.grade(itemId, channel, rating, detail);
		return { itemId, channel, due: card.fsrs.due, state: card.fsrs.state, stability: card.fsrs.stability, reps: card.fsrs.reps, lapses: card.fsrs.lapses };
	}

	/** One evidence event from any tab. Catalog items are upserted first so evidence works before an item
	 * has ever been introduced; unknown ids come back as `ok: false` rather than throwing. */
	recordEvidence(event: EvidenceInput): EvidenceResult {
		const item = this.getItem(event.itemId);
		if (!item) return { ok: false, itemId: event.itemId, channel: event.channel, outcome: event.outcome, reason: "unknown-item" };
		if (!this.store.state.items[item.id]) this.store.upsertItems([item]);
		return this.store.recordEvidence(event);
	}

	recordConfusion(input: ConfusionInput): ConfusionPair {
		return this.store.recordConfusion(input);
	}

	confusions(kind?: ConfusionInput["kind"], limit = 5): ConfusionPair[] {
		return this.store.topConfusions(kind, limit);
	}

	// ---- library --------------------------------------------------------------------------------
	summary(item: Item): ItemSummary { return this.store.summary(item); }
	list(query: LibraryListQuery = {}): { items: ItemSummary[]; total: number } {
		const limit = Math.min(200, Math.max(1, query.limit ?? 50)), offset = Math.max(0, query.offset ?? 0);
		const q = query.q?.trim().toLowerCase();
		const seen = new Set<string>();
		const pool: Item[] = [];
		for (const item of [...Object.values(this.store.state.items), ...this.catalog().items]) {
			if (seen.has(item.id)) continue;
			seen.add(item.id);
			pool.push(this.store.state.items[item.id] ?? item);
		}
		const matches: ItemSummary[] = [];
		for (const item of pool) {
			if (query.kind && item.kind !== query.kind) continue;
			if (q && ![item.hanzi, item.pinyin, item.gloss, item.id].some(v => v?.toLowerCase().includes(q))) continue;
			const summary = this.summary(item);
			if (query.mastery && summary.mastery !== query.mastery) continue;
			matches.push(summary);
		}
		return { items: matches.slice(offset, offset + limit), total: matches.length };
	}
	detail(itemId: string) {
		const item = this.requireItem(itemId);
		const cards = this.store.cardsOf(itemId).map(c => ({ channel: c.channel, due: c.fsrs.due, state: c.fsrs.state, stability: c.fsrs.stability, difficulty: c.fsrs.difficulty, reps: c.fsrs.reps, lapses: c.fsrs.lapses }));
		return { item, summary: this.summary(item), cards, channels: channelsFor(item) };
	}

	/** Validated insert for items from teachers, conversations or the user. */
	addItems(inputs: NewItemInput[], source: ItemSource, opts: { introduce?: boolean } = {}): { added: ItemSummary[]; skipped: string[] } {
		if (!Array.isArray(inputs)) throw new ServiceError("items must be an array");
		if (inputs.length > MAX_ADD) throw new ServiceError(`At most ${MAX_ADD} items per call`);
		const now = this.clock().toISOString();
		const added: Item[] = [], skipped: string[] = [];
		for (const raw of inputs) {
			const kind = raw?.kind;
			if (!ITEM_KINDS.includes(kind)) { skipped.push(`unknown kind ${String(kind)}`); continue; }
			const hanzi = clip(raw.hanzi, 80), pinyin = clip(raw.pinyin, 120), gloss = clip(raw.gloss, 240);
			if (!gloss || (kind !== "grammar" && kind !== "syllable" && !hanzi) || (kind === "syllable" && !pinyin) || (kind === "grammar" && !clip(raw.pattern, 160))) { skipped.push(hanzi || pinyin || gloss || "(empty)"); continue; }
			const key = kind === "syllable" ? stripTone(pinyin).base : kind === "grammar" ? clip(raw.pattern, 160) : hanzi;
			const id = `${kind}:${key}`;
			const examples = Array.isArray(raw.examples) ? raw.examples.slice(0, 4).map(e => ({ h: clip(e?.h, 120), p: clip(e?.p, 200), g: clip(e?.g, 200) })).filter(e => e.h) : undefined;
			const existing = this.getItem(id);
			if (existing?.introducedAt) { skipped.push(`${id} (already in your deck)`); continue; }
			// An item already queued (mined from a story or conversation) is not queued twice; a catalog-only
			// item has no state record yet and may take the new provenance and gloss.
			if (this.store.state.items[id] && opts.introduce !== true) { skipped.push(`${id} (already queued)`); continue; }
			const readings = pinyin ? pinyin.split(/\s*[\/|]\s*/).map(part => part.trim()).filter(Boolean) : [];
			added.push({
				id, kind, ...(hanzi ? { hanzi } : {}), ...(pinyin ? { pinyin } : {}), ...(readings.length > 1 ? { readings } : {}), gloss, ...(raw.note ? { note: clip(raw.note, 600) } : {}),
				...(raw.pattern ? { pattern: clip(raw.pattern, 160) } : {}), ...(raw.pos ? { pos: clip(raw.pos, 20) } : {}), ...(examples?.length ? { examples } : {}),
				source, createdAt: now, rank: existing?.rank,
			});
		}
		this.store.upsertItems(added);
		for (const item of added) if (opts.introduce) this.store.introduce(item, false);
		return { added: added.map(i => this.summary(this.getItem(i.id)!)), skipped };
	}

	// ---- known words ----------------------------------------------------------------------------
	knownWords(): { hanzi: string; pinyin?: string; gloss: string; mastery: Mastery; kind: ItemKind }[] {
		return this.store.knownItems(["word", "character"]).map(i => ({ hanzi: i.hanzi!, pinyin: i.pinyin, gloss: i.gloss, mastery: masteryOf(i, this.store.cardsOf(i.id)), kind: i.kind }));
	}
	/** Strict known set for grading text (Journey options, readers): no assumptions, no starter supplement. */
	knownForGrading(): string[] {
		return this.store.knownItems(["word", "character"]).map(i => i.hanzi!);
	}
	/** Words the learner can be addressed with; a beginner with almost nothing reviewed gets the first starter words. */
	knownForConversation(minimum = 15): { words: string[]; supplemented: boolean } {
		const words = new Set(this.knownWords().map(w => w.hanzi));
		let supplemented = false;
		if (words.size < minimum) {
			for (const item of this.catalog().items) {
				if (words.size >= minimum) break;
				if (item.kind === "word" && item.hanzi && !words.has(item.hanzi)) { words.add(item.hanzi); supplemented = true; }
			}
		}
		return { words: [...words], supplemented };
	}

	// ---- characters ---------------------------------------------------------------------------
	charInfo(char: string): (CharInfo & { componentGlosses: Record<string, string>; hasStrokes: boolean; etymologyNote?: string; words: ItemSummary[]; item?: ItemSummary }) | null {
		const [c] = [...char];
		if (!c) throw new ServiceError("char is required");
		const mmh = this.datasets.mmh();
		const info = mmh?.get(c) ?? starterCharInfo(c);
		if (!info) return null;
		const componentGlosses: Record<string, string> = {};
		for (const part of info.parts) {
			const gloss = starterComponentGloss(part) ?? mmh?.get(part)?.definition;
			if (gloss) componentGlosses[part] = gloss.split(";")[0]!.trim();
		}
		const words = this.list({ q: c, limit: 200 }).items.filter(i => i.kind === "word" && i.hanzi?.includes(c)).slice(0, 30);
		const item = this.getItem(`char:${c}`) ?? this.getItem(`word:${c}`);
		return { ...info, componentGlosses, hasStrokes: this.strokeData(c) !== null, ...(etymologyNote(info.etymology) ? { etymologyNote: etymologyNote(info.etymology) } : {}), words, ...(item ? { item: this.summary(item) } : {}) };
	}
	strokeData(char: string): unknown | null {
		const [c] = [...char];
		if (!c) return null;
		return this.datasets.downloadedStrokes(c) ?? STARTER_STROKES[c] ?? null;
	}

	// ---- dictionary lookup -----------------------------------------------------------------------
	lookup(query: string, limit = 12): LookupResult {
		const q = query.trim();
		if (!q) return { source: "none", entries: [] };
		const library = (hanzi: string) => { const item = this.getItem(`word:${hanzi}`); return item ? this.summary(item) : undefined; };
		const cedict = this.datasets.cedict();
		if (cedict) {
			const lower = q.toLowerCase();
			const numbered = /[a-zü]/i.test(q) ? markedToNumbered(q) : "";
			const exact: CedictEntry[] = [], contain: CedictEntry[] = [], pinyinHits: CedictEntry[] = [], english: CedictEntry[] = [];
			for (const e of cedict) {
				if (e.simplified === q || e.traditional === q) exact.push(e);
				else if (/[\u3400-\u9fff]/.test(q)) { if (e.simplified.includes(q) && contain.length < limit) contain.push(e); }
				else {
					const en = numbered && e.numbered.toLowerCase().replace(/u:/g, "v") === numbered.replace(/5/g, "5");
					const toneless = e.numbered.toLowerCase().replace(/[1-5]/g, "").replace(/u:/g, "v") === lower.replace(/\s+/g, " ").replace(/[1-5]/g, "").replace(/ü/g, "v");
					if (en || toneless) { if (pinyinHits.length < limit) pinyinHits.push(e); }
					else if (english.length < 400 && e.definitions.some(d => d.toLowerCase().includes(lower))) english.push(e);
				}
			}
			// English matches: whole-definition equality first, then shorter words (the likeliest headwords).
			const rankEnglish = (e: CedictEntry) => (e.definitions.some(d => d.toLowerCase() === lower || d.toLowerCase() === `to ${lower}`) ? 0 : 1000) + [...e.simplified].length;
			english.sort((a, b) => rankEnglish(a) - rankEnglish(b));
			const merged = [...exact, ...pinyinHits, ...contain, ...english].slice(0, limit);
			return { source: "cedict", entries: merged.map(e => ({ hanzi: e.simplified, ...(e.traditional !== e.simplified ? { traditional: e.traditional } : {}), pinyin: e.pinyin, definitions: e.definitions.slice(0, 6), inLibrary: library(e.simplified) })) };
		}
		const lower = q.toLowerCase();
		const hits = this.catalog().items.filter(i => i.kind === "word" && (i.hanzi === q || i.hanzi?.includes(q) || i.gloss.toLowerCase().includes(lower) || stripTone(i.pinyin ?? "").base.replace(/\s/g, "") === lower.replace(/\s/g, "")));
		return { source: hits.length ? "starter" : "none", entries: hits.slice(0, limit).map(i => ({ hanzi: i.hanzi!, pinyin: i.pinyin ?? "", definitions: [i.gloss], level: i.level, inLibrary: library(i.hanzi!) })) };
	}

	// ---- stats ----------------------------------------------------------------------------------
	stats() {
		const log = this.store.readLog();
		const now = this.clock();
		const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
		const recent = log.filter(e => new Date(e.at) >= new Date(now.getTime() - 30 * 86400000));
		const items = Object.values(this.store.state.items).filter(i => i.introducedAt);
		const byMastery: Record<Mastery, number> = { new: 0, learning: 0, known: 0, mature: 0 };
		for (const item of items) byMastery[masteryOf(item, this.store.cardsOf(item.id))]++;
		return {
			reviewsToday: log.filter(e => new Date(e.at) >= dayStart).length,
			retention30d: recent.length ? Math.round((100 * recent.filter(e => e.rating > 1).length) / recent.length) : null,
			byMastery, introduced: items.length, cards: this.store.allCards().length, catalogSize: this.catalog().items.length,
		};
	}
}
