/** Small log-mel/MFCC front end for acoustic syllable comparison. No dependencies, no DOM.
 *
 * The features are deliberately simple: 25 ms Hamming windows, 10 ms hop, 24 mel bands, and per-frame
 * mean removal so loudness and channel gain cancel. That is enough to compare a learner's vowel and
 * consonant against the model voice's syllable without needing a phoneme model.
 */

export interface MfccOptions {
	sampleRate?: number;
	windowMs?: number;
	hopMs?: number;
	mels?: number;
	fMin?: number;
	fMax?: number;
}

const fft = (re: Float64Array, im: Float64Array): void => {
	const n = re.length;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) {
			[re[i], re[j]] = [re[j]!, re[i]!];
			[im[i], im[j]] = [im[j]!, im[i]!];
		}
	}
	for (let length = 2; length <= n; length <<= 1) {
		const angle = (-2 * Math.PI) / length;
		const wr = Math.cos(angle), wi = Math.sin(angle);
		for (let start = 0; start < n; start += length) {
			let cr = 1, ci = 0;
			for (let k = 0; k < length / 2; k++) {
				const a = start + k, b = a + length / 2;
				const tr = re[b]! * cr - im[b]! * ci;
				const ti = re[b]! * ci + im[b]! * cr;
				re[b] = re[a]! - tr; im[b] = im[a]! - ti;
				re[a] = re[a]! + tr; im[a] = im[a]! + ti;
				const nextR = cr * wr - ci * wi;
				ci = cr * wi + ci * wr;
				cr = nextR;
			}
		}
	}
};

/** A triangular mel filterbank plus its frequency positions. */
function melBank(sampleRate: number, nFft: number, mels: number, fMin: number, fMax: number): Float64Array[] {
	const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
	const melToHz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);
	const low = hzToMel(fMin), high = hzToMel(Math.min(fMax, sampleRate / 2));
	const points = Array.from({ length: mels + 2 }, (_, i) => melToHz(low + ((high - low) * i) / (mels + 1)));
	const bin = (hz: number) => Math.floor(((nFft + 1) * hz) / sampleRate);
	return Array.from({ length: mels }, (_, m) => {
		const filter = new Float64Array(nFft / 2 + 1);
		const left = bin(points[m]!), center = bin(points[m + 1]!), right = bin(points[m + 2]!);
		for (let k = left; k < center; k++) if (center > left) filter[k] = (k - left) / (center - left);
		for (let k = center; k <= right; k++) if (right > center) filter[k] = (right - k) / (right - center);
		return filter;
	});
}

/** Log-mel frames for one segment, each frame normalised to zero mean across bands. */
export function logMelFrames(samples: Float32Array, options: MfccOptions = {}, startSeconds?: number, endSeconds?: number): Float32Array[] {
	const sampleRate = options.sampleRate ?? 16_000;
	const window = Math.round(((options.windowMs ?? 25) / 1000) * sampleRate);
	const hop = Math.round(((options.hopMs ?? 10) / 1000) * sampleRate);
	const mels = options.mels ?? 24;
	let nFft = 1;
	while (nFft < window) nFft <<= 1;
	const bank = melBank(sampleRate, nFft, mels, options.fMin ?? 80, options.fMax ?? 7_600);
	const from = Math.max(0, Math.floor((startSeconds ?? 0) * sampleRate));
	const to = Math.min(samples.length, Math.ceil((endSeconds ?? samples.length / sampleRate) * sampleRate));
	const hamming = new Float64Array(window).map((_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (window - 1)));
	const frames: Float32Array[] = [];
	for (let offset = from; offset + window <= to; offset += hop) {
		const re = new Float64Array(nFft), im = new Float64Array(nFft);
		for (let i = 0; i < window; i++) re[i] = samples[offset + i]! * hamming[i]!;
		fft(re, im);
		const values = bank.map(filter => {
			let sum = 0;
			for (let k = 0; k < filter.length; k++) sum += (re[k]! * re[k]! + im[k]! * im[k]!) * filter[k]!;
			return sum;
		});
		const peak = Math.max(...values, 1e-12);
		const floor = peak * 1e-4;
		const logs = values.map(value => Math.log(Math.max(floor, value)));
		const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
		frames.push(Float32Array.from(logs.map(value => value - mean)));
	}
	return frames;
}
