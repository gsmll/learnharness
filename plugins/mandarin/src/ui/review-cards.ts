import { exemplar } from "../drills.ts";
import { similarity } from "../journey/core.ts";
import { applyTone, splitPinyin, stripTone, type Tone } from "../pinyin.ts";
import { RATING_LABELS, compareReading, suggestFromMistakes, suggestFromPitch, suggestFromReading } from "../review-logic.ts";
import type { Channel, Item, Rating } from "../types.ts";
import type { Deps } from "./context.ts";
import { errorText, h, put } from "./dom.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";
import { rotateVoice, speakWithVoice } from "./shared.ts";
import { createWriter } from "./writer.ts";

export interface CardContext {
	deps: Deps;
	item: Item;
	channel: Channel;
	onGrade(rating: Rating, detail?: Record<string, number | string>): Promise<void>;
}

const CHANNEL_LABEL: Record<Channel, string> = { recognize: "Recognize", read: "Read aloud (pinyin)", hear: "Listen", say: "Say it", write: "Write", respond: "Respond (scene)" };

/** Suggested grade from the two independent pronunciation verdicts. Good requires both; a failed tone is never Good. */
function suggestFromSpeech(result: { pass: boolean; score: number; tonesPass?: boolean; soundsPass?: boolean; tonesScored?: boolean }): Rating {
	if (result.pass && (result.tonesPass !== false) && (result.soundsPass !== false)) return 3;
	if ((result.tonesPass === true && result.soundsPass === true) || result.score >= 70) return 2;
	return 1;
}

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
export function answerBlock(deps: Deps, item: Item, syllableTone?: Tone, channel?: Channel): HTMLElement {
	const respondScene = channel === "respond" && item.scene;
	const main = respondScene
		? h("div", {},
			h("p", { class: "mdr-muted", text: `${item.scene!.who} said:` }),
			h("div", { class: "mdr-hanzi-md", lang: "zh-CN", text: item.scene!.say.h }),
			h("p", { class: "mdr-pinyin", text: item.scene!.say.p }),
			h("p", { text: item.scene!.say.g }),
			h("p", { class: "mdr-muted", text: "Any of these replies is a good answer:" }))
		: item.kind === "grammar"
			? h("div", {}, h("p", { class: "mdr-prompt", text: item.gloss }), item.pattern ? h("p", { class: "mdr-hanzi-sm", lang: "zh-CN", text: item.pattern }) : null)
			: h("div", {}, item.hanzi ? h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: item.hanzi }) : null,
				h("p", { class: "mdr-prompt", text: item.kind === "syllable" && item.pinyin ? (syllableTone ? applyTone(item.pinyin, syllableTone) : item.pinyin) : (item.pinyin ?? "") }),
				h("p", { text: item.gloss }));
	return h("div", { class: "mdr-answer" },
		main,
		item.note ? h("p", { class: "mdr-note", text: item.note }) : null,
		(item.examples ?? []).map(e => h("p", { class: "mdr-example" }, h("span", { lang: "zh-CN", text: e.h }), " ", h("span", { class: "mdr-pinyin", text: e.p }), " — ", e.g)),
		item.scene ? h("div", { class: "mdr-scene-options" }, h("p", { class: "mdr-muted", text: "Any of these is a good reply:" }), item.scene.options.map(option => h("div", { class: "mdr-example" }, h("span", { lang: "zh-CN", text: option.h }), " ", h("span", { class: "mdr-pinyin", text: option.p }), " — ", option.g))) : null,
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
	const char = item.kind === "character" || (item.kind === "word" && [...(item.hanzi ?? "")].length === 1) ? [...(item.hanzi ?? "")][0] : undefined;
	if (char) {
		const demo = h("div", { class: "mdr-intro-strokes" }, h("p", { class: "mdr-muted", text: "Watch the stroke order first. Writing opens from day 3; it is optional in settings." }));
		body.insertBefore(demo, body.lastElementChild);
		void createWriter(deps, char, { showOutline: false, showCharacter: true }).then(writer => {
			demo.append(writer.element, h("button", { type: "button", class: "mdr-btn", text: "↻ Animate again", onClick: () => void writer.animate() }));
			void writer.animate();
		}).catch(error => { demo.append(h("p", { class: "mdr-muted", text: errorText(error) })); });
	}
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
		suggested = suggestion ?? suggested;
		detail = { ...detail, ...extra };
		put(answer, answerBlock(deps, item, syllableTone, channel));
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
				put(stage, h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: item.hanzi ?? item.pinyin ?? "" }), prompt("What does it mean?"), showButton());
			}
		},
		read() {
			const input = h("input", { class: "mdr-input", placeholder: "pinyin with tones: nǐ hǎo or ni3 hao3", "aria-label": "Pinyin", autocapitalize: "off", autocomplete: "off", spellcheck: false });
			const result = h("p", { role: "status" });
			const check = () => {
				if (revealed) return;
				if (!input.value.trim()) { reveal(); return; }
				const verdict = compareReading(input.value, item.readings && item.readings.length ? item.readings : item.pinyin ?? "");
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
				const voice = rotateVoice(deps, "hear");
				void deps.speak(text, voice ? { voice } : {});
				put(stage, prompt(`Which tone is this ${item.pinyin}?`), h("button", { type: "button", class: "mdr-btn", text: "🔊 Play again", onClick: () => void deps.speak(text, voice ? { voice } : {}) }),
					h("div", { class: "mdr-choices" }, choices.map(t => h("button", { type: "button", class: "mdr-btn mdr-choice", text: `${applyTone(item.pinyin!, t)}`, onClick: () => reveal(t === tone ? 3 : 1, { chosen: t, tone }) }))));
				return;
			}
			const text = speakable(item);
			const voice = rotateVoice(deps, "hear");
			const single = item.hanzi && [...item.hanzi].length === 1;
			if (text) void deps.speak(text, voice ? { voice } : {});
			put(stage, prompt(single ? "Listen. One syllable can be several words; answer with the meaning this item is learning." : "Listen. What does it mean?"),
				h("div", { class: "mdr-actions" },
					h("button", { type: "button", class: "mdr-btn", text: "🔊 Play again", onClick: () => text && void deps.speak(text, voice ? { voice } : {}) }),
					h("button", { type: "button", class: "mdr-btn", text: "🐢 Slower", onClick: () => text && void deps.speak(text, { rate: 90, ...(voice ? { voice } : {}) }) })),
				showButton());
		},
		say() {
			let target: { hanzi: string; pinyin?: string } | null = null;
			let promptText = "";
			if (item.kind === "syllable" && item.pinyin) {
				const choices = ([1, 2, 3, 4] as Tone[]).filter(t => exemplar(item.pinyin!, t));
				syllableTone = choices[Math.floor(Math.random() * choices.length)] ?? 1;
				target = { hanzi: exemplar(item.pinyin, syllableTone)!, pinyin: applyTone(item.pinyin, syllableTone) };
				promptText = `Say ${applyTone(item.pinyin, syllableTone)} with the right tone.`;
			} else if (item.hanzi && item.pinyin) target = { hanzi: item.hanzi, pinyin: item.pinyin };
			if (!promptText) promptText = `How do you say “${item.gloss}”?`;
			put(stage, prompt(promptText));
			if (target) {
				const host = h("div", {});
				const panel: SayItHandle = mountSayIt(host, {
					target,
					call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
					speak: deps.speak,
					signal: deps.signal,
					range: deps.state.settings.calibration,
					showTarget: false,
					hideHear: true,
					onResult: reply => {
						const result = reply.result as typeof reply.result & { tonesPass?: boolean; soundsPass?: boolean; tonesScored?: boolean };
						suggested = suggestFromSpeech(result);
						detail = { ...detail, pitch: result.score, ...(result.tone !== null ? { tone: result.tone } : {}), ...(result.tonesPass !== undefined ? { tonesPass: String(result.tonesPass) } : {}), ...(result.soundsPass !== undefined ? { soundsPass: String(result.soundsPass) } : {}) };
						const verdicts = h("p", { class: "mdr-say-verdicts" },
							h("span", { class: "mdr-badge", "data-ok": String(result.soundsPass !== false), text: `Sounds ${result.soundsPass === false ? "need work" : "clear"}` }), " ",
							h("span", { class: "mdr-badge", "data-ok": String(result.tonesPass !== false), text: result.tonesScored === false ? "Tones not scored" : `Tones ${result.tonesPass === false ? "need work" : "clear"}` }));
						stage.append(verdicts);
						if (revealed) { for (const b of grades.querySelectorAll<HTMLElement>("button")) b.dataset.suggested = String(b.dataset.rating === String(suggested)); }
					},
				});
				cleanups.push(() => panel.dispose());
				stage.append(host);
				put(stage, h("p", { class: "mdr-muted", text: "Record to check the sounds and tones, then reveal the answer and grade yourself. No microphone? Just reveal." }), showButton("Show answer / skip mic"));
			} else put(stage, showButton());
		},
		respond() {
			const scene = item.scene;
			if (scene) {
				const voice = rotateVoice(deps, "respond");
				void deps.speak(scene.say.h, voice ? { voice } : {});
				const input = h("input", { class: "mdr-input", lang: "zh-CN", placeholder: "Type your reply in Chinese or pinyin", "aria-label": "Your reply" });
				const result = h("p", { role: "status" });
				const options = scene.options;
				const check = () => {
					if (revealed) return;
					const text = input.value.trim();
					if (!text) { reveal(); return; }
					let best = 0, bestId = "";
					for (const option of options) {
						const score = similarity(text, { h: option.h, p: option.p, g: option.g });
						if (score > best) { best = score; bestId = option.id; }
					}
					const verdict = best >= 0.78 ? "matched" : best >= 0.5 ? "close" : "none";
					result.textContent = verdict === "matched" ? "That works." : verdict === "close" ? "Close; a native would still understand the gist." : "That would probably not land. Compare with the listed lines.";
					reveal(verdict === "matched" ? 3 : verdict === "close" ? 2 : 1, { match: Math.round(best * 100), ...(bestId ? { option: bestId } : {}) });
				};
				input.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); check(); } });
				const replay = h("button", { type: "button", class: "mdr-btn", text: "🔊 Hear it again", onClick: () => void deps.speak(scene.say.h, voice ? { voice } : {}) });
				put(stage,
					h("p", { class: "mdr-prompt", text: `${scene.who} · ${scene.title}` }),
					h("p", { text: scene.scene }),
					h("div", { class: "mdr-actions" }, replay),
					prompt("What do you say? Type it, or say it and dictate."),
					h("div", { class: "mdr-form" }, input, h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Check", onClick: check }), showButton("Show possible replies")),
					result);
				queueMicrotask(() => input.focus());
				return;
			}
			const target = item.hanzi && item.pinyin ? { hanzi: item.hanzi, pinyin: item.pinyin } : null;
			put(stage, prompt(`How do you say “${item.gloss}”? Say it or type it, then reveal.`));
			const input = h("input", { class: "mdr-input", lang: "zh-CN", placeholder: "Type your sentence (not required)", "aria-label": "Your sentence" });
			const host = h("div", {});
			if (target) {
				const panel = mountSayIt(host, {
					target,
					call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
					speak: deps.speak, signal: deps.signal, range: deps.state.settings.calibration,
					showTarget: false, hideHear: true,
					onResult: reply => {
						const result = reply.result as typeof reply.result & { tonesPass?: boolean; soundsPass?: boolean; tonesScored?: boolean };
						suggested = suggestFromSpeech(result);
						detail = { ...detail, pitch: result.score };
						if (revealed) for (const b of grades.querySelectorAll<HTMLElement>("button")) b.dataset.suggested = String(b.dataset.rating === String(suggested));
					},
				});
				cleanups.push(() => panel.dispose());
				stage.append(host);
			}
			put(stage, h("div", { class: "mdr-form" }, input), showButton("Show answer"));
		},
		write() {
			const char = [...(item.hanzi ?? "")][0];
			if (!char) { put(stage, prompt("Nothing to write here."), showButton()); return; }
			put(stage, prompt(`Write the character for “${item.gloss}”${item.pinyin ? ` (${item.pinyin})` : ""}. Watch the stroke order first.`));
			const box = h("div", { class: "mdr-writer-box" });
			const status = h("p", { class: "mdr-muted", role: "status" }, "Loading strokes…");
			const demoButton = h("button", { type: "button", class: "mdr-btn", text: "▶ Animate strokes" });
			const startButton = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Start writing", disabled: true });
			stage.append(box, h("div", { class: "mdr-actions" }, demoButton, startButton), status);
			let gaveUp = false;
			void createWriter(deps, char, { showOutline: false, showCharacter: true }).then(w => {
				if (deps.signal.aborted) { w.dispose(); return; }
				cleanups.push(() => w.dispose());
				box.append(w.element);
				startButton.disabled = false;
				status.textContent = "Watch once, then draw each stroke in order. After two misses the next stroke is hinted.";
				demoButton.addEventListener("click", () => void w.animate());
				startButton.addEventListener("click", () => {
					startButton.disabled = true; demoButton.disabled = true;
					w.hide();
					const giveUp = h("button", { type: "button", class: "mdr-btn", text: "Give up", onClick: () => { gaveUp = true; w.reveal(); reveal(1, { gaveUp: 1 }); giveUp.hidden = true; } });
					stage.append(giveUp);
					void w.quiz({ onMistake: n => { status.textContent = `${n} mistake${n === 1 ? "" : "s"}`; } }).then(({ mistakes }) => {
						if (gaveUp || revealed) return;
						status.textContent = mistakes === 0 ? "Perfect." : `Done with ${mistakes} mistake${mistakes === 1 ? "" : "s"}.`;
						giveUp.hidden = true;
						reveal(suggestFromMistakes(mistakes), { mistakes });
					});
				});
				void w.animate();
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
