/** Speaker-independent tone scoring from a per-utterance log-F0 z contour.
 *
 * The learner's pitch is z-scored over the whole utterance, so a deep and a high voice describe the same
 * contour. Each syllable is summarised by shape features (start/end height relative to the syllable's
 * own minimum, slope, curvature, the dip and where it sits, and the final rise). A tone fails only when
 * the contour contradicts it in a way that a wrong tone would: a level tone that swoops, a rising tone
 * that falls, a falling tone that rises, or a full tone on a neutral syllable. Ambiguous realisations
 * (a half-third that falls, a question-final fall on a second tone, an emphatic level tone) are marked
 * uncertain instead of wrong.
 */
import type { Tone } from "../pinyin.ts";

export interface ToneContext { next?: Tone; previous?: Tone }

export interface ToneFeatures {
	start: number;
	end: number;
	rise: number;
	slope: number;
	curvature: number;
	min: number;
	max: number;
	range: number;
	minIndex: number;
	dip: number;
	/** Height of the first sample above the syllable minimum. */
	startMin: number;
	/** Height of the last sample above the syllable minimum. */
	endMin: number;
	/** Mean of the last quarter minus the third quarter. */
	finalRise: number;
	voiced: number;
	duration: number;
}

const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

/** Least-squares quadratic coefficient of the contour against normalised time. */
function curvatureOf(values: number[]): number {
	const n = values.length;
	if (n < 3) return 0;
	const ts = values.map((_, i) => i / (n - 1));
	const mt = mean(ts), mv = mean(values);
	let varT = 0, cov = 0;
	for (let i = 0; i < n; i++) { varT += (ts[i]! - mt) ** 2; cov += (ts[i]! - mt) * (values[i]! - mv); }
	const slope = varT ? cov / varT : 0;
	let num = 0, den = 0;
	for (let i = 0; i < n; i++) {
		const t = ts[i]! - mt;
		const residual = values[i]! - (mv + slope * t);
		num += residual * (t * t - mean(ts.map(value => (value - mt) ** 2)));
		den += (t * t - mean(ts.map(value => (value - mt) ** 2))) ** 2;
	}
	return den ? num / den : 0;
}

/** Summarise one z-scored contour. Returns null when there are too few samples to see a shape. */
export function toneFeatures(contour: number[], duration = 0): ToneFeatures | null {
	const values = contour.filter(Number.isFinite);
	if (values.length < 4) return null;
	const n = values.length;
	const ts = values.map((_, index) => index / (n - 1));
	const mt = mean(ts), mv = mean(values);
	let varT = 0, cov = 0;
	for (let i = 0; i < n; i++) { varT += (ts[i]! - mt) ** 2; cov += (ts[i]! - mt) * (values[i]! - mv); }
	const slope = varT ? cov / varT : 0;
	const start = mean(values.slice(0, Math.max(1, Math.round(n * 0.25))));
	const end = mean(values.slice(Math.floor(n * 0.75)));
	const min = Math.min(...values), max = Math.max(...values);
	const minIndex = values.indexOf(min) / (n - 1);
	const range = max - min;
	const third = mean(values.slice(Math.floor(n / 2), Math.floor((3 * n) / 4)));
	const last = mean(values.slice(Math.floor((3 * n) / 4)));
	return {
		start, end, rise: end - start, slope, curvature: curvatureOf(values),
		min, max, range, minIndex, dip: min - Math.max(start, end),
		startMin: values[0]! - min, endMin: values[n - 1]! - min,
		finalRise: last - third, voiced: n, duration,
	};
}

/** `heardAs` for the UI: the tone whose canonical shape is closest to the observed features. */
export function nearestTone(features: ToneFeatures): Tone {
	const scores: { tone: Tone; error: number }[] = [];
	const add = (tone: Tone, error: number) => scores.push({ tone, error });
	add(1, Math.abs(features.slope) * 1.2 + Math.abs(features.rise) * 0.8 + Math.abs(features.curvature) * 0.3);
	add(2, Math.max(0, 0.4 - features.rise) * 1.2 + Math.max(0, -features.slope) * 0.8 + Math.abs(features.minIndex - 0.3) * 0.5);
	add(3, Math.max(0, features.endMin - 0.5) * 0.8 + Math.abs(features.minIndex - 0.65) * 0.6 + Math.max(0, -0.3 - features.start) * 0.4);
	add(4, Math.max(0, features.rise + 0.6) * 0.8 + Math.max(0, -features.slope - 0.4) * 0.7 + Math.max(0, 0.3 - features.start) * 0.5);
	return scores.sort((a, b) => a.error - b.error)[0]!.tone;
}

export interface ToneVerdict {
	score: number;
	pass: boolean;
	uncertain: boolean;
	heardAs: Tone;
	features: ToneFeatures | null;
	reasons: string[];
}

/** Contradictions a wrong tone would produce. A citation/surface pair is passed if either is consistent. */
function contradictions(tone: Tone, features: ToneFeatures): string[] {
	const reasons: string[] = [];
	const falling = features.rise < -0.9 && features.start > 0.1;
	const rising = features.rise > 1.0 && features.minIndex < 0.4;
	const flatHigh = features.range < 0.4 && features.start > 0.7;
	if (tone === 1) {
		if (falling) reasons.push("fell instead of staying level");
		if (rising) reasons.push("rose instead of staying level");
		if (features.range > 2 && features.minIndex > 0.5) reasons.push("moved too much for a level tone");
	}
	if (tone === 2) {
		if (falling) reasons.push("fell instead of rising");
		if (flatHigh) reasons.push("stayed high instead of rising");
		if (features.range < 0.35) reasons.push("stayed level instead of rising");
	}
	if (tone === 3) {
		if (features.range < 0.35) reasons.push("stayed flat instead of dipping");
		if (features.start > 0.55 && features.endMin < 0.5 && features.minIndex > 0.75) reasons.push("started high and fell like a fourth tone");
		if (features.start > 0.1 && features.rise < -1.4 && features.endMin < 0.3) reasons.push("fell like a fourth tone");
		if (flatHigh) reasons.push("stayed high and level instead of dipping");
		if (features.rise > 0.9 && features.minIndex < 0.25) reasons.push("rose like a second tone");
		if (features.startMin < 0.5 && features.endMin > 0.8 && features.rise > 0.2) reasons.push("ended high instead of dipping");
	}
	if (tone === 4) {
		if (features.rise > 0.6 && features.start < 0.5) reasons.push("rose instead of falling");
		if (flatHigh) reasons.push("stayed high and level instead of falling");
		if (features.range < 0.35 || (features.rise > -0.3 && features.range > 0.4)) reasons.push("did not fall");
		if (features.start < -0.6) reasons.push("started too low for a fourth tone");
		// A fourth tone that begins at the middle of the speaker's range and falls is the shape of a
		// third tone; a true fourth tone starts near the top.
		if (features.start > -0.3 && features.start < 0.15 && features.range > 1.2 && features.endMin < 0.3) reasons.push("started too low for a fourth tone");
		if (features.minIndex > 0.25 && features.minIndex < 0.75 && features.endMin > 0.7 && features.startMin > 0.7) reasons.push("dipped instead of falling");
	}
	if (tone === 5 && (features.range > 2.0 || (features.range > 1.2 && features.duration > 0.3 && Math.abs(features.slope) > 1.2))) reasons.push("carried a full tone instead of staying neutral");
	return reasons;
}

/** Score one syllable against a surface tone, with the citation tone as an acceptable variant.
 * `uncertain` is set when the contour is short, weak, or sits between two tones. */
export function scoreTone(contour: number[], surface: Tone, context: ToneContext = {}, citation: Tone = surface, duration = 0): ToneVerdict {
	const features = toneFeatures(contour, duration);
	if (!features || features.voiced < 4 || features.duration > 0 && features.duration < 0.055) {
		return { score: 0, pass: false, uncertain: true, heardAs: surface, features, reasons: ["not enough voiced pitch to judge the tone"] };
	}
	const heardAs = nearestTone(features);
	const surfaceReasons = contradictions(surface, features);
	const citationReasons = citation !== surface ? contradictions(citation, features) : surfaceReasons;
	const reasons = citation !== surface && !citationReasons.length ? [] : surfaceReasons;
	// Intonation and emphasis can produce these on a correct tone: a level tone declining at the
	// end of a phrase, a third tone with an early dip, a fourth tone that starts low after a high
	// neighbour, a question-final second tone. Flag them, but do not fail them.
	const soft = reasons.some(reason =>
		reason === "fell instead of staying level"
		|| reason === "rose like a second tone"
		|| (reason === "did not fall" && features.range < 1.1)
		|| (reason === "started too low for a fourth tone" && features.start < -0.5));
	const uncertain = soft || (reasons.length > 0 && features.range >= 0.35 && (features.range < 0.6 || features.voiced < 8));
	const score = reasons.length ? 55 : 92;
	return { score, pass: reasons.length === 0, uncertain, heardAs, features, reasons };
}
