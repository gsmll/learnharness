/** Pure Journey logic: vocabulary, segmentation and pinyin alignment, fuzzy answer matching, weighted sampling.
 * No host, store or model access, so everything here is unit-testable. */
import { hasHan, tokenize } from "../converse-core.ts";
import { stripTone } from "../pinyin.ts";
import type { Avoid, Line, LexEntry, Option, Reply, Token } from "./types.ts";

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

/** Similarity 0..1 between what the learner said/typed and one target line. Accepts hanzi (dictation/IME) or pinyin
 * typed without an IME. Dropping a sentence-final particle or a polite 请 costs little; wrong content words cost a lot. */
export function similarity(input: string, target: Line): number {
	const text = input.trim();
	if (!text) return 0;
	if (hasHan(text)) {
		const a = canonicalHan(text), b = canonicalHan(target.h);
		if (a === b) return 1;
		const core = (s: string) => s.replace(NEUTRAL_END, "");
		const base = Math.max(0.6 * dice(a, b) + 0.4 * ratio(a, b), a && b ? 0.9 * (0.6 * dice(core(a), core(b)) + 0.4 * ratio(core(a), core(b))) : 0);
		// One side wholly containing the other (a short answer inside a longer one) is a partial, not a match.
		return Math.min(1, base);
	}
	const a = toneless(text), b = toneless(target.p);
	if (!a) return 0;
	if (a === b) return 0.97;
	return 0.95 * (0.6 * dice(a, b) + 0.4 * ratio(a, b));
}

export interface MatchResult {
	/** Best option, or null when nothing is close. */
	option?: { id: string; score: number };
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

export function matchAnswer(input: string, options: readonly Option[], avoid: readonly Avoid[]): MatchResult {
	const scored = options.map(o => ({ id: o.id, score: similarity(input, o.say) })).sort((a, b) => b.score - a.score);
	const avoided = avoid.map(a => ({ id: a.id, score: similarity(input, a.say) })).sort((a, b) => b.score - a.score)[0];
	const best = scored[0];
	const avoidHit = avoided && avoided.score >= AVOID_THRESHOLD && (!best || avoided.score > best.score) ? avoided : undefined;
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

/** Replies for an option: its own list, else the step's. */
export function repliesFor(option: Option | undefined, stepHear: readonly Reply[]): readonly Reply[] { return option?.hear ?? stepHear; }

// ---- generic repairs ------------------------------------------------------------------------------------

/** Lines that are always available ("lifelines"): ask to repeat, slow down, say you don't understand. */
export const LIFELINES: { id: string; say: Line; why: string }[] = [
	{ id: "again", say: { h: "请再说一遍。", p: "Qǐng zài shuō yí biàn.", g: "Please say it once more." }, why: "Repeats the line. Native speakers repeat louder, not slower; add 慢一点 next." },
	{ id: "slow", say: { h: "请说慢一点儿。", p: "Qǐng shuō màn yìdiǎnr.", g: "Please speak a bit slower." }, why: "Asks for a slower version. Often the single most useful sentence you can have." },
	{ id: "dont-understand", say: { h: "我听不懂。", p: "Wǒ tīng bu dǒng.", g: "I can't understand (by listening)." }, why: "听不懂 = listen-can't-understand. For reading it is 看不懂." },
];
