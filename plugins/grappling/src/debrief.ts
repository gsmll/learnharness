import type { PluginModelSpec } from "learnharness-plugin-api";
import { catalogText, indexGraph, slugify, type GraphIndex } from "./graph.ts";
import { situationsAt } from "./holes.ts";
import { applyEvent, outcomeToEvent } from "./mastery.ts";
import type { WorldIndex } from "./rpg/engine.ts";
import { validateGraph } from "./schema.ts";
import {
  FAMILIES, type DebriefEvent, type DebriefProposal, type DebriefResult, type Graph, type GraphEdge, type GraphNode, type ItemMastery, type MatLogEntry, type Perspective, type Settings, type Store,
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
          opponentReaction: str("REQUIRED for failure: what the opponent actually did that beat the attempt, in their terms ('he clamped my wrist to his chest', 'he turned his chin away and framed'). This selects the dilemma branch."),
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
    clarifyingQuestions: {
      type: "array", maxItems: 3,
      description: "First pass only: 2–3 questions whose answers would change the diagnosis (what grip he had, which way he turned, whether the arm was isolated). Empty on the final pass.",
      items: { type: "string" },
    },
  },
} as const;

export const DEBRIEF_INSTRUCTIONS = [
  "You turn a grappling training log (or a simulated roll transcript) into structured evidence about a knowledge graph of positions, submissions and techniques.",
  "Use only graph ids from the catalog in the prompt. You may call grappling_graph_query to look up an id. Never invent an id: if the learner names something that is not in the catalog, put it under proposals instead.",
  "Map what happened to events: every attempted technique, position or edge gets one event with outcome success, stall or failure. mode is 'live' for live rolling or sparring, 'drilled' for cooperative or positional drilling.",
  "For every stall or failure you MUST give missingPrerequisite: the specific mechanical ingredient that was missing, phrased as a control condition (inside position, head control, hip angle, frame, grip, posture), not as 'bad technique'. Use the submission's controlPrerequisites from the graph where they apply.",
  "For every failure you MUST also give opponentReaction: what the opponent actually did, in their terms. It selects the dilemma branch, so prefer a concrete tell ('clamped my wrist to his chest', 'turned his chin away and framed', 'posted his near hand and came up') over 'he defended'.",
  "Do not infer success the learner did not state. Prefer fewer, accurate events over many guessed ones. Keep the learner's voice in notes.",
  "First pass: if a detail would change the diagnosis (which grip he had, which way he turned, whether the arm was isolated, whether you were on your side or flat), ask 2–3 short clarifyingQuestions and return your best draft. Do not pretend to know. Final pass (the answers are in the prompt): set clarifyingQuestions to [] and commit the result.",
  "Finish by calling submit_result with the structured result.",
].join("\n");

export function buildDebriefPrompt(p: { kind: "matlog" | "spar"; text: string; date?: string; partnerNotes?: string; settings: Settings; graph: Graph; answers?: string[]; questions?: string[] }): string {
  const parts = [
    p.kind === "matlog" ? "Debrief this mat log." : "Debrief this simulated roll (a text roll against a model opponent, not live training). Count only what the learner actually did.",
    p.date ? `Date: ${p.date}` : "",
    p.partnerNotes ? `Partner notes: ${p.partnerNotes}` : "",
    `Athlete: ${p.settings.profile.belt} belt, ${p.settings.profile.weightLb} lb. Ruleset: ${p.settings.ruleset}. ${p.settings.gi === "gi" ? "Gi" : "No-gi"}.`,
    "", "LOG:", p.text.trim(), "", "GRAPH CATALOG (use these ids):", catalogText(p.graph),
  ];
  if (p.questions?.length && p.answers?.length) {
    parts.push("", "CLARIFYING ANSWERS (the learner answered your questions):");
    p.questions.forEach((q, i) => parts.push(`Q: ${q}`, `A: ${p.answers?.[i]?.trim() || "(no answer)"}`));
    parts.push("This is the final pass: set clarifyingQuestions to [] and commit the structured result.");
  }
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
    if (ev.outcome === "failure" && !ev.opponentReaction?.trim()) problems.push(`events[${i}] (${ev.target}) failure: opponentReaction is required (what did he do that beat it?).`);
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
  if (r.clarifyingQuestions !== undefined) {
    if (!Array.isArray(r.clarifyingQuestions) || r.clarifyingQuestions.length > 3) problems.push("clarifyingQuestions must be an array of at most 3 questions.");
    else if (r.clarifyingQuestions.some(q => typeof q !== "string" || !q.trim())) problems.push("clarifyingQuestions entries must be non-empty strings.");
  }
  if (problems.length) throw new Error(problems.slice(0, 12).join("\n"));
}

const STOP: Record<string, true> = Object.fromEntries(["the", "and", "his", "her", "him", "she", "they", "them", "that", "this", "with", "from", "into", "onto", "then", "when", "what", "your", "you", "had", "has", "was", "were", "did", "does", "for", "but", "not", "out", "off", "over", "under", "away", "down", "back", "keeps", "kept", "gets", "got"].map(w => [w, true as const]));
function reactionTokens(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP[w]);
}

function positionForEvent(ix: GraphIndex, target: string): string | undefined {
  const node = ix.node.get(target);
  if (node?.kind === "position") return node.id;
  if (node?.kind === "submission") return (ix.inc.get(target) ?? []).find(e => ix.node.get(e.from)?.kind === "position")?.from;
  const edge = ix.edge.get(target);
  if (edge) return ix.node.get(edge.from)?.kind === "position" ? edge.from : undefined;
  return undefined;
}

/**
 * Point each failure at the dilemma branch the opponent's reaction selected and
 * at a Study situation that teaches the branch. Pure; mutates the result events.
 */
export function enrichDebriefEvents(ix: GraphIndex, world: WorldIndex | undefined, events: DebriefEvent[]): void {
  for (const ev of events) {
    const position = positionForEvent(ix, ev.target);
    if (!position) continue;
    if (ev.opponentReaction) {
      const wanted = new Set(reactionTokens(ev.opponentReaction));
      let best: { id: string; to: string; score: number } | undefined;
      const sources = new Set<string>([position, ...(ix.node.get(ev.target) ? [ev.target] : [])]);
      for (const from of sources) {
        for (const e of ix.out.get(from) ?? []) {
          if (e.kind !== "dilemma") continue;
          let score = 0;
          for (const t of reactionTokens(e.reaction)) if (wanted.has(t)) score++;
          if (score > 0 && (!best || score > best.score)) best = { id: e.id, to: e.to, score };
        }
      }
      if (best) {
        ev.dilemmaId = best.id;
        if (world) ev.situationId = situationsAt(world, best.to)[0]?.id ?? situationsAt(world, position)[0]?.id;
      }
    }
    if (!ev.situationId && world) ev.situationId = situationsAt(world, position)[0]?.id;
  }
}

export interface ApplySummary { eventsApplied: number; proposalsAdded: number; proposalIds: string[]; skipped: string[] }

/** Write mastery evidence and pending proposals from a debrief. `sim` weights live work less. */
export function applyDebrief(
  store: Store,
  result: DebriefResult,
  ix: GraphIndex,
  opts: { mode: "matlog" | "spar"; now: number; at?: number; partnerNotes?: string; world?: WorldIndex },
): ApplySummary {
  const summary: ApplySummary = { eventsApplied: 0, proposalsAdded: 0, proposalIds: [], skipped: [] };
  const t = opts.at ?? opts.now;
  enrichDebriefEvents(ix, opts.world, result.events);
  for (const ev of result.events) {
    if (!ix.node.has(ev.target) && !ix.edge.has(ev.target)) { summary.skipped.push(ev.target); continue; }
    const mode = opts.mode === "spar" ? "sim" : ev.mode;
    const mapped = outcomeToEvent(mode, ev.outcome, opts.partnerNotes);
    store.mastery[ev.target] = applyEvent(store.mastery[ev.target], {
      ...mapped, source: opts.mode === "spar" ? "spar" : "matlog", t,
      ...(ev.note || ev.missingPrerequisite || ev.opponentReaction ? {
        note: [ev.note, ev.missingPrerequisite ? `missing: ${ev.missingPrerequisite}` : "", ev.opponentReaction ? `they: ${ev.opponentReaction}` : ""].filter(Boolean).join(" · "),
      } : {}),
    }, opts.now);
    summary.eventsApplied++;
  }
  for (const p of result.proposals) {
    const exists = store.proposals.some(x => x.kind === p.kind && x.name.toLowerCase() === p.name.toLowerCase() && x.status !== "rejected");
    if (exists) continue;
    const id = `prop.${slugify(p.name)}.${opts.now.toString(36)}${summary.proposalsAdded}`;
    store.proposals.push({ ...p, id, status: "pending" });
    summary.proposalIds.push(id);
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
  /** Authored situation world, for mapping a reaction to a Study situation. */
  world?: () => WorldIndex;
}
export interface DebriefRequest {
  holder: { debrief?: DebriefRecord };
  kind: "matlog" | "spar";
  text: string;
  date?: string;
  partnerNotes?: string;
  model: PluginModelSpec;
  requestId: string;
  /** Final pass: the learner's answers to the first pass's questions. */
  answers?: string[];
  questions?: string[];
  /** Local noon of the training date; evidence is timed to the session. */
  at?: number;
}

/**
 * Start the debrief worker. The first pass may come back with 2–3 clarifying
 * questions; the record then waits in `clarifying` until the UI sends answers and
 * a second pass commits the result. Evidence is written once, on the final pass.
 */
export async function runDebrief(deps: DebriefDeps, req: DebriefRequest): Promise<DebriefRecord> {
  const s = deps.store();
  const ix = deps.graph();
  const finalPass = !!req.answers?.length;
  const prompt = buildDebriefPrompt({
    kind: req.kind, text: req.text, ...(req.date ? { date: req.date } : {}), ...(req.partnerNotes ? { partnerNotes: req.partnerNotes } : {}),
    settings: s.settings, graph: ix.graph, ...(req.answers?.length ? { answers: req.answers } : {}), ...(req.questions?.length ? { questions: req.questions } : {}),
  });
  let task: { id: string };
  try {
    task = deps.workers.start(DEBRIEF_WORKER_ID, {
      requestId: req.requestId, input: { kind: req.kind, final: finalPass }, prompt, model: req.model, purpose: "user",
    });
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
      const present = (deps.store().matlog as { debrief?: DebriefRecord }[]).includes(req.holder)
        || (deps.store().spar as { debrief?: DebriefRecord }[]).includes(req.holder);
      if (!present) {
        req.holder.debrief = { status: "failed", taskId: task.id, error: "The entry was deleted while the debrief was running." };
        deps.save(); deps.notify("matlog-changed");
        return req.holder.debrief;
      }
      const now = deps.now();
      const questions = (result.clarifyingQuestions ?? []).map(q => q.trim()).filter(Boolean).slice(0, 3);
      if (!finalPass && questions.length) {
        req.holder.debrief = { status: "clarifying", taskId: task.id, result, questions };
      } else {
        delete result.clarifyingQuestions;
        const before: Record<string, ItemMastery | null> = {};
        for (const ev of result.events) {
          if (ev.target in before) continue;
          before[ev.target] = deps.store().mastery[ev.target] ? structuredClone(deps.store().mastery[ev.target]!) : null;
        }
        const summary = applyDebrief(deps.store(), result, deps.graph(), {
          mode: req.kind, now, ...(req.at !== undefined ? { at: req.at } : {}), ...(req.partnerNotes ? { partnerNotes: req.partnerNotes } : {}),
          ...(deps.world ? { world: deps.world() } : {}),
        });
        req.holder.debrief = {
          status: "succeeded", taskId: task.id, result, appliedAt: now,
          masteryBefore: before, proposalIds: summary.proposalIds, trainingAt: req.at ?? now,
          ...(req.answers?.length ? { answers: req.answers, questions: req.questions ?? [] } : {}),
        };
      }
    } catch (error) {
      req.holder.debrief = { status: "failed", taskId: task.id, error: error instanceof Error ? error.message : String(error) };
    }
  }
  deps.save(); deps.notify("matlog-changed");
  return req.holder.debrief;
}
export { indexGraph };
