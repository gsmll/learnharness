/** Local speech recognition through `whisper-cli` (whisper.cpp) plus explicit, verified model downloads.
 *
 * Nothing leaves the machine: the backend writes a short 16 kHz mono WAV to a private temp directory,
 * runs whisper.cpp with `execFile` (never a shell), parses its JSON-full output, and deletes the temp
 * files. Models are never downloaded implicitly; the user presses a button, and the download is checked
 * against a pinned byte size and SHA-256 before it is installed.
 */
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { performance } from "node:perf_hooks";
import { promisify } from "node:util";
import { normalizeHanzi } from "./hanzi.ts";
import type { AsrText, AsrToken } from "./score.ts";
import { decodeWav } from "./wav.ts";

export interface WhisperModelSpec {
	id: string;
	label: string;
	/** Pinned Hugging Face URL (ggerganov/whisper.cpp). */
	url: string;
	bytes: number;
	sha256: string;
	/** Rounded download size for the UI. */
	approxMb: number;
	recommended?: boolean;
}

export const WHISPER_MODELS: Record<string, WhisperModelSpec> = {
	"large-v3-turbo-q5_0": {
		id: "large-v3-turbo-q5_0",
		label: "Large v3 Turbo (Q5_0)",
		url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin",
		bytes: 574_041_195,
		sha256: "394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2",
		approxMb: 547,
		recommended: true,
	},
	"medium-q5_0": {
		id: "medium-q5_0",
		label: "Medium (Q5_0)",
		url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium-q5_0.bin",
		bytes: 539_212_467,
		sha256: "19fea4b380c3a618ec4723c3eef2eb785ffba0d0538cf43f8f235e7b3b34220f",
		approxMb: 514,
	},
	"small-q5_1": {
		id: "small-q5_1",
		label: "Small (Q5_1)",
		url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin",
		bytes: 190_085_487,
		sha256: "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb",
		approxMb: 181,
	},
};

/** Best first. The turbo model is the default; the smaller ones are fallbacks and benchmark baselines. */
export const MODEL_ORDER = ["large-v3-turbo-q5_0", "medium-q5_0", "small-q5_1"] as const;
export const DEFAULT_MODEL = "large-v3-turbo-q5_0";
export type WhisperModelId = (typeof MODEL_ORDER)[number];

export const MAX_AUDIO_SECONDS = 15;
const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

export type WhisperExec = (file: string, args: string[], options?: { timeout?: number; maxBuffer?: number; signal?: AbortSignal }) => Promise<{ stdout: string; stderr?: string }>;
export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;

const execFileAsync = promisify(execFile);
const defaultExec: WhisperExec = async (file, args, options) => {
	const result = await execFileAsync(file, args, { timeout: options?.timeout, maxBuffer: options?.maxBuffer ?? MAX_OUTPUT_BYTES, signal: options?.signal });
	return { stdout: String(result.stdout), stderr: String(result.stderr) };
};

export class SpeechModelError extends Error {}

export interface ModelStatus {
	id: string;
	label: string;
	approxMb: number;
	recommended: boolean;
	installed: boolean;
	bytes: number | null;
	path: string;
}

export interface DownloadProgress { model: string; received: number; total: number; percent: number }

export interface WhisperStatus {
	/** whisper-cli path, or null when it is not installed. */
	binary: string | null;
	available: boolean;
	models: ModelStatus[];
	selected: string | null;
	platform: string;
	download: DownloadProgress | null;
}

export interface TranscribeOptions {
	model?: string;
	/** Bias the decoder. Off by default: a prompt containing the target hides real errors. */
	prompt?: string;
	timeoutMs?: number;
	threads?: number;
	signal?: AbortSignal;
}

export interface WhisperResult extends AsrText {
	/** Raw whisper text before traditional→simplified normalisation. */
	rawText: string;
	segments: { text: string; fromMs: number; toMs: number; tokens: AsrToken[] }[];
	tokens: AsrToken[];
	durationSeconds: number;
	model: string;
	latencyMs: number;
	prompt: string | null;
}

export interface WhisperOptions {
	dataDirectory: string;
	exec?: WhisperExec;
	fetchImpl?: FetchLike;
	binary?: string;
	tmpdir?: string;
	platform?: NodeJS.Platform;
	/** Override model specs (tests use a tiny fixture). */
	models?: Record<string, WhisperModelSpec>;
	now?: () => Date;
}

const CANDIDATE_BINARIES = ["/opt/homebrew/bin/whisper-cli", "/usr/local/bin/whisper-cli", "/usr/bin/whisper-cli"];

/** Scan whisper.cpp's JSON-full output into the flat shape the scorer uses. */
export function parseWhisperJson(raw: string): { rawText: string; text: string; segments: WhisperResult["segments"]; tokens: AsrToken[] } {
	let parsed: unknown;
	try { parsed = JSON.parse(raw); } catch { throw new SpeechModelError("whisper-cli wrote invalid JSON."); }
	const root = parsed as { transcription?: unknown[] };
	if (!Array.isArray(root.transcription)) throw new SpeechModelError("whisper-cli JSON has no transcription.");
	const segments: WhisperResult["segments"] = [];
	const tokens: AsrToken[] = [];
	for (const item of root.transcription) {
		const segment = item as {
			text?: unknown; offsets?: { from?: unknown; to?: unknown };
			tokens?: { text?: unknown; p?: unknown; offsets?: { from?: unknown; to?: unknown } }[];
		};
		const text = typeof segment.text === "string" ? segment.text.trim() : "";
		const fromMs = Number(segment.offsets?.from ?? 0), toMs = Number(segment.offsets?.to ?? 0);
		const segmentTokens: AsrToken[] = [];
		for (const token of segment.tokens ?? []) {
			const tokenText = typeof token.text === "string" ? token.text : "";
			if (!tokenText || /^\[_.*\]$/.test(tokenText)) continue;
			const entry: AsrToken = {
				text: tokenText,
				probability: typeof token.p === "number" ? token.p : undefined,
				fromMs: Number(token.offsets?.from ?? 0),
				toMs: Number(token.offsets?.to ?? 0),
			};
			segmentTokens.push(entry);
			tokens.push(entry);
		}
		segments.push({ text, fromMs, toMs, tokens: segmentTokens });
	}
	const rawText = segments.map(segment => segment.text).join(" ").replace(/\s+/g, " ").trim();
	const text = normalizeHanzi(rawText).replace(/\s+/g, " ").trim();
	return { rawText, text, segments, tokens };
}

export class WhisperCli {
	readonly modelsDirectory: string;
	private readonly models: Record<string, WhisperModelSpec>;
	private downloadState: { controller: AbortController; progress: DownloadProgress } | null = null;
	private readonly options: WhisperOptions;

	constructor(options: WhisperOptions) {
		this.options = options;
		this.modelsDirectory = path.join(options.dataDirectory, "models");
		this.models = options.models ?? WHISPER_MODELS;
	}

	get specs(): Record<string, WhisperModelSpec> { return this.models; }
	get executing(): boolean { return (this.options.platform ?? process.platform) === "darwin" || !!this.options.exec; }

	/** `whisper-cli` is a separate install (Homebrew). Status never runs it. */
	binary(): string | null {
		if (this.options.binary !== undefined) {
			try { return fs.existsSync(this.options.binary) ? this.options.binary : null; } catch { return null; }
		}
		const candidates = process.env.WHISPER_CLI ? [process.env.WHISPER_CLI, ...CANDIDATE_BINARIES] : CANDIDATE_BINARIES;
		return candidates.find(candidate => { try { return fs.existsSync(candidate); } catch { return false; } }) ?? null;
	}

	modelPath(id: string): string { return path.join(this.modelsDirectory, `ggml-${id}.bin`); }

	isInstalled(id: string): boolean {
		const spec = this.models[id];
		if (!spec) return false;
		try { return fs.statSync(this.modelPath(id)).size === spec.bytes; } catch { return false; }
	}

	selected(): string | null {
		return MODEL_ORDER.find(id => this.models[id] && this.isInstalled(id)) ?? Object.keys(this.models).find(id => this.isInstalled(id)) ?? null;
	}

	status(): WhisperStatus {
		const binary = this.binary();
		const models: ModelStatus[] = Object.values(this.models).map(spec => {
			let bytes: number | null = null;
			try { bytes = fs.statSync(this.modelPath(spec.id)).size; } catch { /* not installed */ }
			return { id: spec.id, label: spec.label, approxMb: spec.approxMb, recommended: spec.recommended === true, installed: bytes === spec.bytes, bytes, path: this.modelPath(spec.id) };
		});
		return {
			binary, available: !!binary && models.some(model => model.installed),
			models, selected: this.selected(), platform: this.options.platform ?? process.platform,
			download: this.downloadState?.progress ?? null,
		};
	}

	/** Explicit download. Verifies size and SHA-256 while streaming; never leaves a partial file behind. */
	async download(id: string, options: { signal?: AbortSignal; onProgress?: (progress: DownloadProgress) => void } = {}): Promise<ModelStatus> {
		const spec = this.models[id];
		if (!spec) throw new SpeechModelError(`Unknown speech model: ${id}`);
		if (this.downloadState) throw new SpeechModelError("A speech model download is already running.");
		if (this.isInstalled(id)) return this.status().models.find(model => model.id === id)!;
		const controller = new AbortController();
		const abort = () => controller.abort();
		options.signal?.addEventListener("abort", abort, { once: true });
		const progress: DownloadProgress = { model: id, received: 0, total: spec.bytes, percent: 0 };
		this.downloadState = { controller, progress };
		fs.mkdirSync(this.modelsDirectory, { recursive: true });
		const target = this.modelPath(id);
		const part = `${target}.${randomBytes(6).toString("hex")}.part`;
		const hash = createHash("sha256");
		try {
			const fetchImpl = this.options.fetchImpl ?? (fetch as FetchLike);
			const response = await fetchImpl(spec.url, { signal: controller.signal });
			if (!response.ok || !response.body) throw new SpeechModelError(`Download failed (HTTP ${response.status}).`);
			const reader = response.body.getReader();
			const handle = fs.openSync(part, "w", 0o600);
			try {
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					if (!value?.length) continue;
					progress.received += value.length;
					if (progress.received > spec.bytes) throw new SpeechModelError("The downloaded model is larger than its pinned size; refusing it.");
					progress.percent = Math.min(100, Math.round((progress.received / spec.bytes) * 100));
					hash.update(value);
					fs.writeSync(handle, value);
					options.onProgress?.({ ...progress });
				}
			} finally {
				fs.closeSync(handle);
			}
			if (progress.received !== spec.bytes) throw new SpeechModelError(`The downloaded model is ${progress.received} bytes, expected ${spec.bytes}.`);
			const digest = hash.digest("hex");
			if (digest !== spec.sha256) throw new SpeechModelError("The downloaded model failed its integrity check (SHA-256 mismatch).");
			fs.renameSync(part, target);
			return this.status().models.find(model => model.id === id)!;
		} finally {
			options.signal?.removeEventListener("abort", abort);
			fs.rmSync(part, { force: true });
			this.downloadState = null;
		}
	}

	/** Cancel the running download, if any. The partial file is removed by `download`'s finally block. */
	cancel(): void { this.downloadState?.controller.abort(); }

	/** Write the clip to a private temp file, transcribe, and always remove it. */
	async transcribeWav(bytes: Uint8Array, options: TranscribeOptions = {}): Promise<WhisperResult> {
		const directory = fs.mkdtempSync(path.join(this.options.tmpdir ?? os.tmpdir(), "lh-whisper-wav-"));
		const file = path.join(directory, "clip.wav");
		try {
			fs.writeFileSync(file, bytes, { mode: 0o600 });
			return await this.transcribeFile(file, options);
		} finally {
			fs.rmSync(directory, { recursive: true, force: true });
		}
	}

	async transcribeFile(wavPath: string, options: TranscribeOptions = {}): Promise<WhisperResult> {
		const binary = this.binary();
		if (!binary) throw new SpeechModelError("whisper-cli is not installed. Install whisper.cpp (for example `brew install whisper-cpp`).");
		const id = options.model ?? DEFAULT_MODEL;
		const spec = this.models[id];
		if (!spec) throw new SpeechModelError(`Unknown speech model: ${id}`);
		if (!this.isInstalled(id)) throw new SpeechModelError(`The speech model “${spec.label}” is not downloaded yet.`);
		const decoded = decodeWav(fs.readFileSync(wavPath));
		if (decoded.durationSeconds > MAX_AUDIO_SECONDS + 0.05) throw new SpeechModelError(`Recording is too long (${decoded.durationSeconds.toFixed(1)} s). Say one short phrase, up to ${MAX_AUDIO_SECONDS} seconds.`);
		if (decoded.durationSeconds < 0.2) throw new SpeechModelError("The recording is too short.");
		const temp = fs.mkdtempSync(path.join(this.options.tmpdir ?? os.tmpdir(), "lh-whisper-"));
		const output = path.join(temp, "out");
		try {
			// -nt disables timestamp tokens. With Chinese, timestamp tokens can perturb the decoder enough to
			// change a final consonant (地铁站 → 地铁刃); the JSON still carries offsets and probabilities.
			const args = ["-m", this.modelPath(id), "-f", wavPath, "-l", "zh", "-ojf", "-nt", "-of", output, "-np"];
			if (options.prompt) args.push("--prompt", options.prompt);
			if (options.threads) args.push("-t", String(options.threads));
			const started = performance.now();
			try {
				await (this.options.exec ?? defaultExec)(binary, args, { timeout: options.timeoutMs ?? 60_000, maxBuffer: MAX_OUTPUT_BYTES, signal: options.signal });
			} catch (error) {
				const failed = error as NodeJS.ErrnoException & { killed?: boolean; signal?: string };
				if (failed.killed || failed.signal) throw new SpeechModelError(`whisper-cli timed out after ${Math.round((options.timeoutMs ?? 60_000) / 1000)} s.`);
				if (failed.code === "ENOENT") throw new SpeechModelError("whisper-cli could not be started.");
				throw new SpeechModelError(`whisper-cli failed: ${failed.message}`);
			}
			const jsonPath = `${output}.json`;
			let raw: string;
			try { raw = fs.readFileSync(jsonPath, "utf8"); } catch { throw new SpeechModelError("whisper-cli did not produce a JSON result."); }
			const parsed = parseWhisperJson(raw);
			return { ...parsed, durationSeconds: decoded.durationSeconds, model: id, latencyMs: Math.round(performance.now() - started), prompt: options.prompt ?? null };
		} finally {
			fs.rmSync(temp, { recursive: true, force: true });
		}
	}

	/** Verify a downloaded model's SHA-256 (slow: ~0.5 s per 500 MB). Used by the download path and tests. */
	verify(id: string): boolean {
		const spec = this.models[id];
		if (!spec) return false;
		try {
			const hash = createHash("sha256").update(fs.readFileSync(this.modelPath(id))).digest("hex");
			return hash === spec.sha256;
		} catch { return false; }
	}
}

export interface WhisperServerJson {
	text?: unknown;
	duration?: unknown;
	segments?: {
		text?: unknown; start?: unknown; end?: unknown;
		words?: { word?: unknown; start?: unknown; end?: unknown; probability?: unknown }[];
	}[];
}

/** Scan whisper-server's verbose_json response into the same shape as the CLI parser. */
export function parseWhisperServerJson(raw: WhisperServerJson): { rawText: string; text: string; segments: WhisperResult["segments"]; tokens: AsrToken[] } {
	const segments: WhisperResult["segments"] = [];
	const tokens: AsrToken[] = [];
	for (const segment of raw.segments ?? []) {
		const text = typeof segment.text === "string" ? segment.text.trim() : "";
		const fromMs = Number(segment.start ?? 0) * 1000, toMs = Number(segment.end ?? 0) * 1000;
		const segmentTokens: AsrToken[] = [];
		for (const word of segment.words ?? []) {
			const tokenText = typeof word.word === "string" ? word.word : "";
			if (!tokenText) continue;
			const entry: AsrToken = {
				text: tokenText,
				probability: typeof word.probability === "number" ? word.probability : undefined,
				fromMs: Number(word.start ?? 0) * 1000,
				toMs: Number(word.end ?? 0) * 1000,
			};
			segmentTokens.push(entry);
			tokens.push(entry);
		}
		segments.push({ text, fromMs, toMs, tokens: segmentTokens });
	}
	const rawText = (segments.map(segment => segment.text).join(" ").replace(/\s+/g, " ").trim()) || (typeof raw.text === "string" ? raw.text.trim() : "");
	return { rawText, text: normalizeHanzi(rawText).replace(/\s+/g, " ").trim(), segments, tokens };
}

export interface WhisperServerOptions {
	dataDirectory: string;
	model: string;
	binary?: string;
	port?: number;
	threads?: number;
	platform?: NodeJS.Platform;
	/** Override the executable (tests). */
	spawnImpl?: typeof spawn;
}

const SERVER_BINARIES = ["/opt/homebrew/bin/whisper-server", "/usr/local/bin/whisper-server", "/usr/bin/whisper-server"];

/** A long-lived whisper-server process. Model load happens once; each request is HTTP. */
export class WhisperServer {
	private child: ChildProcess | null = null;
	private port = 0;
	private starting: Promise<void> | null = null;
	private readonly spawnImpl: typeof spawn;

	constructor(private readonly options: WhisperServerOptions) {
		this.spawnImpl = options.spawnImpl ?? spawn;
	}

	get running(): boolean { return this.child !== null && this.port > 0; }

	binary(): string | null {
		if (this.options.binary !== undefined) return fs.existsSync(this.options.binary) ? this.options.binary : null;
		const candidates = process.env.WHISPER_SERVER ? [process.env.WHISPER_SERVER, ...SERVER_BINARIES] : SERVER_BINARIES;
		return candidates.find(candidate => { try { return fs.existsSync(candidate); } catch { return false; } }) ?? null;
	}

	async start(): Promise<void> {
		if (this.running) return;
		if (this.starting) return this.starting;
		this.starting = this.startProcess().finally(() => { this.starting = null; });
		return this.starting;
	}

	private async startProcess(): Promise<void> {
		const binary = this.binary();
		if (!binary) throw new SpeechModelError("whisper-server is not installed. Install whisper.cpp (`brew install whisper-cpp`) or use the CLI.");
		const modelPath = path.join(this.options.dataDirectory, "models", `ggml-${this.options.model}.bin`);
		if (!fs.existsSync(modelPath)) throw new SpeechModelError(`The speech model “${this.options.model}” is not downloaded yet.`);
		const port = this.options.port ?? await freePort();
		const args = ["-m", modelPath, "-l", "zh", "--host", "127.0.0.1", "--port", String(port), "-t", String(this.options.threads ?? 4)];
		const child = this.spawnImpl(binary, args, { stdio: "ignore" });
		this.child = child;
		this.port = port;
		const failed = Promise.withResolvers<never>();
		failed.promise.catch(() => undefined);
		child.once("error", failed.reject);
		try {
			await Promise.race([this.waitReady(port), failed.promise]);
		} catch (error) {
			try { child.kill("SIGKILL"); } catch { /* gone */ }
			this.child = null;
			this.port = 0;
			throw error;
		}
	}

	private async waitReady(port: number): Promise<void> {
		const deadline = Date.now() + 30_000;
		while (Date.now() < deadline) {
			const attempt = Promise.withResolvers<boolean>();
			const socket = net.connect({ host: "127.0.0.1", port }, () => { socket.destroy(); attempt.resolve(true); });
			socket.once("error", () => { socket.destroy(); attempt.resolve(false); });
			if (await attempt.promise) return;
			await new Promise(resolve => setTimeout(resolve, 120));
		}
		throw new SpeechModelError("whisper-server did not start within 30 s.");
	}

	async transcribeWav(bytes: Uint8Array, options: { prompt?: string; timeoutMs?: number } = {}): Promise<WhisperResult> {
		await this.start();
		const started = performance.now();
		const form = new FormData();
		const copy = new Uint8Array(bytes.length);
		copy.set(bytes);
		form.append("file", new Blob([copy.buffer], { type: "audio/wav" }), "clip.wav");
		form.append("language", "zh");
		form.append("response_format", "verbose_json");
		if (options.prompt) form.append("prompt", options.prompt);
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);
		try {
			const response = await fetch(`http://127.0.0.1:${this.port}/inference`, { method: "POST", body: form, signal: controller.signal });
			if (!response.ok) throw new SpeechModelError(`whisper-server answered HTTP ${response.status}.`);
			const parsed = parseWhisperServerJson(await response.json() as WhisperServerJson);
			const decoded = decodeWav(bytes);
			return { ...parsed, durationSeconds: decoded.durationSeconds, model: this.options.model, latencyMs: Math.round(performance.now() - started), prompt: options.prompt ?? null };
		} finally {
			clearTimeout(timer);
		}
	}

	async stop(): Promise<void> {
		const child = this.child;
		this.child = null;
		this.port = 0;
		if (!child) return;
		const stopped = Promise.withResolvers<void>();
		const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch { /* gone */ } stopped.resolve(); }, 2000);
		child.once("exit", () => { clearTimeout(timer); stopped.resolve(); });
		try { child.kill("SIGTERM"); } catch { clearTimeout(timer); stopped.resolve(); }
		await stopped.promise;
	}
}

function freePort(): Promise<number> {
	const found = Promise.withResolvers<number>();
	const server = net.createServer();
	server.once("error", found.reject);
	server.listen(0, "127.0.0.1", () => {
		const address = server.address();
		const port = typeof address === "object" && address ? address.port : 0;
		server.close(() => (port ? found.resolve(port) : found.reject(new Error("Could not find a free port"))));
	});
	return found.promise;
}
