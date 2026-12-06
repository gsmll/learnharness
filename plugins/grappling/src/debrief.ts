import type { PluginModelSpec } from "learnharness-plugin-api";
import { catalogText, indexGraph, slugify, type GraphIndex } from "./graph.ts";
import { applyEvent, outcomeToEvent } from "./mastery.ts";
import { validateGraph } from "./schema.ts";
import {
  FAMILIES, type DebriefProposal, type DebriefResult, type Graph, type GraphEdge, type GraphNode, type MatLogEntry, type Perspective, type Settings, type Store,
} from "./types.ts";

export const DEBRIEF_WORKER_ID = "grappling-debrief";
const OUTCOMES = ["success", "stall", "failure"];

const str = (description: string) => ({ type: "string", description });
export const DEBRIEF_RESULT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "rounds", "events", "proposals"],
  properties: {
    summary: str("Two or three sentences: what happened, and the single most important mechanical lesson."),
    rounds: {
      type: "array",
      description: "One entry per roll or drill block described in the log, in order.",
      items: {
        type: "object", additionalProperties: false, required: ["steps"],
        properties: {
          partner: str("Partner or round label, if given."),
          steps: {
            type: "array",
            items: {
              type: "object", additionalProperties: false, required: ["outcome"],
              properties: {
                position: str("Graph position id (from the catalog) at the start of this step."),
                action: str("Graph technique-edge id or submission id attempted."),
                outcome: { type: "string", enum: [...OUTCOMES, "transition"] },
                note: str("Short note in the learner's words."),
              },
            },
          },
        },
      },
    },
    events: {
      type: "array",
      description: "Mastery evidence. One per distinct technique, position or edge that was attempted, with the best-known graph id.",
      items: {
        type: "object", additionalProperties: false, required: ["target", "mode", "outcome"],
        properties: {
          target: str("Graph id: a position, submission or technique edge from the catalog."),
          mode: { type: "string", enum: ["live", "drilled"] },
          outcome: { type: "string", enum: OUTCOMES },
          note: str("What happened."),
          missingPrerequisite: str("REQUIRED for stall and failure: the missing mechanical ingredient, for example 'no inside position on the far hip' or 'did not break posture first'."),
          prerequisiteId: str("Graph id of the prerequisite position or principle, when one exists."),
        },
      },
    },
    proposals: {
      type: "array",
      description: "Techniques, positions or submissions mentioned that are NOT in the catalog. The learner confirms them before they enter the graph.",
      items: {
        type: "object", additionalProperties: false, required: ["kind", "name", "description"],
        properties: {
          kind: { type: "string", enum: ["position", "submission", "technique"] },
          name: str("Name as the learner or coach said it."),
          family: { type: "string", enum: [...FAMILIES], description: "Submissions only." },
          hub: str("Hub id for positions and submissions, from the catalog's positions."),
          perspective: { type: "string", enum: ["top", "bottom", "neutral"] },
          description: str("One or two sentences describing it."),
          relatedTo: { type: "array", items: { type: "string" }, description: "Graph ids it connects to. For a technique: [fromId, toId]." },
        },
      },
    },
  },
} as const;

export const DEBRIEF_INSTRUCTIONS = [
  "You turn a grappling training log (or a simulated roll transcript) into structured evidence about a knowledge graph of positions, submissions and techniques.",
  "Use only graph ids from the catalog in the prompt. You may call grappling_graph_query to look up an id. Never invent an id: if the learner names something that is not in the catalog, put it under proposals instead.",
  "Map what happened to events: every attempted technique, position or edge gets one event with outcome success, stall or failure. mode is 'live' for live rolling or sparring, 'drilled' for cooperative or positional drilling.",
  "For every stall or failure you MUST give missingPrerequisite: the specific mechanical ingredient that was missing, phrased as a control condition (inside position, head control, hip angle, frame, grip, posture), not as 'bad technique'. Use the submission's controlPrerequisites from the graph where they apply.",
  "Do not infer success the learner did not state. Prefer fewer, accurate events over many guessed ones. Keep the learner's voice in notes.",
  "Finish by calling submit_result with the structured result.",
].join("\n");

export function buildDebriefPrompt(p: { kind: "matlog" | "spar"; text: string; date?: string; partnerNotes?: string; settings: Settings; graph: Graph }): string {
  const parts = [
    p.kind === "matlog" ? "Debrief this mat log." : "Debrief this simulated roll (a text roll against a model opponent, not live training). Count only what the learner actually did.",
    p.date ? `Date: ${p.date}` : "",
    p.partnerNotes ? `Partner notes: ${p.partnerNotes}` : "",
    `Athlete: ${p.settings.profile.belt} belt, ${p.settings.profile.weightLb} lb. Ruleset: ${p.settings.ruleset}. ${p.settings.gi === "gi" ? "Gi" : "No-gi"}.`,
    "", "LOG:", p.text.trim(), "", "GRAPH CATALOG (use these ids):", catalogText(p.graph),
  ];
  return parts.filter(x => x !== "").join("\n");
}

/** Throws correction feedback for the worker's submit_result loop; no side effects. */
export function validateDebriefResult(raw: unknown, ix: GraphIndex): void {
  if (!raw || typeof raw !== "object") throw new Error("Result must be an object.");
  const r = raw as DebriefResult;
  const problems: string[] = [];
  const known = (id: string) => ix.node.has(id) || ix.edge.has(id);
  for (const [i, ev] of (r.events ?? []).entries()) {
    if (!known(ev.target)) problems.push(`events[${i}].target "${ev.target}" is not a graph id. Use an id from the catalog or move it to proposals.`);
    if (ev.outcome !== "success" && !ev.missingPrerequisite?.trim() && !ev.prerequisiteId) problems.push(`events[${i}] (${ev.target}) ${ev.outcome}: missingPrerequisite is required.`);
    if (ev.prerequisiteId && !known(ev.prerequisiteId)) problems.push(`events[${i}].prerequisiteId "${ev.prerequisiteId}" is not a graph id.`);
  }
  for (const [i, round] of (r.rounds ?? []).entries()) for (const [j, s] of round.steps.entries()) {
    if (s.position && ix.node.get(s.position)?.kind !== "position") problems.push(`rounds[${i}].steps[${j}].position "${s.position}" is not a position id.`);
    if (s.action && !known(s.action)) problems.push(`rounds[${i}].steps[${j}].action "${s.action}" is not a graph id.`);
  }
  for (const [i, p] of (r.proposals ?? []).entries()) {
    for (const id of p.relatedTo ?? []) if (!known(id)) problems.push(`proposals[${i}].relatedTo "${id}" is not a graph id.`);
    if (ix.graph.nodes.some(n => n.name.toLowerCase() === p.name.trim().toLowerCase())) problems.push(`proposals[${i}] "${p.name}" already exists in the catalog; use its id in events instead.`);
  }
  if (problems.length) throw new Error(problems.slice(0, 12).join("\n"));
}

export interface ApplySummary { eventsApplied: number; proposalsAdded: number; skipped: string[] }

/** Write mastery evidence and pending proposals from a debrief. `sim` weights live work less. */
export function applyDebrief(store: Store, result: DebriefResult, ix: GraphIndex, opts: { mode: "matlog" | "spar"; now: number }): ApplySummary {
  const summary: ApplySummary = { eventsApplied: 0, proposalsAdded: 0, skipped: [] };
  for (const ev of result.events) {
    if (!ix.node.has(ev.target) && !ix.edge.has(ev.target)) { summary.skipped.push(ev.target); continue; }
    const mode = opts.mode === "spar" ? "sim" : ev.mode;
    const mapped = outcomeToEvent(mode, ev.outcome);
    store.mastery[ev.target] = applyEvent(store.mastery[ev.target], {
      ...mapped, source: opts.mode === "spar" ? "spar" : "matlog",
      ...(ev.note || ev.missingPrerequisite ? { note: [ev.note, ev.missingPrerequisite ? `missing: ${ev.missingPrerequisite}` : ""].filter(Boolean).join(" · ") } : {}),
    }, opts.now);
    summary.eventsApplied++;
  }
  for (const p of result.proposals) {
    const exists = store.proposals.some(x => x.kind === p.kind && x.name.toLowerCase() === p.name.toLowerCase() && x.status !== "rejected");
    if (exists) continue;
    store.proposals.push({ ...p, id: `prop.${slugify(p.name)}.${opts.now.toString(36)}${summary.proposalsAdded}`, status: "pending" });
    summary.proposalsAdded++;
  }
  return summary;
}

/** Turn a confirmed proposal into overlay entries. Throws with a useful message if it cannot be placed. */
export function confirmProposal(store: Store, id: string, ix: GraphIndex, overrides: Partial<DebriefProposal> = {}): { node?: GraphNode; edge?: GraphEdge } {
  const idx = store.proposals.findIndex(p => p.id === id);
  if (idx < 0) throw new Error(`Unknown proposal ${id}`);
  const p = { ...store.proposals[idx]!, ...overrides };
  if (p.status === "confirmed") throw new Error("Proposal already confirmed");
  const unique = (base: string, taken: (x: string) => boolean) => { let x = base, n = 2; while (taken(x)) x = `${base}-${n++}`; return x; };
  let out: { node?: GraphNode; edge?: GraphEdge };
  const related = (p.relatedTo ?? []).filter(r => ix.node.has(r));
  const relatedHub = (() => { for (const r of related) { const n = ix.node.get(r); if (n && (n.kind === "position" || n.kind === "submission")) return n.hub; } return undefined; })();
  const hub = p.hub && ix.hub.has(p.hub) ? p.hub : relatedHub ?? "stand";
  const perspective: Perspective = p.perspective ?? "neutral";
  if (p.kind === "position") {
    const nid = unique(`u.${slugify(p.name)}`, x => ix.node.has(x) || !!store.overlay.nodes[x]);
    out = { node: { kind: "position", id: nid, name: p.name, hub, perspective, summary: p.description, source: "debrief", note: "Added from a mat-log debrief; not verified." } };
  } else if (p.kind === "submission") {
    const todo = "Not recorded yet. Ask the teacher to fill this in.";
    const nid = unique(`u.${slugify(p.name)}`, x => ix.node.has(x) || !!store.overlay.nodes[x]);
    out = {
      node: {
        kind: "submission", id: nid, name: p.name, family: p.family ?? "strangle", hub, perspective, summary: p.description,
        controlPrerequisites: [todo], mechanism: todo, earlyCounter: todo, lateEscape: todo,
        legality: { "ibjjf-white": "check", adcc: "check", "sub-only": "legal" }, gi: "both", principles: [], source: "debrief",
        note: "Added from a mat-log debrief. Family, attributes and legality are placeholders until taught.",
      },
    };
  } else {
    const [from, to] = related;
    if (!from || !to) throw new Error("A technique proposal needs two related graph ids (from, to). Edit it before confirming.");
    const eid = unique(`t.u-${slugify(p.name)}`, x => ix.edge.has(x) || !!store.overlay.edges[x]);
    out = { edge: { kind: "technique", id: eid, from, to, type: "transition", name: p.name, summary: p.description, principles: [], systems: [], source: "debrief" } };
  }
  const next: Graph = {
    hubs: ix.graph.hubs,
    nodes: [...ix.graph.nodes, ...(out.node ? [out.node] : [])],
    edges: [...ix.graph.edges, ...(out.edge ? [out.edge] : [])],
  };
  const report = validateGraph(next);
  if (report.errors.length) throw new Error(report.errors.slice(0, 4).join("; "));
  if (out.node) store.overlay.nodes[out.node.id] = out.node;
  if (out.edge) store.overlay.edges[out.edge.id] = out.edge;
  store.proposals[idx] = { ...p, status: "confirmed" };
  return out;
}

// ---- orchestration with an injected worker service (fake in tests) ---------------------------------
export interface DebriefWorkers {
  start(definitionId: string, options: { requestId: string; input: unknown; prompt: string; model: PluginModelSpec; purpose: "user" | "background"; maxTurns?: number }): { id: string };
  wait(id: string): Promise<{ id: string; status: string; result?: unknown; error?: { message: string } }>;
}
export type DebriefRecord = NonNullable<MatLogEntry["debrief"]>;
export interface DebriefDeps {
  workers: DebriefWorkers;
  store: () => Store;
  graph: () => GraphIndex;
  save: () => void;
  now: () => number;
  notify: (topic: string) => void;
}
export interface DebriefRequest {
  holder: { debrief?: DebriefRecord };
  kind: "matlog" | "spar";
  text: string;
  date?: string;
  partnerNotes?: string;
  model: PluginModelSpec;
  requestId: string;
}

/** Start the debrief worker and apply its result when it finishes. Resolves with the final record. */
export async function runDebrief(deps: DebriefDeps, req: DebriefRequest): Promise<DebriefRecord> {
  const s = deps.store();
  const ix = deps.graph();
  const prompt = buildDebriefPrompt({ kind: req.kind, text: req.text, ...(req.date ? { date: req.date } : {}), ...(req.partnerNotes ? { partnerNotes: req.partnerNotes } : {}), settings: s.settings, graph: ix.graph });
  let task: { id: string };
  try {
    task = deps.workers.start(DEBRIEF_WORKER_ID, { requestId: req.requestId, input: { kind: req.kind }, prompt, model: req.model, purpose: "user" });
  } catch (error) {
    req.holder.debrief = { status: "failed", error: error instanceof Error ? error.message : String(error) };
    deps.save(); deps.notify("matlog-changed");
    return req.holder.debrief;
  }
  req.holder.debrief = { status: "running", taskId: task.id };
  deps.save(); deps.notify("matlog-changed");
  const outcome = await deps.workers.wait(task.id);
  if (outcome.status !== "succeeded") {
    req.holder.debrief = { status: "failed", taskId: task.id, error: outcome.error?.message ?? `Worker ${outcome.status}` };
  } else {
    try {
      const result = outcome.result as DebriefResult;
      validateDebriefResult(result, deps.graph());
      const now = deps.now();
      applyDebrief(deps.store(), result, deps.graph(), { mode: req.kind, now });
      req.holder.debrief = { status: "succeeded", taskId: task.id, result, appliedAt: now };
    } catch (error) {
      req.holder.debrief = { status: "failed", taskId: task.id, error: error instanceof Error ? error.message : String(error) };
    }
  }
  deps.save(); deps.notify("matlog-changed");
  return req.holder.debrief;
}
export { indexGraph };
