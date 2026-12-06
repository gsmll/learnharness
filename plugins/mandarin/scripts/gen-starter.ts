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
import { CORE_SYLLABLES, GRAMMAR, SENTENCES, WORDS } from "./starter-content.mjs";
import { SYLLABLES, applyTone, numberedToMarked, stripTone, type Tone } from "../src/pinyin.ts";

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
const RADICAL_GLOSS: Record<string, string> = {
	"亻": "person (radical)", "氵": "water (radical)", "讠": "speech (radical)", "扌": "hand (radical)", "艹": "grass (radical)", "辶": "walk (radical)",
	"饣": "food (radical)", "忄": "heart (radical)", "钅": "metal (radical)", "灬": "fire (radical)", "冫": "ice (radical)", "宀": "roof (radical)",
	"刂": "knife (radical)", "彳": "step (radical)", "⺼": "meat (radical)", "罒": "net (radical)", "犭": "animal (radical)", "阝": "mound/city (radical)",
	"厂": "cliff (radical)", "冖": "cover (radical)", "亠": "lid (radical)", "丷": "horns (radical)", "龰": "foot (radical)", "夂": "go slowly (radical)",
	"⺮": "bamboo (radical)", "纟": "silk (radical)", "木": "tree; wood", "目": "eye", "口": "mouth", "日": "sun", "月": "moon", "女": "woman", "子": "child",
	"心": "heart", "火": "fire", "水": "water", "人": "person", "手": "hand", "言": "speech", "马": "horse", "门": "door", "大": "big", "小": "small", "一": "one",
};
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
const components: Record<string, { gloss: string; count: number }> = {};
for (const [part, count] of componentCount) {
	if (part === "？") continue;
	const gloss = RADICAL_GLOSS[part] ?? dictionary.get(part)?.definition;
	if (count >= 2 && gloss) components[part] = { gloss: gloss.split(";")[0]!.trim(), count };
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

// ---- assemble ---------------------------------------------------------------------------
const words = (WORDS as string[][]).map(([h, p, g, pos], i) => ({ h, p, g, pos, rank: i }));
const out = {
	generated: new Date().toISOString().slice(0, 10),
	words,
	grammar: GRAMMAR,
	sentences: (SENTENCES as string[][]).map(([h, p, g]) => ({ h, p, g })),
	syllables: (CORE_SYLLABLES as string[]),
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
