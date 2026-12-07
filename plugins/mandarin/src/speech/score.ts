/** Pure pronunciation scoring: target (hanzi + pinyin) versus whisper output plus a pitch contour.
 *
 * Tones are judged from the pitch contour only. Whisper's text is used for *which syllables* were heard
 * and when, never for tone: its tone marks would merely repeat its language model's guess. The contour is
 * split per target syllable using whisper token offsets when available and an even split otherwise, then
 * scored against the sandhi-applied target with the existing Chao-level scorer in `pitch.ts`.
 */
import {
	scoreContour, targetContour, resample, chaoLabel, type ToneScore,
} from "../pitch.ts";
import {
	applySandhi, parseSyllable, splitPinyin, stripTone, withTone, type ParsedSyllable, type Tone,
} from "../pinyin.ts";
import { normalizeHanzi } from "./hanzi.ts";
import type { RecognizedSyllable, Syllabifier } from "./lexicon.ts";

// ---- inputs ---------------------------------------------------------------------------

export interface SpeechTarget { hanzi: string; pinyin?: string }

export interface AsrToken { text: string; probability?: number; fromMs?: number; toMs?: number }
export interface AsrText { text: string; tokens?: AsrToken[] }

export interface PitchInfo {
	/** Chao levels over the voiced part of the recording, equal time spacing. */
	levels: number[];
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
	baseScore: number;
	notes: string[];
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
	const { tones: surface } = applySandhi(pinyin, hanziChars.length === pinyin.length ? hanziChars : undefined);
	if (surface.length !== citation.length) return { pinyin: citation.map((tone, i) => withTone(pinyin[i]!, tone)), chars: hanziChars, tones: citation, surface: citation };
	return { pinyin, chars: hanziChars, tones: citation, surface };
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
export function syllableWindows(count: number, steps: AlignmentStep[], heard: TimedSyllable[], pitch: PitchInfo | null): { start: number; end: number }[] {
	if (!pitch || count === 0) return [];
	const total = pitch.endSeconds - pitch.startSeconds;
	if (total <= 0) return [];
	const anchors = new Map<number, { start: number; end: number }>();
	for (const step of steps) {
		const item = step.recognized >= 0 ? heard[step.recognized] : undefined;
		if (!item || item.start === undefined || item.end === undefined) continue;
		const start = Math.max(pitch.startSeconds, Math.min(pitch.endSeconds, item.start));
		const end = Math.max(start + 0.02, Math.min(pitch.endSeconds, item.end));
		anchors.set(step.target, { start, end });
	}
	const sorted = [...anchors.entries()].sort((a, b) => a[0] - b[0]);
	if (!sorted.length) {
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

function sliceLevels(pitch: PitchInfo, window: { start: number; end: number }): number[] | null {
	const total = pitch.endSeconds - pitch.startSeconds;
	const length = pitch.levels.length;
	if (total <= 0 || length < 4) return null;
	const from = Math.max(0, Math.min(length - 1, Math.round(((window.start - pitch.startSeconds) / total) * (length - 1))));
	const to = Math.max(from + 2, Math.min(length, Math.round(((window.end - pitch.startSeconds) / total) * (length - 1)) + 1));
	if (to - from < 4) return null;
	return pitch.levels.slice(from, to);
}

function describeTone(tone: Tone, check: ToneScore, contour: number[]): { problem: string; tip: string } {
	const spread = Math.max(...contour) - Math.min(...contour);
	if (tone === 3) {
		if (spread < 0.9) return { problem: "came out flat", tip: "dip lower in the middle, then rise" };
		if (check.heardAs === 2) return { problem: "only rose", tip: "start lower so the dip is audible" };
		if (check.heardAs === 4) return { problem: "fell too early", tip: "dip first, then finish on a rise" };
		return { problem: "did not have the full dip", tip: "go down to your lowest comfortable pitch, then back up" };
	}
	if (tone === 2) {
		if (check.heardAs === 3) return { problem: "dipped instead of rising", tip: "start mid and go straight up" };
		return { problem: "did not rise enough", tip: "start in the middle and finish high" };
	}
	if (tone === 4) {
		if (check.heardAs === 2) return { problem: "rose instead of falling", tip: "start high and drop straight down" };
		return { problem: "did not fall fast enough", tip: "start at the top and drop quickly" };
	}
	if (tone === 1) {
		if (check.heardAs === 4) return { problem: "fell away", tip: "hold it high and level" };
		if (check.heardAs === 2) return { problem: "drifted up", tip: "keep it level and high" };
		return { problem: "was not level", tip: "hold one steady high pitch" };
	}
	return { problem: "did not land softly", tip: "keep it short and light, following the previous tone" };
}

function toneFeedback(character: string, tone: Tone, score: ToneScore, contour: number[]): string[] {
	const lines: string[] = [];
	if (score.pass) return lines;
	const described = describeTone(tone, score, contour);
	if (tone === 5) return [`${character} neutral tone ${described.problem} → ${described.tip}.`];
	lines.push(`${character} tone ${tone} ${described.problem} → ${described.tip}.`);
	if (score.height < 0.5) {
		const mean = contour.reduce((sum, value) => sum + value, 0) / Math.max(1, contour.length);
		if (mean < 3) lines.push("Your whole range sounded low for this tone; say it higher in your register.");
	}
	return lines;
}

const mean = (values: number[]): number => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

/** Score one attempt. Pure: no I/O, no clock, no globals. */
export function scoreAttempt(input: ScoreInput): ScoreResult {
	const normalized = normalizeHanzi(input.recognition.text);
	const { pinyin, chars, tones, surface } = targetSyllables(input.target, input.syllabify);
	const targetParsed = pinyin.map(syllable => parseSyllable(syllable));
	const heard = withTokenTimes(input.syllabify(normalized), input.recognition.tokens);
	const heardParsed = heard.map(item => (item.pinyin ? parseSyllable(item.pinyin) : null));
	const steps = alignSyllables(targetParsed, heardParsed);
	const windows = syllableWindows(pinyin.length, steps, heard, input.pitch ?? null);
	const targetChars = [...input.target.hanzi].filter(ch => CJK_ONLY.test(ch));
	const heardChars = [...normalized].filter(ch => CJK_ONLY.test(ch));
	const overlap = lcsLength(targetChars, heardChars) / Math.max(1, targetChars.length);

	const syllables: SyllableResult[] = [];
	const feedback: string[] = [];
	for (let i = 0; i < pinyin.length; i++) {
		const targetParsedSyllable = targetParsed[i] ?? null;
		const step = steps[i] ?? { target: i, recognized: -1 };
		const heardSyllable = step.recognized >= 0 ? heard[step.recognized] : undefined;
		const heardParsedSyllable = step.recognized >= 0 ? heardParsed[step.recognized] ?? null : null;
		const character = chars[i] ?? "";
		const targetBase = targetParsedSyllable?.base ?? stripTone(pinyin[i]!).base;
		const targetDisplay = withTone(pinyin[i]!, tones[i]!);
		const heardDisplay = heardSyllable?.pinyin || null;
		const initialOk = !!targetParsedSyllable && !!heardParsedSyllable && targetParsedSyllable.initial === heardParsedSyllable.initial;
		const finalOk = !!targetParsedSyllable && !!heardParsedSyllable && targetParsedSyllable.final === heardParsedSyllable.final;
		let baseScore = 0;
		if (heardParsedSyllable && targetParsedSyllable) {
			if (targetParsedSyllable.base === heardParsedSyllable.base) baseScore = 100;
			else if (initialOk && finalOk) baseScore = 96;
			else if (initialOk) baseScore = 58;
			else if (finalOk) baseScore = 50;
			else if (NEAR_FINALS[`${targetParsedSyllable.final}/${heardParsedSyllable.final}`]) baseScore = 30;
			else baseScore = 12;
		}
		const notes: string[] = [];
		const initialHint = initialOk ? undefined : pairHint(INITIAL_HINTS, targetParsedSyllable?.initial ?? "", heardParsedSyllable?.initial ?? "");
		const finalHint = finalOk ? undefined : pairHint(FINAL_HINTS, targetParsedSyllable?.final ?? "", heardParsedSyllable?.final ?? "");
		if (!heardSyllable) notes.push(`${character || targetDisplay} (${targetDisplay}) was not heard — say it clearly, a little slower.`);
		else if (!initialOk && targetParsedSyllable?.initial) notes.push(`${character || targetDisplay} sounded like ${heardDisplay ?? "?"} — ${initialHint}.`);
		else if (!finalOk && targetParsedSyllable) notes.push(`${character || targetDisplay} sounded like ${heardDisplay ?? "?"} — ${finalHint}.`);

		let tone: ToneCheck | null = null;
		const context = { next: surface[i + 1], previous: surface[i - 1] };
		const window = windows[i];
		const levels = input.pitch && window ? sliceLevels(input.pitch, window) : null;
		if (input.pitch && levels) {
			const learner = resample(levels, 24);
			const scored = scoreContour(learner, targetContour(surface[i]!, context, 24), surface[i]!, context);
			tone = { score: scored.score, pass: scored.pass, heardAs: scored.heardAs, chao: chaoLabel(surface[i]!, context), contour: learner, feedback: scored.feedback };
			feedback.push(...toneFeedback(character || targetDisplay, surface[i]!, scored, learner));
		}
		if (initialOk && finalOk && !notes.length) feedback.push(`${character || targetDisplay} sounded like ${heardDisplay ?? targetDisplay} ✓`);
		feedback.push(...notes);
		syllables.push({
			character, target: pinyin[i]!, surface: withTone(pinyin[i]!, surface[i]!), targetBase, targetTone: tones[i]!, surfaceTone: surface[i]!,
			heard: heardDisplay, heardBase: heardParsedSyllable?.base ?? null,
			initial: { target: targetParsedSyllable?.initial ?? "", heard: heardParsedSyllable?.initial ?? null, ok: initialOk, hint: initialHint },
			final: { target: targetParsedSyllable?.final ?? "", heard: heardParsedSyllable?.final ?? null, ok: finalOk, hint: finalHint },
			tone, intelligible: baseScore >= 90 && !!heardSyllable, baseScore,
			notes,
		});
	}

	const pronunciation = Math.round(mean(syllables.map(s => s.baseScore)));
	const toneScores = syllables.flatMap(s => (s.tone ? [s.tone.score] : []));
	const toneAverage = toneScores.length ? Math.round(mean(toneScores)) : null;
	const spokenMatch = mean(syllables.map(s => s.baseScore)) / 100;
	const intelligibility = Math.round(100 * (0.7 * spokenMatch + 0.3 * overlap));
	const weighted = toneAverage === null ? 0.5 * intelligibility + 0.5 * pronunciation : 0.5 * intelligibility + 0.3 * pronunciation + 0.2 * toneAverage;
	const score = Math.round(weighted);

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
	if (!input.pitch) confidenceNotes.push("No pitch contour was available, so tones were not scored.");
	let confidence: ScoreResult["confidence"] = "high";
	if (asrConfidence === null) confidence = "medium";
	if (asrConfidence !== null && (asrConfidence < 0.55 || intelligibility < 45)) confidence = "low";
	else if ((asrConfidence !== null && asrConfidence < 0.78) || !input.pitch || (input.pitch && !input.pitch.calibrated) || recognizedCount < pinyin.length) confidence = "medium";
	if (!normalized.trim()) { confidence = "low"; confidenceNotes.push("The recognizer returned no text at all."); }

	const summary = !normalized.trim()
		? "I could not make out any Chinese. Check the microphone level, then try again."
		: recognizedCount === pinyin.length && score >= 70
			? `Clear! The recognizer heard “${normalized}” (${recognizedPinyin}) and matched the target.`
			: `The recognizer heard “${normalized}”${recognizedPinyin ? ` (${recognizedPinyin})` : ""}. ${recognizedCount}/${pinyin.length} target syllables were understood.`;

	const uniqueFeedback = [...new Set(feedback)].slice(0, 7);
	return {
		score, intelligibility, pronunciation, tone: toneAverage, syllables,
		recognizedText: normalized, recognizedPinyin, confidence, confidenceNotes,
		feedback: uniqueFeedback, summary,
		pass: score >= 70 && intelligibility >= 60,
	};
}
