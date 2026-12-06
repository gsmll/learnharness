/** FSRS-6 scheduling (ts-fsrs) over plain JSON card state, mastery, and the review queue. */
import { createEmptyCard, fsrs, generatorParameters, State, type Card, type Grade } from "ts-fsrs";
import { cardKey, type CardRecord, type Channel, type Item, type ItemKind, type Mastery, type QueueEntry, type Rating, type StoredFsrs } from "./types.ts";

const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));
export const FSRS_WEIGHT_COUNT = scheduler.parameters.w.length;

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

/** Skill channels each item kind gets when introduced. `write` only for single characters
 * (a one-character word or a character item); multi-character words are written via their characters. */
export function channelsFor(item: Pick<Item, "kind" | "hanzi">): Channel[] {
	const single = [...(item.hanzi ?? "")].length === 1;
	switch (item.kind as ItemKind) {
		case "syllable": return ["hear", "say"];
		case "component": return ["recognize"];
		case "character": return ["recognize", "read", "write"];
		case "word": return single ? ["recognize", "read", "hear", "say", "write"] : ["recognize", "read", "hear", "say"];
		case "grammar": return ["recognize"];
		case "sentence": return ["hear", "read"];
	}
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

/** An item the NPC may use freely: a comprehension card has been answered at least once. */
export function isKnown(cards: CardRecord[]): boolean {
	return cards.some(c => COMPREHENSION.includes(c.channel) && c.fsrs.reps > 0);
}

export interface QueueInput {
	cards: CardRecord[];
	now: Date;
	maxReviews: number;
	/** Candidate new items, already ordered (teacher-added first, then catalog rank). */
	newCandidates: Item[];
	newRemaining: number;
	/** Items whose cards are suspended or otherwise excluded. */
	exclude?: Set<string>;
}

/** Due cards (learning steps first, then oldest due), spread so siblings of one item do not sit adjacent,
 * followed by intro entries for new items within today's allowance. */
export function buildQueue(input: QueueInput): QueueEntry[] {
	const { now, maxReviews } = input;
	const due = input.cards
		.filter(c => new Date(c.fsrs.due) <= now && !input.exclude?.has(c.itemId))
		.sort((a, b) => {
			const la = a.fsrs.state === State.Learning || a.fsrs.state === State.Relearning ? 0 : 1;
			const lb = b.fsrs.state === State.Learning || b.fsrs.state === State.Relearning ? 0 : 1;
			return la - lb || a.fsrs.due.localeCompare(b.fsrs.due) || cardKey(a.itemId, a.channel).localeCompare(cardKey(b.itemId, b.channel));
		})
		.slice(0, maxReviews);
	const ordered: CardRecord[] = [];
	const rest = [...due];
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
