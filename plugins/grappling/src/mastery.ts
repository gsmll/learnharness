import { createEmptyCard, fsrs, generatorParameters, type Card, type Grade, type State } from "ts-fsrs";
import type { GraphIndex } from "./graph.ts";
import type {
  ChannelMastery, ChannelView, EventKind, EventSource, ItemMastery, Mark, MasteryChannel, MasteryCounts, MasteryEvent,
  MasteryState, MasteryView, StoredCard,
} from "./types.ts";
import { MASTERY_CHANNELS } from "./types.ts";

const DAY = 86400000;
/** How strongly each evidence kind moves its channel's FSRS memory state. */
export const EVENT_WEIGHT: Record<EventKind, number> = { live: 1, drill: 0.7, decide: 0.8, review: 0.6, sim: 0.4 };
/** Which memory card an evidence kind belongs to. */
export const CHANNEL_OF: Record<EventKind, MasteryChannel> = { review: "know", decide: "decide", sim: "decide", drill: "drill", live: "live" };
/** Below this retrievability an item that was known is shown as decaying. */
export const DECAY_THRESHOLD = 0.7;
const MAX_EVENTS = 40;
const CHANNEL_ORDER: MasteryChannel[] = ["live", "drill", "decide", "know"];

// Short-term steps are off: BJJ skills are re-tested on mat days, not in minutes. Fuzz is off for determinism.
const scheduler = fsrs(generatorParameters({ enable_fuzz: false, enable_short_term: false }));

export type ChannelCounts = ChannelMastery["counts"];

export function emptyCounts(): ChannelCounts {
  return { review: 0, decide: 0, drill: 0, live: 0, sim: 0, fail: 0, success: 0 };
}
export function emptyChannel(now: number): ChannelMastery {
  return { card: fromCard(createEmptyCard(new Date(now))), events: [], counts: emptyCounts() };
}
export function emptyMastery(now: number): ItemMastery {
  return {
    card: fromCard(createEmptyCard(new Date(now))),
    events: [],
    counts: emptyCounts(),
    channels: { know: emptyChannel(now), decide: emptyChannel(now), drill: emptyChannel(now), live: emptyChannel(now) },
  };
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

/** One FSRS update on one channel. The update is blended by the evidence weight. */
function applyChannelEvent(prev: ChannelMastery, event: MasteryEvent, now: number): ChannelMastery {
  const m: ChannelMastery = { card: { ...prev.card }, events: prev.events.map(e => ({ ...e })), counts: { ...prev.counts } };
  const t = event.t ?? now;
  const before = toCard(m.card);
  const next = scheduler.next(before, new Date(t), event.rating as Grade).card;
  const w = EVENT_WEIGHT[event.kind];
  const blend = (a: number, b: number) => a + w * (b - a);
  const reviewed = m.card.reps > 0;
  const stability = Math.max(0.1, reviewed ? blend(before.stability, next.stability) : next.stability * w);
  const difficulty = reviewed ? blend(before.difficulty, next.difficulty) : next.difficulty;
  m.card = {
    ...fromCard(next), stability, difficulty,
    due: t + Math.max(1, Math.round(stability)) * DAY, scheduled_days: Math.max(1, Math.round(stability)),
  };
  m.events.push({ ...event, t });
  if (m.events.length > MAX_EVENTS) m.events.splice(0, m.events.length - MAX_EVENTS);
  m.counts[event.kind]++;
  if (event.rating === 1) m.counts.fail++; else m.counts.success++;
  return m;
}

/** Merge channel histories into the compact aggregate, newest last. */
function mergeEvents(channels: Record<MasteryChannel, ChannelMastery>): MasteryEvent[] {
  const all: MasteryEvent[] = [];
  for (const ch of MASTERY_CHANNELS) all.push(...channels[ch].events);
  all.sort((a, b) => a.t - b.t);
  return all.slice(-MAX_EVENTS);
}
function primaryChannel(m: ItemMastery): MasteryChannel {
  let best: MasteryChannel = "know";
  let bestT = -Infinity;
  for (const ch of CHANNEL_ORDER) {
    const last = m.channels[ch].events[m.channels[ch].events.length - 1];
    if (last && last.t >= bestT) { best = ch; bestT = last.t; }
  }
  return best;
}
function ensureChannels(m: ItemMastery, now: number): void {
  m.channels ??= { know: emptyChannel(now), decide: emptyChannel(now), drill: emptyChannel(now), live: emptyChannel(now) };
  for (const ch of MASTERY_CHANNELS) {
    if (!m.channels[ch]) m.channels[ch] = emptyChannel(now);
    m.channels[ch].counts ??= emptyCounts();
  }
  m.counts ??= emptyCounts();
  m.events ??= [];
}

/** Record one piece of evidence on its channel's card. The top-level card tracks the most recently used channel. */
export function applyEvent(prev: ItemMastery | undefined, event: Omit<MasteryEvent, "t"> & { t?: number }, now: number): ItemMastery {
  const t = event.t ?? now;
  const m: ItemMastery = prev ? structuredClone(prev) : emptyMastery(t);
  ensureChannels(m, t);
  const full: MasteryEvent = { ...event, t };
  const channel = CHANNEL_OF[event.kind];
  m.channels[channel] = applyChannelEvent(m.channels[channel], full, t);
  m.counts[event.kind]++;
  if (event.rating === 1) m.counts.fail++; else m.counts.success++;
  m.events = mergeEvents(m.channels);
  m.card = m.channels[primaryChannel(m)].card;
  return m;
}

export function retrievability(m: ItemMastery, now: number): number {
  if (m.card.reps === 0) return 0;
  return scheduler.retrievability(toCard(m.card), new Date(now));
}

function recentFails(events: MasteryEvent[]): boolean {
  const recent = events.slice(-4);
  const last = recent[recent.length - 1];
  if (!last || last.rating !== 1) return false;
  return recent.filter(e => e.rating === 1).length * 2 >= recent.length;
}
const positive = (events: MasteryEvent[]) => events.some(e => e.rating >= 2);

function channelState(channel: MasteryChannel, ch: ChannelMastery): MasteryState {
  if (ch.events.length === 0) return "unknown";
  if (recentFails(ch.events)) return "failing";
  switch (channel) {
    case "live": return positive(ch.events) ? "hit-live" : "failing";
    case "drill": return positive(ch.events) ? "drilled" : "failing";
    case "decide": return ch.events.some(e => e.kind === "decide" && e.rating >= 2) ? "read" : positive(ch.events) ? "rehearsed" : "failing";
    case "know": return positive(ch.events) ? "learned" : "failing";
  }
}

/**
 * The displayed state. Mat evidence outranks rehearsal, and a simulator success
 * is `rehearsed`, never `drilled`: a cognitive rep is not a motor rep.
 */
export function deriveState(m: ItemMastery | undefined): MasteryState {
  if (!m || m.events.length === 0) return "unknown";
  if (recentFails(m.events)) return "failing";
  const ch = m.channels;
  if (!ch) {
    // A pre-channel record that somehow bypassed migration: fall back to event kinds.
    if (m.events.some(e => e.kind === "live" && e.rating >= 2)) return "hit-live";
    if (m.events.some(e => e.kind === "drill" && e.rating >= 2)) return "drilled";
    if (m.events.some(e => e.kind === "sim" && e.rating >= 2)) return "rehearsed";
    return m.events.some(e => e.rating >= 2) ? "learned" : "failing";
  }
  if (positive(ch.live.events)) return "hit-live";
  if (positive(ch.drill.events)) return "drilled";
  if (ch.decide.events.some(e => e.kind === "decide" && e.rating >= 2)) return "read";
  if (positive(ch.decide.events)) return "rehearsed";
  if (positive(ch.know.events)) return "learned";
  return "failing";
}

function channelView(channel: MasteryChannel, ch: ChannelMastery, now: number): ChannelView {
  const state = channelState(channel, ch);
  if (state === "unknown") return { state, retrievability: null, decaying: false, due: null, lastAt: null, counts: ch.counts };
  const r = scheduler.retrievability(toCard(ch.card), new Date(now));
  return {
    state, retrievability: r, decaying: state !== "failing" && r < DECAY_THRESHOLD,
    due: ch.card.reps > 0 ? ch.card.due : null,
    lastAt: ch.events[ch.events.length - 1]?.t ?? null,
    counts: ch.counts,
  };
}

function earliestDue(channels: Record<MasteryChannel, ChannelMastery>): number | null {
  let due: number | null = null;
  for (const ch of MASTERY_CHANNELS) {
    const c = channels[ch].card;
    if (c.reps === 0 && channels[ch].events.length === 0) continue;
    if (due === null || c.due < due) due = c.due;
  }
  return due;
}

export function viewOf(m: ItemMastery | undefined, now: number): MasteryView {
  const counts = m?.counts ?? emptyCounts();
  const emptyChannels = (): Record<MasteryChannel, ChannelView> => ({
    know: emptyChannelView(), decide: emptyChannelView(), drill: emptyChannelView(), live: emptyChannelView(),
  });
  if (!m) return { state: "unknown", retrievability: null, decaying: false, counts, lastAt: null, due: null, channels: emptyChannels(), canDo: false, canRead: false };
  ensureChannels(m, now);
  const state = deriveState(m);
  const channels = Object.fromEntries(MASTERY_CHANNELS.map(ch => [ch, channelView(ch, m.channels[ch], now)])) as Record<MasteryChannel, ChannelView>;
  const canDo = channels.drill.state === "drilled" || channels.live.state === "hit-live";
  const canRead = channels.decide.state === "read" || channels.decide.state === "rehearsed";
  if (state === "unknown") return { state, retrievability: null, decaying: false, counts, lastAt: null, due: null, channels, canDo, canRead };
  const r = retrievability(m, now);
  return {
    state, retrievability: r, decaying: state !== "failing" && r < DECAY_THRESHOLD, counts,
    lastAt: m.events[m.events.length - 1]?.t ?? null, due: earliestDue(m.channels), channels, canDo, canRead,
  };
}
function emptyChannelView(): ChannelView {
  return { state: "unknown", retrievability: null, decaying: false, due: null, lastAt: null, counts: emptyCounts() };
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

/** Partner notes that make a live success easier or harder, used to pick the FSRS rating. */
function partnerRating(partner: string | undefined): 2 | 3 | 4 {
  if (!partner) return 3;
  const t = partner.toLowerCase();
  if (/\b(black|brown|purple|blue|advanced|stronger|bigger|heavier|better|upper belt)\b/.test(t)) return 2;
  // A success against a beginner is still a success, but not an "Easy" one: do not inflate stability.
  return 3;
}

/**
 * Map a debrief outcome and mode to an evidence event. Live successes default to
 * Good (3), not Easy; a stall is Hard (2), distinct from being countered (1).
 */
export function outcomeToEvent(
  mode: "live" | "drilled" | "sim",
  outcome: "success" | "stall" | "failure",
  partnerNotes?: string,
): { kind: EventKind; rating: 1 | 2 | 3 | 4 } {
  const kind: EventKind = mode === "live" ? "live" : mode === "sim" ? "sim" : "drill";
  if (outcome === "success") return { kind, rating: mode === "live" ? partnerRating(partnerNotes) : 3 };
  if (outcome === "stall") return { kind, rating: 2 };
  return { kind, rating: 1 };
}

/** A graph target for an option that has no explicit graphId: a principle, else the situation's position. */
export function evidenceTarget(
  option: { graphId?: string; principles?: readonly string[] },
  situation: { positionId: string } | undefined,
  ix: Pick<GraphIndex, "node" | "edge">,
): string | undefined {
  if (option.graphId && (ix.node.has(option.graphId) || ix.edge.has(option.graphId))) return option.graphId;
  for (const p of option.principles ?? []) if (ix.node.has(p) || ix.edge.has(p)) return p;
  if (situation?.positionId && ix.node.has(situation.positionId)) return situation.positionId;
  return undefined;
}

export function viewAll(mastery: Record<string, ItemMastery>, now: number): Record<string, MasteryView> {
  return Object.fromEntries(Object.entries(mastery).map(([id, m]) => [id, viewOf(m, now)]));
}

/** Items due now, most overdue first. Only channels that carry evidence produce a due date. */
export function dueItems(mastery: Record<string, ItemMastery>, now: number): { id: string; due: number; view: MasteryView }[] {
  const out: { id: string; due: number; view: MasteryView }[] = [];
  for (const [id, m] of Object.entries(mastery)) {
    const v = viewOf(m, now);
    if (v.due === null || v.due > now) continue;
    if (v.state === "unknown") continue;
    out.push({ id, due: v.due, view: v });
  }
  return out.sort((a, b) => a.due - b.due);
}

// ---- migration --------------------------------------------------------------------------------------------------------
function normalizeCounts(raw: unknown): ChannelCounts {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return { review: n(r.review), decide: n(r.decide), drill: n(r.drill), live: n(r.live), sim: n(r.sim), fail: n(r.fail), success: n(r.success) };
}
function normalizeEvents(raw: unknown): MasteryEvent[] {
  if (!Array.isArray(raw)) return [];
  const kinds: EventKind[] = ["review", "decide", "drill", "live", "sim"];
  return raw.flatMap(value => {
    if (!value || typeof value !== "object") return [];
    const e = value as Record<string, unknown>;
    if (typeof e.t !== "number" || !Number.isFinite(e.t)) return [];
    if (!kinds.includes(e.kind as EventKind)) return [];
    if (![1, 2, 3, 4].includes(e.rating as number)) return [];
    return [{
      t: e.t, kind: e.kind as EventKind, rating: e.rating as 1 | 2 | 3 | 4,
      source: (typeof e.source === "string" ? e.source : "manual") as EventSource,
      ...(typeof e.note === "string" ? { note: e.note } : {}),
    }];
  });
}
function replayChannel(events: MasteryEvent[], now: number): ChannelMastery {
  let ch = emptyChannel(now);
  for (const e of events) ch = applyChannelEvent(ch, e, now);
  return ch;
}

/**
 * v1 → v2: one mixed card becomes one card per channel. Every event and every
 * counter is preserved; the old card is kept on the channel of the last event so
 * no due date or stability is lost. New evidence then continues from that card.
 */
export function migrateItemMastery(raw: unknown): ItemMastery {
  if (!raw || typeof raw !== "object") return emptyMastery(0);
  const r = raw as Record<string, unknown>;
  if (r.channels && typeof r.channels === "object") {
    const source = r.channels as Record<string, unknown>;
    const events = normalizeEvents(r.events);
    const now = events[events.length - 1]?.t ?? 0;
    const channels = {} as Record<MasteryChannel, ChannelMastery>;
    for (const ch of MASTERY_CHANNELS) {
      const c = (source[ch] && typeof source[ch] === "object" ? source[ch] : {}) as Record<string, unknown>;
      const chEvents = normalizeEvents(c.events);
      const replayed = replayChannel(chEvents, now);
      channels[ch] = { card: (c.card && typeof c.card === "object" ? c.card : replayed.card) as StoredCard, events: chEvents, counts: normalizeCounts(c.counts) };
    }
    const m: ItemMastery = { card: (r.card && typeof r.card === "object" ? r.card : channels.know.card) as StoredCard, events, counts: normalizeCounts(r.counts), channels };
    ensureChannels(m, now);
    // A channel-less v2 record (or a partial write) can still be recovered from the aggregate history.
    if (events.length && MASTERY_CHANNELS.every(ch => m.channels[ch].events.length === 0)) {
      for (const ch of MASTERY_CHANNELS) m.channels[ch] = replayChannel(events.filter(e => CHANNEL_OF[e.kind] === ch), now);
      m.card = m.channels[primaryChannel(m)].card;
    }
    return m;
  }
  const events = normalizeEvents(r.events);
  const now = events[events.length - 1]?.t ?? 0;
  const legacyCard = r.card && typeof r.card === "object" ? (r.card as StoredCard) : undefined;
  const channels = { know: emptyChannel(now), decide: emptyChannel(now), drill: emptyChannel(now), live: emptyChannel(now) } as Record<MasteryChannel, ChannelMastery>;
  for (const ch of MASTERY_CHANNELS) channels[ch] = replayChannel(events.filter(e => CHANNEL_OF[e.kind] === ch), now);
  const counts = normalizeCounts(r.counts);
  // The mixed card was the memory state of the item; keep it on the channel it was last exercised through.
  const primary = events.length ? CHANNEL_OF[events[events.length - 1]!.kind] : "know";
  if (legacyCard) channels[primary].card = legacyCard;
  return {
    card: legacyCard ?? channels[primary].card,
    events: events.slice(-MAX_EVENTS),
    counts,
    channels,
  };
}

export function migrateMastery(raw: unknown): Record<string, ItemMastery> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([id, value]) => [id, migrateItemMastery(value)]));
}

export type { EventSource };
