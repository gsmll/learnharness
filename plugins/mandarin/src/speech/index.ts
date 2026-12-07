/** Backend registration for local pronunciation checking.
 *
 * Registers four call-bridge operations (`speech.status`, `speech.download`, `speech.cancel`,
 * `speech.check`, plus `speech.attempts` for the history list) and one agent tool for the practice and
 * teacher agents. The audio never leaves the machine: whisper.cpp runs locally on a 16 kHz mono WAV.
 */
import * as path from "node:path";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PluginAgentKind, PluginBackendContext } from "learnharness-plugin-api";
import type { TSchema } from "typebox";
import { trackPitch, type PitchRange } from "../pitch.ts";
import { splitPinyin } from "../pinyin.ts";
import { AttemptStore, type SpeechAttempt } from "./attempts.ts";
import { compareAcoustic } from "./acoustic.ts";
import { whisperGop } from "./gop.ts";
import { SpeechLexicon, type CedictEntryLike } from "./lexicon.ts";
import { estimateRange, phrasePitch, FALLBACK_RANGE } from "./pitch-fit.ts";
import { referenceContours, type ReferenceContours } from "./reference.ts";
import { scoreAttempt, type ScoreResult, type SpeechTarget } from "./score.ts";
import { segmentSyllables } from "./segment.ts";
import { Tts } from "../tts.ts";
import { encodeWav, normalizePeak, resampleLinear, decodeWav } from "./wav.ts";
import { DEFAULT_MODEL, WhisperCli, WhisperServer, type FetchLike, type TranscribeOptions, type WhisperExec, type WhisperModelSpec } from "./whisper.ts";
import { PhoneModel, PHONE_MODEL } from "./phone.ts";
import { loadToneModel, type ToneModelAsset } from "./tone-model.ts";

export interface RegisterSpeechOptions {
	dataDirectory: string;
	/** The plugin's CC-CEDICT accessor (`Datasets` implements this). Starter data is always used. */
	dictionary?: { cedict(): CedictEntryLike[] | null } | null;
	binary?: string;
	exec?: WhisperExec;
	fetchImpl?: FetchLike;
	tmpdir?: string;
	platform?: NodeJS.Platform;
	/** Override pinned models (tests). */
	models?: Record<string, WhisperModelSpec>;
	/** Synthesise the target for the shadowing contour. Default: macOS `say` with each installed voice. */
	synthesize?: (text: string, voice?: string) => Promise<Uint8Array | null>;
	referenceVoice?: string;
	referenceVoices?: string[];
	/** Set false to skip reference TTS (tests, non-macOS). */
	reference?: boolean;
	/** Set false to skip the constrained whisper pass used for segmental evidence. */
	gop?: boolean;
	/** Use a long-lived whisper-server instead of one CLI process per check. Default false: measured slower on M5. */
	server?: boolean;
	/** Set false to skip the local phoneme CTC model even when it is installed (tests, diagnosis). */
	phone?: boolean;
	/** Override the shipped learned tone model (tests); null disables it and keeps the old rules. */
	toneModel?: ToneModelAsset | null;
	/** Explicit asset path; default searches `assets/tone-model.json` and beside the source module. */
	toneModelPath?: string;
}

export interface SpeechCheckReply {
	attemptId: string;
	target: SpeechTarget;
	result: ScoreResult;
	meta: { model: string; latencyMs: number; audioSeconds: number; calibrated: boolean; voiced: boolean; acoustic?: boolean; reference?: boolean; gop?: boolean; phone?: boolean; toneModel?: boolean };
}

const MAX_BASE64 = 2_400_000; // ≈ 1.8 MB, far above 15 s of 16 kHz mono PCM
const AGENTS: PluginAgentKind[] = ["practice", "teacher"];

export const TOOL_PRONUNCIATION = "mandarin_check_pronunciation";

function objectInput(input: unknown, what = "input"): Record<string, unknown> {
	if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error(`Expected ${what} object`);
	return input as Record<string, unknown>;
}

function textInput(value: unknown, name: string, max: number): string {
	if (typeof value !== "string" || !value.trim()) throw new Error(`${name} is required`);
	if (value.length > max) throw new Error(`${name} is too long`);
	return value.trim();
}

function rangeInput(value: unknown): PitchRange | null {
	if (!value || typeof value !== "object") return null;
	const range = value as { lowHz?: unknown; highHz?: unknown };
	const lowHz = Number(range.lowHz), highHz = Number(range.highHz);
	if (!Number.isFinite(lowHz) || !Number.isFinite(highHz) || lowHz <= 40 || highHz > 1200 || highHz - lowHz < 30) return null;
	return { lowHz, highHz };
}

/** One-line-per-syllable summary used by the agent tool and the attempt history endpoint. */
export function describeAttempt(attempt: SpeechAttempt): string {
	const { target, result } = attempt;
	const lines = [
		`Pronunciation check — target ${target.hanzi}${target.pinyin ? ` (${target.pinyin})` : ""}, heard “${result.recognizedText || "(nothing)"}”${result.recognizedPinyin ? ` (${result.recognizedPinyin})` : ""}.`,
		`Overall ${result.score}/100, intelligibility ${result.intelligibility}/100${result.tone === null ? "" : `, tone ${result.tone}/100`}; confidence ${result.confidence}.`,
		`Sounds: ${result.soundsPass ? "all clear" : "needs work"}. Tones: ${result.tonesScored ? (result.tonesPass ? "all clear" : "needs work") : "not scored"}${result.pass ? " — pass." : ""}`,
		...result.syllables.map(syllable => {
			const sounds = syllable.soundsUncertain ? "? (couldn't judge)" : syllable.soundsOk ? "✓" : "✗";
			const parts = [
				`${syllable.character || syllable.target} ${syllable.surface}`,
				`initial ${syllable.initial.ok ? "✓" : `✗ (${syllable.initial.heard ?? "not heard"})`}`,
				`final ${syllable.final.ok ? "✓" : `✗ (${syllable.final.heard ?? "not heard"})`}`,
				`sounds ${sounds}`,
			];
			if (syllable.tone) parts.push(syllable.tone.uncertain ? "tone ? (couldn't judge)" : `tone ${syllable.tone.pass ? "✓" : `✗ ${syllable.tone.score}/100`}`);
			return `- ${parts.join(" · ")}`;
		}),
		...result.confidenceNotes.map(note => `Note: ${note}`),
		...(result.feedback.length ? [`Tips: ${result.feedback.join(" ")}`] : []),
	];
	return lines.join("\n");
}

export function registerSpeech(ctx: PluginBackendContext, options: RegisterSpeechOptions): () => void {
	const whisper = new WhisperCli({
		dataDirectory: options.dataDirectory,
		binary: options.binary,
		exec: options.exec,
		fetchImpl: options.fetchImpl,
		tmpdir: options.tmpdir,
		platform: options.platform,
		models: options.models,
	});
	const phone = new PhoneModel({
		dataDirectory: options.dataDirectory,
		assetsDirectory: path.join(ctx.directory ?? options.dataDirectory, "assets", "ort"),
		fetchImpl: options.fetchImpl,
	});
	const toneModel = options.toneModel !== undefined ? options.toneModel : loadToneModel(options.toneModelPath);
	const attempts = new AttemptStore(options.dataDirectory);
	let server: WhisperServer | null = null;
	let serverModel: string | null = null;
	const serverFor = (model: string): WhisperServer | null => {
		if (!options.server) return null;
		if (!server || serverModel !== model) {
			if (server) void server.stop();
			server = new WhisperServer({ dataDirectory: options.dataDirectory, model, platform: options.platform });
			serverModel = model;
		}
		return server;
	};
	let lexicon: SpeechLexicon | null = null;
	let lexiconEntries: readonly CedictEntryLike[] | null | undefined;
	const getLexicon = (): SpeechLexicon => {
		const entries = options.dictionary?.cedict() ?? null;
		if (!lexicon || entries !== lexiconEntries) { lexicon = SpeechLexicon.from(entries); lexiconEntries = entries; }
		return lexicon;
	};
	const referenceEnabled = options.reference !== false && (options.synthesize !== undefined || (options.platform ?? process.platform) === "darwin");
	const referenceCache = new Map<string, ReferenceContours[] | null>();
	const tts = new Tts(options.dataDirectory, { platform: options.platform });
	const synthesize = options.synthesize ?? (async (text: string, voice?: string) => {
		const spoken = await tts.speak({ text }, { voice: voice ?? options.referenceVoice ?? "Tingting", rate: 150 });
		return Buffer.from(spoken.base64, "base64");
	});
	let voiceList: Promise<string[]> | null = null;
	const referenceVoices = (): Promise<string[]> => {
		if (options.referenceVoices?.length) return Promise.resolve(options.referenceVoices);
		if (options.referenceVoice) return Promise.resolve([options.referenceVoice]);
		voiceList ??= tts.installedVoices().then(voices => voices.length ? voices : ["Tingting"]).catch(() => ["Tingting"]);
		return voiceList;
	};
	const referenceFor = async (text: string, count: number): Promise<ReferenceContours[] | null> => {
		const key = `${text}\u0000${count}`;
		if (referenceCache.has(key)) return referenceCache.get(key)!;
		const voices = await referenceVoices();
		const measured = await Promise.all(voices.map(async voice => {
			try {
				const wav = await synthesize(text, voice);
				return wav ? referenceContours(wav, count) : null;
			} catch { return null; }
		}));
		const references = measured.filter((item): item is ReferenceContours => item !== null);
		referenceCache.set(key, references.length ? references : null);
		return references.length ? references : null;
	};

	const check = async (input: unknown): Promise<SpeechCheckReply> => {
		const value = objectInput(input);
		const targetValue = objectInput(value.target, "target");
		const lexicon = getLexicon();
		const target: SpeechTarget = {
			hanzi: textInput(targetValue.hanzi, "target.hanzi", 80),
			pinyin: typeof targetValue.pinyin === "string" && targetValue.pinyin.trim() ? targetValue.pinyin.trim().slice(0, 240) : undefined,
		};
		const targetPinyin = target.pinyin ?? lexicon.readings(target.hanzi)?.join(" ") ?? "";
		const syllableCount = splitPinyin(targetPinyin).length;
		if (!target.pinyin && targetPinyin) target.pinyin = targetPinyin;
		if (typeof value.wav !== "string" || !value.wav) throw new Error("wav (base64) is required");
		if (value.wav.length > MAX_BASE64) throw new Error("The recording is too large. Keep it under 15 seconds.");
		const bytes = Buffer.from(value.wav, "base64");
		if (bytes.length < 400) throw new Error("The recording is empty or too short.");
		let decoded;
		try { decoded = decodeWav(bytes); } catch (error) { throw new Error(`Could not read the recording: ${(error as Error).message}`); }
		if (decoded.durationSeconds > 15.05) throw new Error(`The recording is ${decoded.durationSeconds.toFixed(1)} s long. Keep it under 15 seconds.`);
		if (decoded.durationSeconds < 0.25) throw new Error("The recording is too short — say the whole phrase.");
		const samples = normalizePeak(decoded.sampleRate === 16_000 ? decoded.samples : resampleLinear(decoded.samples, decoded.sampleRate, 16_000));
		const wav = encodeWav(samples, 16_000);
		const model = whisper.selected();
		if (!model) throw new Error("No speech model is installed. Open Say it and download one (about 550 MB).");
		const transcribe = async (prompt?: string) => {
			const instance = serverFor(model);
			if (instance?.binary()) {
				try { return await instance.transcribeWav(wav, prompt ? { prompt } : {}); }
				catch { /* fall back to a fresh CLI process */ }
			}
			return whisper.transcribeWav(wav, { model, ...(prompt ? { prompt } : {}) } as TranscribeOptions);
		};
		const referencePromise = referenceEnabled && syllableCount > 0 ? referenceFor(target.hanzi, syllableCount) : Promise.resolve(null);
		const recognition = await transcribe(typeof value.prompt === "string" && value.prompt.trim() ? value.prompt.trim().slice(0, 200) : undefined);
		const frames = trackPitch(samples, 16_000, { silenceRms: 0.008, hopSeconds: 0.01, windowSeconds: 0.04 });
		const calibrated = rangeInput(value.range);
		const range = calibrated ?? estimateRange(frames) ?? FALLBACK_RANGE;
		const contour = range ? phrasePitch(frames, range, 240) : null;
		const acoustic = syllableCount > 0 ? segmentSyllables(frames, syllableCount) : null;
		const normalizedRecognition = lexicon.normalize(recognition.text);
		const phoneEvidence = options.phone !== false && phone.isInstalled() && syllableCount > 0 && target.pinyin
			? await phone.evidence({ pinyin: splitPinyin(target.pinyin), samples }).catch(() => null)
			: null;
		const extraHeard = Math.max(0, lexicon.syllabify(normalizedRecognition).length - syllableCount);
		const references = await referencePromise;
		const measured = !phoneEvidence && references && acoustic
			? references.map(item => compareAcoustic(samples, acoustic.windows, item.samples, item.windows)?.scores ?? [])
			: [];
		const acousticScores = measured.length
			? Array.from({ length: syllableCount }, (_, index) => Math.max(...measured.map(scores => scores[index] ?? 0)))
			: null;
		let gop: { method: "whisper-constrained"; syllables: number[] } | null = null;
		if (!phoneEvidence && !acousticScores && options.gop !== false && syllableCount > 0) {
			const groups = lexicon.syllabify(target.hanzi).filter(item => item.pinyin).map(item => SpeechLexicon.hanziChars(item.chars));
			const gopGroups = groups.length === syllableCount
				? groups
				: SpeechLexicon.hanziChars(target.hanzi).length === syllableCount
					? SpeechLexicon.hanziChars(target.hanzi).map(char => [char])
					: null;
			if (gopGroups) {
				const constrained = await transcribe(target.hanzi);
				const measuredGop = whisperGop(recognition, constrained, gopGroups);
				gop = { method: measuredGop.method, syllables: measuredGop.syllables };
			}
		}
		const result = scoreAttempt({
			target,
			recognition: { text: lexicon.normalize(recognition.text), tokens: recognition.tokens },
			pitch: contour && range ? { levels: contour.levels, voiced: contour.voiced, energy: contour.energy, startSeconds: contour.startSeconds, endSeconds: contour.endSeconds, calibrated: !!calibrated } : null,
			syllabify: hanzi => lexicon.syllabify(hanzi),
			acoustic,
			references: references?.map(item => item.contours) ?? null,
			acousticScores,
			gop,
			phone: phoneEvidence,
			extraHeard,
			toneModel,
		});
		const saved = attempts.save({
			target, result, model,
			latencyMs: recognition.latencyMs,
			audioSeconds: decoded.durationSeconds,
		});
		return {
			attemptId: saved.id, target, result,
			meta: { model, latencyMs: recognition.latencyMs + (phoneEvidence?.latencyMs ?? 0), audioSeconds: Math.round(decoded.durationSeconds * 10) / 10, calibrated: !!calibrated, voiced: !!contour, acoustic: !!acoustic, reference: !!references, gop: !!gop, phone: !!phoneEvidence, toneModel: !!toneModel },
		};
	};

	const status = () => ({ ...whisper.status(), attempts: attempts.count, phone: phone.status(), server: { requested: options.server === true, running: server?.running ?? false } });

	const createTools = (): AgentTool<any>[] => [{
		name: TOOL_PRONUNCIATION,
		label: "Check Mandarin pronunciation",
		replay: "safe",
		description: "Review the learner's last pronunciation attempt (or a specific attempt id) against a target phrase: which syllables were understood, which initial/final was off, and what the pitch contour did. Use it only after the learner has recorded in the Say it panel; it does not record or score new audio.",
		parameters: {
			type: "object", additionalProperties: false, required: ["hanzi"],
			properties: {
				hanzi: { type: "string", minLength: 1, maxLength: 80, description: "The target phrase, simplified hanzi" },
				pinyin: { type: "string", maxLength: 240, description: "Tone-marked pinyin, if known" },
				attemptId: { type: "string", maxLength: 80, description: "Attempt id; omit for the most recent one" },
			},
		} as TSchema,
		async execute(_id: string, params: { hanzi: string; pinyin?: string; attemptId?: string }) {
			const attempt = params.attemptId ? attempts.get(params.attemptId) : attempts.last();
			const text = (body: string) => ({ content: [{ type: "text" as const, text: body }], details: {} });
			if (!attempt) return text("No pronunciation recording has been made yet. Ask the learner to use the Say it panel first, then call this tool again.");
			const mismatch = attempt.target.hanzi !== params.hanzi.trim()
				? `\nNote: the stored recording targets “${attempt.target.hanzi}”, not “${params.hanzi.trim()}”. The result below is for the recorded target.`
				: "";
			return text(describeAttempt(attempt) + mismatch);
		},
	}];

	const cleanups = [
		ctx.handle("speech.status", () => status()),
		ctx.handle("speech.download", async (input) => {
			const value = objectInput(input ?? {});
			const model = typeof value.model === "string" ? value.model : DEFAULT_MODEL;
			if (model === PHONE_MODEL.id) {
				await phone.download({ signal: ctx.signal, onProgress: progress => ctx.events.emit("speech-progress", progress) });
			} else {
				await whisper.download(model, { onProgress: progress => ctx.events.emit("speech-progress", progress) });
			}
			const reply = status();
			ctx.events.emit("speech-status", reply);
			return reply;
		}),
		ctx.handle("speech.cancel", () => { whisper.cancel(); phone.cancel(); return status(); }),
		ctx.handle("speech.check", input => check(input)),
		ctx.handle("speech.attempts", input => {
			const value = objectInput(input ?? {});
			const limit = typeof value.limit === "number" && Number.isFinite(value.limit) ? Math.max(1, Math.min(20, Math.round(value.limit))) : 5;
			return attempts.list(limit);
		}),
		ctx.registerTools({ agents: AGENTS, create: () => createTools() }),
	];
	return () => {
		whisper.cancel();
		phone.cancel();
		if (server) void server.stop();
		for (const cleanup of cleanups) cleanup();
	};
}
