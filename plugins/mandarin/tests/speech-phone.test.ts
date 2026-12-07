import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import {
	IPA_TOKENS, PhoneModel, alignLabels, alignPhoneWindows, ctcLogLikelihood, ipaSyllable, phoneMarginScore, type PhoneModelSpec,
} from "../src/speech/phone.ts";

test("pinyin syllables map to the model's broad IPA phone set", () => {
	const cases: [string, string[]][] = [
		["nǐ", ["n", "i"]], ["hǎo", ["x", "a", "u"]], ["zhī", ["tʂ", "ʐ"]], ["sī", ["s", "ɹ"]],
		["xué", ["ɕ", "ɥ", "ɛ"]], ["quán", ["tɕ", "ɥ", "ɛ", "n"]], ["wǒ", ["w", "o"]],
		["ér", ["ɚ"]], ["nǚ", ["n", "y"]], ["lüè", ["l", "ɥ", "ɛ"]], ["shuǐ", ["ʂ", "w", "e", "i"]],
		["diǎnr", ["t", "j", "ɛ", "n", "ɚ"]],
	];
	for (const [pinyin, phones] of cases) assert.deepEqual(ipaSyllable(pinyin).phones, phones, pinyin);
	const allowed = new Set<string>(IPA_TOKENS);
	for (const syllable of ["bā", "pō", "miāo", "fēng", "dùn", "tòng", "gǒu", "kū", "hǎo", "jiǔ", "qún", "xióng", "zhǎ", "chī", "shuāi", "rì", "zì", "cì", "sūn", "yuè", "wēng", "yīng", "ér"]) {
		for (const phone of ipaSyllable(syllable).phones) assert.ok(allowed.has(phone), `${syllable} → ${phone}`);
	}
});

test("CTC forward likelihood prefers the labels the frames support", () => {
	// Four frames, three classes: blank, phone 1, phone 2.
	const classes = 3, frames = 4;
	const logp = new Float32Array(frames * classes);
	const set = (frame: number, values: number[]) => { for (let c = 0; c < classes; c++) logp[frame * classes + c] = Math.log(values[c]!); };
	set(0, [0.8, 0.1, 0.1]); set(1, [0.1, 0.8, 0.1]); set(2, [0.1, 0.8, 0.1]); set(3, [0.8, 0.1, 0.1]);
	const one = ctcLogLikelihood(logp, frames, classes, [1]);
	const two = ctcLogLikelihood(logp, frames, classes, [2]);
	assert.ok(one > two, `${one} vs ${two}`);
	assert.ok(Number.isFinite(one));
});

test("margin-to-score mapping is centred and monotone", () => {
	assert.equal(phoneMarginScore(0), 50);
	assert.ok(phoneMarginScore(0.2)! > 70);
	assert.ok(phoneMarginScore(-0.2)! < 30);
	assert.equal(phoneMarginScore(null), null);
});

test("a phone model downloads exactly, verifies its hash, and refuses a corrupt body", async () => {
	const data = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-phone-"));
	const payload = Buffer.from("phone-model-fixture");
	const spec: PhoneModelSpec = {
		id: "fixture", label: "Fixture", url: "https://example.invalid/model.onnx",
		bytes: payload.length, approxMb: 0, sha256: createHash("sha256").update(payload).digest("hex"), license: "MIT",
	};
	const ok = new PhoneModel({
		dataDirectory: data, assetsDirectory: data, spec,
		fetchImpl: async () => new Response(payload, { status: 200 }),
	});
	const status = await ok.download();
	assert.equal(status.installed, true);
	assert.equal(ok.status().bytes, payload.length);
	assert.equal(fs.statSync(ok.modelPath).size, payload.length);

	const corruptData = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-phone-bad-"));
	const corrupt = new PhoneModel({
		dataDirectory: corruptData, assetsDirectory: corruptData,
		spec: { ...spec, sha256: "0".repeat(64) },
		fetchImpl: async () => new Response(payload, { status: 200 }),
	});
	await assert.rejects(() => corrupt.download(), /integrity/);
	assert.equal(corrupt.isInstalled(), false);
	assert.equal(fs.readdirSync(path.join(corruptData, "models")).length, 0, "the partial file is removed");
	fs.rmSync(data, { recursive: true, force: true });
	fs.rmSync(corruptData, { recursive: true, force: true });
});

test("CTC forced alignment puts each label in the frames that support it", () => {
	// Three classes: blank, phone a, phone b. The audio has a at frames 1-2 and b at frames 5-6.
	const classes = 3, frames = 8;
	const logp = new Float32Array(frames * classes);
	const set = (frame: number, values: number[]) => { for (let c = 0; c < classes; c++) logp[frame * classes + c] = Math.log(values[c]!); };
	set(0, [0.9, 0.05, 0.05]); set(1, [0.05, 0.9, 0.05]); set(2, [0.05, 0.9, 0.05]);
	set(3, [0.9, 0.05, 0.05]); set(4, [0.9, 0.05, 0.05]);
	set(5, [0.05, 0.05, 0.9]); set(6, [0.05, 0.05, 0.9]); set(7, [0.9, 0.05, 0.05]);
	const alignment = alignLabels(logp, frames, classes, [1, 2], frames * 0.02);
	assert.ok(alignment);
	assert.equal(alignment.spans.length, 2);
	assert.ok(alignment.spans[0]!.start <= 0.04 && alignment.spans[0]!.end >= 0.06, JSON.stringify(alignment.spans));
	assert.ok(alignment.spans[1]!.start <= 0.1 && alignment.spans[1]!.end >= 0.14, JSON.stringify(alignment.spans));
	assert.ok(alignment.confidence < 0, "mean log posterior is negative");

	// A target label that the frames never emit must not produce an invented window.
	assert.equal(alignLabels(logp, frames, classes, [1, 2, 1], frames * 0.02), null);
});

test("aligned syllable windows follow the phone sequence", () => {
	const classes = 33, frames = 9;
	const labels = ["n", "i", "x", "a", "u"].map(phone => IPA_TOKENS.indexOf(phone as typeof IPA_TOKENS[number]));
	assert.ok(labels.every(label => label > 0));
	const logp = new Float32Array(frames * classes);
	const at = [1, 2, 4, 5, 6];
	for (let frame = 0; frame < frames; frame++) {
		const row = new Float32Array(classes);
		row.fill(0.01);
		const index = at.indexOf(frame);
		if (index >= 0) row[labels[index]!] = 0.9;
		else row[0] = 0.9;
		for (let c = 0; c < classes; c++) logp[frame * classes + c] = Math.log(row[c]!);
	}
	const windows = alignPhoneWindows(logp, frames, classes, ["nǐ", "hǎo"], frames * 0.02);
	assert.ok(windows);
	assert.equal(windows.windows.length, 2);
	assert.ok(windows.windows[0]!.start < windows.windows[1]!.start);
	assert.ok(windows.windows[0]!.end <= windows.windows[1]!.start);
});
