import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { encodeWav } from "../src/speech/wav.ts";
import { MAX_AUDIO_SECONDS, WhisperCli, parseWhisperJson, type WhisperExec, type WhisperModelSpec } from "../src/speech/whisper.ts";

const tmp = (prefix = "mandarin-whisper-") => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

/** A fake `whisper-cli` binary so `binary()`/`available` behave like a real install. */
function fakeBinary(): string {
	const file = path.join(tmp(), "whisper-cli");
	fs.writeFileSync(file, "#!/bin/sh\nexit 0\n", { mode: 0o755 });
	return file;
}

const JSON_FIXTURE = {
	transcription: [{
		timestamps: { from: "00:00:00,000", to: "00:00:01,200" },
		offsets: { from: 0, to: 1200 },
		text: "你好嗎?",
		tokens: [
			{ text: "[_BEG_]", p: 0.99, offsets: { from: 0, to: 0 } },
			{ text: "你好", p: 0.9, offsets: { from: 10, to: 330 } },
			{ text: "嗎", p: 0.56, offsets: { from: 330, to: 490 } },
			{ text: "?", p: 0.74, offsets: { from: 490, to: 600 } },
			{ text: "[_TT_93]", p: 0.03, offsets: { from: 1200, to: 1200 } },
		],
	}],
};

function fakeExec(fixture: unknown = JSON_FIXTURE) {
	const calls: { file: string; args: string[]; timeout?: number; signal?: AbortSignal }[] = [];
	const exec: WhisperExec = async (file, args, options) => {
		calls.push({ file, args, timeout: options?.timeout, signal: options?.signal });
		const output = args[args.indexOf("-of") + 1]!;
		fs.writeFileSync(`${output}.json`, JSON.stringify(fixture));
		return { stdout: "" };
	};
	return { exec, calls };
}

/** Build a fake model on disk and a matching pinned spec. */
function fakeModel(bytes = randomBytes(256)) {
	const spec: WhisperModelSpec = { id: "tiny", label: "Tiny", url: "https://example.invalid/tiny.bin", bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), approxMb: 0 };
	return { spec, bytes };
}

function setup() {
	const data = tmp(), scratch = tmp(), binary = fakeBinary();
	const { spec, bytes } = fakeModel();
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	fs.writeFileSync(path.join(data, "models", "ggml-tiny.bin"), bytes);
	const { exec, calls } = fakeExec();
	const cli = new WhisperCli({ dataDirectory: data, exec, binary, tmpdir: scratch, models: { tiny: spec } });
	return { data, scratch, binary, spec, bytes, exec, calls, cli };
}

const wavOf = (seconds: number) => encodeWav(new Float32Array(Math.round(seconds * 16_000)), 16_000);

test("transcribe runs whisper-cli by argv on a 16 kHz WAV, with no prompt by default, and cleans up", async () => {
	const { cli, scratch, calls } = setup();
	const result = await cli.transcribeWav(wavOf(1.2), { model: "tiny" });
	assert.equal(result.model, "tiny");
	assert.equal(result.rawText, "你好嗎?");
	assert.equal(result.text, "你好吗?", "traditional 嗎 is normalised");
	assert.equal(result.tokens.length, 3, "special tokens are dropped");
	assert.equal(result.tokens[1]!.probability, 0.56);
	assert.equal(result.tokens[0]!.fromMs, 10);
	assert.equal(result.prompt, null);
	assert.ok(result.latencyMs >= 0);
	assert.equal(`${calls[0]!.args[calls[0]!.args.indexOf("-l") + 1]}`, "zh");
	assert.ok(calls[0]!.args.includes("-ojf"));
	assert.ok(!calls[0]!.args.includes("--prompt"));
	assert.equal(calls[0]!.args[calls[0]!.args.indexOf("-f") + 1]!.endsWith(".wav"), true);
	assert.deepEqual(fs.readdirSync(scratch), [], "temp WAV and JSON directories were removed");
});

test("a constrained pass can add an initial prompt for benchmarking", async () => {
	const { cli, calls } = setup();
	await cli.transcribeWav(wavOf(1), { model: "tiny", prompt: "你好" });
	const promptAt = calls[0]!.args.indexOf("--prompt");
	assert.ok(promptAt > 0);
	assert.equal(calls[0]!.args[promptAt + 1], "你好");
});

test("clips over 15 s and unknown or missing models are refused before running whisper", async () => {
	const { cli, calls } = setup();
	await assert.rejects(cli.transcribeWav(wavOf(MAX_AUDIO_SECONDS + 1), { model: "tiny" }), /too long/);
	assert.equal(calls.length, 0);

	await assert.rejects(cli.transcribeWav(wavOf(1), { model: "huge" }), /Unknown speech model/);
	const missing = new WhisperCli({ dataDirectory: tmp(), exec: calls.length ? fakeExec().exec : fakeExec().exec, binary: fakeBinary(), tmpdir: tmp(), models: { tiny: fakeModel().spec } });
	await assert.rejects(missing.transcribeWav(wavOf(1), { model: "tiny" }), /not downloaded/);
});

test("timeouts, missing binaries and bad JSON produce readable errors", async () => {
	const { spec } = fakeModel();
	const data = tmp();
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	fs.writeFileSync(path.join(data, "models", "ggml-tiny.bin"), Buffer.alloc(spec.bytes));
	const timeout: WhisperExec = async () => { throw Object.assign(new Error("killed"), { killed: true }); };
	const cli = new WhisperCli({ dataDirectory: data, exec: timeout, binary: fakeBinary(), tmpdir: tmp(), models: { tiny: spec } });
	await assert.rejects(cli.transcribeWav(wavOf(1), { model: "tiny", timeoutMs: 1234 }), /timed out after 1 s/);

	const noBinary = new WhisperCli({ dataDirectory: data, exec: timeout, binary: path.join(tmp(), "nope"), tmpdir: tmp(), models: { tiny: spec } });
	assert.equal(noBinary.status().binary, null);
	assert.equal(noBinary.status().available, false);
	await assert.rejects(noBinary.transcribeWav(wavOf(1), { model: "tiny" }), /not installed/);

	const garbage: WhisperExec = async (_file, args) => { fs.writeFileSync(`${args[args.indexOf("-of") + 1]}.json`, "{oops"); return { stdout: "" }; };
	const bad = new WhisperCli({ dataDirectory: data, exec: garbage, binary: fakeBinary(), tmpdir: tmp(), models: { tiny: spec } });
	await assert.rejects(bad.transcribeWav(wavOf(1), { model: "tiny" }), /invalid JSON/);
});

test("JSON parsing keeps token probabilities and normalises traditional output", () => {
	const parsed = parseWhisperJson(JSON.stringify(JSON_FIXTURE));
	assert.equal(parsed.rawText, "你好嗎?");
	assert.equal(parsed.text, "你好吗?");
	assert.deepEqual(parsed.tokens.map(token => token.text), ["你好", "嗎", "?"]);
	assert.equal(parsed.tokens[0]!.probability, 0.9);
	assert.throws(() => parseWhisperJson("{}"), /no transcription/);
	assert.throws(() => parseWhisperJson("not json"), /invalid JSON/);
});

test("download streams to a pinned size and SHA-256, reporting progress, and installs the model", async () => {
	const data = tmp();
	const { spec, bytes } = fakeModel(randomBytes(4096));
	const progress: number[] = [];
	const cli = new WhisperCli({
		dataDirectory: data, models: { tiny: spec },
		fetchImpl: async () => new Response(bytes, { status: 200 }),
	});
	const status = await cli.download("tiny", { onProgress: update => progress.push(update.percent) });
	assert.equal(status.installed, true);
	assert.equal(status.bytes, bytes.length);
	assert.ok(progress.length >= 1);
	assert.equal(progress[progress.length - 1], 100);
	assert.equal(cli.verify("tiny"), true);
	assert.equal(cli.selected(), "tiny");
	assert.deepEqual(fs.readdirSync(path.join(data, "models")).filter(name => name.endsWith(".part")), []);
});

test("a corrupt or oversized download is rejected and never installed", async () => {
	const data = tmp();
	const { spec } = fakeModel(randomBytes(2048));
	const wrong = new WhisperCli({ dataDirectory: data, models: { tiny: spec }, fetchImpl: async () => new Response(randomBytes(2048)) });
	await assert.rejects(wrong.download("tiny"), /SHA-256/);
	assert.equal(fs.existsSync(path.join(data, "models", "ggml-tiny.bin")), false);
	assert.deepEqual(fs.readdirSync(path.join(data, "models")), []);

	const bigger = new WhisperCli({ dataDirectory: data, models: { tiny: spec }, fetchImpl: async () => new Response(randomBytes(4096)) });
	await assert.rejects(bigger.download("tiny"), /larger than its pinned size/);
	assert.deepEqual(fs.readdirSync(path.join(data, "models")), []);
});

test("downloads are cancellable and leave no partial file", async () => {
	const data = tmp();
	const { spec, bytes } = fakeModel(randomBytes(8192));
	let streamController!: ReadableStreamDefaultController<Uint8Array>;
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			streamController = controller;
			controller.enqueue(bytes.slice(0, 1024));
			// Never finish: the download must be stopped by the abort signal.
		},
	});
	const started = Promise.withResolvers<void>();
	const cli = new WhisperCli({ dataDirectory: data, models: { tiny: spec }, fetchImpl: async (_url, init) => {
		init?.signal?.addEventListener("abort", () => streamController.error(new DOMException("Aborted", "AbortError")));
		started.resolve();
		return new Response(stream, { status: 200 });
	} });
	const controller = new AbortController();
	const running = cli.download("tiny", { signal: controller.signal });
	await started.promise;
	controller.abort();
	await assert.rejects(running, /abort/i);
	assert.deepEqual(fs.readdirSync(path.join(data, "models")), []);
});

test("an already installed model is not downloaded again", async () => {
	const { cli } = setup();
	let fetched = 0;
	const unused = new WhisperCli({ dataDirectory: path.dirname(path.dirname(cli.modelPath("tiny"))), models: { tiny: fakeModel().spec }, fetchImpl: async () => { fetched++; return new Response(new Uint8Array(0)); } });
	const status = await unused.download("tiny");
	assert.equal(status.installed, true);
	assert.equal(fetched, 0);
});
