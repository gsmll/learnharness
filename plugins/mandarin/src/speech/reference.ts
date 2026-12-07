/** Model-voice reference contours for shadowing.
 *
 * `speech.check` synthesises the target with the same local TTS voice the learner can hear, tracks its
 * pitch, and slices it into the same number of syllables as the target. The scorer compares the learner's
 * contour with this reference after removing each speaker's own mean and scale, so a deep male learner and
 * a high female model voice can both follow the same movement.
 */
import { hzToSemitone, resample, trackPitch, type PitchRange } from "../pitch.ts";
import { estimateRange, phrasePitch } from "./pitch-fit.ts";
import { segmentSyllables } from "./segment.ts";
import { decodeWav, normalizePeak, resampleLinear } from "./wav.ts";

export interface ReferenceContours {
	windows: { start: number; end: number }[];
	/** Chao-level samples per syllable, 24 points. */
	contours: number[][];
	/** Peak-normalised 16 kHz PCM, for the acoustic syllable comparison. */
	samples: Float32Array;
	sampleRate: 16_000;
	range: PitchRange;
}

/** Decode a short model-voice WAV and return one contour per target syllable. */
export function referenceContours(wav: Uint8Array, count: number, points = 24): ReferenceContours | null {
	let decoded;
	try { decoded = decodeWav(wav); } catch { return null; }
	const samples = normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleForFeatures(decoded.samples, decoded.sampleRate, 16_000));
	const frames = trackPitch(samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 });
	const range = estimateRange(frames) ?? { lowHz: 90, highHz: 280 };
	const pitch = phrasePitch(frames, range, 240);
	if (!pitch) return null;
	const segmentation = segmentSyllables(frames, count);
	if (!segmentation) return null;
	const low = hzToSemitone(range.lowHz), high = hzToSemitone(range.highHz);
	if (!(high - low > 1)) return null;
	const contours = segmentation.windows.map(window => slicePitch(pitch, window, points) ?? Array(points).fill(3));
	return { windows: segmentation.windows, contours, samples, sampleRate: 16_000, range };
}

/** Downsampling for features needs an anti-alias filter; a bare linear resampler folds the TTS voice's
 * high frequencies into the mel bands and makes a correct recording look like a different vowel. */
function resampleForFeatures(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
	if (fromRate <= toRate) return resampleLinear(samples, fromRate, toRate);
	const cutoff = 0.5 * (toRate / fromRate) * 0.95;
	const taps = 31, middle = (taps - 1) / 2;
	const kernel = new Float64Array(taps);
	let total = 0;
	for (let i = 0; i < taps; i++) {
		const x = i - middle;
		const sinc = x === 0 ? 1 : Math.sin(Math.PI * 2 * cutoff * x) / (Math.PI * 2 * cutoff * x);
		const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (taps - 1));
		kernel[i] = 2 * cutoff * sinc * window;
		total += kernel[i]!;
	}
	if (total !== 0) for (let i = 0; i < taps; i++) kernel[i]! /= total;
	const filtered = new Float32Array(samples.length);
	for (let i = 0; i < samples.length; i++) {
		let sum = 0;
		for (let k = 0; k < taps; k++) {
			const index = Math.max(0, Math.min(samples.length - 1, i + k - Math.round(middle)));
			sum += samples[index]! * kernel[k]!;
		}
		filtered[i] = sum;
	}
	return resampleLinear(filtered, fromRate, toRate);
}

function slicePitch(pitch: { levels: number[]; startSeconds: number; endSeconds: number }, window: { start: number; end: number }, points: number): number[] | null {
	const total = pitch.endSeconds - pitch.startSeconds;
	if (total <= 0 || pitch.levels.length < 4) return null;
	const from = Math.max(0, Math.min(pitch.levels.length - 1, Math.round(((window.start - pitch.startSeconds) / total) * (pitch.levels.length - 1))));
	const to = Math.max(from + 2, Math.min(pitch.levels.length, Math.round(((window.end - pitch.startSeconds) / total) * (pitch.levels.length - 1)) + 1));
	if (to - from < 3) return null;
	return resample(pitch.levels.slice(from, to), points);
}
