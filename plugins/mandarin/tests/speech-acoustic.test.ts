import assert from "node:assert/strict";
import { test } from "node:test";
import { trackPitch } from "../src/pitch.ts";
import { scoreShadow } from "../src/pitch.ts";
import { compareAcoustic, dtwDistance } from "../src/speech/acoustic.ts";
import { whisperGop } from "../src/speech/gop.ts";
import { logMelFrames } from "../src/speech/mfcc.ts";
import { parseWhisperServerJson } from "../src/speech/whisper.ts";
import type { WhisperResult } from "../src/speech/whisper.ts";
import { segmentSyllables } from "../src/speech/segment.ts";

const SR = 16_000;

/** Three voiced bursts separated by silence. */
function threeSyllables(frequency = 180): Float32Array {
	const samples = new Float32Array(Math.round(1.5 * SR));
	const bursts = [[0.15, 0.12], [0.48, 0.14], [0.82, 0.18]] as const;
	for (const [start, duration] of bursts) {
		const from = Math.round(start * SR), to = Math.round((start + duration) * SR);
		for (let i = from; i < to; i++) {
			const t = (i - from) / SR;
			const envelope = Math.sin(Math.PI * Math.min(1, t / duration));
			samples[i] = 0.25 * envelope * Math.sin(2 * Math.PI * frequency * t);
		}
	}
	return samples;
}

test("energy/voicing segmentation finds one window per syllable and the valley boundaries", () => {
	const samples = threeSyllables();
	const frames = trackPitch(samples, SR, { silenceRms: 0.005, hopSeconds: 0.01, windowSeconds: 0.04 });
	const segmentation = segmentSyllables(frames, 3);
	assert.ok(segmentation);
	assert.equal(segmentation.windows.length, 3);
	assert.ok(segmentation.windows[0]!.end <= segmentation.windows[1]!.start + 1e-9);
	assert.ok(segmentation.windows[1]!.end <= segmentation.windows[2]!.start + 1e-9);
	assert.ok(segmentation.windows[0]!.start < 0.2);
	assert.ok(segmentation.windows[2]!.end > 0.95);
});

test("log-mel DTW is near zero for identical syllable audio and large for a different spectral shape", () => {
	const samples = threeSyllables();
	const frames = trackPitch(samples, SR, { silenceRms: 0.005, hopSeconds: 0.01, windowSeconds: 0.04 });
	const segmentation = segmentSyllables(frames, 3)!;
	const same = compareAcoustic(samples, segmentation.windows, samples, segmentation.windows);
	assert.ok(same);
	assert.ok(same.scores.every(score => score >= 85), JSON.stringify(same));
	assert.ok(same.distances.every(distance => distance < 0.1));

	const high = threeSyllables(420);
	const different = compareAcoustic(high, segmentation.windows, samples, segmentation.windows);
	assert.ok(different);
	assert.ok(different.scores.some(score => score < 70), JSON.stringify(different));

	const a = logMelFrames(samples, { sampleRate: SR }, 0.15, 0.3);
	const b = logMelFrames(samples, { sampleRate: SR }, 0.48, 0.64);
	assert.ok(a.length > 2 && b.length > 2);
	assert.ok(dtwDistance(a, a) === 0);
});

test("shadow scoring ignores range offset but catches the opposite movement", () => {
	const rising = [1, 1.4, 1.8, 2.2, 2.8, 3.4, 4];
	const same = scoreShadow(rising, rising.map(value => value + 1));
	assert.ok(same.score >= 90, JSON.stringify(same));
	assert.ok(same.correlation > 0.9);
	const opposite = scoreShadow(rising, [...rising].reverse());
	assert.ok(opposite.score < 70, JSON.stringify(opposite));
	assert.ok(opposite.correlation < 0);
});

function result(text: string, tokens: { text: string; probability: number }[]): WhisperResult {
	return {
		rawText: text, text, tokens, segments: [],
		durationSeconds: 1, model: "fake", latencyMs: 1, prompt: null,
	};
}

test("whisper GOP is low when the free decode did not produce the target", () => {
	const high = whisperGop(
		result("学生", [{ text: "学", probability: 0.9 }, { text: "生", probability: 0.9 }]),
		result("学生", [{ text: "学", probability: 0.9 }, { text: "生", probability: 0.9 }]),
		[["学"], ["生"]],
	);
	assert.deepEqual(high.syllables, [95, 95]);

	const repaired = whisperGop(
		result("僧生", [{ text: "僧", probability: 0.9 }, { text: "生", probability: 0.9 }]),
		result("学生", [{ text: "学", probability: 0.95 }, { text: "生", probability: 0.9 }]),
		[["学"], ["生"]],
	);
	assert.ok(repaired.syllables[0]! <= 30, JSON.stringify(repaired));
});

test("whisper-server JSON becomes words with probabilities", () => {
	const parsed = parseWhisperServerJson({
		text: "你好。",
		segments: [{ text: "你好。", start: 0, end: 0.7, words: [{ word: "你好", start: 0.01, end: 0.4, probability: 0.92 }] }],
	});
	assert.equal(parsed.rawText, "你好。");
	assert.equal(parsed.text, "你好。");
	assert.equal(parsed.tokens.length, 1);
	assert.equal(parsed.tokens[0]!.probability, 0.92);
	assert.equal(parsed.tokens[0]!.fromMs, 10);
});
