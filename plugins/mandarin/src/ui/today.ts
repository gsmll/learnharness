import type { Channel, Item, QueueEntry, Rating, TodayCounts } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { formatDue } from "./library.ts";
import { mountMissions } from "./missions.ts";
import { mountCard, mountIntro } from "./review-cards.ts";

interface PlanTask {
	kind: "review" | "new" | "challenge" | "tone" | "mission";
	id: string;
	label: string;
	detail: string;
	count?: number;
	journey?: { chain: string; step: string };
	missionId?: string;
}
export interface PlanReply {
	date: string;
	counts: TodayCounts;
	items: PlanTask[];
	queue: QueueEntry[];
	nextStep?: { chain: string; step: string; title: string; scene: string; who: string; say: { h: string; p: string; g: string }; options: { id: string; h: string; p: string; g: string; gloss: string }[]; itemId: string };
	newChunks: { id: string; hanzi?: string; pinyin?: string; gloss: string; kind: string }[];
	toneWarmup?: { drill: "tone" | "minimal-tone" | "contrast"; label: string; detail: string; pair?: { kind: "tone" | "initial" | "final"; expected: string; heard: string } };
	mission?: { id: string; title: string; detail: string; chain?: string };
}
interface QueueReply { entries: QueueEntry[]; counts: TodayCounts }
interface GradeReply { itemId: string; channel: string; due: string; reps: number }

const PLAN_SETTING = "mandarin.goal";

/** Today is the default door: one ordered plan, not six tabs of choice. */
export function mountToday(container: HTMLElement, deps: Deps): () => void {
	const message = h("p", { class: "mdr-error", role: "alert" });
	const planBox = h("div", { class: "mdr-plan" });
	const summary = h("div", {});
	const sessionBox = h("div", {});
	const missionsBox = h("div", {});
	let stopSession: (() => void) | null = null;
	let plan: PlanReply | null = null;
	const items = new Map<string, Promise<Item>>();
	const loadItem = (id: string): Promise<Item> => {
		let promise = items.get(id);
		if (!promise) { promise = deps.call<{ item: Item }>("item.get", { itemId: id }).then(r => r.item); items.set(id, promise); }
		return promise;
	};

	const stat = (value: string | number, label: string) => h("div", { class: "mdr-stat" }, h("b", { text: String(value) }), h("span", { class: "mdr-muted", text: label }));
	const goal = (() => { try { return localStorage.getItem(PLAN_SETTING) ?? ""; } catch { return ""; } })();

	const showSummary = (reply: QueueReply) => {
		clear(summary);
		const { counts, entries } = reply;
		const s = deps.state.stats;
		const reviews = entries.filter(e => e.type === "card").length, intros = entries.filter(e => e.type === "intro").length;
		put(summary,
			h("div", { class: "mdr-stats" },
				stat(counts.due, "cards due"), stat(`${counts.newToday}/${counts.newLimit}`, "new items today"), stat(s.reviewsToday, "reviews today"),
				stat(counts.introduced, "items introduced"), stat(s.retention30d === null ? "–" : `${s.retention30d}%`, "30-day retention")),
			reviews + intros === 0
				? h("p", { text: counts.newLimit === 0 ? "New items are off (daily limit is 0). Raise it in Mandarin settings." : counts.newToday >= counts.newLimit ? "All caught up. Today's new-item allowance is used; come back when cards fall due, or raise the limit in settings." : "Nothing is due and there is nothing new in the catalog." }) : null,
			reviews + intros > 0 ? h("div", { class: "mdr-actions" },
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Start · ${reviews} due${intros ? ` + ${intros} new` : ""}`, "data-plugin-initial-focus": true, onClick: () => start(entries) })) : null,
			h("p", { class: "mdr-muted", text: "Each word is reviewed on separate channels (recognize, read, hear, say, write, respond) because each is a different memory." }),
		);
	};

	const start = (entries: QueueEntry[]) => {
		stopSession?.();
		clear(sessionBox);
		clear(summary);
		const queue = [...entries];
		let done = 0, total = queue.length, again = 0;
		let cleanup: (() => void) | null = null;
		let alive = true;
		const bar = h("span", {});
		const progress = h("div", { class: "mdr-progress", role: "progressbar", "aria-label": "Session progress" }, bar);
		const stage = h("div", {});
		const note = h("p", { class: "mdr-muted", role: "status" });
		const quit = h("button", { type: "button", class: "mdr-btn", text: "End session", onClick: () => finish() });
		sessionBox.append(progress, stage, note, h("div", { class: "mdr-actions" }, quit));
		stopSession = () => { alive = false; cleanup?.(); cleanup = null; };

		const finish = () => {
			stopSession?.();
			clear(sessionBox);
			const next = plan?.nextStep;
			sessionBox.append(h("div", { class: "mdr-card" },
				h("h3", { class: "mdr-h3", text: "Session complete" }),
				h("p", { text: `${done} card${done === 1 ? "" : "s"} reviewed${again ? `, ${again} to come back to` : ""}.` }),
				h("p", { class: "mdr-muted", text: "Any card you rated Again returns in about 10 minutes, not tomorrow. The rest are spaced by FSRS." }),
				h("div", { class: "mdr-actions" },
					next ? h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Next: Challenge “${next.title}”`, onClick: () => void playChallenge(next) }) : null,
					h("button", { type: "button", class: "mdr-btn", text: "Back to the plan", onClick: () => { clear(sessionBox); void refresh(); } }))));
			void deps.refresh().catch(() => {});
		};

		const step = async (): Promise<void> => {
			if (!alive) return;
			cleanup?.(); cleanup = null; clear(stage);
			bar.style.width = `${total ? Math.round((100 * done) / total) : 0}%`;
			progress.setAttribute("aria-valuenow", String(Math.round((100 * done) / Math.max(1, total))));
			const entry = queue.shift();
			if (!entry) { finish(); return; }
			try {
				const item = await loadItem(entry.itemId);
				if (!alive || deps.signal.aborted) return;
				if (entry.type === "intro") {
					cleanup = mountIntro(stage, deps, item, () => {
						void guarded(message, async () => {
							const reply = await deps.call<{ cards: { itemId: string; channel: Channel; due: string; isNew: boolean }[] }>("review.introduce", { itemId: entry.itemId });
							queue.unshift(...reply.cards.map(c => ({ type: "card" as const, ...c })));
							total += reply.cards.length - 1;
							done++;
							await step();
						});
					});
					return;
				}
				cleanup = mountCard(stage, {
					deps, item, channel: entry.channel,
					onGrade: async (rating: Rating, detail) => {
						const reply = await deps.call<GradeReply>("review.grade", { itemId: entry.itemId, channel: entry.channel, rating, detail });
						done++;
						if (rating === 1) {
							again++;
							// Failed cards come back within this session, a few cards later.
							queue.splice(Math.min(queue.length, 3), 0, { ...entry, isNew: false });
							total++;
						}
						note.textContent = `${item.hanzi ?? item.pinyin ?? item.gloss} · ${entry.channel}: next ${formatDue(reply.due)}`;
						await step();
					},
				});
			} catch (error) { message.textContent = errorText(error); }
		};
		void step();
	};

	const playChallenge = async (next: NonNullable<PlanReply["nextStep"]>) => {
		try {
			await deps.call("journey.jump", { chain: next.chain, step: next.step, mode: "challenge" });
			// The scene itself becomes a spaced respond card. It is pre-taught, so it must not spend the daily allowance.
			await deps.call("items.introduceScene", { chain: next.chain, step: next.step }).catch(() => {});
			deps.openTab("journey");
		} catch (error) {
			message.textContent = errorText(error);
		}
	};

	const toneWarm = (warmup: NonNullable<PlanReply["toneWarmup"]>) => {
		try { localStorage.setItem("mandarin.sounds.drill", JSON.stringify(warmup.drill)); } catch { /* ignore */ }
		deps.openTab("sounds");
	};

	const taskCard = (index: number, task: PlanTask, action: () => void, actionLabel: string, extra?: HTMLElement | null, disabled = false) => h("article", { class: "mdr-plan-task", "data-kind": task.kind },
		h("div", { class: "mdr-plan-num", text: String(index) }),
		h("div", { class: "mdr-plan-body" },
			h("h3", { class: "mdr-plan-title", text: task.label }),
			h("p", { class: "mdr-plan-detail", text: task.detail }),
			extra ?? null),
		h("button", { type: "button", class: "mdr-btn mdr-primary mdr-plan-cta", text: actionLabel, disabled, onClick: action }));

	const renderPlan = (reply: PlanReply) => {
		plan = reply;
		clear(planBox);
		const counts = reply.counts;
		const done = new Set<string>();
		const cards: HTMLElement[] = [];
		put(planBox,
			h("header", { class: "mdr-plan-hero" },
				h("p", { class: "mdr-kicker", text: new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) }),
				h("h2", { class: "mdr-plan-h", text: "Today's plan" }),
				h("p", { class: "mdr-muted", text: goal ? `Your goal: ${goal}. Five steps, about twenty minutes.` : "Five steps, about twenty minutes. One door instead of six tabs." }),
				h("div", { class: "mdr-stats" }, stat(counts.due, "due"), stat(`${counts.newToday}/${counts.newLimit}`, "new today"), stat(reply.items.length, "steps ready"))));

		const reviewTask = reply.items.find(task => task.kind === "review");
		if (reviewTask) {
			const dueCards = reply.queue.filter(entry => entry.type === "card");
			cards.push(taskCard(1, reviewTask, () => start(dueCards), dueCards.length ? `Start ${dueCards.length} cards` : "Nothing due", null, dueCards.length === 0));
		}
		const newTask = reply.items.find(task => task.kind === "new");
		if (newTask) {
			const chips = h("div", { class: "mdr-chips" }, reply.newChunks.slice(0, 5).map(chunk => h("span", { class: "mdr-chip", text: `${chunk.hanzi ?? chunk.pinyin ?? ""}${chunk.gloss ? ` · ${chunk.gloss}` : ""}` })));
			const intros = reply.queue.filter(entry => entry.type === "intro");
			cards.push(taskCard(cards.length + 1, newTask, () => start(intros.length ? intros : reply.queue.filter(e => e.type === "intro")), `Learn ${reply.newChunks.length || intros.length || 5} chunks`, chips));
		}
		const challenge = reply.items.find(task => task.kind === "challenge") ?? (reply.nextStep ? { kind: "challenge" as const, id: "next", label: "Play the next scene", detail: "Options hidden; type or dictate your line.", journey: { chain: reply.nextStep.chain, step: reply.nextStep.step } } : undefined);
		if (challenge && reply.nextStep) {
			const next = reply.nextStep;
			cards.push(taskCard(cards.length + 1, { ...challenge, label: challenge.label, detail: `${next.scene} — ${next.who}: ${next.say.h}` },
				() => void playChallenge(next), "Play in Challenge",
				h("div", { class: "mdr-plan-scene" }, h("span", { lang: "zh-CN", class: "mdr-hanzi-sm", text: next.say.h }), h("span", { class: "mdr-pinyin", text: next.say.p }), h("span", { text: next.say.g }))));
		}
		const tone = reply.items.find(task => task.kind === "tone");
		if (tone) {
			const warmup = reply.toneWarmup ?? { drill: "tone" as const, label: tone.label, detail: tone.detail };
			cards.push(taskCard(cards.length + 1, tone, () => toneWarm(warmup), "2-minute warm-up", reply.toneWarmup?.pair ? h("p", { class: "mdr-muted", text: `You confuse ${reply.toneWarmup.pair.expected} and ${reply.toneWarmup.pair.heard} (${reply.toneWarmup.pair.kind}).` }) : null));
		}
		const missionTask = reply.items.find(task => task.kind === "mission");
		if (missionTask) {
			cards.push(taskCard(cards.length + 1, missionTask, () => document.getElementById("mdr-missions")?.scrollIntoView({ behavior: "smooth" }), "Log it", null));
		}
		void done;
		planBox.append(h("div", { class: "mdr-plan-list" }, cards));
		if (!cards.length) planBox.append(h("p", { class: "mdr-muted", text: "Nothing is due, nothing new fits today, and no mission is waiting. Re-read a story or walk a situation for fun." }));
		// The plan is the view; the raw queue is only for the no-plan fallback.
		clear(summary);
	};

	const refresh = () => guarded(message, async () => {
		let reply: PlanReply | null = null;
		try {
			reply = await deps.call<PlanReply>("plan.today");
		} catch {
			// Older backend: fall back to the review queue and say so plainly.
		}
		if (deps.signal.aborted) return;
		if (reply) renderPlan(reply);
		else {
			const queue = await deps.call<QueueReply>("review.queue");
			if (deps.signal.aborted) return;
			clear(planBox);
			planBox.append(h("header", { class: "mdr-plan-hero" }, h("h2", { class: "mdr-plan-h", text: "Today" }), h("p", { class: "mdr-muted", text: "The daily plan service is not available in this build; the review queue is shown instead." })));
			showSummary(queue);
		}
		void deps.refresh().catch(() => {});
	});

	container.append(h("section", { class: "mdr-section mdr-today" },
		h("div", { class: "mdr-today-head" }, h("h1", { class: "mdr-h1", text: "Mandarin" }), h("p", { class: "mdr-muted", text: "Speak first. Read and write support it." })),
		message, planBox, summary, sessionBox,
		h("section", { id: "mdr-missions", class: "mdr-section" }, missionsBox)));
	void refresh();
	const stopMissions = mountMissions(missionsBox, deps);
	return () => { stopSession?.(); stopMissions(); deps.stopAudio(); };
}
