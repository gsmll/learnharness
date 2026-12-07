/**
 * Authoring helpers for the standing region. Not part of the shared contract: they only build `WorldPart` data.
 * A `Region` keeps a "current situation": `sit()` opens one, then `o()` / `b()` / `t()` attach options, blocked
 * moves and threats to it. Ids are derived: option `opt.<situation without sit.>.<slug>`, blocked `blk.…`, threat `thr.…`.
 */
import type { Blocked, BlockedKind, Initiative, Option, OptionKind, OutcomeLabel, Situation, Threat, WorldPart } from "../../types.ts";
import { lg } from "../../../seed/dsl.ts";

/** [target situation, weight, label, what the opponent did, optional teaching note] */
export type Out = [to: string, weight: number, label: OutcomeLabel, opponent: string, note?: string];

export interface OptExtra { g?: string; legal?: string }

const prin = (s: string) => (s.trim() ? s.trim().split(/\s+/).map(x => `p.${x}`) : []);
const tail = (id: string) => id.replace(/^sit\./, "");

export class Region {
  sits: Situation[] = [];
  opts: Option[] = [];
  blks: Blocked[] = [];
  thrs: Threat[] = [];
  private cur = "";

  /** Re-open an already defined situation to attach more options, blocked moves or threats. */
  at(id: string): this {
    if (!this.sits.some(s => s.id === id)) throw new Error(`unknown situation ${id}`);
    this.cur = id;
    return this;
  }

  /** Open a situation. `p` is a space-separated list of principle ids without the `p.` prefix. */
  sit(id: string, positionId: string, name: string, initiative: Initiative, danger: 0 | 1 | 2 | 3, detail: string, you: string[], them: string[], priority: string, p: string, poseId?: string): this {
    this.cur = id;
    this.sits.push({ id, positionId, name, detail, grips: { you, them }, initiative, danger, priority, principles: prin(p), ...(poseId ? { poseId } : {}), source: "seed" });
    return this;
  }

  /** A terminal situation: the finish happened (`you-win`: you tapped them; `you-lose`: you were tapped). */
  end(id: string, positionId: string, name: string, kind: "you-win" | "you-lose", submissionId: string, detail: string, note: string): this {
    this.sits.push({
      id, positionId, name, detail, grips: { you: [], them: [] }, initiative: kind === "you-win" ? "you" : "them", danger: kind === "you-win" ? 0 : 3,
      priority: kind === "you-win" ? "Release the instant they tap; the round restarts standing." : "Tap early, then restart: the lesson is in the tell you missed.",
      principles: [], terminal: { kind, note, submissionId }, source: "seed",
    });
    return this;
  }

  /** Option from the current situation. */
  o(slug: string, name: string, kind: OptionKind, requires: string[], rationale: string, risk: string, steps: string[], p: string, outcomes: Out[], x: OptExtra = {}): this {
    this.opts.push({
      id: `opt.${tail(this.cur)}.${slug}`, from: this.cur, name, kind, ...(x.g ? { graphId: x.g } : {}), requires, rationale, risk, steps,
      ...(x.legal ? { legality: lg(x.legal) } : {}), principles: prin(p),
      outcomes: outcomes.map(([to, weight, label, opponentAction, note]) => ({ to, weight, label, opponentAction, ...(note ? { note } : {}) })), source: "seed",
    });
    return this;
  }

  /** Blocked move from the current situation. */
  b(slug: string, name: string, kind: BlockedKind, reason: string, unlock?: string, x: OptExtra = {}): this {
    this.blks.push({
      id: `blk.${tail(this.cur)}.${slug}`, from: this.cur, name, kind, reason, ...(unlock ? { unlock } : {}),
      ...(x.g ? { graphId: x.g } : {}), ...(x.legal ? { legality: lg(x.legal) } : {}), source: "seed",
    });
    return this;
  }

  /** Threat from the current situation. `answers` are option slugs of the same situation. */
  t(slug: string, name: string, weight: number, to: string, tell: string, answers: string[]): this {
    this.thrs.push({ id: `thr.${tail(this.cur)}.${slug}`, from: this.cur, name, weight, to, tell, answers: answers.map(a => `opt.${tail(this.cur)}.${a}`), source: "seed" });
    return this;
  }

  part(start?: string): WorldPart {
    return { ...(start ? { start } : {}), situations: this.sits, options: this.opts, blocked: this.blks, threats: this.thrs };
  }
}
