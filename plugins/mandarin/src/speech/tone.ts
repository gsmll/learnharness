/** Speaker-independent tone scoring from a per-utterance log-F0 contour.
 *
 * The learner's pitch is z-scored over the whole utterance and the phrase's declination is removed
 * before syllables are compared, so a deep and a high voice, and a high first syllable and a low last
 * syllable, describe the same lexical tone. Each syllable is summarised by shape features (start/end
 * height relative to the syllable's own minimum, slope, curvature, the dip and where it sits, the final
 * rise).
 *
 * A tone fails only when the contour contradicts it confidently enough that a wrong tone — not
 * connected-speech intonation — is the likely cause. Mandarin tones assimilate to their neighbours, a
 * third tone is usually a low half-third before another tone, a fourth tone is reduced before another
 * fourth, and a phrase-final syllable declines. Those variants are accepted or marked uncertain, not
 * failed. Short, weakly voiced syllables are not judged at all. Longer utterances raise the evidence
 * bar, because one misaligned syllable is more likely in a long phrase.
 */
import type { Tone } from "../pinyin.ts";

export interface ToneContext { next?: Tone; previous?: Tone }

export interface ToneVoicing {
	/** Fraction of the window that was actually voiced (0–1). */
	ratio: number;
	/** Voiced seconds in the window. */
	seconds: number;
}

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
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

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
	const meanT2 = mean(ts.map(value => (value - mt) ** 2));
	for (let i = 0; i < n; i++) {
		const t = ts[i]! - mt;
		const residual = values[i]! - (mv + slope * t);
		num += residual * (t * t - meanT2);
		den += (t * t - meanT2) ** 2;
	}
	return den ? num / den : 0;
}

/** Summarise one z-scored contour. Returns null when there are too few samples to see a shape.
 * The first and last tenth are trimmed: onset and offset glottalisation belongs to the neighbouring
 * phone, not to the tone. */
export function toneFeatures(contour: number[], duration = 0): ToneFeatures | null {
	const finite = contour.filter(Number.isFinite);
	if (finite.length < 4) return null;
	const trim = finite.length >= 8 ? Math.floor(finite.length * 0.2) : 0;
	const values = finite.slice(trim, finite.length - trim);
	const n = values.length;
	if (n < 4) return null;
	const ts = values.map((_, index) => index / (n - 1));
	const mt = mean(ts), mv = mean(values);
	let varT = 0, cov = 0;
	for (let i = 0; i < n; i++) { varT += (ts[i]! - mt) ** 2; cov += (ts[i]! - mt) * (values[i]! - mv); }
	const slope = varT ? cov / varT : 0;
	const first = Math.max(1, Math.round(n * 0.2));
	const last = Math.max(1, Math.round(n * 0.2));
	const start = mean(values.slice(0, first));
	const end = mean(values.slice(n - last));
	const min = Math.min(...values), max = Math.max(...values);
	const minIndex = values.indexOf(min) / (n - 1);
	const range = max - min;
	const third = mean(values.slice(Math.floor(n / 2), Math.floor((3 * n) / 4)));
	const final = mean(values.slice(Math.floor((3 * n) / 4)));
	return {
		start, end, rise: end - start, slope, curvature: curvatureOf(values),
		min, max, range, minIndex, dip: min - Math.max(start, end),
		startMin: values[0]! - min, endMin: values[n - 1]! - min,
		finalRise: final - third, voiced: n, duration,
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
	/** 0–1: how strongly the observed movement contradicts (or supports) the target. */
	confidence: number;
	/** Fraction of the window that was actually voiced. */
	voicedRatio: number;
	/** Voiced seconds in the window. */
	voicedSeconds: number;
	/** The window was too weak or contaminated to fail on; kept for diagnosis. */
	weak: boolean;
	/** Soft, non-failing hint that the contour leaned toward another tone. */
	hint: Tone | null;
	/** Contradiction bar for this utterance length. */
	bar: number;
	/** Strength of every contradiction found, for tuning. */
	strengths: number[];
}

interface Contradiction { reason: string; strength: number }

/** How strongly a contradiction is evidenced. A reason is only used to fail when its strength clears
 * the utterance-length and voicing-dependent bar in `scoreTone`. */
function strong(reason: string, strength: number): Contradiction { return { reason, strength: clamp(strength) }; }

/** Contradictions a wrong tone would produce. A citation/surface pair is passed if either is consistent.
 *
 * Every threshold here is a boundary, not a template: correct connected-speech realisations sit on the
 * accepted side (or just inside the uncertain band). Context governs the accepted variants:
 * a half-third before another tone is low/falling, a fourth after a fourth is reduced, a second after a
 * low tone may start lower and rise less.
 */
function contradictions(tone: Tone, f: ToneFeatures, context: ToneContext, strict = false): Contradiction[] {
	const reasons: Contradiction[] = [];
	const rising = f.rise > 0.3 || (f.minIndex < 0.4 && f.endMin > 0.55);
	const falling = f.rise < -0.55 || (f.start > 0.4 && f.end < f.start - 0.35);
	const low = f.end < -0.05 || f.start < -0.15 || (f.range < 0.4 && f.start < 0.35);
	// A third tone before another tone is a low half-third, not the full 214 dip.
	const halfThird = tone === 3 && context.next !== undefined;

	if (tone === 1) {
		if (f.rise < -1.25) reasons.push(strong("fell instead of staying level", (-f.rise - 0.85) / 1.1));
		if (f.rise > 1.25) reasons.push(strong("rose instead of staying level", (f.rise - 0.85) / 1.1));
		if (f.range > 2.2 && f.minIndex > 0.25 && f.minIndex < 0.75 && f.startMin > 0.25) {
			reasons.push(strong("moved too much for a level tone", (f.range - 1.7) / 1.4));
		}
		if (strict && f.rise < -0.8) reasons.push(strong("fell instead of staying level", (-f.rise - 0.55) / 1.0));
	}
	if (tone === 2) {
		const reduced = context.previous === 3 || context.previous === 4;
		if (f.rise < -0.85 && f.start > -0.25) reasons.push(strong("fell instead of rising", (-f.rise - 0.55) / 1.1));
		if (f.range < 0.45 && f.start > (reduced ? 0.65 : 0.45)) reasons.push(strong("stayed high instead of rising", (f.start - (reduced ? 0.55 : 0.35)) / 0.7 + (0.45 - f.range) / 0.5));
		if (f.range < 0.4 && f.minIndex > 0.55 && f.start > 0.25) reasons.push(strong("stayed level instead of rising", (0.5 - f.range) / 0.6));
		if (f.range < 0.35 && f.start > -0.2) reasons.push(strong("stayed flat instead of rising", (0.45 - f.range) / 0.5));
		// A shallow fall is a common connected-speech realisation of a second tone after a low
		// neighbour, and a boundary slip looks the same. Only a clear fall is a contradiction; the
		// "fell instead of rising" rule above already covers that.
		if (!rising && f.range > 0.7 && f.rise < -0.9) reasons.push(strong("did not rise", (-f.rise - 0.65) / 1.0));
		if (strict && f.dip < -0.9 && f.curvature > 0.8) reasons.push(strong("dipped instead of rising", (-f.dip - 0.7) / 0.8));
	}
	if (tone === 3) {
		if (halfThird) {
			// Low and flat/low-falling is the normal half-third. A high level or a clear rise is not.
			if (!low && f.range < 0.5 && f.start > 0.55) reasons.push(strong("stayed high and level instead of dipping", (f.start - 0.45) / 0.7));
			if (f.rise > 1.25 && f.start > 0.3 && f.minIndex < 0.3) reasons.push(strong("rose like a second tone", (f.rise - 0.9) / 1.1));
			if (f.start > 0.85 && f.rise < -1.3 && f.endMin < 0.35) reasons.push(strong("started high and fell like a fourth tone", (f.start - 0.7) / 0.7));
		} else {
			// A phrase-final third tone can be realised as a low 21 (no final rise) in fast speech;
			// only a flat *non-low* contour is a confident contradiction.
			if (f.range < 0.45 && !(f.start < -0.2 && f.end < -0.2)) reasons.push(strong("stayed flat instead of dipping", (0.55 - f.range) / 0.55));
			if (f.start > 0.55 && f.endMin < 0.5 && f.minIndex > 0.7) reasons.push(strong("started high and fell like a fourth tone", (f.start - 0.4) / 0.6));
			if (f.start > 0.15 && f.rise < -1.35 && f.endMin < 0.3) reasons.push(strong("fell like a fourth tone", (-f.rise - 1.0) / 1.0));
			if (f.rise > 0.95 && f.minIndex < 0.22 && f.start > -0.3) reasons.push(strong("rose like a second tone", (f.rise - 0.7) / 1.0));
			if (f.startMin < 0.5 && f.endMin > 0.8 && f.rise > 0.25 && f.minIndex > 0.55) reasons.push(strong("ended high instead of dipping", (f.endMin - 0.65) / 0.6));
			if (strict && f.rise > 0.4 && f.minIndex < 0.3) reasons.push(strong("rose from the start like a second tone", (f.rise - 0.25) / 0.8));
		}
	}
	if (tone === 4) {
		const reduced = context.previous === 4;
		const minFall = reduced ? -0.2 : -0.45;
		if (f.rise > 0.6 && f.start < 0.5) reasons.push(strong("rose instead of falling", (f.rise - 0.35) / 0.9));
		if (f.range < 0.5 && f.start > 0.45) {
			// A reduced fourth tone can be a short high level; only a clear high plateau is a fail.
			const strength = (f.start - 0.3) / 0.7 + (0.5 - f.range) / 0.6;
			reasons.push(strong("stayed high and level instead of falling", f.range < 0.75 ? Math.min(0.35, strength) : strength));
		}
		if (f.rise > minFall && f.range < 0.65 && !falling) {
			// A short reduced fourth tone (53, or a high plateau in creaky voice) is normal. The same
			// shape on a long syllable is a level tone and a real error.
			const strength = (minFall - f.rise + 0.15) / 0.55;
			reasons.push(strong("did not fall", f.range < 0.7 && f.duration < 0.16 ? Math.min(0.3, strength) : strength));
		}
		if (f.start < -0.6) {
			// A fourth tone starts at the top of the speaker's range. A low start after another high
			// tone (1, 2 or 4) is a third-tone realisation; after a low/neutral neighbour it is normal
			// coarticulation and must not fail.
			const highNeighbour = context.previous === undefined || context.previous === 1 || context.previous === 2 || context.previous === 4;
			reasons.push(strong("started too low for a fourth tone", highNeighbour ? (-f.start - 0.3) / 0.6 : 0.25));
		}
		if (f.minIndex > 0.25 && f.minIndex < 0.75 && f.endMin > 0.7 && f.startMin > 0.7) reasons.push(strong("dipped instead of falling", (f.endMin - 0.55) / 0.6));
		if (strict && f.rise > 0.5) reasons.push(strong("rose instead of falling", (f.rise - 0.3) / 0.9));
	}
	if (tone === 5) {
		if (f.range > 2.4 || (f.range > 1.6 && f.duration > 0.28 && Math.abs(f.slope) > 1.4)) {
			reasons.push(strong("carried a full tone instead of staying neutral", Math.max((f.range - 1.5) / 1.1, (Math.abs(f.slope) - 1.0) / 1.2)));
		}
	}
	return reasons;
}

/** Soft, non-failing hint: the contour leans towards another tone without enough evidence to fail.
 * The thresholds sit below the failure thresholds, so a hint never contradicts a pass. */
function toneHint(f: ToneFeatures, surface: Tone, citation: Tone): Tone | null {
	const allowed = new Set<Tone>([surface, citation]);
	const lean = (tone: Tone): Tone | null => (allowed.has(tone) ? null : tone);
	if (surface === 1) {
		if (f.rise < -0.7) return lean(4);
		if (f.rise > 0.8) return lean(2);
	}
	if (surface === 2) {
		if (f.range < 0.35 && f.start > 0.7) return lean(1);
		if (f.rise < -0.7 && f.minIndex > 0.7) return lean(3);
	}
	if (surface === 3) {
		if (f.rise > 0.6 && f.minIndex < 0.2) return lean(2);
		if (f.start > 0.9 && f.rise < -1.0) return lean(4);
	}
	if (surface === 4) {
		if (f.range < 0.35 && f.start > 0.7) return lean(1);
		if (f.rise > 0.6) return lean(2);
	}
	return null;
}

/** Score one syllable against a surface tone, with the citation tone as an acceptable variant.
 * `uncertain` is set when the contour is short, weakly voiced, or sits between two tones.
 * `utteranceSyllables` raises the bar on long phrases; `voicing` is the measured evidence. */
export function scoreTone(
	contour: number[], surface: Tone, context: ToneContext = {}, citation: Tone = surface, duration = 0,
	options: { voicing?: ToneVoicing; utteranceSyllables?: number; position?: "initial" | "middle" | "final" } = {},
): ToneVerdict {
	const features = toneFeatures(contour, duration);
	if (!features || features.voiced < 4 || (duration > 0 && duration < 0.05)) {
		return { score: 0, pass: false, uncertain: true, heardAs: surface, features, reasons: ["not enough voiced pitch to judge the tone"], confidence: 0.1, voicedRatio: options.voicing?.ratio ?? 0, voicedSeconds: options.voicing?.seconds ?? 0, weak: true, bar: 1, strengths: [], hint: null };
	}
	const heardAs = nearestTone(features);
	const strict = (options.utteranceSyllables ?? 0) > 0 && (options.utteranceSyllables ?? 0) <= 4;
	const surfaceReasons = contradictions(surface, features, context, strict);
	const citationReasons = citation !== surface ? contradictions(citation, features, context, strict) : surfaceReasons;
	// A sandhi pair is accepted if either reading is consistent. It fails only when both the surface
	// and citation readings are contradicted (the old form failed whenever the citation was contradicted,
	// even if the surface reading was fine, and vice versa).
	const reasons = citation === surface
		? surfaceReasons
		: surfaceReasons.length && citationReasons.length ? surfaceReasons : [];
	const confidence = reasons.length ? Math.max(...reasons.map(item => item.strength)) : clamp(0.65 + features.range * 0.1, 0.65, 0.95);
	const voicing = options.voicing;
	const voicedSeconds = voicing ? voicing.seconds : duration;
	const voicedRatio = voicing ? voicing.ratio : 1;
	// "Too weak to judge" is reserved for a syllable with virtually no pitch. A sparse but present
	// contour is scored, and a contradiction on it is not allowed to fail the attempt (see below);
	// that is how a long connected phrase stays a pass instead of a wall of question marks.
	const tooWeak = voicedSeconds <= 0 || voicedRatio < 0.03;
	// Evidence that a window caught a neighbouring tone rather than this syllable: a fourth tone that
	// starts at the bottom of the range, a second/third that starts at the top, a long window whose
	// contour spans more than one tone, or a nearly flat contour. These do not fail.
	const highPrevious = context.previous === 1 || context.previous === 2 || context.previous === 4;
	const lowPrevious = context.previous === 3 || context.previous === 5;
	const contaminated = (surface === 4 && features.start < -1.2 && lowPrevious)
		|| (surface === 2 && features.start > 0.9 && features.range < 1.7 && highPrevious)
		|| (surface === 1 && features.range > 1.8 && duration > 0.2);
	const weak = (voicedSeconds > 0 && voicedSeconds < 0.07) || voicedRatio < 0.22 || contaminated;
	const length = options.utteranceSyllables ?? 0;
	// On a long connected phrase a boundary slip is more likely than a wrong tone. Require stronger
	// evidence there; the accepted variants keep the short-phrase behaviour.
	// Length- and position-aware operating point: short drill targets are judged strictly;
	// a phrase-final syllable gets a little slack because declination lowers its tail.
	const bar = 0.35 + Math.min(0.24, Math.max(0, length - 4) * 0.035)
		+ (options.position === "final" ? 0.03 : 0);
	// A contradiction below the bar is not reported as wrong *or* as "couldn't judge": the tone is
	// accepted. Uncertainty is reserved for syllables the evidence cannot see (too short/weak), which
	// is what keeps a long connected sentence from being drowned in question marks.
	const confidentWrong = reasons.length > 0 && confidence >= bar && (!weak || (confidence >= 1 && surface === 1));
	const pass = !tooWeak && !confidentWrong;
	const uncertain = tooWeak;
	const score = pass ? 92 : 55;
	const hint = pass ? toneHint(features, surface, citation) : null;
	return {
		score, pass, uncertain, heardAs, features,
		reasons: reasons.map(item => item.reason), confidence,
		voicedRatio, voicedSeconds, weak, bar, hint,
		strengths: reasons.map(item => item.strength),
	};
}
