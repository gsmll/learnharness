/** Held-out pronunciation evaluation: speakers the scorer never used as references.
 *
 *   npx tsx scripts/speech-heldout.ts [--speakers gtts,mac-loo,mac-rate-0.8,mac-rate-1.2]
 *
 * gTTS is a Google TTS voice that is never a reference voice. The macOS sets are
 * leave-one-voice-out: the attempt voice is excluded from the shadow references. The rate sets replay
 * the same six macOS voices at 0.8× and 1.2× speed. The script drives the real `speech.check` handler,
 * so it exercises the same whisper, pitch, phoneme and tone code the app uses.
 *
 * gTTS needs network and a Python environment with gTTS. It is looked for at /tmp/gtts/.venv, then
 * `python3 -c "import gtts"`. Without it the gTTS speaker is skipped, not silently scored.
 */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import * as zlib from "node:zlib";
import type { PluginBackendContext } from "learnharness-plugin-api";
import { registerSpeech, type SpeechCheckReply } from "../src/speech/index.ts";
import { SpeechLexicon, type CedictEntryLike } from "../src/speech/lexicon.ts";
import { decodeWav, encodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";
import { MODEL_ORDER, WHISPER_MODELS, type WhisperModelSpec } from "../src/speech/whisper.ts";
import { PAIRS } from "./speech-regress.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const MAC = ["Tingting", "Eddy", "Flo", "Reed", "Shelley", "Sandy"];
const macName = (voice: string) => voice === "Tingting" ? "Tingting" : `${voice} (Chinese (China mainland))`;
const CACHE = path.join(ROOT, ".cache", "speech-heldout");

type SpeakerMode = "gtts" | "mac-loo" | "mac-rate-0.8" | "mac-rate-1.2";

interface ModelSetup {
	data: string;
	binary: string;
	spec: Record<string, WhisperModelSpec>;
	model: string;
}

export interface HeldoutRow {
	id: string;
	category: "tone" | "segment" | "both";
	speaker: string;
	correct: boolean;
	wrong: boolean;
	correctTones: boolean;
	wrongTones: boolean;
	correctSounds: boolean;
	wrongSounds: boolean;
	correctHeard: string;
	wrongHeard: string;
	uncertain: boolean;
	latencyMs: number;
	summary: string;
}

export interface HeldoutSummary {
	mode: SpeakerMode;
	n: number;
	correctPass: number;
	wrongRejected: number;
	toneCaught: number;
	tonePairs: number;
	segmentCaught: number;
	segmentPairs: number;
	uncertain: number;
	latencyMs: number;
}

interface SpeakerPlan {
	attempt: string;
	references: string[];
	rate: number;
}

function gttsPython(): string | null {
	const venv = "/tmp/gtts/.venv/bin/python";
	if (fs.existsSync(venv)) return venv;
	try {
		execFileSync("python3", ["-c", "import gtts"], { stdio: "ignore", timeout: 15_000 });
		return "python3";
	} catch { return null; }
}

function to16k(file: string): Uint8Array {
	const out = file.replace(/\.\w+$/, ".16k.wav");
	execFileSync("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1", file, out]);
	const decoded = decodeWav(fs.readFileSync(out));
	return encodeWav(normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000)), 16_000);
}

function synthesize(text: string, voice: string, rate = 145): Uint8Array {
	fs.mkdirSync(CACHE, { recursive: true });
	const key = Buffer.from(`${text}|${voice}|${rate}`).toString("base64url").slice(0, 48);
	const cached = path.join(CACHE, `${key}.wav`);
	if (fs.existsSync(cached)) return fs.readFileSync(cached);
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-heldout-"));
	try {
		let bytes: Uint8Array;
		if (voice === "gtts") {
			const python = gttsPython();
			if (!python) throw new Error("gTTS is not available");
			const mp3 = path.join(directory, "clip.mp3");
			execFileSync(python, ["-c", `from gtts import gTTS; gTTS(${JSON.stringify(text)}, lang='zh-CN').save(${JSON.stringify(mp3)})`], { timeout: 30_000 });
			bytes = to16k(mp3);
		} else {
			const aiff = path.join(directory, "clip.aiff");
			execFileSync("/usr/bin/say", ["-v", macName(voice), "-r", String(rate), "-o", aiff, text], { timeout: 20_000 });
			bytes = to16k(aiff);
		}
		fs.writeFileSync(cached, bytes);
		return bytes;
	} finally {
		fs.rmSync(directory, { recursive: true, force: true });
	}
}

function parseCedict(): CedictEntryLike[] | null {
	const file = path.join(ROOT, ".cache", "cedict.txt.gz");
	try {
		const raw = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8");
		const entries: CedictEntryLike[] = [];
		for (const line of raw.split("\n")) {
			if (!line || line.startsWith("#")) continue;
			const match = /^(\S+) (\S+) \[([^\]]+)\] \//.exec(line);
			if (match) entries.push({ traditional: match[1]!, simplified: match[2]!, pinyin: match[3]!, numbered: match[3]! });
		}
		return entries.length ? entries : null;
	} catch { return null; }
}

function modelSetup(): ModelSetup {
	const modelDirectory = process.env.MANDARIN_WHISPER_MODELS ?? path.join(ROOT, ".cache", "whisper-bench");
	const model = MODEL_ORDER.find(id => {
		try { return fs.statSync(path.join(modelDirectory, `ggml-${id}.bin`)).size === WHISPER_MODELS[id]!.bytes; } catch { return false; }
	});
	if (!model) throw new Error(`No whisper model in ${modelDirectory}.`);
	const binary = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";
	if (!fs.existsSync(binary)) throw new Error(`whisper-cli not found at ${binary}. Set WHISPER_CLI.`);
	const data = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-heldout-models-"));
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	fs.symlinkSync(path.join(modelDirectory, `ggml-${model}.bin`), path.join(data, "models", `ggml-${model}.bin`));
	const phoneModel = process.env.MANDARIN_PHONE_MODEL ?? path.join(ROOT, ".cache", "phone", "ipa-mandarin.onnx");
	if (fs.existsSync(phoneModel)) fs.symlinkSync(phoneModel, path.join(data, "models", "ipa-mandarin.onnx"));
	else console.log(`No phoneme model at ${phoneModel}; this run will use the old DTW fallback. Set MANDARIN_PHONE_MODEL or download "ipa-mandarin".`);
	return { data, binary, spec: { [model]: WHISPER_MODELS[model]! }, model };
}

function fakeContext(data: string): { ctx: PluginBackendContext; check: (input: unknown) => Promise<SpeechCheckReply> } {
	const handlers = new Map<string, (input: unknown) => unknown>();
	const ctx = {
		directory: path.join(ROOT, "dist"),
		dataDirectory: data,
		signal: new AbortController().signal,
		handle(name: string, handler: (input: unknown) => unknown) { handlers.set(name, handler); return () => undefined; },
		events: { emit: () => undefined },
		registerTools: () => () => undefined,
		cleanup: () => undefined,
	} as unknown as PluginBackendContext;
	return { ctx, check: input => handlers.get("speech.check")!(input) as Promise<SpeechCheckReply> };
}

function planFor(mode: SpeakerMode, index: number): SpeakerPlan {
	if (mode === "gtts") return { attempt: "gtts", references: MAC, rate: 145 };
	const voice = MAC[index % MAC.length]!;
	const rate = mode === "mac-rate-0.8" ? 116 : mode === "mac-rate-1.2" ? 174 : 145;
	return { attempt: voice, references: MAC.filter(item => item !== voice), rate };
}

async function runMode(mode: SpeakerMode, setup: ModelSetup, dictionary: CedictEntryLike[] | null): Promise<{ rows: HeldoutRow[]; summary: HeldoutSummary }> {
	const started = performance.now();
	const checkers = new Map<string, (input: unknown) => Promise<SpeechCheckReply>>();
	for (const voice of MAC) {
		const { ctx, check } = fakeContext(setup.data);
		registerSpeech(ctx, {
			dataDirectory: setup.data,
			dictionary: { cedict: () => dictionary },
			binary: setup.binary,
			models: setup.spec,
			platform: "darwin",
			referenceVoices: MAC.filter(item => item !== voice),
		});
		checkers.set(voice, check);
	}
	{
		const { ctx, check } = fakeContext(setup.data);
		registerSpeech(ctx, {
			dataDirectory: setup.data,
			dictionary: { cedict: () => dictionary },
			binary: setup.binary,
			models: setup.spec,
			platform: "darwin",
			referenceVoices: MAC,
		});
		checkers.set("gtts", check);
	}
	const rows: HeldoutRow[] = [];
	for (const [index, pair] of PAIRS.entries()) {
		const plan = planFor(mode, index);
		const check = checkers.get(plan.attempt);
		if (!check) continue;
		const correctWav = synthesize(pair.target, plan.attempt, plan.rate);
		const wrongWav = synthesize(pair.wrong, plan.attempt, plan.rate);
		const correct = await check({ target: { hanzi: pair.target, pinyin: pair.targetPinyin }, wav: Buffer.from(correctWav).toString("base64") });
		const wrong = await check({ target: { hanzi: pair.target, pinyin: pair.targetPinyin }, wav: Buffer.from(wrongWav).toString("base64") });
		const row: HeldoutRow = {
			id: pair.id, category: pair.category, speaker: plan.attempt,
			correct: correct.result.pass, wrong: wrong.result.pass,
			correctTones: correct.result.tonesPass, wrongTones: wrong.result.tonesPass,
			correctSounds: correct.result.soundsPass, wrongSounds: wrong.result.soundsPass,
			correctHeard: correct.result.recognizedText, wrongHeard: wrong.result.recognizedText,
			uncertain: correct.result.syllables.some(syllable => syllable.soundsUncertain || syllable.tone?.uncertain === true),
			latencyMs: correct.meta.latencyMs + wrong.meta.latencyMs,
			summary: correct.result.summary,
		};
		rows.push(row);
		const tone = pair.category !== "segment";
		const segment = pair.category !== "tone";
		console.log(`${pair.id.padEnd(11)} ${plan.attempt.padEnd(8)} correct:${row.correct ? "pass" : "FAIL"} (t${+row.correctTones}s${+row.correctSounds}) wrong:${row.wrong ? "PASS!" : "caught"} (t${+row.wrongTones}s${+row.wrongSounds}) heard ${row.wrongHeard}`);
	}
	const tonePairs = rows.filter(row => row.category !== "segment").length;
	const segmentPairs = rows.filter(row => row.category !== "tone").length;
	const summary: HeldoutSummary = {
		mode, n: rows.length,
		correctPass: rows.filter(row => row.correct).length,
		wrongRejected: rows.filter(row => !row.wrong).length,
		toneCaught: rows.filter(row => row.category !== "segment" && !row.wrongTones).length,
		tonePairs,
		segmentCaught: rows.filter(row => row.category !== "tone" && !row.wrongSounds).length,
		segmentPairs,
		uncertain: rows.filter(row => row.uncertain).length,
		latencyMs: Math.round(performance.now() - started),
	};
	return { rows, summary };
}

function print(summary: HeldoutSummary): void {
	const pct = (value: number, total: number) => total ? `${((value / total) * 100).toFixed(1)}%` : "n/a";
	console.log(`\n${summary.mode}: correct passed ${summary.correctPass}/${summary.n} = ${pct(summary.correctPass, summary.n)} (target ≥85%)`);
	console.log(`${summary.mode}: wrong tones caught ${summary.toneCaught}/${summary.tonePairs} = ${pct(summary.toneCaught, summary.tonePairs)} (target ≥80%)`);
	console.log(`${summary.mode}: wrong segments caught ${summary.segmentCaught}/${summary.segmentPairs} = ${pct(summary.segmentCaught, summary.segmentPairs)} (target ≥70%)`);
	console.log(`${summary.mode}: couldn't judge ${summary.uncertain}/${summary.n} = ${pct(summary.uncertain, summary.n)} (target ≤15%)`);
	console.log(`${summary.mode}: elapsed ${(summary.latencyMs / 1000).toFixed(1)} s\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	const args = process.argv.slice(2);
	const speakersAt = args.indexOf("--speakers");
	const jsonAt = args.indexOf("--json");
	const requested = (speakersAt >= 0 ? args[speakersAt + 1]! : "gtts,mac-loo,mac-rate-0.8,mac-rate-1.2").split(",").filter(Boolean) as SpeakerMode[];
	if (requested.includes("gtts") && !gttsPython()) console.log("gTTS is not installed; skipping the gTTS speaker. (Needs /tmp/gtts/.venv or `python3 -c 'import gtts'`.)");
	const setup = modelSetup();
	const dictionary = parseCedict();
	const summaries: HeldoutSummary[] = [];
	const allRows: HeldoutRow[] = [];
	try {
		for (const mode of requested) {
			if (mode === "gtts" && !gttsPython()) continue;
			const { rows, summary } = await runMode(mode, setup, dictionary);
			summaries.push(summary);
			allRows.push(...rows);
			print(summary);
		}
	} finally {
		fs.rmSync(setup.data, { recursive: true, force: true });
	}
	const totals = {
		n: allRows.length,
		correctPass: allRows.filter(row => row.correct).length,
		wrongRejected: allRows.filter(row => !row.wrong).length,
		toneCaught: allRows.filter(row => row.category !== "segment" && !row.wrongTones).length,
		tonePairs: allRows.filter(row => row.category !== "segment").length,
		segmentCaught: allRows.filter(row => row.category !== "tone" && !row.wrongSounds).length,
		segmentPairs: allRows.filter(row => row.category !== "tone").length,
		uncertain: allRows.filter(row => row.uncertain).length,
	};
	console.log(`all: correct ${totals.correctPass}/${totals.n}, wrong tones ${totals.toneCaught}/${totals.tonePairs}, wrong segments ${totals.segmentCaught}/${totals.segmentPairs}, couldn't judge ${totals.uncertain}/${totals.n}`);
	if (jsonAt >= 0) fs.writeFileSync(args[jsonAt + 1]!, JSON.stringify({ summaries, rows: allRows }, null, 2));
}
