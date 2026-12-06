import type { Channel, Item, QueueEntry, Rating, TodayCounts } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { formatDue } from "./library.ts";
import { mountCard, mountIntro } from "./review-cards.ts";

interface QueueReply { entries: QueueEntry[]; counts: TodayCounts }
interface ItemReply { item: Item }
interface GradeReply { itemId: string; channel: string; due: string; reps: number }

export function mountToday(container: HTMLElement, deps: Deps): () => void {
	const message = h("p", { class: "mdr-error", role: "alert" });
	const summary = h("div", {});
	const sessionBox = h("div", {});
	let stopSession: (() => void) | null = null;
	const items = new Map<string, Promise<Item>>();
	const loadItem = (id: string): Promise<Item> => {
		let promise = items.get(id);
		if (!promise) { promise = deps.call<ItemReply>("item.get", { itemId: id }).then(r => r.item); items.set(id, promise); }
		return promise;
	};

	const stat = (value: string | number, label: string) => h("div", { class: "mdr-stat" }, h("b", { text: String(value) }), h("span", { class: "mdr-muted", text: label }));

	const showSummary = (reply: QueueReply) => {
		clear(summary);
		const { counts, entries } = reply;
		const s = deps.state.stats;
		const reviews = entries.filter(e => e.type === "card").length, intros = entries.filter(e => e.type === "intro").length;
		put(summary,
			h("div", { class: "mdr-stats" },
				stat(counts.due, "cards due"), stat(`${counts.newToday}/${counts.newLimit}`, "new items today"), stat(s.reviewsToday, "reviews today"),
				stat(counts.introduced, "items learned"), stat(s.retention30d === null ? "–" : `${s.retention30d}%`, "30-day retention")),
			reviews + intros === 0
				? h("p", { text: counts.newLimit === 0 ? "New items are off (daily limit is 0). Raise it in Mandarin settings." : counts.newToday >= counts.newLimit ? "All caught up. Today's new-item allowance is used; come back when cards fall due, or raise the limit in settings." : "Nothing is due and there is nothing new in the catalog." }) : null,
			reviews + intros > 0 ? h("div", { class: "mdr-actions" },
				h("button", { type: "button", class: "mdr-btn mdr-primary", text: `Start · ${reviews} due${intros ? ` + ${intros} new` : ""}`, "data-plugin-initial-focus": true, onClick: () => start(reply.entries) })) : null,
			h("p", { class: "mdr-muted", text: "Each word is reviewed on separate channels (recognize, read, hear, say, write) because each is a different memory. Grades use FSRS-6; Easy is never pre-selected." }),
		);
	};

	const refresh = () => guarded(message, async () => {
		const reply = await deps.call<QueueReply>("review.queue");
		if (deps.signal.aborted) return;
		showSummary(reply);
		void deps.refresh().catch(() => {});
	});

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
			sessionBox.append(h("div", { class: "mdr-card" }, h("h3", { class: "mdr-h3", text: "Session complete" }), h("p", { text: `${done} card${done === 1 ? "" : "s"} reviewed${again ? `, ${again} to see again` : ""}.` }), h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Back to Today", onClick: () => { clear(sessionBox); void refresh(); } }))));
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

	container.append(h("section", { class: "mdr-section" }, h("h2", { class: "mdr-h2", text: "Today" }), message, summary, sessionBox));
	void refresh();
	return () => { stopSession?.(); deps.stopAudio(); };
}
