import { exemplar } from "../drills.ts";
import { applyTone, splitPinyin, stripTone, type Tone } from "../pinyin.ts";
import { RATING_LABELS, compareReading, suggestFromMistakes, suggestFromPitch, suggestFromReading } from "../review-logic.ts";
import type { Channel, Item, Rating } from "../types.ts";
import type { Deps } from "./context.ts";
import { errorText, h, put } from "./dom.ts";
import { phraseTarget, mountRecordPanel, syllableTarget, type TrainerResult, type TrainerTarget } from "./tone-trainer.ts";
import { createWriter } from "./writer.ts";

export interface CardContext {
	deps: Deps;
	item: Item;
	channel: Channel;
	onGrade(rating: Rating, detail?: Record<string, number | string>): Promise<void>;
}

const CHANNEL_LABEL: Record<Channel, string> = { recognize: "Recognize", read: "Read aloud (pinyin)", hear: "Listen", say: "Say it", write: "Write" };

/** What to speak for an item: hanzi when it has one, otherwise a syllable exemplar. */
export function speakable(item: Item, tone?: Tone): string | undefined {
	if (item.hanzi) return item.hanzi;
	if (item.kind === "syllable" && item.pinyin) return exemplar(item.pinyin, tone ?? 1);
	return undefined;
}

export function pinyinShown(deps: Deps, revealed: boolean): boolean {
	const mode = deps.state.settings.pinyinDisplay;
	return revealed || mode === "show";
}

function hearButton(deps: Deps, text: string | undefined, label = "🔊 Hear it") {
	if (!text) return null;
	return h("button", { type: "button", class: "mdr-btn", text: label, onClick: () => void deps.speak(text) });
}

/** The answer side shared by all channels. */
export function answerBlock(deps: Deps, item: Item, syllableTone?: Tone): HTMLElement {
	const main = item.kind === "grammar"
		? h("div", {}, h("p", { class: "mdr-prompt", text: item.gloss }), item.pattern ? h("p", { class: "mdr-hanzi-sm", lang: "zh-CN", text: item.pattern }) : null)
		: h("div", {}, item.hanzi ? h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: item.hanzi }) : null,
			h("p", { class: "mdr-prompt", text: item.kind === "syllable" && item.pinyin ? (syllableTone ? applyTone(item.pinyin, syllableTone) : item.pinyin) : (item.pinyin ?? "") }),
			h("p", { text: item.gloss }));
	return h("div", { class: "mdr-answer" },
		main,
		item.note ? h("p", { class: "mdr-note", text: item.note }) : null,
		(item.examples ?? []).map(e => h("p", { class: "mdr-example" }, h("span", { lang: "zh-CN", text: e.h }), " ", h("span", { class: "mdr-pinyin", text: e.p }), " — ", e.g)),
		hearButton(deps, item.kind === "grammar" ? item.examples?.[0]?.h : speakable(item, syllableTone)),
		item.source === "seed" ? h("p", { class: "mdr-muted", text: "Seed content, unverified." }) : null,
	);
}

export function mountIntro(container: HTMLElement, deps: Deps, item: Item, onContinue: () => void): () => void {
	const label = item.kind === "grammar" ? "New pattern" : item.kind === "syllable" ? "New sound" : item.kind === "component" ? "New character part" : item.kind === "character" ? "New character" : item.kind === "sentence" ? "New sentence" : "New word";
	const go = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Got it, start reviewing", "data-plugin-initial-focus": true, onClick: onContinue });
	const body = h("div", { class: "mdr-card" },
		h("div", { class: "mdr-card-head" }, h("span", { text: label }), h("span", { text: "learn" })),
		answerBlock(deps, item),
		item.kind === "syllable" ? h("p", { class: "mdr-muted", text: "Listen to all four tones: use Sounds → Pinyin chart." }) : null,
		h("div", { class: "mdr-actions" }, go),
	);
	container.append(body);
	if (deps.state.settings.autoPlay) {
		const text = item.kind === "grammar" ? item.examples?.[0]?.h : speakable(item);
		if (text) void deps.speak(text);
	}
	go.focus();
	return () => deps.stopAudio();
}

export function mountCard(container: HTMLElement, ctx: CardContext): () => void {
	const { deps, item, channel } = ctx;
	const cleanups: (() => void)[] = [];
	let revealed = false;
	let suggested: Rating | undefined;
	let detail: Record<string, number | string> = {};
	let primary: (() => void) | null = null;
	let busy = false;
	const stage = h("div", { class: "mdr-stage" });
	const answer = h("div", { class: "mdr-reveal", hidden: true });
	const grades = h("div", { class: "mdr-grades", hidden: true, role: "group", "aria-label": "How well did you recall it?" });
	const message = h("p", { class: "mdr-error", role: "alert" });
	const card = h("div", { class: "mdr-card" },
		h("div", { class: "mdr-card-head" }, h("span", { text: CHANNEL_LABEL[channel] }), h("span", { text: item.kind })),
		stage, answer, grades, message,
	);
	container.append(card);
	let syllableTone: Tone | undefined;

	const reveal = (suggestion?: Rating, extra?: Record<string, number | string>) => {
		if (revealed) return;
		revealed = true;
		suggested = suggestion;
		detail = { ...detail, ...extra };
		put(answer, answerBlock(deps, item, syllableTone));
		answer.hidden = false;
		grades.hidden = false;
		for (const rating of [1, 2, 3, 4] as Rating[]) {
			grades.append(h("button", {
				type: "button", class: "mdr-btn", "data-suggested": String(rating === suggestion), "data-rating": String(rating), text: `${rating} · ${RATING_LABELS[rating]}`,
				onClick: () => void grade(rating),
			}));
		}
		primary = null;
	};
	const grade = async (rating: Rating) => {
		if (busy) return;
		busy = true;
		for (const b of grades.querySelectorAll("button")) b.disabled = true;
		try { await ctx.onGrade(rating, detail); }
		catch (error) { busy = false; for (const b of grades.querySelectorAll("button")) b.disabled = false; message.textContent = errorText(error); }
	};
	const showButton = (text = "Show answer") => {
		const button = h("button", { type: "button", class: "mdr-btn mdr-primary", text, onClick: () => reveal(), "data-plugin-initial-focus": true });
		primary = () => reveal();
		return button;
	};
	const prompt = (text: string) => h("p", { class: "mdr-prompt", text });
	const pinyinHint = () => (item.pinyin && pinyinShown(deps, false) ? h("p", { class: "mdr-pinyin", text: item.pinyin }) : null);

	const build: Record<Channel, () => void> = {
		recognize() {
			if (item.kind === "grammar") {
				put(stage, prompt("What does this pattern do? Say it, then build one sentence with it."), h("p", { class: "mdr-hanzi-sm", lang: "zh-CN", text: item.pattern ?? "" }), h("p", { text: item.gloss }), showButton());
			} else {
				put(stage, h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: item.hanzi ?? item.pinyin ?? "" }), pinyinHint(), prompt("What does it mean?"), showButton());
			}
		},
		read() {
			const input = h("input", { class: "mdr-input", placeholder: "pinyin with tones: nǐ hǎo or ni3 hao3", "aria-label": "Pinyin", autocapitalize: "off", autocomplete: "off", spellcheck: false });
			const result = h("p", { role: "status" });
			const check = () => {
				if (revealed) return;
				if (!input.value.trim()) { reveal(); return; }
				const verdict = compareReading(input.value, item.pinyin ?? "");
				result.textContent = verdict === "exact" ? "Correct." : verdict === "tones" ? "Right sounds, but check the tones." : "Not quite.";
				reveal(suggestFromReading(verdict), { typed: input.value.slice(0, 80), verdict });
			};
			input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
			put(stage, h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: item.hanzi ?? "" }), prompt("How is it pronounced? Type the pinyin with tone marks or numbers."),
				h("div", { class: "mdr-form" }, input, h("button", { type: "button", class: "mdr-btn mdr-primary", text: input.value ? "Check" : "Check / show", onClick: check }), h("button", { type: "button", class: "mdr-btn", text: "Don't know", onClick: () => reveal(1) })), result);
			queueMicrotask(() => input.focus());
		},
		hear() {
			if (item.kind === "syllable" && item.pinyin) {
				const choices = ([1, 2, 3, 4] as Tone[]).filter(t => exemplar(item.pinyin!, t));
				const tone = choices[Math.floor(Math.random() * choices.length)] ?? 1;
				syllableTone = tone;
				const text = exemplar(item.pinyin, tone)!;
				void deps.speak(text);
				put(stage, prompt(`Which tone is this ${item.pinyin}?`), h("button", { type: "button", class: "mdr-btn", text: "🔊 Play again", onClick: () => void deps.speak(text) }),
					h("div", { class: "mdr-choices" }, choices.map(t => h("button", { type: "button", class: "mdr-btn mdr-choice", text: `${applyTone(item.pinyin!, t)}`, onClick: () => reveal(t === tone ? 3 : 1, { chosen: t, tone }) }))));
				return;
			}
			const text = speakable(item);
			if (text) void deps.speak(text);
			put(stage, prompt("Listen. What does it mean?"),
				h("div", { class: "mdr-actions" },
					h("button", { type: "button", class: "mdr-btn", text: "🔊 Play again", onClick: () => text && void deps.speak(text) }),
					h("button", { type: "button", class: "mdr-btn", text: "🐢 Slower", onClick: () => text && void deps.speak(text, { rate: 90 }) })),
				showButton());
		},
		say() {
			let target: TrainerTarget | null = null;
			let promptText = "";
			if (item.kind === "syllable" && item.pinyin) {
				const choices = ([1, 2, 3, 4] as Tone[]).filter(t => exemplar(item.pinyin!, t));
				syllableTone = choices[Math.floor(Math.random() * choices.length)] ?? 1;
				target = syllableTarget(item.pinyin, syllableTone);
				promptText = `Say ${applyTone(item.pinyin, syllableTone)} with the right tone.`;
			} else if (item.hanzi && item.pinyin && splitPinyin(item.pinyin).length <= 3 && splitPinyin(item.pinyin).every(s => stripTone(s).base)) {
				target = phraseTarget(item.hanzi, item.pinyin);
				promptText = `How do you say “${item.gloss}”?`;
			} else promptText = `How do you say “${item.gloss}”? Say it aloud, then check.`;
			put(stage, prompt(promptText));
			if (target) {
				const box = h("div", {});
				// The hanzi stays hidden until the learner reveals; the model button is withheld for the same reason.
				const panel = mountRecordPanel(box, deps, { ...target, label: item.kind === "syllable" ? target.label : "Pitch target" }, (result: TrainerResult) => {
					suggested = suggestFromPitch(result.score);
					detail = { ...detail, pitch: result.score };
					const best = grades.querySelector<HTMLElement>(`[data-rating="${suggested}"]`);
					if (revealed) { for (const b of grades.querySelectorAll<HTMLElement>("button")) b.dataset.suggested = String(b === best); }
				}, { hear: false });
				cleanups.push(() => panel.dispose());
				stage.append(box);
				put(stage, h("p", { class: "mdr-muted", text: "Record to see your pitch contour, then reveal the answer and grade yourself. No microphone? Just reveal." }), showButton("Show answer / skip mic"));
			} else put(stage, showButton());
		},
		write() {
			const char = [...(item.hanzi ?? "")][0];
			if (!char) { put(stage, prompt("Nothing to write here."), showButton()); return; }
			put(stage, prompt(`Write the character for “${item.gloss}”${item.pinyin ? ` (${item.pinyin})` : ""}. Draw each stroke in order.`));
			const box = h("div", { class: "mdr-actions" });
			const status = h("p", { class: "mdr-muted", role: "status" }, "Loading strokes…");
			stage.append(box, status);
			let gaveUp = false;
			void createWriter(deps, char, { showOutline: false, showCharacter: false }).then(w => {
				if (deps.signal.aborted) { w.dispose(); return; }
				cleanups.push(() => w.dispose());
				box.append(w.element);
				status.textContent = "Draw the strokes. After two misses the next stroke is hinted.";
				const giveUp = h("button", { type: "button", class: "mdr-btn", text: "Give up", onClick: () => { gaveUp = true; w.reveal(); reveal(1, { gaveUp: 1 }); giveUp.hidden = true; } });
				stage.append(giveUp);
				void w.quiz({ onMistake: n => { status.textContent = `${n} mistake${n === 1 ? "" : "s"}`; } }).then(({ mistakes }) => {
					if (gaveUp || revealed) return;
					status.textContent = mistakes === 0 ? "Perfect." : `Done with ${mistakes} mistake${mistakes === 1 ? "" : "s"}.`;
					giveUp.hidden = true;
					reveal(suggestFromMistakes(mistakes), { mistakes });
				});
			}).catch(error => { status.textContent = errorText(error); stage.append(showButton("Show answer")); });
		},
	};
	build[channel]();

	const onKey = (event: KeyboardEvent) => {
		const target = event.target as HTMLElement | null;
		if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (!revealed && (event.key === " " || event.key === "Enter") && primary) { event.preventDefault(); primary(); return; }
		if (revealed && /^[1-4]$/.test(event.key)) { event.preventDefault(); void grade(Number(event.key) as Rating); }
	};
	document.addEventListener("keydown", onKey);
	cleanups.push(() => document.removeEventListener("keydown", onKey), () => deps.stopAudio());
	return () => { for (const c of cleanups) c(); };
}
