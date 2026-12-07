/**
 * Helpers and vocabulary for the standing-region sim annotations.
 *
 * Action tags emitted by this region (beyond the shared common list). Every one is also used as a
 * `counteredBy` tag somewhere, so the resolver can match attack/counter pairs:
 *   anaconda, angle-off, arm-drag, armbar, back-take, base-out, body-triangle, bodylock, break-posture,
 *   collar-tie, crossface, darce, defend-neck, double-leg, duck-under, escape, finish, frame-neck,
 *   front-headlock, go-behind, granby, guillotine, hand-fight, hook-in, isolate-arm, knee-tap,
 *   level-change, lift, mount, pass, posture-up, pressure, pull-guard, pummel-underhook, reguard, reset,
 *   rnc, roll, seatbelt, short-choke, single-leg, sit-out, sit-through, snap-down, spin, sprawl, stack,
 *   stand-up, strip-grip, switch-base, takedown, throw, trip, tuck-chin, turn-away, turn-in,
 *   two-on-one-choking-hand, von-flue, whizzer, wrist-control.
 * Common contract tags also used: hand-fight, strip-grip, sprawl, level-change, snap-down, whizzer,
 *   reguard, turn-in, turn-away, base-out, back-take, defend-neck, tuck-chin, two-on-one-choking-hand,
 *   stand-up, sit-out, granby, pressure, switch-base, angle-off, isolate-arm, finish, frame-neck,
 *   crossface, pummel-underhook, posture-up, break-posture.
 */
import type {
  Body, BodyPart, Control, ControlKind, Effect, Force, ForceDir, MicroState, Need, OptionSim, Side,
  SituationSim, ThreatSim, ActionTag,
} from "../../types.ts";

export const Y: Side = "you";
export const T: Side = "them";
export type Q = 1 | 2 | 3;
type Dial = "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue";

/** Control held by `by` on the other athlete. */
export const c = (by: Side, kind: ControlKind, quality: Q = 2, side?: Control["side"]): Control =>
  ({ by, kind, quality, ...(side ? { side } : {}) });

/** One athlete's body dials, ordered posture, base, square, pressure, mobility, fatigue, head. */
export const b = (
  posture: number, base: number, square: number, pressure: number, mobility: number, fatigue: number,
  head: Body["head"],
): Body => ({ posture, base, square, pressure, mobility, fatigue, head });

export const st = (controls: Control[], you: Body, them: Body): MicroState => ({ controls, you, them });

export const f = (by: Side, from: BodyPart, on: BodyPart, dir: ForceDir, magnitude: number, label: string): Force =>
  ({ by, from, on, dir, magnitude, label });

export const gain = (by: Side, control: ControlKind, quality: Q = 2, side?: Control["side"]): Effect =>
  ({ kind: "gain", by, control, quality, ...(side ? { side } : {}) });
export const lose = (by: Side, control: ControlKind): Effect => ({ kind: "lose", by, control });
export const dial = (who: Side, d: Dial, delta: number): Effect => ({ kind: "dial", who, dial: d, delta });
export const head = (who: Side, to: Body["head"]): Effect => ({ kind: "head", who, to });

export const nCtl = (by: Side, control: ControlKind, why: string, minQuality?: Q, hard = false): Need =>
  ({ kind: "control", by, control, ...(minQuality ? { minQuality } : {}), ...(hard ? { hard: true } : {}), why });
export const nNo = (by: Side, control: ControlKind, why: string, hard = false): Need =>
  ({ kind: "no-control", by, control, ...(hard ? { hard: true } : {}), why });
export const nBody = (who: Side, d: Dial, op: ">=" | "<=", value: number, why: string, hard = false): Need =>
  ({ kind: "body", who, dial: d, op, value, ...(hard ? { hard: true } : {}), why });
export const nHead = (who: Side, is: Body["head"], why: string, hard = false): Need =>
  ({ kind: "head", who, is, ...(hard ? { hard: true } : {}), why });

export const s = (
  situationId: string, state: MicroState,
  points?: SituationSim["points"],
): SituationSim => ({ situationId, state, ...(points ? { points } : {}) });

/** Option builder, positional to keep the 256 authored entries readable. */
export const o = (
  optionId: string, tag: ActionTag, needs: Need[], effects: Effect[], failEffects: Effect[], counteredBy: ActionTag[],
  forces: Force[], beats: 1 | 2 | 3, effort: number,
): OptionSim => ({ optionId, tag, needs, effects, failEffects, counteredBy, forces, beats, effort });

/** Threat builder. */
export const t = (
  threatId: string, tag: ActionTag, needs: Need[], counteredBy: ActionTag[], forces: Force[], effort: number,
): ThreatSim => ({ threatId, tag, needs, counteredBy, forces, effort });

/** Back-control points shared by the back situations (IBJJF 4, ADCC 3). */
export const BACK_POINTS = (side: Side): SituationSim["points"] => ({
  "ibjjf-white": { [side]: 4, label: side === "you" ? "Back control, 4 points" : "Their back control, 4 points" },
  adcc: { [side]: 3, label: side === "you" ? "Back mount with hooks, 3 points" : "Their back mount, 3 points" },
});
