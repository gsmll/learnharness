import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { bodyPoint, duo, flat, foot, hand, kneel, on, other, rotFromAxes, stand, supine } from "../kit.ts";

/** Single leg: you drive in on one knee with their right leg lifted in both arms, head inside; they post on you. */
const singleLeg: PoseSpec = {
  you: {
    hips: [0.02, 0.5, -0.3], rot: [0, 0, 0], bend: [48, 0, 0], head: [-18, 0, 0],
    lh: hand(on("them", "r_knee", [0, -0.12, 0]), [1, 0.2, -0.4]),
    rh: hand(on("them", "r_knee", [0, -0.2, -0.04]), [-1, 0.2, -0.4]),
    lf: flat(0.12, -0.05, 0, [0.2, 1, 0.3]),
    rf: foot([-0.05, 0.1, -0.82], { toe: [0, -0.6, -1], up: [0, -1, 0], knee: [0, -1, 1] }),
  },
  them: stand(0, 0.5, 180, {
    bend: [30, 0, 0], look: on("you", "head"),
    lh: hand(on("you", "head", [0.0, 0.1, 0]), [0.8, 0.4, 0.4]),
    rh: hand(on("you", "neck", [-0.05, 0.05, -0.05]), [-0.8, 0.4, 0.4]),
    lf: flat(-0.2, 0.7, 180), rf: foot([0.16, 0.5, -0.02], { knee: [0.5, 1, 0] }),
  }, 0.2),
};

/** Half guard variants: "shield" (knee shield frame), "deep" (A under B's hips holding the trapped leg). */
function halfVariant(a: FigureKey, kind: "shield" | "deep"): PoseSpec {
  const b = other(a);
  if (kind === "shield") {
    const bottom = supine(0, 0, 180, {
      bend: [14, 0, 12], noReach: true, look: on(b, "head"),
      lh: hand(bodyPoint(b, "neck", 0.15, [0.02, 0, 0.06]), [1, -0.5, 0]),
      rh: hand(bodyPoint(b, "l_arm", 0.3, [0, 0, 0.05]), [-1, -0.5, 0]),
      // Left shin across the top player's chest: knee high, foot planted by his near hip.
      lf: foot([0.32, 0.1, 0.06], { kneeAt: [0.02, 0.42, 0.22], toe: [0.3, 0.2, 1], up: [0, 1, 0] }),
      rf: foot([-0.14, 0.28, 0.38], { kneeAt: [-0.26, 0.2, 0.18], toe: [-0.4, 0.2, 1], up: [0, 1, 0] }),
    });
    const top = kneel(0, 0.36, 180, {
      bend: [58, 0, 0], noReach: true, look: on(a, "head"),
      lh: hand(on(a, "head", [0, 0.05, 0]), [0.5, 0.4, 0.2]),
      rh: hand(on(a, "l_arm", [0, 0, 0]), [-0.5, 0.4, 0.2]),
    }, { width: 0.4, hipsY: 0.42 });
    return duo(a, bottom, top, {
      camera: { az: 108, el: 36, dist: 2.7, target: [0, 0.3, 0.2] },
      order: [`${b}.rf`, `${b}.lf`, `${a}.lf`, `${a}.rf`, `${b}.rh`, `${b}.lh`, `${a}.lh`, `${a}.rh`],
    });
  }
  const bottom: FigSpec = {
    hips: [-0.12, 0.12, 0.32], rot: rotFromAxes([0, 0, -1], [1, 0, 0]), bend: [14, 0, 0], noReach: true,
    look: on(b, "pelvis"),
    // Head buried under the top player's hips, both arms hugging the trapped right thigh.
    lh: hand(bodyPoint(b, "r_leg", 0.45, [0, 0, 0.08]), [0.4, -0.5, 0.2]),
    rh: hand(bodyPoint(b, "r_leg", 0.6, [0, 0, 0.06]), [-0.3, -0.5, 0.2]),
    lf: foot([0.12, 0.22, 0.08], { kneeAt: [0.3, 0.2, 0.22], toe: [0.3, 0.2, 1], up: [0, 1, 0] }),
    rf: foot([-0.2, 0.2, 0.12], { kneeAt: [-0.3, 0.18, 0.28], toe: [-0.3, 0.2, 1], up: [0, 1, 0] }),
  };
  const top: FigSpec = {
    hips: [0, 0.46, 0.04], rot: [0, 180, 0], torso: [40, 0, 0], chest: [16, 0, 0], noReach: true,
    look: [0, 0.2, -1],
    lh: hand([0.16, 0.12, 0.32], [0.5, 0.5, 0.3]),
    rh: hand([-0.16, 0.12, 0.28], [-0.5, 0.5, 0.3]),
    // Trapped right leg lifted forward over the bottom player; left knee on the mat wide.
    rf: foot([0.06, 0.14, 0.52], { kneeAt: [0.12, 0.34, 0.3], toe: [0, -0.2, 1], up: [0, -1, 0] }),
    lf: foot([-0.46, 0.09, 0.4], { kneeAt: [-0.35, 0.08, 0.16], toe: [0, 0.3, 1], up: [0, -1, 0] }),
  };
  return duo(a, bottom, top, {
    camera: { az: 92, el: 56, dist: 2.2, target: [0, 0.2, 0.15] },
    order: [`${b}.rf`, `${b}.lf`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
  });
}

/**
 * Passing platforms. A = passer, B = the guard player on the back (head toward -z, pelvis at the origin).
 * hq: A's right knee down between B's legs, left foot posted outside, hands on B's knees.
 * kneeslice: A's left knee across B's near thigh, crossface and underhook, right foot posted wide.
 * overunder: A low with B's legs draped over one shoulder, one arm under and one over.
 * legdrag: B's legs dragged together to B's left (+x) and pinned against A's hip.
 * stack: B's hips lifted, legs folded over B's own head, A on top driving B's knees down.
 */
function pass(a: FigureKey, kind: "hq" | "kneeslice" | "overunder" | "legdrag" | "stack"): PoseSpec {
  const b = other(a);
  const framing = { lh: hand(on(b, "pelvis", [0.3, -0.02, 0.06]), [0.6, -1, 0]), rh: hand(on(b, "pelvis", [-0.3, -0.02, 0.06]), [-0.6, -1, 0]) };
  let top: FigSpec;
  let bottom: FigSpec;
  if (kind === "hq") {
    top = kneel(-0.12, 0.46, 180, {
      look: on(b, "head"),
      lh: hand(on(b, "r_knee", [0, 0, 0.02]), [-0.7, 0.3, 0.3]), rh: hand(on(b, "l_knee", [0, 0, 0.02]), [0.7, 0.3, 0.3]),
    }, { width: 0.24, lean: 22, hipsY: 0.56, lf: flat(-0.42, 0.3, 180, [-0.3, 0.4, -1]) });
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [12, 0, 0], look: on(a, "head"), ...framing,
      lf: foot(on(a, "pelvis", [-0.17, -0.02, 0.12]), { knee: [0.6, 1, -0.4] }),
      rf: flat(-0.28, 0.5, 0, [-0.5, 1, 0]),
    });
  } else if (kind === "kneeslice") {
    top = {
      hips: [0.2, 0.42, 0.32], rot: [0, 180, 0], torso: [38, 0, 0], chest: [16, 0, 0], noReach: true,
      look: on(b, "head"),
      rh: hand(bodyPoint(b, "neck", 0.2, [0, 0, 0]), [0.6, 0.4, 0.2]),
      lh: hand(bodyPoint(b, "l_arm", 0.3, [0, 0, 0]), [-0.5, 0.4, 0.2]),
      // Left knee crosses orange's right thigh; the shin lies across it, foot on the far side.
      lf: foot([-0.34, 0.09, 0.6], { kneeAt: [-0.1, 0.12, 0.45], toe: [0, 0, 1], up: [0, -1, 0] }),
      rf: foot([0.5, 0.09, 0.18], { kneeAt: [0.42, 0.3, 0.14], toe: [0, 0, 1], up: [0, 1, 0] }),
    };
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [8, 0, 14], look: on(a, "head"),
      lh: hand([0.2, 0.2, -0.2], [0.5, -1, 0]), rh: hand([-0.1, 0.2, -0.1], [-0.5, -1, 0]),
      lf: foot([0.22, 0.09, 0.55], { kneeAt: [0.32, 0.24, 0.3], toe: [0, 1, 0], up: [0, 0, -1] }),
      rf: foot([-0.12, 0.09, 0.62], { kneeAt: [-0.2, 0.2, 0.4], toe: [0, 1, 0], up: [0, 0, -1] }),
    });
  } else if (kind === "overunder") {
    top = kneel(0.22, 0.46, 180, {
      look: on(b, "pelvis"), head: [-10, 0, 0],
      lh: hand(on(b, "l_knee", [0, -0.08, 0]), [0.7, 0.3, 0.3]), rh: hand(on(b, "r_leg", [0, -0.3, 0.08]), [-0.7, 0.3, 0.3]),
    }, { width: 0.5, lean: 66, hipsY: 0.46 });
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [8, 0, 15], look: on(a, "head"), ...framing,
      lf: foot([0.34, 0.62, 0.18], { knee: [0.4, 1, -0.6] }), rf: foot([0.2, 0.66, 0.3], { knee: [0.2, 1, -0.6] }),
    });
  } else if (kind === "legdrag") {
    top = kneel(0.55, 0.15, -90, {
      bend: [34, 0, 0], noReach: true, look: on(b, "head"),
      lh: hand(bodyPoint(b, "r_leg", 0.4, [0, 0, 0]), [0.2, 0.8, 0.3]),
      rh: hand(bodyPoint(b, "pelvis", 0.1, [0.0, 0.0, 0.08]), [0.2, 0.8, -0.3]),
    }, { width: 0.4, lean: 34, hipsY: 0.4 });
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [8, 0, 0], look: on(a, "head"), ...framing,
      // Both legs together on the mat, dragged to blue's side (+x) against his hip.
      lf: foot([0.52, 0.13, 0.55], { kneeAt: [0.3, 0.16, 0.32], toe: [0, 0, 1], up: [0, 1, 0] }),
      rf: foot([0.46, 0.13, 0.32], { kneeAt: [0.26, 0.16, 0.2], toe: [0, 0, 1], up: [0, 1, 0] }),
    });
  } else {
    top = kneel(0, 0.38, 180, {
      look: on(b, "head"),
      lh: hand(on(b, "l_knee", [0, 0, 0.0]), [0.7, 0.3, 0.3]), rh: hand(on(b, "r_knee", [0, 0, 0.0]), [-0.7, 0.3, 0.3]),
    }, { width: 0.4, lean: 42, hipsY: 0.55 });
    bottom = supine(0, 0, 180, { noReach: true,
      hips: [0, 0.5, -0.1], rot: [-130, 0, 0], bend: [20, 0, 0], neck: [20, 0, 0], look: on(a, "head"),
      lh: hand(on(b, "pelvis", [0.2, 0.0, -0.1]), [0.5, -1, 0]), rh: hand(on(b, "pelvis", [-0.2, 0.0, -0.1]), [-0.5, -1, 0]),
      joints: { l_leg: [125, 8, 0], r_leg: [125, 8, 0], l_knee: 135, r_knee: 135, l_ankle: [25, 0, 0], r_ankle: [25, 0, 0] },
    });
  }
  const order = [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${b}.lh`, `${b}.rh`, `${a}.lh`, `${a}.rh`];
  return duo(a, top, bottom, { order, camera: { az: kind === "legdrag" ? 60 : 75, el: 22, dist: 3.1, target: [0.1, 0.35, 0.1] } });
}

export const MORE: Record<string, PoseSpec> = {
  "stand.single-leg": singleLeg,
  "halfg.kneeshield.bottom": halfVariant("you", "shield"),
  "halfg.deep.bottom": halfVariant("you", "deep"),
  "pass.hq.top": pass("you", "hq"),
  "pass.kneeslice.top": pass("you", "kneeslice"),
  "pass.overunder.top": pass("you", "overunder"),
  "pass.legdrag.top": pass("you", "legdrag"),
  "pass.stack.top": pass("you", "stack"),
};
void supine;
