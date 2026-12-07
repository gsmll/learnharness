/** Build-time generator for the bundled starter data. Network access happens here only,
 * never in the shipped plugin. Re-run with `npm run gen:starter`; output is committed.
 *
 * Inputs (cached under .cache/):
 *  - Make Me a Hanzi dictionary.txt (LGPL-3.0-or-later): decompositions, etymology, readings
 *  - hanzi-writer-data@2.0.1 per-character JSON via jsDelivr (Arphic Public License)
 *  - CC-CEDICT (CC BY-SA 4.0): used only to cross-check the hand-authored pinyin
 *  - complete-hsk-vocabulary (MIT; HSK 3.0 lists): frequency ranks for exemplar choice
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { CORE_SYLLABLES, FOUNDATION, GRAMMAR, GRAMMAR_AFTER, READINGS, SENTENCES, SENTENCE_AFTER, SYLLABLE_EVERY, SYLLABLE_START, WORDS } from "./starter-content.mjs";
import { COMPONENTS } from "../src/components.ts";
import { SYLLABLES, applyTone, isValidSyllable, numberedToMarked, splitPinyin, stripTone, type Tone } from "../src/pinyin.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cache = path.join(root, ".cache");
fs.mkdirSync(cache, { recursive: true });

async function cached(name: string, url: string): Promise<Buffer> {
	const file = path.join(cache, name);
	if (fs.existsSync(file)) return fs.readFileSync(file);
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	const data = Buffer.from(await response.arrayBuffer());
	fs.writeFileSync(file, data);
	return data;
}

const MMH = "https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt";
const CEDICT = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz";
const HSK = (n: number) => `https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/7ac65bf1a6387d35f1ade478906172a19311c7f9/wordlists/exclusive/new/${n}.min.json`;
const STROKES = (c: string) => `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(c)}.json`;

interface Mmh { character: string; definition?: string; pinyin: string[]; decomposition: string; etymology?: { type: string; hint?: string; phonetic?: string; semantic?: string }; radical: string }
const dictionary = new Map<string, Mmh>();
for (const line of (await cached("mmh-dictionary.txt", MMH)).toString("utf8").split("\n")) {
	if (!line.trim()) continue;
	const entry = JSON.parse(line) as Mmh;
	dictionary.set(entry.character, entry);
}

// ---- CC-CEDICT cross-check of hand-authored pinyin -------------------------------------
const cedict = new Map<string, string[]>();
for (const line of zlib.gunzipSync(await cached("cedict.txt.gz", CEDICT)).toString("utf8").split("\n")) {
	if (line.startsWith("#")) continue;
	const m = /^(\S+) (\S+) \[([^\]]+)\] \//.exec(line);
	if (!m) continue;
	const list = cedict.get(m[2]!) ?? [];
	list.push(numberedToMarked(m[3]!));
	cedict.set(m[2]!, list);
}
const norm = (p: string) => p.toLowerCase().replace(/[\s']/g, "").replace(/[yí]ì|yí/g, "yī").replace(/bú/g, "bù").replace(/yì/g, "yī").replace(/yí/g, "yī");
const bad: string[] = [];
for (const [h, p] of WORDS as [string, string, string, string][]) {
	const readings = cedict.get(h);
	if (!readings) { bad.push(`${h} ${p}: not in CC-CEDICT`); continue; }
	if (!readings.some(r => norm(r) === norm(p))) bad.push(`${h} ${p}: CC-CEDICT has ${readings.join(" | ")}`);
}
if (bad.length) { console.error("Pinyin cross-check failed:\n" + bad.join("\n")); process.exit(1); }
const wordSet = new Set((WORDS as string[][]).map(w => w[0]!));
if (wordSet.size !== WORDS.length) throw new Error("duplicate words in starter content");

// ---- characters and components --------------------------------------------------------
const IDS = /[⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻]/;
const leaves = (decomposition: string) => [...decomposition].filter(c => !IDS.test(c) && c !== "？");
const wordChars = [...new Set((WORDS as string[][]).flatMap(w => [...w[0]!]))];
const charInfo: Record<string, unknown> = {};
const componentCount = new Map<string, number>();
for (const c of wordChars) {
	const e = dictionary.get(c);
	if (!e) { console.warn("no MMH entry for", c); continue; }
	const parts = leaves(e.decomposition);
	for (const p of new Set(parts)) componentCount.set(p, (componentCount.get(p) ?? 0) + 1);
	charInfo[c] = { p: e.pinyin, def: e.definition ?? "", radical: e.radical, decomp: e.decomposition, parts, etym: e.etymology ?? null };
}
// The component table is hand-curated (src/components.ts): real meanings and mnemonics, no strokes,
// no Make Me a Hanzi character definitions masquerading as component meanings.
const components: Record<string, { gloss: string; count: number; name: string; mnemonic: string; teach: boolean; kind: string }> = {};
for (const info of Object.values(COMPONENTS)) {
	components[info.part] = {
		gloss: info.meaning, count: componentCount.get(info.part) ?? 0, name: info.name,
		mnemonic: info.mnemonic, teach: info.teach && info.kind !== "stroke", kind: info.kind,
	};
}

// ---- strokes (hanzi-writer-data) ---------------------------------------------------------
const strokes: Record<string, unknown> = {};
for (const c of wordChars) {
	const file = `strokes-${c.codePointAt(0)!.toString(16)}.json`;
	let raw: Buffer;
	try { raw = await cached(file, STROKES(c)); } catch (error) { console.warn("no stroke data for", c, String(error)); continue; }
	strokes[c] = JSON.parse(raw.toString("utf8"));
}

// ---- exemplar characters per syllable+tone (for TTS of bare syllables) -------------------------
const rank = new Map<string, number>();
for (let level = 1; level <= 7; level++) {
	const words = JSON.parse((await cached(`hsk-${level}.json`, HSK(level))).toString("utf8")) as { s: string; q: number }[];
	for (const w of words) if ([...w.s].length === 1) rank.set(w.s, Math.min(rank.get(w.s) ?? 1e9, w.q));
}
const exemplars: Record<string, string> = {};
const ORDER = [...dictionary.keys()];
for (const base of SYLLABLES) {
	for (const tone of [1, 2, 3, 4] as Tone[]) {
		const marked = applyTone(base, tone);
		const candidates = ORDER.filter(c => { const e = dictionary.get(c)!; return e.pinyin.length === 1 && e.pinyin[0] === marked; });
		candidates.sort((a, b) => (rank.get(a) ?? 1e8 + ORDER.indexOf(a)) - (rank.get(b) ?? 1e8 + ORDER.indexOf(b)));
		if (candidates[0]) exemplars[`${base}${tone}`] = candidates[0];
	}
}
// Neutral-tone exemplars for common particles.
Object.assign(exemplars, { ma5: "吗", ne5: "呢", ba5: "吧", de5: "的", le5: "了", zi5: "子" });
void stripTone;

// ---- schedule: foundation first, then the resequenced words with grammar/sentence/syllable anchors ----
const words = (WORDS as [string, string, string, string][]).map(([h, p, g, pos], i) => ({
	h, p, g, pos, rank: i, ...((READINGS as Record<string, string[]>)[h] ? { r: (READINGS as Record<string, string[]>)[h] } : {}),
}));
type ScheduleEntry = { k: "foundation" | "word" | "grammar" | "sentence" | "syllable"; key: string };
const schedule: ScheduleEntry[] = [];
const grammarIds = new Set((GRAMMAR as { id: string }[]).map(g => g.id));
const sentenceHeads = new Set((SENTENCES as string[][]).map(s => s[0]!));
const usedGrammar = new Set<string>(), usedSentences = new Set<string>();
for (const f of FOUNDATION as { id: string; kind: string; hanzi?: string; pinyin: string }[]) {
	const syl = splitPinyin(f.pinyin);
	if (f.kind === "syllable" && (syl.length !== 1 || !isValidSyllable(syl[0]!))) throw new Error(`foundation ${f.id}: invalid syllable ${f.pinyin}`);
	if (f.kind === "sentence" && (syl.length !== [...(f.hanzi ?? "")].length || !syl.every(isValidSyllable))) throw new Error(`foundation ${f.id}: pinyin/hanzi mismatch ${f.pinyin} / ${f.hanzi}`);
	schedule.push({ k: "foundation", key: f.id });
}
let syllableIndex = 0;
(WORDS as [string, ...string[]][]).forEach(([h], index) => {
	schedule.push({ k: "word", key: h });
	for (const id of ((GRAMMAR_AFTER as Record<string, string[]>)[h] ?? [])) {
		if (!grammarIds.has(id)) throw new Error(`GRAMMAR_AFTER ${h}: unknown grammar ${id}`);
		if (usedGrammar.has(id)) throw new Error(`grammar ${id} scheduled twice`);
		usedGrammar.add(id);
		schedule.push({ k: "grammar", key: id });
	}
	for (const sentence of ((SENTENCE_AFTER as Record<string, string[]>)[h] ?? [])) {
		if (!sentenceHeads.has(sentence)) throw new Error(`SENTENCE_AFTER ${h}: unknown sentence ${sentence}`);
		if (usedSentences.has(sentence)) throw new Error(`sentence ${sentence} scheduled twice`);
		usedSentences.add(sentence);
		schedule.push({ k: "sentence", key: sentence });
	}
	if (index >= SYLLABLE_START && (index - SYLLABLE_START) % SYLLABLE_EVERY === SYLLABLE_EVERY - 1 && syllableIndex < CORE_SYLLABLES.length) {
		schedule.push({ k: "syllable", key: (CORE_SYLLABLES as string[])[syllableIndex++]! });
	}
});
for (const g of GRAMMAR as { id: string }[]) if (!usedGrammar.has(g.id)) { usedGrammar.add(g.id); schedule.push({ k: "grammar", key: g.id }); }
for (const s of SENTENCES as string[][]) if (!usedSentences.has(s[0]!)) { usedSentences.add(s[0]!); schedule.push({ k: "sentence", key: s[0]! }); }
while (syllableIndex < CORE_SYLLABLES.length) schedule.push({ k: "syllable", key: (CORE_SYLLABLES as string[])[syllableIndex++]! });
if (usedGrammar.size !== grammarIds.size) throw new Error("not every grammar pattern is scheduled");

const out = {
	generated: new Date().toISOString().slice(0, 10),
	words,
	grammar: GRAMMAR,
	sentences: (SENTENCES as string[][]).map(([h, p, g]) => ({ h, p, g })),
	syllables: (CORE_SYLLABLES as string[]),
	foundation: FOUNDATION,
	schedule,
	chars: charInfo,
	components,
};
const dataDir = path.join(root, "src", "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "starter.json"), JSON.stringify(out));
fs.writeFileSync(path.join(dataDir, "strokes-starter.json"), JSON.stringify(strokes));
fs.writeFileSync(path.join(dataDir, "exemplars.json"), JSON.stringify(exemplars));
console.log(`words ${words.length}, chars ${Object.keys(charInfo).length}, strokes ${Object.keys(strokes).length}, components ${Object.keys(components).length}, exemplars ${Object.keys(exemplars).length}/${SYLLABLES.length * 4}`);
// Report every syllable CEDICT uses that the inventory lacks (inventory validation).
const known = new Set(SYLLABLES);
const missing = new Set<string>();
for (const readings of cedict.values()) for (const r of readings) for (const s of r.split(" ")) { const b = stripTone(s).base; if (/^[a-zü]+$/.test(b) && !known.has(b) && b.length > 1) missing.add(b); }
console.log("CEDICT syllables missing from inventory:", [...missing].sort().join(" ") || "none");
