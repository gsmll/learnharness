/**
 * Helpers for the guards sim annotations. Keeps the per-position files readable while preserving
 * the shared contract in `src/sim/types.ts`.
 *
 * Tag vocabulary: the common tags listed in the assignment are used wherever they fit. The guards
 * region also uses these added tags (each emitted by at least one action here):
 *   triangle, armbar, kimura, omoplata, guillotine, darce, heel-hook, straight-ankle, kneebar,
 *   toe-hold, calf-slicer, arm-drag, flower-sweep, technical-stand-up, bodylock, dlr-entry,
 *   slx-entry, xguard-entry, ashi-entry, saddle-entry, fifty-entry, kguard-entry, pass-stack,
 *   knee-cut, smash-shield, re-pin-knee-line, heel-control, invert, sit-up, roll-turtle,
 *   open-guard, closed-guard, pull-guard, re-lock, disengage, free-leg, sweep-dlr, sweep-x,
 *   sweep-50-50, foot-on-hip, single-leg, near-hip-block, two-on-one.
 */
import type {
  Body, BodyPart, Control, ControlKind, Effect, Force, ForceDir, MicroState, Need,
  OptionSim, Side, SituationSim, ThreatSim, ActionTag,
} from "../../types.ts";

export type Q = 1 | 2 | 3;

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export const ctl = (by: Side, kind: ControlKind, quality: Q = 2, side?: Control["side"]): Control =>
  ({ by, kind, quality, ...(side ? { side } : {}) });

export const body = (v: Partial<Body> = {}): Body => ({
  posture: clamp(v.posture ?? 0.5),
  base: clamp(v.base ?? 0.5),
  square: clamp(v.square ?? 0.5),
  pressure: clamp(v.pressure ?? 0.5),
  mobility: clamp(v.mobility ?? 0.5),
  fatigue: clamp(v.fatigue ?? 0.1),
  head: v.head ?? "neutral",
});

export const state = (controls: Control[], you: Partial<Body>, them: Partial<Body>): MicroState =>
  ({ controls, you: body(you), them: body(them) });

export const situation = (
  situationId: string,
  controls: Control[],
  you: Partial<Body>,
  them: Partial<Body>,
  points?: SituationSim["points"],
): SituationSim => ({ situationId, state: state(controls, you, them), ...(points ? { points } : {}) });

export const gain = (by: Side, control: ControlKind, quality: Q = 2, side?: Control["side"]): Effect =>
  ({ kind: "gain", by, control, quality, ...(side ? { side } : {}) });
export const lose = (by: Side, control: ControlKind): Effect => ({ kind: "lose", by, control });
export const dial = (who: Side, d: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue", delta: number): Effect =>
  ({ kind: "dial", who, dial: d, delta });
export const head = (who: Side, to: Body["head"]): Effect => ({ kind: "head", who, to });

/** Need constructors. `hard` defaults false (soft). */
export const needCtl = (by: Side, control: ControlKind, why: string, minQuality?: Q, hard?: boolean): Need => ({
  kind: "control", by, control, ...(minQuality ? { minQuality } : {}), ...(hard ? { hard: true } : {}), why,
});
export const needNo = (by: Side, control: ControlKind, why: string, hard?: boolean): Need => ({
  kind: "no-control", by, control, ...(hard ? { hard: true } : {}), why,
});
export const needBody = (
  who: Side, d: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue",
  op: ">=" | "<=", value: number, why: string, hard?: boolean,
): Need => ({ kind: "body", who, dial: d, op, value, ...(hard ? { hard: true } : {}), why });
export const needHead = (who: Side, is: Body["head"], why: string, hard?: boolean): Need =>
  ({ kind: "head", who, is, ...(hard ? { hard: true } : {}), why });

export const force = (by: Side, from: BodyPart, on: BodyPart, dir: ForceDir, magnitude: number, label: string): Force =>
  ({ by, from, on, dir, magnitude, label });

export const opt = (
  optionId: string,
  tag: ActionTag,
  s: {
    needs?: Need[];
    effects?: Effect[];
    fail?: Effect[];
    counter?: ActionTag[];
    forces?: Force[];
    beats?: 1 | 2 | 3;
    effort?: number;
  },
): OptionSim => ({
  optionId, tag, needs: s.needs ?? [], effects: s.effects ?? [],
  ...(s.fail ? { failEffects: s.fail } : {}), counteredBy: s.counter ?? [],
  forces: s.forces ?? [], beats: s.beats ?? 1, effort: s.effort ?? 0.3,
});

export const threat = (
  threatId: string,
  tag: ActionTag,
  s: { needs?: Need[]; counter?: ActionTag[]; forces?: Force[]; effort?: number },
): ThreatSim => ({
  threatId, tag, needs: s.needs ?? [], counteredBy: s.counter ?? [],
  forces: s.forces ?? [], effort: s.effort ?? 0.35,
});
