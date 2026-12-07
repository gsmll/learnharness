import type { PluginModelPickerProps, PluginModelValue, PluginWidgetHandle, PluginDictationHandle } from "learnharness-plugin-api";
import type { ChallengeCheck, ChainInfo, JourneyView, OptionView, ReplyView, RunView, StepView } from "../journey/types.ts";
import { similarity } from "../journey/core.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";

interface LookupReply { entries: { hanzi: string; pinyin: string; definitions: string[]; inLibrary?: { mastery: string; id: string } }[] }
interface CoachReply { verdict: "natural" | "understandable" | "awkward"; feedback: string; correction?: string; pinyin?: string }
interface CheckReply { view: JourneyView; check: ChallengeCheck }
interface MineReply { added: { id: string; hanzi?: string; mastery: string }[]; skipped: string[] }

const MINED = new Set<string>();
const VERDICT_TAG: Record<ReplyView["kind"], string> = { expected: "likely", fast: "fast speech", followup: "follow-up", confused: "not understood", surprise: "unexpected" };
const GRADE_TAG: Record<OptionView["grade"], string> = { easy: "all known", reach: "1–2 new words", stretch: "new vocabulary" };

let remembered: { pinyin?: boolean } = {};
try { remembered.pinyin = JSON.parse(localStorage.getItem("mandarin.journey.pinyin") ?? "null") ?? undefined; } catch { /* ignore */ }

export function mountJourney(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const main = h("div", { class: "mdr-j-main" });
	const lookupBox = h("div", { class: "mdr-lookup", hidden: true });
	const tools = h("div", { class: "mdr-j-tools", hidden: true });
	const sayHost = h("div", { class: "mdr-j-dictation" });
	const modelHost = h("div", { class: "mdr-j-model" });
	const checkBox = h("div", { class: "mdr-j-check" });
	const sayStatus = h("p", { class: "mdr-muted", role: "status" });
	const model = { value: undefined as PluginModelValue | undefined };

	let view: JourneyView | null = null;
	let pinyinOn = remembered.pinyin ?? deps.state.settings.pinyinDisplay !== "hide";
	let said = "";
	let checking = false;
	let sayIt: SayItHandle | null = null;
	let nearMiss: ChallengeCheck | null = null;
	let nearMissText = "";
	let answerInput: HTMLInputElement | null = null;
	/** The home screen can be shown without discarding the current run. */
	let atHome = false;
	let lastSpoken = "";
	let dictation: PluginDictationHandle | undefined;
	let picker: PluginWidgetHandle<PluginModelPickerProps> | undefined;

	const call = <T,>(op: string, input?: unknown) => deps.call<T>(op, input);
	const canSpeak = (text: string) => !!text.trim();

	const speak = (text: string, rate?: number) => (canSpeak(text) ? deps.speak(text, rate ? { rate } : undefined) : Promise.resolve());
	const speakLine = (line: { h: string }, options: { slow?: boolean; fast?: boolean } = {}) => speak(line.h, options.slow ? 90 : options.fast ? 230 : undefined);
	const sampledOf = (next: JourneyView) => {
		const pending = next.run?.pending;
		return pending ? pending.replies.find(r => r.id === pending.sampled) : undefined;
	};

	/** Play the current situation's spoken line once per arrival. */
	const primeAudio = (next: JourneyView) => {
		const run = next.run;
		if (!run || run.ending || run.pending || !deps.state.settings.autoPlay) return;
		const key = `${run.step.id}|${run.path.length}`;
		if (key === lastSpoken) return;
		lastSpoken = key;
		speak(run.step.say.h);
	};

	const lookup = (word: string) => guarded(message, async () => {
		const result = await call<LookupReply>("lookup", { q: word, limit: 4 });
		if (signal.aborted) return;
		clear(lookupBox);
		lookupBox.hidden = false;
		const add = (entry: LookupReply["entries"][number]) => h("button", {
			type: "button", class: "mdr-btn mdr-btn-sm", text: entry.inLibrary ? "in your deck" : "＋ review", disabled: !!entry.inLibrary,
			onClick: () => void mine("word", entry.hanzi, entry.pinyin, entry.definitions[0] ?? "", entry.hanzi),
		});
		put(lookupBox,
			h("div", { class: "mdr-j-lookup-head" },
				h("strong", { class: "mdr-j-hanzi-sm", lang: "zh-CN", text: word }),
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": `Hear ${word}`, text: "🔊", onClick: () => speak(word) }),
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Close lookup", text: "×", onClick: () => { lookupBox.hidden = true; } })),
			result.entries.length
				? result.entries.map(e => h("div", { class: "mdr-j-lookup-row" },
					h("span", { lang: "zh-CN", class: "mdr-j-hanzi-sm", text: e.hanzi }),
					h("span", { class: "mdr-pinyin", text: e.pinyin }),
					h("span", { class: "mdr-j-lookup-gloss", text: e.definitions.slice(0, 3).join("; ") }),
					add(e)))
				: h("p", { class: "mdr-muted", text: "No dictionary entry. Download CC-CEDICT under Library → Full data for full coverage." }),
		);
	});

	const mine = (kind: "word" | "sentence", hanzi: string, pinyin: string, gloss: string, key = hanzi) => guarded(message, async () => {
		if (MINED.has(`${kind}:${key}`)) { deps.notify("Already added to review."); return; }
		const result = await call<MineReply>("journey.mine", { kind, hanzi, pinyin, gloss });
		const extra = result.added.length ? result.added.map(a => `${a.hanzi ?? a.id} (${a.mastery})`).join(", ") : result.skipped.join("; ");
		if (result.added.length) { MINED.add(`${kind}:${key}`); deps.notify(`Added to review: ${extra}`); }
		else deps.notify(`Not added: ${extra}`, "error");
		void deps.refresh().catch(() => {});
	});

	const lineView = (line: { h: string; p: string; g: string; tokens: { t: string; han: boolean; p?: string; g?: string }[] }) => {
		const words = h("div", { class: "mdr-j-line", lang: "zh-CN" },
			line.tokens.map(t => t.han
				? h("button", { type: "button", class: "mdr-j-word", title: t.g ? `${t.t} — ${t.g}` : "Tap for meaning", onClick: () => void lookup(t.t) }, t.t)
				: t.t));
		const py = h("div", { class: "mdr-pinyin mdr-j-pinyin", text: line.p, hidden: !pinyinOn });
		return h("div", {}, words, py, h("div", { class: "mdr-j-gloss", text: line.g }));
	};

	const mineLine = (line: { h: string; p: string; g: string }, key: string) => h("button", {
		type: "button", class: "mdr-btn mdr-icon", title: "Add this sentence to review", "aria-label": "Add sentence to review",
		text: MINED.has(`sentence:${key}`) ? "✓" : "＋",
		onClick: () => void mine("sentence", line.h, line.p, line.g, key),
	});

	// ---- home: chains + fog ----------------------------------------------------------------

	const chainCard = (chain: ChainInfo) => {
		const pct = chain.total ? Math.round((100 * chain.visited) / chain.total) : 0;
		const resumable = view?.run?.chain.id === chain.id;
		const fog = h("div", { class: "mdr-j-fog" }, chain.legs.map(leg => h("div", { class: "mdr-j-leg" },
			h("div", { class: "mdr-j-leg-name", text: leg.name }),
			h("div", { class: "mdr-j-leg-steps" }, leg.steps.map(step => h("div", {
				class: "mdr-j-node", "data-status": step.status, title: step.status === "hidden" ? "Not yet discovered" : `${step.title}${step.visits > 1 ? ` · stood here ${step.visits}×` : ""}`,
			}, h("span", { class: "mdr-j-node-dot", "aria-hidden": "true" }), h("span", { text: step.status === "hidden" ? "· · ·" : step.title })))))));
		return h("article", { class: "mdr-j-chain", "data-started": String(chain.started) },
			h("div", { class: "mdr-j-chain-head" },
				h("div", {},
					h("h3", { class: "mdr-j-chain-title", text: chain.title }),
					h("p", { class: "mdr-j-chain-blurb", text: chain.blurb }),
					h("div", { class: "mdr-j-meta" },
						h("span", { class: "mdr-badge", text: `HSK ~${chain.level}` }),
						h("span", { class: "mdr-badge", text: `${chain.visited}/${chain.total} steps` }),
						chain.endings ? h("span", { class: "mdr-badge mdr-badge-good", text: `${chain.endings} ending${chain.endings === 1 ? "" : "s"}` }) : null,
						chain.next ? h("span", { class: "mdr-badge mdr-badge-warm", text: "next in the day" }) : null)),
				h("div", { class: "mdr-j-chain-actions" },
					h("div", { class: "mdr-j-progress", role: "img", "aria-label": `${pct}% of steps visited` }, h("span", { style: `width:${pct}%` })),
					h("button", { type: "button", class: "mdr-btn mdr-primary", text: resumable ? "Continue" : chain.started ? "Walk again" : "Walk in", onClick: () => (resumable ? (atHome = false, render()) : void start(chain.id, "explore")) }),
					h("button", { type: "button", class: "mdr-btn", text: "Challenge", title: "Options hidden; you type or dictate the line", onClick: () => void start(chain.id, "challenge") }))),
			fog,
			chain.after ? h("p", { class: "mdr-j-chain-after", text: `Comes after: ${view?.chains.find(c => c.id === chain.after)?.title ?? chain.after}` }) : null);
	};

	const renderHome = () => {
		const data = view!;
		const active = data.run;
		const recent = [...data.chains].filter(c => c.started).sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""))[0];
		const next = active?.chain ?? recent ?? data.chains.find(c => c.next) ?? data.chains[0]!;
		put(main,
			h("section", { class: "mdr-j-hero" },
				h("div", { class: "mdr-j-hero-text" },
					h("p", { class: "mdr-j-kicker", text: "Situation RPG · 中文" }),
					h("h2", { class: "mdr-j-hero-title", text: "You are standing somewhere. Choose what to say." }),
					h("p", { class: "mdr-j-hero-body", text: "Every step is a live scene: what the other person says, what you can say and why, what not to say, and what might come back. The story branches on weighted replies, including the ones you did not plan for." }),
					h("div", { class: "mdr-j-actions" },
						active
							? h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Resume: ${active.chain.title}`, onClick: () => { atHome = false; render(); } })
							: h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Start: ${next.title}`, onClick: () => void start(next.id, "explore") }),
						h("button", { type: "button", class: "mdr-btn", text: "Explore a scene", onClick: () => document.getElementById("mdr-j-chains")?.scrollIntoView({ behavior: "smooth" }) }),
						active ? h("button", { type: "button", class: "mdr-btn", text: "End this run", onClick: () => void endRun() }) : null)),
				h("div", { class: "mdr-j-stats" },
					h("div", { class: "mdr-j-stat" }, h("b", { text: String(data.exposure.uniqueWords) }), h("span", { text: "words met" })),
					h("div", { class: "mdr-j-stat" }, h("b", { text: String(data.exposure.used) }), h("span", { text: "words said" })),
					h("div", { class: "mdr-j-stat" }, h("b", { text: `${data.challenge.matched}/${data.challenge.attempts}` }), h("span", { text: "challenge matches" })))),
			h("p", { class: "mdr-j-seed", text: "Seed content: AI-authored, unverified. Check it with a teacher; corrections override the seed." }),
			h("section", { id: "mdr-j-chains", class: "mdr-j-chains", "aria-label": "Situation chains" }, data.chains.map(chainCard)),
			h("p", { class: "mdr-j-foot", text: `${data.mined} line${data.mined === 1 ? "" : "s"} added to review from situations. Progress, endings and exposure are saved in the plugin store.` }),
		);
	};

	// ---- run ------------------------------------------------------------------------------

	const optionCard = (option: OptionView, onPick: () => void) => h("button", { type: "button", class: "mdr-j-option", "data-grade": option.grade, onClick: onPick },
		h("div", { class: "mdr-j-option-top" },
			h("div", { class: "mdr-j-option-main" }, h("span", { class: "mdr-j-hanzi", lang: "zh-CN", text: option.say.h }), h("span", { class: "mdr-pinyin", text: option.say.p, hidden: !pinyinOn })),
			h("span", { class: "mdr-badge mdr-j-register", text: option.register })),
		h("div", { class: "mdr-j-gloss", text: option.say.g }),
		h("div", { class: "mdr-j-option-why", text: option.why }),
		option.grammar ? h("div", { class: "mdr-j-grammar" }, h("b", { text: option.grammar.title }), h("span", { text: option.grammar.note })) : null,
		h("div", { class: "mdr-j-option-foot" },
			h("span", { class: "mdr-badge", text: GRADE_TAG[option.grade] }),
			option.unknown.length ? h("span", { class: "mdr-j-new", text: `new: ${option.unknown.join(" ")}` }) : null,
			option.chosen ? h("span", { class: "mdr-j-picked", text: `chosen ${option.chosen}×` }) : null),
	);

	const avoidCard = (avoid: StepView["avoid"][number]) => h("div", { class: "mdr-j-avoid" },
		h("div", { class: "mdr-j-avoid-head" }, h("span", { class: "mdr-j-hanzi-sm", lang: "zh-CN", text: avoid.say.h }), h("span", { class: "mdr-badge mdr-badge-bad", text: avoid.kind.replace("-", " ") })),
		h("div", { class: "mdr-pinyin", text: avoid.say.p, hidden: !pinyinOn }),
		h("div", { class: "mdr-j-gloss", text: avoid.say.g }),
		h("div", { class: "mdr-j-avoid-why", text: avoid.why }),
		avoid.heard ? h("div", { class: "mdr-j-avoid-heard", text: `If you say it: ${avoid.heard}` }) : null,
	);

	const replyCard = (pending: NonNullable<RunView["pending"]>, reply: ReplyView) => {
		const sampled = pending.sampled === reply.id;
		const clickable = !sampled && view?.run?.mode === "explore" && !view.run.ending;
		const card = h("div", {
			class: "mdr-j-reply", "data-sampled": String(sampled), "data-kind": reply.kind,
		},
			h("div", { class: "mdr-j-reply-head" },
				h("span", { class: "mdr-j-reply-who", text: sampled ? "You hear" : view?.run?.mode === "explore" ? "What if" : "Also possible" }),
				h("span", { class: "mdr-j-reply-pct", text: `${reply.pct}%` }),
				h("span", { class: "mdr-badge", "data-kind": reply.kind, text: VERDICT_TAG[reply.kind] })),
			clickable ? h("div", { class: "mdr-j-audition" }, h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Hear this instead", title: "What if they had said this?", onClick: () => void whatif(reply.id) })) : null,
			lineView(reply.say),
			reply.slow ? h("details", { class: "mdr-j-slow" }, h("summary", { text: "Clearer version" }), lineView(reply.slow)) : null,
			reply.note ? h("p", { class: "mdr-j-note", text: reply.note }) : null,
			h("div", { class: "mdr-j-actions" },
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it", text: "🔊", onClick: (e: Event) => { e.stopPropagation(); void speakLine(reply.say, { fast: reply.fast }); } }),
				reply.fast ? h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it slowly", text: "🐢", onClick: (e: Event) => { e.stopPropagation(); speakLine(reply.slow ?? reply.say, { slow: true }); } }) : null,
				h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Add this sentence to review", text: MINED.has(`sentence:${reply.say.h}`) ? "✓" : "＋", onClick: (e: Event) => { e.stopPropagation(); void mine("sentence", reply.say.h, reply.say.p, reply.say.g); } }),
				h("div", { class: "mdr-j-bar" }, h("span", { style: `width:${reply.pct}%` }))),
		);
		return card;
	};

	const endingCard = (run: RunView) => {
		const ending = run.ending!;
		const next = ending.nextChain ? view?.chains.find(c => c.id === ending.nextChain) : undefined;
		return h("section", { class: "mdr-j-ending", "data-outcome": ending.outcome },
			h("p", { class: "mdr-j-kicker", text: ending.outcome === "great" ? "Ending · it went well" : ending.outcome === "ok" ? "Ending · you got through" : "Ending · a setback" }),
			h("h2", { class: "mdr-j-ending-title", text: ending.title }),
			h("p", { class: "mdr-j-ending-text", text: ending.text }),
			h("div", { class: "mdr-j-actions" },
				next ? h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Next: ${next.title}`, onClick: () => void start(next.id, run.mode) }) : null,
				h("button", { type: "button", class: "mdr-btn", text: "Replay this situation", onClick: () => void start(run.chain.id, run.mode) }),
				h("button", { type: "button", class: "mdr-btn", text: "All situations", onClick: () => showHome() })));
	};

	const pathRail = (run: RunView) => h("div", { class: "mdr-j-path", "aria-label": "Your path" }, run.path.map((entry, index) => {
		const current = index === run.path.length - 1;
		const canRewind = run.mode === "explore" && !current && !run.pending;
		return h("button", {
			type: "button", class: "mdr-j-path-step", "data-current": String(current), "aria-current": current ? "step" : undefined,
			disabled: !canRewind, title: canRewind ? `Rewind to ${entry.title}` : entry.title,
			onClick: () => void rewind(index),
		}, h("span", { class: "mdr-j-path-dot", "aria-hidden": "true" }), h("span", { text: entry.title }));
	}));

	const stepHeader = (run: RunView) => {
		const step = run.step;
		return h("header", { class: "mdr-j-scene" },
			h("div", { class: "mdr-j-scene-meta" },
				h("span", { class: "mdr-j-kicker", text: `${run.chain.title} · ${step.leg}` }),
				h("span", { class: "mdr-j-progress-label", text: `step ${run.path.length} · ${run.chain.visited}/${run.chain.total} visited` })),
			h("h2", { class: "mdr-j-scene-title", text: step.title }),
			h("p", { class: "mdr-j-scene-text", text: step.scene }),
			h("div", { class: "mdr-j-npc" },
				h("div", { class: "mdr-j-npc-head" },
					h("span", { class: "mdr-j-who", text: step.who }),
					h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it", text: "🔊", onClick: () => speakLine(step.say) }),
					h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear it slowly", title: "Slower", text: "🐢", onClick: () => speakLine(step.say, { slow: true }) })),
				lineView(step.say)));
	};

	const lifelines = () => h("div", { class: "mdr-j-lifelines" }, h("span", { class: "mdr-j-lifelines-label", text: "Always available:" }),
		(view?.lifelines ?? []).map(line => h("button", {
			type: "button", class: "mdr-chip", title: line.why, text: line.say.h,
			onClick: () => { speak(line.say.h); deps.notify(line.why); },
		})));

	const challengeAnswer = () => {
		const input = h("input", { class: "mdr-input mdr-j-answer", lang: "zh-CN", placeholder: "Type in Chinese, or pinyin without an IME", "aria-label": "Your answer" });
		answerInput = input;
		const submit = () => void answer(input.value, "type");
		input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
		return h("section", { class: "mdr-j-challenge" },
			h("h3", { class: "mdr-j-h3", text: "What do you say?" }),
			h("p", { class: "mdr-j-hint", text: "The options are hidden. Say the line you would use; a close answer lets you pick which line you meant." }),
			h("div", { class: "mdr-j-answer-row" }, input,
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Submit", onClick: submit }),
				h("button", { type: "button", class: "mdr-btn", text: "Dictate", title: "Dictate in Mandarin (zh-CN)", onClick: () => { dictation?.toggle(); } })),
			nearMiss?.choices?.length ? h("div", { class: "mdr-j-near" },
				h("p", { class: "mdr-muted", text: "Close. Which line did you mean?" }),
				nearMiss.choices.map(choice => h("button", { type: "button", class: "mdr-j-option mdr-j-option-compact", onClick: () => void choose(choice.id, "challenge", nearMissText) },
					h("span", { class: "mdr-j-hanzi", lang: "zh-CN", text: choice.say.h }), h("span", { class: "mdr-pinyin", text: choice.say.p, hidden: !pinyinOn }), h("span", { class: "mdr-j-gloss", text: choice.say.g })))) : null);
	};

	const avoidSection = (run: RunView) => {
		if (!run.step.avoid.length) return null;
		const revealed = run.mode === "explore" || !!run.pending;
		return h("details", { class: "mdr-j-avoids", open: run.mode === "explore" },
			h("summary", {}, h("span", { text: `What not to say (${run.step.avoid.length})` }), h("span", { class: "mdr-muted", text: revealed ? " common learner mistakes, wrong register, wrong measure words" : " revealed after you answer in Challenge mode" })),
			revealed ? h("div", { class: "mdr-j-avoid-list" }, run.step.avoid.map(avoidCard)) : null);
	};

	const pendingPanel = (run: RunView) => {
		const pending = run.pending!;
		const canContinue = !run.ending;
		const chosen = pending.option;
		const title = pending.verdict === "none" && !chosen ? "That did not land" : pending.avoid ? "That is one of the listed mistakes" : "You said it";
		return h("section", { class: "mdr-j-pending", "data-verdict": pending.verdict ?? "matched" },
			h("div", { class: "mdr-j-pending-head" },
				h("h3", { class: "mdr-j-h3", text: title }),
				pending.score !== undefined ? h("span", { class: "mdr-badge", text: `${Math.round(pending.score * 100)}% match` }) : null),
			chosen ? h("div", { class: "mdr-j-said" },
				h("div", { class: "mdr-j-said-head" }, h("span", { class: "mdr-j-hanzi", lang: "zh-CN", text: chosen.say.h }), h("span", { class: "mdr-pinyin", text: chosen.say.p, hidden: !pinyinOn })),
				h("div", { class: "mdr-j-gloss", text: chosen.say.g }),
				h("div", { class: "mdr-j-actions" },
					h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear your line", text: "🔊", onClick: () => speakLine(chosen.say) }),
					h("button", { type: "button", class: "mdr-btn", text: "Add to review", onClick: () => void mine("sentence", chosen.say.h, chosen.say.p, chosen.say.g) }))) : null,
			pending.text && !chosen ? h("p", { class: "mdr-j-said-text", lang: "zh-CN", text: `You said: ${pending.text}` }) : null,
			pending.avoid ? h("div", { class: "mdr-j-avoid-note" }, h("b", { text: "Why it fails: " }), pending.avoid.why) : null,
			h("h4", { class: "mdr-j-h4", text: "What you might hear back" }),
			h("p", { class: "mdr-muted", text: run.mode === "explore" ? "These are the weighted reactions. The highlighted one happened; tap another to audition it." : "The highlighted reply is what happened." }),
			h("div", { class: "mdr-j-replies" }, pending.replies.map(reply => replyCard(pending, reply))),
			canContinue ? h("div", { class: "mdr-j-actions mdr-j-continue" },
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: pending.replies.find(r => r.id === pending.sampled)?.ends ? "See how it ends" : pending.replies.find(r => r.id === pending.sampled)?.kind === "confused" ? "Try that again" : "Continue", onClick: () => void advance() })) : null);
	};

	const renderRun = (run: RunView) => {
		const step = run.step;
		answerInput = null;
		put(main,
			h("div", { class: "mdr-j-runbar" },
				h("div", { class: "mdr-j-runbar-left" },
					h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "← Situations", onClick: () => showHome() }),
					h("div", { class: "mdr-seg", role: "group", "aria-label": "Mode" },
						(["explore", "challenge"] as const).map(mode => h("button", { type: "button", "aria-pressed": String(run.mode === mode), text: mode === "explore" ? "Explore" : "Challenge", onClick: () => { if (run.mode !== mode) void start(run.chain.id, mode); } })))),
				h("div", { class: "mdr-j-runbar-right" },
					h("button", { type: "button", class: "mdr-btn mdr-btn-sm", "aria-pressed": String(pinyinOn), text: pinyinOn ? "Pinyin on" : "Pinyin off", onClick: () => { pinyinOn = !pinyinOn; remembered.pinyin = pinyinOn; try { localStorage.setItem("mandarin.journey.pinyin", JSON.stringify(pinyinOn)); } catch { /* ignore */ } render(); } }),
					h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Restart", onClick: () => void start(run.chain.id, run.mode) }))),
			pathRail(run),
			stepHeader(run),
			run.ending ? endingCard(run)
				: run.pending ? pendingPanel(run)
					: run.mode === "challenge" ? challengeAnswer()
						: h("section", { class: "mdr-j-options" },
							h("h3", { class: "mdr-j-h3", text: `What you can say (${step.options.length})` }),
							h("p", { class: "mdr-j-hint", text: "Every line is graded against what you already know. Read which, why and the grammar before you choose." }),
							step.options.map(option => optionCard(option, () => void choose(option.id, "pick")))),
			avoidSection(run),
			lifelines(),
		);
		tools.hidden = !run.pending;
		if (run.pending) mountTools(run);
	};

	const mountTools = (run: RunView) => {
		clear(tools);
		sayIt?.dispose();
		sayIt = null;
		const pending = run.pending!;
		const target = pending.option;
		sayStatus.textContent = "Hear your line, then repeat it. Dictation is Mandarin (zh-CN) and stays in this page.";
		const pronunciation = h("div", { class: "mdr-j-pronunciation" });
		put(tools,
			h("div", { class: "mdr-j-tool-head" }, h("h3", { class: "mdr-j-h3", text: "Say it yourself" }), h("span", { class: "mdr-muted", text: "optional" })),
			h("p", { class: "mdr-j-hint", text: target ? `Target: ${target.say.h} — record it, or dictate it as text below.` : "Say the line you tried; the transcript checks against the scene." }),
			sayHost,
			h("div", { class: "mdr-j-actions" },
				target ? h("button", { type: "button", class: "mdr-btn", text: "＋ Add line to review", onClick: () => void mine("sentence", target.say.h, target.say.p, target.say.g) }) : null),
			pronunciation,
			sayStatus,
			h("details", { class: "mdr-j-check-wrap" }, h("summary", { text: "Check a free-form answer with a model (optional)" }),
				h("p", { class: "mdr-muted", text: "Runs only when you press Check, on the model you choose, as a user request. Nothing is sent while you type." }),
				modelHost,
				h("div", { class: "mdr-j-actions" }, h("button", { type: "button", class: "mdr-btn", text: checking ? "Checking…" : "Check answer", disabled: checking, onClick: () => void coach() })),
				checkBox),
		);
		if (target) {
			sayIt = mountSayIt(pronunciation, {
				target: { hanzi: target.say.h, pinyin: target.say.p },
				call,
				speak: deps.speak,
				signal,
				range: deps.state.settings.calibration,
			});
		}
		if (!picker) {
			picker = deps.ctx.ui.mountModelPicker(modelHost, { value: model.value, onChange: v => { model.value = v; } }, { signal });
		}
		checkBox.replaceChildren();
		picker?.update({ value: model.value, onChange: v => { model.value = v; } });
	};

	const ensureDictation = () => {
		if (dictation) return;
		dictation = deps.ctx.ui.mountDictation(sayHost, {
			language: "zh-CN",
			onTranscript: transcript => {
				said = transcript.trim();
				if (!said) return;
				if (!view?.run?.pending && answerInput) { answerInput.value = said; answerInput.focus(); return; }
				const target = view?.run?.pending?.option;
				const score = target ? similarity(said, target.say) : 0;
				sayStatus.textContent = `Heard: ${said}${target ? ` · ${Math.round(score * 100)}% match to the target line` : ""}`;
			},
		}, { signal });
	};


	// ---- actions ---------------------------------------------------------------------------

	const absorb = (next: JourneyView) => {
		view = next;
		nearMiss = null;
		nearMissText = "";
		render();
		primeAudio(next);
	};

	const start = (chain: string, mode: "explore" | "challenge") => guarded(message, async () => {
		atHome = false;
		absorb(await call<JourneyView>("journey.start", { chain, mode }));
	});
	const choose = (option: string, how: "pick" | "challenge", text?: string) => guarded(message, async () => {
		const next = await call<JourneyView>("journey.choose", { option, how, ...(text ? { text } : {}) });
		absorb(next);
		const chosen = next.run?.pending?.option;
		if (!chosen) return;
		await speakLine(chosen.say);
		const sampled = sampledOf(next);
		if (sampled) await speakLine(sampled.say, { fast: sampled.fast });
	});
	const answer = (text: string, how: "type" | "say") => guarded(message, async () => {
		const result = await call<CheckReply>("journey.answer", { text, how });
		view = result.view;
		nearMiss = result.check.verdict === "close" ? result.check : null;
		nearMissText = nearMiss ? text : "";
		render();
		if (result.check.verdict === "matched") {
			const chosen = result.view.run?.pending?.option;
			if (chosen) await speakLine(chosen.say);
		}
		const sampled = sampledOf(result.view);
		if (sampled) await speakLine(sampled.say, { fast: sampled.fast });
	});
	const whatif = (reply: string) => guarded(message, async () => {
		const next = await call<JourneyView>("journey.whatif", { reply });
		absorb(next);
		const sampled = sampledOf(next);
		if (sampled) await speakLine(sampled.say, { fast: sampled.fast });
	});
	const advance = () => guarded(message, async () => { absorb(await call<JourneyView>("journey.next")); });
	const rewind = (index: number) => guarded(message, async () => { absorb(await call<JourneyView>("journey.rewind", { index })); });
	const showHome = () => { atHome = true; render(); };
	const endRun = () => guarded(message, async () => { atHome = true; absorb(await call<JourneyView>("journey.reset")); });
	const coach = async () => {
		const text = view?.run?.pending?.text ?? said;
		if (!text.trim()) { deps.notify("Type or dictate an answer first.", "error"); return; }
		if (!model.value) { deps.notify("Choose a model in the picker first (nothing runs until you press Check).", "error"); return; }
		checking = true;
		checkBox.replaceChildren(h("p", { class: "mdr-muted", text: "Asking the model…" }));
		try {
			const reply = await call<CoachReply>("journey.check", { text, model: model.value });
			checkBox.replaceChildren(h("div", { class: "mdr-j-coach", "data-verdict": reply.verdict },
				h("div", { class: "mdr-j-actions" }, h("span", { class: "mdr-badge", text: reply.verdict }), h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Check again", onClick: () => void coach() })),
				h("p", { text: reply.feedback }),
				reply.correction ? h("div", { class: "mdr-j-correction" },
					h("div", { class: "mdr-j-hanzi-sm", lang: "zh-CN", text: reply.correction }),
					reply.pinyin ? h("div", { class: "mdr-pinyin", text: reply.pinyin }) : null,
					h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear the correction", text: "🔊", onClick: () => speak(reply.correction!) })) : null));
		} catch (error) {
			checkBox.replaceChildren(h("p", { class: "mdr-error", role: "alert", text: errorText(error) }));
		} finally {
			checking = false;
		}
	};

	function render() {
		if (!view) return;
		clear(main);
		clear(lookupBox);
		lookupBox.hidden = true;
		if (view.run && !atHome) {
			renderRun(view.run);
			ensureDictation();
		} else { renderHome(); tools.hidden = true; }
	}

	put(container, h("section", { class: "mdr-section mdr-journey" },
		h("div", { class: "mdr-j-top" },
			h("div", {}, h("h2", { class: "mdr-h2", text: "Journey" }), h("p", { class: "mdr-muted", text: "Real situations, weighted outcomes, and every line explained." })),
			h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "How it works", onClick: () => deps.ctx.ui.openDialog({
				title: "How Journey works", content: h("div", { class: "mdr-j-help" },
					h("p", { text: "Each step is a scene. Read what the other person says, then choose a line. The reply is sampled from weighted outcomes, so the same choice can go differently on another run. Unexpected replies (fast speech, a follow-up, not understanding you) are part of the model, not errors." }),
					h("p", { text: "Explore shows every option and lets you rewind or audition another reply. Challenge hides the options until you type or dictate an answer; a fuzzy match accepts a near miss, and a listed mistake is explained instead of advancing." }),
					h("p", { text: "Exposure (words met and words used) is a counter, not an FSRS signal. Use “Add to review” to create real cards." }),
					h("p", { class: "mdr-muted", text: "Seed content is AI-authored and unverified. Verify with a teacher." })),
			}, { signal }) })),
		message, main, lookupBox, tools));

	const offResync = deps.ctx.onResync(() => { if (view) void guarded(message, async () => { absorb(await call<JourneyView>("journey.state")); }); });

	void guarded(message, async () => {
		absorb(await call<JourneyView>("journey.state"));
	});

	return () => {
		sayIt?.dispose();
		dictation?.dispose();
		picker?.dispose();
		offResync();
	};
}
