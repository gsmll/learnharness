import type { FigureKey, PoseSpec } from "../solve.ts";
import { duo, flat, foot, hand, kneel, on, other, supine } from "../kit.ts";

/** Closed guard. A = guard player on the back (head toward -z), B = kneeling inside the locked legs facing -z. */
function closed(a: FigureKey, mode: "grips" | "posture"): PoseSpec {
  const b = other(a);
  const grips = mode === "grips";
  return duo(a,
    supine(0, 0, 180, {
      bend: [grips ? 22 : 58, 0, 0], noReach: !grips,
      look: on(b, "head"),
      rh: hand(grips ? on(b, "l_wrist", [0, -0.04, 0]) : on(b, "pelvis", [-0.2, 0.0, 0.08]), [-0.3, -1, 0.1]),
      lh: hand(grips ? on(b, "r_wrist", [0, -0.04, 0]) : on(b, "pelvis", [0.2, 0.0, 0.08]), [0.3, -1, 0.1]),
      lf: foot(on(b, "torso", [0.06, 0.04, -0.12]), { knee: [0.6, 0.9, 0.2] }),
      rf: foot(on(b, "torso", [-0.06, 0.04, -0.12]), { knee: [-0.6, 0.9, 0.2] }),
    }),
    kneel(0, 0.26, 180, {
      look: on(a, "head"),
      lh: hand(grips ? on(a, "torso", [0.15, 0.05, 0.1]) : on(a, "l_knee", [0.0, 0.0, 0.08]), [0.7, 0.3, 0.2]),
      rh: hand(grips ? on(a, "torso", [-0.15, 0.05, 0.1]) : on(a, "r_knee", [0.0, 0.0, 0.08]), [-0.7, 0.3, 0.2]),
    }, { width: 0.34, lean: grips ? 38 : 6, hipsY: 0.46 }),
    { camera: { az: 150, el: 26, dist: 3.0, target: [0, 0.4, 0.15] }, order: [`${a}.lf`, `${a}.rf`, `${b}.lh`, `${b}.rh`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`] },
  );
}

/**
 * Half guard. A = bottom, on the back with the chest turned toward B, B's right leg (world +x side) trapped between
 * A's legs. "under": A has the underhook (right arm behind B's left shoulder); B has a crossface.
 */
function half(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    supine(0, 0, 180, {
      bend: [18, 0, 25],
      look: on(b, "head"),
      rh: hand(on(b, "chest", [0.14, 0.1, -0.1]), [-1, -0.5, 0]),
      lh: hand(on(b, "neck", [0, 0.0, 0.04]), [1, -0.6, 0]),
      lf: foot(on(b, "r_ankle", [0.07, 0.06, -0.04]), { knee: [1, 1, 0.2] }),
      rf: foot(on(b, "r_ankle", [-0.07, 0.04, -0.04]), { knee: [-0.6, 1, 0.2] }),
    }),
    kneel(0.0, 0.4, 180, {
      bend: [68, 0, 0],
      look: on(a, "head"),
      rh: hand(on(a, "head", [0, 0.0, 0.1]), [1, 0.5, 0.2]),
      lh: hand(on(a, "pelvis", [0.2, 0.0, 0.05]), [-1, 0.2, 0.4]),
    }, { width: 0.3, hipsY: 0.46, lf: flat(-0.42, 0.25, 180, [-1, 0.3, -0.6]),
      // B's right knee sits between A's thighs, the shin lies back between A's hooked feet.
      rf: foot([0.05, 0.08, 0.78], { toe: [0, -0.6, 1], up: [0, -1, 0], knee: [0, -1, -1] }) }),
    { camera: { az: 135, el: 24, dist: 3.1, target: [0, 0.3, 0.25] } },
  );
}

/** Butterfly. A = seated bottom facing +z with hooks inside B's thighs; B kneeling facing -z. */
function butterfly(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    {
      hips: [0, 0.14, 0], rot: [0, 0, 0], bend: [28, 0, 0], look: on(b, "head"),
      lh: hand(on(b, "chest", [0.17, 0.05, -0.14]), [1, 0.3, 0]),
      rh: hand(on(b, "chest", [-0.17, 0.05, -0.14]), [-1, 0.3, 0]),
      lf: foot([0.16, 0.2, 0.52], { knee: [1, 0.6, 0], toe: [0.3, 0.2, 1], up: [0, 1, -0.2] }),
      rf: foot([-0.16, 0.2, 0.52], { knee: [-1, 0.6, 0], toe: [-0.3, 0.2, 1], up: [0, 1, -0.2] }),
    },
    kneel(0, 0.62, 180, { look: on(a, "head"),
      lh: hand(on(a, "neck", [0.1, 0.0, 0.0]), [1, 0.5, 0.2]),
      rh: hand(on(a, "neck", [-0.1, 0.0, 0.0]), [-1, 0.5, 0.2]),
    }, { width: 0.5, lean: 25, hipsY: 0.5 }),
  );
}

/** Open guard. A = on the back with feet on B's hips and wrist grips; B standing hunched facing -z. */
function open(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    supine(0, 0, 180, {
      bend: [62, 0, 0], look: on(b, "head"),
      lh: hand(on(b, "r_wrist", [0, -0.04, 0]), [0.5, -1, 0]),
      rh: hand(on(b, "l_wrist", [0, -0.04, 0]), [-0.5, -1, 0]),
      lf: foot(on(b, "pelvis", [0.17, -0.02, 0.1]), { knee: [0.4, 1, -0.2] }),
      rf: foot(on(b, "pelvis", [-0.17, -0.02, 0.1]), { knee: [-0.4, 1, -0.2] }),
    }),
    {
      hips: [0, 0.74, 0.7], rot: [0, 180, 0], bend: [32, 0, 0], look: on(a, "head"),
      lh: hand(on(a, "l_knee", [0, -0.05, 0.0]), [0.6, 0.3, 0.5]),
      rh: hand(on(a, "r_knee", [0, -0.05, 0.0]), [-0.6, 0.3, 0.5]),
      lf: flat(-0.2, 0.9, 180), rf: flat(0.2, 1.15, 180),
    },
  );
}

export const GUARDS: Record<string, PoseSpec> = {
  "closed.bottom": closed("you", "grips"),
  "closed.top": closed("them", "posture"),
  "halfg.bottom": half("you"),
  "halfg.top": half("them"),
  "butterfly.bottom": butterfly("you"),
  "butterfly.top": butterfly("them"),
  "open.bottom": open("you"),
  "open.top": open("them"),
};
