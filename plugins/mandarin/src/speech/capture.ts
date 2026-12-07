/** Microphone PCM capture for the Say it panel: raw samples for the WAV upload plus live YIN frames
 * for the meter. Uses the same YIN estimator and end-of-utterance collector as the tone trainer. */
import { rms, yin, type PitchFrame } from "../pitch.ts";
import { FrameCollector, type CollectorOptions } from "../recorder-core.ts";
import { resampleLinear } from "./wav.ts";

export interface PcmOptions extends CollectorOptions {
	signal: AbortSignal;
	/** Called about every 25 ms with the newest frame. */
	onFrame?: (frame: PitchFrame) => void;
}

export interface PcmResult {
	/** Mono samples at `sampleRate` (the AudioContext rate, often 44.1 or 48 kHz). */
	samples: Float32Array;
	sampleRate: number;
	frames: PitchFrame[];
	durationSeconds: number;
}

export interface PcmRecording {
	done: Promise<PcmResult>;
	stop(): void;
}

const INTERVAL_MS = 25;
const SILENCE_RMS = 0.012;

/** Open the microphone and capture both PCM and pitch frames until stop, end of utterance or abort.
 * Rejects with a readable message when the microphone is missing or permission is refused. */
export async function startPcmRecording(options: PcmOptions): Promise<PcmRecording> {
	if (!navigator.mediaDevices?.getUserMedia) throw new Error("This window cannot access a microphone (getUserMedia unavailable).");
	let stream: MediaStream;
	try {
		stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
	} catch (error) {
		const name = (error as DOMException).name;
		throw new Error(name === "NotAllowedError" ? "Microphone permission was denied. Allow it for this app and try again."
			: name === "NotFoundError" ? "No microphone found."
			: `Could not open the microphone: ${(error as Error).message}`);
	}
	let audio: AudioContext;
	try {
		audio = new AudioContext({ sampleRate: 16_000 });
	} catch {
		audio = new AudioContext();
	}
	const sampleRate = audio.sampleRate;
	void audio.resume().catch(() => {});
	const source = audio.createMediaStreamSource(stream);
	const processor = audio.createScriptProcessor(1024, 1, 1);
	const mute = audio.createGain();
	mute.gain.value = 0;
	source.connect(processor);
	processor.connect(mute);
	mute.connect(audio.destination);

	const chunks: Float32Array[] = [];
	let length = 0;
	const collector = new FrameCollector(options);
	const { promise, resolve } = Promise.withResolvers<PcmResult>();
	let finished = false;
	let framesSince = 0;
	const finish = () => {
		if (finished) return;
		finished = true;
		options.signal.removeEventListener("abort", finish);
		processor.disconnect();
		source.disconnect();
		mute.disconnect();
		for (const track of stream.getTracks()) track.stop();
		void audio.close().catch(() => {});
		const samples = new Float32Array(length);
		let at = 0;
		for (const chunk of chunks) { samples.set(chunk, at); at += chunk.length; }
		resolve({ samples, sampleRate, frames: collector.frames, durationSeconds: samples.length / sampleRate });
	};
	processor.onaudioprocess = event => {
		if (finished) return;
		const input = event.inputBuffer.getChannelData(0);
		const copy = new Float32Array(input.length);
		copy.set(input);
		chunks.push(copy);
		length += copy.length;
		framesSince += copy.length;
		const elapsed = length / sampleRate;
		if (framesSince < (sampleRate * INTERVAL_MS) / 1000) return;
		framesSince = 0;
		const windowSamples = Math.min(copy.length, Math.floor(sampleRate * 0.04));
		const window = length >= windowSamples ? concatTail(chunks, windowSamples) : copy;
		const level = rms(window);
		const pitch = level < SILENCE_RMS ? { hz: 0 } : yin(window, sampleRate);
		const frame: PitchFrame = { t: elapsed, hz: pitch.hz, rms: level, voiced: pitch.hz > 0 };
		const stop = collector.push(frame);
		options.onFrame?.(frame);
		if (stop) finish();
	};
	options.signal.addEventListener("abort", finish, { once: true });
	return { done: promise, stop: finish };
}

/** 16 kHz mono samples ready for a WAV upload. */
export function prepareUpload(result: PcmResult): Float32Array {
	return result.sampleRate === 16_000 ? result.samples : resampleLinear(result.samples, result.sampleRate, 16_000);
}

function concatTail(chunks: Float32Array[], count: number): Float32Array {
	const out = new Float32Array(count);
	let written = 0;
	for (let index = chunks.length - 1; index >= 0 && written < count; index--) {
		const chunk = chunks[index]!;
		const take = Math.min(chunk.length, count - written);
		out.set(chunk.subarray(chunk.length - take), count - written - take);
		written += take;
	}
	return out;
}
