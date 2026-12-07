import type { PluginModelPickerProps, PluginModelValue, PluginWidgetHandle, PluginDictationHandle } from "learnharness-plugin-api";
import type { ChallengeCheck, ChainInfo, JourneyView, LineView, OptionView, ReplyView, RunView, StepView } from "../journey/types.ts";
import type { Mission } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { revealLadder, type RevealHandle } from "./reveal.ts";
import { recordChunks } from "./shared.ts";
import { defaultModel } from "./models.ts";
import { mountSayIt, type SayItHandle } from "./speak.ts";

interface LookupReply { entries: { hanzi: string; pinyin: string; definitions: string[]; inLibrary?: { mastery: string; id: string } }[] }
interface CoachReply { verdict: "natural" | "understandable" | "awkward"; feedback: string; correction?: string; pinyin?: string }
interface CheckReply { view: JourneyView; check: ChallengeCheck }
interface MineReply { added: { id: string; hanzi?: string; mastery: string }[]; skipped: string[]; forecast?: { newToday: number; newLimit: number; remaining: number } }

const MINED = new Set<string>();
const VERDICT_TAG: Record<ReplyView["kind"], string> = { expected: "likely", fast: "fast speech", followup: "follow-up", confused: "not understood", surprise: "unexpected" };
const GRADE_TAG: Record<OptionView["grade"], string> = { easy: "all known", reach: "1–2 new words", stretch: "new vocabulary" };
type PinyinOverride = "auto" | "on" | "off";

const remembered: { pinyin?: PinyinOverride } = {};
try {
	const stored = JSON.parse(localStorage.getItem("mandarin.journey.pinyin") ?? "null");
	remembered.pinyin = stored === "auto" || stored === "on" || stored === "off" ? stored : undefined;
} catch { /* ignore */ }

export function mountJourney(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const main = h("div", { class: "mdr-j-main" });
	const lookupBox = h("div", { class: "mdr-lookup", hidden: true });
	const tools = h("div", { class: "mdr-j-tools", hidden: true });
	const modelHost = h("div", { class: "mdr-j-model" });
	const checkBox = h("div", { class: "mdr-j-check" });
	const sayStatus = h("p", { class: "mdr-muted", role: "status" });
	const model = { value: undefined as PluginModelValue | undefined };

	let view: JourneyView | null = null;
	let pinyinOverride: PinyinOverride = remembered.pinyin ?? "auto";
	let said = "";
	let checking = false;
	let sayIt: SayItHandle | null = null;
	let nearMiss: ChallengeCheck | null = null;
	let nearMissText = "";
	let answerInput: HTMLInputElement | null = null;
	let atHome = false;
	let lastSpoken = "";
	let dictation: PluginDictationHandle | undefined;
	let picker: PluginWidgetHandle<PluginModelPickerProps> | undefined;
	let endingMission: Mission | null = null;
	let missionFor: string | undefined;
	const ladderStages = new Map<string, number>();

	const call = <T,>(op: string, input?: unknown) => deps.call<T>(op, input);
	const canSpeak = (text: string) => !!text.trim();
	const speak = (text: string, rate?: number) => (canSpeak(text) ? deps.speak(text, rate ? { rate } : undefined) : Promise.resolve());
	const speakLine = (line: { h: string }, options: { slow?: boolean; fast?: boolean } = {}) => speak(line.h, options.slow ? 90 : options.fast ? 230 : undefined);
	const sampledOf = (next: JourneyView) => {
		const pending = next.run?.pending;
		return pending ? pending.replies.find(r => r.id === pending.sampled) : undefined;
	};

	const pinyinVisible = (mode: LineView["pinyinMode"]) => pinyinOverride === "on" || (pinyinOverride === "auto" && mode !== "hide" && mode !== "tap");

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
		if (result.added.length) {
			MINED.add(`${kind}:${key}`);
			const forecast = result.forecast ? ` It joins the new-item queue: ${result.forecast.newToday}/${result.forecast.newLimit} introduced today.` : "";
			deps.notify(`Added to review: ${extra}.${forecast}`);
		} else deps.notify(`Not added: ${extra}`, "error");
		void deps.refresh().catch(() => {});
	});

	/** Hanzi as tappable tokens, with no pinyin or English. */
	const tokenRow = (line: LineView) => h("div", { class: "mdr-j-line", lang: "zh-CN" },
		line.tokens.map(t => t.han
			? h("button", { type: "button", class: "mdr-j-word", title: t.g ? `${t.t} — ${t.g}` : "Tap for meaning", onClick: () => void lookup(t.t) }, t.t)
			: t.t));

	const lineView = (line: LineView, options: { english?: boolean } = {}) => h("div", {},
		tokenRow(line),
		options.english === false ? null : h("div", { class: "mdr-j-gloss", text: line.g }));

	const mineLine = (line: { h: string; p: string; g: string }, key: string) => h("button", {
		type: "button", class: "mdr-btn mdr-icon", title: "Add this sentence to review", "aria-label": "Add sentence to review",
		text: MINED.has(`sentence:${key}`) ? "✓" : "＋",
		onClick: () => void mine("sentence", line.h, line.p, line.g, key),
	});

	const ladder = (line: LineView, options: { englishLocked?: boolean; key?: string } = {}): RevealHandle => {
		const handle = revealLadder({
			hanzi: line.h, pinyin: line.p, gloss: line.g, pinyinMode: line.pinyinMode,
			pinyinFaded: line.pinyinMode === "hide" || line.pinyinMode === "tap",
			englishLocked: options.englishLocked,
			initialStage: options.key ? ladderStages.get(options.key) : undefined,
			onStage: options.key ? stage => ladderStages.set(options.key!, stage) : undefined,
			speak: rate => speak(line.h, rate),
			renderHanzi: () => tokenRow(line),
		});
		return handle;
	};

	// ---- home: chains + fog ----------------------------------------------------------------

	const chainCard = (chain: ChainInfo) => {
		const pct = chain.total ? Math.round((100 * chain.visited) / chain.total) : 0;
		const resumable = view?.run?.chain.id === chain.id;
		const fog = h("div", { class: "mdr-j-fog" }, chain.legs.map(leg => h("div", { class: "mdr-j-leg" },
			h("div", { class: "mdr-j-leg-name", text: leg.name }),
			h("div", { class: "mdr-j-leg-steps" }, leg.steps.map(step => h("div", {
				class: "mdr-j-node", "data-status": step.status, title: step.status === "hidden" ? "Not yet discovered" : `${step.title}${step.visits > 1 ? ` · stood here ${step.visits}×` : ""}`,
			}, h("span", { class: "mdr-j-node-dot", "aria-hidden": "true" }), h("span", { text: step.status === "hidden" ? "· · ·" : step.title })))))));
		const pre = chain.preteach;
		const preteachButton = chain.locked && pre
			? h("button", {
				type: "button", class: "mdr-btn mdr-btn-sm", text: `Pre-teach ${pre.size} chunks`,
				title: `Introduce ${pre.chunks.join(" ")} as cards, then walk in`,
				onClick: () => void guarded(message, async () => {
					const reply = await call<{ introduced: number; chunks: string[] }>("journey.preteach", { chain: chain.id });
					deps.notify(reply.introduced ? `Pre-taught ${reply.introduced} chunks. They are in Today's new queue: ${reply.chunks.join(" ")}.` : "Those chunks are already in your deck; the chain is open.");
					absorb(await call<JourneyView>("journey.state"));
					void deps.refresh().catch(() => {});
				}),
			}) : null;
		return h("article", { class: "mdr-j-chain", "data-started": String(chain.started), "data-locked": String(!!chain.locked) },
			h("div", { class: "mdr-j-chain-head" },
				h("div", {},
					h("h3", { class: "mdr-j-chain-title", text: chain.title }),
					h("p", { class: "mdr-j-chain-blurb", text: chain.blurb }),
					h("div", { class: "mdr-j-meta" },
						h("span", { class: "mdr-badge", text: `HSK ~${chain.level}` }),
						h("span", { class: "mdr-badge", text: `${chain.visited}/${chain.total} steps` }),
						chain.endings ? h("span", { class: "mdr-badge mdr-badge-good", text: `${chain.endings} ending${chain.endings === 1 ? "" : "s"}` }) : null,
						chain.next ? h("span", { class: "mdr-badge mdr-badge-warm", text: "next in the day" }) : null,
						chain.locked ? h("span", { class: "mdr-badge", text: "locked until pre-teach" }) : null)),
				h("div", { class: "mdr-j-chain-actions" },
					h("div", { class: "mdr-j-progress", role: "img", "aria-label": `${pct}% of steps visited` }, h("span", { style: `width:${pct}%` })),
					chain.locked ? preteachButton : h("button", { type: "button", class: "mdr-btn mdr-primary", text: resumable ? "Continue" : chain.started ? "Walk again" : "Walk in", onClick: () => (resumable ? (atHome = false, render()) : void start(chain.id, "explore")) }),
					chain.locked ? null : h("button", { type: "button", class: "mdr-btn", text: "Challenge", title: "Options hidden; you type or dictate the line", onClick: () => void start(chain.id, "challenge") }))),
			fog,
			chain.locked && pre ? h("p", { class: "mdr-j-chain-after", text: `Pre-teach covers: ${pre.chunks.join(" ")}` }) : null,
			chain.after ? h("p", { class: "mdr-j-chain-after", text: `Comes after: ${view?.chains.find(c => c.id === chain.after)?.title ?? chain.after}` }) : null);
	};

	const renderHome = () => {
		const data = view!;
		const active = data.run;
		const next = active?.chain ?? data.chains.find(c => !c.locked && !c.started) ?? data.chains.find(c => !c.locked) ?? data.chains[0]!;
		put(main,
			h("section", { class: "mdr-j-hero" },
				h("div", { class: "mdr-j-hero-text" },
					h("p", { class: "mdr-j-kicker", text: "Situation RPG · 中文" }),
					h("h2", { class: "mdr-j-hero-title", text: "You are standing somewhere. Choose what to say." }),
					h("p", { class: "mdr-j-hero-body", text: "Every step is a live scene: what the other person says, what you can say and why, what not to say, and what might come back. Start with First day, first words; the airport can wait for tomorrow." }),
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
			h("p", { class: "mdr-j-foot", text: `${data.mined} line${data.mined === 1 ? "" : "s"} added to review from situations. Your model keeps the rest.` }),
		);
	};

	// ---- run ------------------------------------------------------------------------------

	const optionCard = (option: OptionView, onPick: () => void) => {
		const pinyin = h("div", { class: "mdr-pinyin", text: option.say.p, hidden: !pinyinVisible(option.say.pinyinMode) });
		const meaning = h("div", { class: "mdr-j-meaning" },
			h("div", { class: "mdr-j-gloss", text: option.say.g }),
			h("div", { class: "mdr-j-option-why", text: option.why }),
			option.grammar ? h("div", { class: "mdr-j-grammar" }, h("b", { text: option.grammar.title }), h("span", { text: option.grammar.note })) : null);
		const showMeaning = h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Meaning", "aria-expanded": "false", onClick: (event: Event) => { event.stopPropagation(); meaning.hidden = !meaning.hidden; (event.currentTarget as HTMLButtonElement).setAttribute("aria-expanded", String(!meaning.hidden)); } });
		meaning.hidden = true;
		return h("div", { class: "mdr-j-option", "data-grade": option.grade },
			h("button", { type: "button", class: "mdr-j-option-pick", onClick: onPick },
				h("div", { class: "mdr-j-option-main" }, h("span", { class: "mdr-j-hanzi", lang: "zh-CN", title: "Tap Meaning below for the gloss; tap the word in a scene line to look it up", text: option.say.h }), pinyin),
				h("div", { class: "mdr-j-option-foot" },
					h("span", { class: "mdr-badge", text: GRADE_TAG[option.grade] }),
					option.unknown.length ? h("span", { class: "mdr-j-new", text: `new: ${option.unknown.join(" ")}` }) : null,
					option.chosen ? h("span", { class: "mdr-j-picked", text: `chosen ${option.chosen}×` }) : null)),
			h("div", { class: "mdr-j-option-actions" },
				h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "🔊", "aria-label": "Hear this line", onClick: () => speakLine(option.say) }),
				pinyin.hidden ? h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Pinyin", onClick: () => { pinyin.hidden = false; } }) : null,
				showMeaning),
			meaning);
	};

	const avoidCard = (avoid: StepView["avoid"][number]) => h("div", { class: "mdr-j-avoid" },
		h("div", { class: "mdr-j-avoid-head" }, h("span", { class: "mdr-j-hanzi-sm", lang: "zh-CN", text: avoid.say.h }), h("span", { class: "mdr-badge mdr-badge-bad", text: avoid.kind.replace("-", " ") })),
		h("div", { class: "mdr-pinyin", text: avoid.say.p, hidden: !pinyinVisible(avoid.say.pinyinMode) }),
		h("div", { class: "mdr-j-gloss", text: avoid.say.g }),
		h("div", { class: "mdr-j-avoid-why", text: avoid.why }),
		avoid.heard ? h("div", { class: "mdr-j-avoid-heard", text: `If you say it: ${avoid.heard}` }) : null,
	);

	const replyCard = (pending: NonNullable<RunView["pending"]>, reply: ReplyView, mode: RunView["mode"]) => {
		const sampled = pending.sampled === reply.id;
		const clickable = !sampled && mode === "explore" && !view?.run?.ending;
		const ladderLine = ladder(reply.say, { englishLocked: mode === "challenge", key: `${view?.run?.step.id}:reply:${reply.id}` });
		const card = h("div", { class: "mdr-j-reply", "data-sampled": String(sampled), "data-kind": reply.kind },
			h("div", { class: "mdr-j-reply-head" },
				h("span", { class: "mdr-j-reply-who", text: sampled ? "You hear" : mode === "explore" ? "What if" : "Also possible" }),
				h("span", { class: "mdr-j-reply-pct", text: `${reply.pct}%` }),
				h("span", { class: "mdr-badge", "data-kind": reply.kind, text: VERDICT_TAG[reply.kind] })),
			clickable ? h("div", { class: "mdr-j-audition" }, h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Hear this instead", title: "What if they had said this?", onClick: () => void whatif(reply.id) })) : null,
			ladderLine.element,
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
		const missionBox = h("div", { class: "mdr-j-ending-mission" });
		if (endingMission && missionFor === run.chain.id) {
			put(missionBox,
				h("p", { class: "mdr-j-kicker", text: "This week's mission" }),
				h("h3", { class: "mdr-h3", text: endingMission.title }),
				h("p", { text: endingMission.detail }),
				h("button", { type: "button", class: "mdr-btn", text: "Log it after you do it", onClick: () => deps.openTab("today") }));
		}
		return h("section", { class: "mdr-j-ending", "data-outcome": ending.outcome },
			h("p", { class: "mdr-j-kicker", text: ending.outcome === "great" ? "Ending · it went well" : ending.outcome === "ok" ? "Ending · you got through" : "Ending · a setback" }),
			h("h2", { class: "mdr-j-ending-title", text: ending.title }),
			h("p", { class: "mdr-j-ending-text", text: ending.text }),
			missionBox,
			h("div", { class: "mdr-j-actions" },
				next ? h("button", { type: "button", class: "mdr-btn mdr-primary", text: next.locked ? `Pre-teach: ${next.title}` : `Next: ${next.title}`, onClick: () => void (next.locked ? preteachThen(next) : start(next.id, run.mode)) }) : null,
				h("button", { type: "button", class: "mdr-btn", text: "Replay this situation", onClick: () => void start(run.chain.id, run.mode) }),
				h("button", { type: "button", class: "mdr-btn", text: "All situations", onClick: () => showHome() })));
	};

	const preteachThen = async (chain: ChainInfo) => {
		try {
			const reply = await call<{ introduced: number; chunks: string[] }>("journey.preteach", { chain: chain.id });
			deps.notify(reply.introduced ? `Pre-taught ${reply.introduced}: ${reply.chunks.join(" ")}. They are in Today's new queue.` : "Already in your deck; opening the chain.");
			absorb(await call<JourneyView>("journey.state"));
			await start(chain.id, "explore");
		} catch (error) { message.textContent = errorText(error); }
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
		const npc = ladder(step.say, { englishLocked: run.mode === "challenge", key: `${step.id}:npc` });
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
				npc.element));
	};

	const lifelines = () => h("div", { class: "mdr-j-lifelines" }, h("span", { class: "mdr-j-lifelines-label", text: "Always available:" }),
		(view?.lifelines ?? []).map(line => h("button", {
			type: "button", class: "mdr-chip", title: line.why, text: line.say.h,
			onClick: () => { speak(line.say.h); deps.notify(line.why); },
		})));

	const mountChallengeDictation = (host: HTMLElement, input: HTMLInputElement) => {
		if (!dictation) {
			dictation = deps.ctx.ui.mountDictation(host, {
				language: "zh-CN",
				onTranscript: transcript => {
					said = transcript.trim();
					if (!said || !answerInput) return;
					answerInput.value = said;
					answerInput.focus();
				},
			}, { signal });
			return;
		}
		// The widget cannot be moved between hosts; remount it into the visible Challenge panel.
		dictation.dispose();
		dictation = deps.ctx.ui.mountDictation(host, {
			language: "zh-CN",
			onTranscript: transcript => {
				said = transcript.trim();
				if (!said || !answerInput) return;
				answerInput.value = said;
				answerInput.focus();
			},
		}, { signal });
	};

	const challengeAnswer = (run: RunView) => {
		const input = h("input", { class: "mdr-input mdr-j-answer", lang: "zh-CN", placeholder: "Type in Chinese, or pinyin with tones (ni3 hao3)", "aria-label": "Your answer" });
		answerInput = input;
		const dictationHost = h("div", { class: "mdr-j-challenge-dictation" });
		const submit = () => void answer(input.value, "type");
		input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
		queueMicrotask(() => mountChallengeDictation(dictationHost, input));
		return h("section", { class: "mdr-j-challenge" },
			h("h3", { class: "mdr-j-h3", text: "What do you say?" }),
			h("p", { class: "mdr-j-hint", text: "The options are hidden. Say the line you would use. Pinyin answers need tones; a close answer lets you pick which line you meant." }),
			h("div", { class: "mdr-j-answer-row" }, input,
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Submit", onClick: submit })),
			dictationHost,
			nearMiss?.choices?.length ? h("div", { class: "mdr-j-near" },
				h("p", { class: "mdr-muted", text: nearMiss.option?.tonesMissing ? "Close — the sounds are right but the tones are missing. Which line did you mean?" : "Close. Which line did you mean?" }),
				nearMiss.choices.map(choice => h("button", { type: "button", class: "mdr-j-option mdr-j-option-compact", onClick: () => void choose(choice.id, "challenge", nearMissText) },
					h("span", { class: "mdr-j-hanzi", lang: "zh-CN", text: choice.say.h }), h("span", { class: "mdr-pinyin", text: choice.say.p }), h("span", { class: "mdr-j-gloss", text: choice.say.g })))) : null);
	};

	const avoidSection = (run: RunView) => {
		if (!run.step.avoid.length) return null;
		const revealed = run.mode === "explore" || !!run.pending;
		return h("details", { class: "mdr-j-avoids", open: run.mode === "explore" },
			h("summary", {}, h("span", { text: `What not to say (${run.step.avoid.length})` }), h("span", { class: "mdr-muted", text: revealed ? " common learner mistakes, wrong register, wrong measure words" : " revealed after you answer in Challenge mode" })),
			revealed ? h("div", { class: "mdr-j-avoid-list" }, run.step.avoid.map(avoidCard)) : null);
	};

	const mountPendingSayIt = (run: RunView, host: HTMLElement) => {
		const pending = run.pending!;
		const target = pending.option;
		if (!target) return;
		sayIt?.dispose();
		const panel = mountSayIt(host, {
			target: { hanzi: target.say.h, pinyin: target.say.p },
			call: <T,>(operation: string, input?: unknown) => deps.call<T>(operation, input),
			speak: deps.speak, signal, range: deps.state.settings.calibration,
			onResult: reply => {
				const result = reply.result as typeof reply.result & { tonesPass?: boolean; soundsPass?: boolean };
				sayStatus.textContent = `Heard: ${result.recognizedText || "(nothing)"} · ${result.score}/100 · sounds ${result.soundsPass === false ? "need work" : "clear"} · tones ${result.tonesPass === false ? "need work" : "clear"}. The reply was re-weighted by intelligibility.`;
				void guarded(message, async () => {
					const next = await call<JourneyView>("journey.sayit", {
						score: Math.max(0, Math.min(1, (result.intelligibility ?? result.score) / 100)),
						...(result.tonesPass !== undefined ? { tonesPass: result.tonesPass } : {}),
						...(result.soundsPass !== undefined ? { soundsPass: result.soundsPass } : {}),
					});
					absorb(next);
					const chunks = [...new Set(target.say.tokens.filter(token => token.han).map(token => token.t))];
					await recordChunks(deps, chunks, {
						channel: "say", source: "sayit",
						outcome: result.pass ? "pass" : result.soundsPass && result.tonesPass !== false ? "hard" : result.tonesPass && result.soundsPass !== false ? "hard" : "fail",
						confidence: Math.max(0, Math.min(1, result.score / 100)),
					});
				});
			},
		});
		sayIt = panel;
	};

	const pendingPanel = (run: RunView) => {
		const pending = run.pending!;
		const canContinue = !run.ending;
		const chosen = pending.option;
		const title = pending.verdict === "none" && !chosen ? "That did not land" : pending.avoid ? "That is one of the listed mistakes" : pending.verdict === "close" ? "Close enough to ask" : "You said it";
		const sayPanel = h("div", { class: "mdr-j-say-panel" });
		const panel = h("section", { class: "mdr-j-pending", "data-verdict": pending.verdict ?? "matched" },
			h("div", { class: "mdr-j-pending-head" },
				h("h3", { class: "mdr-j-h3", text: title }),
				pending.score !== undefined ? h("span", { class: "mdr-badge", text: `${Math.round(pending.score * 100)}% match` }) : null,
				pending.intelligibility !== undefined ? h("span", { class: "mdr-badge", "data-ok": String(pending.intelligibility >= 0.7), text: `intelligibility ${Math.round(pending.intelligibility * 100)}%` }) : null),
			chosen ? h("div", { class: "mdr-j-said" },
				h("div", { class: "mdr-j-said-head" }, h("span", { class: "mdr-j-hanzi", lang: "zh-CN", text: chosen.say.h }), h("span", { class: "mdr-pinyin", text: chosen.say.p, hidden: !pinyinVisible(chosen.say.pinyinMode) })),
				h("div", { class: "mdr-j-gloss", text: chosen.say.g }),
				h("div", { class: "mdr-j-actions" },
					h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": "Hear your line", text: "🔊", onClick: () => speakLine(chosen.say) }),
					h("button", { type: "button", class: "mdr-btn", text: "Add to review", onClick: () => void mine("sentence", chosen.say.h, chosen.say.p, chosen.say.g) }))) : null,
			pending.text && !chosen ? h("p", { class: "mdr-j-said-text", lang: "zh-CN", text: `You said: ${pending.text}` }) : null,
			pending.avoid ? h("div", { class: "mdr-j-avoid-note" }, h("b", { text: "Why it fails: " }), pending.avoid.why) : null,
			chosen ? h("div", { class: "mdr-j-say-tool" },
				h("h4", { class: "mdr-j-h4", text: "Say it yourself" }),
				h("p", { class: "mdr-j-hint", text: "Record the line. Intelligibility sets how likely “not understood” is: mumble it and you will be asked to repeat, in Explore and Challenge alike." }),
				sayPanel, sayStatus) : null,
			h("h4", { class: "mdr-j-h4", text: "What you might hear back" }),
			h("p", { class: "mdr-muted", text: run.mode === "explore" ? "These are the weighted reactions. The highlighted one happened; tap another to audition it." : "The highlighted reply is what happened. The English stays hidden until you ask for it." }),
			h("div", { class: "mdr-j-replies" }, pending.replies.map(reply => replyCard(pending, reply, run.mode))),
			canContinue ? h("div", { class: "mdr-j-actions mdr-j-continue" },
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: pending.replies.find(r => r.id === pending.sampled)?.ends ? "See how it ends" : pending.replies.find(r => r.id === pending.sampled)?.kind === "confused" ? "Try that again" : "Continue", onClick: () => void advance() })) : null);
		if (chosen) mountPendingSayIt(run, sayPanel);
		return panel;
	};

	const renderRun = (run: RunView) => {
		const step = run.step;
		answerInput = null;
		put(main,
			h("div", { class: "mdr-j-runbar" },
				h("div", { class: "mdr-j-runbar-left" },
					h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "← Situations", onClick: () => showHome() }),
					h("div", { class: "mdr-seg", role: "group", "aria-label": "Mode" },
						(["explore", "challenge"] as const).map(mode => h("button", {
							type: "button", "aria-pressed": String(run.mode === mode),
							text: mode === "explore" ? "Explore" : "Challenge",
							onClick: () => {
								if (run.mode === mode) return;
								if (mode === "challenge") void guarded(message, async () => { absorb(await call<JourneyView>("journey.challengeFrom")); });
								else void guarded(message, async () => { absorb(await call<JourneyView>("journey.jump", { chain: run.chain.id, step: step.id, mode: "explore" })); });
							},
						})))),
				h("div", { class: "mdr-j-runbar-right" },
					h("button", {
						type: "button", class: "mdr-btn mdr-btn-sm", text: `Pinyin: ${pinyinOverride}`,
						onClick: () => {
							pinyinOverride = pinyinOverride === "auto" ? "on" : pinyinOverride === "on" ? "off" : "auto";
							remembered.pinyin = pinyinOverride;
							try { localStorage.setItem("mandarin.journey.pinyin", JSON.stringify(pinyinOverride)); } catch { /* ignore */ }
							render();
						},
					}),
					run.mode === "explore" ? h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Challenge from this step", title: "Hide the options from here, keeping your path", onClick: () => void guarded(message, async () => { absorb(await call<JourneyView>("journey.challengeFrom")); deps.notify("Challenge starts at this step. Your path is kept."); }) }) : null,
					h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Restart", onClick: () => void start(run.chain.id, run.mode) }))),
			pathRail(run),
			stepHeader(run),
			run.ending ? endingCard(run)
				: run.pending ? pendingPanel(run)
					: run.mode === "challenge" ? challengeAnswer(run)
						: h("section", { class: "mdr-j-options" },
							h("h3", { class: "mdr-j-h3", text: `What you can say (${step.options.length})` }),
							h("p", { class: "mdr-j-hint", text: "Every line is graded against what you actually know. Hear it, reveal the meaning when you need it, then choose." }),
							step.options.map(option => optionCard(option, () => void choose(option.id, "pick")))),
			avoidSection(run),
			lifelines(),
		);
		tools.hidden = !run.pending;
		if (run.pending) mountTools(run);
		if (run.ending && missionFor !== run.chain.id) {
			missionFor = run.chain.id;
			void guarded(message, async () => {
				endingMission = await call<Mission>("missions.ensure", { chain: run.chain.id, title: run.chain.title });
				if (!signal.aborted) render();
			});
		}
	};

	const mountTools = (run: RunView) => {
		clear(tools);
		const pending = run.pending!;
		const target = pending.option;
		sayStatus.textContent = "Hear your line, then repeat it. Dictation is Mandarin (zh-CN) and stays in this page.";
		put(tools,
			h("div", { class: "mdr-j-tool-head" }, h("h3", { class: "mdr-j-h3", text: "Check a free-form answer" }), h("span", { class: "mdr-muted", text: "optional" })),
			target ? h("p", { class: "mdr-j-hint", text: `Target: ${target.say.h} — the Say it recorder is above with the reply.` }) : null,
			h("details", { class: "mdr-j-check-wrap" }, h("summary", { text: "Check a free-form answer with a model (optional)" }),
				h("p", { class: "mdr-muted", text: "Runs only when you press Check, on the model you choose, as a user request. Nothing is sent while you type." }),
				modelHost,
				h("div", { class: "mdr-j-actions" }, h("button", { type: "button", class: "mdr-btn", text: checking ? "Checking…" : "Check answer", disabled: checking, onClick: () => void coach() })),
				checkBox),
		);
		if (!picker) {
			picker = deps.ctx.ui.mountModelPicker(modelHost, { value: model.value, onChange: v => { model.value = v; } }, { signal });
		}
		checkBox.replaceChildren();
		picker?.update({ value: model.value, onChange: v => { model.value = v; } });
		if (!model.value) {
			void defaultModel(deps, "chat").then(value => {
				if (!value || model.value || signal.aborted) return;
				model.value = value;
				picker?.update({ value, onChange: v => { model.value = v; } });
			});
		}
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
		missionFor = undefined;
		endingMission = null;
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
	const answer = (input: string, how: "type" | "say") => guarded(message, async () => {
		const result = await call<CheckReply>("journey.answer", { text: input, how });
		view = result.view;
		nearMiss = result.check.verdict === "close" ? result.check : null;
		nearMissText = nearMiss ? input : "";
		render();
		const matchedOption = result.check.verdict === "matched" ? result.view.run?.pending?.option : undefined;
		if (result.check.verdict === "matched" && matchedOption) {
			await speakLine(matchedOption.say);
			const chunks = [...new Set(matchedOption.say.tokens.filter(token => token.han).map(token => token.t))];
			await recordChunks(deps, chunks, { channel: "say", outcome: "pass", source: "challenge", confidence: result.check.option?.score ?? 0.9 });
		} else if (result.check.verdict === "close") {
			const closest = result.check.option ? result.check.choices?.find(choice => choice.id === result.check.option!.id) : undefined;
			if (closest) {
				const chunks = [...new Set(closest.say.tokens.filter(token => token.han).map(token => token.t))];
				await recordChunks(deps, chunks, { channel: "say", outcome: "hard", source: "challenge", confidence: result.check.option?.score ?? 0.5 });
			}
		} else if (result.check.verdict === "none" || result.check.avoid) {
			const avoided = result.check.avoid ? result.view.run?.step.avoid.find(item => item.id === result.check.avoid!.id) : undefined;
			const chunks = avoided ? [...new Set(avoided.say.tokens.filter(token => token.han).map(token => token.t))] : [input];
			await recordChunks(deps, chunks, { channel: "say", outcome: "fail", source: "challenge", confidence: 0.3 });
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
	const advance = () => guarded(message, async () => {
		if (view?.run?.ending) return;
		absorb(await call<JourneyView>("journey.next"));
	});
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
		} else { renderHome(); tools.hidden = true; }
	}

	put(container, h("section", { class: "mdr-section mdr-journey" },
		h("div", { class: "mdr-j-top" },
			h("div", {}, h("h2", { class: "mdr-h2", text: "Journey" }), h("p", { class: "mdr-muted", text: "Real situations, weighted outcomes, and every line explained." })),
			h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "How it works", onClick: () => deps.ctx.ui.openDialog({
				title: "How Journey works", content: h("div", { class: "mdr-j-help" },
					h("p", { text: "Each step is a scene. Hear the other person first, tell yourself what they mean, then reveal the hanzi, pinyin and English one layer at a time. A reply is sampled from weighted outcomes; if you say your line badly, the not-understood reply gets heavier." }),
					h("p", { text: "Explore shows every option and lets you rewind or audition another reply. Challenge hides the options until you type or dictate an answer; a fuzzy match accepts a near miss, a listed mistake is explained instead of advancing, and you can switch to Challenge from the current step without restarting." }),
					h("p", { text: "New words are graded against what you have actually reviewed. Every chain except the first asks for a pre-teach of 8–12 chunks; that pre-teach goes into your new queue, not a separate system." }),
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
