import type { AgentTool } from "@earendil-works/pi-agent-core";
import { OPPONENT_STYLES } from "./opponents.ts";
import { describeNode, describeSubgraph, indexGraph, resolveNode, slugify, subgraph, itemName, type GraphIndex } from "./graph.ts";
import { computeHoles, situationsAt } from "./holes.ts";
import { applyEvent, viewAll, viewOf } from "./mastery.ts";
import type { WorldIndex } from "./rpg/engine.ts";
import { validateEdgeShape, validateGraph, validateNodeShape } from "./schema.ts";
import {
  EDGE_TYPES, FAMILIES, RULESET_LABEL, SYSTEM_IDS, type GraphEdge, type GraphNode, type Legality, type Settings, type SparSession, type Store,
} from "./types.ts";

export interface ToolDeps {
  store: () => Store;
  graph: () => GraphIndex;
  save: () => void;
  now: () => number;
  notify: (topic: string) => void;
  /** Authored situations, so agents can point at a playable Study situation. */
  world?: () => WorldIndex;
}

const GATE = "When the session's subject is grappling, Brazilian jiu-jitsu, submission wrestling or judo for grappling, follow this section; otherwise ignore it completely.";

export const PROBER_INSTRUCTIONS = [
  GATE,
  "Grappling plugin: probe MECHANICS, not names. Never ask 'what is a kimura?'. Describe a live failure state ('you are in side control bottom, their forearm is on your neck, you shrimp and they follow your hips: what is exposed, and why does it fail?') and ask what is controlled, what is exposed and what the next adjustment is.",
  "Find which control prerequisites the learner can name (inside position, head position, hip angle, frames, grips, weight distribution) and which principle they invoke. Classify answers by missing ingredient, not by right or wrong technique name.",
  "Use grappling_graph_query to ground the scenario in the graph (positions, dilemmas, principles) and grappling_mastery to see what the learner already shows as weak or decaying. Scenarios must be legal under the learner's ruleset (see the tool output).",
].join("\n\n");

export const TEACHER_INSTRUCTIONS = [
  GATE,
  "Grappling plugin teaching rules:",
  "1. Teach breadth-first first: every position hub and every submission family at recognition level (what it is, who is on top, what it threatens) before depth. Depth-first comes next: follow one chain of dilemmas (position → opponent's most common reaction → what that exposes → next attack) to its end.",
  "2. For every submission teach exactly four things: control prerequisites, the breaking/strangling mechanism, the early-stage counter and the late-stage escape. Say which family it is (strangle, hyperextension, rotational, compression, spine/neck crank).",
  "3. Always tie a technique to at least one principle (inside space, knee line, elbow–knee connection, alignment, head position, kuzushi, frames vs pushes, pressure, position before submission, dilemma). Name the principle explicitly.",
  "4. Teach through dilemmas: label what the opponent's reaction is. Prefer prediction questions (what do they do? what does that expose?) over explanations.",
  "5. The graph content is AI-authored seed data and may be wrong. When the learner or their coach corrects something, record it with grappling_record_taught (user-taught data overrides the seed). Do not argue with a coach's correction.",
  "6. Respect the learner's ruleset and gi/no-gi setting from the tool output; flag legality (especially leg locks, heel hooks, cranks and slams) when it matters. Safety: heel hooks, neck cranks and spine locks need explicit tap-early warnings.",
  "Tools: grappling_graph_query (look up before teaching), grappling_record_taught (persist what was taught or corrected, optionally marking items as learned), grappling_mastery (see weak and decaying nodes).",
].join("\n\n");

export const PRACTICE_INSTRUCTIONS = [
  GATE,
  "Grappling plugin practice rules: play a RESISTING opponent. For grappling practice PREFER the plugin's problem tools over plain text problems: grappling_scenario (a live situation: position, the learner's role, grips, the opponent's reaction, ruleset; the learner states a priority and the next 2-3 moves), grappling_sequence (order the steps of a technique, finish or escape) and grappling_dilemma (the opponent reacts along a dilemma edge; the learner names the punishing follow-up). Use graph ids from grappling_graph_query in their payloads (positionId, dilemmaId, targetIds, techniqueId); the learner must state the control prerequisite, not just name the technique. Commit the model solution when posing.",
  "The host's common `target` field takes map proposition ids, not graph ids: omit it for these problems and carry graph ids only in the payload.",
  "Each submission to these tools returns graph observations (matched techniques and edges, principles invoked, legality under the ruleset, steps out of order, alternatives that also punish). They are fuzzy text matches, not a verdict: a paraphrase may match nothing and a match does not make the answer right. Read the learner's own words and thinking, then judge. The conclude tool records your assessment and reveals the model solution.",
  "Before accepting any finish, put up the most common counter from the graph (the position's dilemma edges and the submission's earlyCounter / lateEscape) as the opponent, in your reply to the submission, and require the learner to strip it or to pivot along the dilemma edge by submitting a revision (a problem accepts repeated submissions). A finish that ignores the first counter is not accepted on the first attempt: do not conclude until a revision handles it.",
  "Use grappling_graph_query to ground the counter. Use grappling_mastery to choose items that are weak or decaying. Tie the correct answer to a principle in your assessment. After each problem, record the learner's result on the graph items involved with grappling_record_practice (rate by whether they named the control prerequisite and the counter, not the technique name).",
].join("\n\n");

export const SPAR_INSTRUCTIONS = [
  "You are the OPPONENT in a text-based grappling roll. The learner states one action per turn (a grip, a movement, a technique attempt). You respond as the opponent, in two to five sentences, in the present tense.",
  "Rules for the opponent:",
  "1. Always respond with the highest-percentage counter for a competent grappler of the given style, grounded in the graph: before answering, look at the current position's outgoing edges, dilemma edges and the attempted submission's earlyCounter / lateEscape (call grappling_graph_query when you are unsure).",
  "2. NEVER concede a finish on the first attempt at a technique. The first attempt is always defended with the standard defense; say concretely what you did (for example 'I clamp my elbow to my ribs and turn my chin into your arm').",
  "3. The learner gets a finish only by stripping the defense (they must name the mechanical fix: break the grip, change the angle, gain inside position, control the head, remove the frame) or by pivoting along a dilemma edge so that your defense to option A opens option B. Vague statements like 'I armbar him' are defended; ask for the control prerequisite you would feel.",
  "4. Be a realistic opponent, not a coach: do not explain the learner's mistakes during the roll. You may attack, sweep or escape according to your style when the learner leaves an opening. Only say you tap when a finish has truly been earned by rule 3 and survives rule 4a.",
  "4a. When the learner strips the defense, the lock is on but not yet finished: try the submission's lateEscape from the graph once (for example, roll or turn with a kimura's rotation, turn in and stack against an armbar, hand-fight the choking wrist), unless the control the learner already described makes it impossible. Tap only when the learner answers the late escape, or when their stated control already prevents it.",
  "5. After each exchange, call grappling_spar_position with the position id the roll is now in (use graph ids), the technique id if one was attempted, and the outcome. Do this before replying with narrative text. Use ids from the graph; if a position does not exist use the closest one.",
  "6. Respect the stated ruleset: if the learner attempts a technique that is illegal under it, the roll is paused by the referee and restarts from the last position.",
  "7. Keep going until the learner ends the roll. Do not summarize or debrief; a separate step does that.",
].join("\n");

export function buildSparOpening(ix: GraphIndex, session: Pick<SparSession, "startPosition" | "perspective" | "style">, settings: Settings): string {
  const start = ix.node.get(session.startPosition);
  const sg = start ? subgraph(ix, session.startPosition, 2, 45) : undefined;
  const style = OPPONENT_STYLES[session.style] ?? session.style;
  return [
    "Start the roll.",
    `The learner starts in ${start?.name ?? session.startPosition} (${session.startPosition}) as the ${session.perspective} player. You are the opponent in the opposite role.`,
    `Opponent style: ${style}`,
    `Learner: ${settings.profile.belt} belt, ${settings.profile.weightLb} lb. Ruleset: ${RULESET_LABEL[settings.ruleset]} (${settings.gi === "gi" ? "gi" : "no-gi"}).`,
    "Graph context around the starting position (positions, techniques, dilemma edges):",
    sg ? describeSubgraph(ix, sg) : "(unknown position)",
    "Describe the opening situation in one or two sentences and wait for the learner's first action.",
  ].join("\n\n");
}

// ---- tools ---------------------------------------------------------------------------------------------------
type Params = Record<string, unknown>;
export function makeTool(name: string, label: string, description: string, parameters: object, run: (params: Params, signal?: AbortSignal) => string | Promise<string>): AgentTool<object> {
  return {
    name, label, description, parameters,
    async execute(_id, params, signal) {
      const text = await run((params && typeof params === "object" ? params : {}) as Params, signal);
      return { content: [{ type: "text", text }], details: undefined };
    },
  };
}

const asString = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const asStrings = (v: unknown): string[] | undefined => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : undefined);

export function queryGraph(deps: ToolDeps, input: Params): string {
  const ix = deps.graph();
  const settings = deps.store().settings;
  const ref = asString(input.center) ?? asString(input.query);
  const header = `Learner ruleset: ${RULESET_LABEL[settings.ruleset]}; ${settings.gi === "gi" ? "gi" : "no-gi"}. Graph content marked source "seed" is AI-authored and unverified.`;
  if (!ref) {
    const hubs = ix.graph.hubs.map(h => `${h.id}: ${h.name}`).join("\n");
    return `${header}\nHubs:\n${hubs}\n\nPass center (an id like mount.top or s.kimura, or a name to search) for a subgraph.`;
  }
  const node = resolveNode(ix, ref);
  if (!node) {
    const edge = ix.edge.get(ref);
    if (edge) return `${header}\n${edge.id}: ${edge.kind === "technique" ? `${edge.name} (${edge.type})` : `dilemma, opponent: ${edge.reaction}`}\n${edge.from} → ${edge.to}\n${edge.summary}\nPrinciples: ${edge.principles.join(", ") || "none"}`;
    return `${header}\nNo match for "${ref}". Try a different name or call without arguments for the hubs.`;
  }
  const depth = Math.min(3, Math.max(1, Number(input.depth) || 1));
  const sg = subgraph(ix, node.id, depth, 70);
  const mv = viewOf(deps.store().mastery[node.id], deps.now());
  const notes = node.kind === "principle"
    ? ""
    : `\nLearner mastery of ${node.id}: ${mv.state}${mv.retrievability !== null ? ` (recall ${(mv.retrievability * 100).toFixed(0)}%)` : ""}; can read: ${mv.canRead ? "yes" : "no"}, can do: ${mv.canDo ? "yes" : "no"}.`;
  const dilemmas = (ix.out.get(node.id) ?? []).filter(e => e.kind === "dilemma").map(e => e.id);
  const situationLines = node.kind === "position" && deps.world
    ? situationsAt(deps.world(), node.id).slice(0, 6).map(s => `${s.id} (${s.name}${s.terminal ? ", terminal" : ""})`)
    : [];
  const study = situationLines.length ? `\nStudy situations for ${node.id}: ${situationLines.join("; ")}. Use play.start with one of these ids to put the learner in it.` : "";
  const hint = node.kind === "position"
    ? `\nPractice ids: grappling_scenario positionId=${node.id}${dilemmas.length ? `; grappling_dilemma dilemmaId one of ${dilemmas.slice(0, 6).join(", ")}` : ""}.`
    : node.kind === "submission" ? `\nPractice ids: grappling_sequence techniqueId=${node.id}.` : "";
  return `${header}\n${describeSubgraph(ix, sg)}${notes}${study}${hint}`;
}

const LEGALITY_SCHEMA = {
  type: "object", description: "Per ruleset: legal | illegal | check.",
  properties: Object.fromEntries(["ibjjf-white", "adcc", "sub-only"].map(r => [r, { type: "string", enum: ["legal", "illegal", "check"] }])),
};
export const RECORD_TAUGHT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    nodes: {
      type: "array",
      description: "Positions, submissions or principles to add or correct. An existing id is patched (only the fields you pass change); a new node needs id (optional, derived from name), kind and name. New submissions need all four attributes.",
      items: {
        type: "object",
        properties: {
          id: { type: "string" }, kind: { type: "string", enum: ["position", "submission", "principle"] }, name: { type: "string" }, summary: { type: "string" },
          aliases: { type: "array", items: { type: "string" } },
          hub: { type: "string", description: "Hub id (positions and submissions)." },
          perspective: { type: "string", enum: ["top", "bottom", "neutral"] },
          family: { type: "string", enum: [...FAMILIES] },
          controlPrerequisites: { type: "array", items: { type: "string" } },
          mechanism: { type: "string" }, earlyCounter: { type: "string" }, lateEscape: { type: "string" },
          legality: LEGALITY_SCHEMA,
          principles: { type: "array", items: { type: "string" }, description: "Principle ids, for example p.kuzushi." },
          note: { type: "string" },
        },
        required: ["kind", "name"],
      },
    },
    edges: {
      type: "array",
      description: "Technique or dilemma edges to add or correct. A dilemma needs the opponent's reaction.",
      items: {
        type: "object",
        properties: {
          id: { type: "string" }, kind: { type: "string", enum: ["technique", "dilemma"] }, from: { type: "string" }, to: { type: "string" },
          type: { type: "string", enum: [...EDGE_TYPES] }, name: { type: "string" }, reaction: { type: "string" }, summary: { type: "string" },
          principles: { type: "array", items: { type: "string" } }, systems: { type: "array", items: { type: "string", enum: [...SYSTEM_IDS] } },
          legality: LEGALITY_SCHEMA,
        },
        required: ["kind", "from", "to"],
      },
    },
    learned: { type: "array", items: { type: "string" }, description: "Graph ids the learner just demonstrated understanding of in this session; recorded as 'learned' mastery." },
  },
} as const;

type Patch = Params;
function patchNode(existing: GraphNode | undefined, p: Patch, taken: (id: string) => boolean): GraphNode {
  const base: Params = existing ? { ...existing } : {};
  for (const [k, v] of Object.entries(p)) if (v !== undefined && k !== "source") base[k] = v;
  if (!existing) {
    const name = asString(p.name) ?? "item";
    let id = asString(p.id) ?? `u.${slugify(name)}`;
    if (!asString(p.id)) { let n = 2; const root = id; while (taken(id)) id = `${root}-${n++}`; }
    base.id = id;
    base.summary ??= "";
    if (base.kind === "submission") { base.gi ??= "both"; base.principles ??= []; base.perspective ??= "neutral"; base.legality ??= { "ibjjf-white": "check", adcc: "check", "sub-only": "legal" }; }
    if (base.kind === "position") base.perspective ??= "neutral";
  } else if (base.legality && existing && "legality" in existing) {
    base.legality = { ...(existing.legality as Legality), ...(p.legality as Partial<Legality>) };
  }
  base.source = "taught";
  return base as unknown as GraphNode;
}
function patchEdge(existing: GraphEdge | undefined, p: Patch, taken: (id: string) => boolean): GraphEdge {
  const base: Params = existing ? { ...existing } : {};
  for (const [k, v] of Object.entries(p)) if (v !== undefined && k !== "source") base[k] = v;
  if (!existing) {
    const kind = asString(p.kind) === "dilemma" ? "d" : "t";
    let id = asString(p.id) ?? `${kind}.u-${slugify(`${p.from}-${p.to}-${asString(p.name) ?? asString(p.reaction) ?? ""}`)}`;
    if (!asString(p.id)) { let n = 2; const root = id; while (taken(id)) id = `${root}-${n++}`; }
    base.id = id;
    base.summary ??= ""; base.principles ??= []; base.systems ??= [];
    if (base.kind === "technique") { base.type ??= "transition"; base.name ??= `${p.from} → ${p.to}`; }
  }
  base.source = "taught";
  return base as unknown as GraphEdge;
}

export function recordTaught(deps: ToolDeps, input: Params): string {
  const store = deps.store();
  const ix = deps.graph();
  const newNodes: Record<string, GraphNode> = {};
  const newEdges: Record<string, GraphEdge> = {};
  const created: string[] = [];
  const updated: string[] = [];
  const taken = (id: string) => ix.node.has(id) || ix.edge.has(id) || id in newNodes || id in newEdges;
  for (const raw of (input.nodes as Params[] | undefined) ?? []) {
    const existing = asString(raw.id) ? ix.node.get(raw.id as string) : undefined;
    if (!existing && !asString(raw.kind)) throw new Error("A new node needs a kind.");
    if (existing && raw.kind && raw.kind !== existing.kind) throw new Error(`${existing.id} is a ${existing.kind}; its kind cannot change.`);
    const node = patchNode(existing, existing ? { ...raw, kind: existing.kind } : raw, taken);
    newNodes[node.id] = node;
    (existing ? updated : created).push(node.id);
  }
  for (const raw of (input.edges as Params[] | undefined) ?? []) {
    const existing = asString(raw.id) ? ix.edge.get(raw.id as string) : undefined;
    if (existing && raw.kind && raw.kind !== existing.kind) throw new Error(`${existing.id} is a ${existing.kind}; its kind cannot change.`);
    const edge = patchEdge(existing, existing ? { ...raw, kind: existing.kind } : raw, taken);
    newEdges[edge.id] = edge;
    (existing ? updated : created).push(edge.id);
  }
  const errors: string[] = [];
  for (const n of Object.values(newNodes)) errors.push(...validateNodeShape(n));
  for (const e of Object.values(newEdges)) errors.push(...validateEdgeShape(e));
  const merged = {
    hubs: ix.graph.hubs,
    nodes: [...ix.graph.nodes.filter(n => !(n.id in newNodes)), ...Object.values(newNodes)],
    edges: [...ix.graph.edges.filter(e => !(e.id in newEdges)), ...Object.values(newEdges)],
  };
  errors.push(...validateGraph(merged).errors.filter(m => Object.keys({ ...newNodes, ...newEdges }).some(id => m.startsWith(`${id}:`)) || m.includes("dangling")));
  if (errors.length) throw new Error(`Nothing was saved. Fix and retry:\n${[...new Set(errors)].slice(0, 12).join("\n")}`);
  Object.assign(store.overlay.nodes, newNodes);
  Object.assign(store.overlay.edges, newEdges);
  const markedLearned: string[] = [];
  const nextIx = indexGraph(merged);
  for (const id of asStrings(input.learned) ?? []) {
    if (!nextIx.node.has(id) && !nextIx.edge.has(id)) continue;
    store.mastery[id] = applyEvent(store.mastery[id], { kind: "review", rating: 3, source: "teaching" }, deps.now());
    markedLearned.push(id);
  }
  deps.save();
  deps.notify("graph-changed");
  return [`Saved (source: taught; overrides the seed).`, created.length ? `Created: ${created.join(", ")}` : "", updated.length ? `Updated: ${updated.join(", ")}` : "", markedLearned.length ? `Marked learned: ${markedLearned.join(", ")}` : ""].filter(Boolean).join("\n");
}

export function masteryReport(deps: ToolDeps, input: Params): string {
  const ix = deps.graph();
  const store = deps.store();
  const now = deps.now();
  const filter = asString(input.filter) ?? "weak";
  const limit = Math.min(60, Math.max(1, Number(input.limit) || 20));
  const rows: { id: string; line: string; score: number }[] = [];
  for (const [id, m] of Object.entries(store.mastery)) {
    if (filter === "holes") break;
    const v = viewOf(m, now);
    if (!ix.node.has(id) && !ix.edge.has(id)) continue;
    const weak = v.state === "failing" || v.decaying;
    if (filter === "weak" && !weak) continue;
    if (filter === "decaying" && !v.decaying) continue;
    if (filter === "failing" && v.state !== "failing") continue;
    const score = (v.state === "failing" ? 2 : 0) + (v.decaying ? 1 : 0) + (1 - (v.retrievability ?? 1));
    rows.push({ id, score, line: `${id} | ${itemName(ix, id)} | ${v.state}${v.decaying ? " (decaying)" : ""} | recall ${v.retrievability === null ? "n/a" : (v.retrievability * 100).toFixed(0) + "%"} | can read ${v.canRead ? "yes" : "no"} / can do ${v.canDo ? "yes" : "no"} | review ${v.counts.review} decide ${v.counts.decide} drill ${v.counts.drill} live ${v.counts.live} sim ${v.counts.sim} fails ${v.counts.fail}` });
  }
  rows.sort((a, b) => b.score - a.score);
  const known = Object.keys(store.mastery).length;
  const lines = [`Mastery overview: ${known} graph items have any evidence out of ${ix.graph.nodes.length + ix.graph.edges.length}. Filter: ${filter}.`, "id | name | state | recall | evidence"];
  lines.push(...rows.slice(0, limit).map(r => r.line));
  if (!rows.length && filter !== "holes") lines.push("(nothing matches)");
  const report = computeHoles(ix, viewAll(store.mastery, now), store.mastery, store.matlog, { ruleset: store.settings.ruleset });
  lines.push("", `Holes (${report.holes.length}): the learner can read or attempt these but has no drill/live evidence of the exit.`);
  for (const hole of report.holes.slice(0, 8)) {
    lines.push(`- ${hole.positionId} (${hole.kind}, severity ${hole.severity.toFixed(1)}): ${hole.reason}${hole.missingPrerequisite ? ` Missing ingredient: ${hole.missingPrerequisite}.` : ""} Try: ${hole.suggestions.map(s => itemName(ix, s)).join(", ") || "none"}.`);
  }
  if (!report.holes.length) lines.push("- none yet");
  lines.push("", `Missing prerequisites from debriefs (${report.missingPrerequisites.length}):`);
  for (const m of report.missingPrerequisites.slice(0, 8)) lines.push(`- ${m.text} (${m.count}×; ${m.targets.map(t => itemName(ix, t)).join(", ")})`);
  if (!report.missingPrerequisites.length) lines.push("- none yet");
  return lines.join("\n");
}

const POSITION_OUTCOMES = ["advanced", "stalled", "countered", "finish-denied", "escaped", "finish-landed", "reset"] as const;
export function sparPosition(deps: ToolDeps, key: string, input: Params): string {
  const store = deps.store();
  const session = store.spar.find(s => s.key === key);
  if (!session) throw new Error("Unknown roll");
  if (session.status !== "active") throw new Error("This roll has ended.");
  const ix = deps.graph();
  const pos = asString(input.positionId);
  const node = pos ? ix.node.get(pos) : undefined;
  if (!node || node.kind !== "position") throw new Error(`"${pos ?? ""}" is not a position id. Use an id from the graph.`);
  const technique = asString(input.technique);
  const outcome = asString(input.outcome) ?? "advanced";
  if (!(POSITION_OUTCOMES as readonly string[]).includes(outcome)) throw new Error(`outcome must be one of ${POSITION_OUTCOMES.join(", ")}`);
  if (technique && !ix.node.has(technique) && !ix.edge.has(technique)) throw new Error(`"${technique}" is not a graph id. Omit it or use a technique edge or submission id.`);
  const note = asString(input.note);
  // The opening narration often "resets" to the start position; that changes nothing and only duplicates the trail.
  const last = session.trail.at(-1);
  if (outcome === "reset" && !technique && last && last.position === node.id && (last.outcome === "start" || last.outcome === "reset")) {
    return `Roll position is still ${node.name} (${node.id}).`;
  }
  session.currentPosition = node.id;
  session.trail.push({ t: deps.now(), position: node.id, outcome, ...(technique ? { technique } : {}), ...(note ? { note } : {}) });
  deps.save();
  deps.notify("spar-changed");
  return `Roll position is now ${node.name} (${node.id}).`;
}

export const GRAPH_QUERY_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    center: { type: "string", description: "Graph id (mount.top, s.kimura, p.kuzushi, t.hip-escape…) or a name to search. Omit to list hubs." },
    depth: { type: "number", description: "1–3 hops of neighbours (default 1)." },
  },
} as const;
export const MASTERY_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    filter: { type: "string", enum: ["weak", "decaying", "failing", "holes", "all"], description: "Default weak = failing or decaying. The holes and missing prerequisites are always appended." },
    limit: { type: "number" },
  },
} as const;
export const SPAR_POSITION_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    positionId: { type: "string", description: "Graph position id the roll is now in." },
    technique: { type: "string", description: "Technique-edge or submission id that was just attempted, if any." },
    outcome: { type: "string", enum: [...POSITION_OUTCOMES] },
    note: { type: "string", description: "One short line: what the opponent did." },
  },
  required: ["positionId", "outcome"],
} as const;

export function graphQueryTool(deps: ToolDeps): AgentTool<object> {
  return makeTool("grappling_graph_query", "Grappling graph", "Look up a position, submission, principle or technique in the learner's grappling graph and get the surrounding subgraph: outgoing techniques, dilemma edges (opponent reaction → next option), principles, legality under the learner's ruleset, and the learner's mastery of the center.", GRAPH_QUERY_SCHEMA, p => queryGraph(deps, p));
}
export const RECORD_PRACTICE_SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    results: {
      type: "array",
      description: "One entry per graph item the learner just answered about.",
      items: {
        type: "object", additionalProperties: false, required: ["id", "rating"],
        properties: {
          id: { type: "string", description: "Graph id: position, submission, principle or technique/dilemma edge." },
          rating: { type: "number", description: "1 = failed or forgot, 2 = hard, 3 = good, 4 = easy. Judge by whether the learner stated the control prerequisite and counter, not by the name." },
          note: { type: "string" },
        },
      },
    },
  },
  required: ["results"],
} as const;

/** Practice-session evidence: recall of a graph item, recorded as a review event. */
export function recordPractice(deps: ToolDeps, input: Params): string {
  const ix = deps.graph();
  const store = deps.store();
  const applied: string[] = [];
  const skipped: string[] = [];
  for (const raw of (input.results as Params[] | undefined) ?? []) {
    const id = asString(raw.id);
    const rating = Number(raw.rating);
    if (!id || (!ix.node.has(id) && !ix.edge.has(id)) || ![1, 2, 3, 4].includes(rating)) { skipped.push(String(raw.id)); continue; }
    const note = asString(raw.note);
    store.mastery[id] = applyEvent(store.mastery[id], { kind: "review", rating: rating as 1 | 2 | 3 | 4, source: "practice", ...(note ? { note } : {}) }, deps.now());
    applied.push(`${id}=${rating}`);
  }
  if (applied.length) { deps.save(); deps.notify("mastery-changed"); }
  return `Recorded ${applied.length} practice result(s)${applied.length ? `: ${applied.join(", ")}` : ""}.${skipped.length ? ` Skipped invalid: ${skipped.join(", ")}.` : ""}`;
}

export function teacherTools(deps: ToolDeps): AgentTool<object>[] {
  return [
    graphQueryTool(deps),
    makeTool("grappling_record_taught", "Record grappling teaching", "Persist what was taught or corrected in a grappling session: add or patch positions, submissions (with all four attributes: controlPrerequisites, mechanism, earlyCounter, lateEscape), principles, technique edges and dilemma edges, and optionally mark graph ids as learned. User-taught data overrides the seed.", RECORD_TAUGHT_SCHEMA, p => recordTaught(deps, p)),
    makeTool("grappling_record_practice", "Record grappling practice", "Record how the learner did on graph items in a practice or check (1 failed, 2 hard, 3 good, 4 easy). Updates the FSRS memory state of each item.", RECORD_PRACTICE_SCHEMA, p => recordPractice(deps, p)),
    makeTool("grappling_mastery", "Grappling mastery", "Read the learner's weak, decaying or failing graph items (FSRS memory state per node and edge).", MASTERY_SCHEMA, p => masteryReport(deps, p)),
  ];
}
export function sparTools(deps: ToolDeps, key: string): { name: string; description: string; parameters: object; execute: AgentTool<object>["execute"] }[] {
  const ts = [
    graphQueryTool(deps),
    makeTool("grappling_spar_position", "Update roll position", "Update the roll's current position (graph id) and log what just happened. The learner's map highlights this position live. Call after every exchange.", SPAR_POSITION_SCHEMA, p => sparPosition(deps, key, p)),
  ];
  return ts.map(t => ({ name: t.name, description: t.description, parameters: t.parameters, execute: t.execute }));
}
export { describeNode };
