import type { PluginModelValue, PluginWidgetHandle, PluginStandardComposerProps } from "learnharness-plugin-api";
import type { ConversationView } from "../converse.ts";
import type { Debrief, Scenario } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, guarded, h, put } from "./dom.ts";
import { defaultModel } from "./models.ts";
import { revealLadder } from "./reveal.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";

interface LookupReply { entries: { hanzi: string; pinyin: string; definitions: string[]; inLibrary?: { mastery: string } }[] }
interface ListEntry { id: string; scenario: Scenario; createdAt: string; endedAt?: string; turns: number; debriefStatus?: string }

// Survive leaving and re-entering the tab.
let remembered: { model?: PluginModelValue; conversation?: string; showPinyin?: boolean } = {};
try { remembered.model = JSON.parse(localStorage.getItem("mandarin.model") ?? "null") ?? undefined; } catch { /* ignore */ }

export function mountConverse(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const setup = h("div", {});
	const chat = h("div", { class: "mdr-chat", "aria-live": "polite" });
	const lookupBox = h("div", { class: "mdr-lookup", hidden: true });
	const debriefBox = h("div", { class: "mdr-debrief" });
	const composerBox = h("div", { class: "mdr-composer" });
	const whyInput = h("input", { class: "mdr-input", placeholder: "Why this wording? (optional, e.g. why 个 and not 杯)", "aria-label": "Why this wording (optional)", style: "width:100%;margin-bottom:0.4rem" });
	const actions = h("div", { class: "mdr-actions" });

	let model: PluginModelValue | undefined = remembered.model;
	let modelExplicit = !!remembered.model;
	let thinking: PluginStandardComposerProps["thinking"]["value"];
	let draft = "";
	let sending = false;
	let conversation: ConversationView | null = null;
	let signature = "";
	let spokenTurns = -1;
	let pinyinOn = remembered.showPinyin ?? deps.state.settings.pinyinDisplay === "show";
	let selectedScenario: string | undefined = "greeting";
	let scenarios: Scenario[] = [];
	const gistDrafts = new Map<string, string>();
	const revealed = new Set<string>();
	const ladderStages = new Map<number, number>();
	let debriefTimer: NodeJS.Timeout | number | undefined;
	let composer: PluginWidgetHandle<PluginStandardComposerProps> | undefined;
	let pollTimer: ReturnType<typeof setTimeout> | undefined;
	let sayIt: SayItHandle | null = null;
	let sayDetails: HTMLDetailsElement | null = null;

	const openSay = (text: string) => {
		if (!sayIt || !text.trim()) return;
		sayIt.setTarget({ hanzi: text.trim() });
		if (sayDetails) { sayDetails.open = true; sayDetails.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
	};

	const modelValue = () => model && { provider: model.provider, id: model.id, ...(thinking ? { thinkingLevel: thinking } : {}) };
	const running = () => conversation?.status === "running" || sending;
	const canSend = () => !!conversation && !conversation.endedAt && !running() && !!draft.trim();

	const composerProps = (): PluginStandardComposerProps => ({
		composer: {
			value: draft, onChange: v => { draft = v; syncComposer(); }, onSend: () => send(),
			busy: running(), onStop: () => { if (conversation) void deps.call("converse.abort", { id: conversation.id }); },
			canSend: canSend(),
			placeholder: conversation && !conversation.endedAt ? "Reply in Chinese (type or dictate), or ask in simple English" : "Pick a scenario and a model, then press Start",
		},
		model: { value: model, onChange: v => { model = v; modelExplicit = true; thinking = undefined; remembered.model = v; try { localStorage.setItem("mandarin.model", JSON.stringify(v)); } catch { /* ignore */ } syncComposer(); } },
		thinking: { model, value: thinking, onChange: v => { thinking = v; syncComposer(); } },
		dictation: { language: "zh-CN", onTranscript: t => { draft += (draft ? " " : "") + t; syncComposer(); } },
	});
	const syncComposer = () => { if (!signal.aborted) composer?.update(composerProps()); renderActions(); };

	// ---- data flow ---------------------------------------------------------------------------
	const load = async (id: string, speakNew = true) => {
		const view = await deps.call<ConversationView>("converse.get", { id });
		if (signal.aborted) return;
		conversation = view;
		remembered.conversation = id;
		const next = JSON.stringify([view.turns.length, view.status, view.endedAt, view.debrief?.status, view.error]);
		const changed = next !== signature;
		signature = next;
		if (changed) render();
		if (speakNew && deps.state.settings.autoPlay && view.turns.length !== spokenTurns) {
			const last = view.turns[view.turns.length - 1];
			if (spokenTurns >= 0 && last?.who === "npc") void deps.speak(last.hanzi);
		}
		spokenTurns = view.turns.length;
		syncComposer();
		clearTimeout(pollTimer);
		if (view.status === "running" || view.debrief?.status === "running") pollTimer = setTimeout(() => void guarded(message, () => load(id)), 1500);
	};

	const send = () => guarded(message, async () => {
		if (!conversation || !canSend()) return;
		const text = draft, why = whyInput.value.trim();
		sending = true; syncComposer();
		try {
			conversation = await deps.call<ConversationView>("converse.send", { id: conversation.id, text, why: why || undefined, requestId: crypto.randomUUID() });
			if (draft === text) draft = "";
			whyInput.value = "";
			signature = "";
			await load(conversation.id, false);
		} finally { sending = false; syncComposer(); }
	});

	const start = (custom?: Partial<Scenario>) => guarded(message, async () => {
		const m = modelValue();
		if (!m) throw new Error("Choose a model in the picker below first. Nothing runs until you press Start.");
		const view = await deps.call<ConversationView>("converse.start", { requestId: crypto.randomUUID(), scenarioId: custom ? undefined : selectedScenario, custom, model: m });
		signature = ""; spokenTurns = 0; revealed.clear(); gistDrafts.clear();
		await load(view.id, false);
	});

	const end = () => guarded(message, async () => {
		if (!conversation) return;
		// Chat uses the cheap slot; an automatic debrief uses the strong one. An explicit choice wins for both.
		let m = modelValue();
		if (!modelExplicit) {
			const strong = await defaultModel(deps, "debrief");
			if (strong) m = strong;
		}
		const view = await deps.call<ConversationView>("converse.end", { id: conversation.id, ...(m ? { model: m } : {}) });
		signature = "";
		conversation = view;
		await load(view.id, false);
	});

	// ---- rendering -----------------------------------------------------------------------------
	const lookup = (word: string) => guarded(message, async () => {
		const result = await deps.call<LookupReply>("lookup", { q: word, limit: 4 });
		clear(lookupBox);
		lookupBox.hidden = false;
		put(lookupBox,
			h("strong", { lang: "zh-CN", text: word }), " ",
			h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": `Hear ${word}`, text: "🔊", onClick: () => void deps.speak(word) }),
			h("button", { type: "button", class: "mdr-btn mdr-icon", text: "×", "aria-label": "Close lookup", onClick: () => { lookupBox.hidden = true; } }),
			result.entries.length ? result.entries.map(e => h("p", {}, h("span", { lang: "zh-CN", text: e.hanzi }), " ", h("span", { class: "mdr-pinyin", text: e.pinyin }), " — ", e.definitions.slice(0, 3).join("; "),
				e.inLibrary ? null : h("button", { type: "button", class: "mdr-btn", style: "margin-left:0.5rem", text: "＋ deck", onClick: () => void addWords([{ h: e.hanzi, p: e.pinyin, g: e.definitions[0] }]) }))) : h("p", { class: "mdr-muted", text: "Not in the dictionary data. Download CC-CEDICT in Library → Full data for more." }),
		);
	});
	const addWords = (words: { h: string; p: string; g?: string }[]) => guarded(message, async () => {
		if (!conversation) return;
		const result = await deps.call<{ added: unknown[]; skipped: string[]; forecast?: { newToday: number; newLimit: number; remaining: number } }>("converse.accept", { id: conversation.id, words });
		const forecast = result.forecast ? ` It joins the new-item queue (${result.forecast.newToday}/${result.forecast.newLimit} introduced today).` : "";
		deps.notify(result.added.length ? `Added to your deck as a new item.${forecast}` : `Not added: ${result.skipped.join("; ")}`);
	});

	const lastLearnerTurn = () => conversation ? [...conversation.turns].reverse().find(turn => turn.who === "you") : undefined;
	const renderTurn = (turn: ConversationView["turns"][number], latestNpc: boolean) => {
		if (turn.who === "you") {
			const latest = lastLearnerTurn();
			return h("div", { class: "mdr-turn", "data-who": "you" },
				h("div", { class: "mdr-hanzi-md", lang: "zh-CN", text: turn.text }),
				turn.why ? h("div", { class: "mdr-muted", text: `Why: ${turn.why}` }) : null,
				latest === turn ? h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "🎙 Check my pronunciation", title: "Record this reply and check the sounds and tones locally", onClick: () => openSay(turn.text) })) : null);
		}
		const key = String(turn.index);
		const gistDone = revealed.has(key) || !!conversation?.gist[turn.index] || !latestNpc;
		const words = h("div", { class: "mdr-hanzi-md", lang: "zh-CN" }, (turn.tokens ?? [{ text: turn.hanzi, han: false, status: "other" as const }]).map(t => t.han
			? h("button", { type: "button", class: "mdr-word", "data-new": String(t.status === "new"), title: t.status === "unknown" ? "Not in your known words" : "Tap for meaning", onClick: () => void lookup(t.text), text: t.text })
			: t.text));
		const ladder = revealLadder({
			hanzi: turn.hanzi, pinyin: turn.pinyin, gloss: undefined, pinyinMode: pinyinOn ? "show" : "hide",
			initialStage: ladderStages.get(turn.index) ?? (latestNpc ? 0 : 1),
			onStage: stage => ladderStages.set(turn.index, stage),
			speak: rate => deps.speak(turn.hanzi, rate ? { rate } : undefined),
			renderHanzi: () => words,
		});
		const gloss = h("div", { hidden: !gistDone },
			h("div", { text: turn.english }),
			turn.newWords.length ? h("div", { class: "mdr-chips" }, h("span", { class: "mdr-muted", text: "New:" }), turn.newWords.map(w => h("button", { type: "button", class: "mdr-chip", title: "Add to deck", onClick: () => void addWords([w]), text: `${w.h} ${w.p}${w.g ? ` · ${w.g}` : ""}  ＋` }))) : null,
			turn.unexpected?.length ? h("div", { class: "mdr-muted", text: `Beyond your list: ${[...new Set(turn.unexpected)].join(" ")}` }) : null,
		);
		const gist = latestNpc && !gistDone ? h("div", { class: "mdr-gist" },
			h("input", { class: "mdr-input", placeholder: "Guess the gist first (optional)…", "aria-label": "Your guess at the meaning", value: gistDrafts.get(key) ?? "", onInput: (e: Event) => gistDrafts.set(key, (e.target as HTMLInputElement).value) }),
			h("button", { type: "button", class: "mdr-btn", text: "Reveal translation", onClick: () => {
				const guess = gistDrafts.get(key)?.trim();
				revealed.add(key);
				// The English is the last layer, so revealing the translation first opens hanzi and pinyin under it.
				ladderStages.set(turn.index, Math.max(2, ladderStages.get(turn.index) ?? 0));
				if (guess && conversation) void deps.call("converse.gist", { id: conversation.id, turn: turn.index, text: guess });
				signature = ""; render();
			} })) : null;
		return h("div", { class: "mdr-turn", "data-who": "npc" },
			h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it", text: "🔊", onClick: () => void deps.speak(turn.hanzi) }), h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it slowly", title: "Slower", text: "🐢", onClick: () => void deps.speak(turn.hanzi, { rate: 90 }) })),
			ladder.element, gist, gloss);
	};

	const renderDebrief = (debrief: NonNullable<ConversationView["debrief"]>) => {
		clear(debriefBox);
		clearTimeout(debriefTimer);
		const heading = h("h3", { class: "mdr-h3", text: "Debrief" });
		if (debrief.status === "running") {
			const started = Date.now();
			const progress = h("p", { class: "mdr-muted", role: "status" });
			const paint = () => { progress.textContent = `Reviewing your conversation… ${Math.max(0, Math.round((Date.now() - started) / 1000))} s. One worker call on the model listed above; it times out after two minutes.`; };
			paint();
			debriefTimer = setInterval(paint, 1000);
			put(debriefBox, heading, progress);
			return;
		}
		if (debrief.status === "failed" || !debrief.result) { put(debriefBox, heading, h("p", { class: "mdr-error", role: "alert", text: debrief.error ?? "The debrief failed." }), h("button", { type: "button", class: "mdr-btn", text: "Retry debrief", onClick: () => void end() })); return; }
		const r: Debrief = debrief.result;
		put(debriefBox, heading, h("p", { text: r.summary }),
			h("h4", { text: `Errors (${r.errors.length})` }), r.errors.length ? h("ul", {}, r.errors.map(e => h("li", {}, h("span", { lang: "zh-CN", text: e.learner }), " → ", h("strong", { lang: "zh-CN", text: e.correction }), h("div", { class: "mdr-muted", text: e.explanation })))) : h("p", { class: "mdr-muted", text: "None found." }),
			(() => {
				const gist = (r as typeof r & { gist?: { turn: number; verdict: "correct" | "partial" | "wrong"; note: string }[] }).gist ?? [];
				return gist.length ? h("div", {}, h("h4", { text: `Gist guesses (${gist.length})` }), h("ul", {}, gist.map(entry => h("li", {}, h("span", { class: "mdr-badge", "data-ok": String(entry.verdict === "correct"), text: entry.verdict }), ` NPC turn ${entry.turn}`, entry.note ? h("div", { class: "mdr-muted", text: entry.note }) : null)))) : null;
			})(),
			h("h4", { text: "Register and naturalness" }), r.register.length ? h("ul", {}, r.register.map(n => h("li", {}, h("span", { lang: "zh-CN", text: n.phrase }), " ", h("span", { class: "mdr-badge", text: n.register }), h("div", { class: "mdr-muted", text: n.note })))) : h("p", { class: "mdr-muted", text: "Nothing to flag." }),
			h("h4", { text: "Sentences worth keeping" }),
			r.mined.map((m, i) => {
				const add = h("button", { type: "button", class: "mdr-btn", text: "＋ Add to deck", onClick: () => { void guarded(message, async () => {
					const result = await deps.call<{ added: unknown[]; skipped: string[] }>("converse.accept", { id: conversation!.id, sentences: [i] });
					add.textContent = result.added.length ? "Added ✓" : result.skipped.join("; ");
					add.disabled = true;
				}); } });
				return h("div", { class: "mdr-mined" }, h("div", {}, h("div", { class: "mdr-hanzi-md", lang: "zh-CN", text: m.hanzi }), h("div", { class: "mdr-pinyin", text: m.pinyin }), h("div", { text: m.english }), h("div", { class: "mdr-muted", text: m.reason })), h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn mdr-icon", text: "🔊", "aria-label": "Hear it", onClick: () => void deps.speak(m.hanzi) }), add));
			}));
	};

	function render() {
		clear(chat); clear(debriefBox);
		const view = conversation;
		setup.hidden = !!view;
		if (!view) return;
		const lastNpc = [...view.turns].reverse().find(t => t.who === "npc")?.index;
		for (const turn of view.turns) chat.append(renderTurn(turn, turn.index === lastNpc && !view.endedAt));
		if (view.status === "running" && !view.endedAt) chat.append(h("div", { class: "mdr-muted", text: "…" }));
		if (view.error) chat.append(h("p", { class: "mdr-error", role: "alert", text: `Model error: ${view.error}` }));
		if (view.debrief) renderDebrief(view.debrief);
		renderActions();
	}

	function renderActions() {
		clear(actions);
		const view = conversation;
		if (!view) return;
		const pinyinToggle = h("button", { type: "button", class: "mdr-btn", "aria-pressed": String(pinyinOn), text: pinyinOn ? "Hide pinyin" : "Show pinyin", onClick: () => { pinyinOn = !pinyinOn; remembered.showPinyin = pinyinOn; signature = ""; render(); } });
		put(actions, pinyinToggle,
			!view.endedAt ? h("button", { type: "button", class: "mdr-btn", disabled: running() || !view.turns.some(t => t.who === "you"), text: "End & debrief", title: "Ends the conversation and runs the debrief on the selected model", onClick: () => void end() }) : null,
			h("button", { type: "button", class: "mdr-btn", text: "New conversation", onClick: () => { conversation = null; remembered.conversation = undefined; signature = ""; render(); showSetup(); } }));
	}

	const showSetup = () => {
		clear(setup);
		if (conversation) { setup.hidden = true; return; }
		setup.hidden = false;
		const custom = { title: h("input", { class: "mdr-input", placeholder: "Title", "aria-label": "Custom scenario title" }), setting: h("textarea", { class: "mdr-input", rows: 2, placeholder: "Describe the situation (where, who, what happens)", "aria-label": "Custom scenario setting", style: "width:100%" }), npc: h("input", { class: "mdr-input", placeholder: "Who the NPC is (optional)", "aria-label": "NPC role" }), goal: h("input", { class: "mdr-input", placeholder: "Your goal (optional)", "aria-label": "Your goal", style: "min-width:14rem" }) };
		const grid = h("div", { class: "mdr-scenarios" }, scenarios.map(s => h("button", {
			type: "button", class: "mdr-scenario", "aria-pressed": String(s.id === selectedScenario),
			onClick: () => { selectedScenario = s.id; for (const b of grid.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === grid.children[scenarios.indexOf(s)])); },
		}, h("strong", { text: s.title }), h("div", { class: "mdr-muted", text: s.goal }))));
		const past = h("div", {});
		void deps.call<ListEntry[]>("converse.list").then(list => {
			if (signal.aborted || !list.length) return;
			put(past, h("h3", { class: "mdr-h3", text: "Earlier conversations" }), list.slice(0, 8).map(c => h("button", { type: "button", class: "mdr-btn", style: "margin:0 0.4rem 0.4rem 0", text: `${c.scenario.title} · ${c.turns} turns${c.debriefStatus === "succeeded" ? " · debriefed" : ""}`, onClick: () => void guarded(message, async () => { revealed.clear(); signature = ""; spokenTurns = -1; await load(c.id, false); showSetup(); }) })));
		}).catch(() => {});
		put(setup,
			h("h3", { class: "mdr-h3", text: "Choose a scenario" }), grid,
			h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Start conversation", onClick: () => void start() })),
			h("details", {}, h("summary", { text: "Custom scenario" }), h("div", { class: "mdr-form" }, custom.title, custom.npc, custom.goal), custom.setting,
				h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn", text: "Start custom", onClick: () => void start({ title: custom.title.value, setting: custom.setting.value, npc: custom.npc.value, goal: custom.goal.value }) }))),
			h("p", { class: "mdr-muted", text: "The partner only uses words you have started learning, plus about 2% new ones (declared and tappable). Choose the model with the picker at the bottom; a conversation costs a few short model requests, and nothing runs until you press Start." }),
			past);
	};

	const sayPanel = h("div");
	sayIt = mountSayIt(sayPanel, {
		target: { hanzi: "" },
		call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
		speak: deps.speak,
		signal: deps.signal,
		range: deps.state.settings.calibration,
	});
	sayDetails = h("details", { class: "mdr-section mdr-say-wrap" },
		h("summary", { text: "Check my pronunciation" }),
		h("p", { class: "mdr-muted", text: "Tap 🎙 on your latest reply to load it here, then record. Recognition and tone scoring run locally." }),
		sayPanel);
	put(container, h("section", { class: "mdr-section" }, h("h2", { class: "mdr-h2", text: "Converse" }), message, setup, actions, chat, sayDetails, lookupBox, debriefBox,
		h("div", { class: "mdr-section" }, whyInput, composerBox)));
	composer = deps.ctx.ui.mountStandardComposer(composerBox, composerProps(), { signal });

	const offNotification = deps.ctx.onNotification(event => {
		if ((event.topic === "agents-changed" || event.topic === "converse-changed") && conversation) void guarded(message, () => load(conversation!.id));
	});
	const offResync = deps.ctx.onResync(() => { if (conversation) void guarded(message, () => load(conversation!.id)); });

	void guarded(message, async () => {
		scenarios = await deps.call<Scenario[]>("converse.scenarios");
		if (!model) {
			const fallback = await defaultModel(deps, "chat");
			if (fallback && !model) { model = fallback; syncComposer(); }
		}
		if (remembered.conversation) { try { await load(remembered.conversation, false); } catch { remembered.conversation = undefined; } }
		showSetup();
		render();
	});
	return () => { clearTimeout(pollTimer); clearInterval(debriefTimer); sayIt?.dispose(); offNotification(); offResync(); composer?.dispose(); };
}
