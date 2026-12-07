import type { PluginProblemTypeDefinition } from "learnharness-plugin-api";
import { RULESETS, type Ruleset } from "../types.ts";

/** Shared (frontend + backend) contract of the three native practice problem types. No graph or seed imports. */
export const SCENARIO_ID = "grappling_scenario";
export const SEQUENCE_ID = "grappling_sequence";
export const DILEMMA_ID = "grappling_dilemma";
export const PRACTICE_TOOLS = [SCENARIO_ID, SEQUENCE_ID, DILEMMA_ID] as const;
export const CONTRACT_VERSION = 1;

export type LearnerRole = "top" | "bottom" | "neutral";

export interface ScenarioPayload {
  /** Position node id the learner is in. */
  positionId: string;
  /** The learner's role in that position. */
  perspective: LearnerRole;
  /** Grips and connections on the mat right now, from the learner's point of view. */
  grips?: string[];
  /** What the opponent is doing right now. */
  opponentReaction: string;
  /** Rules the situation is judged under; defaults to the learner's ruleset setting. */
  ruleset?: Ruleset;
  /** Dilemma edge ids that describe the opponent's reaction. */
  dilemmaIds?: string[];
  /** Graph ids (techniques, submissions, positions, principles) of the intended answer. Hidden from the learner. */
  targetIds?: string[];
}
export interface ScenarioSubmission { priority: string; moves: string[]; why?: string }

export type SequenceKind = "finish" | "escape" | "technique";
export interface SequencePayload {
  kind: SequenceKind;
  /** The steps in their CORRECT order. The editor shows them shuffled. */
  steps: string[];
  /** Submission or technique-edge id the steps belong to. */
  techniqueId?: string;
  positionId?: string;
  perspective?: LearnerRole;
  ruleset?: Ruleset;
}
export interface SequenceSubmission { steps: string[] }

export interface DilemmaOption { label: string; graphId?: string }
export interface DilemmaPayload {
  /** Dilemma edge id: from = where the learner is, reaction = what the opponent does, to = the punishing destination. */
  dilemmaId: string;
  /** What the learner was attempting when the opponent reacted. */
  attempt?: string;
  perspective?: LearnerRole;
  /** Optional multiple choice. Omit for a free-text answer. Option graphId is an optional graph id the option stands for. */
  options?: DilemmaOption[];
  ruleset?: Ruleset;
}
export interface DilemmaSubmission { answer: string; optionIndex?: number }

const text = (description: string, max = 600) => ({ type: "string", pattern: "\\S", maxLength: max, description });
const idList = (description: string, max = 8) => ({ type: "array", maxItems: max, items: { type: "string", pattern: "\\S", maxLength: 80 }, description });
const role = { type: "string", enum: ["top", "bottom", "neutral"], description: "The learner's role: top, bottom, or neutral (for example standing)." };
const ruleset = { type: "string", enum: [...RULESETS], description: "Ruleset the moves are judged under. Omit to use the learner's setting." };

export const scenarioDefinition = {
  id: "scenario",
  label: "Grappling scenario",
  contractVersion: CONTRACT_VERSION,
  tool: {
    toolName: SCENARIO_ID,
    description: "Pose a live grappling situation: a position, the learner's role, current grips, and the opponent's reaction. The learner states their priority, the next 2-3 moves and optionally why. payload:{positionId (graph position id), perspective, grips?, opponentReaction, ruleset?, dilemmaIds?, targetIds?}. Put the model answer in the host's modelSolution and the graph ids it uses in targetIds (hidden from the learner). Each submission returns observations (graph techniques/edges the answer matches, principles invoked, legality under the ruleset), not a verdict. Play the resisting opponent before accepting a finish; the conclude tool records your assessment.",
  },
  problemSchema: {
    type: "object",
    properties: {
      positionId: text("Graph position id (for example mount.top) the learner is in.", 80),
      perspective: role,
      grips: { type: "array", maxItems: 8, items: text("One grip or connection, for example 'I have an overhook on his right arm'.", 160) },
      opponentReaction: text("What the opponent is doing right now.", 400),
      ruleset,
      dilemmaIds: idList("Dilemma edge ids that describe the opponent's reaction."),
      targetIds: idList("Graph ids of the intended answer. Not shown to the learner; used to report whether the answer touched them.", 12),
    },
    required: ["positionId", "perspective", "opponentReaction"],
    additionalProperties: false,
  },
  submissionSchema: {
    type: "object",
    properties: {
      priority: text("What the learner prioritises right now.", 600),
      moves: { type: "array", minItems: 2, maxItems: 3, items: text("One next move.", 300) },
      why: { type: "string", pattern: "\\S", maxLength: 1200 },
    },
    required: ["priority", "moves"],
    additionalProperties: false,
  },
} satisfies PluginProblemTypeDefinition;

export const sequenceDefinition = {
  id: "sequence",
  label: "Grappling sequence",
  contractVersion: CONTRACT_VERSION,
  tool: {
    toolName: SEQUENCE_ID,
    description: "Pose a step-ordering problem for a technique, finish or escape. payload:{kind: finish|escape|technique, steps (the CORRECT order, 3-12 distinct short steps), techniqueId?, positionId?, perspective?, ruleset?}. The learner sees the steps shuffled and reorders them by dragging or keyboard. Each submission returns observations only: which positions are out of order and the longest correct run. Put the committed explanation in modelSolution; the conclude tool records your assessment.",
  },
  problemSchema: {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["finish", "escape", "technique"] },
      steps: { type: "array", minItems: 3, maxItems: 12, items: text("One step, in correct order. Steps must be distinct.", 220) },
      techniqueId: text("Graph id of the submission or technique edge.", 80),
      positionId: text("Graph position id where the sequence starts.", 80),
      perspective: role,
      ruleset,
    },
    required: ["kind", "steps"],
    additionalProperties: false,
  },
  submissionSchema: {
    type: "object",
    properties: { steps: { type: "array", minItems: 3, maxItems: 12, items: { type: "string", maxLength: 220 } } },
    required: ["steps"],
    additionalProperties: false,
  },
} satisfies PluginProblemTypeDefinition;

export const dilemmaDefinition = {
  id: "dilemma",
  label: "Grappling dilemma",
  contractVersion: CONTRACT_VERSION,
  tool: {
    toolName: DILEMMA_ID,
    description: "Pose a dilemma: the opponent reacts, and the learner names the punishing follow-up, from options or in free text. payload:{dilemmaId (graph dilemma edge id; from = learner's position, reaction = what the opponent does, to = the punishing destination), attempt?, perspective?, options? ([{label, graphId?}], 2-6), ruleset?}. Each submission returns observations: whether the answer matches the dilemma or an edge destination, and alternatives that also punish. It is not a verdict; the conclude tool records your assessment.",
  },
  problemSchema: {
    type: "object",
    properties: {
      dilemmaId: text("Graph dilemma edge id (for example d.arm-triangle-frames).", 80),
      attempt: text("What the learner was attempting when the opponent reacted.", 300),
      perspective: role,
      options: {
        type: "array", minItems: 2, maxItems: 6,
        items: {
          type: "object",
          properties: { label: text("Option text.", 200), graphId: text("Graph id of the technique edge or position this option stands for.", 80) },
          required: ["label"],
          additionalProperties: false,
        },
      },
      ruleset,
    },
    required: ["dilemmaId"],
    additionalProperties: false,
  },
  submissionSchema: {
    type: "object",
    properties: {
      answer: text("The chosen option's label, or the learner's free-text follow-up.", 600),
      optionIndex: { type: "integer", minimum: 0, maximum: 5 },
    },
    required: ["answer"],
    additionalProperties: false,
  },
} satisfies PluginProblemTypeDefinition;

// ---- narrowing helpers (payloads arrive as plain JSON) -------------------------------------------------------------
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {});
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const rs = (v: unknown): Ruleset | undefined => ((RULESETS as readonly string[]).includes(v as string) ? v as Ruleset : undefined);
const rl = (v: unknown): LearnerRole | undefined => (v === "top" || v === "bottom" || v === "neutral" ? v : undefined);

export function readScenarioPayload(v: unknown): ScenarioPayload {
  const o = rec(v);
  return { positionId: str(o.positionId) ?? "", perspective: rl(o.perspective) ?? "neutral", grips: strs(o.grips), opponentReaction: str(o.opponentReaction) ?? "", ...(rs(o.ruleset) ? { ruleset: rs(o.ruleset)! } : {}), dilemmaIds: strs(o.dilemmaIds), targetIds: strs(o.targetIds) };
}
export function readScenarioSubmission(v: unknown): ScenarioSubmission {
  const o = rec(v);
  return { priority: str(o.priority) ?? "", moves: strs(o.moves), ...(str(o.why) ? { why: str(o.why)! } : {}) };
}
export function readSequencePayload(v: unknown): SequencePayload {
  const o = rec(v);
  const kind = o.kind === "escape" || o.kind === "technique" ? o.kind : "finish";
  return { kind, steps: strs(o.steps), ...(str(o.techniqueId) ? { techniqueId: str(o.techniqueId)! } : {}), ...(str(o.positionId) ? { positionId: str(o.positionId)! } : {}), ...(rl(o.perspective) ? { perspective: rl(o.perspective)! } : {}), ...(rs(o.ruleset) ? { ruleset: rs(o.ruleset)! } : {}) };
}
export function readSequenceSubmission(v: unknown): SequenceSubmission { return { steps: strs(rec(v).steps) }; }
export function readDilemmaPayload(v: unknown): DilemmaPayload {
  const o = rec(v);
  const options = Array.isArray(o.options) ? o.options.map(rec).filter(x => typeof x.label === "string").map(x => ({ label: x.label as string, ...(str(x.graphId) ? { graphId: str(x.graphId)! } : {}) })) : [];
  return { dilemmaId: str(o.dilemmaId) ?? "", ...(str(o.attempt) ? { attempt: str(o.attempt)! } : {}), ...(rl(o.perspective) ? { perspective: rl(o.perspective)! } : {}), ...(options.length ? { options } : {}), ...(rs(o.ruleset) ? { ruleset: rs(o.ruleset)! } : {}) };
}
export function readDilemmaSubmission(v: unknown): DilemmaSubmission {
  const o = rec(v);
  return { answer: str(o.answer) ?? "", ...(Number.isInteger(o.optionIndex) ? { optionIndex: o.optionIndex as number } : {}) };
}
