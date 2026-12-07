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
	kind: "tone" | "minimal-tone" | "contrast" | "sandhi" | "neutral" | "measure" | "aspect" | "numbers";
	prompt: string;
	/** Text sent to TTS. */
	audio: string;
	/** Optional hanzi/pinyin shown with the question. */
	display?: string;
	/** The item this answer is evidence about (recorded through evidence.record by the UI). */
	item?: { hanzi: string; pinyin?: string };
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

/** Which of the four tones was spoken? */
export function toneQuestion(rng: Rng): ChoiceQuestion {
	const syllable = pick(TONE_SYLLABLES, rng);
	const tone = pick([1, 2, 3, 4] as Tone[], rng);
	const hanzi = exemplar(syllable, tone)!;
	return {
		kind: "tone", prompt: "Which tone do you hear?", audio: hanzi, item: { hanzi, pinyin: applyTone(syllable, tone) },
		options: ([1, 2, 3, 4] as Tone[]).map(t => ({ key: String(t), label: `${applyTone(syllable, t)}  (${CHAO[t as 1 | 2 | 3 | 4]})` })),
		answer: String(tone),
		explain: `${applyTone(syllable, tone)} is tone ${tone} (Chao ${CHAO[tone as 1 | 2 | 3 | 4]}).`,
	};
}

/** A neutral tone in context: its pitch is set by the syllable before it, so it is never played alone. */
const NEUTRAL_PHRASES: { h: string; words: [string, string]; neutral: string; base: string }[] = [
	{ h: "好吗", words: ["hǎo", "ma"], neutral: "ma", base: "ma" },
	{ h: "我的", words: ["wǒ", "de"], neutral: "de", base: "de" },
	{ h: "走吧", words: ["zǒu", "ba"], neutral: "ba", base: "ba" },
	{ h: "来了", words: ["lái", "le"], neutral: "le", base: "le" },
	{ h: "对的", words: ["duì", "de"], neutral: "de", base: "de" },
	{ h: "你呢", words: ["nǐ", "ne"], neutral: "ne", base: "ne" },
	{ h: "谢谢", words: ["xiè", "xie"], neutral: "xie", base: "xie" },
	{ h: "朋友", words: ["péng", "you"], neutral: "you", base: "you" },
];

/** Neutral or full tone? The phrase is played, so the learner hears the pitch carried by the syllable before it. */
export function neutralQuestion(rng: Rng): ChoiceQuestion {
	const phrase = pick(NEUTRAL_PHRASES, rng);
	const [first] = phrase.words;
	const wrong = shuffle([1, 2, 3, 4] as Tone[], rng).slice(0, 2);
	const label = (tone: Tone | 0) => `${first} ${tone === 0 ? phrase.neutral : withTone(phrase.base, tone)}`;
	return {
		kind: "neutral", prompt: "Listen to the phrase. Is the last syllable neutral or full?", audio: phrase.h, item: { hanzi: phrase.h },
		options: [
			{ key: "neutral", label: `${label(0)}  (neutral)` },
			...wrong.map(t => ({ key: String(t), label: `${label(t)}  (tone ${t})` })),
		],
		answer: "neutral",
		explain: `${phrase.h}: ${phrase.words.join(" ")}. The neutral syllable is short and light; its pitch is set by the syllable before it, not by a tone contour of its own.`,
	};
}

const MEASURE_PHRASES: { h: string; pinyin: string; mw: string; gloss: string; distractors: string[] }[] = [
	{ h: "一本书", pinyin: "yì běn shū", mw: "本", gloss: "one book", distractors: ["个", "杯"] },
	{ h: "一个人", pinyin: "yí gè rén", mw: "个", gloss: "one person", distractors: ["本", "张"] },
	{ h: "一杯茶", pinyin: "yì bēi chá", mw: "杯", gloss: "a cup of tea", distractors: ["瓶", "个"] },
	{ h: "一辆车", pinyin: "yí liàng chē", mw: "辆", gloss: "one car", distractors: ["个", "本"] },
	{ h: "一张票", pinyin: "yì zhāng piào", mw: "张", gloss: "one ticket", distractors: ["个", "杯"] },
	{ h: "一件衣服", pinyin: "yí jiàn yīfu", mw: "件", gloss: "one piece of clothing", distractors: ["条", "个"] },
];

/** Listening for the measure word in a real phrase, not a rule quiz. */
export function measureQuestion(rng: Rng): ChoiceQuestion {
	const phrase = pick(MEASURE_PHRASES, rng);
	return {
		kind: "measure", prompt: "Which measure word did you hear?", audio: phrase.h, item: { hanzi: phrase.h, pinyin: phrase.pinyin },
		options: shuffle([phrase.mw, ...phrase.distractors.slice(0, 2)], rng).map(mw => ({ key: mw, label: mw })),
		answer: phrase.mw,
		explain: `${phrase.h} (${phrase.pinyin}) — ${phrase.gloss}. The measure word is ${phrase.mw}.`,
	};
}

const ASPECT_PHRASES: { h: string; pinyin: string; particle: string; gloss: string }[] = [
	{ h: "我去过北京", pinyin: "wǒ qù guo Běijīng", particle: "过", gloss: "I have been to Beijing" },
	{ h: "我买了茶", pinyin: "wǒ mǎi le chá", particle: "了", gloss: "I bought tea" },
	{ h: "他坐着", pinyin: "tā zuò zhe", particle: "着", gloss: "he is sitting" },
	{ h: "我吃过", pinyin: "wǒ chī guo", particle: "过", gloss: "I have eaten (this before)" },
	{ h: "门开着", pinyin: "mén kāi zhe", particle: "着", gloss: "the door is open" },
	{ h: "她来了", pinyin: "tā lái le", particle: "了", gloss: "she has come" },
];

/** 了 / 过 / 着 by ear: completed, experienced, continuing. */
export function aspectQuestion(rng: Rng): ChoiceQuestion {
	const phrase = pick(ASPECT_PHRASES, rng);
	return {
		kind: "aspect", prompt: "Which particle did you hear: 了, 过 or 着?", audio: phrase.h, item: { hanzi: phrase.h, pinyin: phrase.pinyin },
		options: shuffle(["了", "过", "着"], rng).map(p => ({ key: p, label: p })),
		answer: phrase.particle,
		explain: `${phrase.h} (${phrase.pinyin}) — ${phrase.gloss}. ${phrase.particle === "了" ? "了 marks a completed action or a change of state." : phrase.particle === "过" ? "过 marks experience: it has happened at least once." : "着 marks an ongoing state."}`,
	};
}

const NUMBER_PHRASES: { h: string; pinyin: string; answer: string; options: string[]; gloss: string }[] = [
	{ h: "四十八块", pinyin: "sìshí bā kuài", answer: "48", options: ["48", "84", "18"], gloss: "forty-eight yuan" },
	{ h: "八十四块", pinyin: "bāshí sì kuài", answer: "84", options: ["84", "48", "94"], gloss: "eighty-four yuan" },
	{ h: "一百块", pinyin: "yìbǎi kuài", answer: "100", options: ["100", "10", "1000"], gloss: "one hundred yuan" },
	{ h: "七点半", pinyin: "qī diǎn bàn", answer: "7:30", options: ["7:30", "8:30", "7:00"], gloss: "half past seven" },
	{ h: "十点一刻", pinyin: "shí diǎn yí kè", answer: "10:15", options: ["10:15", "10:45", "9:15"], gloss: "quarter past ten" },
	{ h: "两百五十块", pinyin: "liǎngbǎi wǔshí kuài", answer: "250", options: ["250", "205", "520"], gloss: "two hundred and fifty yuan" },
];

/** Prices and times: the listening every chain needs. */
export function numbersQuestion(rng: Rng): ChoiceQuestion {
	const phrase = pick(NUMBER_PHRASES, rng);
	return {
		kind: "numbers", prompt: "What price or time did you hear?", audio: phrase.h, item: { hanzi: phrase.h, pinyin: phrase.pinyin },
		options: shuffle([...phrase.options], rng).map(value => ({ key: value, label: value })),
		answer: phrase.answer,
		explain: `${phrase.h} (${phrase.pinyin}) — ${phrase.gloss}.`,
	};
}

/** Two tones of the same syllable; pick the one that was played. */
export function minimalToneQuestion(rng: Rng): ChoiceQuestion {
	const syllable = pick(TONE_SYLLABLES, rng);
	const [a, b] = shuffle([1, 2, 3, 4] as Tone[], rng).slice(0, 2) as [Tone, Tone];
	const target = rng() < 0.5 ? a : b;
	return {
		kind: "minimal-tone", prompt: "Which one did you hear?", audio: exemplar(syllable, target)!, item: { hanzi: exemplar(syllable, target)!, pinyin: applyTone(syllable, target) },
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
			kind: "contrast", prompt: `Contrast ${set.label}: which did you hear?`, audio: target === first ? a : b, item: { hanzi: target === first ? a : b, pinyin: applyTone(target, tone) },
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

export type DrillKind = "tone" | "tone-neutral" | "minimal-tone" | "contrast" | "sandhi-3-3" | "sandhi-yi" | "sandhi-bu" | "measure" | "aspect" | "numbers";
export function makeQuestion(kind: DrillKind, rng: Rng): ChoiceQuestion {
	switch (kind) {
		case "tone": return toneQuestion(rng);
		case "tone-neutral": return neutralQuestion(rng);
		case "minimal-tone": return minimalToneQuestion(rng);
		case "contrast": return contrastQuestion(rng);
		case "sandhi-3-3": return sandhiQuestion(rng, "3-3");
		case "sandhi-yi": return sandhiQuestion(rng, "一");
		case "sandhi-bu": return sandhiQuestion(rng, "不");
		case "measure": return measureQuestion(rng);
		case "aspect": return aspectQuestion(rng);
		case "numbers": return numbersQuestion(rng);
	}
}
