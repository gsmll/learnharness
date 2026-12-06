/** Pure helpers for channel prompts: answer comparison and grade suggestions. */
import { splitPinyin, stripTone } from "./pinyin.ts";
import type { Rating } from "./types.ts";

export type ReadVerdict = "exact" | "tones" | "wrong";

/** Compare typed pinyin (marks, digits or toneless) with the expected reading.
 * "exact": syllables and tones match; "tones": syllables right but a tone is missing or wrong. */
export function compareReading(typed: string, expected: string): ReadVerdict {
	const a = splitPinyin(typed.trim().toLowerCase()), b = splitPinyin(expected.toLowerCase());
	if (!a.length || a.length !== b.length) return "wrong";
	const pa = a.map(stripTone), pb = b.map(stripTone);
	if (!pa.every((s, i) => s.base === pb[i]!.base)) return "wrong";
	const typedHasTones = a.some(s => /[1-5āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(s));
	const same = typedHasTones && pa.every((s, i) => s.tone === pb[i]!.tone);
	return same ? "exact" : "tones";
}

export function suggestFromReading(verdict: ReadVerdict): Rating { return verdict === "exact" ? 3 : verdict === "tones" ? 2 : 1; }
/** Suggestions never pick Easy: that stays a deliberate learner choice. */
export function suggestFromPitch(score: number): Rating { return score >= 70 ? 3 : score >= 50 ? 2 : 1; }
export function suggestFromMistakes(mistakes: number, gaveUp = false): Rating { return gaveUp || mistakes > 2 ? 1 : mistakes > 0 ? 2 : 3; }

export const RATING_LABELS: Record<Rating, string> = { 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" };
