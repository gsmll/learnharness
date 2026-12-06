import { itemName, type GraphIndex } from "./graph.ts";
import type { ItemMastery, MasteryView, MatLogEntry, PositionNode } from "./types.ts";

export interface Hole {
  positionId: string;
  kind: "no-exit" | "no-advance" | "high-failure";
  reason: string;
  severity: number;
  /** Candidate edges that would close the hole, best first. */
  suggestions: string[];
  evidence: number;
}
export interface MissingPrerequisite { text: string; count: number; targets: string[] }
export interface HolesReport {
  holes: Hole[];
  missingPrerequisites: MissingPrerequisite[];
}
export interface Drill {
  title: string;
  startPosition: string;
  perspective: "top" | "bottom";
  constraints: string[];
  winCondition: string;
  resetRule: string;
  relatedIds: string[];
}

const KNOWN = new Set(["learned", "drilled", "hit-live"]);
const ESCAPE_TYPES = new Set(["escape", "sweep", "retention"]);
const ADVANCE_TYPES = new Set(["transition", "pass", "back-take", "submission-entry", "takedown", "throw", "sweep"]);

type MasteryRecord = Record<string, ItemMastery>;
type Views = Record<string, MasteryView>;

function failRate(m: ItemMastery | undefined): { total: number; fails: number } {
  if (!m) return { total: 0, fails: 0 };
  const recent = m.events.slice(-8);
  return { total: recent.length, fails: recent.filter(e => e.rating === 1).length };
}

/** Positions with no known way out/forward, or a high failure rate, among positions the learner has engaged with. */
export function computeHoles(ix: GraphIndex, views: Views, mastery: MasteryRecord, matlog: MatLogEntry[] = []): HolesReport {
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
    const exits = (ix.out.get(id) ?? []).filter(e => e.kind === "dilemma" || ADVANCE_TYPES.has(e.type) || ESCAPE_TYPES.has(e.type));
    const wanted = pos.perspective === "bottom" ? exits.filter(e => e.kind === "technique" && ESCAPE_TYPES.has(e.type)) : exits.filter(e => e.kind === "dilemma" || (e.kind === "technique" && ADVANCE_TYPES.has(e.type)));
    const pool = wanted.length ? wanted : exits;
    // an exit is known when the edge itself is known, or when it leads to a submission the learner knows
    const known = pool.filter(e => KNOWN.has(views[e.id]?.state ?? "unknown") || (ix.node.get(e.to)?.kind === "submission" && KNOWN.has(views[e.to]?.state ?? "unknown")));
    const evidence = (mastery[id]?.events.length ?? 0) + pool.reduce((s, e) => s + (mastery[e.id]?.events.length ?? 0), 0);
    const posFail = failRate(mastery[id]);
    if (known.length === 0 && pool.length > 0 && pos.perspective !== "neutral") {
      const kind = pos.perspective === "bottom" ? "no-exit" : "no-advance";
      const rank = (e: (typeof pool)[number]) => (views[e.id]?.state === "failing" ? 0 : 1) + (e.kind === "technique" && e.type === "escape" ? 0 : 1) + (e.kind === "dilemma" ? 2 : 0);
      holes.push({
        positionId: id, kind, evidence,
        severity: 2 + Math.min(evidence, 6) * 0.3 + posFail.fails * 0.5,
        reason: kind === "no-exit" ? `${pos.name}: no escape or sweep learned yet.` : `${pos.name}: no known advance, transition or submission from here.`,
        suggestions: [...pool].sort((a, b) => rank(a) - rank(b)).slice(0, 3).map(e => e.id),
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
  return { holes: holes.slice(0, 12), missingPrerequisites: [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8) };
}

const FALLBACK: { position: string; perspective: "top" | "bottom" }[] = [
  { position: "side.bottom", perspective: "bottom" },
  { position: "mount.top", perspective: "top" },
  { position: "fh.top", perspective: "top" },
];

/** 2–3 positional-sparring constraints for the next session, each with a win condition and a reset rule. */
export function microDrills(ix: GraphIndex, report: HolesReport, count = 3): Drill[] {
  const drills: Drill[] = [];
  const used = new Set<string>();
  const nameOf = (id: string) => itemName(ix, id);
  const add = (d: Drill) => { if (!used.has(d.startPosition) && drills.length < count) { used.add(d.startPosition); drills.push(d); } };
  for (const h of report.holes) {
    const pos = ix.node.get(h.positionId) as PositionNode | undefined;
    if (!pos) continue;
    const perspective = pos.perspective === "top" ? "top" : "bottom";
    const target = h.suggestions[0];
    const targetEdge = target ? ix.edge.get(target) : undefined;
    const goal = targetEdge ? nameOf(targetEdge.to) : "a better position";
    const via = targetEdge ? (targetEdge.kind === "technique" ? targetEdge.name : `the dilemma: ${targetEdge.reaction}`) : "any escape";
    const related = [h.positionId, ...h.suggestions];
    if (h.kind === "no-exit") {
      add({
        title: `Escape drill: ${pos.name}`, startPosition: h.positionId, perspective, relatedIds: related,
        constraints: ["Partner holds the position at 50-70% and may not submit.", `You may only use the escape '${via}' (frames first, then hips).`, "Partner gets to react to your first move but not to chase a second grip."],
        winCondition: `You reach ${goal} with your hips free and a frame in place.`,
        resetRule: "Reset to the start position if the partner settles the pin for 5 seconds, you are submitted, or you reach the goal.",
      });
    } else if (h.kind === "no-advance") {
      add({
        title: `Advance drill: ${pos.name}`, startPosition: h.positionId, perspective, relatedIds: related,
        constraints: ["Partner defends and may try to escape but may not counter-attack.", `Your first option is '${via}'. Do not rush a finish before the position is secure.`, "If the defense blocks your first choice, pivot along the matching dilemma edge."],
        winCondition: `You reach ${goal} with control (a pin, a back seatbelt or a locked submission).`,
        resetRule: "Reset after a tap, an escape to guard or 60 seconds without progress. Swap roles on every reset.",
      });
    } else {
      add({
        title: `Reps with resistance: ${pos.name}`, startPosition: h.positionId, perspective, relatedIds: related,
        constraints: ["Round 1: partner gives 30% resistance, round 2: 60%, round 3: full.", `Focus on '${via}' and say out loud which mechanical ingredient you are missing.`, "Stop and repeat the last rep slowly if it fails twice in a row."],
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
      winCondition: f.perspective === "bottom" ? "Escape to guard or a better position." : "Reach a submission or the back without losing the position.",
      resetRule: "Reset after a finish, an escape or 60 seconds without progress.",
    });
  }
  return drills;
}
