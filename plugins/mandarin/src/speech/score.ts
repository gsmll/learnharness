/** Pure pronunciation scoring: target (hanzi + pinyin) versus whisper output plus a pitch contour.
 *
 * Tones are judged from the pitch contour only. Whisper's text is used for *which syllables* were heard
 * and when, never for tone: its tone marks would merely repeat its language model's guess. The contour is
 * split per target syllable using whisper token offsets when available and an even split otherwise, then
 * scored against the sandhi-applied target with the existing Chao-level scorer in `pitch.ts`.
 */
import {
	resample, chaoLabel, scoreShadow,
} from "../pitch.ts";
import {
	applySandhi, parseSyllable, splitPinyin, stripTone, withTone, type ParsedSyllable, type Tone,
} from "../pinyin.ts";
import { normalizeHanzi } from "./hanzi.ts";
import type { RecognizedSyllable, Syllabifier } from "./lexicon.ts";
import type { AcousticSegmentation } from "./segment.ts";
import type { PhoneEvidence } from "./phone.ts";
import { phoneMarginScore } from "./phone.ts";
import { scoreTone, type ToneFeatures } from "./tone.ts";
import {
	detrendContours, resampleMask, sliceEnergy, sliceLevels, toneModelFeatures, zScoreContours,
	type PitchSlice,
} from "./tone-features.ts";
import { judgeToneModel, type ToneModelAsset, type ToneModelVerdict } from "./tone-model.ts";

// ---- inputs ---------------------------------------------------------------------------

export interface SpeechTarget { hanzi: string; pinyin?: string }

export interface AsrToken { text: string; probability?: number; fromMs?: number; toMs?: number }
export interface AsrText { text: string; tokens?: AsrToken[] }

export interface PitchInfo {
	/** Chao levels over the voiced part of the recording, equal time spacing. */
	levels: number[];
	/** True where the matching `levels` sample came from a voiced frame, not gap interpolation. */
	voiced?: boolean[];
	/** Loudness samples aligned with `levels`, for the learned tone model. Optional in unit tests. */
	energy?: number[];
	/** Seconds in the recording where `levels[0]` and the last sample sit. */
	startSeconds: number;
	endSeconds: number;
	/** False when the range was estimated from this clip rather than calibrated. */
	calibrated: boolean;
}

export interface ScoreInput {
	target: SpeechTarget;
	recognition: AsrText;
	pitch?: PitchInfo | null;
	/** Segment recognized hanzi into syllables (the lexicon in production, a stub in tests). */
	syllabify: Syllabifier;
	/** Energy/voicing syllable windows from `segmentSyllables`; preferred over token times. */
	acoustic?: AcousticSegmentation | null;
	/** Model-voice reference contour per target syllable, in the same Chao units (for shadowing). */
	reference?: (number[] | null)[] | null;
	/** Several model voices; the best shadow match per syllable is used. */
	references?: ((number[] | null)[] | null)[] | null;
	/** Local segmental evidence, one 0–100 score per target syllable. */
	gop?: { method: GopInfo["method"]; syllables: number[] } | null;
	/** Speaker-independent phoneme CTC evidence. */
	phone?: PhoneEvidence | null;
	/** More recognized syllables than the target has (an added word or syllable). */
	extraHeard?: number;
	/** Acoustic DTW score against the model voice, one 0–100 score per target syllable. */
	acousticScores?: number[] | null;
	/** Set false for diagnosis: compare raw z contours without removing phrase declination. */
	detrend?: boolean;
	/** Learned tone classifier. When absent or unusable, the hand-written tone rules decide. */
	toneModel?: ToneModelAsset | null;
}

export interface SoundCheck { target: string; heard: string | null; ok: boolean; hint?: string }

export interface ToneCheck {
	score: number;
	pass: boolean;
	heardAs: Tone;
	/** Target Chao digits in context, e.g. "214" or "21(1)". */
	chao: string;
	/** Learner Chao-level samples for this syllable, for the mini-plot. */
	contour: number[] | null;
	/** Model-voice reference samples; null when no reference audio was available. */
	reference: number[] | null;
	/** 0–100 shape agreement with the model voice after range normalisation. */
	shadowScore: number | null;
	shadowPass: boolean;
	/** The contour was too short, weak or ambiguous to judge confidently. */
	uncertain: boolean;
	/** 0–1 confidence in the contradiction, when there was one. */
	confidence: number;
	/** Voiced fraction of the window (diagnostics). */
	voicedRatio?: number;
	/** Whether the window was too weak/contaminated to fail on (diagnostics). */
	weak?: boolean;
	/** Soft, non-failing hint that the contour leaned toward another tone. */
	hint: Tone | null;
	/** Verdict at the unshifted aligned window, before offset rescue (diagnostics). */
	primary?: { pass: boolean; uncertain: boolean; confidence: number; reasons: string[]; strengths: number[] };
	/** Shape features after per-utterance z-scoring (diagnostics and tests). */
	features: ToneFeatures | null;
	/** Learned classifier probabilities for this syllable (diagnostics; absent when it abstained). */
	model?: { probabilities: Record<Tone, number>; target: number; bestOther: Tone | null; bestOtherProbability: number } | null;
	feedback: string[];
}

export interface SyllableResult {
	character: string;
	/** Citation pinyin as written by the caller. */
	target: string;
	/** Tone-marked surface form after sandhi, what should actually be said. */
	surface: string;
	targetBase: string;
	targetTone: Tone;
	surfaceTone: Tone;
	heard: string | null;
	heardBase: string | null;
	initial: SoundCheck;
	final: SoundCheck;
	tone: ToneCheck | null;
	/** The recognizer heard this syllable's initial and final. */
	intelligible: boolean;
	/** Segmental verdict: initial+final verified (by character identity, ASR, or the phoneme model). */
	soundsOk: boolean;
	/** The segment evidence was too weak to call either way. */
	soundsUncertain: boolean;
	/** At least one verdict for this syllable was too weak to call (segment or tone). */
	uncertain?: boolean;
	soundsSource: "lexicon" | "gop" | "acoustic" | "asr" | "phone" | "none";
	/** 0–100 spectral or phoneme similarity (kept for the existing widget). */
	acousticScore: number | null;
	/** 0–100 speaker-independent phoneme margin, when the model was available. */
	phoneScore: number | null;
	baseScore: number;
	notes: string[];
}

export interface GopInfo {
	available: boolean;
	/** `whisper-constrained` is the constrained-vs-free decode proxy; `onnx-pinyin-ctc` a local phone model. */
	method: "whisper-constrained" | "onnx-pinyin-ctc" | "onnx-ipa-ctc" | "none";
	syllables: number[];
	min: number;
}

export interface ScoreResult {
	/** 0–100 overall. */
	score: number;
	intelligibility: number;
	pronunciation: number;
	tone: number | null;
	syllables: SyllableResult[];
	recognizedText: string;
	recognizedPinyin: string;
	confidence: "high" | "medium" | "low";
	confidenceNotes: string[];
	/** Every target syllable's segments were verified. */
	soundsPass: boolean;
	/** Every target syllable's tone was checked and passed. False when no contour was available. */
	tonesPass: boolean;
	/** A pitch contour existed, so tones could be scored. */
	tonesScored: boolean;
	gop: GopInfo | null;
	/** Short, specific, beginner-friendly lines. */
	feedback: string[];
	summary: string;
	pass: boolean;
}

// ---- confusion hints ---------------------------------------------------------------------

const INITIAL_HINTS: Record<string, string> = {
	"zh>z": "zh curls the tongue back; z keeps the tongue tip behind the teeth",
	"z>zh": "z keeps the tongue tip behind the teeth; zh curls it back",
	"ch>c": "ch is the curled-back version; c is a dental ts",
	"c>ch": "c is a dental ts; ch curls the tongue back",
	"sh>s": "sh is curled back; s is a flat, dental s",
	"s>sh": "s is dental; sh curls the tongue back",
	"q>ch": "q is palatal and aspirated, with the tongue forward; ch is curled back",
	"ch>q": "ch curls the tongue back; q keeps the tongue forward at the hard palate",
	"x>sh": "x is said with the tongue forward (like a soft sh with a smile); sh is curled back",
	"sh>x": "sh is curled back; x keeps the tongue forward near the hard palate",
	"x>s": "x has a y-like colour; s is a plain dental hiss",
	"j>q": "j is unaspirated; q has a strong puff of air",
	"q>j": "q is aspirated; j is not",
	"j>z": "j is palatal (tongue high and forward); z is dental",
	"q>c": "q is palatal and aspirated; c is dental",
	"r>l": "r curls back with a little friction; l just touches the gum ridge",
	"l>r": "l is a clear l; r has the tongue curled back",
	"n>l": "n closes the nose; l lets the air out over the sides of the tongue",
	"l>n": "l is lateral; n is nasal",
	"b>p": "p has a puff of air; b is unaspirated",
	"p>b": "b has no puff of air; p does",
	"d>t": "t is aspirated; d is not",
	"t>d": "d is unaspirated; t has a puff of air",
	"g>k": "k is aspirated; g is not",
	"k>g": "g is unaspirated; k has a puff of air",
	"f>h": "f uses the lips and teeth; h is made in the throat",
	"h>f": "h comes from the throat; f uses the lips and teeth",
	"": "the recognizer did not hear a clear beginning to the syllable",
};

const FINAL_HINTS: Record<string, string> = {
	"an>ang": "an ends at the gum ridge; ang is nasal, with the back of the tongue up",
	"ang>an": "ang is the back nasal; an closes at the gum ridge",
	"en>eng": "en ends at the gum ridge; eng is nasal at the back",
	"eng>en": "eng is the back nasal; en closes at the gum ridge",
	"in>ing": "in ends at the gum ridge; ing is nasal at the back",
	"ing>in": "ing is the back nasal; in closes at the gum ridge",
	"u>ü": "ü = say ee, then round your lips; u = oo with the lips rounded but the tongue back",
	"ü>u": "ü keeps the tongue forward like ee; u has the tongue back",
	"un>ün": "ün keeps the tongue forward (ee + rounded lips); un is oo-n",
	"ün>un": "un is oo-n; ün keeps the tongue forward",
	"uan>üan": "üan starts from ü (ee + rounded lips); uan starts from u (oo)",
	"üan>uan": "uan starts from u; üan starts from ü",
	"ian>iang": "ian ends at the gum ridge; iang is a back nasal",
	"iang>ian": "iang is the back nasal; ian closes at the gum ridge",
	"uang>uan": "uang is a back nasal; uan closes at the gum ridge",
	"uan>uang": "uan closes at the gum ridge; uang is a back nasal",
	"i>ü": "ü has rounded lips over an ee tongue position",
	"ü>i": "i is unrounded; ü rounds the lips",
	"e>er": "er curls the tongue back; e is a flat back vowel",
	"er>e": "e is a flat back vowel; er curls the tongue back",
	"ao>ou": "ao opens to a as in cow; ou starts closer to o as in owe",
	"ou>ao": "ou starts closer to o; ao opens wider",
	"ai>ei": "ai opens wider (as in eye); ei is closer (as in eight)",
	"ei>ai": "ei is closer; ai opens wider",
	"o>uo": "uo glides from u; o is a single rounded back vowel",
	"uo>o": "o is a single vowel; uo glides from u",
	"": "the recognizer did not hear a clear ending to the syllable",
};

const pairHint = (table: Record<string, string>, target: string, heard: string): string | undefined => {
	if (target === heard) return undefined;
	if (!target || !heard) return table[""];
	return table[`${target}>${heard}`] ?? `${target} became ${heard}`;
};

// ---- alignment -----------------------------------------------------------------------------

export interface AlignmentStep { target: number; recognized: number }
type Back = "match" | "skipTarget" | "skipRecognized";

/** Similarity cost 0 (same syllable) to 1.2 (unrelated). Matches partial credit for a right initial or final. */
export function syllableDistance(target: ParsedSyllable | null, heard: ParsedSyllable | null): number {
	if (!target || !heard) return 0.9;
	if (target.base === heard.base) return 0;
	let cost = 0;
	if (target.initial === heard.initial) cost += 0.1; else cost += 0.5;
	if (target.final === heard.final) cost += 0.1; else cost += 0.4;
	// Near-miss finals are cheaper than unrelated ones, so alignment does not slide a syllable away.
	if (NEAR_FINALS[`${target.final}/${heard.final}`] || NEAR_FINALS[`${heard.final}/${target.final}`]) cost -= 0.12;
	return Math.max(0.1, Math.min(1.2, cost));
}

/** Final contrasts that are perceptually close; alignment should not slide a syllable for these. */
export const NEAR_FINALS: Record<string, true> = {
	"an/ang": true, "en/eng": true, "in/ing": true, "u/ü": true, "un/ün": true, "uan/üan": true,
	"ian/iang": true, "uan/uang": true, "i/ü": true, "ao/ou": true, "ai/ei": true,
};

/** Character pairs the recogniser freely swaps because they are pronounced identically. A swap inside
 * one of these groups is a spelling/ASR choice, not a sound error. Anything else (会塌的 heard as
 * 会他的) is a different word and needs the phoneme model to confirm the target before sounds pass. */
const HOMOPHONE_GROUPS = ["他她它", "的得地", "在再", "做作", "那哪", "已以", "象像", "帐账", "因应"];

/** Function characters the recogniser swaps freely. A content→function swap (会塌的 heard as 会他的)
 * is a different word and keeps the strict rule; a content→content homophone (权力 heard as 全力) is
 * a spelling choice and must not reject a native speaker. */
const FUNCTION_CHARS = new Set([... "的得地他她它了吗呢吧啊嘛在再和与及或是有我你您这那哪不没很太都也还就才又着过"]);

const SKIP_TARGET = 0.9;
const SKIP_RECOGNIZED = 0.35;

/** Dynamic-programming alignment of target syllables to recognized syllables.
 * Returns one entry per target syllable; `recognized` is −1 when the syllable was not heard. */
export function alignSyllables(targets: (ParsedSyllable | null)[], heard: (ParsedSyllable | null)[]): AlignmentStep[] {
	const n = targets.length, m = heard.length;
	const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
	const back: Back[][] = Array.from({ length: n + 1 }, () => Array<Back>(m + 1).fill("match"));
	for (let i = 1; i <= n; i++) dp[i]![0] = dp[i - 1]![0]! + SKIP_TARGET;
	for (let j = 1; j <= m; j++) dp[0]![j] = dp[0]![j - 1]! + SKIP_RECOGNIZED;
	for (let i = 1; i <= n; i++) {
		for (let j = 1; j <= m; j++) {
			const match = dp[i - 1]![j - 1]! + syllableDistance(targets[i - 1]!, heard[j - 1]!);
			const skipTarget = dp[i - 1]![j]! + SKIP_TARGET;
			const skipHeard = dp[i]![j - 1]! + SKIP_RECOGNIZED;
			let best = match, step: Back = "match";
			if (skipTarget < best) { best = skipTarget; step = "skipTarget"; }
			if (skipHeard < best) { best = skipHeard; step = "skipRecognized"; }
			dp[i]![j] = best;
			back[i]![j] = step;
		}
	}
	const result: AlignmentStep[] = Array.from({ length: n }, () => ({ target: -1, recognized: -1 }));
	let i = n, j = m;
	while (i > 0 || j > 0) {
		if (i > 0 && j > 0 && back[i]![j] === "match") {
			result[i - 1] = { target: i - 1, recognized: j - 1 };
			i--; j--;
		} else if (i > 0 && (j === 0 || back[i]![j] === "skipTarget")) {
			result[i - 1] = { target: i - 1, recognized: -1 };
			i--;
		} else {
			j--;
		}
	}
	return result;
}

/** Longest common subsequence length over characters (order-sensitive). */
export function lcsLength(a: string[], b: string[]): number {
	if (!a.length || !b.length) return 0;
	let prev = new Uint32Array(b.length + 1);
	for (let i = 1; i <= a.length; i++) {
		const current = new Uint32Array(b.length + 1);
		for (let j = 1; j <= b.length; j++) {
			current[j] = a[i - 1] === b[j - 1] ? prev[j - 1]! + 1 : Math.max(prev[j]!, current[j - 1]!);
		}
		prev = current;
	}
	return prev[b.length]!;
}

// ---- scoring -------------------------------------------------------------------------------

const CJK_ONLY = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function targetSyllables(target: SpeechTarget, syllabify: Syllabifier): { pinyin: string[]; chars: string[]; tones: Tone[]; surface: Tone[] } {
	const hanziChars = [...target.hanzi].filter(ch => CJK_ONLY.test(ch));
	let pinyin = target.pinyin ? splitPinyin(target.pinyin).filter(Boolean) : [];
	if (!pinyin.length) pinyin = syllabify(target.hanzi).map(s => s.pinyin).filter(Boolean);
	if (!pinyin.length) throw new Error("A pinyin target is required (the dictionary does not know this word).");
	const citation = pinyin.map(s => stripTone(s).tone);
	const knownGroups = syllabify(target.hanzi).filter(item => item.pinyin && item.chars);
	let chars: string[];
	if (knownGroups.length === pinyin.length) chars = knownGroups.map(item => item.chars);
	else if (hanziChars.length === pinyin.length) chars = hanziChars;
	else if (pinyin.length === 1) chars = [hanziChars.join("")];
	else if (hanziChars.length === pinyin.length + 1 && hanziChars[hanziChars.length - 1] === "儿" && stripTone(pinyin[pinyin.length - 1]!).base.endsWith("r")) {
		chars = [...hanziChars.slice(0, pinyin.length - 1), hanziChars.slice(pinyin.length - 1).join("")];
	} else chars = hanziChars;
	const { tones: surface } = applySandhi(pinyin, chars.length === pinyin.length ? chars : undefined);
	if (surface.length !== citation.length) return { pinyin: citation.map((tone, i) => withTone(pinyin[i]!, tone)), chars, tones: citation, surface: citation };
	return { pinyin, chars, tones: citation, surface };
}

interface TimedSyllable extends RecognizedSyllable { start?: number; end?: number }

/** Attach whisper token times to recognized syllables by distributing each token's window over its hanzi. */
function withTokenTimes(syllables: RecognizedSyllable[], tokens: AsrToken[] | undefined): TimedSyllable[] {
	if (!tokens?.length) return syllables;
	const charTimes: { start: number; end: number }[] = [];
	for (const token of tokens) {
		const chars = [...token.text].filter(ch => CJK_ONLY.test(ch));
		if (!chars.length || token.fromMs === undefined || token.toMs === undefined) continue;
		const span = Math.max(10, token.toMs - token.fromMs);
		chars.forEach((_, index) => {
			charTimes.push({ start: token.fromMs! + (span * index) / chars.length, end: token.fromMs! + (span * (index + 1)) / chars.length });
		});
	}
	let cursor = 0;
	return syllables.map(syllable => {
		const chars = [...syllable.chars].filter(ch => CJK_ONLY.test(ch)).length || 1;
		const slice = charTimes.slice(cursor, cursor + chars);
		cursor += chars;
		if (!slice.length) return syllable;
		return { ...syllable, start: slice[0]!.start / 1000, end: slice[slice.length - 1]!.end / 1000 };
	});
}

/** Split the contour across syllables. Prefer recognized timing, then interpolate the gaps, then a flat split. */
export function syllableWindows(count: number, steps: AlignmentStep[], heard: TimedSyllable[], pitch: PitchInfo | null, acoustic?: AcousticSegmentation | null, phoneWindows?: { start: number; end: number }[] | null): { start: number; end: number }[] {
	if (!pitch || count === 0) return [];
	const total = pitch.endSeconds - pitch.startSeconds;
	if (total <= 0) return [];
	const voicedCount = (window: { start: number; end: number }): number => {
		if (!pitch.voiced?.length) return Math.round((window.end - window.start) * 100);
		const from = Math.max(0, Math.round(((window.start - pitch.startSeconds) / total) * (pitch.voiced.length - 1)));
		const to = Math.min(pitch.voiced.length, Math.round(((window.end - pitch.startSeconds) / total) * (pitch.voiced.length - 1)) + 1);
		let found = 0;
		for (let index = from; index < to; index++) if (pitch.voiced[index]) found++;
		return found;
	};
	// A syllable whose aligned window caught a consonant has no pitch samples. Widen it a little at a
	// time (never past the neighbouring window centres) until it contains voiced pitch; interpolation
	// across a whole syllable is not evidence.
	const ensureVoiced = (windows: { start: number; end: number }[]): { start: number; end: number }[] => windows.map((window, index) => {
		let candidate = { ...window };
		const low = index > 0 ? (windows[index - 1]!.start + windows[index - 1]!.end) / 2 : pitch.startSeconds;
		const high = index + 1 < windows.length ? (windows[index + 1]!.start + windows[index + 1]!.end) / 2 : pitch.endSeconds;
		for (let step = 0; step < 5 && voicedCount(candidate) < 3; step++) {
			candidate = { start: Math.max(low, candidate.start - 0.02), end: Math.min(high, candidate.end + 0.02) };
		}
		return candidate;
	});
	if (phoneWindows && phoneWindows.length === count) {
		return ensureVoiced(phoneWindows.map(window => ({
			start: Math.max(pitch.startSeconds, Math.min(pitch.endSeconds, window.start)),
			end: Math.max(pitch.startSeconds + 0.02, Math.min(pitch.endSeconds, window.end)),
		})));
	}
	if (acoustic && acoustic.windows.length === count) {
		return ensureVoiced(acoustic.windows.map(window => ({
			start: Math.max(pitch.startSeconds, Math.min(pitch.endSeconds, window.start)),
			end: Math.max(pitch.startSeconds + 0.02, Math.min(pitch.endSeconds, window.end)),
		})));
	}
	const anchors = new Map<number, { start: number; end: number }>();
	for (const step of steps) {
		const item = step.recognized >= 0 ? heard[step.recognized] : undefined;
		if (!item || item.start === undefined || item.end === undefined) continue;
		const start = Math.max(pitch.startSeconds, Math.min(pitch.endSeconds, item.start));
		const end = Math.max(start + 0.02, Math.min(pitch.endSeconds, item.end));
		anchors.set(step.target, { start, end });
	}
	const sorted = [...anchors.entries()].sort((a, b) => a[0] - b[0]);
	const anchorStart = Math.min(...sorted.map(([, window]) => window.start));
	const anchorEnd = Math.max(...sorted.map(([, window]) => window.end));
	if (!sorted.length || anchorEnd - anchorStart < total * 0.75) {
		const size = total / count;
		return Array.from({ length: count }, (_, i) => ({ start: pitch.startSeconds + i * size, end: pitch.startSeconds + (i + 1) * size }));
	}
	const windows: { start: number; end: number }[] = Array.from({ length: count }, () => ({ start: 0, end: 0 }));
	for (const [index, window] of sorted) windows[index] = window;
	for (let i = 0; i < count; i++) {
		if (sorted.some(([index]) => index === i)) continue;
		let previous: { index: number; end: number } = { index: -1, end: pitch.startSeconds };
		let next: { index: number; start: number } = { index: count, start: pitch.endSeconds };
		for (const [index, window] of sorted) {
			if (index < i) previous = { index, end: window.end };
			else if (index > i) { next = { index, start: window.start }; break; }
		}
		const from = Math.max(pitch.startSeconds, previous.end);
		const to = Math.max(from + 0.02, Math.min(pitch.endSeconds, next.start));
		const slots = next.index - previous.index - 1;
		const size = (to - from) / Math.max(1, slots);
		const slot = i - previous.index - 1;
		windows[i] = { start: from + slot * size, end: from + (slot + 1) * size };
	}
	return windows;
}

const mean = (values: number[]): number => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const TONE_WINDOW_OFFSETS = [0, -0.035, 0.035] as const;

interface PreparedContours {
	rawSets: (number[] | null)[][];
	voicedSets: (boolean[] | null)[][];
	centres: number[];
	zSets: (number[] | null)[][];
}

/** Slice each target window at the aligned position and two small offsets, resample, detrend and
 * z-score. Shared by the live scorer and the feature extractor so training and serving cannot drift. */
function prepareContours(input: ScoreInput, windows: { start: number; end: number }[]): PreparedContours {
	const pitch = input.pitch;
	if (!pitch) return { rawSets: windows.map(() => []), voicedSets: windows.map(() => []), centres: [], zSets: [] };
	const sliceSets = TONE_WINDOW_OFFSETS.map(offset => windows.map(window => sliceLevels(pitch, {
		start: Math.max(pitch.startSeconds, window.start + offset),
		end: Math.min(pitch.endSeconds, window.end + offset),
	})));
	const rawSets = sliceSets.map(slices => slices.map(slice => slice ? resample(slice.levels, 24) : null));
	const voicedSets = sliceSets.map(slices => slices.map(slice => slice ? resampleMask(slice.voiced, 24) : null));
	const centres = windows.map(window => (window.start + window.end) / 2);
	const zSets = rawSets.map(raw => zScoreContours(input.detrend === false ? raw : detrendContours(raw, centres)));
	return { rawSets, voicedSets, centres, zSets };
}

/** One syllable's model input plus the metadata a trainer or calibration report needs. */
export interface ToneModelRow {
	index: number;
	features: number[];
	surfaceTone: Tone;
	citationTone: Tone;
	duration: number;
	voicedRatio: number;
	voicedSeconds: number;
	/** Detrended, z-scored contour used for the vector (diagnostics only). */
	contour: number[];
}

/** Build the learned model's input rows for an attempt, using exactly the live window/slice path.
 * Used by `scripts/tone-model-data.ts` and the calibration script; `scoreAttempt` builds the same rows
 * inline for the syllables it reports. */
export function toneModelRows(input: ScoreInput): ToneModelRow[] {
	const { pinyin, tones, surface } = targetSyllables(input.target, input.syllabify);
	const targetParsed = pinyin.map(syllable => parseSyllable(syllable));
	const heard = withTokenTimes(input.syllabify(normalizeHanzi(input.recognition.text)), input.recognition.tokens);
	const heardParsed = heard.map(item => (item.pinyin ? parseSyllable(item.pinyin) : null));
	const steps = alignSyllables(targetParsed, heardParsed);
	const windows = syllableWindows(pinyin.length, steps, heard, input.pitch ?? null, input.acoustic, input.phone?.alignment?.windows ?? null);
	const prepared = prepareContours(input, windows);
	const pitch = input.pitch;
	const energyCentre = pitch?.energy?.length ? mean(pitch.energy) : 0;
	const energySpread = pitch?.energy?.length
		? Math.sqrt(mean(pitch.energy.map(value => (value - energyCentre) ** 2)))
		: 0;
	const rows: ToneModelRow[] = [];
	for (let index = 0; index < pinyin.length; index++) {
		const contour = prepared.zSets[0]?.[index] ?? null;
		const voiced = prepared.voicedSets[0]?.[index] ?? null;
		const window = windows[index];
		if (!contour || !voiced || !window || !pitch) continue;
		const duration = Math.max(0, window.end - window.start);
		const voicedRatio = voiced.length ? voiced.filter(Boolean).length / voiced.length : 0;
		const features = toneModelFeatures({
			contour, voiced, duration,
			energy: sliceEnergy(pitch, window),
			energyCentre, energySpread,
			previous: surface[index - 1], next: surface[index + 1],
			index, length: pinyin.length,
			previousContour: prepared.zSets[0]?.[index - 1] ?? null,
			nextContour: prepared.zSets[0]?.[index + 1] ?? null,
		});
		if (!features) continue;
		rows.push({
			index, features, surfaceTone: surface[index]!, citationTone: tones[index]!,
			duration, voicedRatio, voicedSeconds: duration * voicedRatio, contour,
		});
	}
	return rows;
}

/** Score one attempt. Pure: no I/O, no clock, no globals. */
export function scoreAttempt(input: ScoreInput): ScoreResult {
	const normalized = normalizeHanzi(input.recognition.text);
	const { pinyin, chars, tones, surface } = targetSyllables(input.target, input.syllabify);
	const targetParsed = pinyin.map(syllable => parseSyllable(syllable));
	const heard = withTokenTimes(input.syllabify(normalized), input.recognition.tokens);
	const heardParsed = heard.map(item => (item.pinyin ? parseSyllable(item.pinyin) : null));
	const steps = alignSyllables(targetParsed, heardParsed);
	const windows = syllableWindows(pinyin.length, steps, heard, input.pitch ?? null, input.acoustic, input.phone?.alignment?.windows ?? null);
	const targetChars = [...input.target.hanzi].filter(ch => CJK_ONLY.test(ch));
	const heardChars = [...normalized].filter(ch => CJK_ONLY.test(ch));
	const overlap = lcsLength(targetChars, heardChars) / Math.max(1, targetChars.length);

	const syllables: SyllableResult[] = [];
	const feedback: string[] = [];
	const referenceSets = input.references ?? (input.reference ? [input.reference] : []);
	// Keep the Chao-level contours for the plot, and a per-utterance z-score version for scoring.
	// A phone boundary is approximate; score the syllable at three small offsets and accept the best
	// consistent reading. A correct tone survives one offset that catches its vowel; a wrong tone does
	// not become the target at any offset.
	const { rawSets, voicedSets, zSets } = prepareContours(input, windows);
	const rawLearners = rawSets[0] ?? [];
	const learnerVoiced = voicedSets[0] ?? [];
	const zLearners = zSets[0] ?? [];
	const zReferences = referenceSets.map(set => zScoreContours((set ?? []).map(contour => contour ? resample(contour, 24) : null)));
	const pitchEnergyCentre = input.pitch?.energy?.length ? mean(input.pitch.energy) : 0;
	const pitchEnergySpread = input.pitch?.energy?.length
		? Math.sqrt(mean(input.pitch.energy.map(value => (value - pitchEnergyCentre) ** 2)))
		: 0;
	for (let i = 0; i < pinyin.length; i++) {
		const targetParsedSyllable = targetParsed[i] ?? null;
		const step = steps[i] ?? { target: i, recognized: -1 };
		const heardSyllable = step.recognized >= 0 ? heard[step.recognized] : undefined;
		const heardParsedSyllable = step.recognized >= 0 ? heardParsed[step.recognized] ?? null : null;
		const character = chars[i] ?? "";
		const targetBase = targetParsedSyllable?.base ?? stripTone(pinyin[i]!).base;
		const targetDisplay = withTone(pinyin[i]!, tones[i]!);
		// Character identity is stronger than the recognized pinyin: the dictionary's reading for that
		// character (or word) may be a polyphone or an erhua form, and the target tells us which reading
		// the learner meant. This is what stops 便宜 → biàn and 儿 → ǎnr false errors.
		const identity = !!targetParsedSyllable && !!heardSyllable && heardSyllable.known && character.length > 0 && heardSyllable.chars === character;
		const gopScore = input.gop?.syllables[i] ?? null;
		const gopRejects = gopScore !== null && gopScore < 35;
		const acousticScore = input.acousticScores?.[i] ?? null;
		const phoneEvidence = input.phone?.syllables[i] ?? null;
		const phoneAll = phoneEvidence?.all ?? null;
		const phoneScore = phoneMarginScore(phoneAll);
		let heardDisplay = heardSyllable?.pinyin || null;
		let effectiveHeard = heardParsedSyllable;
		let initialOk = !!targetParsedSyllable && !!heardParsedSyllable && targetParsedSyllable.initial === heardParsedSyllable.initial;
		let finalOk = !!targetParsedSyllable && !!heardParsedSyllable && targetParsedSyllable.final === heardParsedSyllable.final;
		if (identity && targetParsedSyllable) {
			effectiveHeard = targetParsedSyllable;
			heardDisplay = pinyin[i]!;
			initialOk = true;
			finalOk = true;
		}
		let baseScore = 0;
		if (effectiveHeard && targetParsedSyllable) {
			if (targetParsedSyllable.base === effectiveHeard.base) baseScore = 100;
			else if (initialOk && finalOk) baseScore = 96;
			else if (initialOk) baseScore = 58;
			else if (finalOk) baseScore = 50;
			else if (NEAR_FINALS[`${targetParsedSyllable.final}/${effectiveHeard.final}`]) baseScore = 30;
			else baseScore = 12;
		}
		if (!input.phone && (gopRejects || (acousticScore !== null && acousticScore < 55))) baseScore = Math.min(baseScore, 55);
		if (acousticScore !== null && acousticScore >= 70) baseScore = Math.max(baseScore, Math.round(acousticScore * 0.9));
		const notes: string[] = [];
		const initialHint = initialOk ? undefined : pairHint(INITIAL_HINTS, targetParsedSyllable?.initial ?? "", effectiveHeard?.initial ?? "");
		const finalHint = finalOk ? undefined : pairHint(FINAL_HINTS, targetParsedSyllable?.final ?? "", effectiveHeard?.final ?? "");
		// The recogniser heard a different character. Even when its reading is a perfect homophone,
		// the transcript cannot confirm the target word (会塌的 heard as 会他的). Only a clearly
		// positive phoneme-CTC margin may treat the substituted syllable as confirmed; without the
		// phoneme model a substitution is not a sounds pass.
		const substituted = !!heardSyllable && !!character && heardSyllable.known && heardSyllable.chars !== character;
		const phoneConfirmsSubstitution = phoneAll !== null && phoneAll >= 0.12;
		const heardToneForSounds = heardParsedSyllable?.tone ?? null;
		const sameTone = heardToneForSounds === null || heardToneForSounds === surface[i]! || heardToneForSounds === tones[i]!;
		const homophone = !!heardSyllable && HOMOPHONE_GROUPS.some(group => group.includes(character) && group.includes(heardSyllable.chars));
		// A same-segment substitution whose tone differs is a tone question, not a sound error: the
		// phones were heard, the recogniser just chose another character. A perfect homophone that is
		// not a common spelling variant (塌 → 他) is a different word and keeps the stricter rule.
		const functionSwap = !!heardSyllable && FUNCTION_CHARS.has(character) !== FUNCTION_CHARS.has(heardSyllable.chars);
		const substitutionNeedsPhone = substituted && initialOk && finalOk && sameTone && !homophone && functionSwap;
		const asrSounds = !!heardSyllable && (identity || (initialOk && finalOk && !substitutionNeedsPhone) || (substituted && phoneConfirmsSubstitution));
		if (!heardSyllable) notes.push(`${character || targetDisplay} (${targetDisplay}) was not heard — say it clearly, a little slower.`);
		else if (substituted && !phoneConfirmsSubstitution) notes.push(`${character || targetDisplay} was heard as ${heardDisplay ?? "a different character"} — the words differ, and the sounds do not confirm ${targetDisplay}; say it once more clearly.`);
		else if (phoneAll !== null && phoneAll < -0.12) notes.push(`${character || targetDisplay} did not sound like the target syllable (${targetDisplay}); the phoneme model preferred a different initial or final.`);
		else if (phoneAll !== null && !asrSounds && phoneAll > 0.03) notes.push(`${character || targetDisplay} matched the target sounds but the recogniser heard ${heardDisplay ?? "something else"} — trust the sounds, not the transcript.`);
		else if (!input.phone && gopRejects && identity) notes.push(`${character || targetDisplay} was recognised as the right word, but the vowel or consonant did not match the target (${targetDisplay}) — the recogniser may have filled it in from context.`);
		else if (!initialOk && targetParsedSyllable?.initial) notes.push(`${character || targetDisplay} sounded like ${heardDisplay ?? "?"} — ${initialHint}.`);
		else if (!finalOk && targetParsedSyllable) notes.push(`${character || targetDisplay} sounded like ${heardDisplay ?? "?"} — ${finalHint}.`);

		let tone: ToneCheck | null = null;
		const context = { next: surface[i + 1], previous: surface[i - 1] };
		const window = windows[i];
		const zLearner = zLearners[i] ?? null;
		if (input.pitch && zLearner) {
			const duration = window ? Math.max(0, window.end - window.start) : 0;
			const candidates = zSets.flatMap((set, offset) => {
				const contour = set[i];
				if (!contour) return [];
				const mask = voicedSets[offset]?.[i] ?? null;
				const voicedRatio = mask && mask.length ? mask.filter(Boolean).length / mask.length : 1;
				return [scoreTone(contour, surface[i]!, context, tones[i]!, duration, {
					voicing: { ratio: voicedRatio, seconds: duration * voicedRatio },
					utteranceSyllables: pinyin.length,
					position: i === pinyin.length - 1 ? "final" : i === 0 ? "initial" : "middle",
				})];
			});
			// Accept the best consistent reading across the offsets: a correct tone survives at least one
			// window that catches its vowel, while a boundary artefact at one offset is not a reason to
			// reject a native speaker.
			const passing = candidates.find(candidate => candidate.pass);
			const verdict = passing ?? [...candidates].sort((a, b) => b.confidence - a.confidence)[0] ?? scoreTone(zLearner, surface[i]!, context, tones[i]!, duration, { utteranceSyllables: pinyin.length });
			let reference: number[] | null = null;
			let shadow: { score: number; correlation: number } | null = null;
			for (let set = 0; set < zReferences.length; set++) {
				const candidate = zReferences[set]?.[i];
				if (!candidate?.length) continue;
				const measured = scoreShadow(zLearner, candidate);
				if (!shadow || measured.score > shadow.score) {
					shadow = measured;
					reference = referenceSets[set]?.[i] ?? null;
				}
			}
			const shadowPass = !!shadow && shadow.score >= 80 && shadow.correlation >= 0.5;
			const mask = learnerVoiced[i] ?? null;
			const modelFeatures = input.toneModel && window && input.pitch
				? toneModelFeatures({
					contour: zLearner, voiced: mask ?? Array(zLearner.length).fill(true), duration,
					energy: sliceEnergy(input.pitch, window), energyCentre: pitchEnergyCentre, energySpread: pitchEnergySpread,
					previous: surface[i - 1], next: surface[i + 1], index: i, length: pinyin.length,
					previousContour: zLearners[i - 1] ?? null, nextContour: zLearners[i + 1] ?? null,
				})
				: null;
			const modelVerdict = input.toneModel && modelFeatures
				? judgeToneModel(input.toneModel, modelFeatures, [surface[i]!, tones[i]!], pinyin.length)
				: null;
			// Whisper's text is usually repaired to the intended word, so its character identity is
			// stronger evidence than its tone marks. When it heard a different character whose tone is
			// neither the surface nor the citation tone, that is still useful evidence: it caught a
			// minimal pair the language model did not repair.
			const heardTone = heardParsedSyllable?.tone ?? null;
			const allowedTones = new Set<Tone>([surface[i]!, tones[i]!]);
			// Whisper's tone marks are a language-model guess; they never decide the pitch verdict. They
			// are kept only for a note when the pitch itself is also ambiguous.
			const asrToneMismatch = !!heardSyllable && !!heardParsedSyllable && !!character && heardSyllable.known
				&& heardSyllable.chars !== character && heardTone !== null && !allowedTones.has(heardTone);
			// 一 and 不 are written with their citation tone and realised by sandhi; both readings are
			// acceptable unless the recogniser heard a different character with a different tone.
			const sandhiParticle = (character === "一" || character === "不") && tones[i] !== surface[i];
			const anyUncertain = !passing && candidates.some(candidate => candidate.uncertain);
			// A shadow match can rescue an intonation-shaped realisation, but not a clear direction
			// contradiction (a level second tone, a level neutral tone, a third tone that falls like a
			// fourth). Those are the cases where the model voice's own contour is not the best judge.
			const hardContradiction = verdict.reasons.some(reason =>
				reason === "stayed level instead of rising"
				|| reason === "fell like a fourth tone"
				|| reason === "carried a full tone instead of staying neutral");
			const rulePass = verdict.pass || (shadowPass && !hardContradiction) || sandhiParticle;
			// The learned classifier is the primary verdict once a window has usable pitch; the old
			// rules decide weak/contaminated windows and are the fallback when no asset is shipped.
			const modelDecides = !!modelVerdict && !verdict.weak;
			const modelGate = input.toneModel?.mode === "gate";
			const modelFail = modelDecides && modelVerdict.fail;
			const pass = modelGate ? (rulePass && !modelFail) : modelDecides ? !modelVerdict.fail : rulePass;
			const uncertain = modelDecides && !modelGate ? false : (passing ? false : (verdict.uncertain || anyUncertain)) && !shadowPass;
			const reasons = modelDecides && modelVerdict && (!modelGate || rulePass)
				? (modelVerdict.fail ? [`the pitch sounded like tone ${modelVerdict.bestOther}`] : [])
				: verdict.reasons;
			const hint = modelDecides && modelVerdict
				? (pass && modelVerdict.bestOther !== null && modelVerdict.bestOtherProbability >= 0.25
					&& modelVerdict.bestOtherProbability >= modelVerdict.targetProbability * 0.75 ? modelVerdict.bestOther : null)
				: verdict.hint;
			if (asrToneMismatch && !pass && !modelDecides) reasons.push(`the recognizer's tone guess was ${heardTone}, but the pitch decides`);
			tone = {
				score: pass ? Math.max(verdict.score, modelDecides && modelVerdict ? Math.round(60 + 35 * modelVerdict.targetProbability) : shadow?.score ?? 0) : Math.min(verdict.score, 55),
				pass, uncertain, heardAs: modelDecides && modelVerdict && (!modelGate || modelFail) ? modelVerdict.best : verdict.heardAs, chao: chaoLabel(surface[i]!, context),
				contour: rawLearners[i] ?? null, reference, shadowScore: shadow?.score ?? null, shadowPass,
				confidence: modelDecides && modelVerdict && (!modelGate || modelFail) ? (modelVerdict.fail ? modelVerdict.bestOtherProbability : modelVerdict.targetProbability) : verdict.confidence,
				voicedRatio: verdict.voicedRatio, weak: verdict.weak, hint,
				primary: candidates[0] ? { pass: candidates[0].pass, uncertain: candidates[0].uncertain, confidence: candidates[0].confidence, reasons: candidates[0].reasons, strengths: candidates[0].strengths } : undefined,
				features: verdict.features, feedback: reasons,
				model: modelVerdict ? { probabilities: modelVerdict.probabilities, target: modelVerdict.targetProbability, bestOther: modelVerdict.bestOther, bestOtherProbability: modelVerdict.bestOtherProbability } : null,
			};
			if (!pass && !uncertain) feedback.push(`${character || targetDisplay}: ${reasons.join("; ")}.`);
			else if (!pass && uncertain) feedback.push(`${character || targetDisplay}: I couldn't judge the tone confidently.`);
			else if (!modelDecides && shadowPass && !verdict.pass) feedback.push(`${character || targetDisplay} followed the model voice ✓`);
		} else if (input.pitch) {
			// A pitch contour exists but this syllable's aligned window was too short to sample. That is
			// missing evidence, not evidence of a wrong tone; report it as uncertain rather than failing.
			tone = {
				score: 0, pass: false, uncertain: true, heardAs: surface[i]!, chao: chaoLabel(surface[i]!, context),
				contour: null, reference: null, shadowScore: null, shadowPass: false, confidence: 0.1,
				features: null, hint: null, feedback: ["the syllable was too short or too weakly voiced to judge the tone"],
			};
			feedback.push(`${character || targetDisplay}: I couldn't judge the tone confidently.`);
		}
		let soundsOk = asrSounds && (!!input.phone || !gopRejects);
		let soundsUncertain = false;
		let soundsSource: SyllableResult["soundsSource"] = identity ? "lexicon" : heardSyllable ? "asr" : "none";
		if (!heardSyllable) {
			if (phoneAll !== null && phoneAll > 0.03) { soundsOk = true; soundsSource = "phone"; }
			else if (acousticScore !== null && acousticScore >= 55) { soundsOk = true; soundsSource = "acoustic"; }
			else soundsOk = false;
		} else if (phoneAll !== null) {
			soundsSource = "phone";
			if (asrSounds) {
				// Only a clear phoneme disagreement may overrule a correct character/segment match.
				// A repaired initial is only suspicious when the whole syllable is weak. A high overall
				// margin means the phone model supports the target, even if this one contrast is not its
				// strongest; do not fail a correct syllable on that alone.
				const repairedInitial = !!targetParsedSyllable?.initial && /^(zh|z|ch|c|sh|s|n|l|f|h)$/.test(targetParsedSyllable.initial)
					&& phoneEvidence?.initial !== null && phoneEvidence?.initial !== undefined && phoneEvidence.initial < -0.02
					&& phoneAll < 0.06;
				if (phoneAll < -0.12 || (repairedInitial && !identity)) soundsOk = false;
				else if (identity) soundsSource = "lexicon";
			} else if (substituted && phoneConfirmsSubstitution) {
				// A homophone substitution: the transcript is a different word, but the phoneme model
				// places the target's phones clearly above every competitor. This is the only evidence
				// that can confirm a syllable the recogniser wrote as another character.
				soundsOk = true;
			} else {
				// The recogniser heard a different segment. Its phone-level confusion is the verdict;
				// the phoneme margin is reported as supporting evidence, not used to override it.
				soundsOk = false;
			}
		} else if (acousticScore !== null) {
			soundsOk = acousticScore >= 55;
			soundsSource = "acoustic";
		}
		if (soundsOk && !notes.length) feedback.push(`${character || targetDisplay} sounded like ${heardDisplay ?? targetDisplay} ✓`);
		feedback.push(...notes);
		syllables.push({
			character, target: pinyin[i]!, surface: withTone(pinyin[i]!, surface[i]!), targetBase, targetTone: tones[i]!, surfaceTone: surface[i]!,
			heard: heardDisplay, heardBase: effectiveHeard?.base ?? null,
			initial: { target: targetParsedSyllable?.initial ?? "", heard: effectiveHeard?.initial ?? null, ok: initialOk, hint: initialHint },
			final: { target: targetParsedSyllable?.final ?? "", heard: effectiveHeard?.final ?? null, ok: finalOk, hint: finalHint },
			tone, intelligible: soundsOk, soundsOk, soundsUncertain,
			uncertain: soundsUncertain || tone?.uncertain === true,
			soundsSource,
			acousticScore: phoneScore ?? acousticScore, phoneScore, baseScore, notes,
		});
	}

	const pronunciation = Math.round(mean(syllables.map(s => s.baseScore)));
	const toneScores = syllables.flatMap(s => (s.tone ? [s.tone.score] : []));
	const toneAverage = toneScores.length ? Math.round(mean(toneScores)) : null;
	const spokenMatch = mean(syllables.map(s => s.baseScore)) / 100;
	const intelligibility = Math.round(100 * (0.7 * spokenMatch + 0.3 * overlap));
	const weighted = toneAverage === null ? 0.5 * intelligibility + 0.5 * pronunciation : 0.5 * intelligibility + 0.3 * pronunciation + 0.2 * toneAverage;
	const score = Math.round(weighted);
	const extraHeard = Math.max(0, input.extraHeard ?? 0);
	const soundsPass = syllables.length > 0 && extraHeard === 0 && syllables.every(s => s.soundsOk || s.soundsUncertain);
	const tonesScored = syllables.some(s => s.tone !== null);
	const tonesPass = syllables.length > 0 && syllables.every(s => s.tone?.pass === true || s.tone?.uncertain === true);
	const uncertainCount = syllables.filter(s => s.soundsUncertain || s.tone?.uncertain).length;
	const hintCount = syllables.filter(s => s.tone?.hint).length;
	const pass = score >= 70 && intelligibility >= 60 && soundsPass && tonesPass;

	const tokenProbabilities = (input.recognition.tokens ?? [])
		.filter(token => [...token.text].some(ch => CJK_ONLY.test(ch)))
		.map(token => token.probability)
		.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
	const asrConfidence = tokenProbabilities.length ? mean(tokenProbabilities) : null;
	const recognizedCount = syllables.filter(s => s.intelligible).length;
	const recognizedPinyin = heard.map(s => s.pinyin || "?").join(" ");

	const confidenceNotes: string[] = [];
	if (asrConfidence !== null) confidenceNotes.push(`Recognizer token confidence: ${(asrConfidence * 100).toFixed(0)}%.`);
	if (input.pitch && !input.pitch.calibrated) confidenceNotes.push("Pitch was judged against a range estimated from this recording. Calibrate your range in Sounds for reliable tone scores.");
	if (!input.pitch) confidenceNotes.push("No pitch contour was available, so tones were not scored and this attempt cannot pass.");
	const phoneScores = input.phone?.syllables.map(item => phoneMarginScore(item.all)).filter((value): value is number => value !== null) ?? [];
	if (phoneScores.length) confidenceNotes.push(`Phoneme check: ${input.phone!.syllables.length} syllables (lowest ${Math.round(Math.min(...phoneScores))}/100).`);
	else if (input.gop) confidenceNotes.push(`Segmental check: ${input.gop.method} (lowest syllable ${Math.round(Math.min(...input.gop.syllables))}/100).`);
	if (uncertainCount) confidenceNotes.push(`${uncertainCount} syllable${uncertainCount === 1 ? "" : "s"} could not be judged confidently.`);
	if (extraHeard) confidenceNotes.push(`The recogniser heard ${extraHeard} more syllable${extraHeard === 1 ? "" : "s"} than the target.`);
	let confidence: ScoreResult["confidence"] = "high";
	if (asrConfidence === null) confidence = "medium";
	if (asrConfidence !== null && (asrConfidence < 0.55 || intelligibility < 45)) confidence = "low";
	else if ((asrConfidence !== null && asrConfidence < 0.78) || !input.pitch || (input.pitch && !input.pitch.calibrated) || recognizedCount < pinyin.length) confidence = "medium";
	if (!normalized.trim()) { confidence = "low"; confidenceNotes.push("The recognizer returned no text at all."); }

	const summary = !normalized.trim()
		? "I could not make out any Chinese. Check the microphone level, then try again."
		: pass
			// Native acceptance is validated; catching wrong tones is not (see docs/speech.md). The pass text claims only
			// what the checker establishes: the words were understood and no tone was clearly wrong.
			? `Understood — the recognizer heard “${normalized}” (${recognizedPinyin}) and no sound or tone was clearly wrong.${hintCount ? ` Check the ${hintCount === 1 ? "syllable" : `${hintCount} syllables`} marked “sounded closer to…”.` : ""}${uncertainCount ? ` I could not judge ${uncertainCount} syllable${uncertainCount === 1 ? "" : "s"} confidently.` : ""} The tone check is lenient: compare your pitch line with the model's.`
			: !tonesScored
				? `Not yet — I could not hear a pitch contour, so the tones were not scored. The recognizer heard “${normalized}”${recognizedPinyin ? ` (${recognizedPinyin})` : ""}; record again with a steady voice.`
				: !soundsPass
					? `Not yet — some sounds were not clear. The recognizer heard “${normalized}”${recognizedPinyin ? ` (${recognizedPinyin})` : ""}.`
					: tonesScored && !tonesPass
						? `Not yet — the tones were off. The recognizer heard “${normalized}”${recognizedPinyin ? ` (${recognizedPinyin})` : ""}; fix the tone lines below.`
						: `Close — the sounds and tones matched, but the overall score was ${score}/100. Try once more at a steady pace.`;

	const uniqueFeedback = [...new Set(feedback)].slice(0, 7);
	return {
		score, intelligibility, pronunciation, tone: toneAverage, syllables,
		recognizedText: normalized, recognizedPinyin, confidence, confidenceNotes,
		soundsPass, tonesPass, tonesScored,
		gop: input.phone
			? { available: true, method: "onnx-ipa-ctc", syllables: input.phone.syllables.map(item => phoneMarginScore(item.all) ?? 0), min: Math.min(...input.phone.syllables.map(item => phoneMarginScore(item.all) ?? 0)) }
			: input.gop ? { available: true, method: input.gop.method, syllables: input.gop.syllables, min: Math.min(...input.gop.syllables) } : null,
		feedback: uniqueFeedback, summary,
		pass,
	};
}
