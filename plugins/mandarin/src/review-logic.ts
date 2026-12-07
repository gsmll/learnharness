/** Pure helpers for channel prompts: answer comparison and grade suggestions. */
import { SYLLABLES, stripTone } from "./pinyin.ts";
import type { Rating } from "./types.ts";

export type ReadVerdict = "exact" | "tones" | "wrong";

const VALID = new Set(SYLLABLES);
const STARTS_VOWEL = /^[aoe]/;

function segment(run: string): string[] | null {
	const memo = new Map<number, string[] | null>();
	const walk = (index: number): string[] | null => {
		if (index === run.length) return [];
		if (memo.has(index)) return memo.get(index)!;
		memo.set(index, null);
		for (let end = run.length; end > index; end--) {
			const piece = run.slice(index, end);
			const base = stripTone(piece).base;
			if (!VALID.has(base)) continue;
			// Orthographic rule: a syllable may not begin with a/o/e inside a run (kěnéng, not kěn|éng);
			// an apostrophe starts a new run, so nǚ'ér works.
			if (index > 0 && STARTS_VOWEL.test(base)) continue;
			const rest = walk(end);
			if (rest) { const result = [piece, ...rest]; memo.set(index, result); return result; }
		}
		return null;
	};
	return walk(0);
}

/** Split pinyin into syllables for comparison. Handles tone marks, tone digits, apostrophes and erhua
 * (`yìdiǎnr` → yì + diǎnr), and applies the orthographic no-initial-vowel rule so `kěnéng` is kě+néng.
 * Unlike the display splitter this is deliberately conservative: an unknown run stays whole. */
export function splitReading(text: string): string[] {
	const out: string[] = [];
	for (const chunk of text.normalize("NFC").toLowerCase().split(/[\s'’\-·,.!?，。！？、；;:：/|]+/).filter(Boolean)) {
		for (const run of chunk.match(/[\p{L}]+[1-5]?/gu) ?? []) {
			if (!run) continue;
			if (run.endsWith("r") && !VALID.has(stripTone(run).base)) {
				const head = run.slice(0, -1);
				const pieces = segment(head);
				if (pieces) { pieces[pieces.length - 1] = pieces[pieces.length - 1]! + "r"; out.push(...pieces); continue; }
			}
			out.push(...(segment(run) ?? [run]));
		}
	}
	return out;
}

function compareAlternative(typed: string, expected: string): ReadVerdict {
	const a = splitReading(typed.trim()), b = splitReading(expected);
	if (!a.length || a.length !== b.length) return "wrong";
	const ta = a.map(stripTone), tb = b.map(stripTone);
	if (!ta.every((s, i) => s.base === tb[i]!.base)) return "wrong";
	let missing = false, wrong = false;
	ta.forEach((s, i) => {
		const want = tb[i]!.tone;
		if (s.tone === want) return;
		if (s.tone === 5) missing = true;
		else wrong = true;
	});
	if (wrong) return "tones";
	return missing ? "tones" : "exact";
}

/** Compare typed pinyin (marks, digits or toneless) with one or more accepted readings.
 * "exact": syllables and tones match; "tones": syllables right but a tone is missing or wrong.
 * `expected` may be an array (polyphones) or a slash-separated display string ("le / liǎo"). */
export function compareReading(typed: string, expected: string | string[]): ReadVerdict {
	const alternatives = (Array.isArray(expected) ? expected : expected.split(/\s*[\/|]\s*/))
		.map(value => value.trim())
		.filter(Boolean);
	if (!alternatives.length) return compareAlternative(typed, "");
	let best: ReadVerdict = "wrong";
	for (const alternative of alternatives) {
		const verdict = compareAlternative(typed, alternative);
		if (verdict === "exact") return "exact";
		if (verdict === "tones") best = "tones";
	}
	return best;
}

export function suggestFromReading(verdict: ReadVerdict): Rating { return verdict === "exact" ? 3 : verdict === "tones" ? 2 : 1; }
/** Suggestions never pick Easy: that stays a deliberate learner choice. */
export function suggestFromPitch(score: number): Rating { return score >= 70 ? 3 : score >= 50 ? 2 : 1; }
export function suggestFromMistakes(mistakes: number, gaveUp = false): Rating { return gaveUp || mistakes > 2 ? 1 : mistakes > 0 ? 2 : 3; }

export const RATING_LABELS: Record<Rating, string> = { 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" };
