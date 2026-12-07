/** Opt-in end-to-end check against the real whisper.cpp binary and real models.
 *
 *   MANDARIN_WHISPER_E2E=1 npx tsx --test tests/speech-e2e.test.ts
 *
 * Requires macOS `say`/`afconvert`, `/opt/homebrew/bin/whisper-cli`, and models under
 * `plugins/mandarin/.cache/whisper-bench/` (or `MANDARIN_WHISPER_MODELS`). It synthesises Mandarin with
 * the installed zh_CN voices, measures per-model character accuracy and latency, and prints a table.
 * The default test run skips it: no network, no model download, no minute-long run in CI.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { normalizeHanzi } from "../src/speech/hanzi.ts";
import { lcsLength } from "../src/speech/score.ts";
import { WHISPER_MODELS, WhisperCli, type WhisperModelSpec } from "../src/speech/whisper.ts";
import { decodeWav, encodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";

const run = promisify(execFile);
const enabled = process.env.MANDARIN_WHISPER_E2E === "1" && process.platform === "darwin";
const PLUGIN = path.resolve(import.meta.dirname, "..");
const BENCH = process.env.MANDARIN_WHISPER_MODELS ?? path.join(PLUGIN, ".cache", "whisper-bench");
const BINARY = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";

const CLIPS: { text: string; voice: string }[] = [
	{ text: "你好", voice: "Tingting" },
	{ text: "谢谢", voice: "Tingting" },
	{ text: "今天天气很好", voice: "Tingting" },
	{ text: "我要一杯茶", voice: "Tingting" },
	{ text: "你叫什么名字", voice: "Eddy" },
	{ text: "请问洗手间在哪里", voice: "Flo" },
	{ text: "我住在北京", voice: "Shelley" },
	{ text: "这个多少钱", voice: "Sandy" },
];

const cjk = (text: string) => [...text].filter(ch => /[\u3400-\u4dbf\u4e00-\u9fff]/.test(ch)).join("");

async function synthesize(text: string, voice: string, directory: string): Promise<Uint8Array> {
	const aiff = path.join(directory, `${voice}-${text}.aiff`);
	const wav = path.join(directory, `${voice}-${text}.wav`);
	await run("/usr/bin/say", ["-v", voice === "Tingting" ? "Tingting" : `${voice} (Chinese (China mainland))`, "-r", "145", "-o", aiff, text], { timeout: 20_000 });
	await run("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1", aiff, wav], { timeout: 20_000 });
	const decoded = decodeWav(fs.readFileSync(wav));
	return encodeWav(normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000)), 16_000);
}

test("real whisper models recognise TTS Mandarin (opt-in)", { skip: !enabled ? "set MANDARIN_WHISPER_E2E=1" : false }, async () => {
	if (!fs.existsSync(BINARY)) return; // whisper.cpp is optional; skip without failing the suite
	const available = Object.values(WHISPER_MODELS).filter(spec => {
		try { return fs.statSync(path.join(BENCH, `ggml-${spec.id}.bin`)).size === spec.bytes; } catch { return false; }
	});
	assert.ok(available.length > 0, `no models in ${BENCH}; put ggml-*.bin there`);
	const data = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-e2e-models-"));
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	for (const spec of available) fs.symlinkSync(path.join(BENCH, `ggml-${spec.id}.bin`), path.join(data, "models", `ggml-${spec.id}.bin`));
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-e2e-audio-"));
	const cli = new WhisperCli({ dataDirectory: data, binary: BINARY, tmpdir: scratch, models: Object.fromEntries(available.map(spec => [spec.id, spec])) as Record<string, WhisperModelSpec> });

	const clips = await Promise.all(CLIPS.map(async clip => ({ ...clip, wav: await synthesize(clip.text, clip.voice, scratch) })));
	const rows: { model: string; prompt: string; exact: number; overlap: number; latency: number; texts: string[] }[] = [];
	for (const spec of available) {
		for (const prompt of [false, true]) {
			const texts: string[] = [];
			const overlaps: number[] = [];
			let latency = 0;
			for (const clip of clips) {
				const result = await cli.transcribeWav(clip.wav, { model: spec.id, ...(prompt ? { prompt: clip.text } : {}) });
				const target = cjk(normalizeHanzi(clip.text));
				const heard = cjk(result.text);
				texts.push(result.text);
				overlaps.push(target.length ? lcsLength([...target], [...heard]) / target.length : 0);
				latency += result.latencyMs;
			}
			rows.push({ model: spec.id, prompt: prompt ? "target" : "none", exact: overlaps.filter(value => value === 1).length, overlap: overlaps.reduce((sum, value) => sum + value, 0) / overlaps.length, latency: latency / clips.length, texts });
		}
	}
	console.log("\nwhisper.cpp on macOS TTS (character LCS overlap vs target):");
	console.log("model                    prompt  clips  exact  overlap  avg ms  examples");
	for (const row of rows) console.log(`${row.model.padEnd(24)} ${row.prompt.padEnd(6)} ${String(clips.length).padEnd(6)} ${String(row.exact).padEnd(6)} ${(row.overlap * 100).toFixed(0).padStart(6)}%  ${String(Math.round(row.latency)).padStart(6)}  ${row.texts.slice(0, 2).join(" / ")}`);
	const best = rows.filter(row => row.prompt === "none").sort((a, b) => b.overlap - a.overlap)[0]!;
	assert.ok(best.overlap >= 0.7, `best model only matched ${(best.overlap * 100).toFixed(0)}% of target characters`);
	fs.rmSync(data, { recursive: true, force: true });
	fs.rmSync(scratch, { recursive: true, force: true });
});
