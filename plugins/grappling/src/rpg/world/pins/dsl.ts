/**
 * Authoring helpers for the pins region. Ids are derived so slugs only need to be unique per situation:
 *   option  opt.<situation id minus "sit.">.<slug>
 *   blocked blk.<same>   threat thr.<same>
 * Principle names are written without the `p.` prefix. All content is `source: "seed"` (AI-authored, unverified).
 */
import { lg } from "../../../seed/dsl.ts";
import type { BlockedKind, Initiative, Option, OptionKind, OutcomeLabel, Situation, Threat, Blocked, WorldPart } from "../../types.ts";

/** Canonical entry situations owned by other regions (the only external targets this region may use). */
export const X = {
  neutral: "sit.stand.neutral.distance",
  turtleTop: "sit.turtle.top.riding",
  turtleBottom: "sit.turtle.bottom.turtled",
  seatbeltTop: "sit.back.seatbelt.top.secured",
  hooksTop: "sit.back.hooks.top.hooks-in",
  backBottom: "sit.back.bottom.seatbelt-on",
  closedBottomPostured: "sit.closed.bottom.they-postured",
  closedTopPostured: "sit.closed.top.postured",
  halfBottomUnderhook: "sit.halfg.bottom.underhook",
  halfBottomFlat: "sit.halfg.bottom.flattened",
  halfTop: "sit.halfg.top.crossface-underhook",
  butterflyBottom: "sit.butterfly.bottom.seated",
  openBottom: "sit.open.bottom.seated",
  openTop: "sit.open.top.standing",
} as const;

/** [target situation, weight, label, what the opponent did, optional teaching note] */
export type OutT = [to: string, weight: number, label: OutcomeLabel, opponentAction: string, note?: string];

export interface SitX { you?: string[]; them?: string[]; init?: Initiative; danger?: 0 | 1 | 2 | 3; p?: string[] }
export interface OptD { req?: string[]; why: string; risk: string; steps: string[]; p?: string[]; g?: string; legal?: string; keyframes?: string[] }

const pr = (p: string[] | undefined) => (p ?? []).map(x => (x.startsWith("p.") ? x : `p.${x}`));
const key = (sitId: string) => sitId.replace(/^sit\./, "");

export class Region {
  situations: Situation[] = [];
  options: Option[] = [];
  blocked: Blocked[] = [];
  threats: Threat[] = [];

  sit(id: string, positionId: string, name: string, detail: string, priority: string, x: SitX = {}) {
    this.situations.push({
      id, positionId, name, detail, priority,
      grips: { you: x.you ?? [], them: x.them ?? [] },
      initiative: x.init ?? "you",
      danger: x.danger ?? 0,
      principles: pr(x.p ?? ["position-first"]),
      source: "seed",
    });
  }

  /** Terminal: you finished them (`tap-…`) or they finished you (`tapped-…`). */
  term(id: string, positionId: string, name: string, detail: string, kind: "you-win" | "you-lose", note: string, submissionId: string) {
    this.situations.push({
      id, positionId, name, detail,
      priority: kind === "you-win" ? "Release the moment they tap; control the arm or neck on the way out." : "Tap early and clearly; an injury costs months, a tap costs nothing.",
      grips: { you: [], them: [] }, initiative: "you", danger: kind === "you-win" ? 0 : 3, principles: [],
      terminal: { kind, note, submissionId }, source: "seed",
    });
  }

  opt(from: string, slug: string, name: string, kind: OptionKind, d: OptD, outcomes: OutT[]) {
    this.options.push({
      id: `opt.${key(from)}.${slug}`, from, name, kind,
      ...(d.g ? { graphId: d.g } : {}),
      requires: d.req ?? [], rationale: d.why, risk: d.risk, steps: d.steps,
      ...(d.legal ? { legality: lg(d.legal) } : {}),
      principles: pr(d.p ?? ["position-first"]),
      outcomes: outcomes.map(([to, weight, label, opponentAction, note]) => ({ to, weight, label, opponentAction, ...(note ? { note } : {}) })),
      ...(d.keyframes ? { keyframes: d.keyframes } : {}),
      source: "seed",
    });
  }

  blk(from: string, slug: string, name: string, kind: BlockedKind, reason: string, unlock?: string, g?: string, legal?: string) {
    this.blocked.push({
      id: `blk.${key(from)}.${slug}`, from, name, kind, reason,
      ...(unlock ? { unlock } : {}), ...(g ? { graphId: g } : {}), ...(legal ? { legality: lg(legal) } : {}),
      source: "seed",
    });
  }

  /** `answers` are option slugs of the same situation. */
  thr(from: string, slug: string, name: string, weight: number, to: string, tell: string, answers: string[]) {
    this.threats.push({
      id: `thr.${key(from)}.${slug}`, from, name, weight, to, tell,
      answers: answers.map(a => `opt.${key(from)}.${a}`), source: "seed",
    });
  }

  part(): WorldPart {
    return { situations: this.situations, options: this.options, blocked: this.blocked, threats: this.threats };
  }
}
