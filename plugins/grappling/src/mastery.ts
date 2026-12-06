import { createEmptyCard, fsrs, generatorParameters, type Card, type Grade, type State } from "ts-fsrs";
import type { EventKind, EventSource, ItemMastery, Mark, MasteryEvent, MasteryState, MasteryView, StoredCard } from "./types.ts";

const DAY = 86400000;
/** How strongly each evidence kind moves the FSRS memory state: a live success counts the most. */
export const EVENT_WEIGHT: Record<EventKind, number> = { live: 1, drill: 0.7, review: 0.6, sim: 0.4 };
/** Below this retrievability an item that was known is shown as decaying. */
export const DECAY_THRESHOLD = 0.7;
const MAX_EVENTS = 40;

// Short-term steps are off: BJJ skills are re-tested on mat days, not in minutes. Fuzz is off for determinism.
const scheduler = fsrs(generatorParameters({ enable_fuzz: false, enable_short_term: false }));

export function emptyMastery(now: number): ItemMastery {
  return { card: fromCard(createEmptyCard(new Date(now))), events: [], counts: { review: 0, drill: 0, live: 0, sim: 0, fail: 0, success: 0 } };
}
function toCard(c: StoredCard): Card {
  return {
    due: new Date(c.due), stability: c.stability, difficulty: c.difficulty, scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state as State,
    ...(c.last_review !== undefined ? { last_review: new Date(c.last_review) } : {}),
  };
}
function fromCard(c: Card): StoredCard {
  return {
    due: +c.due, stability: c.stability, difficulty: c.difficulty, scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state,
    ...(c.last_review ? { last_review: +c.last_review } : {}),
  };
}

/** Record one piece of evidence. The FSRS update is blended by the evidence weight. */
export function applyEvent(prev: ItemMastery | undefined, event: Omit<MasteryEvent, "t"> & { t?: number }, now: number): ItemMastery {
  const t = event.t ?? now;
  const m: ItemMastery = prev ? structuredClone(prev) : emptyMastery(t);
  const before = toCard(m.card);
  const next = scheduler.next(before, new Date(t), event.rating as Grade).card;
  const w = EVENT_WEIGHT[event.kind];
  const blend = (a: number, b: number) => a + w * (b - a);
  const reviewed = m.card.reps > 0;
  const stability = Math.max(0.1, reviewed ? blend(before.stability, next.stability) : next.stability * w);
  const difficulty = reviewed ? blend(before.difficulty, next.difficulty) : next.difficulty;
  const card: StoredCard = {
    ...fromCard(next), stability, difficulty,
    due: t + Math.max(1, Math.round(stability)) * DAY, scheduled_days: Math.max(1, Math.round(stability)),
  };
  m.card = card;
  m.events.push({ t, kind: event.kind, rating: event.rating, source: event.source, ...(event.note ? { note: event.note } : {}) });
  if (m.events.length > MAX_EVENTS) m.events.splice(0, m.events.length - MAX_EVENTS);
  m.counts[event.kind]++;
  if (event.rating === 1) m.counts.fail++; else m.counts.success++;
  return m;
}

export function retrievability(m: ItemMastery, now: number): number {
  if (m.card.reps === 0) return 0;
  return scheduler.retrievability(toCard(m.card), new Date(now));
}

export function deriveState(m: ItemMastery | undefined): MasteryState {
  if (!m || m.events.length === 0) return "unknown";
  const recent = m.events.slice(-4);
  const last = recent[recent.length - 1]!;
  const fails = recent.filter(e => e.rating === 1).length;
  if (last.rating === 1 && fails * 2 >= recent.length) return "failing";
  const ok = m.events.filter(e => e.rating >= 2);
  if (ok.some(e => e.kind === "live")) return "hit-live";
  if (ok.some(e => e.kind === "drill" || e.kind === "sim")) return "drilled";
  if (ok.length > 0) return "learned";
  return "failing";
}

export function viewOf(m: ItemMastery | undefined, now: number): MasteryView {
  const state = deriveState(m);
  if (!m || state === "unknown") return { state, retrievability: null, decaying: false, counts: m?.counts ?? { review: 0, drill: 0, live: 0, sim: 0, fail: 0, success: 0 }, lastAt: null, due: null };
  const r = retrievability(m, now);
  return {
    state, retrievability: r, decaying: state !== "failing" && r < DECAY_THRESHOLD, counts: m.counts,
    lastAt: m.events[m.events.length - 1]?.t ?? null, due: m.card.due,
  };
}

/** Events a manual mark stands for. "unknown" has no events: it resets the item. */
export function markToEvent(mark: Exclude<Mark, "unknown">): Pick<MasteryEvent, "kind" | "rating"> {
  switch (mark) {
    case "learned": return { kind: "review", rating: 3 };
    case "drilled": return { kind: "drill", rating: 3 };
    case "hit-live": return { kind: "live", rating: 3 };
    case "failing": return { kind: "live", rating: 1 };
  }
}
export function applyMark(prev: ItemMastery | undefined, mark: Mark, now: number): ItemMastery | undefined {
  if (mark === "unknown") return undefined;
  return applyEvent(prev, { ...markToEvent(mark), source: "manual" }, now);
}

/** Map a debrief outcome and mode to an evidence event. Stalls are soft failures. */
export function outcomeToEvent(mode: "live" | "drilled" | "sim", outcome: "success" | "stall" | "failure"): { kind: EventKind; rating: 1 | 2 | 3 | 4 } {
  const kind: EventKind = mode === "live" ? "live" : mode === "sim" ? "sim" : "drill";
  if (outcome === "success") return { kind, rating: mode === "live" ? 4 : 3 };
  if (outcome === "stall") return { kind, rating: 1 };
  return { kind, rating: 1 };
}

export function viewAll(mastery: Record<string, ItemMastery>, now: number): Record<string, MasteryView> {
  return Object.fromEntries(Object.entries(mastery).map(([id, m]) => [id, viewOf(m, now)]));
}

export type { EventSource };
