/** Pronunciation regression set: deliberately wrong TTS homophone lines and their correct versions.
 *
 *   npx tsx scripts/speech-regress.ts [--voices 4] [--limit N] [--json out.json]
 *
 * Generation follows the audit method: macOS `say` in several zh_CN voices, converted to 16 kHz mono,
 * recognised by local whisper.cpp large-v3-turbo. The target voice set is also used to build the
 * shadowing references, so correct lines test the same three verdicts the app uses: sounds, tones, pass.
 * This is TTS evidence about the pipeline, not a human benchmark.
 */
import { execFile } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import * as zlib from "node:zlib";
import { performance } from "node:perf_hooks";
import { splitPinyin } from "../src/pinyin.ts";
import { trackPitch } from "../src/pitch.ts";
import { compareAcoustic } from "../src/speech/acoustic.ts";
import { SpeechLexicon, type CedictEntryLike } from "../src/speech/lexicon.ts";
import { estimateRange, FALLBACK_RANGE, phrasePitch } from "../src/speech/pitch-fit.ts";
import { referenceContours, type ReferenceContours } from "../src/speech/reference.ts";
import { scoreAttempt } from "../src/speech/score.ts";
import { segmentSyllables } from "../src/speech/segment.ts";
import { encodeWav, decodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";
import { PhoneModel } from "../src/speech/phone.ts";
import { MODEL_ORDER, WHISPER_MODELS, WhisperCli, type WhisperModelSpec } from "../src/speech/whisper.ts";
import { Tts } from "../src/tts.ts";

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, "..");

export type PairCategory = "tone" | "segment" | "both";

export interface RegressionPair {
	id: string;
	category: PairCategory;
	target: string;
	targetPinyin: string;
	wrong: string;
	wrongPinyin: string;
	voice: string;
}

/** 30 minimal pairs. Tone pairs change only the tone; segment pairs change an initial or final;
 * `both` changes both. The wrong line is a different, pronounceable sequence of characters. */
export const PAIRS: readonly RegressionPair[] = [
	{ id: "zh-z", category: "segment", target: "我知道", targetPinyin: "wǒ zhīdào", wrong: "我资道", wrongPinyin: "wǒ zīdào", voice: "Tingting" },
	{ id: "ch-c", category: "segment", target: "我想喝茶", targetPinyin: "wǒ xiǎng hē chá", wrong: "我想喝擦", wrongPinyin: "wǒ xiǎng hē cā", voice: "Eddy" },
	{ id: "xie-tone", category: "tone", target: "谢谢", targetPinyin: "xièxie", wrong: "写写", wrongPinyin: "xiěxiě", voice: "Flo" },
	{ id: "ni-tone", category: "tone", target: "你好", targetPinyin: "nǐ hǎo", wrong: "腻好", wrongPinyin: "nì hǎo", voice: "Shelley" },
	{ id: "guo-tone", category: "tone", target: "苹果", targetPinyin: "píngguǒ", wrong: "苹锅", wrongPinyin: "píngguō", voice: "Sandy" },
	{ id: "jing-n", category: "segment", target: "王府井", targetPinyin: "Wángfǔjǐng", wrong: "王府紧", wrongPinyin: "Wángfǔjǐn", voice: "Grandma" },
	{ id: "shi-s", category: "both", target: "老师", targetPinyin: "lǎoshī", wrong: "老四", wrongPinyin: "lǎosì", voice: "Grandpa" },
	{ id: "mai-tone", category: "tone", target: "买水", targetPinyin: "mǎi shuǐ", wrong: "卖水", wrongPinyin: "mài shuǐ", voice: "Reed" },
	{ id: "sheng-s", category: "segment", target: "学生", targetPinyin: "xuéshēng", wrong: "学僧", wrongPinyin: "xuésēng", voice: "Tingting" },
	{ id: "guo2-tone", category: "tone", target: "中国", targetPinyin: "Zhōngguó", wrong: "中郭", wrongPinyin: "Zhōngguō", voice: "Eddy" },
	{ id: "fan-f", category: "segment", target: "我吃饭", targetPinyin: "wǒ chī fàn", wrong: "我吃换", wrongPinyin: "wǒ chī huàn", voice: "Flo" },
	{ id: "shui-ei", category: "both", target: "我喝水", targetPinyin: "wǒ hē shuǐ", wrong: "我喝谁", wrongPinyin: "wǒ hē shéi", voice: "Shelley" },
	{ id: "shao-x", category: "segment", target: "这个多少钱", targetPinyin: "zhège duōshao qián", wrong: "这个多小钱", wrongPinyin: "zhège duōxiǎo qián", voice: "Sandy" },
	{ id: "gui-tone", category: "tone", target: "太贵了", targetPinyin: "tài guì le", wrong: "太鬼了", wrongPinyin: "tài guǐ le", voice: "Grandma" },
	{ id: "wo-tone", category: "tone", target: "请给我水", targetPinyin: "qǐng gěi wǒ shuǐ", wrong: "请给窝水", wrongPinyin: "qǐng gěi wō shuǐ", voice: "Grandpa" },
	{ id: "bei-tone", category: "tone", target: "我去北京", targetPinyin: "wǒ qù Běijīng", wrong: "我去背景", wrongPinyin: "wǒ qù bèijǐng", voice: "Reed" },
	{ id: "tie-tone", category: "tone", target: "地铁站", targetPinyin: "dìtiě zhàn", wrong: "地贴站", wrongPinyin: "dìtiē zhàn", voice: "Tingting" },
	{ id: "xi-tone", category: "tone", target: "洗手间", targetPinyin: "xǐshǒujiān", wrong: "西手间", wrongPinyin: "xīshǒujiān", voice: "Eddy" },
	{ id: "yi-tone", category: "tone", target: "医生", targetPinyin: "yīshēng", wrong: "移生", wrongPinyin: "yíshēng", voice: "Flo" },
	{ id: "bian-tone", category: "both", target: "左边", targetPinyin: "zuǒbian", wrong: "左变", wrongPinyin: "zuǒbiàn", voice: "Shelley" },
	{ id: "mian-tone", category: "tone", target: "前面", targetPinyin: "qiánmiàn", wrong: "前免", wrongPinyin: "qiánmiǎn", voice: "Sandy" },
	{ id: "man-tone", category: "tone", target: "慢慢走", targetPinyin: "mànman zǒu", wrong: "慢满走", wrongPinyin: "mànmǎn zǒu", voice: "Grandma" },
	{ id: "bei2-tone", category: "tone", target: "我要一杯茶", targetPinyin: "wǒ yào yì bēi chá", wrong: "我要一背茶", wrongPinyin: "wǒ yào yí bèi chá", voice: "Grandpa" },
	{ id: "hao-tone", category: "tone", target: "今天天气很好", targetPinyin: "jīntiān tiānqì hěn hǎo", wrong: "今天天气很号", wrongPinyin: "jīntiān tiānqì hěn hào", voice: "Reed" },
	{ id: "jian-seg", category: "segment", target: "我住十天", targetPinyin: "wǒ zhù shí tiān", wrong: "我住时间", wrongPinyin: "wǒ zhù shí jiān", voice: "Tingting" },
	{ id: "you-tone", category: "tone", target: "他是我朋友", targetPinyin: "tā shì wǒ péngyou", wrong: "他是我朋有", wrongPinyin: "tā shì wǒ péngyǒu", voice: "Eddy" },
	{ id: "na-tone", category: "tone", target: "洗手间在哪里", targetPinyin: "xǐshǒujiān zài nǎli", wrong: "洗手间在那里", wrongPinyin: "xǐshǒujiān zài nàli", voice: "Flo" },
	{ id: "mian2-tone", category: "tone", target: "我喜欢吃面", targetPinyin: "wǒ xǐhuan chī miàn", wrong: "我喜欢吃棉", wrongPinyin: "wǒ xǐhuan chī mián", voice: "Shelley" },
	{ id: "wen-tone", category: "tone", target: "你会说中文吗", targetPinyin: "nǐ huì shuō Zhōngwén ma", wrong: "你会说中问吗", wrongPinyin: "nǐ huì shuō zhōngwèn ma", voice: "Sandy" },
	{ id: "duo-tone", category: "both", target: "现在几点", targetPinyin: "xiànzài jǐ diǎn", wrong: "现在几点钟", wrongPinyin: "xiànzài jǐ diǎnzhōng", voice: "Grandma" },
];

export interface RegressionRow extends RegressionPair {
	targetHeard: string;
	wrongHeard: string;
	correctPass: boolean;
	wrongPass: boolean;
	correctScore: number;
	wrongScore: number;
	correctTones: boolean;
	correctSounds: boolean;
	wrongTones: boolean;
	wrongSounds: boolean;
	toneCaught: boolean;
	segmentCaught: boolean;
}

export interface RegressionSummary {
	tag: string;
	n: number;
	tonePairs: number;
	segmentPairs: number;
	toneCaught: number;
	segmentCaught: number;
	correctPass: number;
	toneRate: number;
	segmentRate: number;
	correctRate: number;
	latencyMs: number;
}

export interface RegressionOptions {
	/** Number of distinct zh_CN voices to use, rotating over the pair list. Default all installed. */
	voices?: number;
	limit?: number;
	json?: string;
	onProgress?: (message: string) => void;
}

const VOICE_NAME = (voice: string): string => voice === "Tingting" ? "Tingting" : `${voice} (Chinese (China mainland))`;

function parseCedict(file: string): CedictEntryLike[] | null {
	try {
		const raw = file.endsWith(".gz") ? zlib.gunzipSync(fs.readFileSync(file)).toString("utf8") : fs.readFileSync(file, "utf8");
		const entries: CedictEntryLike[] = [];
		for (const line of raw.split("\n")) {
			if (!line || line.startsWith("#")) continue;
			const match = /^(\S+) (\S+) \[([^\]]+)\] \//.exec(line);
			if (match) entries.push({ traditional: match[1]!, simplified: match[2]!, pinyin: match[3]!, numbered: match[3]! });
		}
		return entries.length ? entries : null;
	} catch { return null; }
}

async function synthesize(text: string, voice: string, cache: string): Promise<Uint8Array> {
	const key = Buffer.from(`${text}\u0000${voice}`).toString("base64url").slice(0, 40);
	const file = path.join(cache, `${key}.wav`);
	if (fs.existsSync(file)) return fs.readFileSync(file);
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-regress-"));
	try {
		const aiff = path.join(directory, "clip.aiff"), wav = path.join(directory, "clip.wav");
		await run("/usr/bin/say", ["-v", VOICE_NAME(voice), "-r", "145", "-o", aiff, text], { timeout: 20_000 });
		await run("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1", aiff, wav], { timeout: 20_000 });
		const decoded = decodeWav(fs.readFileSync(wav));
		const bytes = encodeWav(normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000)), 16_000);
		fs.writeFileSync(file, bytes);
		return bytes;
	} finally {
		fs.rmSync(directory, { recursive: true, force: true });
	}
}

/** Run the whole set. Exported so the opt-in e2e test can assert the same numbers without duplicating it. */
export async function runRegression(options: RegressionOptions = {}): Promise<{ rows: RegressionRow[]; summary: RegressionSummary }> {
	const started = performance.now();
	const progress = options.onProgress ?? (() => undefined);
	const modelDirectory = process.env.MANDARIN_WHISPER_MODELS ?? path.join(ROOT, ".cache", "whisper-bench");
	const modelIds = MODEL_ORDER.filter(id => {
		try { return fs.statSync(path.join(modelDirectory, `ggml-${id}.bin`)).size === WHISPER_MODELS[id]!.bytes; } catch { return false; }
	});
	if (!modelIds.length) throw new Error(`No whisper model in ${modelDirectory}. Put ggml-large-v3-turbo-q5_0.bin there (or set MANDARIN_WHISPER_MODELS).`);
	const model = modelIds[0]!;
	const binary = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";
	if (!fs.existsSync(binary)) throw new Error(`whisper-cli not found at ${binary}. Set WHISPER_CLI.`);
	const cache = path.join(ROOT, ".cache", "speech-regress");
	fs.mkdirSync(cache, { recursive: true });

	const tts = new Tts(path.join(cache, "tts"));
	const installed = (await tts.installedVoices()).filter(voice => PAIRS.some(pair => pair.voice === voice));
	const voices = (options.voices ? installed.slice(0, options.voices) : installed);
	if (!voices.length) throw new Error("No zh_CN TTS voices installed. Install one in System Settings → Accessibility → Spoken Content.");
	progress(`voices: ${voices.join(", ")}`);

	const lexicon = SpeechLexicon.from(parseCedict(process.env.MANDARIN_CEDICT ?? path.join(ROOT, ".cache", "cedict.txt.gz")));
	const modelData = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-regress-models-"));
	fs.mkdirSync(path.join(modelData, "models"));
	const spec = WHISPER_MODELS[model]!;
	fs.symlinkSync(path.join(modelDirectory, `ggml-${model}.bin`), path.join(modelData, "models", `ggml-${model}.bin`));
	const cli = new WhisperCli({ dataDirectory: modelData, binary, tmpdir: os.tmpdir(), models: { [model]: spec } as Record<string, WhisperModelSpec> });
	const phoneModelPath = process.env.MANDARIN_PHONE_MODEL ?? path.join(ROOT, ".cache", "phone", "ipa-mandarin.onnx");
	const phone = fs.existsSync(phoneModelPath)
		? new PhoneModel({ dataDirectory: path.join(cache, "phone-root"), assetsDirectory: path.join(ROOT, "dist", "assets", "ort") })
		: null;
	if (phone) {
		fs.mkdirSync(path.join(cache, "phone-root", "models"), { recursive: true });
		const target = path.join(cache, "phone-root", "models", "ipa-mandarin.onnx");
		try { fs.unlinkSync(target); } catch { /* first run */ }
		fs.symlinkSync(phoneModelPath, target);
	}
	const selected = options.limit ? PAIRS.slice(0, options.limit) : PAIRS;
	const rows: RegressionRow[] = [];
	const referenceCache = new Map<string, ReferenceContours[] | null>();
	const referencesFor = async (target: string, count: number) => {
		const key = `${target}\u0000${count}`;
		if (referenceCache.has(key)) return referenceCache.get(key)!;
		const references: ReferenceContours[] = [];
		for (const item of await Promise.all(voices.map(async voice => {
			try { return referenceContours(await synthesize(target, voice, cache), count); } catch { return null; }
		}))) {
			if (item) references.push(item);
		}
		referenceCache.set(key, references.length ? references : null);
		return references.length ? references : null;
	};

	try {
		for (const [index, pair] of selected.entries()) {
			const pairVoice = voices.includes(pair.voice) ? pair.voice : voices[index % voices.length]!;
			progress(`${index + 1}/${selected.length} ${pair.id} (${pairVoice})`);
			const count = splitPinyin(pair.targetPinyin).length;
			const correctWav = await synthesize(pair.target, pairVoice, cache);
			const wrongWav = await synthesize(pair.wrong, pairVoice, cache);
			const correctRec = await cli.transcribeWav(correctWav, { model });
			const wrongRec = await cli.transcribeWav(wrongWav, { model });
			const references = await referencesFor(pair.target, count);
			const check = async (wav: Uint8Array, text: string) => {
				const decoded = decodeWav(wav);
				const samples = normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000));
				const frames = trackPitch(samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 });
				const range = estimateRange(frames) ?? FALLBACK_RANGE;
				const contour = phrasePitch(frames, range, 240);
				const acoustic = segmentSyllables(frames, count);
				const phoneEvidence = phone ? await phone.evidence({ pinyin: splitPinyin(pair.targetPinyin), samples }) : null;
				const extraHeard = Math.max(0, lexicon.syllabify(lexicon.normalize(text)).length - count);
				const measured = !phoneEvidence && references && acoustic
					? references.map(reference => compareAcoustic(samples, acoustic.windows, reference.samples, reference.windows)?.scores ?? [])
					: [];
				const acousticScores = measured.length
					? Array.from({ length: count }, (_, syllable) => Math.max(...measured.map(scores => scores[syllable] ?? 0)))
					: null;
				return scoreAttempt({
					target: { hanzi: pair.target, pinyin: pair.targetPinyin },
					recognition: { text: lexicon.normalize(text), tokens: [] },
					pitch: contour ? { levels: contour.levels, startSeconds: contour.startSeconds, endSeconds: contour.endSeconds, calibrated: false } : null,
					syllabify: hanzi => lexicon.syllabify(hanzi),
					acoustic,
					references: references?.map(reference => reference.contours) ?? null,
					acousticScores,
					phone: phoneEvidence,
					extraHeard,
				});
			};
			const correct = await check(correctWav, correctRec.text);
			const wrong = await check(wrongWav, wrongRec.text);
			const row: RegressionRow = {
				...pair,
				voice: pairVoice,
				targetHeard: correctRec.text,
				wrongHeard: wrongRec.text,
				correctPass: correct.pass,
				wrongPass: wrong.pass,
				correctScore: correct.score,
				wrongScore: wrong.score,
				correctTones: correct.tonesPass,
				correctSounds: correct.soundsPass,
				wrongTones: wrong.tonesPass,
				wrongSounds: wrong.soundsPass,
				toneCaught: !wrong.tonesPass,
				segmentCaught: !wrong.soundsPass,
			};
			rows.push(row);
			progress(`${pair.id}: wrong heard “${wrongRec.text}” score ${wrong.score}, tone ${wrong.tonesPass ? "pass" : "fail"}, sounds ${wrong.soundsPass ? "pass" : "fail"}; correct ${correct.pass ? "pass" : "FAIL"}`);
		}
	} finally {
		fs.rmSync(modelData, { recursive: true, force: true });
	}

	const tonePairs = rows.filter(row => row.category !== "segment").length;
	const segmentPairs = rows.filter(row => row.category !== "tone").length;
	const toneCaught = rows.filter(row => row.category !== "segment" && row.toneCaught).length;
	const segmentCaught = rows.filter(row => row.category !== "tone" && row.segmentCaught).length;
	const correctPass = rows.filter(row => row.correctPass).length;
	const summary: RegressionSummary = {
		tag: `n=${rows.length}`,
		n: rows.length,
		tonePairs,
		segmentPairs,
		toneCaught,
		segmentCaught,
		correctPass,
		toneRate: tonePairs ? toneCaught / tonePairs : 0,
		segmentRate: segmentPairs ? segmentCaught / segmentPairs : 0,
		correctRate: rows.length ? correctPass / rows.length : 0,
		latencyMs: Math.round(performance.now() - started),
	};
	if (options.json) fs.writeFileSync(options.json, JSON.stringify({ rows, summary }, null, 2));
	return { rows, summary };
}

function print(rows: RegressionRow[], summary: RegressionSummary): void {
	console.log("\nwrong line (target vs attempted)                                heard             score  tones  sounds");
	for (const row of rows) {
		const target = `${row.target} / ${row.wrong}`.padEnd(28);
		console.log(`${row.id.padEnd(11)} ${row.voice.padEnd(8)} ${target} ${row.wrongHeard.padEnd(16)} ${String(row.wrongScore).padStart(4)}  ${row.toneCaught ? "caught" : "MISS  "}  ${row.segmentCaught ? "caught" : "MISS"}`);
	}
	console.log(`\ntone pairs caught:    ${summary.toneCaught}/${summary.tonePairs} = ${(summary.toneRate * 100).toFixed(1)}%  (target ≥90%)`);
	console.log(`segment pairs caught: ${summary.segmentCaught}/${summary.segmentPairs} = ${(summary.segmentRate * 100).toFixed(1)}%  (target ≥70%)`);
	console.log(`correct lines passed: ${summary.correctPass}/${summary.n} = ${(summary.correctRate * 100).toFixed(1)}%  (target ≥90%)`);
	console.log(`elapsed: ${(summary.latencyMs / 1000).toFixed(1)} s\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	const args = process.argv.slice(2);
	const voicesAt = args.indexOf("--voices");
	const limitAt = args.indexOf("--limit");
	const jsonAt = args.indexOf("--json");
	const result = await runRegression({
		voices: voicesAt >= 0 ? Number(args[voicesAt + 1]) : undefined,
		limit: limitAt >= 0 ? Number(args[limitAt + 1]) : undefined,
		json: jsonAt >= 0 ? args[jsonAt + 1] : path.join(ROOT, ".cache", "speech-regress", "report.json"),
		onProgress: message => console.log(message),
	});
	print(result.rows, result.summary);
}
