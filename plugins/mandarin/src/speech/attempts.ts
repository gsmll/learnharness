/** Last pronunciation attempts, kept so a teacher/practice agent can discuss the recording the learner
 * just made. Only scores and recognized text are stored, never audio. */
import { randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { ScoreResult, SpeechTarget } from "./score.ts";

export interface SpeechAttempt {
	id: string;
	at: string;
	target: SpeechTarget;
	result: ScoreResult;
	model: string;
	latencyMs: number;
	audioSeconds: number;
}

const MAX_ATTEMPTS = 30;

export class AttemptStore {
	private readonly file: string;
	private attempts: SpeechAttempt[] | null = null;

	constructor(dataDirectory: string) { this.file = path.join(dataDirectory, "speech-attempts.json"); }

	private load(): SpeechAttempt[] {
		if (this.attempts) return this.attempts;
		try {
			const parsed = JSON.parse(fs.readFileSync(this.file, "utf8")) as { attempts?: unknown };
			const attempts = Array.isArray(parsed.attempts) ? parsed.attempts.filter(item => item && typeof item === "object") : [];
			this.attempts = attempts as SpeechAttempt[];
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
				try { fs.renameSync(this.file, `${this.file}.corrupt-${Date.now()}`); } catch { /* best effort */ }
			}
			this.attempts = [];
		}
		return this.attempts;
	}

	save(attempt: Omit<SpeechAttempt, "id" | "at"> & { at?: string }): SpeechAttempt {
		const attempts = this.load();
		const saved: SpeechAttempt = {
			...attempt,
			id: `att-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`,
			at: attempt.at ?? new Date().toISOString(),
		};
		attempts.unshift(saved);
		attempts.length = Math.min(attempts.length, MAX_ATTEMPTS);
		this.write();
		return saved;
	}

	get(id: string): SpeechAttempt | undefined { return this.load().find(attempt => attempt.id === id); }
	last(): SpeechAttempt | undefined { return this.load()[0]; }
	list(limit = 10): SpeechAttempt[] { return this.load().slice(0, Math.max(1, Math.min(MAX_ATTEMPTS, limit))); }
	get count(): number { return this.load().length; }

	private write(): void {
		fs.mkdirSync(path.dirname(this.file), { recursive: true });
		const temp = `${this.file}.${randomBytes(4).toString("hex")}.tmp`;
		fs.writeFileSync(temp, JSON.stringify({ schema: 1, attempts: this.attempts ?? [] }), { encoding: "utf8", mode: 0o600 });
		fs.renameSync(temp, this.file);
	}
}
