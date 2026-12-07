import { exemplar, makeQuestion, type ChoiceQuestion, type DrillKind } from "../drills.ts";
import { FINALS, INITIALS, SYLLABLES, applyTone, chartCell, parseSyllable, type Tone } from "../pinyin.ts";
import type { Deps } from "./context.ts";
import { clear, h, put } from "./dom.ts";
import { mountToneTrainer } from "./tone-trainer.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";

const CONSONANTS = INITIALS.filter(i => i !== "y" && i !== "w");

/** Zero-initial spelling for a final: i → yi, u → wu, ü → yu, ... (null when the inventory has none). */
export function zeroInitialSpelling(final: string): string | null {
	return SYLLABLES.find(s => { const p = parseSyllable(s); return p?.initial === "" && p.final === final; }) ?? null;
}

/** Which tone to speak for a chart syllable: the chosen tone if an exemplar exists, else the nearest that does. */
export function chartExemplar(syllable: string, tone: Tone): { hanzi: string; tone: Tone } | null {
	for (const t of [tone, 1, 2, 3, 4] as Tone[]) {
		const hanzi = exemplar(syllable, t);
		if (hanzi) return { hanzi, tone: t };
	}
	return null;
}

function mountChart(container: HTMLElement, deps: Deps): () => void {
	let tone: Tone = 1;
	const table = h("table", { class: "mdr-chart" });
	const info = h("p", { class: "mdr-muted", role: "status" }, "Click a syllable to hear it.");
	const toneButtons = ([1, 2, 3, 4] as Tone[]).map(t => h("button", {
		type: "button", class: "mdr-btn", "aria-pressed": t === tone ? "true" : "false", text: `tone ${t}`,
		onClick: () => { tone = t; toneButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === t))); render(); },
	}));
	const cell = (syllable: string | null) => {
		if (!syllable) return h("td", {});
		const found = chartExemplar(syllable, tone);
		const label = found ? applyTone(syllable, found.tone) : syllable;
		const button = h("button", {
			type: "button", disabled: !found, title: found ? `${label} (${found.hanzi})` : `${syllable}: no example available`,
			text: label,
			onClick: () => {
				if (!found) return;
				button.dataset.playing = "true";
				info.textContent = `${label}${found.tone !== tone ? ` (no tone ${tone} exists; playing tone ${found.tone})` : ""} · spoken as ${found.hanzi}`;
				void deps.speak(found.hanzi).finally(() => { delete button.dataset.playing; });
			},
		});
		return h("td", {}, button);
	};
	const render = () => {
		clear(table);
		table.append(
			h("thead", {}, h("tr", {}, h("th", { text: "" }), FINALS.map(f => h("th", { scope: "col", text: f })))),
			h("tbody", {},
				h("tr", {}, h("th", { class: "mdr-chart-row", scope: "row", title: "No initial (y/w spellings)", text: "∅" }), FINALS.map(f => cell(zeroInitialSpelling(f)))),
				CONSONANTS.map(initial => h("tr", {}, h("th", { class: "mdr-chart-row", scope: "row", text: initial }), FINALS.map(f => cell(chartCell(initial, f))))),
			),
		);
	};
	render();
	container.append(
		h("p", { class: "mdr-muted", text: "Initials down the side, finals across. The ∅ row shows syllables with no initial, spelled with y- or w-. Cells show the pinyin as written (ju/qu/xu hide the ü). Syllables are spoken through a common character that has that reading." }),
		h("div", { class: "mdr-tone-pick" }, h("span", { class: "mdr-muted", text: "Tone:" }), toneButtons),
		info, h("div", { class: "mdr-chart-wrap" }, table),
	);
	return () => {};
}

const DRILLS: { id: DrillKind; label: string; hint: string }[] = [
	{ id: "tone", label: "Four tones", hint: "Hear one syllable; name its tone." },
	{ id: "tone-neutral", label: "Four tones + neutral", hint: "Adds the neutral tone (吗, 呢, 吧, 的, 了)." },
	{ id: "minimal-tone", label: "Tone pairs (mā / má)", hint: "Two tones of one syllable; pick the one you heard." },
	{ id: "contrast", label: "Sound pairs (zh/z, x/sh, an/ang…)", hint: "Initial and final contrasts that English ears merge." },
	{ id: "sandhi-3-3", label: "Sandhi: 3rd + 3rd", hint: "你好 is said ní hǎo." },
	{ id: "sandhi-yi", label: "Sandhi: 一", hint: "yī changes to yí / yì before another tone." },
	{ id: "sandhi-bu", label: "Sandhi: 不", hint: "bù becomes bú before a 4th tone." },
];

function mountListen(container: HTMLElement, deps: Deps): () => void {
	let kind: DrillKind = "tone";
	let question: ChoiceQuestion | null = null;
	let answered = false;
	let correct = 0, total = 0, streak = 0;
	const picker = h("select", { class: "mdr-input", "aria-label": "Drill" }, DRILLS.map(d => h("option", { value: d.id, text: d.label })));
	const hint = h("p", { class: "mdr-muted" }, DRILLS[0]!.hint);
	const stage = h("div", { class: "mdr-drill", "aria-live": "polite" });
	const next = () => {
		question = makeQuestion(kind, Math.random);
		answered = false;
		render();
		void deps.speak(question.audio);
	};
	const answer = (key: string, button: HTMLElement) => {
		if (!question || answered) return;
		answered = true; total++;
		const right = key === question.answer;
		if (right) { correct++; streak++; } else streak = 0;
		button.dataset.state = right ? "right" : "wrong";
		for (const b of stage.querySelectorAll<HTMLElement>(".mdr-choice")) if (b.dataset.key === question.answer) b.dataset.state = "right";
		render(true, right);
	};
	const render = (revealed = false, right = false) => {
		clear(stage);
		if (!question) { stage.append(h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Start drill", onClick: next })); return; }
		const q = question;
		put(stage,
			h("div", { class: "mdr-drill-stage" },
				h("button", { type: "button", class: "mdr-btn", text: "🔊 Play", "aria-label": "Play the audio again", onClick: () => void deps.speak(q.audio) }),
				h("strong", { text: q.prompt }),
				q.display ? h("span", { class: "mdr-hanzi-sm", lang: "zh-CN", text: q.display }) : null,
			),
			h("div", { class: "mdr-choices", role: "group", "aria-label": "Answers" }, q.options.map(o => {
				const button = h("button", { type: "button", class: "mdr-btn mdr-choice", "data-key": o.key, text: o.label, onClick: () => answer(o.key, button) });
				if (revealed && o.key === q.answer) button.dataset.state = "right";
				return button;
			})),
			revealed ? h("div", { class: "mdr-reveal" }, h("p", { text: `${right ? "Correct. " : "Not quite. "}${q.explain}` }), h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Next", onClick: next, "data-plugin-initial-focus": true })) : null,
			h("p", { class: "mdr-score-line", text: `${correct}/${total} correct${streak > 1 ? ` · streak ${streak}` : ""}` }),
		);
	};
	picker.addEventListener("change", () => {
		kind = picker.value as DrillKind;
		hint.textContent = DRILLS.find(d => d.id === kind)!.hint;
		question = null; render();
	});
	render();
	container.append(h("div", { class: "mdr-toolbar" }, picker), hint, stage);
	return () => deps.stopAudio();
}

interface KnownWord { hanzi: string; pinyin?: string; gloss: string; mastery: string }

function mountSayPractice(container: HTMLElement, deps: Deps): () => void {
	let sayIt: SayItHandle | null = null;
	const hanzi = h("input", { class: "mdr-input", placeholder: "汉字 or a sentence", "aria-label": "Target hanzi", value: "你好", lang: "zh-CN" });
	const pinyin = h("input", { class: "mdr-input", placeholder: "pinyin (optional, e.g. nǐ hǎo)", "aria-label": "Target pinyin", value: "nǐ hǎo" });
	const known = h("select", { class: "mdr-input", "aria-label": "Load a word you are studying" }, h("option", { value: "", text: "Pick a word you are studying…" }));
	const panel = h("div", {});
	const status = h("p", { class: "mdr-muted", role: "status" });
	const load = () => {
		const text = hanzi.value.trim();
		if (!text) { status.textContent = "Type something to say first."; return; }
		sayIt?.setTarget({ hanzi: text, ...(pinyin.value.trim() ? { pinyin: pinyin.value.trim() } : {}) });
		status.textContent = `Target: ${text}${pinyin.value.trim() ? ` (${pinyin.value.trim()})` : ""}`;
	};
	const loadButton = h("button", { type: "button", class: "mdr-btn", text: "Load target", onClick: load });
	known.addEventListener("change", () => {
		const found = knownWords.find(word => word.hanzi === known.value);
		if (!found) return;
		hanzi.value = found.hanzi;
		pinyin.value = found.pinyin ?? "";
		load();
	});
	let knownWords: KnownWord[] = [];
	void deps.call<KnownWord[]>("known.words").then(words => {
		if (deps.signal.aborted) return;
		knownWords = words.slice(0, 200);
		for (const word of knownWords) known.append(h("option", { value: word.hanzi, text: `${word.hanzi}${word.pinyin ? ` ${word.pinyin}` : ""} · ${word.gloss.slice(0, 40)}` }));
	}).catch(() => {});
	sayIt = mountSayIt(panel, {
		target: { hanzi: "你好", pinyin: "nǐ hǎo" },
		call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
		speak: deps.speak,
		signal: deps.signal,
		range: deps.state.settings.calibration,
	});
	container.append(
		h("div", { class: "mdr-section" },
			h("h3", { class: "mdr-h3", text: "Say anything" }),
			h("p", { class: "mdr-muted", text: "Type a word or sentence, hear it, then record it. The text is checked against your pitch and against what a local speech model hears — both on this machine." }),
			h("div", { class: "mdr-say-form" }, hanzi, pinyin, loadButton),
			known, status, panel));
	return () => sayIt?.dispose();
}

const SUBTABS = [
	{ id: "chart", label: "Pinyin chart", mount: mountChart },
	{ id: "listen", label: "Listening drills", mount: mountListen },
	{ id: "speak", label: "Tone trainer (mic)", mount: mountToneTrainer },
	{ id: "practice", label: "Say anything", mount: mountSayPractice },
] as const;
let lastSub: (typeof SUBTABS)[number]["id"] = "chart";

export function mountSounds(container: HTMLElement, deps: Deps): () => void {
	let cleanup: (() => void) | undefined;
	const seg = h("div", { class: "mdr-seg", role: "group", "aria-label": "Sounds sections" });
	const body = h("div", {});
	const show = (id: (typeof SUBTABS)[number]["id"]) => {
		cleanup?.();
		lastSub = id;
		clear(body);
		for (const b of seg.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.sub === id));
		cleanup = SUBTABS.find(s => s.id === id)!.mount(body, deps);
	};
	for (const sub of SUBTABS) seg.append(h("button", { type: "button", "data-sub": sub.id, "aria-pressed": "false", text: sub.label, onClick: () => show(sub.id) }));
	put(container,
		h("p", { class: "mdr-muted", text: "Pinyin sounds and tones. Audio is synthesised on this Mac (macOS voices). Seed material is unverified; trust a teacher over it." }),
		deps.state.ttsAvailable ? null : h("p", { class: "mdr-error", role: "alert", text: "Text-to-speech needs macOS. Audio is unavailable on this system, so the charts and drills are silent." }),
		seg, body,
	);
	show(lastSub);
	return () => cleanup?.();
}
