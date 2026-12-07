/**
 * Role and applicability model for roll actions.
 *
 * The authored world is learner-centric: a position id ends in `.top`/`.bottom` from the learner's view, and an
 * option's `from` is the learner's situation. The opponent is the mirror role. Generic micro-actions carry a `where`
 * list, but that list can only be as precise as its author, and a few actions (arm isolation, standing ties,
 * escapes, d'arce) belong to one role regardless of how broad the list is. This module is the single rule the
 * engine, the opponent policy and the linter tests use, so the two sides of the roll cannot drift apart.
 *
 * Families are deliberately coarse. The point is not to classify every technique but to catch actions that cannot
 * be done from the stated role at all: pinning grips while standing, a standing collar tie on the mat, a bottom
 * escape from top, a guard pass that never gets past the legs, or a d'arce applied by the player underneath.
 */
import type { OptionKind } from "../rpg/types.ts";
import { familyOf, roleOf, stanceOf, type Stance } from "./score.ts";
import type { ActionTag, Side } from "./types.ts";

export type ActionFamily =
  | "wait"
  | "pin-control"
  | "standing-tie"
  | "takedown"
  | "pass"
  | "sweep"
  | "frame"
  | "bottom-escape"
  | "front-submission"
  | "submission"
  | "other";

export interface ActionDescriptor {
  kind?: OptionKind;
  tag?: ActionTag;
  name: string;
}

/** Grips that only make sense while pinning from the top. Pressure itself is allowed anywhere on top. */
const PIN_CONTROL_TAGS: Record<string, true> = {
  "isolate-arm": true,
  "pin-wrist": true,
  crossface: true,
  "mount-base": true,
  "knee-on-belly": true,
  "chest-pressure": true,
  "hip-to-shoulder": true,
  "drive-shoulder": true,
};

/** Ties that are entered standing and have no ground analogue. */
const STANDING_TIE_TAGS: Record<string, true> = {
  "collar-tie": true,
  "wrist-control": true,
  // The whizzer is a standing overhook. On the ground the top-half defence is the crossface/flatten, not a
  // standing sprawl; the authored half-top "Whizzer and sprawl" button was the live role leak.
  whizzer: true,
};

/** Submissions applied by the front/top player, never by the player underneath. */
const FRONT_SUBMISSION_TAGS: Record<string, true> = {
  darce: true,
  anaconda: true,
  necktie: true,
  "necktie-finish": true,
};

/** Top-half deep-half escapes: the top player is the one escaping the leg entanglement. */
const TOP_SCRAMBLE_ESCAPES: Record<string, true> = {
  sprawl: true,
  "free-leg": true,
  // A top player caught in an arm trap or a front headlock is defending a submission, not playing bottom guard.
  "isolate-arm": true,
  "hide-arm": true,
  "defend-neck": true,
  "tuck-chin": true,
  stack: true,
};

const LEG_FAMILIES: Record<string, true> = {
  ashi: true, saddle: true, slx: true, xguard: true, fifty: true, kguard: true, dlr: true,
};

/** The same fallback the engine uses to score an authored threat that has no `kind`. */
export function kindFromTagName(tag: string, name: string): OptionKind {
  const t = `${tag} ${name}`.toLowerCase();
  if (tag === "finish") return "submission";
  if (tag.startsWith("pass") || tag === "stack") return "pass";
  if (tag.startsWith("sweep")) return "sweep";
  if (tag === "back-take") return "back-take";
  if (tag === "level-change" || /takedown|shot|single leg|double leg/.test(t)) return "takedown";
  return "transition";
}

export function classifyAction(action: ActionDescriptor, stance?: Stance): ActionFamily {
  const tag = (action.tag ?? "").toLowerCase();
  const kind = action.kind;
  if (kind === "wait" || tag === "wait") return "wait";
  // A submission with an isolating setup tag is still a submission ("Isolate the arm for the armbar" on the back),
  // not a pinning grip. The front-of-body chokes are the only submissions with an additional role restriction.
  if (FRONT_SUBMISSION_TAGS[tag] === true) return "front-submission";
  if (kind === "submission" || tag === "finish") return "submission";
  if (kind === "escape" || kind === "retention") return "bottom-escape";
  if (PIN_CONTROL_TAGS[tag] === true) return "pin-control";
  if (STANDING_TIE_TAGS[tag] === true) return "standing-tie";
  if (kind === "takedown" || kind === "throw") return "takedown";
  // A tag like `single-leg` on the ground is a guard-player ankle grab or an X-guard entry, not a takedown.
  if (stance === "stand" && /takedown|single-leg|double-leg|level-change|trip|throw/.test(tag)) return "takedown";
  // The authored kind outranks a contradictory annotation tag: a `sweep` labelled with a pass tag is still a
  // sweep (the ashi come-on-top), and hiding it behind the top-role pass rule emptied that situation's rail.
  if (kind === "pass" || tag === "stack") return "pass";
  if (kind === "sweep" || tag.startsWith("sweep") || tag.includes("sweep")) return "sweep";
  if (tag.startsWith("pass")) return "pass";
  if (tag.startsWith("frame-")) return "frame";
  return "other";
}

/** The role the given side occupies in the learner-centric position, or null when the position is neutral. */
function sideRole(positionId: string, side: Side): "top" | "bottom" | null {
  const learner = roleOf(positionId);
  if (learner === "neutral") return null;
  if (side === "you") return learner;
  return learner === "top" ? "bottom" : "top";
}

/** Is this a pin (side, mount, kesa, NS, KOB, turtle ride) or the top of half guard? */
function isPinOrHalfTop(positionId: string, side: Side): boolean {
  if (sideRole(positionId, side) !== "top") return false;
  const family = familyOf(positionId);
  return family === "side" || family === "mount" || family === "kesa" || family === "kuzure-kesa"
    || family === "ushiro-kesa" || family === "ns" || family === "kob" || family === "turtle"
    || family === "halfg";
}

/**
 * Can this side do this action from this learner-centric position? The answer is deliberately conservative: when
 * the role is neutral or the action is generic, the action stays available; only a documented family/role
 * contradiction removes it.
 */
export function actionAllowed(action: ActionDescriptor, positionId: string, side: Side): boolean {
  const stance = stanceOf(positionId);
  const family = classifyAction(action, stance);
  if (family === "wait" || family === "other" || family === "submission") return true;
  const role = sideRole(positionId, side);
  const tag = (action.tag ?? "").toLowerCase();
  switch (family) {
    case "pin-control":
      return isPinOrHalfTop(positionId, side);
    case "standing-tie":
      return stance === "stand";
    case "takedown":
      return stance === "stand";
    case "frame":
      // Frames are a bottom tool. The one explicit top exception is the turtle ride: the top player frames the
      // neck/hip to stop the roll while he works the hooks.
      return stance === "ground" && (role === "bottom" || (role === null && familyOf(positionId) === "turtle")
        || (role === "top" && familyOf(positionId) === "turtle"));
    case "bottom-escape":
      if (stance === "stand") return true;
      if (role === "bottom") return true;
      // A top player caught in deep half is escaping a leg entanglement, not playing guard.
      return role === "top" && TOP_SCRAMBLE_ESCAPES[tag] === true;
    case "pass":
      return stance === "ground" && role === "top";
    case "sweep":
      if (stance !== "ground") return false;
      if (role === "bottom") return true;
      return role === null && (LEG_FAMILIES[familyOf(positionId)] === true || familyOf(positionId) === "turtle");
    case "front-submission":
      // The d'arce/anaconda are front-of-the-body chokes: standing, front headlock, or on top. The player
      // underneath a ground position cannot apply them.
      return stance === "stand" || role !== "bottom";
    default:
      return true;
  }
}
