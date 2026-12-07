/**
 * What actually defends a submission, and what is merely moving nearby.
 *
 * The staged resolver and the grader must agree: a shrimp does not strip an RNC, and waiting under a locked choke is
 * not a defence. The mapping is deliberately control-first (what lock is on the learner) and tag-based, because both
 * the engine's generated finish beats and the authored threats pass through the same submission controls.
 */
import { submissionControl } from "./defaults.ts";
import type { ActionTag, BeatResult, ControlKind, MicroState, Side } from "./types.ts";

const FINISH_CONTROLS: ControlKind[] = [
  "rnc-grip", "guillotine-grip", "triangle-lock", "darce-grip", "anaconda-grip",
  "front-headlock", "armbar-fulcrum", "kimura-grip", "heel-exposed", "arm-isolated",
];

/** Generic defences by lock family. Authored counters are added by the engine on top of this. */
const DEFENCE_TAGS: Partial<Record<ControlKind, ActionTag[]>> = {
  "rnc-grip": ["two-on-one-choking-hand", "defend-neck", "tuck-chin", "turn-in", "break-posture", "posture-up", "hide-arm"],
  "guillotine-grip": ["two-on-one-choking-hand", "defend-neck", "tuck-chin", "posture-up", "turn-in", "break-posture"],
  "triangle-lock": ["hide-arm", "posture-up", "stack", "turn-in", "stand-up", "defend-neck", "shrug-out"],
  "darce-grip": ["defend-neck", "hide-arm", "turn-in", "posture-up", "stack"],
  "anaconda-grip": ["defend-neck", "hide-arm", "turn-in", "posture-up", "stack"],
  "front-headlock": ["posture-up", "two-on-one-choking-hand", "defend-neck", "tuck-chin", "turn-in"],
  "armbar-fulcrum": ["hide-arm", "stack", "turn-in", "bridge", "posture-up", "stand-up"],
  "kimura-grip": ["hide-arm", "turn-in", "posture-up", "stack"],
  "heel-exposed": ["hide-heel", "stand-up", "turn-in"],
  "arm-isolated": ["shrug-out", "turn-in", "hide-arm", "bridge", "posture-up", "stack"],
};

const COACH: Partial<Record<ControlKind, { what: string; cue: string }>> = {
  "rnc-grip": { what: "His arm is across your neck", cue: "two hands on the choking wrist first" },
  "guillotine-grip": { what: "His arm is around your neck", cue: "two hands on the choking wrist and posture up" },
  "front-headlock": { what: "His arm is around your neck", cue: "posture up and two-on-one the choking wrist" },
  "triangle-lock": { what: "His legs are closing the triangle", cue: "posture up and free the trapped arm first" },
  "darce-grip": { what: "His arm is under your neck", cue: "defend the neck and turn into him first" },
  "anaconda-grip": { what: "His arm is around your neck", cue: "defend the neck and roll with the lock" },
  "armbar-fulcrum": { what: "Your arm is caught", cue: "hide the elbow and stack before you move" },
  "kimura-grip": { what: "Your wrist is trapped", cue: "hide the arm and turn into him first" },
  "heel-exposed": { what: "Your heel is exposed", cue: "hide the heel and clear the knee line first" },
  "arm-isolated": { what: "Your arm is trapped under his head", cue: "shrug the shoulder and turn into him first" },
};

export function isFinishControl(control: ControlKind): boolean {
  return FINISH_CONTROLS.includes(control);
}

export function defenceTagsFor(control: ControlKind): ActionTag[] {
  return DEFENCE_TAGS[control] ?? [];
}

export function isThreatDefence(tag: string, control: ControlKind): boolean {
  return defenceTagsFor(control).includes(tag);
}

export interface ActiveThreat { control: ControlKind; quality: number }

/** The submission lock one side is holding in a state. */
export function activeSubmissionInState(state: MicroState, by: Side = "them"): ActiveThreat | null {
  const held = state.controls
    .filter(control => control.by === by && isFinishControl(control.kind) && control.quality > 0)
    .sort((a, b) => b.quality - a.quality);
  return held[0] ? { control: held[0].kind, quality: held[0].quality } : null;
}

/** The submission lock the opponent is holding on the learner before this beat. */
export function activeThreatForBeat(beat: BeatResult): ActiveThreat | null {
  return activeThreatInState(beat.stateBefore, beat);
}

function activeThreatInState(state: MicroState, beat: BeatResult): ActiveThreat | null {
  const held = activeSubmissionInState(state, "them");
  if (held) return held;
  // A finish that just landed may not have been in stateBefore when the staged lock was created by this beat.
  if ((beat.them.result === "success" || beat.them.result === "partial") && /finish|choke|armbar|kimura|triangle|guillotine|d'?arce|anaconda|heel|kneebar|ankle|toe|slicer/i.test(`${beat.them.name} ${beat.them.tag}`)) {
    const control = submissionControl(beat.them.name, beat.them.tag);
    if (control && isFinishControl(control)) return { control, quality: 1 };
  }
  return null;
}

/** A coach sentence naming the right answer, used only when the chosen action does not address the lock. */
export function threatCoach(control: ControlKind, chosenName: string): string {
  const coach = COACH[control] ?? { what: "He has a submission locked", cue: "address the grip before anything else" };
  const action = chosenName.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
  const doing = /shrimp/i.test(action) ? "shrimping"
    : /\b(?:wait|hold|breathe|rest)\b/i.test(action) ? "waiting"
      : action;
  return `${coach.what} — ${coach.cue}; ${doing} now just tightens it.`;
}
