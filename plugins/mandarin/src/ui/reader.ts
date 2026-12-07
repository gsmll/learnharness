import type { PluginModelValue, PluginStandardComposerProps, PluginWidgetHandle } from "learnharness-plugin-api";
import type { StoryView, StorySummary } from "../reader.ts";
import type { ItemSummary, StoryLength } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, guarded, h, put } from "./dom.ts";
import { defaultModel } from "./models.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";

interface WordReply { hanzi: string; pinyin: string; gloss: string; mastery: string; inDeck: boolean; exposures: number }
type Token = StoryView["sentences"][number]["tokens"][number];

const LENGTHS: { id: StoryLength; label: string; hint: string }[] = [
	{ id: "short", label: "Short", hint: "about 120 characters" },
	{ id: "medium", label: "Medium", hint: "about 250 characters" },
	{ id: "long", label: "Long", hint: "about 450 characters" },
];
const SUGGESTIONS = ["a rainy afternoon", "a day at the market", "meeting a new friend", "a mystery", "a funny misunderstanding", "my family"];

// Survive leaving and re-entering the tab.
const remembered: { model?: PluginModelValue; story?: string; pinyin?: boolean; length: StoryLength } = { length: "medium" };
try { remembered.model = JSON.parse(localStorage.getItem("mandarin.model") ?? "null") ?? undefined; } catch { /* ignore */ }

const pct = (n: number | undefined) => (n === undefined ? "–" : `${n}%`);

export function mountReader(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const setup = h("div", {});
	const reading = h("div", {});
	const lookupBox = h("div", { class: "mdr-lookup", hidden: true, "aria-live": "polite" });
	const composerBox = h("div", { class: "mdr-composer" });

	let model: PluginModelValue | undefined = remembered.model;
	let thinking: PluginStandardComposerProps["thinking"]["value"];
	let draft = "";
	let busy = false;
	let story: StoryView | null = null;
	let pinyinOn = remembered.pinyin ?? deps.state.settings.pinyinDisplay === "show";
	let slow = false;
	let gistRevealed = false;
	let gistDraft = "";
	let answers: string[] = [];
	let activeSentence = -1;
	let playToken = 0;
	let composer: PluginWidgetHandle<PluginStandardComposerProps> | undefined;
	let pollTimer: ReturnType<typeof setTimeout> | undefined;
	let sayIt: SayItHandle | null = null;
	let sayDetails: HTMLDetailsElement | null = null;
	let signature = "";

	const sentencePinyin = (sentence: StoryView["sentences"][number]): string | undefined =>
		sentence.tokens.map(token => token.pinyin).filter(Boolean).join(" ") || undefined;
	const revealSay = (target: { hanzi: string; pinyin?: string }) => {
		if (!sayIt || !sayDetails) return;
		sayIt.setTarget(target);
		sayDetails.open = true;
		sayDetails.scrollIntoView({ block: "nearest", behavior: "smooth" });
	};

	const modelValue = () => model && { provider: model.provider, id: model.id, ...(thinking ? { thinkingLevel: thinking } : {}) };
	const questionsOpen = () => !!story && story.status === "ready" && story.questions.length > 0 && story.check?.status !== "succeeded" && story.check?.status !== "running";
	const awaitingAnswer = () => (questionsOpen() ? answers.length < story!.questions.length : false);

	const composerProps = (): PluginStandardComposerProps => ({
		composer: {
			value: draft, onChange: v => { draft = v; syncComposer(); }, onSend: () => void submit(),
			busy, onStop: () => { stopReading(); },
			canSend: !busy && (story && story.status === "ready" ? awaitingAnswer() && !!draft.trim() : true),
			placeholder: story && story.status === "ready"
				? awaitingAnswer() ? `Answer question ${answers.length + 1} (type or dictate), then Send` : "Pick the model here for checking answers"
				: "Topic or genre (optional, type or dictate), then Send to write a story",
		},
		model: { value: model, onChange: v => { model = v; thinking = undefined; remembered.model = v; try { localStorage.setItem("mandarin.model", JSON.stringify(v)); } catch { /* ignore */ } syncComposer(); } },
		thinking: { model, value: thinking, onChange: v => { thinking = v; syncComposer(); } },
		dictation: { onTranscript: t => { draft += (draft ? " " : "") + t; syncComposer(); } },
	});
	const syncComposer = () => { if (!signal.aborted) composer?.update(composerProps()); };

	// ---- audio ------------------------------------------------------------------------------------
	const stopReading = () => { playToken++; activeSentence = -1; deps.stopAudio(); markActive(); };
	function markActive() {
		for (const el of reading.querySelectorAll<HTMLElement>(".mdr-sent")) el.dataset.active = String(Number(el.dataset.index) === activeSentence);
		const playing = activeSentence >= 0;
		const play = reading.querySelector<HTMLButtonElement>("[data-role='play']");
		if (play) { play.textContent = playing ? "■ Stop" : "▶ Read aloud"; }
	}
	const readAloud = async (from = 0) => {
		if (!story) return;
		const token = ++playToken;
		deps.stopAudio();
		for (let i = from; i < story.sentences.length; i++) {
			if (token !== playToken || signal.aborted) return;
			activeSentence = i; markActive();
			await deps.speak(story.sentences[i]!.text, slow ? { rate: 100 } : undefined);
		}
		if (token === playToken) { activeSentence = -1; markActive(); }
	};

	// ---- data flow --------------------------------------------------------------------------------
	const load = async (id: string) => {
		const view = await deps.call<StoryView>("reader.get", { id });
		if (signal.aborted) return;
		const changed = !story || story.id !== id;
		if (changed) { gistRevealed = !!view.gist; gistDraft = view.gist ?? ""; answers = view.check?.answers ?? []; stopReading(); lookupBox.hidden = true; }
		story = view;
		remembered.story = id;
		const next = JSON.stringify([view.id, view.status, view.check?.status, view.readCount, answers.length, gistRevealed, view.coverageNow?.knownPct]);
		if (changed || next !== signature) { signature = next; render(); }
		if (changed) showSetup();
		syncComposer();
		clearTimeout(pollTimer);
		if (view.status === "running" || view.check?.status === "running") pollTimer = setTimeout(() => void guarded(message, () => load(id)), 1500);
	};

	const generate = (topic: string, length: StoryLength) => guarded(message, async () => {
		const m = modelValue();
		if (!m) throw new Error("Choose a model in the picker below first. Nothing runs until you press Send.");
		busy = true; syncComposer();
		try {
			const summary = await deps.call<StorySummary>("reader.generate", { requestId: crypto.randomUUID(), topic: topic.trim() || undefined, length, model: m });
			draft = "";
			story = null; signature = "";
			await load(summary.id);
		} finally { busy = false; syncComposer(); }
	});

	const submit = async () => {
		if (busy) return;
		if (!story || story.status !== "ready") { await generate(draft, remembered.length); return; }
		if (!awaitingAnswer() || !draft.trim()) return;
		answers = [...answers, draft.trim()];
		draft = "";
		signature = ""; render(); syncComposer();
		if (answers.length === story.questions.length) await check();
	};

	const check = () => guarded(message, async () => {
		if (!story) return;
		const m = modelValue();
		if (!m) throw new Error("Choose a model in the picker below first.");
		busy = true; syncComposer();
		try { await deps.call("reader.check", { id: story.id, answers, model: m }); signature = ""; await load(story.id); }
		finally { busy = false; syncComposer(); }
	});

	const mine = (target: { word?: string; sentence?: string }, button: HTMLButtonElement) => guarded(message, async () => {
		if (!story) return;
		const result = await deps.call<{ added: ItemSummary[]; skipped: string[]; forecast?: { newToday: number; newLimit: number } }>("reader.mine", { id: story.id, ...target });
		button.textContent = result.added.length ? "Added ✓" : result.skipped.join("; ");
		button.disabled = true;
		if (result.added.length) deps.notify(`Added ${result.added[0]!.hanzi ?? "item"} to the new-item queue${result.forecast ? ` (${result.forecast.newToday}/${result.forecast.newLimit} introduced today)` : ""}.`);
	});

	const lookup = (word: string) => guarded(message, async () => {
		const info = await deps.call<WordReply>("reader.word", { word });
		if (signal.aborted) return;
		const add = h("button", { type: "button", class: "mdr-btn", text: info.inDeck ? "In your deck" : "＋ Mine word", disabled: info.inDeck, onClick: () => void mine({ word }, add) });
		lookupBox.hidden = false;
		clear(lookupBox);
		put(lookupBox,
			h("div", { class: "mdr-actions" },
				h("strong", { class: "mdr-hanzi-md", lang: "zh-CN", text: info.hanzi }), h("span", { class: "mdr-pinyin", text: info.pinyin }),
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it", text: "🔊", onClick: () => void deps.speak(word) }), add),
			h("div", { text: info.gloss || "No meaning found (download CC-CEDICT in the Library tab for full coverage)." }),
			h("div", { class: "mdr-muted", text: `Mastery: ${info.mastery}${info.exposures ? ` · read in ${info.exposures} stor${info.exposures === 1 ? "y" : "ies"}` : ""}` }));
	});

	// ---- rendering --------------------------------------------------------------------------------
	const renderToken = (t: Token) => {
		if (!t.han) return t.text;
		const body = pinyinOn && t.pinyin ? h("ruby", {}, t.text, h("rt", { text: t.pinyin })) : t.text;
		return h("button", { type: "button", class: "mdr-word", "data-status": t.status, "data-new": String(t.status === "new"), title: t.status === "unknown" ? "Not in your known words" : t.status === "new" ? "New word" : "Tap for meaning", onClick: () => void lookup(t.text) }, body);
	};

	const renderCoverage = (view: StoryView) => {
		const c = view.coverage;
		if (!c) return null;
		const now = view.coverageNow;
		return h("div", { class: "mdr-coverage", "data-met": String(c.met) },
			h("div", {}, h("strong", { text: `${pct(c.understoodPct)} known or taught` }), ` · ${pct(c.knownPct)} already known · target ${Math.round(c.target * 100)}% · `,
				h("span", { class: "mdr-badge", text: c.met ? "target met" : "below target" })),
			h("div", { class: "mdr-muted", text: `${c.total} words measured with ${c.segmenter === "cedict" ? "the full CC-CEDICT dictionary" : "the starter word list (download CC-CEDICT in Library for better segmentation)"}; ${c.declaredCount} new word${c.declaredCount === 1 ? "" : "s"} (cap ${c.declaredCap}); ${c.unexplained} undeclared outside your known words.${c.assumedStarter ? " You have reviewed few words, so the first starter words were assumed known." : ""}` }),
			c.unexplainedWords.length ? h("div", { class: "mdr-muted", text: `Beyond your list: ${c.unexplainedWords.join(" ")}` }) : null,
			now && (now.knownPct !== c.knownPct) ? h("div", { class: "mdr-muted", text: `With what you know now: ${pct(now.knownPct)} known.` }) : null);
	};

	const renderQuestions = (view: StoryView) => {
		if (!view.questions.length) return null;
		const state = view.check;
		const items = view.questions.map((q, i) => {
			const verdict = state?.verdicts?.[i];
			return h("li", {},
				h("div", { text: q.q }),
				answers[i] !== undefined ? h("div", { class: "mdr-muted", text: `Your answer: ${answers[i] || "(blank)"}` }) : i === answers.length && questionsOpen() ? h("div", { class: "mdr-muted", text: "← answer this one in the box at the bottom (type or dictate)" }) : null,
				verdict ? h("div", {}, h("span", { class: "mdr-badge", "data-ok": String(verdict.correct), text: verdict.correct ? "correct" : "not quite" }), " ", verdict.feedback) : null,
				verdict && view.reference?.[i] ? h("div", { class: "mdr-muted", text: `Reference: ${view.reference[i]!.answer}` }) : null);
		});
		return h("div", { class: "mdr-section" },
			h("h3", { class: "mdr-h3", text: "Comprehension questions" }), h("ol", {}, items),
			state?.status === "running" ? h("p", { class: "mdr-muted", text: "Checking your answers…" }) : null,
			state?.status === "failed" ? h("div", {}, h("p", { class: "mdr-error", role: "alert", text: state.error ?? "Checking failed." }), h("button", { type: "button", class: "mdr-btn", text: "Retry check", onClick: () => void check() })) : null,
			questionsOpen() && answers.length > 0 && answers.length < view.questions.length ? h("button", { type: "button", class: "mdr-btn", text: "Check the answers I have", onClick: () => { while (answers.length < view.questions.length) answers.push(""); void check(); } }) : null);
	};

	function render() {
		clear(reading);
		sayIt?.dispose();
		sayIt = null;
		sayDetails = null;
		const view = story;
		if (!view) return;
		if (view.status === "running") { put(reading, h("p", { class: "mdr-muted", text: "Writing your story and checking its coverage… (one model run on the model you chose, with one automatic correction round if too many words are outside your list)" })); return; }
		if (view.status === "failed") { put(reading, h("p", { class: "mdr-error", role: "alert", text: view.error ?? "The story failed." })); return; }
		const sentences = h("div", { class: "mdr-story mdr-hanzi-md", lang: "zh-CN" }, view.sentences.map((s, i) => h("span", { class: "mdr-sent", "data-index": i, "data-active": String(i === activeSentence) },
			s.tokens.map(renderToken), " ",
			h("button", { type: "button", class: "mdr-btn mdr-icon mdr-mini", "aria-label": "Read this sentence", title: "Read this sentence aloud", text: "🔊", onClick: () => void readAloud(i) }),
			h("button", { type: "button", class: "mdr-btn mdr-icon mdr-mini", "aria-label": "Check my pronunciation", title: "Record this sentence and check the sounds and tones", text: "🎙", onClick: () => revealSay({ hanzi: s.text, ...(sentencePinyin(s) ? { pinyin: sentencePinyin(s) } : {}) }) }),
			h("button", { type: "button", class: "mdr-btn mdr-icon mdr-mini", "aria-label": "Mine this sentence", title: "Add this sentence to your deck", text: "＋", onClick: (e: Event) => void mine({ sentence: s.text }, e.currentTarget as HTMLButtonElement) }), " ")));
		const gist = h("div", { class: "mdr-gist" },
			gistRevealed ? null : h("input", { class: "mdr-input", placeholder: "Guess the gist first (optional)…", "aria-label": "Your guess at the meaning", value: gistDraft, onInput: (e: Event) => { gistDraft = (e.target as HTMLInputElement).value; } }),
			gistRevealed ? null : h("button", { type: "button", class: "mdr-btn", text: "Reveal summary", onClick: () => {
				gistRevealed = true;
				if (gistDraft.trim() && story) void deps.call("reader.gist", { id: story.id, text: gistDraft.trim() });
				signature = ""; render();
			} }));
		const sayPanel = h("div", { class: "mdr-say-panel" });
		const firstSentence = view.sentences[0];
		if (firstSentence) {
			sayIt = mountSayIt(sayPanel, {
				target: { hanzi: firstSentence.text, ...(sentencePinyin(firstSentence) ? { pinyin: sentencePinyin(firstSentence) } : {}) },
				call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
				speak: deps.speak,
				signal: deps.signal,
				range: deps.state.settings.calibration,
			});
			sayDetails = h("details", { class: "mdr-section mdr-say-wrap" },
				h("summary", { text: "Say a sentence: check your pronunciation" }),
				h("p", { class: "mdr-muted", text: "Tap 🎙 next to a sentence to load it here, then record. Recognition and tone scoring run locally." }),
				sayPanel);
		}
		put(reading,
			h("h2", { class: "mdr-h2", lang: "zh-CN", text: view.title ?? "Story" }),
			renderCoverage(view),
			h("div", { class: "mdr-actions" },
				h("button", { type: "button", class: "mdr-btn mdr-primary", "data-role": "play", text: activeSentence >= 0 ? "■ Stop" : "▶ Read aloud", onClick: () => { if (activeSentence >= 0) stopReading(); else void readAloud(0); } }),
				h("button", { type: "button", class: "mdr-btn", "aria-pressed": String(slow), text: slow ? "Slow: on" : "Slow: off", onClick: () => { slow = !slow; signature = ""; render(); } }),
				h("button", { type: "button", class: "mdr-btn", "aria-pressed": String(pinyinOn), text: pinyinOn ? "Hide pinyin" : "Show pinyin", onClick: () => { pinyinOn = !pinyinOn; remembered.pinyin = pinyinOn; signature = ""; render(); } }),
				h("button", { type: "button", class: "mdr-btn", text: "New story", onClick: () => { stopReading(); story = null; remembered.story = undefined; signature = ""; render(); showSetup(); syncComposer(); } })),
			sentences,
			sayDetails,
			view.newWords.length ? h("div", { class: "mdr-chips" }, h("span", { class: "mdr-muted", text: "New words:" }), view.newWords.map(w => h("button", { type: "button", class: "mdr-chip", title: "Tap for meaning", onClick: () => void lookup(w.h), text: `${w.h} ${w.p} · ${w.g}` }))) : null,
			h("div", { class: "mdr-section" },
				h("h3", { class: "mdr-h3", text: "Gist" }), gist,
				gistRevealed ? h("div", {}, view.gist ? h("div", { class: "mdr-muted", text: `Your guess: ${view.gist}` }) : null, h("p", { text: view.summary }),
					h("details", {}, h("summary", { text: "Full translation" }), h("p", { class: "mdr-translation", text: view.english }))) : h("p", { class: "mdr-muted", text: "Read it first. The English summary stays hidden until you reveal it." })),
			renderQuestions(view),
			h("div", { class: "mdr-actions" },
				h("button", { type: "button", class: "mdr-btn", text: view.readCount ? `Finish reading again (${view.readCount} so far)` : "Finish reading", title: "Counts one exposure for each known word; it does not change your review cards.", onClick: (e: Event) => void guarded(message, async () => {
					const button = e.currentTarget as HTMLButtonElement;
					const r = await deps.call<{ exposed: number; readCount: number }>("reader.finish", { id: view.id });
					deps.notify(`Counted a reading: ${r.exposed} known words seen again.`);
					button.textContent = `Counted ✓ (${r.readCount})`;
				}) })));
	}

	const showSetup = () => {
		clear(setup);
		if (story) { setup.hidden = true; return; }
		setup.hidden = false;
		const seg = h("div", { class: "mdr-seg", role: "group", "aria-label": "Length" }, LENGTHS.map(l => h("button", {
			type: "button", "aria-pressed": String(remembered.length === l.id), title: l.hint, text: l.label,
			onClick: () => { remembered.length = l.id; for (const b of seg.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === l.label)); },
		})));
		const library = h("div", {});
		void deps.call<StorySummary[]>("reader.list").then(list => {
			if (signal.aborted) return;
			put(library, h("h3", { class: "mdr-h3", text: "Library" }), list.length ? null : h("p", { class: "mdr-muted", text: "No stories yet." }), list.map(s => h("div", { class: "mdr-row" },
				h("button", { type: "button", class: "mdr-row-main", onClick: () => void guarded(message, async () => { await load(s.id); showSetup(); }) },
					h("span", { class: "mdr-row-text" }, h("span", { lang: "zh-CN", text: s.title }), h("span", { class: "mdr-pinyin", text: `${s.topic || "free choice"} · ${s.length} · ${new Date(s.createdAt).toLocaleDateString()}${s.readCount ? ` · read ${s.readCount}×` : ""}` })),
					s.status === "ready" ? h("span", { class: "mdr-badge", "data-met": String(s.met), text: `${pct(s.understoodPct)} known or taught · ${pct(s.knownPct)} known${s.met ? "" : " · below target"}` }) : h("span", { class: "mdr-badge", text: s.status })),
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": `Delete ${s.title}`, text: "✕", onClick: () => void guarded(message, async () => { await deps.call("reader.delete", { id: s.id }); showSetup(); }) }))));
		}).catch(() => {});
		put(setup,
			h("h3", { class: "mdr-h3", text: "Write me a story" }),
			h("p", { class: "mdr-muted", text: "Type or dictate a topic or genre in the box at the bottom (or leave it empty to let the model choose), pick a length and the model, then press Send. About 98% of the words come from what you know, with a few new ones; the coverage is measured after the model returns, not trusted." }),
			h("div", { class: "mdr-chips" }, SUGGESTIONS.map(s => h("button", { type: "button", class: "mdr-chip", text: s, onClick: () => { draft = s; syncComposer(); } }))),
			seg, library);
	};

	put(container, h("section", { class: "mdr-section" }, h("h2", { class: "mdr-h2", text: "Read" }), message, setup, reading, lookupBox, h("div", { class: "mdr-section" }, composerBox)));
	composer = deps.ctx.ui.mountStandardComposer(composerBox, composerProps(), { signal });

	const onChange = (event: { topic: string; data?: unknown }) => { if (event.topic === "reader-changed" && story) void guarded(message, () => load(story!.id)); };
	const offNotification = deps.ctx.onNotification(onChange);
	const offResync = deps.ctx.onResync(() => { if (story) void guarded(message, () => load(story!.id)); });

	void guarded(message, async () => {
		if (!model) {
			const fallback = await defaultModel(deps, "write");
			if (fallback && !model) { model = fallback; syncComposer(); }
		}
		if (remembered.story) { try { await load(remembered.story); } catch { remembered.story = undefined; } }
		showSetup();
		render();
	});
	return () => { clearTimeout(pollTimer); stopReading(); sayIt?.dispose(); offNotification(); offResync(); composer?.dispose(); };
}
