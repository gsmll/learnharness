/** Small learned tone classifier, shipped as a JSON asset.
 *
 * A 61-input MLP predicts the produced lexical tone (1–5) from the same detrended pitch contour,
 * voicing, duration, energy and neighbour context the live scorer has. Training uses natural AISHELL-3
 * read speech only; the probe recordings are calibration/dev data, never training data. The module has
 * no native dependency: a few matrix multiplies and a softmax in TypeScript.
 *
 * The asset records the feature layout version and the calibrated decision thresholds, so a stale or
 * malformed file falls back to the hand-written rules instead of mis-scoring.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { Tone } from "../pinyin.ts";
import { TONE_MODEL_FEATURE_COUNT, TONE_MODEL_FEATURE_VERSION } from "./tone-features.ts";

export interface ToneModelLayer {
	/** Row-major `[out][in]`, so inference is a plain dot product per output. */
	weights: number[][];
	bias: number[];
	activation: "relu" | "linear" | "softmax";
}

export interface ToneModelDecision {
	/** Fail only when the acceptable tone(s) are at most this probable… */
	maxTarget: number;
	/** …another tone is at least this probable… */
	minBestOther: number;
	/** …and the margin is at least this large. */
	minMargin: number;
}

export interface ToneModelAsset {
	version: number;
	featureVersion: number;
	/** One entry per network output, in the order of `labels`. */
	labels: Tone[];
	mean: number[];
	scale: number[];
	layers: ToneModelLayer[];
	temperature: number;
	/** `primary` replaces the hand verdict; `gate` can only reject a hand-rule pass. */
	mode?: "primary" | "gate";
	/** Feature ranges the network was trained without (zeroed before standardisation). */
	ignoreRanges?: [number, number][];
	decision: { short: ToneModelDecision; long: ToneModelDecision };
	metrics?: Record<string, unknown>;
}

export interface ToneModelPrediction {
	probabilities: Record<Tone, number>;
	best: Tone;
	bestProbability: number;
}

export interface ToneModelVerdict extends ToneModelPrediction {
	targetProbability: number;
	bestOther: Tone | null;
	bestOtherProbability: number;
	/** Confident enough to call this another tone. A pass is the absence of this, not a positive claim. */
	fail: boolean;
	decision: ToneModelDecision;
}

const LABELS: Tone[] = [1, 2, 3, 4, 5];
const MODEL_FILE = "tone-model.json";

/** Load the shipped asset. Tries an explicit path, then `dist/assets/`, then beside this source module.
 * Returns null (caller keeps the old rules) on any missing or malformed file. */
export function loadToneModel(explicitPath?: string): ToneModelAsset | null {
	const here = path.dirname(fileURLToPath(import.meta.url));
	const candidates = explicitPath
		? [explicitPath]
		: [path.join(here, "assets", MODEL_FILE), path.join(here, MODEL_FILE)];
	for (const candidate of candidates) {
		try {
			const parsed = JSON.parse(fs.readFileSync(candidate, "utf8")) as ToneModelAsset;
			return validateToneModel(parsed) ? parsed : null;
		} catch { /* try the next location */ }
	}
	return null;
}

export function validateToneModel(asset: ToneModelAsset | null | undefined): asset is ToneModelAsset {
	if (!asset || asset.version !== 1 || asset.featureVersion !== TONE_MODEL_FEATURE_VERSION) return false;
	if (!Array.isArray(asset.labels) || asset.labels.length !== LABELS.length) return false;
	if (!asset.labels.every((tone, index) => tone === LABELS[index])) return false;
	if (asset.mean.length !== TONE_MODEL_FEATURE_COUNT || asset.scale.length !== TONE_MODEL_FEATURE_COUNT) return false;
	if (!asset.layers.length || asset.layers[asset.layers.length - 1]!.activation !== "softmax") return false;
	let width = TONE_MODEL_FEATURE_COUNT;
	for (const layer of asset.layers) {
		if (layer.bias.length !== layer.weights.length || layer.weights.some(row => row.length !== width)) return false;
		width = layer.weights.length;
	}
	if (width !== LABELS.length) return false;
	if (!Number.isFinite(asset.temperature) || asset.temperature <= 0) return false;
	if (asset.mode !== undefined && asset.mode !== "primary" && asset.mode !== "gate") return false;
	if (asset.ignoreRanges && asset.ignoreRanges.some(([start, end]) => !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > TONE_MODEL_FEATURE_COUNT || end <= start)) return false;
	for (const bucket of [asset.decision?.short, asset.decision?.long]) {
		if (!bucket || ![bucket.maxTarget, bucket.minBestOther, bucket.minMargin].every(Number.isFinite)) return false;
	}
	return true;
}

function softmax(logits: number[]): number[] {
	const max = Math.max(...logits);
	const exponents = logits.map(value => Math.exp(value - max));
	const sum = exponents.reduce((total, value) => total + value, 0) || 1;
	return exponents.map(value => value / sum);
}

/** Forward pass for one feature vector. Standardisation is part of the exported model, so the
 * TypeScript path and the Python trainer see the same numbers. */
export function predictTone(asset: ToneModelAsset, features: readonly number[]): ToneModelPrediction | null {
	if (features.length !== TONE_MODEL_FEATURE_COUNT) return null;
	let values = features.map((value, index) => (value - asset.mean[index]!) / (asset.scale[index]! || 1));
	if (asset.ignoreRanges) for (const [start, end] of asset.ignoreRanges) {
		for (let index = start; index < end; index++) values[index] = 0;
	}
	for (const layer of asset.layers) {
		const next = layer.bias.map((bias, out) => {
			let sum = bias;
			const row = layer.weights[out]!;
			for (let input = 0; input < values.length; input++) sum += row[input]! * values[input]!;
			return layer.activation === "relu" ? Math.max(0, sum) : sum;
		});
		values = layer.activation === "softmax" ? softmax(next.map(value => value / asset.temperature)) : next;
	}
	const probabilities = Object.fromEntries(LABELS.map((tone, index) => [tone, values[index]!])) as Record<Tone, number>;
	let best = LABELS[0]!, bestProbability = -1;
	for (const tone of LABELS) if (probabilities[tone] > bestProbability) { best = tone; bestProbability = probabilities[tone]; }
	return { probabilities, best, bestProbability };
}

/** Compare the acceptable reading(s) with the strongest alternative. The old scorer stays the fallback
 * when this returns null (weak voicing, missing model). */
export function judgeToneModel(
	asset: ToneModelAsset, features: readonly number[], acceptable: readonly Tone[], length: number,
): ToneModelVerdict | null {
	const prediction = predictTone(asset, features);
	if (!prediction) return null;
	const allowed = new Set(acceptable);
	let targetProbability = 0;
	for (const tone of allowed) targetProbability += prediction.probabilities[tone];
	let bestOther: Tone | null = null, bestOtherProbability = 0;
	for (const tone of LABELS) {
		if (allowed.has(tone)) continue;
		if (prediction.probabilities[tone] > bestOtherProbability) { bestOther = tone; bestOtherProbability = prediction.probabilities[tone]; }
	}
	const decision = length <= 4 ? asset.decision.short : asset.decision.long;
	const fail = bestOther !== null
		&& targetProbability <= decision.maxTarget
		&& bestOtherProbability >= decision.minBestOther
		&& bestOtherProbability - targetProbability >= decision.minMargin;
	return { ...prediction, targetProbability, bestOther, bestOtherProbability, fail, decision };
}
