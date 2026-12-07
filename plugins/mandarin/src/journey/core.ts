/** Pure Journey logic: vocabulary, segmentation and pinyin alignment, fuzzy answer matching, weighted sampling.
 * No host, store or model access, so everything here is unit-testable. */
import { hasHan, tokenize } from "../converse-core.ts";
import { splitPinyin, stripTone } from "../pinyin.ts";
import type { Avoid, Line, LexEntry, Option, Reply, SwapField, Token } from "./types.ts";

// ---- vocabulary ---------------------------------------------------------------------------------

export interface VocabEntry { h: string; readings: string[]; g: string; lvl: number; starter: boolean }
export interface Vocab {
	has(word: string): boolean;
	get(word: string): VocabEntry | undefined;
	words(): VocabEntry[];
}

const squashPinyin = (p: string): string => p.normalize("NFC").toLowerCase().replace(/[\s'’\-·,.!?，。！？、；;:：]+/g, "");

/** Merge the bundled starter words with the journey lexicon. A word must not be in both (checked by the tests).
 * `extra` adds readings to starter words (sandhi, light-tone and polyphone variants). */
export function buildVocab(starter: { h: string; p: string; g: string; level?: number }[], lexicon: Record<string, LexEntry>, extra: Record<string, string> = {}): Vocab {
	const map = new Map<string, VocabEntry>();
	for (const w of starter) map.set(w.h, { h: w.h, readings: [w.p, ...(extra[w.h]?.split("|") ?? [])].filter((r, i, all) => all.indexOf(r) === i), g: w.g, lvl: w.level ?? 1, starter: true });
	const doubled = Object.keys(lexicon).filter(h => map.has(h));
	if (doubled.length) throw new Error(`Lexicon repeats starter words: ${doubled.join(" ")}`);
	for (const [h, e] of Object.entries(lexicon)) map.set(h, { h, readings: e.p.split("|").map(s => s.trim()), g: e.g, lvl: e.lvl, starter: false });
	return { has: w => map.has(w), get: w => map.get(w), words: () => [...map.values()] };
}

// ---- segmentation + pinyin alignment ---------------------------------------------------------------

export interface Aligned { tokens: Token[]; problems: string[] }

/** Segment a line with max-match and pair each word with its slice of the line's pinyin. Problems list unknown words
 * and any place where the written pinyin disagrees with every known reading of the word at that position. */
export function alignLine(line: Line, vocab: Vocab): Aligned {
	const raw = tokenize(line.h, w => vocab.has(w));
	const problems: string[] = [];
	const rest = squashPinyin(line.p);
	const han = raw.filter(t => t.han);
	// Depth-first over the readings of each Han token.
	const chosen: string[] = [];
	const walk = (index: number, offset: number): boolean => {
		if (index === han.length) return offset === rest.length;
		const entry = vocab.get(han[index]!.text);
		if (!entry) return false;
		const options = entry.readings.map(squashPinyin).sort((a, b) => b.length - a.length);
		for (const reading of options) {
			if (!rest.startsWith(reading, offset)) continue;
			chosen[index] = reading;
			if (walk(index + 1, offset + reading.length)) return true;
		}
		return false;
	};
	const ok = walk(0, 0);
	if (!ok) {
		for (const t of han) if (!vocab.has(t.text)) problems.push(`unknown word ${t.text}`);
		if (!problems.length) problems.push(`pinyin "${line.p}" does not match ${han.map(t => `${t.text}=${vocab.get(t.text)!.readings.join("/")}`).join(" ")}`);
	}
	let hi = 0;
	const tokens = raw.map<Token>(t => {
		if (!t.han) return { t: t.text, han: false };
		const entry = vocab.get(t.text);
		const reading = chosen[hi++];
		return { t: t.text, han: true, ...(ok && reading ? { p: reading } : entry ? { p: entry.readings[0]! } : {}), ...(entry ? { g: entry.g } : {}) };
	});
	return { tokens, problems };
}

/** Tone-marked pinyin of a word for display: the reading that matched in the line, with syllables left run together. */
export const hanOnly = (s: string): string => [...s].filter(hasHan).join("");

/** Words (hanzi) in a line, deduplicated, in order. */
export function wordsOf(line: Line, vocab: Vocab): string[] {
	const seen = new Set<string>();
	for (const t of tokenize(line.h, w => vocab.has(w))) if (t.han) seen.add(t.text);
	return [...seen];
}

// ---- fuzzy answer matching -------------------------------------------------------------------------

const PUNCT = /[\s，。！？、；：“”‘’（）()「」『』…—·,.!?;:'"\-~～]/g;
const NEUTRAL_END = /[吗呢吧啊呀啦嘛哦]+$/u;

/** Canonical form for comparison: no punctuation or spaces, simplified-script characters as typed. */
export function canonicalHan(text: string): string { return text.normalize("NFC").replace(PUNCT, "").trim(); }
/** Pinyin without tone marks/digits, spaces, apostrophes (so "ni hao", "nǐ hǎo" and "ni3hao3" agree). */
export function toneless(text: string): string { return stripTone(text.replace(/[\s'’\-]+/g, "")).base.replace(/[^a-zü]/g, ""); }

const bigrams = (s: string): string[] => (s.length < 2 ? [s] : Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)));
function dice(a: string, b: string): number {
	if (!a || !b) return 0;
	if (a === b) return 1;
	const counts = new Map<string, number>();
	for (const g of bigrams(a)) counts.set(g, (counts.get(g) ?? 0) + 1);
	let hits = 0;
	for (const g of bigrams(b)) { const n = counts.get(g) ?? 0; if (n > 0) { hits++; counts.set(g, n - 1); } }
	return (2 * hits) / (bigrams(a).length + bigrams(b).length);
}
function levenshtein(a: string[], b: string[]): number {
	const row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let prev = row[0]!;
		row[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const cur = row[j]!;
			row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
			prev = cur;
		}
	}
	return row[b.length]!;
}
const ratio = (a: string, b: string): number => {
	const x = [...a], y = [...b];
	return !x.length && !y.length ? 1 : 1 - levenshtein(x, y) / Math.max(x.length, y.length);
};

/** Numerals in any script style, including Chinese numerals, are interchangeable in a slot: 我住十天 matches 我住五天. */
const NUMERALS = /[〇零一二两三四五六七八九十百千万亿0-9]+/gu;
const numericKey = (s: string): string => s.replace(NUMERALS, "#");

/** Replace the parts of a line the option tells the learner to swap in. Deliberately conservative: it only fires
 * for options that declare a slot, so ordinary lines are unaffected. */
export function swapKey(text: string, swap: readonly SwapField[] | undefined): string {
	if (!swap?.length) return text;
	let out = text;
	if (swap.includes("number")) out = numericKey(out);
	if (swap.includes("country")) out = out.replace(/[\u3400-\u9fff]{1,4}(?=人)/g, "#");
	if (swap.includes("name")) out = out.replace(/(?<=[叫姓是])[\u3400-\u9fff]{1,4}/g, "#");
	if (swap.includes("place")) out = out.replace(/(?<=[在去到住])[\u3400-\u9fff]{1,5}/g, "#");
	return out;
}

function pinyinSimilarity(input: string, targetPinyin: string): { score: number; tonesMissing: boolean; toneErrors: number } {
	const a = splitPinyin(input), b = splitPinyin(targetPinyin);
	if (!a.length || !b.length) return { score: 0, tonesMissing: true, toneErrors: 0 };
	const hasTone = a.some(s => /[1-5āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(s));
	const bases = a.map(s => stripTone(s).base), targets = b.map(s => stripTone(s).base);
	const baseScore = bases.join("") === targets.join("") ? 1 : 0.95 * (0.6 * dice(bases.join(" "), targets.join(" ")) + 0.4 * ratio(bases.join(" "), targets.join(" ")));
	const prefix = bases.length >= 2 && bases.length < targets.length && bases.every((base, i) => base === targets[i])
		? 0.5 + 0.05 * bases.length
		: 0;
	// Tones are part of the word. A toneless answer is a near miss, never a match.
	if (!hasTone) return { score: Math.min(0.74, Math.max(baseScore, prefix)), tonesMissing: true, toneErrors: 0 };
	if (bases.length !== targets.length) return { score: Math.min(0.77, Math.max(baseScore, prefix)), tonesMissing: false, toneErrors: 0 };
	const mismatches = bases.reduce((n, base, i) => n + (base === targets[i] && stripTone(a[i]!).tone === stripTone(b[i]!).tone ? 0 : 1), 0);
	if (!mismatches) return { score: Math.min(1, baseScore), tonesMissing: false, toneErrors: 0 };
	// Wrong tone: close enough to ask which line was meant, never a match.
	const correct = bases.length - mismatches;
	const score = Math.min(0.77, 0.35 + 0.4 * (correct / bases.length) + 0.1 * baseScore);
	return { score, tonesMissing: false, toneErrors: mismatches };
}

/** Similarity 0..1 between what the learner said/typed and one target line. Accepts hanzi (dictation/IME) or pinyin.
 * Pinyin must carry tones to be a match; a toneless answer is a near miss. Options may declare swap slots. */
export function similarity(input: string, target: Line, swap?: readonly SwapField[]): number {
	const text = input.trim();
	if (!text) return 0;
	if (hasHan(text)) {
		const a = canonicalHan(text), b = canonicalHan(target.h);
		if (a === b) return 1;
		const slotA = swapKey(a, swap), slotB = swapKey(b, swap);
		if (slotA === slotB) return 0.97;
		const core = (s: string) => s.replace(NEUTRAL_END, "");
		const base = Math.max(0.6 * dice(a, b) + 0.4 * ratio(a, b), a && b ? 0.9 * (0.6 * dice(core(a), core(b)) + 0.4 * ratio(core(a), core(b))) : 0);
		// A short but complete start of a longer target (你好 for 你好，我叫大卫) is a near miss, not silence.
		const prefix = a.length >= 2 && b.startsWith(a) ? Math.min(0.75, 0.45 + 0.1 * a.length) : 0;
		return Math.min(1, Math.max(base, prefix));
	}
	return pinyinSimilarity(text, target.p).score;
}

/** Tone/segmental detail for a typed pinyin answer, so Challenge can say what is missing. */
export function pinyinVerdict(input: string, target: Line): { score: number; tonesMissing: boolean; toneErrors: number } {
	return pinyinSimilarity(input, target.p);
}

export interface MatchResult {
	/** Best option, or null when nothing is close. */
	option?: { id: string; score: number; tonesMissing?: boolean; toneErrors?: number };
	/** Next best options (score ≥ 0.4), best first. */
	others: { id: string; score: number }[];
	/** A listed mistake the learner's answer resembles. */
	avoid?: { id: string; score: number };
	/** matched: say it for them; close: ask which was meant; none: they were not understood. */
	verdict: "matched" | "close" | "none";
}
export const MATCH_THRESHOLD = 0.78;
export const CLOSE_THRESHOLD = 0.5;
/** A listed mistake must be a close paraphrase of the bad line; otherwise a legitimate near-synonym gets flagged. */
export const AVOID_THRESHOLD = 0.86;

/** Characters of `avoid` that are not shared with the best acceptable line: the part that actually makes it wrong.
 * A listed mistake is only applied when the learner used one of those characters. This stops 你好 being flagged
 * as the listed mistake 你好吗 (the 吗 is the mistake, and the learner did not say it). */
function avoidSpecific(avoidH: string, bestH: string): Set<string> {
	const a = [...avoidH], b = [...bestH];
	const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
	for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) table[i]![j] = a[i - 1] === b[j - 1] ? table[i - 1]![j - 1]! + 1 : Math.max(table[i - 1]![j]!, table[i]![j - 1]!);
	const shared = new Set<string>();
	for (let i = a.length, j = b.length; i > 0 && j > 0;) {
		if (a[i - 1] === b[j - 1]) { shared.add(a[i - 1]!); i--; j--; }
		else if (table[i - 1]![j]! >= table[i]![j - 1]!) i--;
		else j--;
	}
	return new Set(a.filter(ch => !shared.has(ch) && !/[吗呢吧啊呀啦嘛哦]/.test(ch)));
}

export function matchAnswer(input: string, options: readonly Option[], avoid: readonly Avoid[]): MatchResult {
	const scored = options.map(o => {
		const score = similarity(input, o.say, o.swap);
		const detail = hasHan(input) ? { tonesMissing: undefined, toneErrors: undefined } : pinyinVerdict(input, o.say);
		return { id: o.id, score, ...(detail.tonesMissing ? { tonesMissing: true } : {}), ...(detail.toneErrors ? { toneErrors: detail.toneErrors } : {}) };
	}).sort((a, b) => b.score - a.score);
	const best = scored[0];
	const bestOption = best ? options.find(o => o.id === best.id) : undefined;
	const avoided = avoid.map(a => ({ id: a.id, score: similarity(input, a.say) })).sort((a, b) => b.score - a.score)[0];
	let avoidHit: { id: string; score: number } | undefined;
	if (avoided && avoided.score >= AVOID_THRESHOLD && (!best || avoided.score > best.score) && !(best && best.score >= MATCH_THRESHOLD)) {
		const bad = avoid.find(a => a.id === avoided.id)!;
		const typedText = hasHan(input) ? canonicalHan(input) : "";
		const avoidText = canonicalHan(bad.say.h);
		// 你好 is not the mistake 你好吗: the mistake is the 吗, and the learner did not say it.
		const onlyParticleMissing = !!typedText && NEUTRAL_END.test(avoidText) && typedText === avoidText.replace(NEUTRAL_END, "");
		const specific = bestOption ? avoidSpecific(bad.say.h, bestOption.say.h) : new Set([...bad.say.h]);
		const typed = hasHan(input) ? new Set([...typedText]) : undefined;
		if (!onlyParticleMissing && (!specific.size || !typed || [...specific].some(ch => typed.has(ch)))) avoidHit = avoided;
	}
	const others = scored.slice(1).filter(s => s.score >= 0.4);
	if (avoidHit) return { others: best && best.score >= CLOSE_THRESHOLD ? [best, ...others] : others, avoid: avoidHit, verdict: "none" };
	if (best && best.score >= MATCH_THRESHOLD) return { option: best, others, verdict: "matched" };
	if (best && best.score >= CLOSE_THRESHOLD) return { option: best, others, verdict: "close" };
	return { others, verdict: "none" };
}

// ---- weighted replies -------------------------------------------------------------------------------

export function replyWeight(reply: Reply, optionId?: string): number {
	const w = optionId !== undefined && reply.weightFor && optionId in reply.weightFor ? reply.weightFor[optionId]! : reply.weight;
	return Number.isFinite(w) && w > 0 ? w : 0;
}

/** Replies with normalised percentages (rounded; the largest gets the remainder so they sum to 100). */
export function weighReplies(replies: readonly Reply[], optionId?: string): { reply: Reply; weight: number; pct: number }[] {
	const rows = replies.map(reply => ({ reply, weight: replyWeight(reply, optionId), pct: 0 })).filter(r => r.weight > 0);
	const total = rows.reduce((s, r) => s + r.weight, 0);
	if (!total) return rows;
	for (const r of rows) r.pct = Math.round((100 * r.weight) / total);
	const drift = 100 - rows.reduce((s, r) => s + r.pct, 0);
	const top = rows.reduce((a, b) => (b.weight > a.weight ? b : a));
	top.pct += drift;
	return rows;
}

export function sampleReply(replies: readonly Reply[], optionId: string | undefined, rng: () => number): Reply {
	const rows = weighReplies(replies, optionId);
	if (!rows.length) throw new Error("No replies to sample from");
	let roll = rng() * rows.reduce((s, r) => s + r.weight, 0);
	for (const r of rows) { roll -= r.weight; if (roll < 0) return r.reply; }
	return rows[rows.length - 1]!.reply;
}

/** Sample a reply where Say-it intelligibility sets the weight of the "not understood" reply. A learner who was
 * barely intelligible is likely to be met with confusion, even if they chose the right line; a clear one almost
 * never is. Without a score the original weights are used, so Explore and Challenge behave as before until then. */
export function sampleReplyWithIntelligibility(replies: readonly Reply[], optionId: string | undefined, rng: () => number, intelligibility?: number): Reply {
	if (intelligibility === undefined) return sampleReply(replies, optionId, rng);
	const rows = weighReplies(replies, optionId).map(row => {
		// 1.0 clear → ×0.02; 0.5 → ×12.5; 0.2 → ×32; 0.0 → ×50.
		const factor = row.reply.kind === "confused" ? Math.min(50, 0.02 + 50 * (1 - Math.max(0, Math.min(1, intelligibility))) ** 2) : 1;
		return { reply: row.reply, weight: row.weight * factor };
	});
	const total = rows.reduce((n, r) => n + r.weight, 0);
	if (!total) return sampleReply(replies, optionId, rng);
	let roll = rng() * total;
	for (const row of rows) { roll -= row.weight; if (roll < 0) return row.reply; }
	return rows[rows.length - 1]!.reply;
}

/** Replies for an option: its own list, else the step's. */
export function repliesFor(option: Option | undefined, stepHear: readonly Reply[]): readonly Reply[] { return option?.hear ?? stepHear; }

// ---- generic repairs ------------------------------------------------------------------------------------

/** Lines that are always available ("lifelines"): ask to repeat, slow down, say you don't understand. */
export const LIFELINES: { id: string; say: Line; why: string }[] = [
	{ id: "again", say: { h: "请再说一遍。", p: "Qǐng zài shuō yí biàn.", g: "Please say it once more." }, why: "Repeats the line. Native speakers repeat louder, not slower; add 慢一点 next." },
	{ id: "slow", say: { h: "请说慢一点儿。", p: "Qǐng shuō màn yìdiǎnr.", g: "Please speak a bit slower." }, why: "Asks for a slower version. Often the single most useful sentence you can have." },
	{ id: "dont-understand", say: { h: "我听不懂。", p: "Wǒ tīng bu dǒng.", g: "I can't understand (by listening)." }, why: "听不懂 = listen-can't-understand. For reading it is 看不懂." },
];
