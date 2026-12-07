/** Pure pitch tracking, normalisation and tone-contour scoring. No DOM, no Web Audio. */
import type { Tone } from "./pinyin.ts";

// ---- YIN -------------------------------------------------------------------------------

export interface YinOptions { minHz?: number; maxHz?: number; threshold?: number }
export interface YinResult { hz: number; probability: number }

/** YIN fundamental-frequency estimator (de Cheveigné & Kawahara 2002) with parabolic
 * interpolation. Returns hz = 0 when no period below the threshold is found. */
export function yin(buffer: Float32Array, sampleRate: number, options: YinOptions = {}): YinResult {
	const { minHz = 70, maxHz = 500, threshold = 0.15 } = options;
	const maxTau = Math.min(Math.floor(sampleRate / minHz), Math.floor(buffer.length / 2) - 1);
	const minTau = Math.max(2, Math.floor(sampleRate / maxHz));
	if (maxTau <= minTau + 2) return { hz: 0, probability: 0 };
	const half = Math.floor(buffer.length / 2);
	const diff = new Float32Array(maxTau + 1);
	for (let tau = 1; tau <= maxTau; tau++) {
		let sum = 0;
		for (let i = 0; i < half; i++) { const d = buffer[i]! - buffer[i + tau]!; sum += d * d; }
		diff[tau] = sum;
	}
	// Cumulative mean normalised difference.
	const cmnd = new Float32Array(maxTau + 1);
	cmnd[0] = 1;
	let running = 0;
	for (let tau = 1; tau <= maxTau; tau++) {
		running += diff[tau]!;
		cmnd[tau] = running === 0 ? 1 : (diff[tau]! * tau) / running;
	}
	let tau = -1;
	for (let t = minTau; t <= maxTau; t++) {
		if (cmnd[t]! < threshold) {
			while (t + 1 <= maxTau && cmnd[t + 1]! < cmnd[t]!) t++;
			tau = t;
			break;
		}
	}
	if (tau < 0) return { hz: 0, probability: 0 };
	let better = tau;
	if (tau > 1 && tau < maxTau) {
		const s0 = cmnd[tau - 1]!, s1 = cmnd[tau]!, s2 = cmnd[tau + 1]!;
		const denominator = 2 * (2 * s1 - s2 - s0);
		if (denominator !== 0) better = tau + (s2 - s0) / denominator;
	}
	return { hz: sampleRate / better, probability: 1 - Math.min(1, cmnd[tau]!) };
}

export function rms(buffer: Float32Array): number {
	let sum = 0;
	for (let i = 0; i < buffer.length; i++) sum += buffer[i]! * buffer[i]!;
	return Math.sqrt(sum / Math.max(1, buffer.length));
}

export interface PitchFrame { t: number; hz: number; rms: number; voiced: boolean }

/** Track an entire clip. `windowSeconds` must exceed two periods of minHz (≥ 0.03 s for 70 Hz). */
export function trackPitch(samples: Float32Array, sampleRate: number, options: YinOptions & { hopSeconds?: number; windowSeconds?: number; silenceRms?: number } = {}): PitchFrame[] {
	const { hopSeconds = 0.01, windowSeconds = 0.04, silenceRms = 0.01, ...yinOptions } = options;
	const window = Math.floor(windowSeconds * sampleRate), hop = Math.max(1, Math.floor(hopSeconds * sampleRate));
	const frames: PitchFrame[] = [];
	for (let start = 0; start + window <= samples.length; start += hop) {
		const slice = samples.subarray(start, start + window);
		const level = rms(slice);
		const result = level < silenceRms ? { hz: 0, probability: 0 } : yin(slice, sampleRate, yinOptions);
		frames.push({ t: (start + window / 2) / sampleRate, hz: result.hz, rms: level, voiced: result.hz > 0 });
	}
	return frames;
}

// ---- semitones, calibration, normalisation --------------------------------------------------

export const hzToSemitone = (hz: number, referenceHz = 100): number => 12 * Math.log2(hz / referenceHz);
export const semitoneToHz = (st: number, referenceHz = 100): number => referenceHz * 2 ** (st / 12);

export interface PitchRange { lowHz: number; highHz: number }

const percentile = (sorted: number[], p: number): number => {
	if (!sorted.length) return NaN;
	const index = (sorted.length - 1) * p, lo = Math.floor(index), hi = Math.ceil(index);
	return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (index - lo);
};

/** Derive the speaker's comfortable range from a calibration glide (low → high).
 * Uses the 5th/95th percentile in semitone space to ignore tracker glitches. */
export function calibrateRange(frames: PitchFrame[]): PitchRange | null {
	const semitones = fixOctaveJumps(frames.filter(f => f.voiced).map(f => hzToSemitone(f.hz))).sort((a, b) => a - b);
	if (semitones.length < 15) return null;
	const low = percentile(semitones, 0.05), high = percentile(semitones, 0.95);
	if (high - low < 3) return null; // under 3 semitones is not a usable range
	return { lowHz: semitoneToHz(low), highHz: semitoneToHz(high) };
}

/** Remove octave errors: a jump of ≥ 7 semitones from the previous voiced value is folded by ±12. */
export function fixOctaveJumps(semitones: number[]): number[] {
	const out: number[] = [];
	for (const st of semitones) {
		if (!Number.isFinite(st)) { out.push(st); continue; }
		let value = st;
		const prev = [...out].reverse().find(Number.isFinite);
		if (prev !== undefined) {
			// Fold only a near-octave jump. A wider interval is a real tone transition: a high
			// level tone followed by a low third tone can span 13–16 semitones in a wide voice,
			// and folding it would turn the low tone into a high one.
			const delta = value - prev;
			if (delta > 10.5 && delta < 13.5) value -= 12;
			else if (delta < -10.5 && delta > -13.5) value += 12;
		}
		out.push(value);
	}
	return out;
}

/** Map Hz to Chao levels 1..5 within the speaker's range (1 = bottom, 5 = top). Out-of-range values
 * are kept (not clamped) so the plot shows overshoot; callers clamp for display. */
export function toChaoLevel(hz: number, range: PitchRange): number {
	const low = hzToSemitone(range.lowHz), high = hzToSemitone(range.highHz);
	return 1 + (4 * (hzToSemitone(hz) - low)) / (high - low);
}

export interface Contour { levels: number[]; seconds: number; voicedRatio: number }

const median3 = (values: number[]): number[] => values.map((v, i) => {
	if (!Number.isFinite(v)) return v;
	const window = [values[i - 1], v, values[i + 1]].filter((x): x is number => x !== undefined && Number.isFinite(x)).sort((a, b) => a - b);
	return window[Math.floor(window.length / 2)]!;
});

/** Pick the dominant voiced run, trim it, fix octave jumps, smooth, and resample to `points`
 * Chao-level samples at equal time spacing. Returns null when no usable voiced run exists. */
export function extractContour(frames: PitchFrame[], range: PitchRange, points = 24): Contour | null {
	// Group into voiced runs, allowing gaps up to 3 frames.
	const runs: { start: number; end: number; energy: number }[] = [];
	let current: { start: number; end: number; energy: number } | null = null;
	let gap = 0;
	frames.forEach((f, i) => {
		if (f.voiced) {
			if (!current) current = { start: i, end: i, energy: 0 };
			current.end = i; current.energy += f.rms; gap = 0;
		} else if (current && ++gap > 3) { runs.push(current); current = null; gap = 0; }
	});
	if (current) runs.push(current);
	const best = runs.filter(r => r.end - r.start >= 5).sort((a, b) => b.energy - a.energy)[0];
	if (!best) return null;
	const slice = frames.slice(best.start, best.end + 1);
	const semitones = fixOctaveJumps(slice.map(f => (f.voiced ? hzToSemitone(f.hz) : NaN)));
	const filled = fillGaps(median3(semitones));
	// Trim the 10% at each end where onset/offset glitches (creak, glottal onset) live.
	const trim = Math.floor(filled.length * 0.08);
	const core = filled.slice(trim, filled.length - trim || undefined);
	if (core.length < 4) return null;
	const low = hzToSemitone(range.lowHz), high = hzToSemitone(range.highHz);
	const levels = core.map(st => 1 + (4 * (st - low)) / (high - low));
	const resampled = resample(levels, points);
	return {
		levels: resampled,
		seconds: slice[slice.length - 1]!.t - slice[0]!.t,
		voicedRatio: slice.filter(f => f.voiced).length / slice.length,
	};
}

function fillGaps(values: number[]): number[] {
	const out = [...values];
	for (let i = 0; i < out.length; i++) {
		if (Number.isFinite(out[i])) continue;
		let j = i;
		while (j < out.length && !Number.isFinite(out[j])) j++;
		const a = out[i - 1], b = out[j];
		for (let k = i; k < j; k++) out[k] = a === undefined ? b! : b === undefined ? a : a + ((b - a) * (k - i + 1)) / (j - i + 1);
		i = j;
	}
	return out;
}

export function resample(values: number[], points: number): number[] {
	if (values.length === 1) return Array(points).fill(values[0]);
	return Array.from({ length: points }, (_, i) => {
		const position = (i * (values.length - 1)) / (points - 1);
		const lo = Math.floor(position), hi = Math.min(values.length - 1, lo + 1);
		return values[lo]! + (values[hi]! - values[lo]!) * (position - lo);
	});
}

// ---- Chao targets -------------------------------------------------------------------------

export interface ToneContext {
	/** Tone of the next syllable in the phrase, if any (surface tone after sandhi). */
	next?: Tone;
	/** Tone of the previous syllable, used for the neutral tone. */
	previous?: Tone;
}

/** Control points (t in 0..1, Chao level 1..5) for a surface tone in context:
 *  1 → 55, 2 → 35, 3 → 214 (full, phrase-final/isolated) or 21(1) (half-3rd before another syllable),
 *  4 → 51 (53 before another 4th), 5 → depends on previous tone (after 1: 2, 2: 3, 3: 4, 4: 1). */
export function targetPoints(tone: Tone, context: ToneContext = {}): [number, number][] {
	switch (tone) {
		case 1: return [[0, 5], [1, 5]];
		case 2: return [[0, 3], [1, 5]];
		case 3: return context.next !== undefined ? [[0, 2], [1, 1]] : [[0, 2], [0.4, 1], [1, 4]];
		case 4: return context.next === 4 ? [[0, 5], [1, 3]] : [[0, 5], [1, 1]];
		case 5: {
			const level = ({ 1: 2, 2: 3, 3: 4, 4: 1, 5: 3 } as const)[context.previous ?? 5];
			return [[0, level], [1, level]];
		}
	}
}

export function targetContour(tone: Tone, context: ToneContext = {}, points = 24): number[] {
	const control = targetPoints(tone, context);
	return Array.from({ length: points }, (_, i) => {
		const t = i / (points - 1);
		for (let k = 1; k < control.length; k++) {
			const [t0, v0] = control[k - 1]!, [t1, v1] = control[k]!;
			if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
		}
		return control[control.length - 1]![1];
	});
}

/** Chao digits for display, e.g. "214" or "21(1)" for a half-third in context. */
export function chaoLabel(tone: Tone, context: ToneContext = {}): string {
	if (tone === 3 && context.next !== undefined) return "21(1)";
	if (tone === 4 && context.next === 4) return "53";
	if (tone === 5) return targetPoints(5, context)[0]![1] + "";
	return ({ 1: "55", 2: "35", 3: "214", 4: "51" } as const)[tone];
}

// ---- scoring ------------------------------------------------------------------------------

export interface ToneScore {
	/** 0–100. */
	score: number;
	/** 0–1 contribution of absolute height fit. */
	height: number;
	/** 0–1 contribution of contour shape (height-independent). */
	shape: number;
	/** Closest of tones 1–4 for the learner's contour (neutral excluded). */
	heardAs: Tone;
	feedback: string[];
	pass: boolean;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Compare a learner's Chao-level contour with the target. Height and shape are scored
 * separately: shape ignores constant offset, so a correct contour in the wrong register still earns
 * partial credit with specific feedback. */
export function scoreContour(learner: number[], target: number[], expected: Tone, context: ToneContext = {}): ToneScore {
	const n = Math.min(learner.length, target.length);
	const L = learner.slice(0, n), T = target.slice(0, n);
	const heightError = mean(L.map((v, i) => Math.abs(Math.max(0.5, Math.min(5.5, v)) - T[i]!)));
	const mL = mean(L), mT = mean(T);
	const shapeError = mean(L.map((v, i) => Math.abs(v - mL - (T[i]! - mT))));
	const height = clamp01(1 - heightError / 2);
	// A level target has no shape to lose beyond flatness; tolerate 0.4 Chao-units of wobble.
	const shape = clamp01(1 - Math.max(0, shapeError - 0.25) / 1.4);
	const score = Math.round(100 * (0.6 * shape + 0.4 * height));
	const candidates = ([1, 2, 3, 4] as const).map(tone => {
		const ref = targetContour(tone, tone === 3 && context.next === undefined ? {} : context, n);
		const refMean = mean(ref);
		const shape = mean(L.map((v, i) => Math.abs(v - mL - (ref[i]! - refMean))));
		const absolute = mean(L.map((v, i) => Math.abs(v - ref[i]!)));
		// Tone 3's half-third shape is a plain fall, like tone 4. Shape alone cannot separate them;
		// the starting height can (4 starts high, 3 stays low), so include absolute fit here.
		return { tone, err: 0.4 * absolute + 0.6 * shape };
	}).sort((a, b) => a.err - b.err);
	const heardAs = candidates[0]!.tone;
	const feedback: string[] = [];
	const rise = L[n - 1]! - L[0]!;
	const spread = Math.max(...L) - Math.min(...L);
	if (heardAs !== expected && expected !== 5) feedback.push(`Sounded like tone ${heardAs}, aim for tone ${expected}.`);
	if (expected === 1 && spread > 1) feedback.push("Keep the pitch level and high; avoid drifting.");
	if (expected === 2 && rise < 1.2) feedback.push("Rise further: start mid and end high.");
	if (expected === 3) {
		const min = Math.min(...L);
		if (min > Math.min(L[0]!, L[n - 1]!) - 0.3) feedback.push("Dip lower in the middle of the syllable.");
		if (context.next === undefined && L[n - 1]! < L[Math.floor(n / 2)]! + 0.8) feedback.push("In isolation, finish with the rise (214).");
	}
	if (expected === 4 && rise > -1.5) feedback.push("Fall faster from high to low.");
	if (height < 0.55 && shape >= 0.6) feedback.push(mL < mT ? "Right shape, but too low in your range." : "Right shape, but too high in your range.");
	return { score, height, shape, heardAs, feedback, pass: score >= 70 && (heardAs === expected || expected === 5) };
}

/** Score a multi-syllable phrase by splitting the contour evenly and scoring each syllable.
 * Syllable boundaries are not detected acoustically; this is a coarse pass for short phrases. */
export function scorePhrase(learner: number[], tones: Tone[]): ToneScore[] {
	const size = Math.floor(learner.length / tones.length);
	return tones.map((tone, i) => {
		const slice = learner.slice(i * size, (i + 1) * size);
		const context: ToneContext = { next: tones[i + 1], previous: tones[i - 1] };
		return scoreContour(resample(slice, 24), targetContour(tone, context, 24), tone, context);
	});
}

/** Compare two contours after removing each one's own mean and scale. This is the shadowing
 * comparison: it asks whether the learner moved the way the model voice moved, independent of voice
 * range. Returns 0–100 and the Pearson correlation of the normalised contours. */
export function scoreShadow(learner: number[], reference: number[]): { score: number; correlation: number } {
	const n = Math.min(learner.length, reference.length);
	if (n < 3) return { score: 0, correlation: 0 };
	const L = learner.slice(0, n), R = reference.slice(0, n);
	const mL = mean(L), mR = mean(R);
	const centeredL = L.map(value => value - mL), centeredR = R.map(value => value - mR);
	const sL = Math.sqrt(mean(centeredL.map(value => value * value))) || 1;
	const sR = Math.sqrt(mean(centeredR.map(value => value * value))) || 1;
	const zL = centeredL.map(value => value / sL), zR = centeredR.map(value => value / sR);
	const error = mean(zL.map((value, i) => Math.abs(value - zR[i]!)));
	const correlation = Math.max(-1, Math.min(1, mean(zL.map((value, i) => value * zR[i]!))));
	const score = Math.round(100 * Math.max(0, Math.min(1, 1 - error / 1.35)));
	return { score, correlation };
}
