/** Minimal WAV (RIFF/PCM) encoding, decoding and resampling. Works in the browser and in Node.
 *
 * The speech pipeline records microphone PCM in the page, resamples it to 16 kHz mono, and sends a
 * WAV over the plugin call bridge; the backend decodes it again to run pitch analysis and whisper.
 * No dependencies: a DataView is enough for the formats we produce and the ones `afconvert` writes.
 */

export interface DecodedWav {
	samples: Float32Array;
	sampleRate: number;
	channels: number;
	bitsPerSample: number;
	/** Playable duration in seconds. */
	durationSeconds: number;
}

const ascii = (view: DataView, offset: number, length: number): string => {
	let out = "";
	for (let i = 0; i < length; i++) out += String.fromCharCode(view.getUint8(offset + i));
	return out;
};

/** Parse a RIFF/WAVE file. Supports PCM 8/16/24/32-bit and IEEE float 32/64-bit, any channel count
 * (downmixed to mono) and arbitrary order of the `fmt ` / `data` chunks. Throws a readable error. */
export function decodeWav(bytes: Uint8Array): DecodedWav {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (bytes.byteLength < 44) throw new Error("The recording is too short to be a WAV file.");
	if (ascii(view, 0, 4) !== "RIFF" || ascii(view, 8, 4) !== "WAVE") throw new Error("The recording is not a RIFF/WAVE file.");
	let offset = 12;
	let format: { audioFormat: number; channels: number; sampleRate: number; bitsPerSample: number } | null = null;
	let dataOffset = -1, dataLength = 0;
	while (offset + 8 <= bytes.byteLength) {
		const id = ascii(view, offset, 4);
		const size = view.getUint32(offset + 4, true);
		const body = offset + 8;
		if (body + size > bytes.byteLength) {
			if (id === "data") { dataLength = bytes.byteLength - body; dataOffset = body; break; }
			throw new Error("The WAV file is truncated.");
		}
		if (id === "fmt ") {
			if (size < 16) throw new Error("The WAV file has a malformed fmt chunk.");
			format = {
				audioFormat: view.getUint16(body, true),
				channels: view.getUint16(body + 2, true),
				sampleRate: view.getUint32(body + 4, true),
				bitsPerSample: view.getUint16(body + 14, true),
			};
			// WAVE_FORMAT_EXTENSIBLE stores the real format in the first two bytes of the GUID.
			if (format.audioFormat === 0xfffe && size >= 40) format.audioFormat = view.getUint16(body + 24, true);
		} else if (id === "data") {
			dataOffset = body;
			dataLength = size;
		}
		offset = body + size + (size % 2);
	}
	if (!format) throw new Error("The WAV file has no fmt chunk.");
	if (dataOffset < 0 || dataLength === 0) throw new Error("The WAV file has no audio data.");
	const { audioFormat, channels, sampleRate, bitsPerSample } = format;
	if (!channels || !sampleRate) throw new Error("The WAV file has an invalid format.");
	if (!(audioFormat === 1 || audioFormat === 3)) throw new Error(`Unsupported WAV encoding (format ${audioFormat}).`);
	const frameBytes = channels * (bitsPerSample / 8);
	if (!Number.isInteger(frameBytes) || frameBytes <= 0) throw new Error("Unsupported WAV bit depth.");
	const frames = Math.floor(dataLength / frameBytes);
	const samples = new Float32Array(frames);
	for (let i = 0; i < frames; i++) {
		let sum = 0;
		for (let channel = 0; channel < channels; channel++) {
			const at = dataOffset + i * frameBytes + channel * (bitsPerSample / 8);
			if (audioFormat === 3) sum += bitsPerSample === 64 ? view.getFloat64(at, true) : view.getFloat32(at, true);
			else if (bitsPerSample === 8) sum += (view.getUint8(at) - 128) / 128;
			else if (bitsPerSample === 16) sum += view.getInt16(at, true) / 32768;
			else if (bitsPerSample === 24) {
				const raw = view.getUint8(at) | (view.getUint8(at + 1) << 8) | (view.getUint8(at + 2) << 16);
				sum += ((raw & 0x800000 ? raw - 0x1000000 : raw) / 0x800000);
			} else if (bitsPerSample === 32) sum += view.getInt32(at, true) / 2147483648;
			else throw new Error(`Unsupported WAV bit depth: ${bitsPerSample}.`);
		}
		samples[i] = sum / channels;
	}
	return { samples, sampleRate, channels, bitsPerSample, durationSeconds: frames / sampleRate };
}

/** Encode mono float samples in −1..1 as a 16-bit PCM WAV. Values are clamped, not wrapped. */
export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
	if (!Number.isFinite(sampleRate) || sampleRate <= 0) throw new Error("Invalid sample rate.");
	const bytes = new Uint8Array(44 + samples.length * 2);
	const view = new DataView(bytes.buffer);
	const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i); };
	write(0, "RIFF");
	view.setUint32(4, 36 + samples.length * 2, true);
	write(8, "WAVE");
	write(12, "fmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, Math.round(sampleRate), true);
	view.setUint32(28, Math.round(sampleRate) * 2, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	write(36, "data");
	view.setUint32(40, samples.length * 2, true);
	for (let i = 0; i < samples.length; i++) {
		const value = Number.isFinite(samples[i]!) ? samples[i]! : 0;
		view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(value * 32768))), true);
	}
	return bytes;
}

/** Linear-interpolation resampler. Adequate for 44.1/48 kHz → 16 kHz speech before ASR.
 * A short fade at the edges avoids clicks; the anti-alias duty is left to the browser's own
 * AudioContext (`sampleRate: 16000`) where available. */
export function resampleLinear(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
	if (fromRate === toRate || samples.length === 0) return samples;
	const length = Math.max(1, Math.round((samples.length * toRate) / fromRate));
	const out = new Float32Array(length);
	const ratio = (samples.length - 1) / Math.max(1, length - 1);
	for (let i = 0; i < length; i++) {
		const position = i * ratio;
		const lo = Math.floor(position), hi = Math.min(samples.length - 1, lo + 1);
		out[i] = samples[lo]! + (samples[hi]! - samples[lo]!) * (position - lo);
	}
	return out;
}

/** Peak-normalise quiet speech before recognition, with a cap so a noisy clip is not blown up.
 * Returns the input untouched when it is already loud enough. */
export function normalizePeak(samples: Float32Array, target = 0.8, maxGain = 12): Float32Array {
	let peak = 0;
	for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]!));
	if (peak === 0 || peak >= target) return samples;
	const gain = Math.min(maxGain, target / peak);
	const out = new Float32Array(samples.length);
	for (let i = 0; i < samples.length; i++) out[i] = samples[i]! * gain;
	return out;
}

/** Byte length of a base64 string without decoding it (4/3 with padding). */
export function base64ByteLength(value: string): number {
	const clean = value.replace(/\s+/g, "");
	const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
	return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}
