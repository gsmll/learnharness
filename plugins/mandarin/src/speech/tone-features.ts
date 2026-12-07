/** Shared pitch/context features for the learned tone classifier.
 *
 * The training extractor (`scripts/tone-model-data.ts`) and the live scorer both call this module, so
 * the vector the model sees at serve time is the vector it was trained on. The contour is already
 * detrended and z-scored against the whole utterance by `score.ts`; this module only slices, resamples
 * and summarises it. No I/O, no clock.
 */
import { resample } from "../pitch.ts";
import type { Tone } from "../pinyin.ts";
import { toneFeatures, type ToneFeatures } from "./tone.ts";

/** Bump when the vector layout changes; the shipping asset records the version it was trained for. */
export const TONE_MODEL_FEATURE_VERSION = 1;
export const TONE_MODEL_FEATURE_COUNT = 61;
/** Points in the contour block (before first differences). */
export const TONE_MODEL_CONTOUR_POINTS = 12;

export interface PitchSlice { levels: number[]; voiced: boolean[] }

export interface PitchLike {
	levels: number[];
	voiced?: boolean[];
	energy?: number[];
	startSeconds: number;
	endSeconds: number;
}

const mean = (values: number[]): number => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

/** Nearest-source resample of a boolean mask. */
export function resampleMask(values: boolean[], points: number): boolean[] {
	if (!values.length) return Array(points).fill(false);
	return Array.from({ length: points }, (_, i) => values[Math.round((i * (values.length - 1)) / Math.max(1, points - 1))]!);
}

/** Contour samples inside one syllable window, before resampling. */
export function sliceLevels(pitch: PitchLike, window: { start: number; end: number }): PitchSlice | null {
	const total = pitch.endSeconds - pitch.startSeconds;
	const length = pitch.levels.length;
	if (total <= 0 || length < 4) return null;
	const from = Math.max(0, Math.min(length - 1, Math.round(((window.start - pitch.startSeconds) / total) * (length - 1))));
	const to = Math.max(from + 2, Math.min(length, Math.round(((window.end - pitch.startSeconds) / total) * (length - 1)) + 1));
	if (to - from < 4) return null;
	return {
		levels: pitch.levels.slice(from, to),
		voiced: pitch.voiced ? pitch.voiced.slice(from, to) : Array(to - from).fill(true),
	};
}

/** Energy samples inside one syllable window, resampled to `points`; null when the caller supplied no
 * energy (unit tests with hand-written contours). */
export function sliceEnergy(pitch: PitchLike, window: { start: number; end: number }, points = 8): number[] | null {
	if (!pitch.energy?.length) return null;
	const total = pitch.endSeconds - pitch.startSeconds;
	const length = pitch.energy.length;
	if (total <= 0 || length < 4) return null;
	const from = Math.max(0, Math.min(length - 1, Math.round(((window.start - pitch.startSeconds) / total) * (length - 1))));
	const to = Math.max(from + 2, Math.min(length, Math.round(((window.end - pitch.startSeconds) / total) * (length - 1)) + 1));
	if (to - from < 2) return null;
	return resample(pitch.energy.slice(from, to), points);
}

/** Remove the utterance's declination before comparing syllable shapes.
 *
 * F0 drifts down across a phrase; without removing it, the same lexical tone looks like a different
 * contour at the start and the end of a long sentence. The trend is fitted to syllable means (not to
 * the samples inside a syllable, which are the tone we want to keep), robustly, and capped so a short
 * high-low alternation is not flattened. Two-syllable utterances are left alone: a line through two
 * points would delete the very height contrast the tones carry.
 */
export function detrendContours(contours: (number[] | null)[], centres: number[]): (number[] | null)[] {
	const usable = contours.flatMap((contour, index) => contour ? [{ index, centre: centres[index] ?? index, mean: mean(contour) }] : []);
	if (usable.length < 3) return contours;
	const slopes: number[] = [];
	for (let i = 0; i < usable.length; i++) {
		for (let j = i + 1; j < usable.length; j++) {
			const dx = usable[j]!.centre - usable[i]!.centre;
			if (Math.abs(dx) > 1e-6) slopes.push((usable[j]!.mean - usable[i]!.mean) / dx);
		}
	}
	slopes.sort((a, b) => a - b);
	const raw = slopes[Math.floor(slopes.length / 2)] ?? 0;
	// A declination steeper than ~1.5 z per second is not credible for a short phrase.
	const slope = Math.max(-1.5, Math.min(1.5, raw));
	if (Math.abs(slope) < 0.08) return contours;
	const pivot = mean(usable.map(item => item.centre));
	return contours.map((contour, index) => contour ? contour.map(value => value - slope * ((centres[index] ?? index) - pivot)) : null);
}

/** Z-score every non-null contour against the mean and spread of the whole utterance. */
export function zScoreContours(contours: (number[] | null)[]): (number[] | null)[] {
	const all = contours.flatMap(contour => contour ?? []);
	if (all.length < 2) return contours;
	const centre = mean(all);
	// A nearly monotonous utterance has almost no spread; without a floor, tracker noise would be
	// amplified into a fake contour. One to two semitones is below any usable tone contrast.
	const spread = Math.max(0.35, Math.sqrt(mean(all.map(value => (value - centre) ** 2))));
	return contours.map(contour => contour ? contour.map(value => (value - centre) / spread) : null);
}

/** Six-slot categorical encoding of a context tone: 1–5 in order, 5 used for “none”. */
const toneSlot = (tone: Tone | undefined): number => tone === 1 || tone === 2 || tone === 3 || tone === 4 || tone === 5 ? tone - 1 : 5;
const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

export interface ToneModelFeatureInput {
	/** Detrended, utterance-z-scored contour (24 samples in production). */
	contour: number[];
	/** Voiced mask for the same samples. */
	voiced: boolean[];
	/** Window duration in seconds. */
	duration: number;
	/** Energy samples in this window, already resampled; null when unavailable. */
	energy: number[] | null;
	/** Mean and spread of the whole utterance's energy samples, for normalisation. */
	energyCentre: number;
	energySpread: number;
	previous?: Tone;
	next?: Tone;
	index: number;
	length: number;
	/** Detrended z contours for neighbouring syllables (primary window). */
	previousContour?: number[] | null;
	nextContour?: number[] | null;
}

/** Build one fixed-length feature vector. Returns null only when the contour is too short to summarise,
 * which the caller already treats as unjudgeable. */
export function toneModelFeatures(input: ToneModelFeatureInput): number[] | null {
	const shape: ToneFeatures | null = toneFeatures(input.contour, input.duration);
	if (!shape) return null;
	const points = resample(input.contour, TONE_MODEL_CONTOUR_POINTS);
	const deltas = points.slice(1).map((value, index) => value - points[index]!);
	const voicedCount = input.voiced.filter(Boolean).length;
	const voicedRatio = input.voiced.length ? voicedCount / input.voiced.length : 0;
	const voicedSeconds = input.duration * voicedRatio;

	const energy = input.energy;
	const energyMean = energy ? (mean(energy) - input.energyCentre) / Math.max(0.05, input.energySpread) : 0;
	let energySlope = 0, energyPeak = 0.5, energyRange = 0;
	if (energy?.length) {
		const first = mean(energy.slice(0, Math.max(1, Math.floor(energy.length / 3))));
		const last = mean(energy.slice(Math.max(0, energy.length - Math.ceil(energy.length / 3))));
		energySlope = (last - first) / Math.max(0.05, input.energySpread);
		let peak = 0;
		for (let index = 1; index < energy.length; index++) if (energy[index]! > energy[peak]!) peak = index;
		energyPeak = energy.length > 1 ? peak / (energy.length - 1) : 0.5;
		energyRange = (Math.max(...energy) - Math.min(...energy)) / Math.max(0.05, input.energySpread);
	}

	const previousContour = input.previousContour ?? null;
	const nextContour = input.nextContour ?? null;
	const previousMean = previousContour?.length ? mean(previousContour) : 0;
	const previousEnd = previousContour?.length ? previousContour[previousContour.length - 1]! : 0;
	const nextMean = nextContour?.length ? mean(nextContour) : 0;
	const nextStart = nextContour?.length ? nextContour[0]! : 0;
	const currentStart = input.contour[0] ?? 0;
	const currentEnd = input.contour[input.contour.length - 1] ?? 0;
	const length = Math.max(1, input.length);

	const values = [
		...points,
		...deltas,
		shape.start, shape.end, shape.rise, shape.slope, shape.curvature, shape.minIndex, shape.dip, shape.range,
		mean(input.contour), Math.sqrt(mean(input.contour.map(value => (value - mean(input.contour)) ** 2))),
		clamp(input.duration, 0, 1), voicedRatio, clamp(voicedSeconds, 0, 1),
		clamp(energyMean, -5, 5), clamp(energySlope, -5, 5), energyPeak, clamp(energyRange, 0, 10),
		// Context tones. 5 slots plus a “none” slot each.
		...Array.from({ length: 6 }, (_, slot) => (toneSlot(input.previous) === slot ? 1 : 0)),
		...Array.from({ length: 6 }, (_, slot) => (toneSlot(input.next) === slot ? 1 : 0)),
		input.length > 1 ? input.index / (input.length - 1) : 0.5,
		input.index === input.length - 1 ? 1 : 0,
		clamp(input.length, 0, 12) / 12,
		previousContour?.length ? previousMean : 0,
		previousContour?.length ? previousEnd : 0,
		previousContour?.length ? currentStart - previousEnd : 0,
		nextContour?.length ? nextMean : 0,
		nextContour?.length ? nextStart : 0,
		nextContour?.length ? nextStart - currentEnd : 0,
	];
	if (values.length !== TONE_MODEL_FEATURE_COUNT) throw new Error(`Tone model feature vector is ${values.length}, expected ${TONE_MODEL_FEATURE_COUNT}.`);
	return values;
}
