import { effectiveLegality, itemName, type GraphIndex } from "./graph.ts";
import type { WorldIndex } from "./rpg/engine.ts";
import type { Situation } from "./rpg/types.ts";
import type { Drill, GraphEdge, ItemMastery, MasteryView, MatLogEntry, PositionNode, Ruleset } from "./types.ts";

export type { Drill } from "./types.ts";

export interface Hole {
  positionId: string;
  kind: "no-exit" | "no-advance" | "high-failure";
  reason: string;
  severity: number;
  /** Candidate edges that would close the hole, best first. Illegal targets are already removed. */
  suggestions: string[];
  evidence: number;
  /** The exits are understood but not yet performed on the mat. */
  canRead?: boolean;
  /** Recurring missing ingredient from debriefs that this position's work would address. */
  missingPrerequisite?: string;
}
export interface MissingPrerequisite { text: string; count: number; targets: string[] }
export interface HolesReport {
  holes: Hole[];
  missingPrerequisites: MissingPrerequisite[];
}

const ESCAPE_TYPES: Record<string, true> = { escape: true, sweep: true, retention: true };
const ADVANCE_TYPES: Record<string, true> = { transition: true, pass: true, "back-take": true, "submission-entry": true, takedown: true, throw: true, sweep: true };

type MasteryRecord = Record<string, ItemMastery>;
type Views = Record<string, MasteryView>;

function failRate(m: ItemMastery | undefined): { total: number; fails: number } {
  if (!m) return { total: 0, fails: 0 };
  const recent = m.events.slice(-8);
  return { total: recent.length, fails: recent.filter(e => e.rating === 1).length };
}

/** In leg entanglements `bottom` is the entangler: that is an attacking position, not an escape hole. */
export function isAttackPosition(pos: Pick<PositionNode, "hub" | "perspective">): boolean {
  return pos.perspective === "top" || (pos.hub === "leg" && pos.perspective === "bottom");
}

function legal(ix: GraphIndex, e: GraphEdge, ruleset: Ruleset | undefined): boolean {
  return !ruleset || effectiveLegality(ix, e, ruleset) !== "illegal";
}

/** The Study situations authored for one graph position, most dangerous first. */
export function situationsAt(world: WorldIndex, positionId: string): Situation[] {
  return world.world.situations
    .filter(s => s.positionId === positionId && !s.terminal)
    .sort((a, b) => b.danger - a.danger || a.name.localeCompare(b.name));
}

/** Positions with no known way out/forward, or a high failure rate, among positions the learner has engaged with. */
export function computeHoles(ix: GraphIndex, views: Views, mastery: MasteryRecord, matlog: MatLogEntry[] = [], opts: { ruleset?: Ruleset } = {}): HolesReport {
  const engaged = new Set<string>();
  const mark = (id: string) => { if (ix.node.get(id)?.kind === "position") engaged.add(id); };
  for (const id of Object.keys(mastery)) {
    const node = ix.node.get(id);
    if (node) {
      if (node.kind === "position") engaged.add(id);
      if (node.kind === "submission") for (const e of ix.inc.get(id) ?? []) mark(e.from);
      continue;
    }
    const e = ix.edge.get(id);
    if (e) mark(e.from);
  }
  const holes: Hole[] = [];
  for (const id of engaged) {
    const pos = ix.node.get(id) as PositionNode;
    const attack = isAttackPosition(pos);
    const exits = (ix.out.get(id) ?? []).filter(e => e.kind === "dilemma" || ADVANCE_TYPES[e.type] || ESCAPE_TYPES[e.type]);
    const wanted = attack
      ? exits.filter(e => e.kind === "dilemma" || (e.kind === "technique" && ADVANCE_TYPES[e.type]))
      : exits.filter(e => e.kind === "dilemma" || (e.kind === "technique" && ESCAPE_TYPES[e.type]));
    const pool = (wanted.length ? wanted : exits).filter(e => legal(ix, e, opts.ruleset));
    // "Can do" is drill or live evidence; a decision read does not close a mat hole.
    const canDo = (e: GraphEdge) => !!views[e.id]?.canDo || (ix.node.get(e.to)?.kind === "submission" && !!views[e.to]?.canDo);
    const canRead = (e: GraphEdge) => !!views[e.id]?.canRead || (ix.node.get(e.to)?.kind === "submission" && !!views[e.to]?.canRead);
    const known = pool.filter(canDo);
    const readable = pool.filter(canRead);
    const evidence = (mastery[id]?.events.length ?? 0) + pool.reduce((s, e) => s + (mastery[e.id]?.events.length ?? 0), 0);
    const posFail = failRate(mastery[id]);
    // An entangler whose every attack is illegal under this ruleset is not an escape hole: say so, do not send an escape drill.
    if (attack && pool.length === 0) {
      holes.push({
        positionId: id, kind: "no-advance", evidence, severity: 1.6 + posFail.fails * 0.4,
        reason: `${pos.name}: no legal attack learned from here under your ruleset.`,
        suggestions: [],
      });
      continue;
    }
    if (known.length === 0 && pool.length > 0 && pos.perspective !== "neutral") {
      const kind = attack ? "no-advance" : "no-exit";
      const rank = (e: GraphEdge) => (views[e.id]?.state === "failing" ? 0 : 1) + (e.kind === "technique" && e.type === "escape" ? 0 : 1) + (e.kind === "dilemma" ? 2 : 0);
      const onlyRead = readable.length > 0 && readable.length === pool.length;
      holes.push({
        positionId: id, kind, evidence,
        severity: 2 + Math.min(evidence, 6) * 0.3 + posFail.fails * 0.5 + (onlyRead ? 0.4 : 0),
        reason: kind === "no-exit"
          ? `${pos.name}: no escape or sweep learned yet.${onlyRead ? " You can read the exits but have not done them on the mat." : ""}`
          : `${pos.name}: no known advance, transition or submission from here.${onlyRead ? " You can read the attacks but have not landed one on the mat." : ""}`,
        suggestions: [...pool].sort((a, b) => rank(a) - rank(b)).slice(0, 3).map(e => e.id),
        ...(onlyRead ? { canRead: true } : {}),
      });
      continue;
    }
    // failure rate over the position and its exits
    let total = posFail.total, fails = posFail.fails;
    for (const e of pool) { const f = failRate(mastery[e.id]); total += f.total; fails += f.fails; }
    if (total >= 2 && fails / total >= 0.5) {
      const worst = [...pool].filter(e => failRate(mastery[e.id]).fails > 0).sort((a, b) => failRate(mastery[b.id]).fails - failRate(mastery[a.id]).fails);
      holes.push({
        positionId: id, kind: "high-failure", evidence: total,
        severity: 1 + (fails / total) * 3 + Math.min(total, 8) * 0.15,
        reason: `${pos.name}: ${fails} of the last ${total} attempts around here failed.`,
        suggestions: worst.slice(0, 3).map(e => e.id),
      });
    }
  }
  holes.sort((a, b) => b.severity - a.severity);
  // missing prerequisites reported by debriefs
  const counts = new Map<string, MissingPrerequisite>();
  for (const entry of matlog) for (const ev of entry.debrief?.result?.events ?? []) {
    const text = ev.missingPrerequisite?.trim();
    if (!text || ev.outcome === "success") continue;
    const key = text.toLowerCase();
    const item = counts.get(key) ?? { text, count: 0, targets: [] };
    item.count++;
    if (!item.targets.includes(ev.target)) item.targets.push(ev.target);
    counts.set(key, item);
  }
  const missingPrerequisites = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8);
  // Attach the most frequent recurring ingredient that touches this hole's work.
  for (const hole of holes) {
    const related = new Set([hole.positionId, ...hole.suggestions]);
    for (const e of ix.out.get(hole.positionId) ?? []) related.add(e.to);
    const match = missingPrerequisites.find(m => m.targets.some(t => related.has(t)));
    if (match) hole.missingPrerequisite = match.text;
  }
  return { holes: holes.slice(0, 12), missingPrerequisites };
}

const FALLBACK: { position: string; perspective: "top" | "bottom" }[] = [
  { position: "side.bottom", perspective: "bottom" },
  { position: "mount.top", perspective: "top" },
  { position: "fh.top", perspective: "top" },
];

/**
 * 2–3 positional-sparring constraints for the next session. Each is built from a
 * hole: (position, missing prerequisite, legal target edge). The target edge is
 * filtered under the learner's ruleset, so a white belt is never sent to drill a
 * kneebar from ashi.
 */
export function microDrills(ix: GraphIndex, report: HolesReport, count = 3, opts: { ruleset?: Ruleset } = {}): Drill[] {
  const drills: Drill[] = [];
  const used = new Set<string>();
  const nameOf = (id: string) => itemName(ix, id);
  const add = (d: Drill) => { if (!used.has(d.startPosition) && drills.length < count) { used.add(d.startPosition); drills.push(d); } };
  for (const h of report.holes) {
    const pos = ix.node.get(h.positionId) as PositionNode | undefined;
    if (!pos) continue;
    const perspective = pos.perspective === "top" ? "top" : "bottom";
    const attack = isAttackPosition(pos);
    const legalTargets = h.suggestions.map(id => ix.edge.get(id)).filter((e): e is GraphEdge => !!e && legal(ix, e, opts.ruleset));
    // A hole with no legal target cannot become a drill; the fallback below fills the slot.
    if (!legalTargets.length) continue;
    const targetEdge = legalTargets[0];
    const goal = targetEdge ? nameOf(targetEdge.to) : "a better position";
    const via = targetEdge ? (targetEdge.kind === "technique" ? targetEdge.name : `the dilemma: ${targetEdge.reaction}`) : attack ? "a legal attack" : "any escape";
    const related = [h.positionId, ...h.suggestions];
    const ingredient = h.missingPrerequisite ? `Missing ingredient to isolate: ${h.missingPrerequisite}.` : "";
    const base = { startPosition: h.positionId, perspective: perspective as Drill["perspective"], relatedIds: related, ...(h.missingPrerequisite ? { missingPrerequisite: h.missingPrerequisite } : {}), ...(targetEdge ? { targetEdge: targetEdge.id } : {}) };
    if (h.kind === "no-exit" || h.kind === "no-advance") {
      if (attack) {
        add({
          ...base,
          title: `Attack drill: ${pos.name}`,
          constraints: [
            "Partner defends at 50–70% and may escape but may not submit you.",
            `You may only attack with '${via}'. Build the control prerequisites first, then commit.`,
            ...(ingredient ? [ingredient] : ["Say out loud which control condition is missing when it fails."]),
          ],
          winCondition: `You reach ${goal} with control (a locked submission, a pin, or the back).`,
          resetRule: "Reset to the start position after a tap, an escape, or 60 seconds without progress.",
        });
      } else {
        add({
          ...base,
          title: `Escape drill: ${pos.name}`,
          constraints: [
            "Partner holds the position at 50–70% and may not submit.",
            `You may only use '${via}' (frames first, then hips).`,
            ...(ingredient ? [ingredient] : ["Partner gets to react to your first move but not to chase a second grip."]),
          ],
          winCondition: `You reach ${goal} with your hips free and a frame in place.`,
          resetRule: "Reset to the start position if the partner settles the pin for 5 seconds, you are submitted, or you reach the goal.",
        });
      }
    } else {
      add({
        ...base,
        title: `Reps with resistance: ${pos.name}`,
        constraints: [
          "Round 1: partner gives 30% resistance, round 2: 60%, round 3: full.",
          `Focus on '${via}' and say out loud which mechanical ingredient you are missing.`,
          ...(ingredient ? [ingredient] : ["Stop and repeat the last rep slowly if it fails twice in a row."]),
        ],
        winCondition: `Hit '${via}' three times in a row at 60% resistance, then once at full resistance.`,
        resetRule: "Reset after every rep. If the position is lost, start again from the beginning, do not scramble.",
      });
    }
  }
  for (const f of FALLBACK) {
    if (drills.length >= count) break;
    const pos = ix.node.get(f.position) as PositionNode | undefined;
    if (!pos) continue;
    add({
      title: `Positional spar: ${pos.name}`, startPosition: f.position, perspective: f.perspective, relatedIds: [f.position],
      constraints: ["Start from the position with a cooperative partner, then add resistance each round.", "Name the first dilemma you expect before you start."],
      winCondition: f.perspective === "bottom" ? "Escape to guard or a better position." : "Reach a legal submission or the back without losing the position.",
      resetRule: "Reset after a finish, an escape or 60 seconds without progress.",
    });
  }
  return drills;
}

/** One line to hold in mind tonight, built from the top hole and drill. */
export function todayIntent(ix: GraphIndex, report: HolesReport, drills: Drill[]): string {
  const drill = drills[0];
  if (!drill) return "Tonight: read the first grip, name the dilemma, and pick one clean action instead of scrambling.";
  const hole = report.holes.find(h => h.positionId === drill.startPosition) ?? report.holes[0];
  const pos = ix.node.get(drill.startPosition) ?? (hole ? ix.node.get(hole.positionId) : undefined);
  const target = drill.targetEdge ? ix.edge.get(drill.targetEdge) : undefined;
  const goal = target ? (target.kind === "technique" ? target.name : `the branch when they ${target.reaction}`) : "the first clean exit";
  const missing = drill.missingPrerequisite ? ` Fix the missing ingredient first: ${drill.missingPrerequisite}.` : "";
  return `Tonight: from ${pos?.name ?? drill.startPosition}, make ${goal} work once at full resistance.${missing}`;
}
