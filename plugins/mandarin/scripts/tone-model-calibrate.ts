/** Calibrate and report the learned tone classifier on the human dev split and the dev probes.
 *
 *   npx tsx scripts/tone-model-calibrate.ts \
 *     --weights /tmp/tone-model-base.json \
 *     --out src/speech/tone-model.json
 *
 * This script never runs whisper or the phoneme model: it reads the cached per-clip evidence written by
 * `scripts/speech-human.ts` / `scripts/speech-probes.ts` (pitch frames, CTC log posteriors, recognition)
 * and replays the real `scoreAttempt` path. Audio and caches stay under /tmp.
 *
 * Thresholds are chosen on the human **dev** split and **dev** probes only, then frozen into the JSON
 * asset. The test split and test probes are reported afterwards, with the frozen thresholds.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { trackPitch } from "../src/pitch.ts";
import { estimateRange, phrasePitch, FALLBACK_RANGE } from "../src/speech/pitch-fit.ts";
import { phoneEvidenceFromLogp } from "../src/speech/phone.ts";
import { decodeWav, normalizePeak, resampleLinear } from "../src/speech/wav.ts";
import { segmentSyllables } from "../src/speech/segment.ts";
import { scoreAttempt, toneModelRows, type ScoreInput, type ScoreResult } from "../src/speech/score.ts";
import { SpeechLexicon, type CedictEntryLike } from "../src/speech/lexicon.ts";
import type { Tone } from "../src/pinyin.ts";
import { predictTone, validateToneModel, type ToneModelAsset, type ToneModelDecision } from "../src/speech/tone-model.ts";
import { TONE_MODEL_FEATURE_VERSION } from "../src/speech/tone-features.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const DEFAULT_HUMAN = "/tmp/gtts/human2/feat";
const DEFAULT_PROBES = "/tmp/mandarin-probe/probe-feat3";
const DEFAULT_HUMAN_AUDIO = "/tmp/gtts/human2/audio";
const DEFAULT_PROBE_AUDIO = "/tmp/mandarin-probe/audio";
const DEFAULT_TRAINING = "/tmp/mandarin-tone-model";

interface Options {
	weights: string;
	out: string;
	human: string;
	probes: string;
	humanAudio: string;
	probeAudio: string;
	training: string;
	fixed: boolean;
	gate: boolean;
	nativeMin: number;
	conservative: boolean;
	report?: string;
}

interface CachedFeature {
	clipId?: string;
	id?: string;
	split: "dev" | "test";
	author: string;
	source?: string;
	hanzi: string;
	pinyin?: string;
	audioSeconds: number;
	recognition: { text: string; tokens?: { text: string; probability?: number; fromMs?: number; toMs?: number }[] };
	logp: { frames: number; classes: number };
	pitch: number[][];
	syllable?: number;
	targetTone?: Tone;
	producedTone?: Tone;
	kind?: string;
	/** Probe audio produced by WORLD. */
	out?: string;
}

interface PreparedTone {
	weak: boolean;
	rulePass: boolean;
	ruleUncertain: boolean;
	probabilities: number[] | null;
	features: number[] | null;
	acceptable: Tone[];
	soundsUncertain: boolean;
}

interface PreparedClip {
	feature: CachedFeature;
	input: ScoreInput;
	base: ScoreResult;
	tones: PreparedTone[];
}

interface ClipOutcome {
	pass: boolean;
	tonesPass: boolean;
	uncertain: boolean;
	targetTonePass: boolean;
	targetToneUncertain: boolean;
}

function parseArgs(argv: string[]): Options {
	const options: Options = {
		weights: path.join("/tmp", "tone-model-base.json"),
		out: path.join(ROOT, "src", "speech", "tone-model.json"),
		human: DEFAULT_HUMAN,
		probes: DEFAULT_PROBES,
		humanAudio: DEFAULT_HUMAN_AUDIO,
		probeAudio: DEFAULT_PROBE_AUDIO,
		fixed: false,
		gate: false,
		nativeMin: 0.85,
		conservative: false,
		training: DEFAULT_TRAINING,
	};
	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index]!;
		if (arg === "--weights") options.weights = argv[++index]!;
		else if (arg === "--out") options.out = argv[++index]!;
		else if (arg === "--human") options.human = argv[++index]!;
		else if (arg === "--probes") options.probes = argv[++index]!;
		else if (arg === "--human-audio") options.humanAudio = argv[++index]!;
		else if (arg === "--probe-audio") options.probeAudio = argv[++index]!;
		else if (arg === "--training") options.training = argv[++index]!;
		else if (arg === "--fixed") options.fixed = true;
		else if (arg === "--gate") options.gate = true;
		else if (arg === "--native-min") options.nativeMin = Number(argv[++index]);
		else if (arg === "--conservative") options.conservative = true;
		else if (arg === "--report") options.report = argv[++index]!;
	}
	return options;
}

function readCedict(): CedictEntryLike[] | null {
	try {
		const raw = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, ".cache", "cedict.txt.gz"))).toString("utf8");
		const entries: CedictEntryLike[] = [];
		for (const line of raw.split("\n")) {
			if (!line || line.startsWith("#")) continue;
			const match = /^(\S+) (\S+) \[([^\]]+)\] \//.exec(line);
			if (match) entries.push({ traditional: match[1]!, simplified: match[2]!, pinyin: match[3]!, numbered: match[3]! });
		}
		return entries.length ? entries : null;
	} catch { return null; }
}

function readFeatures(directory: string, audioDirectory: string): { feature: CachedFeature; logp: string; audio?: string }[] {
	if (!fs.existsSync(directory)) return [];
	return fs.readdirSync(directory).filter(name => name.endsWith(".json")).sort().flatMap(name => {
		const id = name.replace(/\.json$/, "");
		const logp = path.join(directory, `${id}.logp`);
		if (!fs.existsSync(logp)) return [];
		const feature = JSON.parse(fs.readFileSync(path.join(directory, name), "utf8")) as CachedFeature;
		// Prefer the audio that was actually scored. Recomputing YIN here keeps the calibration
		// features byte-for-byte in the training/serving path; the cached pitch JSON rounds RMS to
		// four decimals, which made the energy features look different from training.
		const candidates = [feature.out, path.join(audioDirectory, `${id}.16k.wav`), path.join(audioDirectory, `${id}.wav`)];
		const audio = candidates.find(file => file && fs.existsSync(file));
		return [{ feature, logp, ...(audio ? { audio } : {}) }];
	});
}

function scoreInput(feature: CachedFeature, logpFile: string, lexicon: SpeechLexicon, audioFile?: string): ScoreInput {
	const decoded = audioFile ? (() => { const value = decodeWav(fs.readFileSync(audioFile)); return { samples: normalizePeak(value.sampleRate === 16_000 ? value.samples : resampleLinear(value.samples, value.sampleRate, 16_000)), seconds: value.durationSeconds }; })() : null;
	const frames = decoded
		? trackPitch(decoded.samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 })
		: feature.pitch.map(([t, hz, rms, voiced]) => ({ t: t!, hz: hz!, rms: rms!, voiced: voiced === 1 }));
	const range = estimateRange(frames) ?? FALLBACK_RANGE;
	const contour = phrasePitch(frames, range, 240);
	const bytes = fs.readFileSync(logpFile);
	const logp = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
	const pinyin = feature.pinyin?.split(/\s+/).filter(Boolean) ?? [];
	const audioSeconds = decoded?.seconds ?? feature.audioSeconds;
	const phone = pinyin.length ? phoneEvidenceFromLogp(logp, feature.logp.frames, feature.logp.classes, pinyin, 0, audioSeconds, 0.055) : null;
	return {
		target: { hanzi: feature.hanzi, ...(feature.pinyin ? { pinyin: feature.pinyin } : {}) },
		recognition: { text: feature.recognition.text, tokens: feature.recognition.tokens },
		pitch: contour ? { levels: contour.levels, voiced: contour.voiced, energy: contour.energy, startSeconds: contour.startSeconds, endSeconds: contour.endSeconds, calibrated: false } : null,
		syllabify: hanzi => lexicon.syllabify(hanzi),
		acoustic: pinyin.length ? segmentSyllables(frames, pinyin.length) : null,
		phone,
	};
}

function prepareClips(features: { feature: CachedFeature; logp: string; audio?: string }[], lexicon: SpeechLexicon, asset: ToneModelAsset): PreparedClip[] {
	const splitByClip = new Map((JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "speech-human-manifest.json"), "utf8")) as { source: string; id: string | number; split: "dev" | "test" }[])
		.map(clip => [`${clip.source}-${clip.id}`, clip.split]));
	const clips: PreparedClip[] = [];
	for (const { feature, logp, audio } of features) {
		if (!feature.pinyin) continue;
		const key = feature.clipId ?? feature.id ?? "";
		feature.split = splitByClip.get(key) ?? feature.split;
		const input = scoreInput(feature, logp, lexicon, audio);
		const base = scoreAttempt({ ...input, toneModel: null });
		const rows = toneModelRows(input);
		const byIndex = new Map(rows.map(row => [row.index, row]));
		const tones: PreparedTone[] = base.syllables.map((syllable, index) => {
			const row = byIndex.get(index);
			const prediction = row ? predictTone(asset, row.features) : null;
			const acceptable: Tone[] = [syllable.surfaceTone];
			if (syllable.targetTone !== syllable.surfaceTone) acceptable.push(syllable.targetTone);
			return {
				weak: syllable.tone?.weak !== false || !syllable.tone,
				rulePass: syllable.tone?.pass === true,
				ruleUncertain: syllable.tone?.uncertain === true,
				probabilities: prediction ? [1, 2, 3, 4, 5].map(tone => prediction.probabilities[tone as Tone]) : null,
				features: row?.features ?? null,
				acceptable,
				soundsUncertain: syllable.soundsUncertain,
			};
		});
		clips.push({ feature, input, base, tones });
	}
	return clips;
}

function outcome(clip: PreparedClip, short: ToneModelDecision, long: ToneModelDecision, probeIndex: number, gate = false): ClipOutcome {
	const decision = clip.base.syllables.length <= 4 ? short : long;
	let tonesPass = true, uncertain = false, targetTonePass = false, targetToneUncertain = false;
	const scores: number[] = [];
	clip.tones.forEach((prepared, index) => {
		let pass = prepared.rulePass;
		let toneUncertain = prepared.ruleUncertain;
		if (prepared.probabilities && !prepared.weak) {
			const target = prepared.acceptable.reduce((sum, tone) => sum + prepared.probabilities![tone - 1]!, 0);
			let bestOther = 0;
			for (const tone of [1, 2, 3, 4, 5] as Tone[]) {
				if (prepared.acceptable.includes(tone)) continue;
				bestOther = Math.max(bestOther, prepared.probabilities[tone - 1]!);
			}
			const fail = target <= decision.maxTarget && bestOther >= decision.minBestOther && bestOther - target >= decision.minMargin;
			pass = gate ? (prepared.rulePass && !fail) : !fail;
			toneUncertain = false;
		}
		scores.push(pass ? 92 : 55);
		tonesPass &&= pass || toneUncertain;
		uncertain ||= prepared.soundsUncertain || toneUncertain;
		if (index === probeIndex) { targetTonePass = pass; targetToneUncertain = toneUncertain; }
	});
	const toneAverage = scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null;
	const weighted = toneAverage === null
		? 0.5 * clip.base.intelligibility + 0.5 * clip.base.pronunciation
		: 0.5 * clip.base.intelligibility + 0.3 * clip.base.pronunciation + 0.2 * toneAverage;
	const score = Math.round(weighted);
	const pass = score >= 70 && clip.base.intelligibility >= 60 && clip.base.soundsPass && tonesPass;
	return { pass, tonesPass, uncertain, targetTonePass, targetToneUncertain };
}

interface ThresholdCandidate { short: ToneModelDecision; long: ToneModelDecision; nativePass: number; nativeUncertain: number; catch: number; attempt: number }
interface ThresholdReport extends ThresholdCandidate { bucket: "short" | "long"; score: number }

function search(clips: PreparedClip[], probes: PreparedClip[], nativeMinimum: number, gate: boolean): { short: ToneModelDecision; long: ToneModelDecision; report: ThresholdReport[] } {
	const maxTargets = [0.02, 0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55];
	const minOthers = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.98, 0.99];
	const margins = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];
	const defaults: ToneModelDecision = { maxTarget: 1.01, minBestOther: 2, minMargin: 2 };
	const report: ThresholdReport[] = [];
	const winners: Record<"short" | "long", ThresholdReport> = {
		short: { short: defaults, long: defaults, nativePass: 0, nativeUncertain: 0, catch: 0, attempt: 0, bucket: "short", score: -Infinity },
		long: { short: defaults, long: defaults, nativePass: 0, nativeUncertain: 0, catch: 0, attempt: 0, bucket: "long", score: -Infinity },
	};
	for (const bucket of ["short", "long"] as const) {
		const bucketClips = clips.filter(clip => (clip.base.syllables.length <= 4) === (bucket === "short"));
		const bucketProbes = probes.filter(clip => (clip.base.syllables.length <= 4) === (bucket === "short"));
		for (const maxTarget of maxTargets) for (const minBestOther of minOthers) for (const minMargin of margins) {
			const candidate: ToneModelDecision = { maxTarget, minBestOther, minMargin };
			const short = bucket === "short" ? candidate : defaults;
			const long = bucket === "long" ? candidate : defaults;
			const passed = bucketClips.filter(clip => outcome(clip, short, long, -1, gate).pass).length;
			const uncertain = bucketClips.filter(clip => outcome(clip, short, long, -1, gate).uncertain).length;
			const caught = bucketProbes.filter(clip => {
				const result = outcome(clip, short, long, clip.feature.syllable ?? -1, gate);
				return !result.targetTonePass && !result.targetToneUncertain;
			}).length;
			const attempts = bucketProbes.filter(clip => !outcome(clip, short, long, clip.feature.syllable ?? -1, gate).pass).length;
			const nativePass = bucketClips.length ? passed / bucketClips.length : 0;
			const nativeUncertain = bucketClips.length ? uncertain / bucketClips.length : 0;
			const catchRate = bucketProbes.length ? caught / bucketProbes.length : 0;
			const attemptRate = bucketProbes.length ? attempts / bucketProbes.length : 0;
			const score = nativePass >= nativeMinimum && nativeUncertain <= 0.2
				? 10000 + catchRate * 100 + attemptRate * 20 + nativePass * 10 - nativeUncertain * 5
				: nativePass * 1000 + catchRate * 10 + attemptRate * 2;
			const row: ThresholdReport = { short, long, nativePass, nativeUncertain, catch: catchRate, attempt: attemptRate, bucket, score };
			report.push(row);
			if (score > winners[bucket].score) winners[bucket] = row;
		}
	}
	const short = winners.short.short;
	const long = winners.long.long;
	report.sort((a, b) => b.score - a.score);
	return { short, long, report: report.slice(0, 8) };
}

function exactOutcome(clip: PreparedClip, asset: ToneModelAsset, probeIndex: number, gate = false): ClipOutcome {
	const result = scoreAttempt({ ...clip.input, toneModel: asset });
	const syllable = probeIndex >= 0 ? result.syllables[probeIndex] : undefined;
	return {
		pass: result.pass,
		tonesPass: result.tonesPass,
		uncertain: result.syllables.some(item => item.soundsUncertain || item.tone?.uncertain === true),
		targetTonePass: syllable?.tone?.pass === true,
		targetToneUncertain: syllable?.tone?.uncertain === true,
	};
}

interface TableRow { n: number; pass: number; tonesPass: number; uncertain: number }

function table(rows: ClipOutcome[]): TableRow {
	return {
		n: rows.length,
		pass: rows.filter(row => row.pass).length,
		tonesPass: rows.filter(row => row.tonesPass).length,
		uncertain: rows.filter(row => row.uncertain).length,
	};
}

function line(label: string, row: TableRow): string {
	const pct = (value: number) => `${((value / Math.max(1, row.n)) * 100).toFixed(1)}%`;
	return `${label.padEnd(26)} n=${String(row.n).padStart(3)} pass=${String(row.pass).padStart(3)} (${pct(row.pass)}) tones=${String(row.tonesPass).padStart(3)} (${pct(row.tonesPass)}) uncertain=${String(row.uncertain).padStart(3)} (${pct(row.uncertain)})`;
}

function probeTable(clips: PreparedClip[], asset: ToneModelAsset): string[] {
	const lines: string[] = [];
	const bucketOf = (clip: PreparedClip) => {
		const n = clip.base.syllables.length;
		return n <= 4 ? "1-4" : n <= 6 ? "5-6" : "7-8";
	};
	for (const split of ["dev", "test"] as const) {
		const own = clips.filter(clip => clip.feature.split === split);
		if (!own.length) continue;
		for (const bucket of ["1-4", "5-6", "7-8", "all"]) {
			const selected = bucket === "all" ? own : own.filter(clip => bucketOf(clip) === bucket);
			if (!selected.length) continue;
			const outcomes = selected.map(clip => ({ ...exactOutcome(clip, asset, clip.feature.syllable ?? -1), kind: clip.feature.kind ?? "?" }));
			const caught = outcomes.filter(row => !row.targetTonePass && !row.targetToneUncertain).length;
			const attempts = outcomes.filter(row => !row.pass).length;
			const uncertain = outcomes.filter(row => row.targetToneUncertain).length;
			lines.push(`${split.padEnd(5)} ${bucket.padEnd(5)} n=${String(selected.length).padStart(3)} attempt fail=${String(attempts).padStart(3)} (${((attempts / selected.length) * 100).toFixed(1)}%) target tone catch=${String(caught).padStart(3)} (${((caught / selected.length) * 100).toFixed(1)}%) target uncertain=${uncertain}`);
		}
		for (const kind of ["2to3", "3to2", "1to4", "4to1", "flat"]) {
			const selected = own.filter(clip => clip.feature.kind === kind);
			if (!selected.length) continue;
			const outcomes = selected.map(clip => exactOutcome(clip, asset, clip.feature.syllable ?? -1));
			const caught = outcomes.filter(row => !row.targetTonePass && !row.targetToneUncertain).length;
			const attempts = outcomes.filter(row => !row.pass).length;
			lines.push(`${split.padEnd(5)} ${kind.padEnd(5)} n=${String(selected.length).padStart(3)} attempt fail=${String(attempts).padStart(3)} (${((attempts / selected.length) * 100).toFixed(1)}%) target tone catch=${String(caught).padStart(3)} (${((caught / selected.length) * 100).toFixed(1)}%)`);
		}
	}
	return lines;
}



function confidenceHistogram(clips: PreparedClip[], label: string, probe: boolean): string[] {
	const rows: { target: number; other: number; correct: boolean }[] = [];
	for (const clip of clips) clip.tones.forEach((prepared, index) => {
		if (prepared.weak || !prepared.probabilities) return;
		const truth = probe ? (clip.feature.producedTone ?? null) : (clip.base.syllables[index]?.surfaceTone ?? null);
		if (truth === null) return;
		if (probe && index !== (clip.feature.syllable ?? -1)) return;
		const target = prepared.acceptable.reduce((sum, tone) => sum + prepared.probabilities![tone - 1]!, 0);
		let other = 0;
		for (const tone of [1, 2, 3, 4, 5] as Tone[]) {
			if (prepared.acceptable.includes(tone)) continue;
			other = Math.max(other, prepared.probabilities[tone - 1]!);
		}
		rows.push({ target, other, correct: truth === (clip.base.syllables[index]?.surfaceTone ?? truth) });
	});
	const lines = [`${label}: ${rows.length} judged`];
	for (const otherBar of [0.6, 0.7, 0.8, 0.9, 0.95]) {
		const selected = rows.filter(row => row.other >= otherBar);
		lines.push(`  other>=${otherBar}: n=${selected.length} (${(selected.length / Math.max(1, rows.length) * 100).toFixed(1)}%)`);
	}
	for (const targetBar of [0.1, 0.05, 0.02, 0.01]) {
		const selected = rows.filter(row => row.target <= targetBar);
		lines.push(`  target<=${targetBar}: n=${selected.length} (${(selected.length / Math.max(1, rows.length) * 100).toFixed(1)}%)`);
	}
	return lines;
}


function probeToneConfusion(clips: PreparedClip[]): string[] {
	const matrix = Array.from({ length: 5 }, () => Array(5).fill(0) as number[]);
	let total = 0;
	for (const clip of clips) {
		const index = clip.feature.syllable ?? -1;
		const prepared = clip.tones[index];
		if (!prepared || prepared.weak || !prepared.probabilities) continue;
		const produced = clip.feature.producedTone ?? null;
		if (!produced) continue;
		let best = 0;
		for (let tone = 1; tone < 5; tone++) if (prepared.probabilities[tone]! > prepared.probabilities[best]!) best = tone;
		matrix[produced - 1]![best]!++;
		total++;
	}
	const lines = [`Probe target produced-tone classification: ${total} judged`];
	for (let tone = 0; tone < 5; tone++) {
		const row = matrix[tone]!;
		const support = row.reduce((sum, value) => sum + value, 0);
		lines.push(`  produced ${tone + 1}: ${row.join(" ").padStart(15)}  recall ${support ? ((row[tone]! / support) * 100).toFixed(1) : "0.0"}% (n=${support})`);
	}
	return lines;
}

function syllableConfusion(clips: PreparedClip[], label: string, source?: string): string[] {
	const matrix = Array.from({ length: 5 }, () => Array(5).fill(0) as number[]);
	let total = 0, abstained = 0;
	for (const clip of clips.filter(item => !source || item.feature.source === source)) clip.tones.forEach((prepared, index) => {
		const truth = clip.base.syllables[index]?.surfaceTone ?? null;
		if (!truth) return;
		if (prepared.weak || !prepared.probabilities) { abstained++; return; }
		let best = 0;
		for (let tone = 1; tone < 5; tone++) if (prepared.probabilities[tone]! > prepared.probabilities[best]!) best = tone;
		matrix[truth - 1]![best]!++;
		total++;
	});
	const lines = [`${label}: ${total} judged syllables, ${abstained} weak`];
	for (let tone = 0; tone < 5; tone++) {
		const row = matrix[tone]!;
		const support = row.reduce((sum, value) => sum + value, 0);
		const correct = row[tone]!;
		lines.push(`  true ${tone + 1}: ${row.join(" ").padStart(15)}  recall ${support ? ((correct / support) * 100).toFixed(1) : "0.0"}% (n=${support})`);
	}
	const correct = matrix.reduce((sum, row, index) => sum + row[index]!, 0);
	lines.push(`  accuracy ${(correct / Math.max(1, total) * 100).toFixed(2)}%`);
	return lines;
}

function trainingConfusion(fileDirectory: string, asset: ToneModelAsset): string[] {
	const files = fs.existsSync(fileDirectory) ? fs.readdirSync(fileDirectory).filter(name => /^features-.*\.jsonl$/.test(name)) : [];
	const confusion = Array.from({ length: 5 }, () => Array(5).fill(0) as number[]);
	let total = 0;
	for (const file of files) {
		for (const line of fs.readFileSync(path.join(fileDirectory, file), "utf8").split("\n")) {
			if (!line) continue;
			const row = JSON.parse(line) as { set: string; surface: Tone; features: number[] };
			if (row.set !== "test") continue;
			const prediction = predictTone(asset, row.features);
			if (!prediction) continue;
			confusion[row.surface - 1]![prediction.best - 1]!++;
			total++;
		}
	}
	if (!total) return [`No held-out natural rows found under ${fileDirectory}.`];
	const lines = [`Held-out natural syllables (speaker-disjoint test): ${total}`];
	for (let trueTone = 0; trueTone < 5; trueTone++) {
		const row = confusion[trueTone]!;
		const correct = row[trueTone]!;
		const support = row.reduce((sum, value) => sum + value, 0);
		lines.push(`  true ${trueTone + 1}: ${row.join(" ").padStart(15)}  recall ${support ? ((correct / support) * 100).toFixed(1) : "0.0"}% (n=${support})`);
	}
	const correct = confusion.reduce((sum, row, index) => sum + row[index]!, 0);
	lines.push(`  accuracy ${(correct / total * 100).toFixed(2)}%`);
	return lines;
}

function main(): void {
	const options = parseArgs(process.argv.slice(2));
	const asset = JSON.parse(fs.readFileSync(options.weights, "utf8")) as ToneModelAsset;
	if (!validateToneModel(asset)) throw new Error(`${options.weights} is not a valid tone-model asset`);
	if (asset.featureVersion !== TONE_MODEL_FEATURE_VERSION) throw new Error("feature version mismatch");
	const lexicon = SpeechLexicon.from(readCedict());
	const human = prepareClips(readFeatures(options.human, options.humanAudio), lexicon, asset);
	const probes = prepareClips(readFeatures(options.probes, options.probeAudio), lexicon, asset);
	if (!human.length || !probes.length) throw new Error(`missing cached features (human=${human.length}, probes=${probes.length})`);
	console.log(`cached clips: human ${human.length} (${human.filter(clip => clip.feature.split === "dev").length} dev), probes ${probes.length} (${probes.filter(clip => clip.feature.split === "dev").length} dev)`);

	const devHuman = human.filter(clip => clip.feature.split === "dev");
	const devProbes = probes.filter(clip => clip.feature.split === "dev");
	const found = options.fixed ? null : search(devHuman, devProbes, options.nativeMin, options.gate);
	const { short, long } = found ? found : asset.decision;
	// The aggressive short-bucket point catches more probes but fails native/gTTS lines. The shipped
	// asset uses the long gate for both buckets; `--conservative` reproduces that choice.
	const shippedShort = options.conservative ? long : short;
	asset.decision = { short: shippedShort, long };
	asset.mode = options.gate ? "gate" : "primary";
	const started = performance.now();
	const sample = devHuman.flatMap(clip => clip.tones).find(tone => tone.features)?.features;
	if (sample) for (let index = 0; index < 2000; index++) predictTone(asset, sample);
	const inferenceMs = sample ? (performance.now() - started) / 2000 : 0;
	for (const row of found?.report.slice(0, 6) ?? []) {
		const decision = row.bucket === "short" ? row.short : row.long;
		console.log(`  candidate ${row.bucket}: maxTarget=${decision.maxTarget} minOther=${decision.minBestOther} margin=${decision.minMargin} native=${(row.nativePass * 100).toFixed(1)}% catch=${(row.catch * 100).toFixed(1)}%`);
	}
	asset.metrics = {
		...(asset.metrics ?? {}),
		calibration: {
			devHuman: devHuman.length, devProbes: devProbes.length,
			short: shippedShort, long,
			inferenceMs: Math.round(inferenceMs * 1000) / 1000,
			nativePass: table(devHuman.map(clip => exactOutcome(clip, asset, -1))).pass / Math.max(1, devHuman.length),
			probeCatch: devProbes.filter(clip => {
				const result = exactOutcome(clip, asset, clip.feature.syllable ?? -1);
				return !result.targetTonePass && !result.targetToneUncertain;
			}).length / Math.max(1, devProbes.length),
		},
	};
	fs.mkdirSync(path.dirname(path.resolve(options.out)), { recursive: true });
	fs.writeFileSync(options.out, `${JSON.stringify(asset)}\n`);
	console.log(`wrote ${options.out} (${fs.statSync(options.out).size} bytes)`);
	console.log(`decision short=${JSON.stringify(shippedShort)} long=${JSON.stringify(long)} inference=${inferenceMs.toFixed(3)} ms/syllable`);

	const outcomes = (clips: PreparedClip[], split: "dev" | "test", probe: boolean) => clips
		.filter(clip => clip.feature.split === split)
		.map(clip => exactOutcome(clip, asset, probe ? clip.feature.syllable ?? -1 : -1));
	console.log("\nNative human clips");
	for (const split of ["dev", "test"] as const) {
		const selected = human.filter(clip => clip.feature.split === split);
		for (const bucket of ["all", "1-4", "5-6", "7-8"]) {
			const rows = selected.filter(clip => {
				const n = clip.base.syllables.length;
				return bucket === "all" || (n <= 4 ? "1-4" : n <= 6 ? "5-6" : "7-8") === bucket;
			});
			if (rows.length) console.log(line(`${split} ${bucket}`, table(rows.map(clip => exactOutcome(clip, asset, -1)))));
		}
	}
	console.log("\nHuman-voice tone swaps");
	for (const line of probeTable(probes, asset)) console.log(line);
	console.log("\n" + confidenceHistogram(human.filter(clip => clip.feature.split === "dev"), "Human dev confidence", false).join("\n"));
	console.log("\n" + confidenceHistogram(probes.filter(clip => clip.feature.split === "dev"), "Dev probe target confidence", true).join("\n"));
	console.log("\n" + probeToneConfusion(probes.filter(clip => clip.feature.split === "dev")).join("\n"));
	console.log("\n" + syllableConfusion(human.filter(clip => clip.feature.split === "dev"), "Human dev syllables").join("\n"));
	console.log("\n" + syllableConfusion(human.filter(clip => clip.feature.split === "dev"), "Human dev AISHELL syllables", "aishell3").join("\n"));
	console.log("\n" + syllableConfusion(human.filter(clip => clip.feature.split === "dev"), "Human dev Tatoeba syllables", "tatoeba").join("\n"));
	console.log("\n" + syllableConfusion(human.filter(clip => clip.feature.split === "test"), "Human test syllables").join("\n"));
	console.log("\n" + trainingConfusion(options.training, asset).join("\n"));
	if (options.report) {
		const json = {
			decision: { short: shippedShort, long },
			human: { dev: table(outcomes(human, "dev", false)), test: table(outcomes(human, "test", false)) },
			probes: { dev: table(outcomes(probes, "dev", true)), test: table(outcomes(probes, "test", true)) },
		};
		fs.writeFileSync(options.report, JSON.stringify(json, null, 1));
	}
}

main();
