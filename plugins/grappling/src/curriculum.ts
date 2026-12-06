import { FAMILIES, FAMILY_LABEL, RULESET_LABEL, SYSTEM_IDS, type MasteryView, type Settings, type SystemId } from "./types.ts";
import type { GraphIndex } from "./graph.ts";

export interface CurriculumUnit {
  id: string;
  phase: "skeleton" | "system";
  title: string;
  summary: string;
  /** Node and edge ids that make up the unit, in teaching order. */
  items: string[];
  /** Position ids the Map should focus on for this unit. */
  focus: string[];
}
export interface UnitProgress {
  total: number;
  known: number;
  drilled: number;
  live: number;
  failing: number;
  fraction: number;
}

export const SYSTEM_INFO: Record<SystemId, { title: string; summary: string }> = {
  "front-headlock": { title: "1. Front headlock web", summary: "Guillotine, anaconda, d'arce and go-behind as one system, with the Von Flue counter to the guillotine." },
  "kimura-trap": { title: "2. Kimura trap web", summary: "Kimura, armbar, americana, back take and mount from one trapped arm." },
  "mount-triad": { title: "3. Mount triad", summary: "Arm triangle, S-mount armbar, mounted triangle and back exposure from mount." },
  survival: { title: "4. Survival", summary: "Hip-escape guard recovery plus side-control, mount, pin and back escapes." },
  "judo-top": { title: "5. Judo top game for no-gi", summary: "Collar tie and underhook, kuzushi, ko-uchi, o-soto and uchi-mata; transitions to kesa, ushiro kesa, kuzure kesa and north-south; pin to submission." },
  "back-control": { title: "6. Back control", summary: "Seatbelt, hooks, body triangle, RNC, armbar and the turtle ride." },
  "leg-entanglement": { title: "7. Leg entanglements", summary: "SLX, X, K-guard, ashi, saddle and 50/50, with straight ankle locks, kneebars and heel hooks. Ruleset-gated: check your division." },
};

/** Breadth-first skeleton (all hubs, then all families) followed by one dilemma system at a time. */
export function buildCurriculum(ix: GraphIndex): CurriculumUnit[] {
  const units: CurriculumUnit[] = [];
  for (const hub of [...ix.graph.hubs].sort((a, b) => a.order - b.order)) {
    const positions = ix.graph.nodes.filter(n => n.kind === "position" && n.hub === hub.id).map(n => n.id);
    units.push({ id: `hub:${hub.id}`, phase: "skeleton", title: `Hub: ${hub.name}`, summary: hub.blurb, items: positions, focus: positions });
  }
  for (const family of FAMILIES) {
    const subs = ix.graph.nodes.filter(n => n.kind === "submission" && n.family === family).map(n => n.id);
    units.push({ id: `family:${family}`, phase: "skeleton", title: `Family: ${FAMILY_LABEL[family]}`, summary: `Recognize every ${FAMILY_LABEL[family].toLowerCase()} submission: prerequisites, mechanism, early counter and late escape.`, items: subs, focus: subs.map(id => firstEntry(ix, id)).filter((x): x is string => !!x) });
  }
  for (const system of SYSTEM_IDS) {
    const edges = ix.graph.edges.filter(e => e.systems.includes(system));
    const ids: string[] = [];
    const seen = new Set<string>();
    const push = (id: string) => { if (!seen.has(id)) { seen.add(id); ids.push(id); } };
    for (const e of edges) { push(e.from); push(e.to); }
    for (const e of edges) push(e.id);
    const focus = ids.filter(id => ix.node.get(id)?.kind === "position");
    units.push({ id: `system:${system}`, phase: "system", title: SYSTEM_INFO[system].title, summary: SYSTEM_INFO[system].summary, items: ids, focus });
  }
  return units;
}
function firstEntry(ix: GraphIndex, subId: string): string | undefined {
  return (ix.inc.get(subId) ?? []).find(e => ix.node.get(e.from)?.kind === "position")?.from;
}

const KNOWN_STATES: Record<string, boolean> = { learned: true, drilled: true, "hit-live": true };
export function unitProgress(unit: CurriculumUnit, views: Record<string, MasteryView>): UnitProgress {
  let known = 0, drilled = 0, live = 0, failing = 0;
  for (const id of unit.items) {
    const s = views[id]?.state ?? "unknown";
    if (KNOWN_STATES[s]) known++;
    if (s === "drilled" || s === "hit-live") drilled++;
    if (s === "hit-live") live++;
    if (s === "failing") failing++;
  }
  const total = unit.items.length;
  return { total, known, drilled, live, failing, fraction: total ? known / total : 0 };
}

/** The first unit that is not yet mostly learned: where the learner should work now. */
export function nextUnit(units: CurriculumUnit[], views: Record<string, MasteryView>, threshold = 0.8): CurriculumUnit | undefined {
  return units.find(u => unitProgress(u, views).fraction < threshold);
}

function profileLine(s: Settings): string {
  const p = s.profile;
  return `I am a ${p.belt} belt, ${p.weightLb} lb, ${Math.floor(p.heightIn / 12)}'${p.heightIn % 12}", training ${s.gi === "gi" ? "gi" : "no-gi"} under ${RULESET_LABEL[s.ruleset]} rules. ${p.notes} My current game: ${p.currentGame}`;
}

/** A well-formed teaching goal for the native teacher: paste it into a new session. */
export function unitTeachGoal(ix: GraphIndex, unit: CurriculumUnit, settings: Settings): string {
  const names = unit.items.filter(id => ix.node.has(id)).map(id => ix.node.get(id)!.name);
  const lines = [
    `Teach me grappling: "${unit.title}". The subject is Brazilian jiu-jitsu / grappling (use the Grappling plugin's graph and tools).`,
    profileLine(settings),
    unit.phase === "skeleton"
      ? "Go breadth-first first: help me recognize every item below and place it in the position hierarchy, then go deeper on the ones I miss. For each submission cover control prerequisites, mechanism, early counter and late escape."
      : "Go depth-first through the chains of this system: for each position, ask what the opponent's most common reaction is and what that reaction exposes. Teach it as dilemmas, not as isolated techniques.",
    `Scope: ${unit.summary}`,
    `Items (${names.length}): ${names.slice(0, 40).join(", ")}${names.length > 40 ? ", …" : ""}.`,
    "Diagnose my mechanics, not my vocabulary: describe live failure states and ask what is exposed and why. Tie every technique to a principle. Use grappling_graph_query for the graph and grappling_mastery to see my weak spots; record anything I teach you or correct with grappling_record_taught.",
  ];
  return lines.join("\n\n");
}
export function nodeTeachGoal(ix: GraphIndex, id: string, settings: Settings): string {
  const n = ix.node.get(id);
  const e = ix.edge.get(id);
  const name = n?.name ?? (e ? (e.kind === "technique" ? e.name : `${ix.node.get(e.from)?.name ?? e.from} → ${ix.node.get(e.to)?.name ?? e.to} when the opponent ${e.reaction}`) : id);
  const kind = n ? n.kind : e?.kind ?? "item";
  return [
    `Teach me grappling: "${name}" (${kind}, graph id ${id}). The subject is Brazilian jiu-jitsu / grappling (use the Grappling plugin's graph and tools).`,
    profileLine(settings),
    "Start by probing what I already know with a live failure state (what is exposed, and why), then teach the control prerequisites, the mechanism, the early counter and the late escape. End with the dilemma: what the opponent's best reaction is and where it sends me next. Tie it to principles.",
    `Call grappling_graph_query with "${id}" for the neighbouring positions and dilemmas, and record anything new with grappling_record_taught.`,
  ].join("\n\n");
}
