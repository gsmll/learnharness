/** Audio-first reveal ladder: listen → gist → hanzi → pinyin → English.
 *
 * The learner hears a line before seeing it, guesses what it was, then peels the layers one at a time. It is used
 * for Journey NPC lines and replies and for Converse NPC turns. Pinyin can start hidden (faded by read stability);
 * in Challenge the English stays behind an explicit "Show English" so the options cannot be read off the screen.
 */
import { h } from "./dom.ts";
import type { PinyinMode } from "../journey/types.ts";

export interface RevealOptions {
	hanzi: string;
	pinyin?: string;
	gloss?: string;
	/** Speak the line. Rate 90 is the slow button. */
	speak: (rate?: number) => Promise<void> | void;
	pinyinMode?: PinyinMode;
	/** The pinyin is hidden because the read card is stable, not because the learner turned it off. */
	pinyinFaded?: boolean;
	/** Challenge: English is deliberately one extra click and labelled. */
	englishLocked?: boolean;
	/** Start with audio only (default) or with a later layer visible. */
	start?: "audio" | "hanzi";
	/** Restore a turn's ladder state after a re-render (0 audio … 3 English). */
	initialStage?: number;
	/** Called when the learner moves the ladder. */
	onStage?: (stage: number) => void;
	/** Label for the first reveal button. */
	revealLabel?: string;
	/** Hanzi as interactive tokens (tap to look up). Defaults to plain text. */
	renderHanzi?: () => HTMLElement;
}

export interface RevealHandle {
	element: HTMLElement;
	reset(): void;
	/** Reveal the hanzi (e.g. after an answer was matched). */
	showHanzi(): void;
}

export function revealLadder(options: RevealOptions): RevealHandle {
	const state = { stage: Math.max(0, Math.min(3, options.initialStage ?? (options.start === "hanzi" ? 1 : 0))) };
	const root = h("div", { class: "mdr-ladder" });
	const hanzi = h("div", { class: "mdr-ladder-hanzi mdr-hanzi-md", lang: "zh-CN", hidden: state.stage < 1 });
	if (options.renderHanzi) hanzi.append(options.renderHanzi());
	else hanzi.textContent = options.hanzi;
	const pinyin = h("div", { class: "mdr-ladder-pinyin mdr-pinyin", text: options.pinyin ?? "", hidden: true });
	const gloss = h("div", { class: "mdr-ladder-gloss", text: options.gloss ?? "", hidden: true });
	const actions = h("div", { class: "mdr-ladder-actions" });
	const heard = h("span", { class: "mdr-ladder-status mdr-muted", text: "Listen first." });

	let paint = () => {
		hanzi.hidden = state.stage < 1;
		pinyin.hidden = state.stage < 2 || !options.pinyin;
		gloss.hidden = state.stage < 3 || !options.gloss;
		heard.textContent = state.stage === 0 ? "Listen first, then reveal." : state.stage === 1 ? "Say what it means, then show pinyin." : state.stage === 2 ? "Say it out loud, then show the meaning." : "";
	};

	const reveal = () => { state.stage = Math.min(3, state.stage + 1); paint(); options.onStage?.(state.stage); };
	const hear = h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "🔊 Hear it", onClick: () => void options.speak() });
	const slow = h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "🐢 Slow", onClick: () => void options.speak(90) });
	const next = h("button", { type: "button", class: "mdr-btn mdr-btn-sm mdr-primary", text: options.revealLabel ?? "Show hanzi", onClick: reveal });
	const pinyinNote = options.pinyinFaded
		? options.pinyinMode === "hide" ? "Pinyin hidden: this word's read card is stable. Click to show it anyway." : "Pinyin is fading: show it only if you need it."
		: "";
	const note = pinyinNote ? h("span", { class: "mdr-muted mdr-ladder-note", text: pinyinNote }) : null;
	actions.append(hear, slow, next);
	root.append(actions, heard, hanzi, pinyin, gloss);
	if (note) root.append(note);

	// The button label follows the next hidden layer.
	const paintButton = () => {
		next.textContent = state.stage === 0 ? (options.revealLabel ?? "Show hanzi")
			: state.stage === 1 ? (options.pinyinFaded && options.pinyinMode === "hide" ? "Show pinyin anyway" : "Show pinyin")
				: state.stage === 2 ? (options.englishLocked ? "Show English (challenge)" : "Show English") : "Revealed";
		next.disabled = state.stage >= 3;
	};
	const basePaint = paint;
	paint = () => { basePaint(); paintButton(); };
	paint();
	return {
		element: root,
		reset() { state.stage = 0; paint(); },
		showHanzi() { if (state.stage < 1) { state.stage = 1; paint(); options.onStage?.(1); } },
	};
}
