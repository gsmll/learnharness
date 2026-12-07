/** Human-speech validation on real native recordings.
 *
 *   npx tsx scripts/speech-human.ts [--split dev,test] [--limit N] [--json report.json]
 *
 * The clips are real people reading Tatoeba sentences and AISHELL-3 recordings. Every clip is a
 * correct native utterance, so this measures false rejects (and, by extension, whether the tool is
 * usable). Speakers are split into disjoint dev/test groups in `speech-human-manifest.json`; tune on
 * dev, report test. Audio is cached under the OS temp directory, never in the repository.
 *
 * Tatoeba audio licenses are recorded per clip. An empty licence means Tatoeba does not permit reuse
 * outside Tatoeba; those files are only cached locally for this measurement and are never committed.
 * AISHELL-3 is Apache-2.0 but is not redistributed; its clips must be placed in the cache.
 *
 * Needs whisper-cli and a whisper model (default `.cache/whisper-bench/`), macOS `afconvert` (or
 * ffmpeg) for MP3 decoding, and optionally the phoneme model `.cache/phone/ipa-mandarin.onnx`.
 * Environment: MANDARIN_WHISPER_MODELS, MANDARIN_PHONE_MODEL, WHISPER_CLI, MANDARIN_HUMAN_CACHE.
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

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST = path.join(import.meta.dirname, "speech-human-manifest.json");

export interface HumanClip {
	source: "tatoeba" | "commonvoice" | "aishell3";
	id: number | string;
	audioId: number | string;
	text: string;
	author: string;
	license: string;
	split: "dev" | "test";
	/** Reference reading from the corpus (AISHELL-3), when the source provides one. */
	pinyin?: string;
}

export interface HumanRow {
	clipId: string;
	split: "dev" | "test";
	speaker: string;
	source: string;
	text: string;
	heard: string;
	pass: boolean;
	tonesPass: boolean;
	soundsPass: boolean;
	uncertain: boolean;
	latencyMs: number;
	summary: string;
}

export interface HumanSummary {
	split: "dev" | "test" | "all";
	n: number;
	speakers: number;
	correctPass: number;
	rate: number;
	tonesPass: number;
	soundsPass: number;
	uncertain: number;
	meanLatencyMs: number;
}

export interface ModelSetup {
	data: string;
	binary: string;
	model: string;
	spec: Record<string, WhisperModelSpec>;
	phone: boolean;
}

const clipId = (clip: HumanClip): string => `${clip.source}-${clip.id}`;

export function parseCedict(): CedictEntryLike[] | null {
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

export function modelSetup(): ModelSetup {
	const modelDirectory = process.env.MANDARIN_WHISPER_MODELS ?? path.join(ROOT, ".cache", "whisper-bench");
	const model = MODEL_ORDER.find(id => {
		try { return fs.statSync(path.join(modelDirectory, `ggml-${id}.bin`)).size === WHISPER_MODELS[id]!.bytes; } catch { return false; }
	});
	if (!model) throw new Error(`No whisper model in ${modelDirectory}. Download one in Say it, or set MANDARIN_WHISPER_MODELS.`);
	const binary = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";
	if (!fs.existsSync(binary)) throw new Error(`whisper-cli not found at ${binary}. Set WHISPER_CLI.`);
	const data = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-human-models-"));
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	fs.symlinkSync(path.join(modelDirectory, `ggml-${model}.bin`), path.join(data, "models", `ggml-${model}.bin`));
	const phoneModel = process.env.MANDARIN_PHONE_MODEL ?? path.join(ROOT, ".cache", "phone", "ipa-mandarin.onnx");
	const phone = fs.existsSync(phoneModel);
	if (phone) fs.symlinkSync(fs.realpathSync(phoneModel), path.join(data, "models", "ipa-mandarin.onnx"));
	else console.log(`No phoneme model at ${phoneModel}; segments fall back to acoustic DTW.`);
	return { data, binary, model, spec: { [model]: WHISPER_MODELS[model]! }, phone };
}

export function fakeContext(data: string): { ctx: PluginBackendContext; check: (input: unknown) => Promise<SpeechCheckReply> } {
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

export function toWav16k(file: string): Uint8Array {
	const out = `${file}.16k.wav`;
	if (process.platform === "darwin") {
		execFileSync("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1", file, out]);
	} else {
		execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-ar", "16000", "-ac", "1", "-f", "wav", out]);
	}
	const decoded = decodeWav(fs.readFileSync(out));
	fs.rmSync(out, { force: true });
	return encodeWav(normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000)), 16_000);
}

export function audioUrl(clip: HumanClip): string {
	if (clip.source === "tatoeba") return `https://tatoeba.org/audio/download/${clip.audioId}`;
	if (clip.source === "aishell3") throw new Error(`AISHELL-3 audio ${clip.audioId} is not in the cache; the corpus is not redistributed, so place it under MANDARIN_HUMAN_CACHE.`);
	return `https://huggingface.co/datasets/fsicoli/common_voice_17_0/resolve/main/audio/zh-CN/dev/zh-CN_dev_0/${clip.audioId}`;
}

export async function cachedAudio(clip: HumanClip, cache: string): Promise<Uint8Array> {
	const wav = path.join(cache, `${clipId(clip)}.16k.wav`);
	if (fs.existsSync(wav)) return fs.readFileSync(wav);
	fs.mkdirSync(cache, { recursive: true });
	const suffix = clip.source === "tatoeba" ? "mp3" : "mp3";
	const source = path.join(cache, `${clipId(clip)}.${suffix}`);
	if (!fs.existsSync(source)) {
		const response = await fetch(audioUrl(clip));
		if (!response.ok) throw new Error(`audio download failed for ${clipId(clip)} (HTTP ${response.status})`);
		fs.writeFileSync(source, Buffer.from(await response.arrayBuffer()));
	}
	const bytes = toWav16k(source);
	fs.writeFileSync(wav, bytes);
	return bytes;
}

export function readManifest(): HumanClip[] {
	return JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as HumanClip[];
}

function summarise(rows: HumanRow[], split: HumanSummary["split"]): HumanSummary {
	const n = rows.length;
	return {
		split, n,
		speakers: new Set(rows.map(row => row.speaker)).size,
		correctPass: rows.filter(row => row.pass).length,
		rate: n ? rows.filter(row => row.pass).length / n : 0,
		tonesPass: rows.filter(row => row.tonesPass).length,
		soundsPass: rows.filter(row => row.soundsPass).length,
		uncertain: rows.filter(row => row.uncertain).length,
		meanLatencyMs: n ? Math.round(rows.reduce((sum, row) => sum + row.latencyMs, 0) / n) : 0,
	};
}

function printTable(summaries: HumanSummary[]): void {
	console.log("split  n    speakers  correct pass      tones pass       sounds pass      uncertain        mean ms");
	for (const s of summaries) {
		const pct = (value: number) => `${((value / Math.max(1, s.n)) * 100).toFixed(1)}%`.padStart(7);
		console.log(
			`${s.split.padEnd(6)} ${String(s.n).padEnd(4)} ${String(s.speakers).padEnd(9)} ` +
			`${String(s.correctPass).padStart(3)} ${pct(s.correctPass)}  ` +
			`${String(s.tonesPass).padStart(3)} ${pct(s.tonesPass)}  ` +
			`${String(s.soundsPass).padStart(3)} ${pct(s.soundsPass)}  ` +
			`${String(s.uncertain).padStart(3)} ${pct(s.uncertain)}  ${s.meanLatencyMs}`,
		);
	}
}

export interface HumanOptions {
	split?: "dev" | "test" | "all";
	limit?: number;
	json?: string;
	cache?: string;
	quiet?: boolean;
}

/** Run the human set through the real `speech.check` handler. All clips are correct native speech. */
export async function runHumanSet(options: HumanOptions = {}): Promise<{ rows: HumanRow[]; summaries: HumanSummary[] }> {
	const split = options.split ?? "test";
	const cache = options.cache ?? process.env.MANDARIN_HUMAN_CACHE ?? path.join(os.tmpdir(), "mandarin-speech-human");
	const clips = readManifest().filter(clip => split === "all" || clip.split === split).slice(0, options.limit ?? undefined);
	if (!clips.length) throw new Error(`No clips for split ${split}.`);
	const setup = modelSetup();
	const dictionary = parseCedict();
	const lexicon = SpeechLexicon.from(dictionary);
	const { ctx, check } = fakeContext(setup.data);
	registerSpeech(ctx, {
		dataDirectory: setup.data,
		dictionary: { cedict: () => dictionary },
		binary: setup.binary,
		models: setup.spec,
		platform: process.platform,
		reference: false,
		phone: setup.phone,
	} as unknown as Parameters<typeof registerSpeech>[1]);
	const rows: HumanRow[] = [];
	try {
		for (const [index, clip] of clips.entries()) {
			const bytes = await cachedAudio(clip, cache);
			const normalized = lexicon.normalize(clip.text);
			const hanzi = normalized.replace(/[^\p{Script=Han}，。？！、,.?!]/gu, "");
			const syllables = lexicon.syllabify(hanzi.replace(/[^\p{Script=Han}]/gu, ""));
			const derived = syllables.every(item => item.known && item.pinyin) ? syllables.map(item => item.pinyin).join(" ") : undefined;
			const pinyin = clip.pinyin ?? derived;
			const reply = await check({ target: { hanzi, ...(pinyin ? { pinyin } : {}) }, wav: Buffer.from(bytes).toString("base64") });
			const result = reply.result;
			if (process.env.MANDARIN_HUMAN_DEBUG) console.log(clipId(clip), { pinyin, hanzi, syllables }, reply.meta, result.confidenceNotes, result.syllables.map(item => `${item.character}:${item.soundsSource}:${item.phoneScore}`).join(" "));
			rows.push({
				clipId: clipId(clip), split: clip.split, speaker: clip.author, source: clip.source, text: hanzi,
				heard: result.recognizedText, pass: result.pass, tonesPass: result.tonesPass, soundsPass: result.soundsPass,
				uncertain: result.syllables.some(item => item.soundsUncertain || item.tone?.uncertain),
				latencyMs: reply.meta.latencyMs, summary: result.summary,
			});
			if (!options.quiet && (index + 1) % 10 === 0) console.log(`  ${index + 1}/${clips.length}`);
		}
	} finally {
		fs.rmSync(setup.data, { recursive: true, force: true });
	}
	const summaries = split === "all"
		? [summarise(rows.filter(row => row.split === "dev"), "dev"), summarise(rows.filter(row => row.split === "test"), "test"), summarise(rows, "all")]
		: [summarise(rows, split)];
	if (options.json) {
		fs.mkdirSync(path.dirname(path.resolve(options.json)), { recursive: true });
		fs.writeFileSync(options.json, JSON.stringify({ summaries, rows }, null, 1));
	}
	if (!options.quiet) {
		printTable(summaries);
		for (const row of rows.filter(item => !item.pass)) {
			console.log(`FAIL ${row.split} ${row.speaker.slice(0, 12)} ${row.text} heard ${row.heard} | ${row.summary.slice(0, 100)}`);
		}
		for (const row of rows.filter(item => item.uncertain)) {
			console.log(`?    ${row.split} ${row.speaker.slice(0, 12)} ${row.text} heard ${row.heard}`);
		}
	}
	return { rows, summaries };
}

function parseArgs(argv: string[]): HumanOptions {
	const options: HumanOptions = {};
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]!;
		if (arg === "--split") options.split = argv[++i] as HumanOptions["split"];
		else if (arg === "--limit") options.limit = Number(argv[++i]);
		else if (arg === "--json") options.json = argv[++i];
		else if (arg === "--cache") options.cache = argv[++i];
	}
	return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const options = parseArgs(process.argv.slice(2));
	runHumanSet(options).catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
