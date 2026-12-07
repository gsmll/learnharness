/** Acoustic goodness of pronunciation against the model voice.
 *
 * For each syllable we compare the learner's log-mel frames with the reference TTS voice's frames using
 * dynamic time warping. A correct syllable is close to the model even when whisper's language model
 * misrecognises the word; a wrong initial or final is far from it even when whisper "repairs" the word in
 * context. This is the local segmental check that does not rely on a second neural model.
 */
import { logMelFrames } from "./mfcc.ts";

export interface AcousticComparison {
	/** 0–100 per syllable. */
	scores: number[];
	/** Mean normalised DTW distance per syllable; lower is better. */
	distances: number[];
	method: "tts-dtw";
}

function frameDistance(a: Float32Array, b: Float32Array): number {
	let sum = 0;
	const length = Math.min(a.length, b.length);
	for (let i = 0; i < length; i++) { const delta = a[i]! - b[i]!; sum += delta * delta; }
	return Math.sqrt(sum / Math.max(1, length));
}

/** Dynamic time warping distance normalised by path length, with a Sakoe-Chiba band. */
export function dtwDistance(learner: Float32Array[], reference: Float32Array[]): number | null {
	const n = learner.length, m = reference.length;
	if (n < 2 || m < 2) return null;
	const band = Math.max(4, Math.round(0.25 * Math.max(n, m)));
	let previous = new Float64Array(m + 1).fill(Infinity);
	let current = new Float64Array(m + 1).fill(Infinity);
	previous[0] = 0;
	for (let i = 1; i <= n; i++) {
		current.fill(Infinity);
		const from = Math.max(1, i - band), to = Math.min(m, i + band);
		for (let j = from; j <= to; j++) {
			const cost = frameDistance(learner[i - 1]!, reference[j - 1]!);
			const best = Math.min(previous[j]!, previous[j - 1]!, current[j - 1]!);
			if (Number.isFinite(best)) current[j] = cost + best;
		}
		[previous, current] = [current, previous];
	}
	const distance = previous[m]!;
	return Number.isFinite(distance) ? distance / Math.max(n, m) : null;
}

/** Full DTW path between two frame sequences. Costs are the same squared spectral distances used by
 * `dtwDistance`; returning the path lets the caller attribute a cost to a target syllable even when the
 * two recordings place the syllable boundary a little differently. */
export function dtwPath(learner: Float32Array[], reference: Float32Array[]): { i: number; j: number; cost: number }[] | null {
	const n = learner.length, m = reference.length;
	if (n < 2 || m < 2) return null;
	const band = Math.max(4, Math.round(0.3 * Math.max(n, m)));
	const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
	const back = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
	dp[0]![0] = 0;
	for (let i = 1; i <= n; i++) {
		const from = Math.max(1, i - band), to = Math.min(m, i + band);
		for (let j = from; j <= to; j++) {
			const cost = frameDistance(learner[i - 1]!, reference[j - 1]!);
			const diagonal = dp[i - 1]![j - 1]!, vertical = dp[i - 1]![j]!, horizontal = dp[i]![j - 1]!;
			let best = diagonal, step = 1;
			if (vertical < best) { best = vertical; step = 2; }
			if (horizontal < best) { best = horizontal; step = 3; }
			if (!Number.isFinite(best)) continue;
			dp[i]![j] = cost + best;
			back[i]![j] = step;
		}
	}
	if (!Number.isFinite(dp[n]![m]!)) return null;
	const path: { i: number; j: number; cost: number }[] = [];
	let i = n, j = m;
	while (i > 0 && j > 0) {
		path.push({ i: i - 1, j: j - 1, cost: frameDistance(learner[i - 1]!, reference[j - 1]!) });
		const step = back[i]![j];
		if (step === 1) { i--; j--; }
		else if (step === 2) i--;
		else if (step === 3) j--;
		else break;
	}
	return path.reverse();
}

/** Compare each learner syllable with the corresponding reference syllable after a global DTW alignment. */
export function compareAcoustic(
	learnerSamples: Float32Array,
	learnerWindows: { start: number; end: number }[],
	referenceSamples: Float32Array,
	referenceWindows: { start: number; end: number }[],
	sampleRate = 16_000,
): AcousticComparison | null {
	if (!learnerWindows.length || learnerWindows.length !== referenceWindows.length) return null;
	const collect = (samples: Float32Array, windows: { start: number; end: number }[]) => {
		const frames: Float32Array[] = [], syllables: number[] = [];
		windows.forEach((window, index) => {
			let part = logMelFrames(samples, { sampleRate }, window.start, window.end);
			if (part.length < 2) part = logMelFrames(samples, { sampleRate }, Math.max(0, window.start - 0.03), window.end + 0.03);
			for (const frame of part) { frames.push(frame); syllables.push(index); }
		});
		return { frames, syllables };
	};
	const learner = collect(learnerSamples, learnerWindows);
	const reference = collect(referenceSamples, referenceWindows);
	const path = dtwPath(learner.frames, reference.frames);
	if (!path) return null;
	const sums = new Array<number>(learnerWindows.length).fill(0);
	const counts = new Array<number>(learnerWindows.length).fill(0);
	for (const step of path) {
		const syllable = reference.syllables[step.j] ?? learner.syllables[step.i];
		if (syllable === undefined) continue;
		sums[syllable] = (sums[syllable] ?? 0) + step.cost;
		counts[syllable] = (counts[syllable] ?? 0) + 1;
	}
	const distances = sums.map((sum, index) => (counts[index] ? sum / counts[index]! : 1));
	return {
		scores: distances.map(distance => Math.round(100 * Math.exp(-distance / 0.22))),
		distances,
		method: "tts-dtw",
	};
}
