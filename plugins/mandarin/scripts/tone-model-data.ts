/** Build the learned tone classifier's training set from natural AISHELL-3 read speech.
 *
 *   npx tsx scripts/tone-model-data.ts --speakers 96 --per-speaker 50 --out /tmp/mandarin-tone-model
 *
 * AISHELL-3 is Apache-2.0 and is **not redistributed**. The script fetches its metadata and the WAVs
 * directly from the public corpus, streams each file through the plugin's own pipeline (AF/16 kHz
 * resample, YIN track, phoneme CTC alignment), and writes only the small per-syllable feature rows.
 * Audio is discarded immediately; nothing is written into the repository.
 *
 * Speakers in `speech-human-manifest.json` (the human dev/test split) are excluded. The remaining
 * speakers are split by speaker hash into train/val/test, so no speaker crosses a boundary. The probe
 * manifest is never touched.
 *
 * Shard the work across processes (each loads its own ONNX session):
 *   for i in 0 1 2 3; do npx tsx scripts/tone-model-data.ts --shard $i --shards 4 ... & done; wait
 *
 * Needs the phoneme model at `.cache/phone/ipa-mandarin.onnx` (or MANDARIN_PHONE_MODEL) and the built
 * ORT assets at `dist/assets/ort/`. Network is required on the first run.
 */
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { trackPitch } from "../src/pitch.ts";
import { applySandhi, stripTone, type Tone } from "../src/pinyin.ts";
import { PhoneModel } from "../src/speech/phone.ts";
import { phoneEvidenceFromLogp } from "../src/speech/phone.ts";
import { estimateRange, phrasePitch, FALLBACK_RANGE } from "../src/speech/pitch-fit.ts";
import { segmentSyllables } from "../src/speech/segment.ts";
import { toneModelRows } from "../src/speech/score.ts";
import { decodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const HUMAN_MANIFEST = path.join(ROOT, "scripts", "speech-human-manifest.json");
const CONTENT_URL = "https://huggingface.co/datasets/AISHELL/AISHELL-3/resolve/main/train/content.txt";
const SPEAKER_URL = "https://huggingface.co/datasets/AISHELL/AISHELL-3/resolve/main/spk-info.txt";
const DIRECTORY_URL = "https://huggingface.co/api/datasets/AISHELL/AISHELL-3/tree/main/train/wav?limit=1000";
const WAV_BASE = process.env.MANDARIN_AISHELL_BASE ?? "https://huggingface.co/datasets/AISHELL/AISHELL-3/resolve/main/train/wav";
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff]/;

interface Options {
	out: string;
	metadata: string;
	speakers: number;
	perSpeaker: number;
	shard: number;
	shards: number;
	concurrency: number;
	limit?: number;
	fresh: boolean;
	planOnly: boolean;
}

interface SpeakerInfo { age: string; gender: string; accent: string }
interface Item { speaker: string; file: string; text: string; pinyin: string[] }
interface PlannedClip extends Item { split: "train" | "val" | "test" }

interface Row {
	set: "train" | "val" | "test";
	speaker: string;
	gender: string;
	accent: string;
	clip: string;
	source: "aishell3";
	text: string;
	pinyin: string;
	n: number;
	index: number;
	char: string;
	citation: Tone;
	surface: Tone;
	duration: number;
	voicedRatio: number;
	voicedSeconds: number;
	audioSeconds: number;
	features: number[];
}

function parseArgs(argv: string[]): Options {
	const options: Options = {
		out: path.join(os.tmpdir(), "mandarin-tone-model"),
		metadata: path.join(os.tmpdir(), "mandarin-tone-model"),
		speakers: 84,
		perSpeaker: 70,
		shard: 0,
		shards: 1,
		concurrency: 3,
		fresh: false,
		planOnly: false,
	};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index]!;
		if (arg === "--out") options.out = path.resolve(argv[++index]!);
		else if (arg === "--metadata") options.metadata = path.resolve(argv[++index]!);
		else if (arg === "--speakers") options.speakers = Number(argv[++index]);
		else if (arg === "--per-speaker") options.perSpeaker = Number(argv[++index]);
		else if (arg === "--shard") options.shard = Number(argv[++index]);
		else if (arg === "--shards") options.shards = Number(argv[++index]);
		else if (arg === "--concurrency") options.concurrency = Math.max(1, Number(argv[++index]));
		else if (arg === "--limit") options.limit = Number(argv[++index]);
		else if (arg === "--fresh") options.fresh = true;
		else if (arg === "--plan-only") options.planOnly = true;
	}
	return options;
}

const sleep = (milliseconds: number): Promise<void> => {
	const { promise, resolve } = Promise.withResolvers<void>();
	setTimeout(resolve, milliseconds);
	return promise;
};

async function download(url: string, file: string): Promise<void> {
	if (fs.existsSync(file) && fs.statSync(file).size > 0) return;
	fs.mkdirSync(path.dirname(file), { recursive: true });
	for (let attempt = 0; attempt < 4; attempt++) {
		try {
			const response = await fetch(url);
			if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
			const bytes = Buffer.from(await response.arrayBuffer());
			if (!bytes.length) throw new Error("empty response");
			const part = `${file}.${process.pid}.part`;
			fs.writeFileSync(part, bytes);
			fs.renameSync(part, file);
			return;
		} catch (error) {
			if (attempt === 3) throw new Error(`download failed for ${url}: ${error instanceof Error ? error.message : error}`);
			await sleep(700 * (attempt + 1));
		}
	}
}

function readSpeakerInfo(file: string): Map<string, SpeakerInfo> {
	const info = new Map<string, SpeakerInfo>();
	for (const line of fs.readFileSync(file, "utf8").split("\n")) {
		if (!line || line.startsWith("#")) continue;
		const [speaker, age, gender, accent] = line.split("\t");
		if (speaker && gender) info.set(speaker, { age: age ?? "", gender, accent: accent ?? "" });
	}
	return info;
}

/** Parse `filename<TAB>汉 pin1 字 zi4` into one item per line, rejecting mixed script and number
 * strings that the product's conversational sentences do not contain. */
function readContent(file: string): Map<string, Item[]> {
	const bySpeaker = new Map<string, Item[]>();
	const seen = new Map<string, Set<string>>();
	for (const line of fs.readFileSync(file, "utf8").split("\n")) {
		const parts = line.split("\t");
		if (parts.length !== 2) continue;
		const file = parts[0]!.trim();
		// The public Hugging Face mirror hosts the first 105 numbered utterances per speaker; later
		// numbers 404. Restrict the plan rather than discovering it one failed download at a time.
		const number = Number(/(\d{4})\.wav$/i.exec(file)?.[1] ?? NaN);
		if (!(number >= 1 && number <= 105)) continue;
		const tokens = parts[1]!.trim().split(/\s+/);
		if (tokens.length < 4 || tokens.length % 2) continue;
		const pairs = Array.from({ length: tokens.length / 2 }, (_, index) => [tokens[index * 2]!, tokens[index * 2 + 1]!] as const);
		const text = pairs.map(pair => pair[0]).join("");
		if (!text || /[A-Za-z0-9零〇点]/.test(text)) continue;
		if ([...text].some(char => !CJK.test(char))) continue;
		if ([...text].length < 2 || [...text].length > 20) continue;
		if (pairs.some(pair => !/^(?:[a-züv]+)([1-5])$/i.test(pair[1]))) continue;
		const speaker = file.slice(0, 7);
		const speakerSeen = seen.get(speaker) ?? new Set<string>();
		if (speakerSeen.has(text)) continue;
		speakerSeen.add(text);
		seen.set(speaker, speakerSeen);
		const pinyin = pairs.map(pair => pair[1]);
		const items = bySpeaker.get(speaker) ?? [];
		items.push({ speaker, file, text, pinyin });
		bySpeaker.set(speaker, items);
	}
	return bySpeaker;
}

function loadHskWords(): Set<string> {
	const words = new Set<string>();
	for (let level = 1; level <= 4; level++) {
		try {
			const items = JSON.parse(fs.readFileSync(path.join(ROOT, ".cache", `hsk-${level}.json`), "utf8")) as { s: string }[];
			for (const item of items) words.add(item.s);
		} catch { /* the HSK cache is optional; without it all conversational-length sentences qualify */ }
	}
	return words;
}

function coveredByHsk(text: string, words: Set<string>, maxLength: number): boolean {
	if (!words.size) return true;
	let index = 0;
	while (index < text.length) {
		let matched = false;
		for (let size = Math.min(maxLength, text.length - index); size > 0; size--) {
			if (words.has(text.slice(index, index + size))) { index += size; matched = true; break; }
		}
		if (!matched) return false;
	}
	return true;
}

/** Pick at most `count` items per speaker, cycling through sentence lengths so the set is not all
 * two-character drills. HSK 1–4 sentences are preferred because they match the product's vocabulary,
 * but the acoustic model needs volume: once the preferred items run out, other 2–20 character read
 * sentences fill the quota. Items are deterministic by file name. */
function chooseItems(items: Item[], count: number, words: Set<string>, maxWord: number): Item[] {
	const buckets = new Map<number, { item: Item; preferred: boolean }[]>();
	for (const item of items) {
		const length = [...item.text].length;
		const bucket = buckets.get(length) ?? [];
		bucket.push({ item, preferred: coveredByHsk(item.text, words, maxWord) });
		buckets.set(length, bucket);
	}
	for (const bucket of buckets.values()) {
		bucket.sort((a, b) => Number(b.preferred) - Number(a.preferred) || a.item.file.localeCompare(b.item.file));
	}
	const chosen: Item[] = [];
	for (let round = 0; chosen.length < count; round++) {
		let added = false;
		for (let length = 2; length <= 20 && chosen.length < count; length++) {
			const entry = buckets.get(length)?.[round];
			if (!entry) continue;
			chosen.push(entry.item);
			added = true;
		}
		if (!added) break;
	}
	return chosen;
}

function plan(options: Options): { clips: PlannedClip[]; speakers: Map<string, SpeakerInfo> } {
	const contentFile = path.join(options.metadata, "aishell3-content.txt");
	const speakerFile = path.join(options.metadata, "aishell3-spk-info.txt");
	const directoryFile = path.join(options.metadata, "aishell3-speakers.json");
	const info = readSpeakerInfo(speakerFile);
	const content = readContent(contentFile);
	const hosted = new Set((JSON.parse(fs.readFileSync(directoryFile, "utf8")) as { path: string }[])
		.filter(entry => entry.path.includes("/"))
		.map(entry => entry.path.split("/").pop()!)
		.filter(Boolean));
	const humanSpeakers = new Set((JSON.parse(fs.readFileSync(HUMAN_MANIFEST, "utf8")) as { author: string }[]).map(clip => clip.author));
	const words = loadHskWords();
	const maxWord = Math.max(1, ...[...words].map(word => word.length));
	const available = [...content.entries()]
		.filter(([speaker]) => info.has(speaker) && hosted.has(speaker) && !humanSpeakers.has(speaker))
		.sort(([a], [b]) => createHash("sha1").update(a).digest("hex").localeCompare(createHash("sha1").update(b).digest("hex")));
	const selected = available.slice(0, options.speakers);
	const trainCount = Math.max(1, Math.round(selected.length * 0.75));
	const valCount = Math.max(1, Math.round(selected.length * 0.125));
	const clips: PlannedClip[] = [];
	selected.forEach(([speaker, items], index) => {
		const split: PlannedClip["split"] = index < trainCount ? "train" : index < trainCount + valCount ? "val" : "test";
		for (const item of chooseItems(items, options.perSpeaker, words, maxWord)) clips.push({ ...item, split });
	});
	if (options.limit) clips.length = Math.min(clips.length, options.limit);
	return { clips, speakers: new Map(selected.map(([speaker]) => [speaker, info.get(speaker)!])) };
}

function existingClips(files: string[]): Set<string> {
	const done = new Set<string>();
	for (const file of files) {
		if (!fs.existsSync(file)) continue;
		for (const line of fs.readFileSync(file, "utf8").split("\n")) {
			if (!line) continue;
			try { done.add((JSON.parse(line) as Row).clip); } catch { /* a torn last line is ignored */ }
		}
	}
	return done;
}

async function fetchWav(speaker: string, file: string): Promise<Uint8Array> {
	const url = `${WAV_BASE}/${speaker}/${file}`;
	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			const response = await fetch(url);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const bytes = new Uint8Array(await response.arrayBuffer());
			if (bytes.length < 1000) throw new Error("too small");
			return bytes;
		} catch (error) {
			if (attempt === 2) throw error;
			await sleep(500 * (attempt + 1));
		}
	}
	throw new Error("unreachable");
}

async function processClip(
	clip: PlannedClip, info: SpeakerInfo, phone: PhoneModel, outFile: string,
): Promise<{ rows: number; audioSeconds: number } | null> {
	const bytes = await fetchWav(clip.speaker, clip.file);
	const decoded = decodeWav(bytes);
	if (decoded.durationSeconds < 0.5 || decoded.durationSeconds > 12) return null;
	const samples = normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000));
	const hanziChars = [...clip.text];
	if (hanziChars.length !== clip.pinyin.length) return null;
	const pinyin = clip.pinyin;
	const { tones } = applySandhi(pinyin, hanziChars);
	const logp = await phone.logPosteriors(samples);
	const evidence = phoneEvidenceFromLogp(logp.logp, logp.frames, logp.classes, pinyin, 0, decoded.durationSeconds, 0.055);
	const windows = evidence?.alignment?.windows;
	const frames = trackPitch(samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 });
	const range = estimateRange(frames) ?? FALLBACK_RANGE;
	const contour = phrasePitch(frames, range, 240);
	if (!contour) return null;
	// The CTC alignment refuses when a phone label is merged with its neighbour (common with
	// syllable-initial vowels and repeated vowels). Production falls back to energy/voicing windows in
	// that case; do the same here instead of dropping the clip, so the model sees the same window
	// population it will see at serve time.
	const acoustic = windows?.length === pinyin.length ? null : segmentSyllables(frames, pinyin.length);
	const rows = toneModelRows({
		target: { hanzi: clip.text, pinyin: pinyin.join(" ") },
		recognition: { text: "" },
		pitch: { levels: contour.levels, voiced: contour.voiced, energy: contour.energy, startSeconds: contour.startSeconds, endSeconds: contour.endSeconds, calibrated: false },
		syllabify: () => [],
		acoustic,
		phone: evidence,
	});
	const out: Row[] = [];
	for (const row of rows) {
		// The live scorer lets the model decide only windows that are not weak. Train on the same
		// population so the classifier is not asked to separate rows the product treats as unjudgeable.
		if (row.voicedSeconds < 0.07 || row.voicedRatio < 0.22) continue;
		const character = hanziChars[row.index] ?? "";
		out.push({
			set: clip.split, speaker: clip.speaker, gender: info.gender, accent: info.accent,
			clip: `${clip.speaker}/${clip.file}`, source: "aishell3", text: clip.text, pinyin: pinyin.join(" "),
			n: pinyin.length, index: row.index, char: character,
			citation: tones[row.index] ?? stripTone(pinyin[row.index]!).tone, surface: row.surfaceTone,
			duration: row.duration, voicedRatio: row.voicedRatio, voicedSeconds: row.voicedSeconds,
			audioSeconds: Math.round(decoded.durationSeconds * 1000) / 1000, features: row.features,
		});
	}
	if (!out.length) return null;
	fs.appendFileSync(outFile, out.map(row => JSON.stringify(row)).join("\n") + "\n");
	return { rows: out.length, audioSeconds: decoded.durationSeconds };
}

async function main(): Promise<void> {
	const options = parseArgs(process.argv.slice(2));
	if (options.shard < 0 || options.shard >= options.shards) throw new Error("--shard must be in [0, --shards)");
	fs.mkdirSync(options.out, { recursive: true });
	fs.mkdirSync(options.metadata, { recursive: true });
	await download(CONTENT_URL, path.join(options.metadata, "aishell3-content.txt"));
	await download(SPEAKER_URL, path.join(options.metadata, "aishell3-spk-info.txt"));
	await download(DIRECTORY_URL, path.join(options.metadata, "aishell3-speakers.json"));
	const { clips, speakers } = plan(options);
	const metaFile = path.join(options.out, "plan.json");
	if (!fs.existsSync(metaFile)) {
		const speakersBySplit = (["train", "val", "test"] as const).map(split => ({
			split, speakers: new Set(clips.filter(clip => clip.split === split).map(clip => clip.speaker)).size,
			clips: clips.filter(clip => clip.split === split).length,
		}));
		fs.writeFileSync(metaFile, JSON.stringify({ speakers: options.speakers, perSpeaker: options.perSpeaker, clips: clips.length, splits: speakersBySplit }, null, 1));
	}
	if (options.planOnly) {
		console.log(JSON.stringify({ clips: clips.length, splits: (["train", "val", "test"] as const).map(split => ({ split, clips: clips.filter(clip => clip.split === split).length })) }));
		return;
	}
	const shardFile = path.join(options.out, `features-${options.shard}.jsonl`);
	if (options.fresh) fs.rmSync(shardFile, { force: true });
	const allFiles = Array.from({ length: options.shards }, (_, index) => path.join(options.out, `features-${index}.jsonl`));
	const done = existingClips(allFiles);
	const assigned = clips.filter((_, index) => index % options.shards === options.shard).filter(clip => !done.has(`${clip.speaker}/${clip.file}`));
	console.log(`shard ${options.shard}/${options.shards}: ${assigned.length} clips to extract (${done.size} already done)`);

	const data = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-tone-data-"));
	fs.mkdirSync(path.join(data, "models"), { recursive: true });
	const phonePath = process.env.MANDARIN_PHONE_MODEL ?? path.join(ROOT, ".cache", "phone", "ipa-mandarin.onnx");
	fs.symlinkSync(fs.realpathSync(phonePath), path.join(data, "models", "ipa-mandarin.onnx"));
	const phone = new PhoneModel({ dataDirectory: data, assetsDirectory: path.join(ROOT, "dist", "assets", "ort") });
	let rows = 0, syllables = 0, failures = 0;
	const started = performance.now();
	try {
		for (const [index, clip] of assigned.entries()) {
			try {
				const result = await processClip(clip, speakers.get(clip.speaker)!, phone, shardFile);
				if (result) { rows += result.rows; syllables += [...clip.text].length; }
				else failures++;
			} catch (error) {
				failures++;
				if (failures <= 10 || failures % 100 === 0) console.warn(`  skip ${clip.file}: ${error instanceof Error ? error.message : error}`);
			}
			if ((index + 1) % 10 === 0) {
				const elapsed = (performance.now() - started) / 1000;
				const rate = (index + 1) / Math.max(1, elapsed);
				console.log(`  ${index + 1}/${assigned.length} clips, ${rows} rows, ${failures} skipped, ${rate.toFixed(2)} clips/s, eta ${Math.round((assigned.length - index - 1) / Math.max(0.01, rate))}s`);
			}
		}
	} finally {
		fs.rmSync(data, { recursive: true, force: true });
	}
	console.log(`shard ${options.shard}: wrote ${rows} rows from ${syllables} syllabic characters; ${failures} clips skipped`);
}

main().catch(error => {
	console.error(error instanceof Error ? error.stack : error);
	process.exitCode = 1;
});
