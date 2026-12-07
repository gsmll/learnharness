import type { PoseSpec } from "../solve.ts";
import { flat, foot, hand, kneel, on, stand, supine } from "../kit.ts";
import { PINS } from "./pins.ts";
import { STANDING } from "./standing.ts";

/**
 * Transition keyframes: intermediate moments of the most important moves. Ids are `kf.<move>.<n>`; the README lists
 * what each one shows. They are meant for `Option.keyframes` and `show(..., { via })`.
 */
export const KEYFRAME_SPECS: Record<string, PoseSpec> = {
  /** Level change and penetration step: knee down, arms around both thighs, head at the hip. */
  "kf.double-leg.1": {
    you: {
      hips: [0, 0.52, -0.3], rot: [0, 0, 0], bend: [48, 0, 0], head: [-15, 0, 0],
      lh: hand(on("them", "l_leg", [0, -0.2, -0.1]), [1, 0, -0.3]), rh: hand(on("them", "r_leg", [0, -0.2, -0.1]), [-1, 0, -0.3]),
      lf: flat(0.14, -0.02, 0, [0.2, 1, 0.3]),
      rf: foot([-0.08, 0.1, -0.8], { toe: [0, -0.6, -1], up: [0, -1, 0], knee: [0, -1, 1] }),
    },
    them: stand(0, 0.45, 180, {
      bend: [26, 0, 0], look: on("you", "head"),
      lh: hand(on("you", "l_arm", [0, 0.05, 0.0]), [0.7, 0.4, 0.4]), rh: hand(on("you", "r_arm", [0, 0.05, 0.0]), [-0.7, 0.4, 0.4]),
      lf: flat(-0.2, 0.3, 180), rf: flat(0.2, 0.7, 180),
    }, 0.2),
  },
  /** The finish: they are lifted off their base and falling backward over your drive. */
  "kf.double-leg.2": {
    you: stand(0, -0.05, 0, {
      bend: [32, 0, 0], look: on("them", "pelvis"),
      lh: hand(on("them", "l_leg", [0, -0.2, -0.1]), [1, 0, -0.3]), rh: hand(on("them", "r_leg", [0, -0.2, -0.1]), [-1, 0, -0.3]),
      lf: flat(0.2, 0.0, 0), rf: flat(-0.2, -0.5, 0),
    }, 0.28),
    them: {
      hips: [0, 0.98, 0.3], rot: [-55, 180, 0], bend: [-8, 0, 0],
      lh: hand([-0.4, 0.95, 0.9], [-1, 0.2, 0.3]), rh: hand([0.4, 0.95, 0.9], [1, 0.2, 0.3]),
      lf: foot([-0.2, 0.7, -0.35], { knee: [0, 1, 0.3] }), rf: foot([0.2, 0.55, -0.4], { knee: [0, 1, 0.3] }),
    },
  },
  /** Snap-down: collar tie pulled, their head and shoulders dropped below the hips, you stay tall with the chin strap. */
  "kf.snap-down.1": {
    you: stand(0, -0.45, 0, {
      bend: [14, 0, 0], look: on("them", "head"),
      rh: hand(on("them", "head", [0, 0.0, 0.1]), [-0.7, 0, -0.5]),
      lh: hand(on("them", "r_wrist", [0, 0, 0]), [0.7, 0, -0.5]),
      lf: flat(0.2, -0.3, 0), rf: flat(-0.2, -0.75, 0),
    }, 0.1),
    them: stand(0, 0.3, 180, {
      bend: [62, 0, 0], neck: [-12, 0, 0],
      lh: hand(on("you", "pelvis", [0.2, 0, 0.1]), [0.5, 0.4, 0.6]), rh: hand(on("you", "pelvis", [-0.2, 0, 0.1]), [-0.5, 0.4, 0.6]),
      lf: flat(-0.22, 0.55, 180), rf: flat(0.22, 0.75, 180),
    }, 0.2),
  },
  /** Guard pull: you sit to the mat with feet on their hips and hands posted behind. */
  "kf.guard-pull.1": {
    you: {
      hips: [0, 0.2, -0.3], rot: [-18, 0, 0], bend: [10, 0, 0], look: on("them", "head"),
      lh: hand([0.22, 0.07, -0.72], [0.3, -1, -0.5], [0, 0, -1]), rh: hand([-0.22, 0.07, -0.72], [-0.3, -1, -0.5], [0, 0, -1]),
      lf: foot(on("them", "pelvis", [0.17, -0.02, 0.1]), { knee: [0.6, 1, 0] }), rf: foot(on("them", "pelvis", [-0.17, -0.02, 0.1]), { knee: [-0.6, 1, 0] }),
    },
    them: stand(0, 0.4, 180, {
      bend: [45, 0, 0], look: on("you", "head"),
      lh: hand(on("you", "l_knee", [0, 0, 0]), [0.6, 0.4, 0.5]), rh: hand(on("you", "r_knee", [0, 0, 0]), [-0.6, 0.4, 0.5]),
      lf: flat(-0.2, 0.4, 180), rf: flat(0.2, 0.8, 180),
    }, 0.14),
    order: ["you.lf", "you.rf", "you.lh", "you.rh", "them.lh", "them.rh", "them.lf", "them.rf"],
  },
  /** Hip bump / sit-up from closed guard: posted on one hand, other hand controlling the wrist. */
  "kf.hip-bump.1": {
    you: {
      hips: [0, 0.14, 0], rot: [0, 0, 0], bend: [58, 0, 0], look: on("them", "head"),
      lh: hand(on("them", "r_wrist", [0, -0.04, 0]), [0.8, 0, 0]),
      rh: hand([-0.3, 0.07, -0.4], [-0.5, -1, -0.3], [0, 0, -1]),
      lf: foot(on("them", "torso", [0.06, 0.04, -0.12]), { knee: [1, 0.6, 0] }), rf: foot(on("them", "torso", [-0.06, 0.04, -0.12]), { knee: [-1, 0.6, 0] }),
    },
    them: kneel(0, 0.62, 180, {
      bend: [40, 0, 0], look: on("you", "head"),
      lh: hand(on("you", "pelvis", [0.2, 0, 0.1]), [0.7, 0.3, 0.2]), rh: hand(on("you", "pelvis", [-0.2, 0, 0.1]), [-0.7, 0.3, 0.2]),
    }, { width: 0.34, hipsY: 0.46 }),
  },
  /** Armbar from mount, step 1: S-mount with their arm isolated (this is the S-mount pose; kept as a via frame). */
  "kf.armbar-mount.1": { you: PINS["mount.top"]!.you, them: PINS["mount.top"]!.them },
  /** Armbar from mount, step 2: you fall back toward their trapped arm, one leg over the face, hips under their shoulder. */
  "kf.armbar-mount.2": {
    you: supine(-0.18, -0.34, -90, {
      bend: [10, 0, 0], look: on("them", "r_arm"),
      lh: hand(on("them", "r_wrist", [0, -0.04, 0]), [0, -1, 0.5]), rh: hand(on("them", "r_wrist", [0, -0.1, 0]), [0, -1, -0.5]),
      lf: foot(on("them", "chest", [0.1, 0.1, 0.2]), { knee: [0, 1, -0.4] }), rf: foot(on("them", "head", [0, 0.1, 0.12]), { knee: [-1, 1, 0] }),
    }),
    them: supine(0.0, 0.0, 180, {
      bend: [4, 0, 0],
      rh: hand(on("you", "chest", [0.0, 0.0, 0.14]), [-1, -1, 0]),
      lh: hand(on("them", "pelvis", [0.2, 0.0, 0.02]), [0.6, -1, 0]),
      lf: flat(0.2, 0.55, 0, [0.3, 1, 0]), rf: flat(-0.2, 0.55, 0, [-0.3, 1, 0]),
    }),
    order: ["them.lh", "them.rh", "them.lf", "them.rf", "you.lf", "you.rf", "you.lh", "you.rh"],
  },
  /** Shrimp: bottom of side control, on the side, hips escaped away and a frame on their hip. */
  "kf.shrimp.1": {
    you: supine(-0.2, 0.1, 180, {
      hips: [-0.2, 0.18, 0.12], bend: [8, 0, 38], look: on("them", "head"),
      lh: hand(on("them", "pelvis", [0.1, 0.0, 0.1]), [0.6, -1, 0.2]), rh: hand(on("them", "neck", [0.0, 0.0, 0.04]), [-0.4, -1, 0]),
      lf: flat(0.1, 0.62, 0, [0.3, 1, 0]), rf: flat(-0.35, 0.5, 0, [-0.3, 1, 0]),
    }),
    them: PINS["side.bottom"]!.them,
  },
  /** Bridge: bottom of mount, hips driven up with the trapped arm, feet planted. */
  "kf.bridge.1": {
    you: {
      hips: [0, 0.42, 0.0], rot: [-108, 0, 0], neck: [30, 0, 0], look: on("them", "head"),
      lh: hand(on("them", "pelvis", [0.2, 0.0, 0.02]), [0.6, -1, 0]), rh: hand(on("them", "pelvis", [-0.2, 0.0, 0.02]), [-0.6, -1, 0]),
      lf: flat(0.2, 0.5, 0, [0.3, 1, 0.3]), rf: flat(-0.2, 0.5, 0, [-0.3, 1, 0.3]),
    },
    them: kneel(0, 0.1, 180, {
      bend: [34, 0, 0], look: on("you", "head"),
      lh: hand(on("you", "chest", [0.13, 0.1, 0.1]), [0.7, 0.3, 0.2]), rh: hand(on("you", "chest", [-0.13, 0.1, 0.1]), [-0.7, 0.3, 0.2]),
    }, { width: 0.5, hipsY: 0.5 }),
  },
  /** Back take from the ride: chest glued to their back, seatbelt in, near hook going in. */
  "kf.back-take.1": {
    you: kneel(0.0, 0.62, 180, {
      bend: [60, 0, 0], look: on("them", "head"),
      lh: hand(on("them", "neck", [0.1, -0.05, 0.0]), [0.6, 0.8, 0.3]),
      rh: hand(on("them", "torso", [-0.12, -0.12, 0.0]), [-0.6, 0.8, 0.3]),
    }, { width: 0.34, hipsY: 0.6, lf: foot([0.28, 0.35, 0.35], { knee: [1, 0.5, -0.5] }) }),
    them: STANDING["turtle.top"]!.them,
  },
  /** Technical stand-up: one hand posted behind, one foot planted, hips off the mat. */
  "kf.stand-up.1": {
    you: {
      hips: [0, 0.38, -0.55], rot: [0, 0, 0], bend: [-6, 0, 0], look: on("them", "head"),
      lh: hand([0.1, 0.07, -0.95], [0.4, -1, -0.5], [0, 0, -1]), rh: hand(on("you", "chest", [-0.18, 0.1, 0.35]), [-0.6, 0, -0.5]),
      lf: flat(0.18, -0.2, 0, [0.2, 1, 0.5]), rf: foot([-0.2, 0.15, -1.15], { knee: [-0.3, 1, 0], toe: [0, -0.3, -1] }),
    },
    them: stand(0, 0.55, 180, {
      bend: [10, 0, 0], look: on("you", "head"),
      lh: hand(on("them", "chest", [0.2, 0.2, 0.42]), [0.5, 0, 0.6]), rh: hand(on("them", "chest", [-0.16, 0.12, 0.4]), [-0.5, 0, 0.6]),
      lf: flat(-0.17, 0.4, 180), rf: flat(0.17, 0.75, 180),
    }, 0.07),
  },
};
