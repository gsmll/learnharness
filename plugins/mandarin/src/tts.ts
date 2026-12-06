/** macOS text-to-speech via `say` + `afconvert`. No shell is involved: arguments go through execFile,
 * and the text itself is passed in a temp file (`say -f`) so it can never be parsed as an option. */
import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { promisify } from "node:util";
import { VOICES } from "./types.ts";

/** Label → `say -v` name. macOS needs the full qualified name for the zh_CN voices that also exist in zh_TW
 * (plain "Eddy" silently falls back to a non-Chinese voice and produces near-empty audio). */
export const VOICE_NAMES: Record<string, string> = Object.fromEntries(VOICES.map(v => [v, v === "Tingting" ? "Tingting" : `${v} (Chinese (China mainland))`]));
export const MAX_TEXT_CHARS = 400;
const CACHE_VERSION = "v1";
const MAX_CACHE_FILES = 3000;

export type Exec = (file: string, args: string[]) => Promise<{ stdout: string }>;
const execFileAsync = promisify(execFile);
export const defaultExec: Exec = async (file, args) => {
	const { stdout } = await execFileAsync(file, args, { timeout: 30_000, maxBuffer: 1 << 20 });
	return { stdout: String(stdout) };
};

export interface TtsRequest { text: string; voice?: string; rate?: number }
export interface TtsResult { mime: "audio/wav"; base64: string; cached: boolean; bytes: number; voice: string }

/** Remove content that `say` would interpret as embedded speech commands and normalise whitespace. */
export function sanitizeSpeechText(raw: unknown): string {
	if (typeof raw !== "string") throw new Error("text must be a string");
	const text = raw.replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
	if (!text) throw new Error("text is empty");
	if ([...text].length > MAX_TEXT_CHARS) throw new Error(`text is longer than ${MAX_TEXT_CHARS} characters`);
	return text;
}

export class Tts {
	readonly cacheDirectory: string;
	constructor(dataDirectory: string, private readonly options: { exec?: Exec; platform?: NodeJS.Platform; tmpdir?: string } = {}) {
		this.cacheDirectory = path.join(dataDirectory, "tts");
	}
	private get exec(): Exec { return this.options.exec ?? defaultExec; }
	get available(): boolean { return (this.options.platform ?? process.platform) === "darwin"; }

	cacheKey(text: string, voice: string, rate: number): string {
		return createHash("sha256").update([CACHE_VERSION, voice, rate, text].join("\u0000")).digest("hex").slice(0, 40);
	}

	async speak(request: TtsRequest, defaults: { voice: string; rate: number }): Promise<TtsResult> {
		if (!this.available) throw new Error("Text-to-speech needs macOS (`say`). It is unavailable on this system.");
		const text = sanitizeSpeechText(request.text);
		const voice = request.voice ?? defaults.voice;
		if (!(voice in VOICE_NAMES)) throw new Error(`Unknown voice: ${voice}`);
		const rate = Math.round(Math.min(300, Math.max(80, request.rate ?? defaults.rate)));
		const key = this.cacheKey(text, voice, rate);
		const cached = path.join(this.cacheDirectory, `${key}.wav`);
		try {
			const data = fs.readFileSync(cached);
			return { mime: "audio/wav", base64: data.toString("base64"), cached: true, bytes: data.length, voice };
		} catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }

		fs.mkdirSync(this.cacheDirectory, { recursive: true });
		const temp = path.join(this.options.tmpdir ?? os.tmpdir(), `lh-mandarin-${randomBytes(8).toString("hex")}`);
		const textFile = `${temp}.txt`, aiff = `${temp}.aiff`, wav = `${temp}.wav`;
		try {
			fs.writeFileSync(textFile, text, { encoding: "utf8", mode: 0o600 });
			await this.exec("/usr/bin/say", ["-v", VOICE_NAMES[voice]!, "-r", String(rate), "-f", textFile, "-o", aiff]);
			await this.exec("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16@22050", aiff, wav]);
			const data = fs.readFileSync(wav);
			// A voice that is not installed produces a header-only file; refuse to cache silence.
			if (data.length < 8000) throw new Error(`Voice "${voice}" produced no audio. Install it in System Settings → Accessibility → Spoken Content → System voice → Manage voices.`);
			fs.copyFileSync(wav, `${cached}.tmp`);
			fs.renameSync(`${cached}.tmp`, cached);
			this.prune();
			return { mime: "audio/wav", base64: data.toString("base64"), cached: false, bytes: data.length, voice };
		} finally {
			for (const file of [textFile, aiff, wav]) fs.rmSync(file, { force: true });
		}
	}

	/** Voices from the system list that are installed, intersected with the supported zh_CN set. */
	async installedVoices(): Promise<string[]> {
		if (!this.available) return [];
		try {
			const { stdout } = await this.exec("/usr/bin/say", ["-v", "?"]);
			return VOICES.filter(v => stdout.split("\n").some(line => line.startsWith(v) && /zh_CN/.test(line)));
		} catch { return []; }
	}

	private prune(): void {
		try {
			const files = fs.readdirSync(this.cacheDirectory).filter(f => f.endsWith(".wav"));
			if (files.length <= MAX_CACHE_FILES) return;
			const dated = files.map(f => ({ f, t: fs.statSync(path.join(this.cacheDirectory, f)).mtimeMs })).sort((a, b) => a.t - b.t);
			for (const { f } of dated.slice(0, files.length - Math.floor(MAX_CACHE_FILES * 0.8))) fs.rmSync(path.join(this.cacheDirectory, f), { force: true });
		} catch { /* cache pruning is best effort */ }
	}
}
