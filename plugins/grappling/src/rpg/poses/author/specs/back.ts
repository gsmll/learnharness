import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { bodyPoint, duo, foot, hand, on, other } from "../kit.ts";

type Feet = "seatbelt" | "hooks" | "triangle";

/**
 * Back control. Both face +z. A (attacker) sits behind B with chest on B's back: one arm over B's shoulder, the
 * other under the armpit, hands clasped on B's chest. B sits in A's lap fighting the wrists.
 * "seatbelt": A's feet flat on the mat. "hooks": heels inside B's thighs. "triangle": A's ankles locked over B's belly.
 */
function back(a: FigureKey, feet: Feet): PoseSpec {
  const b = other(a);
  const top: FigSpec = {
    hips: [0, 0.18, -0.38], rot: [0, 0, 0], torso: [26, 0, 0], chest: [12, 0, 0], noReach: true,
    look: on(b, "head"),
    // Seatbelt: left arm over B's left shoulder, right arm under the right armpit, hands together on the chest.
    lh: hand(bodyPoint(b, "chest", 0.4, [0.09, 0.02, 0.12], "chest"), [0.4, 0.3, 1]),
    rh: hand(bodyPoint(b, "chest", 0.3, [-0.07, 0.0, 0.12], "chest"), [-0.4, 0.3, 1]),
    ...(feet === "hooks" ? {
      lf: foot([0.12, 0.28, 0.06], { kneeAt: [0.36, 0.3, -0.08], toe: [0.3, 0.2, 1], up: [0, 1, -0.2] }),
      rf: foot([-0.12, 0.28, 0.06], { kneeAt: [-0.36, 0.3, -0.08], toe: [-0.3, 0.2, 1], up: [0, 1, -0.2] }),
    } : feet === "triangle" ? {
      lf: foot([0.04, 0.3, 0.12], { kneeAt: [0.4, 0.36, -0.04], toe: [0.4, 0.2, 1], up: [0, 1, -0.2] }),
      rf: foot([-0.14, 0.3, 0.04], { kneeAt: [-0.4, 0.36, -0.08], toe: [-0.4, 0.2, 1], up: [0, 1, -0.2] }),
    } : {
      lf: foot([0.36, 0.09, 0.02], { kneeAt: [0.42, 0.28, -0.28], toe: [0, 1, 0], up: [0, 0.2, -1] }),
      rf: foot([-0.36, 0.09, 0.02], { kneeAt: [-0.42, 0.28, -0.28], toe: [0, 1, 0], up: [0, 0.2, -1] }),
    }),
  };
  const bottom: FigSpec = {
    hips: [0, 0.16, 0.0], rot: [0, 0, 0], torso: [12, 0, 0], chest: [6, 0, 0], noReach: true,
    lh: hand(bodyPoint(a, "r_wrist", 0, [0, 0, 0]), [0.6, -0.2, 0.4]),
    rh: hand(bodyPoint(a, "l_wrist", 0, [0, 0, 0]), [-0.6, -0.2, 0.4]),
    lf: foot([0.24, 0.09, 0.52], { kneeAt: [0.34, 0.3, 0.24], toe: [0, 1, 0], up: [0, 0.2, -1] }),
    rf: foot([-0.24, 0.09, 0.52], { kneeAt: [-0.34, 0.3, 0.24], toe: [0, 1, 0], up: [0, 0.2, -1] }),
  };
  return duo(a, top, bottom, {
    camera: { az: 48, el: 26, dist: 2.9, target: [0, 0.5, -0.12] },
    order: [`${b}.rf`, `${b}.lf`, `${a}.lf`, `${a}.rf`, `${a}.rh`, `${a}.lh`, `${b}.lh`, `${b}.rh`],
  });
}

export const BACK: Record<string, PoseSpec> = {
  "back.seatbelt.top": back("you", "seatbelt"),
  "back.hooks.top": back("you", "hooks"),
  "back.bodytri.top": back("you", "triangle"),
  "back.bottom": back("them", "hooks"),
};
