import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { duo, flat, foot, hand, on, other } from "../kit.ts";

type Feet = "seatbelt" | "hooks" | "triangle";

/**
 * Back control. Both face +z. A (attacker) is reclined behind B with chest to B's back: one arm over B's shoulder, the other
 * under the armpit, hands clasped on B's chest. B (defender) sits in A's lap pulling on A's wrists.
 * "seatbelt": A's feet are flat on the mat, no hooks. "hooks": heels inside B's thighs. "triangle": A's ankles locked over B's belly.
 */
function back(a: FigureKey, feet: Feet): PoseSpec {
  const b = other(a);
  const legs: Pick<FigSpec, "lf" | "rf"> =
    feet === "hooks" ? { lf: foot(on(b, "l_leg", [-0.07, -0.3, 0.07]), { knee: [1, 0.8, -0.2] }), rf: foot(on(b, "r_leg", [0.07, -0.3, 0.07]), { knee: [-1, 0.8, -0.2] }) }
      : feet === "triangle" ? { lf: foot(on(b, "torso", [0.03, 0.0, 0.14]), { knee: [1, 0.8, -0.2] }), rf: foot(on(b, "torso", [-0.03, 0.04, 0.14]), { knee: [-1, 0.8, -0.2] }) }
        : { lf: flat(0.3, -0.62, 0, [0.5, 1, 0.2]), rf: flat(-0.3, -0.62, 0, [-0.5, 1, 0.2]) };
  return duo(a,
    {
      hips: [0, 0.16, -1.0], rot: [-50, 0, 0], look: [0, 0.6, 2],
      lh: hand(on(b, "chest", [0.04, 0.1, 0.14]), [1, 0.6, -0.3]),
      rh: hand(on(b, "chest", [-0.04, 0.1, 0.14]), [-1, 0.6, -0.3]),
      ...legs,
    },
    {
      hips: [0, 0.33, -0.62], rot: [-24, 0, 0], bend: [4, 0, 0],
      lh: hand(on(a, "r_wrist", [0, -0.03, 0]), [1, -0.2, 0.4]),
      rh: hand(on(a, "l_wrist", [0, -0.03, 0]), [-1, -0.2, 0.4]),
      lf: flat(0.28, -0.22, 0, [0.6, 1, 0.2]), rf: flat(-0.28, -0.22, 0, [-0.6, 1, 0.2]),
    },
    { order: [`${a}.lh`, `${a}.rh`, `${b}.lf`, `${b}.rf`, `${a}.lf`, `${a}.rf`, `${b}.lh`, `${b}.rh`], camera: { az: 35, el: 16, dist: 3.3, target: [0, 0.5, -0.75] } },
  );
}

export const BACK: Record<string, PoseSpec> = {
  "back.seatbelt.top": back("you", "seatbelt"),
  "back.hooks.top": back("you", "hooks"),
  "back.bodytri.top": back("you", "triangle"),
  "back.bottom": back("them", "hooks"),
};
