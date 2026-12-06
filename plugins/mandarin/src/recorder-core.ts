/** Pure end-of-utterance logic for live pitch capture, separated from Web Audio so it can be tested. */
import type { PitchFrame } from "./pitch.ts";

export interface CollectorOptions {
	/** Stop after this many seconds regardless. */
	maxSeconds?: number;
	/** Stop this long after the last voiced frame once enough speech was heard. */
	silenceSeconds?: number;
	/** Voiced frames required before silence can end the recording. */
	minVoicedFrames?: number;
}

export class FrameCollector {
	readonly frames: PitchFrame[] = [];
	private voiced = 0;
	private lastVoicedAt = -Infinity;
	private readonly maxSeconds: number;
	private readonly silenceSeconds: number;
	private readonly minVoicedFrames: number;
	constructor(options: CollectorOptions = {}) {
		this.maxSeconds = options.maxSeconds ?? 4;
		this.silenceSeconds = options.silenceSeconds ?? 0.5;
		this.minVoicedFrames = options.minVoicedFrames ?? 8;
	}
	/** Add a frame; returns true when capture should stop. */
	push(frame: PitchFrame): boolean {
		this.frames.push(frame);
		if (frame.voiced) { this.voiced++; this.lastVoicedAt = frame.t; }
		if (frame.t >= this.maxSeconds) return true;
		return this.voiced >= this.minVoicedFrames && frame.t - this.lastVoicedAt >= this.silenceSeconds;
	}
	get heardSpeech(): boolean { return this.voiced >= this.minVoicedFrames; }
	/** Current frames with the leading silence trimmed so contours begin at the first voiced sound. */
	trimmed(): PitchFrame[] {
		const first = this.frames.findIndex(f => f.voiced);
		return first < 0 ? [] : this.frames.slice(Math.max(0, first - 2));
	}
}
