/** Terse builders so chain files read like the dialogues they describe. */
import type { Avoid, AvoidKind, Ending, Line, Option, Register, Reply, ReplyKind, Step, SwapField } from "./types.ts";

export const L = (h: string, p: string, g: string): Line => ({ h, p, g });

/** An option you can say. */
export const say = (id: string, line: Line, register: Register, why: string, extra: { grammar?: [string, string]; hear?: Reply[]; swap?: SwapField[] } = {}): Option => ({
	id, say: line, register, why,
	...(extra.grammar ? { grammar: { title: extra.grammar[0], note: extra.grammar[1] } } : {}),
	...(extra.hear ? { hear: extra.hear } : {}),
	...(extra.swap ? { swap: extra.swap } : {}),
});

/** A line to avoid. */
export const no = (id: string, kind: AvoidKind, line: Line, why: string, extra: { heard?: string; instead?: string } = {}): Avoid => ({ id, say: line, kind, why, ...extra });

interface ReplyExtra { slow?: Line; note?: string; weightFor?: Record<string, number>; fast?: boolean }
const reply = (kind: ReplyKind, id: string, weight: number, line: Line, target: { next?: string; end?: Ending; retry?: boolean }, extra: ReplyExtra = {}): Reply => ({
	id, weight, kind, say: line, ...target, ...(extra.slow ? { slow: extra.slow } : {}), ...(extra.note ? { note: extra.note } : {}), ...(extra.weightFor ? { weightFor: extra.weightFor } : {}), ...(extra.fast ? { fast: true } : {}),
});

/** What you most likely hear, then on to `next`. */
export const hear = (id: string, weight: number, line: Line, next: string, extra: ReplyExtra = {}): Reply => reply("expected", id, weight, line, { next }, extra);
/** The same thing said fast. `slow` is the clear version. */
export const fast = (id: string, weight: number, line: Line, slow: Line, next: string, extra: ReplyExtra = {}): Reply => reply("fast", id, weight, line, { next }, { ...extra, slow, fast: true });
/** An extra question or comment before the scene moves on (may point at the same step). */
export const more = (id: string, weight: number, line: Line, next: string, extra: ReplyExtra = {}): Reply => reply("followup", id, weight, line, { next }, extra);
/** Something you did not plan for. */
export const twist = (id: string, weight: number, line: Line, next: string, extra: ReplyExtra = {}): Reply => reply("surprise", id, weight, line, { next }, extra);
/** They did not understand you (or you did not understand them); the scene stays. */
export const huh = (id: string, weight: number, line: Line, extra: ReplyExtra = {}): Reply => reply("confused", id, weight, line, { retry: true }, extra);
/** The scene ends here. */
export const finish = (id: string, weight: number, line: Line, end: Ending, extra: ReplyExtra & { kind?: ReplyKind } = {}): Reply => reply(extra.kind ?? "expected", id, weight, line, { end }, extra);

export const step = (s: Step): Step => s;
