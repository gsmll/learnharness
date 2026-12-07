/** “Say it” widget: hear a target, record yourself, and see local pronunciation feedback.
 *
 * Mic audio never leaves the page except as a base64 WAV handed to the plugin backend, which runs
 * local whisper.cpp and deletes its temp file. The pitch plot is computed locally as you speak.
 */
import type { PitchRange } from "../pitch.ts";
import { targetContour } from "../pitch.ts";
import { plotSvg } from "../tone-plot.ts";
import { encodeWav } from "../speech/wav.ts";
import { prepareUpload, startPcmRecording, type PcmRecording } from "../speech/capture.ts";
import type { ScoreResult, SpeechTarget, SyllableResult } from "../speech/score.ts";
import { clear, errorText, h, svg } from "./dom.ts";

export interface SayItModelStatus {
	id: string;
	label: string;
	approxMb: number;
	recommended: boolean;
	installed: boolean;
	bytes: number | null;
}

export interface SayItStatus {
	binary: string | null;
	available: boolean;
	models: SayItModelStatus[];
	selected: string | null;
	platform: string;
	download: { model: string; received: number; total: number; percent: number } | null;
	/** Optional local phoneme model that sharpens the sounds verdict (speaker-independent). */
	phone?: { id: string; label: string; installed: boolean; approxMb: number; license: string; download: { received: number; total: number; percent: number } | null };
}

export interface SayItCheckReply {
	attemptId: string;
	target: SpeechTarget;
	result: ScoreResult;
	meta: { model: string; latencyMs: number; audioSeconds: number; calibrated: boolean; voiced: boolean };
}

export interface SayItDeps {
	target: SpeechTarget;
	call<T = unknown>(operation: string, input?: unknown): Promise<T>;
	speak(text: string, options?: { voice?: string; rate?: number }): Promise<void>;
	signal: AbortSignal;
	onResult?: (reply: SayItCheckReply) => void;
	/** Calibrated speaker range from settings (Sounds → Tone trainer). */
	range?: PitchRange | null;
	/** Hide the target hanzi/pinyin, e.g. on a review card where the prompt is the gloss. Default true. */
	showTarget?: boolean;
	/** Hide the "Hear it" button when hearing the model first would give the answer away. */
	hideHear?: boolean;
}

export interface SayItHandle {
	setTarget(target: SpeechTarget): void;
	dispose(): void;
}

const RECORDING_LIMIT_SECONDS = 15;

/** Base64 without spreading a megabyte string onto the stack. */
function toBase64(bytes: Uint8Array): string {
	let binary = "";
	const chunk = 0x8000;
	for (let index = 0; index < bytes.length; index += chunk) binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
	return btoa(binary);
}

function syllableClass(syllable: SyllableResult): string {
	if (syllable.baseScore >= 90 && (!syllable.tone || syllable.tone.pass)) return "is-good";
	if (syllable.baseScore >= 50 || (syllable.tone && syllable.tone.score >= 70)) return "is-warn";
	return "is-bad";
}

function renderSyllable(syllable: SyllableResult, index: number, all: SyllableResult[]): HTMLElement {
	const cell = h("div", { class: `mdr-say-syllable ${syllableClass(syllable)}` });
	cell.append(h("div", { class: "mdr-say-char", text: syllable.character || syllable.target }));
	cell.append(h("div", { class: "mdr-say-syll-pinyin", text: syllable.surface }));
	if (syllable.tone) {
		const target = targetContour(syllable.surfaceTone, { next: all[index + 1]?.surfaceTone, previous: all[index - 1]?.surfaceTone }, 24);
		const plot = h("div", { class: "mdr-say-plot" });
		plot.append(svg(plotSvg({ width: 120, height: 74, target, learner: syllable.tone.contour ?? undefined, failed: !syllable.tone.pass, label: `${syllable.character} ${syllable.surface} tone contour` })));
		cell.append(plot);
		cell.append(h("div", { class: "mdr-say-chao", text: `Chao ${syllable.tone.chao} · ${syllable.tone.pass ? "✓" : `${syllable.tone.score}`}` }));
		if (syllable.tone.hint) {
			cell.append(h("div", { class: "mdr-say-tone-hint", text: `sounded closer to tone ${syllable.tone.hint}` }));
		}
	} else {
		cell.append(h("div", { class: "mdr-say-chao", text: "tone not scored" }));
	}
	return cell;
}

/** Mount the widget. The caller owns `container`; the returned handle updates or disposes it. */
export function mountSayIt(container: HTMLElement, deps: SayItDeps): SayItHandle {
	let target = deps.target;
	let status: SayItStatus | null = null;
	let recorder: PcmRecording | null = null;
	let busy = false;
	let recordingStartedAt = 0;
	let stopWhenReady = false;
	let disposeFlag = false;
	let poll: NodeJS.Timeout | number | null = null;
	let timer: NodeJS.Timeout | number | null = null;
	const history: { at: Date; reply: SayItCheckReply }[] = [];

	const root = h("section", { class: "mdr-say" });
	const head = h("div", { class: "mdr-say-head" });
	const hanzi = h("div", { class: "mdr-say-hanzi" });
	const pinyin = h("div", { class: "mdr-say-pinyin" });
	const actions = h("div", { class: "mdr-say-actions" });
	const hear = h("button", { type: "button", class: "mdr-say-btn", text: "🔊 Hear it" });
	const say = h("button", { type: "button", class: "mdr-say-btn mdr-say-record", text: "● Say it" });
	const hint = h("p", { class: "mdr-say-hint", text: "Hold to talk, or tap to start and stop." });
	const meter = h("div", { class: "mdr-say-meter", "aria-hidden": "true" }, h("span", {}));
	const statusLine = h("p", { class: "mdr-say-status", role: "status" });
	const gate = h("div", { class: "mdr-say-gate" });
	const resultArea = h("div", { class: "mdr-say-result", "aria-live": "polite" });
	const historyArea = h("div", { class: "mdr-say-history" });
	head.append(hanzi, pinyin);
	actions.append(hear, say);
	root.append(head, actions, hint, meter, statusLine, gate, resultArea, historyArea);
	container.append(root);

	const drawTarget = () => {
		clear(hanzi);
		hanzi.append(h("span", { class: "mdr-say-hanzi-text", text: target.hanzi }));
		pinyin.textContent = target.pinyin ?? "";
		pinyin.hidden = deps.showTarget === false || !target.pinyin;
		head.hidden = deps.showTarget === false;
		hear.hidden = deps.hideHear === true;
	};
	drawTarget();

	const setStatusText = (text: string, kind: "info" | "error" = "info") => {
		statusLine.textContent = text;
		statusLine.classList.toggle("is-error", kind === "error");
	};

	const installed = (): SayItModelStatus | undefined => status?.models.find(model => model.installed);

	const setButtons = () => {
		hear.disabled = busy;
		say.disabled = !status?.binary || !installed() || (busy && !recorder);
		say.classList.toggle("is-recording", !!recorder);
		say.textContent = recorder ? "■ Stop" : "● Say it";
	};

	const renderGate = () => {
		clear(gate);
		if (!status) return;
		if (!status.binary) {
			gate.append(h("div", { class: "mdr-say-note is-error" }, h("strong", { text: "Speech recognition needs whisper-cli." }), h("p", { text: "Install whisper.cpp (for example: brew install whisper-cpp), then reload the plugin." })));
			return;
		}
		if (installed()) {
			const phone = status.phone;
			if (!phone || phone.installed) return;
			// Recognition works; the phoneme model is the optional upgrade that judges initials/finals per syllable.
			const offer = h("div", { class: "mdr-say-note" });
			const get = h("button", { type: "button", class: "mdr-say-btn", text: `Sharper sound check (~${phone.approxMb} MB)` });
			const note = h("p", { class: "mdr-say-status", text: phone.download ? `Downloading… ${phone.download.percent}%` : "Optional. Scores each initial and final with a local phoneme model, so a speech recogniser's guess can't hide a wrong sound. Runs on this machine." });
			get.addEventListener("click", async () => {
				if (busy) return;
				busy = true; get.disabled = true;
				poll = setInterval(async () => {
					try {
						const next = await deps.call<SayItStatus>("speech.status");
						if (next.phone?.download) note.textContent = `Downloading… ${next.phone.download.percent}% (${Math.round(next.phone.download.received / 1_000_000)} of ${Math.round(next.phone.download.total / 1_000_000)} MB)`;
					} catch { /* progress is best effort */ }
				}, 1200);
				try {
					await deps.call<SayItStatus>("speech.download", { model: phone.id });
					note.textContent = "Downloaded and verified.";
					await refreshStatus();
				} catch (error) {
					note.textContent = errorText(error);
					note.classList.add("is-error");
					get.disabled = false;
				} finally {
					if (poll) { clearInterval(poll); poll = null; }
					busy = false; setButtons();
				}
			});
			offer.append(get, note);
			gate.append(offer);
			return;
		}
		const section = h("div", { class: "mdr-say-download" });
		section.append(h("strong", { text: "Download speech model" }));
		const select = h("select", { class: "mdr-say-select", "aria-label": "Speech model" });
		for (const model of status.models) {
			const option = h("option", { value: model.id, text: `${model.label} · ~${model.approxMb} MB${model.recommended ? " · recommended" : ""}` });
			if (model.recommended) option.selected = true;
			select.append(option);
		}
		const chosen = status.models.find(model => model.recommended) ?? status.models[0];
		const button = h("button", { type: "button", class: "mdr-say-btn mdr-say-primary", text: `Download (~${chosen?.approxMb ?? 550} MB)` });
		const cancel = h("button", { type: "button", class: "mdr-say-btn", text: "Cancel download", hidden: !status.download });
		cancel.addEventListener("click", async () => {
			try { await deps.call("speech.cancel"); } catch { /* already stopped */ }
			setStatusText("Download cancelled.");
			await refreshStatus();
		});
		const progress = h("p", { class: "mdr-say-status", text: "One-time download. Nothing is uploaded; recognition runs on this machine." });
		button.addEventListener("click", async () => {
			if (busy) return;
			busy = true; button.disabled = true; select.disabled = true;
			progress.textContent = "Downloading… 0%";
			cancel.hidden = false;
			poll = setInterval(async () => {
				try {
					const next = await deps.call<SayItStatus>("speech.status");
					if (next.download) progress.textContent = `Downloading… ${next.download.percent}% (${Math.round(next.download.received / 1_000_000)} of ${Math.round(next.download.total / 1_000_000)} MB)`;
				} catch { /* progress is best effort */ }
			}, 1200);
			try {
				await deps.call<SayItStatus>("speech.download", { model: select.value });
				progress.textContent = "Downloaded and verified.";
				await refreshStatus();
			} catch (error) {
				progress.textContent = errorText(error);
				progress.classList.add("is-error");
				button.disabled = false; select.disabled = false;
			} finally {
				if (poll) { clearInterval(poll); poll = null; }
				cancel.hidden = true;
				busy = false; setButtons();
			}
		});
		section.append(select, button, cancel, progress);
		gate.append(section);
	};

	const showResult = (reply: SayItCheckReply) => {
		const { result } = reply;
		const verdicts = result as typeof result & { tonesPass?: boolean; soundsPass?: boolean; tonesScored?: boolean };
		clear(resultArea);
		const header = h("div", { class: "mdr-say-score-row" });
		const badge = h("div", { class: `mdr-say-score ${result.pass ? "is-good" : result.score >= 50 ? "is-warn" : "is-bad"}`, text: String(result.score) });
		const sounds = h("span", {
			class: "mdr-badge", "data-ok": String(verdicts.soundsPass !== false),
			title: "Every target syllable's initial and final was verified (lexicon, GOP or ASR).",
			text: verdicts.soundsPass === false ? "Sounds need work" : "Sounds clear",
		});
		const tones = h("span", {
			class: "mdr-badge", "data-ok": String(verdicts.tonesPass !== false),
			title: "Every syllable has a pitch contour and all of them pass. Tones alone can fail a line.",
			text: verdicts.tonesScored === false ? "Tones not scored" : verdicts.tonesPass === false ? "Tones need work" : "Tones clear",
		});
		header.append(badge, h("div", { class: "mdr-say-summary" },
			h("div", { class: "mdr-say-verdicts" }, sounds, tones),
			h("p", { text: result.summary }),
			h("p", { class: "mdr-say-meta", text: `Heard: ${result.recognizedText || "(nothing)"}${result.recognizedPinyin ? ` · ${result.recognizedPinyin}` : ""} · confidence ${result.confidence} · ${reply.meta.latencyMs} ms` })));
		resultArea.append(header);
		const syllables = h("div", { class: "mdr-say-syllables" });
		result.syllables.forEach((syllable, index) => syllables.append(renderSyllable(syllable, index, result.syllables)));
		resultArea.append(syllables);
		if (result.feedback.length) {
			const tips = h("ul", { class: "mdr-say-tips" });
			for (const line of result.feedback) tips.append(h("li", { text: line }));
			resultArea.append(tips);
		}
		if (result.confidenceNotes.length) {
			const notes = h("div", { class: "mdr-say-confidence" });
			for (const note of result.confidenceNotes) notes.append(h("p", { text: note }));
			resultArea.append(notes);
		}
		const again = h("button", { type: "button", class: "mdr-say-btn", text: "↻ Try again" });
		again.addEventListener("click", () => void beginRecording());
		resultArea.append(again);
		history.unshift({ at: new Date(), reply });
		history.length = Math.min(history.length, 5);
		renderHistory();
	};

	const renderHistory = () => {
		clear(historyArea);
		if (history.length < 2) return;
		historyArea.append(h("h4", { class: "mdr-say-h4", text: "Recent attempts" }));
		for (const entry of history) {
			const button = h("button", { type: "button", class: "mdr-say-history-item", text: `${entry.reply.result.score}/100 · ${entry.reply.result.recognizedText || "no speech"} · ${entry.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` });
			button.addEventListener("click", () => showResultWithoutHistory(entry.reply));
			historyArea.append(button);
		}
	};

	const showResultWithoutHistory = (reply: SayItCheckReply) => {
		const saved = [...history];
		showResult(reply);
		history.splice(0, history.length, ...saved);
		renderHistory();
	};

	const beginRecording = async () => {
		if (busy || recorder || !status?.binary) return;
		if (!installed()) { renderGate(); setStatusText("Download a speech model first.", "error"); return; }
		busy = true; setButtons(); setStatusText("Listening… say it, then pause.");
		clear(resultArea);
		stopWhenReady = false;
		try {
			const handle = await startPcmRecording({
				signal: deps.signal,
				maxSeconds: RECORDING_LIMIT_SECONDS,
				silenceSeconds: 1.1,
				minVoicedFrames: 10,
				onFrame: frame => {
					(meter.firstElementChild as HTMLElement).style.width = `${Math.min(100, frame.rms * 650)}%`;
				},
			});
			if (disposeFlag || deps.signal.aborted) { handle.stop(); return; }
			recorder = handle;
			recordingStartedAt = performance.now();
			busy = false; setButtons();
			timer = setInterval(() => {
				const elapsed = (performance.now() - recordingStartedAt) / 1000;
				if (elapsed >= RECORDING_LIMIT_SECONDS - 0.2) return;
				hint.textContent = `Recording… ${elapsed.toFixed(1)} s (up to ${RECORDING_LIMIT_SECONDS} s)`;
			}, 100);
			if (stopWhenReady) handle.stop();
			const captured = await handle.done;
			cleanupRecording();
			if (disposeFlag || deps.signal.aborted) return;
			if (!captured.frames.some(frame => frame.voiced)) { setStatusText("I did not hear a clear voiced sound. Move closer to the mic and try again.", "error"); return; }
			const samples = prepareUpload(captured);
			const clip = samples.subarray(0, Math.min(samples.length, Math.round(16_000 * RECORDING_LIMIT_SECONDS)));
			const wav = encodeWav(clip, 16_000);
			setStatusText("Checking locally…");
			const reply = await deps.call<SayItCheckReply>("speech.check", {
				target: { hanzi: target.hanzi, ...(target.pinyin ? { pinyin: target.pinyin } : {}) },
				wav: toBase64(wav),
				...(deps.range ? { range: deps.range } : {}),
			});
			if (disposeFlag || deps.signal.aborted) return;
			setStatusText(`Checked in ${reply.meta.latencyMs} ms on ${reply.meta.model}. Audio stayed on this machine.`);
			showResult(reply);
			deps.onResult?.(reply);
		} catch (error) {
			cleanupRecording();
			if (!disposeFlag && !deps.signal.aborted) setStatusText(errorText(error), "error");
		} finally {
			busy = false; setButtons();
		}
	};

	const cleanupRecording = () => {
		recorder = null;
		if (timer) { clearInterval(timer); timer = null; }
		(meter.firstElementChild as HTMLElement).style.width = "0";
		hint.textContent = "Hold to talk, or tap to start and stop.";
		setButtons();
	};

	const refreshStatus = async (): Promise<void> => {
		try {
			status = await deps.call<SayItStatus>("speech.status");
			if (disposeFlag) return;
			renderGate();
			setButtons();
			if (status.download) {
				setStatusText(`Downloading speech model… ${status.download.percent}%`);
				if (!poll) poll = setInterval(async () => {
					try {
						const next = await deps.call<SayItStatus>("speech.status");
						if (!disposeFlag) { status = next; if (!next.download) { await refreshStatus(); } else setStatusText(`Downloading speech model… ${next.download.percent}%`); }
					} catch { /* best effort */ }
				}, 1200);
			} else if (poll) {
				clearInterval(poll);
				poll = null;
			}
			if (status.download) {
				// The poll above keeps the percentage current.
			} else if (status.selected) {
				const selected = status.selected;
				setStatusText(`Ready · ${status.models.find(model => model.id === selected)?.label ?? selected}${deps.range ? "" : " · calibrate your range in Sounds for tone scores"}`);
			} else if (status.binary) {
				setStatusText("Download the speech model to enable checking.");
			}
		} catch (error) {
			if (!disposeFlag) setStatusText(errorText(error), "error");
		}
	};

	const toggleRecording = () => {
		if (recorder) { recorder.stop(); return; }
		void beginRecording();
	};

	let downAt = 0;
	let downWasRecording = false;
	say.addEventListener("pointerdown", event => {
		event.preventDefault();
		downAt = performance.now();
		downWasRecording = !!recorder;
		if (!recorder) { stopWhenReady = false; void beginRecording(); }
	});
	say.addEventListener("pointerup", event => {
		event.preventDefault();
		const held = performance.now() - downAt;
		if (held > 450) {
			if (recorder) recorder.stop();
			else if (busy && !downWasRecording) stopWhenReady = true;
		}
		downWasRecording = false;
	});
	say.addEventListener("pointercancel", () => { downWasRecording = false; });
	say.addEventListener("click", event => {
		if (event.detail !== 0) return; // keyboard activation only; pointer clicks are handled above
		toggleRecording();
	});
	hear.addEventListener("click", () => { if (!busy) void deps.speak(target.hanzi); });

	void refreshStatus();
	setButtons();

	const cleanup = () => {
		disposeFlag = true;
		clearInterval(poll ?? undefined);
		clearInterval(timer ?? undefined);
		poll = null;
		timer = null;
		recorder?.stop();
		recorder = null;
	};
	deps.signal.addEventListener("abort", cleanup, { once: true });

	return {
		setTarget(next) {
			target = next;
			drawTarget();
			clear(resultArea);
			history.length = 0;
			renderHistory();
		},
		dispose() {
			cleanup();
			root.remove();
		},
	};
}
