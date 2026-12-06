import assert from "node:assert/strict";
import { test } from "node:test";
import { calibrateRange, chaoLabel, extractContour, fixOctaveJumps, hzToSemitone, scoreContour, scorePhrase, semitoneToHz, targetContour, toChaoLevel, trackPitch, yin, type PitchRange } from "../src/pitch.ts";
import type { Tone } from "../src/pinyin.ts";

const SR = 16000;
const RANGE: PitchRange = { lowHz: 100, highHz: 200 };

/** Harmonic voiced signal whose F0 follows `hzAt(t)` over `seconds`, optionally with leading/trailing silence. */
function synth(hzAt: (t: number) => number, seconds: number, pad = 0.15): Float32Array {
	const total = Math.floor((seconds + 2 * pad) * SR), out = new Float32Array(total);
	let phase = 0;
	for (let i = 0; i < total; i++) {
		const t = i / SR - pad;
		if (t < 0 || t > seconds) continue;
		phase += (2 * Math.PI * hzAt(t)) / SR;
		out[i] = 0.3 * Math.sin(phase) + 0.15 * Math.sin(2 * phase) + 0.08 * Math.sin(3 * phase);
	}
	return out;
}
/** Render a Chao-level contour (control values interpolated) in the speaker's range. */
function chaoSignal(levels: number[], seconds = 0.45, range = RANGE): Float32Array {
	const low = hzToSemitone(range.lowHz), high = hzToSemitone(range.highHz);
	return synth(t => {
		const position = Math.min(levels.length - 1, (t / seconds) * (levels.length - 1));
		const lo = Math.floor(position), hi = Math.min(levels.length - 1, lo + 1);
		const level = levels[lo]! + (levels[hi]! - levels[lo]!) * (position - lo);
		return semitoneToHz(low + ((level - 1) / 4) * (high - low));
	}, seconds);
}
const tone = (t: Tone, context = {}) => targetContour(t, context, 12);

test("yin recovers sine frequencies within 1%", () => {
	for (const hz of [90, 120, 180, 250, 400]) {
		const buffer = new Float32Array(1024);
		for (let i = 0; i < buffer.length; i++) buffer[i] = Math.sin((2 * Math.PI * hz * i) / SR);
		const { hz: found, probability } = yin(buffer, SR);
		assert.ok(Math.abs(found - hz) / hz < 0.01, `${hz} → ${found}`);
		assert.ok(probability > 0.8);
	}
});

test("yin rejects silence and noise-free zero buffers", () => {
	assert.equal(yin(new Float32Array(1024), SR).hz, 0);
});

test("fixOctaveJumps folds isolated octave errors", () => {
	const fixed = fixOctaveJumps([3, 3.2, 15.1, 3.4, 3.1, -9, 3.0]);
	for (const v of fixed) assert.ok(Math.abs(v - 3.2) < 1);
});

test("semitone helpers are inverses; Chao level maps the calibrated range to 1..5", () => {
	assert.ok(Math.abs(semitoneToHz(hzToSemitone(173.2)) - 173.2) < 1e-6);
	assert.ok(Math.abs(toChaoLevel(100, RANGE) - 1) < 1e-9);
	assert.ok(Math.abs(toChaoLevel(200, RANGE) - 5) < 1e-9);
	assert.ok(Math.abs(toChaoLevel(Math.sqrt(2) * 100, RANGE) - 3) < 1e-9);
});

test("calibrateRange recovers a low→high glide and rejects a monotone", () => {
	const glide = synth(t => semitoneToHz(hzToSemitone(110) + t * 12), 1.0);
	const range = calibrateRange(trackPitch(glide, SR));
	assert.ok(range);
	assert.ok(range.lowHz > 105 && range.lowHz < 135, `low ${range.lowHz}`);
	assert.ok(range.highHz > 195 && range.highHz < 225, `high ${range.highHz}`);
	assert.equal(calibrateRange(trackPitch(synth(() => 150, 1), SR)), null);
});

test("targets: Chao contours for the four tones, half-third and neutral", () => {
	assert.deepEqual([1, 2, 3, 4].map(t => chaoLabel(t as Tone)), ["55", "35", "214", "51"]);
	assert.equal(chaoLabel(3, { next: 1 }), "21(1)");
	assert.equal(chaoLabel(4, { next: 4 }), "53");
	assert.equal(chaoLabel(5, { previous: 3 }), "4");
	const t3 = targetContour(3, {}, 11);
	assert.equal(t3[0], 2);
	assert.equal(Math.min(...t3), 1);
	assert.equal(t3[10], 4);
	assert.deepEqual(targetContour(3, { next: 2 }, 3), [2, 1.5, 1]);
});

test("contour extraction renders a synthetic tone-2 rise over the target", () => {
	const frames = trackPitch(chaoSignal([3, 5]), SR);
	const contour = extractContour(frames, RANGE, 24);
	assert.ok(contour, "contour extracted");
	assert.equal(contour.levels.length, 24);
	assert.ok(contour.voicedRatio > 0.9);
	assert.ok(contour.levels[0]! > 2.5 && contour.levels[0]! < 3.6, `start ${contour.levels[0]}`);
	assert.ok(contour.levels[23]! > 4.4, `end ${contour.levels[23]}`);
	const score = scoreContour(contour.levels, targetContour(2, {}, 24), 2);
	assert.ok(score.score >= 85, `score ${score.score}`);
	assert.equal(score.heardAs, 2);
	assert.ok(score.pass);
});

const SHAPES: Record<1 | 2 | 3 | 4, number[]> = { 1: [5, 5], 2: [3, 5], 3: targetContour(3, {}, 12), 4: [5, 1] };

test("each synthetic tone is classified as itself and scores well against its own target", () => {
	for (const t of [1, 2, 3, 4] as const) {
		const contour = extractContour(trackPitch(chaoSignal(SHAPES[t]), SR), RANGE)!;
		assert.ok(contour, `tone ${t}`);
		const score = scoreContour(contour.levels, targetContour(t, {}, 24), t);
		assert.equal(score.heardAs, t, `tone ${t} heard as ${score.heardAs}`);
		assert.ok(score.score >= 80, `tone ${t} scored ${score.score}`);
	}
});

test("wrong tone scores poorly with actionable feedback", () => {
	const contour = extractContour(trackPitch(chaoSignal(SHAPES[4]), SR), RANGE)!;
	const score = scoreContour(contour.levels, targetContour(2, {}, 24), 2);
	assert.ok(score.score < 50, `score ${score.score}`);
	assert.equal(score.heardAs, 4);
	assert.ok(!score.pass);
	assert.ok(score.feedback.some(f => /tone 4/.test(f)));
});

test("right shape in the wrong register is penalised on height only", () => {
	const low = extractContour(trackPitch(chaoSignal([1.2, 2.4]), SR), RANGE)!;
	const score = scoreContour(low.levels, targetContour(2, {}, 24), 2);
	assert.ok(score.shape > 0.75, `shape ${score.shape}`);
	assert.ok(score.height < 0.6, `height ${score.height}`);
	assert.ok(score.feedback.some(f => /too low/.test(f)));
});

test("octave-doubled tracker frames do not break extraction", () => {
	const frames = trackPitch(chaoSignal(SHAPES[1]), SR);
	frames[20]!.hz *= 2; frames[21]!.hz /= 2;
	const contour = extractContour(frames, RANGE)!;
	assert.ok(Math.max(...contour.levels) - Math.min(...contour.levels) < 1);
});

test("silence yields no contour", () => {
	assert.equal(extractContour(trackPitch(new Float32Array(SR), SR), RANGE), null);
});

test("scorePhrase splits a two-syllable phrase and scores each (sandhi ní hǎo)", () => {
	const levels = [...targetContour(2, { next: 3 }, 12), ...targetContour(3, {}, 12)];
	const phrase = scorePhrase(levels, [2, 3]);
	assert.equal(phrase.length, 2);
	assert.ok(phrase.every(s => s.score >= 85), JSON.stringify(phrase.map(s => s.score)));
	void tone;
});
