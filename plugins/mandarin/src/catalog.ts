/** Item catalog: bundled starter set plus optional downloaded datasets. Pure data transforms. */
import starterData from "./data/starter.json";
import { componentGloss, componentInfo, componentNote, isStrokePart } from "./components.ts";
import { numberedToMarked } from "./pinyin.ts";
import type { Example, Item } from "./types.ts";

export interface CharEtymology { type: string; hint?: string; phonetic?: string; semantic?: string }
export interface CharInfo {
	char: string;
	pinyin: string[];
	definition: string;
	radical: string;
	/** Ideographic description sequence, e.g. ⿰亻尔. */
	decomposition: string;
	parts: string[];
	etymology: CharEtymology | null;
	source: "starter" | "mmh";
}

interface StarterShape {
	words: { h: string; p: string; g: string; pos: string; rank: number; r?: string[] }[];
	grammar: { id: string; name: string; pattern: string; note: string; examples: [string, string, string][] }[];
	sentences: { h: string; p: string; g: string }[];
	syllables: string[];
	chars: Record<string, { p: string[]; def: string; radical: string; decomp: string; parts: string[]; etym: CharEtymology | null }>;
	components: Record<string, { gloss: string; count: number }>;
	/** Explicit teaching order produced by scripts/gen-starter.ts. */
	schedule?: { k: "foundation" | "word" | "grammar" | "sentence" | "syllable"; key: string }[];
	foundation?: { id: string; kind: "syllable" | "sentence"; hanzi?: string; pinyin: string; gloss: string; note?: string; examples?: [string, string, string][] }[];
}
const starter = starterData as unknown as StarterShape;

const IDS = /[⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻？]/;
export const idsLeaves = (decomposition: string): string[] => [...decomposition].filter(c => !IDS.test(c));

export function etymologyNote(e: CharEtymology | null): string | undefined {
	if (!e) return undefined;
	const bits: string[] = [];
	if (e.hint) bits.push(e.hint);
	if (e.type === "pictophonetic" && (e.semantic || e.phonetic)) bits.push(`Semantic part ${e.semantic ?? "?"}, phonetic part ${e.phonetic ?? "?"}.`);
	else if (e.type) bits.push(`(${e.type})`);
	return bits.join(" ") || undefined;
}

export const starterCharInfo = (char: string): CharInfo | null => {
	const c = starter.chars[char];
	return c ? { char, pinyin: c.p, definition: c.def, radical: c.radical, decomposition: c.decomp, parts: c.parts, etymology: c.etym, source: "starter" } : null;
};
/** Real component gloss from the curated table first; the bundled Make Me a Hanzi fallback only covers
 * components the table does not know. Strokes never return a gloss. */
export const starterComponentGloss = (part: string): string | undefined => {
	const curated = componentGloss(part);
	if (curated) return curated;
	if (isStrokePart(part)) return undefined;
	return starter.components[part]?.gloss;
};

/** Teaching-ordered starter catalog. The order comes from the explicit schedule generated in
 * scripts/starter-content.mjs: tones and sandhi first, then everyday chunks, with verbs early. A bound
 * character becomes its own item right after the first word that uses it; a curated component precedes
 * the first character that uses it. Strokes are never items. */
export function starterItems(now: string): Item[] {
	const items: Item[] = [];
	const seen = new Set<string>();
	const wordSet = new Set(starter.words.map(w => w.h));
	const words = new Map(starter.words.map(w => [w.h, w]));
	const grammar = new Map(starter.grammar.map(g => [g.id, g]));
	const sentences = new Map(starter.sentences.map(s => [s.h, s]));
	const foundation = new Map((starter.foundation ?? []).map(f => [f.id, f]));
	const syllables = new Set(starter.syllables);
	let rank = 0;
	const push = (item: Omit<Item, "createdAt" | "rank" | "source"> & { source?: Item["source"] }) => {
		if (seen.has(item.id)) return;
		seen.add(item.id);
		items.push({ ...item, source: item.source ?? "seed", rank: rank++, createdAt: now });
	};
	const pushComponentsOf = (char: string) => {
		for (const part of starter.chars[char]?.parts ?? []) {
			const info = componentInfo(part);
			if (!info || !info.teach || info.kind === "stroke") continue;
			// Standalone characters are taught as character/word items; only bound forms are components.
			if (wordSet.has(part) || starter.chars[part]) continue;
			push({ id: `component:${part}`, kind: "component", hanzi: part, gloss: componentGloss(part) ?? info.meaning, note: componentNote(part) });
		}
	};
	const pushWord = (w: StarterShape["words"][number]) => {
		if ([...w.h].length === 1) pushComponentsOf(w.h);
		push({ id: `word:${w.h}`, kind: "word", hanzi: w.h, pinyin: w.p, gloss: w.g, pos: w.pos, level: 1, ...(w.r?.length ? { readings: w.r } : {}) });
		for (const char of [...w.h]) {
			if (wordSet.has(char)) continue;
			const info = starter.chars[char];
			if (!info) continue;
			pushComponentsOf(char);
			push({
				id: `char:${char}`, kind: "character", hanzi: char, pinyin: info.p.join(" / "),
				...(info.p.length > 1 ? { readings: info.p } : {}),
				gloss: info.def || "(bound character)", note: etymologyNote(info.etym), level: 1,
			});
		}
	};
	const pushFoundation = (id: string) => {
		const f = foundation.get(id);
		if (!f) return;
		const examples: Example[] | undefined = f.examples?.map(([h, p, g]) => ({ h, p, g }));
		const base = { gloss: f.gloss, pos: "foundation", ...(f.note ? { note: f.note } : {}), ...(examples?.length ? { examples } : {}), ...(f.hanzi ? { hanzi: f.hanzi } : {}) };
		if (f.kind === "sentence" && f.hanzi) push({ ...base, id: `sentence:${f.hanzi}`, kind: "sentence", hanzi: f.hanzi, pinyin: f.pinyin });
		else push({ ...base, id: `syllable:${f.id}`, kind: "syllable", pinyin: f.pinyin });
	};

	if (starter.schedule?.length) {
		for (const entry of starter.schedule) {
			if (entry.k === "foundation") pushFoundation(entry.key);
			else if (entry.k === "word") { const w = words.get(entry.key); if (w) pushWord(w); }
			else if (entry.k === "grammar") { const g = grammar.get(entry.key); if (g) pushGrammar(push, g); }
			else if (entry.k === "sentence") { const s = sentences.get(entry.key); if (s) push({ id: `sentence:${s.h}`, kind: "sentence", hanzi: s.h, pinyin: s.p, gloss: s.g }); }
			else if (entry.k === "syllable" && syllables.has(entry.key)) push({ id: `syllable:${entry.key}`, kind: "syllable", pinyin: entry.key, gloss: `Sound: ${entry.key} (tones 1–4)` });
		}
		return items;
	}

	// Legacy data without a schedule: the previous mechanical interleave, still with curated components.
	let syllable = 0, grammarIndex = 0, sentence = 0;
	starter.words.forEach((w, index) => {
		pushWord(w);
		if (index % 5 === 4 && syllable < starter.syllables.length) {
			const base = starter.syllables[syllable++]!;
			push({ id: `syllable:${base}`, kind: "syllable", pinyin: base, gloss: `Sound: ${base} (tones 1–4)` });
		}
		if (index % 9 === 8 && grammarIndex < starter.grammar.length) pushGrammar(push, starter.grammar[grammarIndex++]!);
		if (index >= 20 && index % 6 === 0 && sentence < starter.sentences.length) {
			const s = starter.sentences[sentence++]!;
			push({ id: `sentence:${s.h}`, kind: "sentence", hanzi: s.h, pinyin: s.p, gloss: s.g });
		}
	});
	while (syllable < starter.syllables.length) { const base = starter.syllables[syllable++]!; push({ id: `syllable:${base}`, kind: "syllable", pinyin: base, gloss: `Sound: ${base} (tones 1–4)` }); }
	while (grammarIndex < starter.grammar.length) pushGrammar(push, starter.grammar[grammarIndex++]!);
	while (sentence < starter.sentences.length) { const s = starter.sentences[sentence++]!; push({ id: `sentence:${s.h}`, kind: "sentence", hanzi: s.h, pinyin: s.p, gloss: s.g }); }
	return items;
}

function pushGrammar(push: (item: Omit<Item, "createdAt" | "rank" | "source">) => void, g: StarterShape["grammar"][number]) {
	const examples: Example[] = g.examples.map(([h, p, gl]) => ({ h, p, g: gl }));
	push({ id: `grammar:${g.id}`, kind: "grammar", gloss: g.name, pattern: g.pattern, note: g.note, examples });
}

export interface HskEntry {
	s: string; q: number; p?: string[];
	f?: { i: { y: string }; m: string[] }[];
}
const SKIP_FORM = /^(surname|variant of|old variant|used in|abbr\.|see |also written|erhua variant|CL:)/i;

/** Convert one HSK 3.0 level list (complete-hsk-vocabulary "exclusive/new/N.min.json") to items,
 * skipping hanzi already in `exclude`. The first non-surname/variant reading is used. */
export function hskItems(level: number, entries: HskEntry[], exclude: Set<string>, rankStart: number, now: string): Item[] {
	const sorted = [...entries].sort((a, b) => a.q - b.q);
	const items: Item[] = [];
	for (const entry of sorted) {
		if (exclude.has(entry.s)) continue;
		const form = (entry.f ?? []).find(f => f.m?.length && !SKIP_FORM.test(f.m[0]!)) ?? entry.f?.[0];
		if (!form) continue;
		const pinyin = form.i.y;
		const gloss = form.m.filter(m => !SKIP_FORM.test(m)).slice(0, 3).join("; ").slice(0, 160);
		if (!gloss) continue;
		items.push({
			id: `word:${entry.s}`, kind: "word", hanzi: entry.s, pinyin, gloss, level,
			pos: entry.p?.[0], rank: rankStart + items.length, source: "hsk", createdAt: now,
		});
	}
	return items;
}

// ---- dictionary parsers (downloaded datasets) -------------------------------------------------

export interface CedictEntry { traditional: string; simplified: string; pinyin: string; numbered: string; definitions: string[] }

export function parseCedict(text: string): CedictEntry[] {
	const entries: CedictEntry[] = [];
	for (const line of text.split("\n")) {
		if (!line || line.startsWith("#")) continue;
		const m = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/\s*$/.exec(line);
		if (!m) continue;
		entries.push({ traditional: m[1]!, simplified: m[2]!, numbered: m[3]!, pinyin: numberedToMarked(m[3]!), definitions: m[4]!.split("/") });
	}
	return entries;
}

export function parseMmh(text: string): Map<string, CharInfo> {
	const map = new Map<string, CharInfo>();
	for (const line of text.split("\n")) {
		if (!line.trim()) continue;
		try {
			const e = JSON.parse(line) as { character: string; definition?: string; pinyin?: string[]; decomposition?: string; etymology?: CharEtymology; radical?: string };
			map.set(e.character, {
				char: e.character, pinyin: e.pinyin ?? [], definition: e.definition ?? "", radical: e.radical ?? "",
				decomposition: e.decomposition ?? "", parts: idsLeaves(e.decomposition ?? ""), etymology: e.etymology ?? null, source: "mmh",
			});
		} catch { /* skip malformed line */ }
	}
	return map;
}

/** Minimal ustar reader for the hanzi-writer-data npm tarball (already gunzipped). Yields [name, bytes]. */
export function* readTar(buffer: Buffer): Generator<[string, Buffer]> {
	let offset = 0;
	while (offset + 512 <= buffer.length) {
		const header = buffer.subarray(offset, offset + 512);
		if (header.every(b => b === 0)) return;
		const text = (from: number, length: number) => header.toString("utf8", from, from + length).replace(/\0.*$/s, "");
		const name = (text(345, 155) ? text(345, 155) + "/" : "") + text(0, 100);
		const size = parseInt(text(124, 12).trim() || "0", 8);
		const type = text(156, 1) || "0";
		offset += 512;
		if ((type === "0" || type === "") && Number.isFinite(size)) yield [name, buffer.subarray(offset, offset + size)];
		offset += Math.ceil(size / 512) * 512;
	}
}
