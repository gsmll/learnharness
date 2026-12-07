/** FSRS-6 scheduling (ts-fsrs) over plain JSON card state, mastery, channel staging and the review queue. */
import { createEmptyCard, fsrs, generatorParameters, State, type Card, type Grade } from "ts-fsrs";
import { cardKey, type CardRecord, type Channel, type ChannelConfig, type Item, type ItemKind, type Mastery, type QueueEntry, type Rating, type StoredFsrs } from "./types.ts";

// Fuzz is on: siblings created together no longer keep identical intervals for ever.
const scheduler = fsrs(generatorParameters({ enable_fuzz: true }));
export const FSRS_WEIGHT_COUNT = scheduler.parameters.w.length;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const toCard = (s: StoredFsrs): Card => ({
	due: new Date(s.due), stability: s.stability, difficulty: s.difficulty, scheduled_days: s.scheduled_days,
	learning_steps: s.learning_steps, reps: s.reps, lapses: s.lapses, state: s.state as State,
	...(s.last_review ? { last_review: new Date(s.last_review) } : {}),
});
const fromCard = (c: Card): StoredFsrs => ({
	due: c.due.toISOString(), stability: c.stability, difficulty: c.difficulty, scheduled_days: c.scheduled_days,
	learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state as StoredFsrs["state"],
	...(c.last_review ? { last_review: c.last_review.toISOString() } : {}),
});

export const newFsrs = (now: Date): StoredFsrs => fromCard(createEmptyCard(now));

export function reviewCard(stored: StoredFsrs, rating: Rating, now: Date): StoredFsrs {
	return fromCard(scheduler.next(toCard(stored), now, rating as Grade).card);
}
/** Probability of recall in 0..1; 0 for cards that have never been reviewed. */
export function retrievability(stored: StoredFsrs, now: Date): number {
	return stored.reps === 0 ? 0 : scheduler.retrievability(toCard(stored), now);
}

/** Channels in the order they are staged, easiest first. */
export const CHANNEL_ORDER: readonly Channel[] = ["recognize", "hear", "read", "respond", "say", "write"];

/** Skill channels each item kind gets when introduced (before the settings filter).
 * `write` only for single characters (a one-character word or a character item); multi-character words
 * are written via their characters. `respond` is the scene-card production channel for sentences. */
export function channelsFor(item: Pick<Item, "kind" | "hanzi">, enabled?: ChannelConfig): Channel[] {
	const single = [...(item.hanzi ?? "")].length === 1;
	let base: Channel[];
	switch (item.kind as ItemKind) {
		case "syllable": base = ["hear", "say"]; break;
		case "component": base = ["recognize"]; break;
		case "character": base = ["recognize", "read", "write"]; break;
		case "word": base = single ? ["recognize", "read", "hear", "say", "write"] : ["recognize", "read", "hear", "say"]; break;
		case "grammar": base = ["recognize"]; break;
		case "sentence": base = ["hear", "read", "respond"]; break;
	}
	return base.filter(channel => enabled?.[channel] !== false);
}
/** Comprehension channels: reviewing any of them proves the learner understands the item. */
export const COMPREHENSION: readonly Channel[] = ["recognize", "read", "hear"];

export function masteryOf(item: Pick<Item, "introducedAt">, cards: CardRecord[]): Mastery {
	if (!item.introducedAt || !cards.length) return "new";
	const reviewed = cards.filter(c => c.fsrs.reps > 0);
	if (!reviewed.length) return "learning";
	if (reviewed.some(c => c.fsrs.state !== State.Review)) return "learning";
	const stability = reviewed.reduce((s, c) => s + c.fsrs.stability, 0) / reviewed.length;
	return stability >= 30 ? "mature" : stability >= 7 ? "known" : "learning";
}

/** A successful comprehension review: a comprehension card answered at least once and last graded Hard or better. */
export function comprehensionProven(cards: CardRecord[]): boolean {
	return cards.some(c => COMPREHENSION.includes(c.channel) && c.fsrs.reps > 0 && (c.lastRating ?? 3) >= 2);
}

const ageDays = (item: Pick<Item, "introducedAt">, now: Date): number => {
	const at = item.introducedAt ? new Date(item.introducedAt).getTime() : now.getTime();
	return (now.getTime() - at) / DAY;
};

/** Channel staging: `read` opens after a successful comprehension review; `say` from day 2, `write` from
 * day 3, `respond` from day 2. A scene card is still playable immediately through the Journey Challenge;
 * this only governs its spaced review. */
export function channelOpen(item: Item, cards: CardRecord[], channel: Channel, now: Date): boolean {
	if (channel === "read" && (item.kind === "word" || item.kind === "character")) return comprehensionProven(cards);
	if (channel === "say" && item.kind === "word") return ageDays(item, now) >= 1;
	if (channel === "write") return ageDays(item, now) >= 2;
	if (channel === "respond") return ageDays(item, now) >= 1;
	return true;
}

/** An item the NPC may use freely: one comprehension card is in Review state, its last rating was Hard or
 * better, and it was reviewed at least a day after the item was introduced. Production alone does not count. */
export function isKnown(cards: CardRecord[], now: Date = new Date(), introducedAt?: string): boolean {
	if (!cards.length) return false;
	const intro = introducedAt
		? new Date(introducedAt).getTime()
		: Math.min(...cards.map(c => new Date(c.createdAt).getTime()).filter(Number.isFinite));
	if (!Number.isFinite(intro)) return false;
	return cards.some(c => {
		if (!COMPREHENSION.includes(c.channel)) return false;
		if (c.fsrs.state !== State.Review) return false;
		if ((c.lastRating ?? 3) < 2) return false;
		if (!c.fsrs.last_review) return false;
		return new Date(c.fsrs.last_review).getTime() - intro >= DAY - 1;
	});
}

export interface QueueInput {
	cards: CardRecord[];
	now: Date;
	maxReviews: number;
	/** Candidate new items, already ordered (teacher-added first, then the resequenced curriculum). */
	newCandidates: Item[];
	newRemaining: number;
	/** Items whose cards are suspended or otherwise excluded. */
	exclude?: Set<string>;
	/** The item record for each card, needed for channel staging. Missing items are treated as open. */
	items?: Record<string, Item> | Map<string, Item>;
	/** Which channels are enabled in settings. */
	channels?: ChannelConfig;
	/** itemId → date + channels already studied that day (one channel per item per day). */
	study?: Record<string, { date: string; channels: Channel[] }>;
}

/** Due cards staged by channel, at most one channel per item per day, spread so two cards from one item
 * never sit adjacent, followed by intro entries for new items within today's allowance. */
export function buildQueue(input: QueueInput): QueueEntry[] {
	const { now, maxReviews } = input;
	const today = localDate(now);
	const cardsByItem = new Map<string, CardRecord[]>();
	for (const card of input.cards) {
		const list = cardsByItem.get(card.itemId) ?? [];
		list.push(card);
		cardsByItem.set(card.itemId, list);
	}
	const isOpen = (card: CardRecord): boolean => {
		const item = input.items instanceof Map ? input.items.get(card.itemId) : input.items?.[card.itemId];
		if (input.channels?.[card.channel] === false) return false;
		if (!item) return true;
		return channelOpen(item, cardsByItem.get(card.itemId) ?? [], card.channel, now);
	};
	const due = input.cards.filter(c => new Date(c.fsrs.due) <= now && !input.exclude?.has(c.itemId));

	// Group by item and pick at most one channel.
	const byItem = new Map<string, CardRecord[]>();
	for (const card of due) {
		const list = byItem.get(card.itemId) ?? [];
		list.push(card);
		byItem.set(card.itemId, list);
	}
	const chosen: CardRecord[] = [];
	const rank = (c: CardRecord): number => CHANNEL_ORDER.indexOf(c.channel);
	for (const [itemId, group] of byItem) {
		const studied = input.study?.[itemId];
		const studiedToday = studied?.date === today && studied.channels.length > 0;
		const candidates = group.filter(isOpen);
		if (!candidates.length) continue;
		if (studiedToday) {
			// Only a learning-step repeat of a channel already studied today may return; other channels wait for tomorrow.
			const repeat = candidates.filter(c => studied!.channels.includes(c.channel) && (c.fsrs.state === State.Learning || c.fsrs.state === State.Relearning));
			if (repeat.length) chosen.push(repeat.sort((a, b) => a.fsrs.due.localeCompare(b.fsrs.due))[0]!);
			continue;
		}
		const learning = candidates.filter(c => c.fsrs.state === State.Learning || c.fsrs.state === State.Relearning);
		const pool = learning.length ? learning : candidates;
		pool.sort((a, b) => (rank(a) - rank(b)) || a.fsrs.due.localeCompare(b.fsrs.due) || cardKey(a.itemId, a.channel).localeCompare(cardKey(b.itemId, b.channel)));
		chosen.push(pool[0]!);
	}
	chosen.sort((a, b) => {
		const la = a.fsrs.state === State.Learning || a.fsrs.state === State.Relearning ? 0 : 1;
		const lb = b.fsrs.state === State.Learning || b.fsrs.state === State.Relearning ? 0 : 1;
		return la - lb || a.fsrs.due.localeCompare(b.fsrs.due) || rank(a) - rank(b);
	});
	const selected = chosen.slice(0, maxReviews);
	// Spread siblings of an item (different items interleave) when possible.
	const ordered: CardRecord[] = [];
	const rest = [...selected];
	while (rest.length) {
		const lastItem = ordered[ordered.length - 1]?.itemId;
		const index = rest.findIndex(c => c.itemId !== lastItem);
		ordered.push(...rest.splice(index < 0 ? 0 : index, 1));
	}
	const entries: QueueEntry[] = ordered.map(c => ({ type: "card", itemId: c.itemId, channel: c.channel, due: c.fsrs.due, isNew: c.fsrs.reps === 0 }));
	for (const item of input.newCandidates.slice(0, Math.max(0, input.newRemaining))) entries.push({ type: "intro", itemId: item.id });
	return entries;
}

export function localDate(now: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
