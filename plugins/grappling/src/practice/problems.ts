import type { JsonValue, PluginProblemTypeDefinition } from "learnharness-plugin-api";
import type { ToolDeps } from "../agents.ts";
import {
  dilemmaDefinition, readDilemmaPayload, readDilemmaSubmission, readScenarioPayload, readScenarioSubmission, readSequencePayload, readSequenceSubmission,
  scenarioDefinition, sequenceDefinition,
} from "./contract.ts";
import { observeDilemma, observeScenario, observeSequence } from "./observe.ts";

const asJson = (v: Record<string, unknown>): JsonValue => JSON.parse(JSON.stringify(v));
const errors = (list: string[]): string[] | undefined => (list.length ? list : undefined);

/** A statement and graph ids are both needed: ids the model invents are refused so it can correct them. */
function missingIds(deps: ToolDeps, ids: readonly string[] | undefined, label: string): string[] {
  const ix = deps.graph();
  return (ids ?? []).filter(id => !ix.node.has(id) && !ix.edge.has(id)).map(id => `${label} "${id}" is not a graph id. Look it up with grappling_graph_query.`);
}

export function problemTypes(deps: ToolDeps): PluginProblemTypeDefinition[] {
  const scenario: PluginProblemTypeDefinition = {
    ...scenarioDefinition,
    validateProblem({ input }) {
      const p = readScenarioPayload(input.payload);
      const ix = deps.graph();
      const out: string[] = [];
      if (ix.node.get(p.positionId)?.kind !== "position") out.push(`positionId "${p.positionId}" is not a position id.`);
      for (const id of p.dilemmaIds ?? []) if (ix.edge.get(id)?.kind !== "dilemma") out.push(`dilemmaIds: "${id}" is not a dilemma edge id.`);
      out.push(...missingIds(deps, p.targetIds, "targetIds"));
      return errors(out);
    },
    validateSubmission({ submission }) {
      const s = readScenarioSubmission(submission);
      const out: string[] = [];
      if (!s.priority.trim()) out.push("State a priority.");
      if (s.moves.length < 2 || s.moves.length > 3 || s.moves.some(m => !m.trim())) out.push("Give two or three non-empty next moves.");
      return errors(out);
    },
    processSubmission({ input, submission, signal }) {
      signal.throwIfAborted();
      return asJson(observeScenario(deps.graph(), deps.store().settings, readScenarioPayload(input.payload), readScenarioSubmission(submission)));
    },
  };
  const sequence: PluginProblemTypeDefinition = {
    ...sequenceDefinition,
    validateProblem({ input }) {
      const p = readSequencePayload(input.payload);
      const out: string[] = [];
      if (new Set(p.steps.map(s => s.trim().toLowerCase())).size !== p.steps.length) out.push("steps must be distinct, non-empty texts.");
      if (p.steps.some(s => !s.trim())) out.push("steps must not be empty.");
      if (p.positionId && deps.graph().node.get(p.positionId)?.kind !== "position") out.push(`positionId "${p.positionId}" is not a position id.`);
      if (p.techniqueId) out.push(...missingIds(deps, [p.techniqueId], "techniqueId"));
      return errors(out);
    },
    validateSubmission({ input, submission }) {
      const correct = readSequencePayload(input.payload).steps;
      const sent = readSequenceSubmission(submission).steps;
      const same = sent.length === correct.length && [...sent].sort().join("\u0000") === [...correct].sort().join("\u0000");
      return same ? undefined : ["The submission must contain every step exactly once."];
    },
    processSubmission({ input, submission, signal }) {
      signal.throwIfAborted();
      return asJson(observeSequence(deps.graph(), deps.store().settings, readSequencePayload(input.payload), readSequenceSubmission(submission)));
    },
  };
  const dilemma: PluginProblemTypeDefinition = {
    ...dilemmaDefinition,
    validateProblem({ input }) {
      const p = readDilemmaPayload(input.payload);
      const ix = deps.graph();
      const out: string[] = [];
      if (ix.edge.get(p.dilemmaId)?.kind !== "dilemma") out.push(`dilemmaId "${p.dilemmaId}" is not a dilemma edge id. Use an id such as the ones grappling_graph_query prints.`);
      out.push(...missingIds(deps, (p.options ?? []).flatMap(o => (o.graphId ? [o.graphId] : [])), "options.graphId"));
      const labels = (p.options ?? []).map(o => o.label.trim().toLowerCase());
      if (new Set(labels).size !== labels.length) out.push("options must have distinct labels.");
      return errors(out);
    },
    validateSubmission({ input, submission }) {
      const p = readDilemmaPayload(input.payload);
      const s = readDilemmaSubmission(submission);
      const out: string[] = [];
      if (!s.answer.trim()) out.push("Give an answer.");
      if (s.optionIndex !== undefined && !p.options?.[s.optionIndex]) out.push("optionIndex does not match an option.");
      if (s.optionIndex !== undefined && p.options?.[s.optionIndex] && p.options[s.optionIndex]!.label !== s.answer) out.push("answer must be the chosen option's label.");
      return errors(out);
    },
    processSubmission({ input, submission, signal }) {
      signal.throwIfAborted();
      return asJson(observeDilemma(deps.graph(), deps.store().settings, readDilemmaPayload(input.payload), readDilemmaSubmission(submission)));
    },
  };
  return [scenario, sequence, dilemma];
}
