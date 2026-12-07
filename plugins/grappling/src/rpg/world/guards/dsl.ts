/**
 * Compact authoring helpers for the guards region. Ids are written without the `sit.` prefix; option, blocked and
 * threat ids derive from the situation id (`opt.<situation>.<slug>`), so they are unique across regions.
 * Everything authored here is `source: "seed"` (AI-authored, unverified).
 */
import type { Legality } from "../../../types.ts";
import type { Blocked, BlockedKind, Initiative, Option, OptionKind, Outcome, OutcomeLabel, Situation, Threat } from "../../types.ts";

const sid = (id: string) => (id.startsWith("sit.") ? id : `sit.${id}`);
const pr = (s: string) => (s.trim() ? s.trim().split(/\s+/).map(p => `p.${p}`) : []);
const list = (s: string) => (s.trim() ? s.split("|").map(x => x.trim()).filter(Boolean) : []);

const LABEL: Record<string, OutcomeLabel> = { s: "success", p: "partial", x: "stuffed", c: "countered", r: "reversal" };
const BKIND: Record<string, BlockedKind> = { ill: "illegal", miss: "missing-prerequisite", low: "low-percentage", dang: "dangerous" };

/** Legality presets taken from the seed graph's submission nodes. */
export const LEG = {
  /** kneebar, toe hold, heel hooks, estima, slicers: IBJJF white illegal, ADCC legal, sub-only illegal (per graph). */
  adccOnly: { "ibjjf-white": "illegal", adcc: "legal", "sub-only": "illegal" } as Legality,
  /** straight ankle lock: IBJJF white illegal, ADCC and sub-only legal. */
  ankle: { "ibjjf-white": "illegal", adcc: "legal", "sub-only": "legal" } as Legality,
  /** knee reaping / the saddle entry: IBJJF white illegal, ADCC and EBI-style sub-only legal. */
  reap: { "ibjjf-white": "illegal", adcc: "legal", "sub-only": "legal" } as Legality,
  /** slam: illegal everywhere. */
  never: { "ibjjf-white": "illegal", adcc: "illegal", "sub-only": "illegal" } as Legality,
};

export const situations: Situation[] = [];
export const options: Option[] = [];
export const blocked: Blocked[] = [];
export const threats: Threat[] = [];

/** Situation. grips = [yours, theirs] each "a | b". */
export function S(
  id: string, positionId: string, name: string, initiative: Initiative, danger: 0 | 1 | 2 | 3,
  detail: string, priority: string, principles: string, grips: [string, string],
): void {
  situations.push({ id: sid(id), positionId, name, detail, grips: { you: list(grips[0]), them: list(grips[1]) }, initiative, danger, priority, principles: pr(principles), source: "seed" });
}

/** Terminal situation. */
export function TERM(id: string, positionId: string, kind: "you-win" | "you-lose" | "reset", name: string, detail: string, submissionId?: string): void {
  situations.push({
    id: sid(id), positionId, name, detail, grips: { you: [], them: [] },
    initiative: kind === "you-lose" ? "them" : "you", danger: kind === "you-lose" ? 3 : 0,
    priority: kind === "you-win" ? "Finish smoothly, release on the tap." : "Tap early; the joint or the blood flow is gone.",
    principles: [], terminal: { kind, note: detail, ...(submissionId ? { submissionId } : {}) }, source: "seed",
  });
}

type Out = [to: string, weight: number, label: "s" | "p" | "x" | "c" | "r", opponentAction: string, note?: string];

/** Option. steps/requires separated by " | ". outs: [to, weight, s|p|x|c|r, opponentAction, note?]. */
export function O(
  from: string, slug: string, name: string, kind: OptionKind,
  rationale: string, steps: string, risk: string, requires: string, principles: string, outs: Out[],
  extra: { g?: string; leg?: Legality } = {},
): void {
  const f = sid(from);
  options.push({
    id: `opt.${f.slice(4)}.${slug}`, from: f, name, kind,
    ...(extra.g ? { graphId: extra.g } : {}),
    requires: list(requires), rationale, risk, steps: list(steps),
    ...(extra.leg ? { legality: extra.leg } : {}),
    principles: pr(principles),
    outcomes: outs.map(([to, weight, l, opponentAction, note]): Outcome => ({ to: sid(to), weight, label: LABEL[l]!, opponentAction, ...(note ? { note } : {}) })),
    source: "seed",
  });
}

/** Blocked move. */
export function B(from: string, slug: string, name: string, kind: "ill" | "miss" | "low" | "dang", reason: string, unlock?: string, extra: { g?: string; leg?: Legality } = {}): void {
  const f = sid(from);
  blocked.push({
    id: `blk.${f.slice(4)}.${slug}`, from: f, name, kind: BKIND[kind]!, reason,
    ...(unlock ? { unlock } : {}), ...(extra.g ? { graphId: extra.g } : {}), ...(extra.leg ? { legality: extra.leg } : {}), source: "seed",
  });
}

/** Opponent threat. answers = slugs of options from the same situation, space separated. */
export function T(from: string, slug: string, name: string, weight: number, to: string, tell: string, answers: string): void {
  const f = sid(from);
  threats.push({
    id: `thr.${f.slice(4)}.${slug}`, from: f, name, weight, to: sid(to), tell,
    answers: answers.trim() ? answers.trim().split(/\s+/).map(a => `opt.${f.slice(4)}.${a}`) : [], source: "seed",
  });
}

// Cross-region canonical entry ids (owned by standing / pins), written without `sit.`.
export const X = {
  stand: "stand.neutral.distance",
  fhTop: "fh.top.snapped", fhBottom: "fh.bottom.caught",
  turtleTop: "turtle.top.riding", turtleBottom: "turtle.bottom.turtled",
  backSeatbelt: "back.seatbelt.top.secured", backHooks: "back.hooks.top.hooks-in", backBottom: "back.bottom.seatbelt-on",
  sideTop: "side.top.settled", sideFlat: "side.bottom.flat", sideFramed: "side.bottom.framed",
  sideBuggy: "side.bottom.buggy",
  mountTop: "mount.top.settled", mountFlat: "mount.bottom.flat",
  kesaTop: "kesa.top.settled", kesaBottom: "kesa.bottom.trapped",
  kobTop: "kob.top.settled", kobBottom: "kob.bottom.pinned",
  nsTop: "ns.top.settled", nsBottom: "ns.bottom.pinned",
} as const;
