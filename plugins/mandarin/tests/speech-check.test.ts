import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import type { PluginBackendContext } from "learnharness-plugin-api";
import { registerSpeech, type SpeechCheckReply } from "../src/speech/index.ts";
import { encodeWav } from "../src/speech/wav.ts";
import type { WhisperExec, WhisperModelSpec } from "../src/speech/whisper.ts";

const tmp = (prefix: string) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const JSON_FIXTURE = {
	transcription: [{
		offsets: { from: 0, to: 500 },
		text: "你好",
		tokens: [{ text: "你好", p: 0.95, offsets: { from: 10, to: 420 } }],
	}],
};

function fakeSetup() {
	const data = tmp("mandarin-check-");
	const binary = path.join(tmp("mandarin-bin-"), "whisper-cli");
	fs.writeFileSync(binary, "#!/bin/sh\nexit 0\n", { mode: 0o755 });
	const bytes = randomBytes(128);
	const spec: WhisperModelSpec = { id: "tiny", label: "Tiny", url: "https://example.invalid/tiny.bin", bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), approxMb: 0 };
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	fs.writeFileSync(path.join(data, "models", "ggml-tiny.bin"), bytes);
	const exec: WhisperExec = async (_file, args) => {
		fs.writeFileSync(`${args[args.indexOf("-of") + 1]}.json`, JSON.stringify(JSON_FIXTURE));
		return { stdout: "" };
	};
	return { data, binary, exec, models: { tiny: spec } };
}

function fakeContext() {
	const handlers = new Map<string, (input?: unknown) => unknown>();
	const ctx = {
		handle(operation: string, handler: (input?: unknown) => unknown) {
			handlers.set(operation, handler);
			return () => undefined;
		},
		events: { emit: () => undefined },
		registerTools: () => () => undefined,
	} as unknown as PluginBackendContext;
	return { ctx, handlers };
}

test("speech.check reports sounds and tones separately and refuses to say Clear without pitch", async () => {
	const { data, binary, exec, models } = fakeSetup();
	const { ctx, handlers } = fakeContext();
	const cleanup = registerSpeech(ctx, { dataDirectory: data, binary, exec, models, platform: "linux", reference: false, gop: false });
	try {
		const wav = encodeWav(new Float32Array(16_000), 16_000);
		const check = handlers.get("speech.check")! as (input: unknown) => Promise<SpeechCheckReply>;
		const reply = await check({ target: { hanzi: "你好" }, wav: Buffer.from(wav).toString("base64") });
		assert.equal(reply.target.pinyin, "nǐ hǎo", "the lexicon supplies a missing pinyin");
		assert.equal(reply.result.soundsPass, true);
		assert.equal(reply.result.tonesScored, false);
		assert.equal(reply.result.tonesPass, false);
		assert.equal(reply.result.pass, false);
		assert.doesNotMatch(reply.result.summary, /Clear!/);
		assert.match(reply.result.summary, /tones were not scored/);
		assert.equal(reply.meta.reference, false);
		assert.equal(reply.meta.gop, false, "constrained pass is skipped when a reference was requested but unavailable? it is attempted when no acoustic evidence exists");
	} finally {
		cleanup();
		fs.rmSync(data, { recursive: true, force: true });
		fs.rmSync(path.dirname(binary), { recursive: true, force: true });
	}
});
