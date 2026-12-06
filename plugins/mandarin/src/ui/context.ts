import type { PluginFrontendContext } from "learnharness-plugin-api";
import type { DatasetStatus, Settings } from "../types.ts";

export interface AppState {
	settings: Settings;
	voices: string[];
	installedVoices: string[];
	ttsAvailable: boolean;
	datasets: DatasetStatus[];
	stats: { reviewsToday: number; retention30d: number | null; byMastery: Record<string, number>; introduced: number; cards: number; catalogSize: number };
}

export interface Deps {
	ctx: PluginFrontendContext;
	/** Per-mount signal; abort ends all UI work. */
	signal: AbortSignal;
	state: AppState;
	call<T = unknown>(operation: string, input?: unknown): Promise<T>;
	/** Speak text with the configured voice. Resolves when playback ends or fails (errors are shown, not thrown). */
	speak(text: string, options?: { voice?: string; rate?: number }): Promise<void>;
	stopAudio(): void;
	/** Reload settings/dataset state from the backend. */
	refresh(): Promise<AppState>;
	/** Report a transient problem or notice to the user. */
	notify(message: string, kind?: "info" | "error"): void;
	openTab(tab: string): void;
}

interface TtsReply { mime: string; base64: string; cached: boolean }

/** Plays backend-synthesised audio through an HTMLAudioElement fed by Blob URLs. */
export class AudioPlayer {
	private urls = new Map<string, string>();
	private current: HTMLAudioElement | null = null;
	private finish: (() => void) | null = null;
	constructor(private readonly fetchAudio: (text: string, voice?: string, rate?: number) => Promise<TtsReply>, signal: AbortSignal) {
		signal.addEventListener("abort", () => { this.stop(); for (const url of this.urls.values()) URL.revokeObjectURL(url); this.urls.clear(); }, { once: true });
	}
	stop(): void {
		if (this.current) { this.current.pause(); this.current.src = ""; this.current = null; }
		this.finish?.();
		this.finish = null;
	}
	async play(text: string, voice?: string, rate?: number): Promise<void> {
		const key = `${voice ?? ""}|${rate ?? ""}|${text}`;
		let url = this.urls.get(key);
		if (!url) {
			const reply = await this.fetchAudio(text, voice, rate);
			const bytes = Uint8Array.from(atob(reply.base64), c => c.charCodeAt(0));
			url = URL.createObjectURL(new Blob([bytes], { type: reply.mime }));
			this.urls.set(key, url);
		}
		this.stop();
		const audio = new Audio(url);
		this.current = audio;
		const { promise, resolve } = Promise.withResolvers<void>();
		this.finish = resolve;
		audio.addEventListener("ended", () => resolve(), { once: true });
		audio.addEventListener("error", () => resolve(), { once: true });
		audio.play().catch(() => resolve());
		await promise;
	}
}
