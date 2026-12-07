import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { duo, flat, foot, hand, kneel, on, other, stand, supine } from "../kit.ts";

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
    return duo(a,
      supine(0, 0, 180, {
        bend: [20, 0, 20], look: on(b, "head"),
        lh: hand(on(b, "neck", [0.05, 0, 0.02]), [1, -0.6, 0]), rh: hand(on(b, "l_arm", [0, -0.1, 0.02]), [-1, -0.5, 0]),
        lf: foot(on(b, "chest", [0.2, 0.0, 0.14]), { knee: [0.6, 1, -0.5] }),
        rf: foot(on(b, "r_ankle", [-0.07, 0.04, -0.04]), { knee: [-0.4, 1, 0.2] }),
      }),
      kneel(0, 0.42, 180, {
        bend: [30, 0, 0], look: on(a, "head"),
        lh: hand(on(a, "pelvis", [0.2, 0.0, 0.05]), [1, 0.3, 0.3]), rh: hand(on(a, "head", [0, 0.02, 0.1]), [1, 0.5, 0.2]),
      }, { width: 0.3, hipsY: 0.46, lf: flat(-0.4, 0.3, 180, [-1, 0.3, -0.6]), rf: foot([0.05, 0.08, 0.8], { toe: [0, -0.6, 1], up: [0, -1, 0], knee: [0, -1, -1] }) }),
    );
  }
  return duo(a,
    supine(0, -0.55, 0, {
      bend: [28, 0, 0], look: on(b, "pelvis"),
      lh: hand(on(b, "r_leg", [0, -0.2, 0]), [1, -0.5, 0]), rh: hand(on(b, "r_leg", [0.05, -0.3, 0]), [-1, -0.5, 0]),
      lf: flat(0.2, -1.05, 0, [0.4, 1, 0]), rf: flat(-0.2, -1.05, 0, [-0.4, 1, 0]),
    }),
    kneel(0, 0.05, 180, {
      bend: [35, 0, 0], look: [0, 0, -1.2],
      lh: hand([0.2, 0.07, -0.62], [0.5, 0.5, 0.3], [0, 0, -1]), rh: hand([-0.2, 0.07, -0.62], [-0.5, 0.5, 0.3], [0, 0, -1]),
    }, { width: 0.3, hipsY: 0.5 }),
  );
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
    top = kneel(0.3, 0.4, 180, {
      look: on(b, "head"),
      lh: hand(on(b, "chest", [-0.12, 0.0, -0.1]), [-0.6, 0.6, 0.2]), rh: hand(on(b, "head", [0.02, 0.0, 0.1]), [0.8, 0.5, 0.2]),
    }, { width: 0.3, lean: 58, hipsY: 0.52,
      lf: foot([0.28, 0.16, 0.7], { toe: [0, -0.4, 1], up: [0, -1, 0], knee: [-0.3, -0.2, -1] }),
      rf: flat(0.62, 0.3, 180, [0.4, 1, -0.4]) });
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [10, 0, 20], look: on(a, "head"), ...framing,
      lf: flat(0.2, 0.52, 0, [0.3, 1, 0]), rf: flat(-0.05, 0.62, 0, [-0.3, 1, 0]),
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
    top = kneel(0.56, 0.2, -90, {
      look: on(b, "head"),
      lh: hand(on(b, "pelvis", [0.12, 0.0, 0.1]), [0.3, 0.8, 0.3]), rh: hand(on(b, "r_arm", [0, -0.1, 0.0]), [0.3, 0.8, -0.3]),
    }, { width: 0.4, lean: 38, hipsY: 0.46 });
    bottom = supine(0, 0, 180, { noReach: true,
      bend: [10, 0, 0], look: on(a, "head"), ...framing,
      lf: foot([0.5, 0.14, 0.42], { knee: [0.4, 1, -0.2] }), rf: foot([0.42, 0.22, 0.58], { knee: [0.4, 1, -0.2] }),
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
