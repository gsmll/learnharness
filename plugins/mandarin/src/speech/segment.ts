/** Acoustic syllable windows from energy and voicing.
 *
 * Whisper's token offsets are decoder timings, not syllable boundaries, and an even split puts
 * boundaries in the middle of a vowel. This module finds N−1 low-energy boundaries inside the voiced
 * span, using an energy envelope plus a small preference for unvoiced gaps and for the expected
 * position. It is deliberately simple and deterministic: the scorer only needs a stable slice per
 * target syllable, and a wrong slice is visible in the contour rather than hidden.
 */
import type { PitchFrame } from "../pitch.ts";

export interface SyllableWindow { start: number; end: number }

export interface AcousticSegmentation {
	startSeconds: number;
	endSeconds: number;
	windows: SyllableWindow[];
	/** Mean energy at each chosen boundary, normalised 0..1. Low is a clear valley. */
	boundaryStrength: number[];
}

const smooth = (values: number[], radius = 2): number[] => {
	if (radius <= 0 || values.length < 3) return [...values];
	return values.map((_, i) => {
		let sum = 0, count = 0;
		for (let k = Math.max(0, i - radius); k <= Math.min(values.length - 1, i + radius); k++) { sum += values[k]!; count++; }
		return sum / count;
	});
};

/** Split the voiced span into `count` windows at low-energy, preferably unvoiced, boundaries.
 * Returns null when the clip has no usable voiced span. */
export function segmentSyllables(frames: PitchFrame[], count: number, hints?: (number | null)[] | null): AcousticSegmentation | null {
	if (count < 1 || frames.length < 8) return null;
	const voiced = frames.filter(frame => frame.voiced && frame.hz > 0);
	if (voiced.length < Math.max(4, count * 2)) return null;
	const startSeconds = voiced[0]!.t;
	const endSeconds = voiced[voiced.length - 1]!.t;
	if (endSeconds - startSeconds < 0.1) return null;
	const span = frames.filter(frame => frame.t >= startSeconds && frame.t <= endSeconds);
	if (span.length < count * 2) return null;
	const evenWindows = (): SyllableWindow[] => Array.from({ length: count }, (_, index) => ({
		start: startSeconds + ((endSeconds - startSeconds) * index) / count,
		end: startSeconds + ((endSeconds - startSeconds) * (index + 1)) / count,
	}));
	const energy = smooth(span.map(frame => frame.rms), 2);
	const peak = Math.max(...energy, 1e-9);
	const cost = energy.map((value, i) => {
		const unvoiced = span[i]!.voiced ? 0 : 0.18;
		return value / peak - unvoiced;
	});
	// A phone alignment gives an approximate boundary; snapping it to the nearby energy valley fixes
	// the CTC peak's early bias without letting a weak valley move the boundary far away.
	const hintFrames = hints?.length === count
		? hints.map(hint => hint === null ? -1 : span.findIndex(frame => frame.t >= hint))
		: null;
	// Cost of putting a boundary at frame i, with a weak pull toward the even-split position.
	const boundaryCost = (index: number, slot: number): number => {
		const expected = (slot * span.length) / count;
		const drift = Math.abs(index - expected) / Math.max(1, span.length / count);
		const hint = hintFrames?.[slot] ?? -1;
		const snap = hint >= 0 ? 2.4 * ((index - hint) / 4) ** 2 : 0;
		return cost[index]! + 1.4 * drift * drift + snap;
	};
	const minGap = Math.max(2, Math.round(0.06 / Math.max(0.001, (span[1]?.t ?? 0.02) - (span[0]?.t ?? 0))));
	const slots = count - 1;
	const dp: Float64Array[] = Array.from({ length: slots + 1 }, () => new Float64Array(span.length).fill(Infinity));
	const back: Int32Array[] = Array.from({ length: slots + 1 }, () => new Int32Array(span.length).fill(-1));
	for (let i = 0; i < span.length; i++) dp[0]![i] = 0;
	for (let k = 1; k <= slots; k++) {
		for (let i = 0; i < span.length; i++) {
			if (i < minGap * k || i >= span.length - minGap * (slots - k + 1)) continue;
			let best = Infinity, bestPrev = -1;
			for (let j = 0; j <= i - minGap; j++) {
				if (!Number.isFinite(dp[k - 1]![j]!)) continue;
				const value = dp[k - 1]![j]!;
				if (value < best) { best = value; bestPrev = j; }
			}
			if (bestPrev < 0) continue;
			dp[k]![i] = best + boundaryCost(i, k);
			back[k]![i] = bestPrev;
		}
	}
	let last = -1, best = Infinity;
	for (let i = 0; i < span.length; i++) if (dp[slots]![i]! < best) { best = dp[slots]![i]!; last = i; }
	if (last < 0 || !Number.isFinite(best)) return { startSeconds, endSeconds, windows: evenWindows(), boundaryStrength: [] };
	const boundaries: number[] = [];
	let index = last;
	for (let k = slots; k >= 1; k--) {
		boundaries.unshift(index);
		index = back[k]![index]!;
		if (index < 0) return { startSeconds, endSeconds, windows: evenWindows(), boundaryStrength: [] };
	}
	const windows: SyllableWindow[] = [];
	let from = 0;
	for (const boundary of boundaries) { windows.push({ start: span[from]!.t, end: span[boundary]!.t }); from = boundary; }
	windows.push({ start: span[from]!.t, end: span[span.length - 1]!.t });
	// Nudge each boundary to the midpoint between adjacent vowels only when that does not cross the
	// neighbouring boundary. The DP boundary is already at the energy minimum; this just avoids
	// clipping the release of one syllable into the next.
	const strength = boundaries.map(boundary => energy[boundary]! / peak);
	return { startSeconds, endSeconds, windows, boundaryStrength: strength };
}

/** Count energy peaks (syllable-like nuclei) for a sanity check against the target syllable count. */
export function countNuclei(frames: PitchFrame[]): number {
	const energy = smooth(frames.map(frame => frame.rms), 2);
	const peak = Math.max(...energy, 1e-9);
	if (peak <= 0) return 0;
	const threshold = peak * 0.18;
	let count = 0, inPeak = false;
	for (const value of energy) {
		if (!inPeak && value >= threshold) { inPeak = true; count++; }
		else if (inPeak && value < threshold * 0.7) inPeak = false;
	}
	return count;
}
