/** Human-voice error probes for the pronunciation checker.
 *
 *   npx tsx scripts/speech-probes.ts --split dev --json .cache/speech-probes/dev.json
 *
 * Every probe is built from a correct human recording in `speech-human-manifest.json`: one target
 * syllable is re-synthesised with another tone (WORLD vocoder) while the rest of the clip, its
 * duration and its intensity are kept. The target/manifest split is the speaker split from the
 * human set, so dev and test speakers stay disjoint.
 *
 * Audio is generated into the OS temp directory and never committed. The probe plan is small and
 * can be committed (`scripts/speech-probe-manifest.json`); the audio beside it is ignored.
 *
 * Needs the same dependencies as `speech-human.ts` (whisper-cli, a whisper model, the phoneme
 * model) plus `uv` and pyworld for synthesis. Set MANDARIN_PROBE_PYTHON to reuse a prepared
 * interpreter instead of `uv run --with pyworld`.
 */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { registerSpeech, type SpeechCheckReply } from "../src/speech/index.ts";
import { SpeechLexicon, type CedictEntryLike } from "../src/speech/lexicon.ts";
import { phoneEvidenceFromLogp, PhoneModel } from "../src/speech/phone.ts";
import { trackPitch } from "../src/pitch.ts";
import { decodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";
import { applySandhi, splitPinyin, stripTone, type Tone } from "../src/pinyin.ts";
import { WhisperCli } from "../src/speech/whisper.ts";
import {
	cachedAudio, fakeContext, modelSetup, parseCedict, readManifest, type HumanClip, type ModelSetup,
} from "./speech-human.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST = path.join(import.meta.dirname, "speech-probe-manifest.json");
const WORLD_SCRIPT = path.join(import.meta.dirname, "speech-probe-world.py");

export type ProbeKind = "2to3" | "3to2" | "1to4" | "4to1" | "flat";

export interface ProbePlan {
	clipId: string;
	split: "dev" | "test";
	author: string;
	source: string;
	hanzi: string;
	pinyin: string;
	syllable: number;
	character: string;
	targetTone: Tone;
	producedTone: Tone;
	kind: ProbeKind;
	/** Start/end seconds of the target syllable's vowel window in the source clip. */
	start: number;
	end: number;
	duration: number;
}

export interface ProbeRow extends ProbePlan {
	heard: string;
	attempt: boolean;
	tonesPass: boolean;
	soundsPass: boolean;
	targetPass: boolean;
	targetUncertain: boolean;
	uncertain: boolean;
	latencyMs: number;
	summary: string;
}

export interface ProbeSummary {
	split: "dev" | "test";
	kind: ProbeKind | "all";
	bucket: "1-4" | "5-6" | "7-8" | "all";
	n: number;
	attempt: number;
	tonesPass: number;
	targetFail: number;
	soundsFail: number;
	uncertain: number;
}

interface Eligible {
	index: number;
	pinyin: string;
	surface: Tone;
	citation: Tone;
	window: { start: number; end: number };
	voiced: number;
}

/** Pick at most three swaps per clip. The order is deterministic and covers the learner pairs:
 * 2↔3 first, then 1↔4, then a flat contour on a tone that is not level. */
export function chooseSwaps(eligible: readonly Eligible[]): { index: number; producedTone: Tone; kind: ProbeKind }[] {
	const chosen: { index: number; producedTone: Tone; kind: ProbeKind }[] = [];
	const used = new Set<number>();
	const pick = (predicate: (item: Eligible) => boolean): Eligible | undefined => eligible.find(item => !used.has(item.index) && predicate(item));
	const pair23 = pick(item => item.surface === 2) ?? pick(item => item.surface === 3);
	if (pair23) {
		chosen.push({ index: pair23.index, producedTone: pair23.surface === 2 ? 3 : 2, kind: pair23.surface === 2 ? "2to3" : "3to2" });
		used.add(pair23.index);
	}
	const pair14 = pick(item => item.surface === 1) ?? pick(item => item.surface === 4);
	if (pair14) {
		chosen.push({ index: pair14.index, producedTone: pair14.surface === 1 ? 4 : 1, kind: pair14.surface === 1 ? "1to4" : "4to1" });
		used.add(pair14.index);
	}
	const flat = pick(item => item.surface >= 2 && item.surface <= 4);
	if (flat) {
		// A neutral-citation level contour. It is not a citation tone, so it is labelled "flat" and
		// never confused with a correct tone-5 target (those syllables are not eligible anyway).
		chosen.push({ index: flat.index, producedTone: 5, kind: "flat" });
		used.add(flat.index);
	}
	return chosen;
}

/** Resolve the reference reading and the sandhi surface tones used by the checker. */
export function probeReadings(clip: HumanClip, lexicon: SpeechLexicon): { pinyin: string[]; chars: string[]; surface: Tone[] } | null {
	const hanzi = clip.text.replace(/[^\p{Script=Han}]/gu, "");
	const chars = [...hanzi];
	const derived = lexicon.syllabify(hanzi).filter(item => item.known && item.pinyin).map(item => item.pinyin);
	const pinyin = clip.pinyin ? splitPinyin(clip.pinyin) : derived;
	if (!pinyin.length || pinyin.length !== chars.length) return null;
	const { tones } = applySandhi(pinyin, chars);
	return { pinyin, chars, surface: tones };
}

async function planProbes(options: {
	split: "dev" | "test" | "all";
	limit?: number;
	cache: string;
	setup: ModelSetup;
	lexicon: SpeechLexicon;
}): Promise<ProbePlan[]> {
	const clips = readManifest().filter(clip => options.split === "all" || clip.split === options.split).slice(0, options.limit);
	const whisper = new WhisperCli({ dataDirectory: options.setup.data, binary: options.setup.binary, models: options.setup.spec });
	const phone = options.setup.phone
		? new PhoneModel({ dataDirectory: options.setup.data, assetsDirectory: path.join(ROOT, "dist", "assets", "ort") })
		: null;
	const plans: ProbePlan[] = [];
	for (const [index, clip] of clips.entries()) {
		const readings = probeReadings(clip, options.lexicon);
		if (!readings) continue;
		const bytes = await cachedAudio(clip, options.cache);
		const decoded = decodeWav(bytes);
		const samples = normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000));
		const recognition = await whisper.transcribeWav(bytes, { model: options.setup.model });
		if (!phone) continue;
		const logpResult = await phone.logPosteriors(samples);
		const phoneEvidence = phoneEvidenceFromLogp(
			logpResult.logp, logpResult.frames, logpResult.classes, readings.pinyin, 0, decoded.durationSeconds, 0.055,
		);
		const windows = phoneEvidence?.alignment?.windows;
		if (!windows) continue;
		const frames = trackPitch(samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 });
		const voiced = (start: number, end: number): number => frames.filter(frame => frame.t >= start && frame.t <= end && frame.voiced && frame.hz > 0).length;
		const eligible: Eligible[] = readings.pinyin.flatMap((item, syllable) => {
			const window = windows[syllable];
			const citation = stripTone(item).tone;
			const surface = readings.surface[syllable]!;
			if (!window || citation !== surface || surface < 1 || surface > 4) return [];
			if (window.end - window.start < 0.09 || voiced(window.start, window.end) < 6) return [];
			return [{ index: syllable, pinyin: item, surface, citation, window, voiced: voiced(window.start, window.end) }];
		});
		for (const swap of chooseSwaps(eligible)) {
			const item = eligible.find(entry => entry.index === swap.index)!;
			plans.push({
				clipId: `${clip.source}-${clip.id}`, split: clip.split, author: clip.author, source: clip.source,
				hanzi: clip.text.replace(/[^\p{Script=Han}]/gu, ""), pinyin: readings.pinyin.join(" "),
				syllable: swap.index, character: readings.chars[swap.index] ?? "", targetTone: item.surface,
				producedTone: swap.producedTone, kind: swap.kind,
				start: item.window.start, end: item.window.end, duration: item.window.end - item.window.start,
			});
		}
		if ((index + 1) % 10 === 0) console.log(`  planned ${index + 1}/${clips.length} clips, ${plans.length} probes`);
	}
	return plans;
}

function synthesize(plans: readonly ProbePlan[], cache: string, output: string, copy = false): string[] {
	fs.mkdirSync(output, { recursive: true });
	const jobs = plans.map(plan => {
		const suffix = `${plan.clipId}-s${plan.syllable}-${plan.kind}${copy ? "-copy" : ""}`;
		return {
			id: suffix,
			...plan,
			...(copy ? { copy: true } : {}),
			src: path.join(cache, `${plan.clipId}.16k.wav`),
			out: path.join(output, `${suffix}.wav`),
		};
	});
	const jobsFile = path.join(output, "jobs.json");
	fs.writeFileSync(jobsFile, JSON.stringify(jobs, null, 1));
	const python = process.env.MANDARIN_PROBE_PYTHON;
	if (python) {
		execFileSync(python, [WORLD_SCRIPT, jobsFile], { stdio: "inherit" });
	} else {
		execFileSync("uv", ["run", "--with", "pyworld", "--with", "numpy", "--with", "scipy", "--with", "setuptools<81", "python", WORLD_SCRIPT, jobsFile], { stdio: "inherit" });
	}
	return jobs.map(job => job.out);
}

function summarise(rows: readonly ProbeRow[]): ProbeSummary[] {
	const out: ProbeSummary[] = [];
	const splits: ("dev" | "test")[] = ["dev", "test"];
	for (const split of splits) {
		const splitRows = rows.filter(row => row.split === split);
		if (!splitRows.length) continue;
		const kinds: (ProbeKind | "all")[] = ["all", "2to3", "3to2", "1to4", "4to1", "flat"];
		const buckets: ("1-4" | "5-6" | "7-8" | "all")[] = ["all", "1-4", "5-6", "7-8"];
		for (const kind of kinds) for (const bucket of buckets) {
			const selected = splitRows.filter(row => {
				const length = splitPinyin(row.pinyin).length;
				const rowBucket = length <= 4 ? "1-4" : length <= 6 ? "5-6" : "7-8";
				return (kind === "all" || row.kind === kind) && (bucket === "all" || rowBucket === bucket);
			});
			if (!selected.length) continue;
			out.push({
				split, kind, bucket, n: selected.length,
				attempt: selected.filter(row => row.attempt).length,
				tonesPass: selected.filter(row => !row.tonesPass).length,
				targetFail: selected.filter(row => !row.targetPass && !row.targetUncertain).length,
				soundsFail: selected.filter(row => !row.soundsPass).length,
				uncertain: selected.filter(row => row.uncertain).length,
			});
		}
	}
	return out;
}

function print(summaries: readonly ProbeSummary[]): void {
	console.log("\nsplit kind   length  n   attempt        tone verdict fail   target tone fail   sounds fail   uncertain");
	for (const s of summaries) {
		const pct = (value: number): string => `${((value / s.n) * 100).toFixed(1)}%`.padStart(6);
		console.log(
			`${s.split.padEnd(5)} ${s.kind.padEnd(5)} ${s.bucket.padEnd(6)} ${String(s.n).padStart(3)}  ` +
			`${String(s.attempt).padStart(3)} ${pct(s.attempt)}  ${String(s.tonesPass).padStart(3)} ${pct(s.tonesPass)}  ` +
			`${String(s.targetFail).padStart(3)} ${pct(s.targetFail)}  ${String(s.soundsFail).padStart(3)} ${pct(s.soundsFail)}  ` +
			`${String(s.uncertain).padStart(3)} ${pct(s.uncertain)}`,
		);
	}
}

export interface ProbeOptions {
	split?: "dev" | "test" | "all";
	limit?: number;
	cache?: string;
	json?: string;
	/** Only write the small plan; do not synthesise or score audio. */
	planOnly?: boolean;
	/** Reuse an existing plan file instead of recomputing alignment. */
	planFile?: string;
	/** Run the F0-preserving WORLD copy-resynthesis control instead of the tone swaps. */
	copyControl?: boolean;
}

/** Build the probe plan, synthesise the audio, and score every probe with the real backend. */
export async function runProbes(options: ProbeOptions = {}): Promise<{ plans: ProbePlan[]; rows: ProbeRow[]; summaries: ProbeSummary[] }> {
	const split = options.split ?? "dev";
	const cache = options.cache ?? process.env.MANDARIN_HUMAN_CACHE ?? path.join(os.tmpdir(), "mandarin-speech-human");
	const setup = modelSetup();
	const dictionary = parseCedict();
	const lexicon = SpeechLexicon.from(dictionary);
	let plans: ProbePlan[];
	try {
		plans = options.planFile
			? (JSON.parse(fs.readFileSync(options.planFile, "utf8")) as ProbePlan[]).slice(0, options.limit)
			: await planProbes({ split, limit: options.limit, cache, setup, lexicon });
		if (options.planOnly) {
			fs.writeFileSync(MANIFEST, JSON.stringify(plans, null, 1));
			console.log(`wrote ${plans.length} probes to ${path.relative(ROOT, MANIFEST)}`);
			return { plans, rows: [], summaries: [] };
		}
		const output = path.join(cache, "..", `mandarin-speech-probes-${split}`);
		const wavs = synthesize(plans, cache, output);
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
		const rows: ProbeRow[] = [];
		for (const [index, plan] of plans.entries()) {
			const bytes = fs.readFileSync(wavs[index]!);
			const reply: SpeechCheckReply = await check({
				target: { hanzi: plan.hanzi, pinyin: plan.pinyin },
				wav: Buffer.from(bytes).toString("base64"),
			});
			const result = reply.result;
			const syllable = result.syllables[plan.syllable];
			rows.push({
				...plan,
				heard: result.recognizedText,
				attempt: !result.pass,
				tonesPass: result.tonesPass,
				soundsPass: result.soundsPass,
				targetPass: syllable?.tone?.pass ?? false,
				targetUncertain: syllable?.tone?.uncertain ?? true,
				uncertain: result.syllables.some(item => item.soundsUncertain || item.tone?.uncertain === true),
				latencyMs: reply.meta.latencyMs,
				summary: result.summary,
			});
			if ((index + 1) % 10 === 0) console.log(`  scored ${index + 1}/${plans.length}`);
		}
		const summaries = summarise(rows);
		print(summaries);
		if (options.json) {
			fs.mkdirSync(path.dirname(path.resolve(options.json)), { recursive: true });
			fs.writeFileSync(options.json, JSON.stringify({ plans, rows, summaries }, null, 1));
		}
		return { plans, rows, summaries };
	} finally {
		fs.rmSync(setup.data, { recursive: true, force: true });
	}
}

export interface CopyRow {
	split: "dev" | "test";
	bucket: "1-4" | "5-6" | "7-8";
	attempt: boolean;
	tonesPass: boolean;
	targetPass: boolean;
	targetUncertain: boolean;
	heard: string;
}

export interface CopySummary {
	split: "dev" | "test" | "all";
	bucket: "1-4" | "5-6" | "7-8" | "all";
	n: number;
	attempt: number;
	toneFail: number;
	targetToneFail: number;
	targetUncertain: number;
}

/** WORLD copy-resynthesis control: same voice, same timing, original F0. Nothing should be flagged;
 * a flag here is a vocoder/analysis artefact, not a tone error. */
export async function runCopyControl(options: ProbeOptions = {}): Promise<{ plans: ProbePlan[]; rows: CopyRow[]; summaries: CopySummary[] }> {
	const split = options.split ?? "all";
	const cache = options.cache ?? process.env.MANDARIN_HUMAN_CACHE ?? path.join(os.tmpdir(), "mandarin-speech-human");
	const setup = modelSetup();
	const dictionary = parseCedict();
	const lexicon = SpeechLexicon.from(dictionary);
	try {
		const plans = options.planFile
			? (JSON.parse(fs.readFileSync(options.planFile, "utf8")) as ProbePlan[]).filter(plan => split === "all" || plan.split === split).slice(0, options.limit)
			: await planProbes({ split, limit: options.limit, cache, setup, lexicon });
		const output = path.join(cache, "..", "mandarin-speech-copies");
		const wavs = synthesize(plans, cache, output, true);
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
		const rows: CopyRow[] = [];
		for (const [index, plan] of plans.entries()) {
			const bytes = fs.readFileSync(wavs[index]!);
			const reply: SpeechCheckReply = await check({
				target: { hanzi: plan.hanzi, pinyin: plan.pinyin },
				wav: Buffer.from(bytes).toString("base64"),
			});
			const result = reply.result;
			const syllable = result.syllables[plan.syllable];
			const length = splitPinyin(plan.pinyin).length;
			rows.push({
				split: plan.split,
				bucket: length <= 4 ? "1-4" : length <= 6 ? "5-6" : "7-8",
				attempt: !result.pass,
				tonesPass: result.tonesPass,
				targetPass: syllable?.tone?.pass ?? false,
				targetUncertain: syllable?.tone?.uncertain ?? true,
				heard: result.recognizedText,
			});
			if ((index + 1) % 10 === 0) console.log(`  scored copy ${index + 1}/${plans.length}`);
		}
		const summaries: CopySummary[] = [];
		for (const rowSplit of ["dev", "test", "all"] as const) for (const bucket of ["all", "1-4", "5-6", "7-8"] as const) {
			const selected = rows.filter(row => (rowSplit === "all" || row.split === rowSplit) && (bucket === "all" || row.bucket === bucket));
			if (!selected.length) continue;
			summaries.push({
				split: rowSplit, bucket, n: selected.length,
				attempt: selected.filter(row => row.attempt).length,
				toneFail: selected.filter(row => !row.tonesPass).length,
				targetToneFail: selected.filter(row => !row.targetPass && !row.targetUncertain).length,
				targetUncertain: selected.filter(row => row.targetUncertain).length,
			});
		}
		console.log("\ncopy control (original F0, WORLD resynthesis)");
		console.log("split bucket    n   attempt fail        tone verdict fail    target tone fail     target uncertain");
		for (const summary of summaries) {
			const pct = (value: number) => `${((value / summary.n) * 100).toFixed(1)}%`.padStart(6);
			console.log(`${summary.split.padEnd(5)} ${summary.bucket.padEnd(6)} ${String(summary.n).padStart(3)}  ${String(summary.attempt).padStart(3)} ${pct(summary.attempt)}  ${String(summary.toneFail).padStart(3)} ${pct(summary.toneFail)}  ${String(summary.targetToneFail).padStart(3)} ${pct(summary.targetToneFail)}  ${String(summary.targetUncertain).padStart(3)}`);
		}
		if (options.json) {
			fs.mkdirSync(path.dirname(path.resolve(options.json)), { recursive: true });
			fs.writeFileSync(options.json, JSON.stringify({ plans, rows, summaries }, null, 1));
		}
		return { plans, rows, summaries };
	} finally {
		fs.rmSync(setup.data, { recursive: true, force: true });
	}
}

function parseArgs(argv: string[]): ProbeOptions {
	const options: ProbeOptions = {};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index]!;
		if (arg === "--split") options.split = argv[++index] as ProbeOptions["split"];
		else if (arg === "--limit") options.limit = Number(argv[++index]);
		else if (arg === "--cache") options.cache = argv[++index];
		else if (arg === "--json") options.json = argv[++index];
		else if (arg === "--plan-only") options.planOnly = true;
		else if (arg === "--copy-control") options.copyControl = true;
		else if (arg === "--plan") options.planFile = argv[++index];
	}
	return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
	const options = parseArgs(process.argv.slice(2));
	const run = options.copyControl ? runCopyControl : runProbes;
	run(options).catch(error => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	});
}
