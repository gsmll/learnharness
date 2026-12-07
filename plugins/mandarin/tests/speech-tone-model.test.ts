import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreAttempt } from "../src/speech/score.ts";
import { loadToneModel } from "../src/speech/tone-model.ts";
import { judgeToneModel, predictTone, validateToneModel, type ToneModelAsset } from "../src/speech/tone-model.ts";
import { TONE_MODEL_FEATURE_COUNT } from "../src/speech/tone-features.ts";

const syllabify = (hanzi: string) => [...hanzi].map(ch => ({ chars: ch, pinyin: ch === "妈" ? "mà" : "mā", known: true }));

/** A one-layer network with no feature weights and a bias that always predicts `tone`. */
function fixedToneAsset(tone: 1 | 2 | 3 | 4 | 5): ToneModelAsset {
	const weights = Array.from({ length: 5 }, () => Array<number>(TONE_MODEL_FEATURE_COUNT).fill(0));
	const bias = [0, 0, 0, 0, 0];
	bias[tone - 1] = 10;
	return {
		version: 1,
		featureVersion: 1,
		labels: [1, 2, 3, 4, 5],
		mean: Array(TONE_MODEL_FEATURE_COUNT).fill(0),
		scale: Array(TONE_MODEL_FEATURE_COUNT).fill(1),
		layers: [{ weights, bias, activation: "softmax" }],
		temperature: 1,
		decision: {
			short: { maxTarget: 0.4, minBestOther: 0.5, minMargin: 0.15 },
			long: { maxTarget: 0.35, minBestOther: 0.45, minMargin: 0.1 },
		},
	};
}

const fallingPitch = {
	levels: Array.from({ length: 24 }, (_, index) => 4.5 - 2 * (index / 23)),
	voiced: Array<boolean>(24).fill(true),
	energy: Array<number>(24).fill(0.1),
	startSeconds: 0,
	endSeconds: 0.15,
	calibrated: true,
};

test("tone model asset validation and forward pass are deterministic", () => {
	const asset = fixedToneAsset(4);
	assert.equal(validateToneModel(asset), true);
	assert.equal(validateToneModel({ ...asset, featureVersion: 99 }), false);
	assert.equal(validateToneModel({ ...asset, layers: [] }), false);
	const prediction = predictTone(asset, Array(TONE_MODEL_FEATURE_COUNT).fill(0));
	assert.ok(prediction);
	assert.equal(prediction.best, 4);
	assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);

	const verdict = judgeToneModel(asset, Array(TONE_MODEL_FEATURE_COUNT).fill(0), [1], 2);
	assert.ok(verdict);
	assert.equal(verdict.fail, true);
	assert.equal(verdict.bestOther, 4);
});

test("a learned model overrides the hand rules and fails a confidently different tone", () => {
	const input = {
		target: { hanzi: "妈", pinyin: "mā" },
		recognition: { text: "妈" },
		pitch: fallingPitch,
		syllabify,
	};
	const rules = scoreAttempt(input);
	assert.equal(rules.syllables[0]!.tone?.pass, false, "the old rules reject a falling first tone");

	const wrong = scoreAttempt({ ...input, toneModel: fixedToneAsset(4) });
	assert.equal(wrong.syllables[0]!.tone?.pass, false);
	assert.equal(wrong.tonesPass, false);
	assert.equal(wrong.pass, false);

	const right = scoreAttempt({ ...input, toneModel: fixedToneAsset(1) });
	assert.equal(right.syllables[0]!.tone?.pass, true);
	assert.equal(right.tonesPass, true);
	assert.equal(right.pass, true);
	assert.equal(right.syllables[0]!.tone?.model?.bestOther !== 1, true);
});

test("the shipped asset loads and is a conservative gate", () => {
	const asset = loadToneModel();
	assert.ok(asset, "src/speech/tone-model.json should load");
	assert.equal(asset.mode, "gate");
	assert.equal(asset.featureVersion, 1);
	const prediction = predictTone(asset, Array(TONE_MODEL_FEATURE_COUNT).fill(0));
	assert.ok(prediction);
	assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);
});

test("a gate model can reject an old-rule pass but never rescue an old-rule fail", () => {
	const flatHigh = {
		levels: Array<number>(24).fill(5),
		voiced: Array<boolean>(24).fill(true),
		energy: Array<number>(24).fill(0.1),
		startSeconds: 0,
		endSeconds: 0.4,
		calibrated: true,
	};
	const base = { target: { hanzi: "妈", pinyin: "mà" }, recognition: { text: "妈" }, pitch: flatHigh, syllabify };
	assert.equal(scoreAttempt(base).syllables[0]!.tone?.pass, true, "the old rules accept a reduced fourth tone");
	const gate = { ...fixedToneAsset(1), mode: "gate" as const };
	const rejected = scoreAttempt({ ...base, toneModel: gate });
	assert.equal(rejected.syllables[0]!.tone?.pass, false);
	assert.equal(rejected.tonesPass, false);
	const falling = { ...base, target: { hanzi: "妈", pinyin: "mā" }, pitch: fallingPitch };
	assert.equal(scoreAttempt(falling).syllables[0]!.tone?.pass, false);
	assert.equal(scoreAttempt({ ...falling, toneModel: { ...fixedToneAsset(1), mode: "gate" as const } }).syllables[0]!.tone?.pass, false);
});

test("a model decision leaves a weak window to the old uncertain path", () => {
	const quiet = {
		...fallingPitch,
		voiced: Array<boolean>(24).fill(false),
	};
	const result = scoreAttempt({
		target: { hanzi: "妈", pinyin: "mā" }, recognition: { text: "妈" }, pitch: quiet, syllabify,
		toneModel: fixedToneAsset(4),
	});
	assert.equal(result.syllables[0]!.tone?.uncertain, true);
	assert.equal(result.syllables[0]!.tone?.pass, false);
});
