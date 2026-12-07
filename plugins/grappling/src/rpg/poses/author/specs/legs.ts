import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { duo, flat, foot, hand, on, other, stand, supine } from "../kit.ts";

type Kind = "slx" | "ashi" | "saddle" | "kguard" | "xguard" | "dlr";

/**
 * Leg entanglements and open-guard hooks. A = the entangler, on the back (head toward -z, pelvis at the origin). B = the defender,
 * facing -z; B's right leg is on the +x side. Each kind has its own hooks and its own defender stance:
 * - dlr:    outside hook behind B's lead knee, other foot on B's hip, hands on B's ankle; B stands in a stagger.
 * - slx:    inside leg hooked behind B's knee, outside foot on B's far hip, B's leg lifted and trapped, both hands on the heel.
 * - ashi:   B's leg between A's thighs, A's inside knee behind B's butt, outside foot on B's near hip, hands on the heel.
 * - saddle: B low, trapped thigh across A's hips, A's legs triangled around the thigh, A turned on the side.
 * - kguard: A's knee shield against B's inner thigh, other foot on B's hip, hand on B's ankle.
 * - xguard: A under B's hips, one leg under B's thigh, the other across the shin (an X), both hands on the ankle.
 */
function entangle(a: FigureKey, kind: Kind): PoseSpec {
  const b = other(a);
  let top: FigSpec;
  let bottom: FigSpec;
  switch (kind) {
    case "dlr":
      top = stand(0, 0.62, 180, {
        bend: [14, 0, 0], look: on(a, "head"), noReach: true,
        lh: hand(on(b, "pelvis", [0.2, 0, 0]), [1, 0.2, -0.3]), rh: hand(on(b, "pelvis", [-0.2, 0, 0]), [-1, 0.2, -0.3]),
        lf: flat(-0.22, 0.88, 180), rf: flat(0.18, 0.5, 180),
      }, 0.1);
      bottom = supine(0, 0, 180, {
        bend: [48, 0, 0], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.1, 0]), [-0.6, -1, 0]),
        lf: foot(on(b, "r_knee", [0.04, 0.0, -0.1]), { knee: [1, 0.6, 0.2] }),
        rf: foot(on(b, "pelvis", [0.17, -0.02, 0.12]), { knee: [-0.6, 1, -0.2] }),
      });
      break;
    case "slx":
      top = stand(0, 0.58, 180, {
        bend: [24, 0, 0], look: on(a, "pelvis"), noReach: true,
        lh: hand(on(b, "pelvis", [0.2, 0, 0]), [1, 0.2, -0.3]), rh: hand(on(b, "pelvis", [-0.2, 0, 0]), [-1, 0.2, -0.3]),
        lf: flat(-0.22, 0.7, 180), rf: foot([0.14, 0.34, -0.1], { knee: [0.4, 1, 0.3] }),
      }, 0.1);
      bottom = supine(0, 0, 180, {
        bend: [36, 0, 0], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0.02, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.1, 0]), [-0.3, -1, 0]),
        lf: foot(on(b, "r_knee", [0.0, 0.0, -0.12]), { knee: [1, 0.7, 0.2] }),
        rf: foot(on(b, "pelvis", [0.17, -0.02, 0.12]), { knee: [-1, 0.6, -0.2] }),
      });
      break;
    case "ashi":
      top = stand(0, 0.46, 180, {
        bend: [18, 0, 0], look: on(a, "pelvis"), noReach: true,
        lh: hand(on(b, "pelvis", [0.2, 0, 0]), [1, 0.2, -0.3]), rh: hand(on(b, "pelvis", [-0.2, 0, 0]), [-1, 0.2, -0.3]),
        lf: flat(-0.25, 0.75, 180), rf: foot([0.04, 0.32, 0.0], { knee: [0.3, 1, 0.5] }),
      }, 0.24);
      bottom = supine(0, 0, 180, {
        bend: [30, 0, 22], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0.0, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.08, 0]), [-0.5, -1, 0]),
        lf: foot(on(b, "pelvis", [-0.13, -0.05, -0.16]), { knee: [0.4, 0.8, 1] }),
        rf: foot(on(b, "pelvis", [-0.17, -0.02, 0.12]), { knee: [-1, 0.6, -0.2] }),
      });
      break;
    case "saddle":
      top = stand(0.1, 0.4, 180, {
        bend: [32, 0, 0], look: on(a, "head"), noReach: true,
        lh: hand(on(b, "l_leg", [0.0, -0.2, 0.1]), [1, 0.2, 0.2]), rh: hand(on(b, "pelvis", [-0.2, 0, 0.0]), [-1, 0.2, -0.3]),
        lf: flat(-0.3, 0.6, 180), rf: foot([0.15, 0.24, -0.4], { knee: [0.3, 1, 0.6] }),
      }, 0.28);
      bottom = supine(0, 0, 180, {
        bend: [22, 0, 30], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0.0, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.08, 0]), [-0.5, -1, 0]),
        lf: foot(on(b, "r_leg", [0.0, -0.1, -0.11]), { knee: [1, 0.7, 0.2] }),
        rf: foot(on(b, "r_leg", [0.0, -0.12, 0.1]), { knee: [-0.5, 1, -0.2] }),
      });
      break;
    case "kguard":
      top = stand(0, 0.64, 180, {
        bend: [16, 0, 0], look: on(a, "head"), noReach: true,
        lh: hand(on(b, "pelvis", [0.2, 0, 0]), [1, 0.2, -0.3]), rh: hand(on(b, "pelvis", [-0.2, 0, 0]), [-1, 0.2, -0.3]),
        lf: flat(-0.2, 0.92, 180), rf: flat(0.2, 0.52, 180),
      }, 0.1);
      bottom = supine(0, 0, 180, {
        bend: [42, 0, 0], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0.0, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.1, 0]), [-0.6, -1, 0]),
        lf: foot(on(b, "r_leg", [-0.1, -0.4, -0.02]), { knee: [0.4, 1, 0.9] }),
        rf: foot(on(b, "pelvis", [0.17, -0.02, 0.12]), { knee: [-1, 0.6, -0.2] }),
      });
      break;
    case "xguard":
      top = stand(0.12, 0.34, 180, {
        bend: [18, 0, 0], look: on(a, "pelvis"), noReach: true,
        lh: hand(on(b, "pelvis", [0.2, 0, 0]), [1, 0.2, -0.3]), rh: hand(on(b, "pelvis", [-0.2, 0, 0]), [-1, 0.2, -0.3]),
        lf: flat(-0.2, 0.66, 180), rf: flat(0.3, 0.14, 180),
      }, 0.12);
      bottom = supine(0, -0.05, 180, {
        bend: [28, 0, 0], look: on(b, "pelvis"),
        lh: hand(on(b, "r_ankle", [0, 0.0, 0]), [0.6, -1, 0]), rh: hand(on(b, "r_ankle", [0, 0.1, 0]), [-0.3, -1, 0]),
        lf: foot(on(b, "r_leg", [0, -0.22, -0.1]), { knee: [1, 0.7, 0.2] }),
        rf: foot(on(b, "r_knee", [-0.02, -0.18, 0.05]), { knee: [-1, 0.5, 0.4] }),
      });
      break;
  }
  return duo(a, bottom, top, { order: [`${b}.lf`, `${b}.rf`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`] });
}

/** 50/50: both players semi-seated on their backs, mirrored, each with one leg through the other's. */
function fifty(): PoseSpec {
  return {
    you: supine(0, -0.5, 180, {
      bend: [55, 0, 0], look: on("them", "head"),
      lh: hand([0.3, 0.07, -0.88], [0.4, -1, -0.3], [0, 0, -1]), rh: hand([-0.3, 0.07, -0.88], [-0.4, -1, -0.3], [0, 0, -1]),
      lf: foot([0.16, 0.2, 0.3], { knee: [1, 0.6, 0] }), rf: foot([-0.2, 0.42, 0.28], { knee: [-1, 0.8, 0] }),
    }),
    them: supine(0, 0.5, 0, {
      bend: [55, 0, 0], look: on("you", "head"),
      lh: hand([-0.3, 0.07, 0.88], [-0.4, -1, 0.3], [0, 0, 1]), rh: hand([0.3, 0.07, 0.88], [0.4, -1, 0.3], [0, 0, 1]),
      lf: foot([-0.16, 0.2, -0.3], { knee: [-1, 0.6, 0] }), rf: foot([0.2, 0.42, -0.28], { knee: [1, 0.8, 0] }),
    }),
  };
}

export const LEGS: Record<string, PoseSpec> = {
  "dlr.bottom": entangle("you", "dlr"),
  "slx.bottom": entangle("you", "slx"),
  "slx.top": entangle("them", "slx"),
  "ashi.bottom": entangle("you", "ashi"),
  "ashi.top": entangle("them", "ashi"),
  "saddle.bottom": entangle("you", "saddle"),
  "saddle.top": entangle("them", "saddle"),
  "fifty.neutral": fifty(),
  "kguard.bottom": entangle("you", "kguard"),
  "xguard.bottom": entangle("you", "xguard"),
  "xguard.top": entangle("them", "xguard"),
};
