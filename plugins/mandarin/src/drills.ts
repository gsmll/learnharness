/** Pure generators for Sounds-tab listening drills. Randomness is injected for tests. */
import exemplarData from "./data/exemplars.json";
import { CHAO, MINIMAL_PAIR_SETS, applySandhi, applyTone, splitPinyin, stripTone, withTone, type Tone } from "./pinyin.ts";

export type Rng = () => number;
const EXEMPLARS = exemplarData as Record<string, string>;

/** Hanzi that TTS can speak to produce `syllable` in `tone`, or undefined when the inventory has none. */
export function exemplar(syllable: string, tone: Tone): string | undefined {
	return EXEMPLARS[`${stripTone(syllable).base}${tone}`];
}

export interface ChoiceQuestion {
	kind: "tone" | "minimal-tone" | "contrast" | "sandhi";
	prompt: string;
	/** Text sent to TTS. */
	audio: string;
	/** Optional hanzi/pinyin shown with the question. */
	display?: string;
	options: { key: string; label: string }[];
	answer: string;
	explain: string;
}

const pick = <T,>(items: readonly T[], rng: Rng): T => items[Math.floor(rng() * items.length) % items.length]!;
function shuffle<T>(items: T[], rng: Rng): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
	return out;
}

/** Syllables for which all four tones have a common exemplar. */
export const TONE_SYLLABLES = ["ma", "mai", "mao", "ba", "bu", "fu", "ji", "jiao", "li", "mi", "shi", "xi", "yu", "wen", "yan", "tang", "tian", "dian", "shui", "zhong", "guo", "ren", "ming", "hua", "lao", "nian", "qi", "qing", "shu", "xue", "you", "zhi", "zhu", "hui", "guan"]
	.filter(s => ([1, 2, 3, 4] as Tone[]).every(t => exemplar(s, t)));

/** Which of the four tones (or the neutral tone) was spoken? */
export function toneQuestion(rng: Rng, options: { neutral?: boolean } = {}): ChoiceQuestion {
	const syllable = pick(TONE_SYLLABLES, rng);
	const tones: Tone[] = options.neutral ? [1, 2, 3, 4, 5] : [1, 2, 3, 4];
	const tone = pick(tones, rng);
	const hanzi = tone === 5 ? pick(["吗", "呢", "吧", "的", "了"], rng) : exemplar(syllable, tone)!;
	const neutralBase = ({ 吗: "ma", 呢: "ne", 吧: "ba", 的: "de", 了: "le" } as Record<string, string>)[hanzi];
	const shown = tone === 5 ? neutralBase! : syllable;
	return {
		kind: "tone", prompt: "Which tone do you hear?", audio: hanzi,
		options: tones.map(t => ({ key: String(t), label: t === 5 ? "neutral" : `${applyTone(syllable, t)}  (${CHAO[t]})` })),
		answer: String(tone),
		explain: tone === 5 ? `${shown} is neutral: short, light, with pitch set by the syllable before it.` : `${applyTone(syllable, tone)} is tone ${tone} (Chao ${CHAO[tone as 1 | 2 | 3 | 4]}).`,
	};
}

/** Two tones of the same syllable; pick the one that was played. */
export function minimalToneQuestion(rng: Rng): ChoiceQuestion {
	const syllable = pick(TONE_SYLLABLES, rng);
	const [a, b] = shuffle([1, 2, 3, 4] as Tone[], rng).slice(0, 2) as [Tone, Tone];
	const target = rng() < 0.5 ? a : b;
	return {
		kind: "minimal-tone", prompt: "Which one did you hear?", audio: exemplar(syllable, target)!,
		options: [a, b].map(t => ({ key: String(t), label: applyTone(syllable, t) })),
		answer: String(target), explain: `${applyTone(syllable, target)}: tone ${target}. Compare ${applyTone(syllable, a)} with ${applyTone(syllable, b)}.`,
	};
}

/** Initial/final contrasts (zh/z, x/sh, an/ang, …) at a shared tone. */
export function contrastQuestion(rng: Rng): ChoiceQuestion {
	for (let attempt = 0; attempt < 20; attempt++) {
		const set = pick(MINIMAL_PAIR_SETS, rng);
		const [first, second] = pick(set.pairs, rng);
		const tone = pick([1, 2, 3, 4] as Tone[], rng);
		const a = exemplar(first, tone), b = exemplar(second, tone);
		if (!a || !b) continue;
		const target = rng() < 0.5 ? first : second;
		return {
			kind: "contrast", prompt: `Contrast ${set.label}: which did you hear?`, audio: target === first ? a : b,
			options: shuffle([first, second], rng).map(s => ({ key: s, label: applyTone(s, tone) })),
			answer: target, explain: `${applyTone(target, tone)} (not ${applyTone(target === first ? second : first, tone)}). ${set.label}.`,
		};
	}
	return minimalToneQuestion(rng);
}

export type SandhiKind = "3-3" | "一" | "不";
export interface SandhiPhrase { h: string; pinyin: string; kind: SandhiKind }
/** Citation pinyin; the surface forms are computed with applySandhi. */
export const SANDHI_PHRASES: SandhiPhrase[] = [
	{ h: "你好", pinyin: "nǐ hǎo", kind: "3-3" }, { h: "很好", pinyin: "hěn hǎo", kind: "3-3" }, { h: "水果", pinyin: "shuǐ guǒ", kind: "3-3" },
	{ h: "买水", pinyin: "mǎi shuǐ", kind: "3-3" }, { h: "我有", pinyin: "wǒ yǒu", kind: "3-3" }, { h: "很小", pinyin: "hěn xiǎo", kind: "3-3" },
	{ h: "可以", pinyin: "kě yǐ", kind: "3-3" }, { h: "五百", pinyin: "wǔ bǎi", kind: "3-3" },
	{ h: "一个", pinyin: "yī gè", kind: "一" }, { h: "一杯", pinyin: "yī bēi", kind: "一" }, { h: "一天", pinyin: "yī tiān", kind: "一" },
	{ h: "一年", pinyin: "yī nián", kind: "一" }, { h: "一点", pinyin: "yī diǎn", kind: "一" }, { h: "一起", pinyin: "yī qǐ", kind: "一" },
	{ h: "第一", pinyin: "dì yī", kind: "一" },
	{ h: "不是", pinyin: "bù shì", kind: "不" }, { h: "不去", pinyin: "bù qù", kind: "不" }, { h: "不要", pinyin: "bù yào", kind: "不" },
	{ h: "不对", pinyin: "bù duì", kind: "不" }, { h: "不好", pinyin: "bù hǎo", kind: "不" }, { h: "不喝", pinyin: "bù hē", kind: "不" }, { h: "不来", pinyin: "bù lái", kind: "不" },
];

/** Surface (spoken) pinyin and the rule notes for a phrase. */
export function surfaceForm(phrase: SandhiPhrase): { syllables: string[]; tones: Tone[]; notes: string[] } {
	const citation = splitPinyin(phrase.pinyin);
	const { tones, notes } = applySandhi(citation, [...phrase.h]);
	return { syllables: citation.map((s, i) => withTone(s, tones[i]!)), tones, notes };
}

export function sandhiQuestion(rng: Rng, kind?: SandhiKind): ChoiceQuestion {
	const phrase = pick(kind ? SANDHI_PHRASES.filter(p => p.kind === kind) : SANDHI_PHRASES, rng);
	const citation = splitPinyin(phrase.pinyin);
	const { syllables, tones, notes } = surfaceForm(phrase);
	const answer = syllables.join(" ");
	const changed = tones.findIndex((t, i) => t !== stripTone(citation[i]!).tone);
	const index = changed >= 0 ? changed : 0;
	const variants = new Set<string>([answer, citation.join(" ")]);
	for (const t of shuffle([1, 2, 3, 4] as Tone[], rng)) {
		if (variants.size >= 3) break;
		const copy = [...syllables];
		copy[index] = withTone(copy[index]!, t);
		variants.add(copy.join(" "));
	}
	return {
		kind: "sandhi", prompt: `${phrase.kind} sandhi: how is this said?`, audio: phrase.h, display: phrase.h,
		options: shuffle([...variants], rng).map(v => ({ key: v, label: v })),
		answer, explain: notes.length ? `${phrase.h}: ${answer}. ${notes.join("; ")}.` : `${phrase.h}: ${answer}. No change here (${phrase.kind === "一" ? "一 stays yī as the last syllable or in counting" : phrase.kind === "不" ? "不 stays bù before tones 1–3" : "no 3rd+3rd"}).`,
	};
}

export type DrillKind = "tone" | "tone-neutral" | "minimal-tone" | "contrast" | "sandhi-3-3" | "sandhi-yi" | "sandhi-bu";
export function makeQuestion(kind: DrillKind, rng: Rng): ChoiceQuestion {
	switch (kind) {
		case "tone": return toneQuestion(rng);
		case "tone-neutral": return toneQuestion(rng, { neutral: true });
		case "minimal-tone": return minimalToneQuestion(rng);
		case "contrast": return contrastQuestion(rng);
		case "sandhi-3-3": return sandhiQuestion(rng, "3-3");
		case "sandhi-yi": return sandhiQuestion(rng, "一");
		case "sandhi-bu": return sandhiQuestion(rng, "不");
	}
}
