import { rms, yin, type PitchFrame } from "../pitch.ts";
import { FrameCollector, type CollectorOptions } from "../recorder-core.ts";

export interface RecordingOptions extends CollectorOptions {
	signal: AbortSignal;
	/** Called about every 25 ms with the newest frame and everything so far. */
	onFrame?: (frame: PitchFrame, all: PitchFrame[]) => void;
}
export interface Recording {
	/** Resolves with the captured frames once stopped (auto-stop, stop(), abort or max length). */
	done: Promise<PitchFrame[]>;
	stop(): void;
}

const INTERVAL_MS = 25;
const SILENCE_RMS = 0.012;

/** Open the microphone and track pitch (YIN) until end of utterance. Rejects with a readable message when
 * the mic is missing or permission is refused. All audio processing stays in the page; nothing is uploaded or stored. */
export async function startPitchRecording(options: RecordingOptions): Promise<Recording> {
	if (!navigator.mediaDevices?.getUserMedia) throw new Error("This window cannot access a microphone (getUserMedia unavailable).");
	let stream: MediaStream;
	try {
		stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
	} catch (error) {
		const name = (error as DOMException).name;
		throw new Error(name === "NotAllowedError" ? "Microphone permission was denied. Allow it for this app and try again." : name === "NotFoundError" ? "No microphone found." : `Could not open the microphone: ${(error as Error).message}`);
	}
	const audio = new AudioContext();
	const analyser = audio.createAnalyser();
	analyser.fftSize = 2048;
	analyser.smoothingTimeConstant = 0;
	audio.createMediaStreamSource(stream).connect(analyser);
	const buffer = new Float32Array(analyser.fftSize);
	const collector = new FrameCollector(options);
	const started = performance.now();
	const { promise, resolve } = Promise.withResolvers<PitchFrame[]>();
	let finished = false;
	const finish = () => {
		if (finished) return;
		finished = true;
		clearInterval(timer);
		for (const track of stream.getTracks()) track.stop();
		void audio.close().catch(() => {});
		options.signal.removeEventListener("abort", finish);
		resolve(collector.trimmed());
	};
	const timer = setInterval(() => {
		analyser.getFloatTimeDomainData(buffer);
		const level = rms(buffer);
		const t = (performance.now() - started) / 1000;
		const result = level < SILENCE_RMS ? { hz: 0 } : yin(buffer, audio.sampleRate);
		const frame: PitchFrame = { t, hz: result.hz, rms: level, voiced: result.hz > 0 };
		const stop = collector.push(frame);
		options.onFrame?.(frame, collector.frames);
		if (stop) finish();
	}, INTERVAL_MS);
	options.signal.addEventListener("abort", finish, { once: true });
	return { done: promise, stop: finish };
}
