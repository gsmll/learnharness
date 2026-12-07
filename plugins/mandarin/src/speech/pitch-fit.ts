/** Turn YIN frames from one recording into a phrase-level Chao contour and, if needed, a fallback range.
 * Kept separate from the pure scorer so the scorer can be tested with hand-written contours. */
import { calibrateRange, fixOctaveJumps, hzToSemitone, resample, type PitchFrame, type PitchRange } from "../pitch.ts";

export interface PhrasePitch {
	levels: number[];
	/** True where the source frame was voiced (not a gap-filled sample). Same length as levels. */
	voiced: boolean[];
	/** Loudness (RMS) at the same samples as `levels`, for the learned tone model. */
	energy: number[];
	startSeconds: number;
	endSeconds: number;
	voicedRatio: number;
}

/** Sample the whole voiced span (not just the loudest run) so quiet first or last syllables are kept. */
export function phrasePitch(frames: PitchFrame[], range: PitchRange, points = 240): PhrasePitch | null {
	const voiced = frames.filter(frame => frame.voiced && frame.hz > 0);
	if (voiced.length < 6) return null;
	const startSeconds = voiced[0]!.t;
	const endSeconds = voiced[voiced.length - 1]!.t;
	if (endSeconds - startSeconds < 0.12) return null;
	const span = frames.filter(frame => frame.t >= startSeconds && frame.t <= endSeconds);
	const semitones = fixOctaveJumps(span.map(frame => (frame.voiced && frame.hz > 0 ? hzToSemitone(frame.hz) : NaN)));
	// Fill unvoiced gaps by linear interpolation between the nearest voiced samples.
	for (let i = 0; i < semitones.length; i++) {
		if (Number.isFinite(semitones[i])) continue;
		let end = i;
		while (end < semitones.length && !Number.isFinite(semitones[end])) end++;
		const before = i > 0 ? semitones[i - 1] : undefined;
		const after = end < semitones.length ? semitones[end] : undefined;
		for (let k = i; k < end; k++) {
			semitones[k] = before === undefined ? (after ?? 0) : after === undefined ? before : before + ((after - before) * (k - i + 1)) / (end - i + 1);
		}
		i = end;
	}
	const low = hzToSemitone(range.lowHz), high = hzToSemitone(range.highHz);
	if (!(high - low > 1)) return null;
	const voicedSpan = span.filter(frame => frame.voiced).length;
	const levels = semitones.map(value => 1 + (4 * (value - low)) / (high - low));
	const trimFrom = 2, trimTo = Math.max(3, levels.length - 2);
	const trimmed = levels.slice(trimFrom, trimTo);
	const voicedMask = span.slice(trimFrom, trimTo).map(frame => frame.voiced && frame.hz > 0);
	const energy = span.slice(trimFrom, trimTo).map(frame => frame.rms);
	return {
		levels: resample(trimmed, points), voiced: resampleMask(voicedMask, points), energy: resample(energy, points),
		startSeconds, endSeconds, voicedRatio: voicedSpan / Math.max(1, span.length),
	};
}

/** Nearest-source resample of a boolean mask. */
function resampleMask(values: boolean[], points: number): boolean[] {
	if (!values.length) return Array(points).fill(false);
	return Array.from({ length: points }, (_, i) => {
		const index = Math.round((i * (values.length - 1)) / Math.max(1, points - 1));
		return values[index]!;
	});
}

/** Range from the clip itself, for an uncalibrated speaker. Returns null when the clip is too flat. */
export function estimateRange(frames: PitchFrame[]): PitchRange | null {
	return calibrateRange(frames);
}

/** A conservative fallback for a monotonous clip: a typical adult speaking range. */
export const FALLBACK_RANGE: PitchRange = { lowHz: 90, highHz: 260 };
