/** "Why?" / "Go deeper" explainer for Play. One short worker task per click; the prompt carries all context. */
import { type GraphIndex } from "../graph.ts";
import type { Settings } from "../types.ts";
import type { Option, Situation, World } from "./types.ts";

export const EXPLAIN_WORKER_ID = "grappling-explain";

export const EXPLAIN_RESULT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["markdown"],
  properties: { markdown: { type: "string", description: "The explanation, in concise Markdown (short paragraphs, optional short bullet list)." } },
} as const;

export const EXPLAIN_INSTRUCTIONS = [
  "You explain one decision in a grappling situation to the athlete described in the prompt (belt, weight, height, ruleset, gi or no-gi), who is walking through a situation simulator. Fit the advice to that body and ruleset.",
  "Ground the answer in the mechanics given in the prompt: posture, grips, head and hip position, frames, angles, weight distribution, and the principle ids provided. Do not invent techniques, rules or statistics that are not implied by the context; if the context is not enough, say what is uncertain.",
  "'why' depth: 3 to 6 sentences on why the move works (or fails) here and what the opponent's counter exploits. 'deeper' depth: add the underlying principle, the common beginner mistake, the failure branches in order of likelihood, and one drill or constraint to practice it. Plain Markdown only, no headings above ###, no preamble.",
  "Finish by calling submit_result with { markdown }.",
].join("\n");

export interface ExplainRequest {
  situationId: string;
  optionId?: string;
  depth: "why" | "deeper";
}

const bullets = (xs: string[]) => xs.map(x => `- ${x}`).join("\n");

function graphContext(ix: GraphIndex, sit: Situation, option: Option | undefined): string {
  const out: string[] = [];
  const pos = ix.node.get(sit.positionId);
  if (pos?.kind === "position") out.push(`Position "${pos.name}" (${pos.perspective}): ${pos.summary}${pos.keyPoints?.length ? `\nKey points:\n${bullets(pos.keyPoints)}` : ""}`);
  const principles = new Set([...sit.principles, ...(option?.principles ?? [])]);
  for (const id of principles) { const n = ix.node.get(id); if (n) out.push(`Principle ${id} "${n.name}": ${n.summary}`); }
  if (option?.graphId) {
    const n = ix.node.get(option.graphId);
    const e = ix.edge.get(option.graphId);
    if (n?.kind === "submission") out.push(`Submission "${n.name}" (${n.family}). Control prerequisites:\n${bullets(n.controlPrerequisites)}\nMechanism: ${n.mechanism}\nEarly counter: ${n.earlyCounter}\nLate escape: ${n.lateEscape}`);
    else if (e) out.push(`Technique edge ${e.id}: ${e.summary}`);
  }
  return out.join("\n\n");
}

/** The prompt for the explainer. Everything is read from the world and graph; nothing from the learner's text. */
export function buildExplainPrompt(world: World, ix: GraphIndex, settings: Settings, req: ExplainRequest): string {
  const sit = world.situations.find(s => s.id === req.situationId);
  if (!sit) throw new Error("Unknown situation.");
  const option = req.optionId ? world.options.find(o => o.id === req.optionId && o.from === sit.id) : undefined;
  if (req.optionId && !option) throw new Error("Unknown option for this situation.");
  const lines = [
    `Depth: ${req.depth}.`,
    `Athlete: ${settings.profile.belt} belt, ${settings.profile.weightLb} lb, ${settings.profile.heightIn} in. ${settings.profile.notes} Ruleset: ${settings.ruleset}. ${settings.gi === "gi" ? "Gi" : "No-gi"}.`,
    "",
    `SITUATION ${sit.id}: ${sit.name}`,
    sit.detail,
    `Initiative: ${sit.initiative}. Danger: ${sit.danger}/3. Priority: ${sit.priority}`,
    `Learner grips: ${sit.grips.you.join("; ") || "none"}. Opponent grips: ${sit.grips.them.join("; ") || "none"}.`,
  ];
  if (option) {
    lines.push("", `OPTION ${option.id}: ${option.name} (${option.kind})`, `Why choose it: ${option.rationale}`, `Risk: ${option.risk}`,
      `Requires:\n${bullets(option.requires)}`, `Steps:\n${bullets(option.steps)}`,
      `Outcomes:\n${bullets(option.outcomes.map(o => `${o.label} (weight ${o.weight}): ${o.opponentAction} → ${world.situations.find(s => s.id === o.to)?.name ?? o.to}${o.note ? ` — ${o.note}` : ""}`))}`);
    lines.push("", "Question: why does this option work here, what stops it, and what happens when it fails?");
  } else {
    const opts = world.options.filter(o => o.from === sit.id);
    const thr = world.threats.filter(t => t.from === sit.id);
    lines.push("", `Options here: ${opts.map(o => o.name).join("; ") || "none"}.`, thr.length ? `Opponent threats: ${thr.map(t => `${t.name} (tell: ${t.tell})`).join("; ")}.` : "", "Question: how should the learner read this situation, and what decides which option to pick?");
  }
  const ctx = graphContext(ix, sit, option);
  if (ctx) lines.push("", "GRAPH CONTEXT:", ctx);
  return lines.filter(x => x !== "").join("\n");
}

export function validateExplainResult(raw: unknown): void {
  const r = raw as { markdown?: unknown } | null;
  if (!r || typeof r.markdown !== "string" || r.markdown.trim().length < 20) throw new Error("markdown must be a non-trivial explanation (at least 20 characters).");
  if (r.markdown.length > 6000) throw new Error("Keep the explanation under 6000 characters.");
}
