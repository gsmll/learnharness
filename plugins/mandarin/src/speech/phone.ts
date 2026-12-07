/** Speaker-independent segmental evidence from a local Mandarin phoneme CTC model.
 *
 * The model is a 16-layer wav2vec2 CTC over 33 broad IPA phones (Apache-2.0, 254 MB), trained on
 * AISHELL, Common Voice, FLEURS and THCHS. It has no tone labels: tone stays in the pitch path. It is
 * run with onnxruntime-web's WASM backend, so the plugin keeps its single-directory install and needs no
 * native addon. The model is downloaded only on an explicit user action, with the exact byte length and
 * SHA-256 pinned here.
 *
 * Scoring is a CTC likelihood ratio: the target phone sequence is compared with minimal-pair sequences
 * (a different initial or final) under the same acoustic model and the same audio. The margin is in
 * nats per frame; positive means the target sequence explains the audio better than every competitor.
 */
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as ort from "onnxruntime-web";
import { parseSyllable, stripTone } from "../pinyin.ts";
import type { FetchLike } from "./whisper.ts";

export interface PhoneModelSpec {
	id: string;
	label: string;
	url: string;
	bytes: number;
	approxMb: number;
	sha256: string;
	license: string;
}

export const PHONE_MODEL: PhoneModelSpec = {
	id: "ipa-mandarin",
	label: "Mandarin phoneme CTC",
	url: "https://huggingface.co/oblivius/vrc-we-voice-zh/resolve/main/model.onnx",
	bytes: 253_673_768,
	approxMb: 242,
	sha256: "27d7e0ebb2a4aa3ab2bb91add059c69ca091cc79dea568c1cedc351f83ddec19",
	license: "Apache-2.0",
};

export interface PhoneProgress { model: string; received: number; total: number; percent: number }

export interface PhoneStatus {
	id: string;
	label: string;
	installed: boolean;
	bytes: number | null;
	approxMb: number;
	license: string;
	download: PhoneProgress | null;
}

/** The 33 phone labels of vrc-we-voice-zh. Token 0 is the CTC blank. */
export const IPA_TOKENS = [
	"<pad>", "a", "e", "f", "i", "j", "k", "l", "m", "n", "o", "p", "pf", "s", "t", "ts",
	"tɕ", "tʂ", "u", "w", "x", "y", "ŋ", "ɕ", "ə", "ɚ", "ɛ", "ɤ", "ɥ", "ɹ", "ʂ", "ʊ", "ʐ",
] as const;
const IPA_ID = new Map<string, number>(IPA_TOKENS.map((token, index) => [token, index]));

const INITIAL_IPA: Record<string, string> = {
	b: "p", p: "p", m: "m", f: "f", d: "t", t: "t", n: "n", l: "l",
	g: "k", k: "k", h: "x", j: "tɕ", q: "tɕ", x: "ɕ",
	zh: "tʂ", ch: "tʂ", sh: "ʂ", r: "ʐ", z: "ts", c: "ts", s: "s",
};

const FINAL_IPA: Record<string, readonly string[]> = {
	a: ["a"], o: ["o"], e: ["ɤ"], ai: ["a", "i"], ei: ["e", "i"], ao: ["a", "u"], ou: ["o", "u"],
	an: ["a", "n"], en: ["ə", "n"], ang: ["a", "ŋ"], eng: ["ə", "ŋ"], ong: ["ʊ", "ŋ"], er: ["ɚ"],
	i: ["i"], ia: ["j", "a"], ie: ["j", "ɛ"], iao: ["j", "a", "u"], iu: ["j", "o", "u"],
	ian: ["j", "ɛ", "n"], in: ["i", "n"], iang: ["j", "a", "ŋ"], ing: ["i", "ŋ"], iong: ["j", "ʊ", "ŋ"],
	u: ["u"], ua: ["w", "a"], uo: ["w", "o"], uai: ["w", "a", "i"], ui: ["w", "e", "i"],
	uan: ["w", "a", "n"], un: ["w", "ə", "n"], uang: ["w", "a", "ŋ"], ueng: ["w", "ə", "ŋ"],
	ü: ["y"], üe: ["ɥ", "ɛ"], üan: ["ɥ", "ɛ", "n"], ün: ["y", "n"],
};

/** Alternatives a learner is likely to substitute, expressed in pinyin. */
const INITIAL_COMPETITORS: Record<string, readonly string[]> = {
	zh: ["z", "ch", "j"], ch: ["c", "zh", "q"], sh: ["s", "x", "zh"], r: ["l", "zh"],
	z: ["zh", "j", "c"], c: ["ch", "q", "z"], s: ["sh", "x", "c"],
	j: ["z", "zh", "q"], q: ["c", "ch", "j"], x: ["s", "sh", "q"],
	n: ["l", "m"], l: ["n", "r"], m: ["n"], f: ["h"], h: ["f"],
	b: ["p"], p: ["b"], d: ["t"], t: ["d"], g: ["k"], k: ["g"],
};

const FINAL_COMPETITORS: Record<string, readonly string[]> = {
	a: ["ai", "an", "ang"], ai: ["ei", "a"], ei: ["ai", "e"], ao: ["ou", "a"], ou: ["ao", "o"],
	an: ["ang", "en"], ang: ["an", "eng"], en: ["eng", "an"], eng: ["en", "ang"],
	i: ["ü", "ie", "in"], ia: ["ie", "a"], ie: ["üe", "ia"], iao: ["iu", "ao"], iu: ["ou", "iao"],
	ian: ["iang", "ie", "in"], in: ["ing", "ian"], iang: ["ian", "ing"], ing: ["in", "eng"],
	u: ["ü", "ou", "uo"], ua: ["uo", "a"], uo: ["o", "ua"], uai: ["ui", "ai"], ui: ["ei", "uai"],
	uan: ["uang", "un"], un: ["ün", "uan"], uang: ["uan", "ang"], ü: ["u", "i"], üe: ["ie", "ü"],
	üan: ["uan", "üe"], ün: ["un", "ü"], er: ["e"], ong: ["eng", "ueng"], iong: ["ing", "ong"],
};

export interface IpaSyllable {
	/** Pinyin as written. */
	syllable: string;
	initial: string | null;
	/** Standard final with the `r` suffix kept for erhua. */
	final: string;
	/** Initial phone plus final phones. */
	phones: string[];
	initialPhones: string[];
	finalPhones: string[];
}

/** Pinyin syllable to the model's broad IPA phone sequence. Tone is intentionally ignored. */
export function ipaSyllable(syllable: string): IpaSyllable {
	const { base } = stripTone(syllable.normalize("NFC"));
	const parsed = parseSyllable(syllable);
	const initial = parsed?.initial || null;
	let final = parsed?.final ?? "";
	if (parsed && (base.startsWith("y") || base.startsWith("w"))) {
		// `parseSyllable` already expands y/w to the standard final.
		final = parsed.final;
	}
	let erhua = false;
	if (final.length > 1 && final.endsWith("r") && !final.endsWith("er")) {
		erhua = true;
		final = final.slice(0, -1);
	}
	const apical = !!initial && /^(zh|ch|sh|r|z|c|s)$/.test(initial) && final === "i";
	const finalPhones = apical
		? [/^(zh|ch|sh|r)$/.test(initial!) ? "ʐ" : "ɹ"]
		: [...(FINAL_IPA[final] ?? (final ? [final] : []))];
	if (erhua) finalPhones.push("ɚ");
	const initialPhones = initial ? [INITIAL_IPA[initial]!] : [];
	return { syllable, initial, final: final + (erhua ? "r" : ""), phones: [...initialPhones, ...finalPhones], initialPhones, finalPhones };
}

const mean = (values: number[]): number => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const NEG = -1e30;
const logAdd = (a: number, b: number): number => (a === NEG ? b : b === NEG ? a : Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b))));

/** CTC forward score (log-likelihood) for one label sequence, without an explicit blank token. */
export function ctcLogLikelihood(logp: Float32Array, frames: number, classes: number, labels: readonly number[]): number {
	if (!labels.length || frames === 0) return NEG;
	const states = labels.length * 2 + 1;
	let previous = new Float64Array(states).fill(NEG);
	previous[0] = logp[0]!;
	previous[1] = logp[labels[0]!]!;
	for (let frame = 1; frame < frames; frame++) {
		const current = new Float64Array(states).fill(NEG);
		const row = frame * classes;
		for (let state = 0; state < states; state++) {
			const label = state & 1 ? labels[(state - 1) >> 1]! : 0;
			let best = previous[state]!;
			if (state > 0) best = logAdd(best, previous[state - 1]!);
			if (state >= 2 && (state & 1) === 1 && labels[(state - 1) >> 1] !== labels[(state >> 1) - 1]) {
				best = logAdd(best, previous[state - 2]!);
			}
			if (best !== NEG) current[state] = best + logp[row + label]!;
		}
		previous = current;
	}
	return logAdd(previous[states - 1]!, states > 1 ? previous[states - 2]! : NEG);
}

export interface PhoneSyllableEvidence {
	syllable: string;
	initial: number | null;
	final: number | null;
	all: number | null;
	initialBest: string | null;
	finalBest: string | null;
}

export interface PhoneEvidence {
	/** Positive = the target sequence explains the audio better than every competitor. */
	syllables: PhoneSyllableEvidence[];
	frames: number;
	classes: number;
	latencyMs: number;
}

export interface PhoneScoreOptions { pinyin: readonly string[]; samples: Float32Array; sampleRate?: number }

export class PhoneModel {
	private readonly options: { dataDirectory: string; assetsDirectory: string; fetchImpl?: FetchLike; spec?: PhoneModelSpec };
	private session: ort.InferenceSession | null = null;
	private downloadState: { controller: AbortController; progress: PhoneProgress } | null = null;
	private readonly spec: PhoneModelSpec;

	constructor(options: { dataDirectory: string; assetsDirectory: string; fetchImpl?: FetchLike; spec?: PhoneModelSpec }) {
		this.options = options;
		this.spec = options.spec ?? PHONE_MODEL;
	}

	get modelPath(): string { return path.join(this.options.dataDirectory, "models", `${this.spec.id}.onnx`); }

	isInstalled(): boolean {
		try { return fs.statSync(this.modelPath).size === this.spec.bytes; } catch { return false; }
	}

	status(): PhoneStatus {
		let bytes: number | null = null;
		try { bytes = fs.statSync(this.modelPath).size; } catch { /* not installed */ }
		return {
			id: this.spec.id, label: this.spec.label, installed: bytes === this.spec.bytes,
			bytes, approxMb: this.spec.approxMb, license: this.spec.license,
			download: this.downloadState?.progress ?? null,
		};
	}

	async download(options: { signal?: AbortSignal; onProgress?: (progress: PhoneProgress) => void } = {}): Promise<PhoneStatus> {
		if (this.downloadState) throw new Error("A phone-model download is already running.");
		if (this.isInstalled()) return this.status();
		const controller = new AbortController();
		const abort = () => controller.abort();
		options.signal?.addEventListener("abort", abort, { once: true });
		const progress: PhoneProgress = { model: this.spec.id, received: 0, total: this.spec.bytes, percent: 0 };
		this.downloadState = { controller, progress };
		fs.mkdirSync(path.dirname(this.modelPath), { recursive: true });
		const part = `${this.modelPath}.${randomBytes(6).toString("hex")}.part`;
		const hash = createHash("sha256");
		try {
			const fetchImpl = this.options.fetchImpl ?? (fetch as FetchLike);
			const response = await fetchImpl(this.spec.url, { signal: controller.signal });
			if (!response.ok || !response.body) throw new Error(`Phone model download failed (HTTP ${response.status}).`);
			const reader = response.body.getReader();
			const handle = fs.openSync(part, "w", 0o600);
			try {
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					if (!value?.length) continue;
					progress.received += value.length;
					if (progress.received > this.spec.bytes) throw new Error("The phone model is larger than its pinned size; refusing it.");
					progress.percent = Math.min(100, Math.round((progress.received / this.spec.bytes) * 100));
					hash.update(value);
					fs.writeSync(handle, value);
					options.onProgress?.({ ...progress });
				}
			} finally {
				fs.closeSync(handle);
			}
			if (progress.received !== this.spec.bytes) throw new Error(`The phone model is ${progress.received} bytes, expected ${this.spec.bytes}.`);
			if (hash.digest("hex") !== this.spec.sha256) throw new Error("The phone model failed its integrity check (SHA-256 mismatch).");
			fs.renameSync(part, this.modelPath);
			return this.status();
		} finally {
			try { fs.rmSync(part, { force: true }); } catch { /* already renamed or never created */ }
			this.downloadState = null;
			options.signal?.removeEventListener("abort", abort);
		}
	}

	cancel(): void { this.downloadState?.controller.abort(); }

	private async ensure(): Promise<void> {
		if (this.session) return;
		if (!this.isInstalled()) throw new Error("The phoneme model is not downloaded yet. Download it in Say it (about 242 MB).");
		ort.env.wasm.wasmPaths = `${this.options.assetsDirectory.replace(/[\\/]+$/, "")}/`;
		ort.env.wasm.numThreads = 1;
		const created = await ort.InferenceSession.create(this.modelPath, {
			executionProviders: ["wasm"],
			graphOptimizationLevel: "all",
			logSeverityLevel: 3,
		});
		this.session = created;
	}

	/** Run the acoustic model once and return per-frame log posteriors. */
	async logPosteriors(samples: Float32Array): Promise<{ logp: Float32Array; frames: number; classes: number }> {
		await this.ensure();
		const session = this.session!;
		let meanValue = 0;
		for (let i = 0; i < samples.length; i++) meanValue += samples[i]!;
		meanValue /= Math.max(1, samples.length);
		let square = 0;
		for (let i = 0; i < samples.length; i++) square += (samples[i]! - meanValue) ** 2;
		const deviation = Math.sqrt(square / Math.max(1, samples.length)) || 1;
		const input = Float32Array.from(samples, value => (value - meanValue) / deviation);
		const tensor = new ort.Tensor("float32", input, [1, input.length]);
		const output = await session.run({ [session.inputNames[0]!]: tensor });
		const logits = output[session.outputNames[0]!]!;
		const frames = Number(logits.dims[1] ?? 0);
		const classes = Number(logits.dims[2] ?? 0);
		const data = logits.data as Float32Array;
		const logp = new Float32Array(frames * classes);
		for (let frame = 0; frame < frames; frame++) {
			let max = -Infinity;
			for (let c = 0; c < classes; c++) max = Math.max(max, data[frame * classes + c]!);
			let sum = 0;
			for (let c = 0; c < classes; c++) sum += Math.exp(data[frame * classes + c]! - max);
			const normaliser = max + Math.log(sum);
			for (let c = 0; c < classes; c++) logp[frame * classes + c] = data[frame * classes + c]! - normaliser;
		}
		return { logp, frames, classes };
	}

	/** Per-syllable CTC likelihood margins against minimal-pair competitors. */
	async evidence(options: PhoneScoreOptions): Promise<PhoneEvidence | null> {
		const started = performance.now();
		const syllables = options.pinyin.map(ipaSyllable);
		if (!syllables.length) return null;
		const { logp, frames, classes } = await this.logPosteriors(options.samples);
		const labels = syllables.flatMap(item => item.phones.map(phone => IPA_ID.get(phone)!)).filter(value => value !== undefined);
		if (!labels.length) return null;
		const target = ctcLogLikelihood(logp, frames, classes, labels) / Math.max(1, frames);
		let cursor = 0;
		const result: PhoneSyllableEvidence[] = [];
		for (const syllable of syllables) {
			const ownCount = syllable.phones.length;
			const ownLabels = syllable.phones.map(phone => IPA_ID.get(phone)!).filter(value => value !== undefined);
			const before = labels.slice(0, cursor);
			const after = labels.slice(cursor + ownCount);
			let initialBest: string | null = null, finalBest: string | null = null;
			let initialMargin: number | null = null, finalMargin: number | null = null;
			const consider = (phones: string[], name: string, kind: "initial" | "final") => {
				const ids = phones.map(phone => IPA_ID.get(phone)!).filter(value => value !== undefined);
				if (!ids.length || ids.join(",") === ownLabels.join(",")) return;
				const score = ctcLogLikelihood(logp, frames, classes, [...before, ...ids, ...after]) / Math.max(1, frames);
				const margin = target - score;
				if (kind === "initial" && (initialMargin === null || margin < initialMargin)) { initialMargin = margin; initialBest = name; }
				if (kind === "final" && (finalMargin === null || margin < finalMargin)) { finalMargin = margin; finalBest = name; }
			};
			if (syllable.initial) {
				for (const alternative of INITIAL_COMPETITORS[syllable.initial] ?? []) {
					const phones = [INITIAL_IPA[alternative]!, ...syllable.finalPhones];
					consider(phones, alternative, "initial");
				}
			}
			for (const alternative of FINAL_COMPETITORS[syllable.final.replace(/r$/, "")] ?? []) {
				const finalPhones = FINAL_IPA[alternative] ?? [alternative];
				consider([...syllable.initialPhones, ...finalPhones], alternative, "final");
			}
			const all = initialMargin === null ? finalMargin : finalMargin === null ? initialMargin : Math.max(initialMargin, finalMargin);
			result.push({ syllable: syllable.syllable, initial: initialMargin, final: finalMargin, all, initialBest, finalBest });
			cursor += ownCount;
		}
		return { syllables: result, frames, classes, latencyMs: Math.round(performance.now() - started) };
	}
}

/** Map a nats-per-frame margin to a 0–100 display score. 0 → 50, +0.16 → 82, −0.16 → 18. */
export function phoneMarginScore(margin: number | null): number | null {
	if (margin === null || !Number.isFinite(margin)) return null;
	return Math.round(100 / (1 + Math.exp(-margin / 0.16)));
}

/** The mean margin over the initial and final of one syllable, for display. */
export function phoneSyllableScore(evidence: PhoneSyllableEvidence): number | null {
	const parts = [evidence.initial, evidence.final].filter((value): value is number => value !== null && Number.isFinite(value));
	return parts.length ? phoneMarginScore(parts.reduce((sum, value) => sum + value, 0) / parts.length) : null;
}
