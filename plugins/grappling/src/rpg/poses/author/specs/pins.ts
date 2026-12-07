import type { FigSpec, FigureKey, FootTarget, HandTarget, PoseSpec } from "../solve.ts";
import { bodyPoint, duo, foot, hand, kneel, on, other, rotFromAxes, straightLegs, supine } from "../kit.ts";

interface Lying {
  lh: HandTarget;
  rh: HandTarget;
  /** "straight": both legs flat on the mat. "bent": knees up, feet planted. */
  legs?: "straight" | "bent";
  bend?: number;
  look?: FigureKey;
  noReach?: boolean;
}

/** A player on their back, head toward -z, pelvis at the origin; the base of every pin. */
function lying(b: FigureKey, o: Lying): FigSpec {
  // Straight legs are authored as joint angles, not IK: an ankle target inside the leg's reach always bends the
  // knee upward, which made every pin's bottom player look like it was in open guard.
  const legs: Pick<FigSpec, "lf" | "rf" | "joints"> = o.legs === "bent"
    ? {
      lf: foot([0.22, 0.09, 0.52], { kneeAt: [0.3, 0.34, 0.18], toe: [0, 1, 0.2], up: [0, 0.2, -1] }),
      rf: foot([-0.22, 0.09, 0.52], { kneeAt: [-0.3, 0.34, 0.18], toe: [0, 1, 0.2], up: [0, 0.2, -1] }),
    }
    : { joints: { l_leg: [0, 7, 0], r_leg: [0, 7, 0], l_knee: 3, r_knee: 3, l_ankle: [0, 0, 0], r_ankle: [0, 0, 0] } };
  return supine(0, 0, 180, {
    bend: [o.bend ?? 3, 0, 0], look: on(o.look ?? b, "head"), lh: o.lh, rh: o.rh,
    ...(o.noReach === false ? {} : { noReach: true }),
    ...legs,
  });
}

/**
 * Side control, a T. B (bottom) is flat on its back with both legs on the mat. A (top) kneels at B's right side (+x),
 * facing across the body (-x): chest across the chest, near arm under the neck, far arm under the far armpit, one knee
 * by the hip and one by the shoulder. With `kimura` the hands make a figure four on B's far wrist instead.
 */
function side(a: FigureKey, kimura = false): PoseSpec {
  const b = other(a);
  const top: FigSpec = {
    hips: [0.32, 0.3, -0.04], rot: [0, -90, 0], torso: [52, -8, 0], chest: [24, -4, 0], noReach: true,
    look: on(b, "head"),
    // Facing -x: the figure's right side is toward B's head (-z), the left toward the hips (+z).
    rh: hand(kimura ? bodyPoint(b, "r_wrist", 0, [0, 0, 0]) : bodyPoint(b, "neck", 0.2, [0, 0, 0]), [-0.2, -0.5, -0.7]),
    lh: hand(kimura ? bodyPoint(b, "r_wrist", 0, [0.06, 0, 0]) : bodyPoint(b, "r_arm", 0.3, [0, 0, 0]), [0.2, -0.5, 0.4]),
    lf: foot([0.7, 0.09, -0.36], { kneeAt: [0.3, 0.08, -0.44], toe: [1, 0, 0], up: [0, -1, 0] }),
    rf: foot([0.76, 0.09, 0.42], { kneeAt: [0.43, 0.08, 0.34], toe: [1, 0, 0], up: [0, -1, 0] }),
  };
  const bottom = lying(a, {
    lh: hand(bodyPoint(a, "neck", 0.2, [0.04, 0, 0]), [0.6, -1, 0]),
    rh: kimura ? hand([-0.28, 0.18, -0.62], [-0.3, -1, 0]) : hand(bodyPoint(a, "r_arm", 0.25, [0, 0, 0]), [-0.6, -1, 0]),
  });
  return duo(a, top, bottom, {
    order: [`${b}.lh`, `${b}.rh`, `${a}.rf`, `${a}.lf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
    camera: { az: 90, el: 62, dist: 3.0, target: [0.05, 0.3, -0.18] },
  });
}

/**
 * Mount. A straddles B (on its back), both facing the same way (-z, head to head). `kind`:
 * normal (hips on the belly, knees by the ribs), high (hips on the chest, knees in the armpits),
 * low (sitting on the thighs, feet hooked inside B's legs), smount (one knee by the head, the other foot by the hip,
 * B's arm isolated), technical (B on the side, A's knee by the head and the other leg posted).
 */
function mount(a: FigureKey, kind: "normal" | "high" | "low" | "smount" | "technical"): PoseSpec {
  const b = other(a);
  let top: FigSpec;
  let bottom: FigSpec;
  if (kind === "normal" || kind === "high") {
    const high = kind === "high";
    top = {
      hips: [0, high ? 0.36 : 0.34, high ? -0.26 : -0.02], rot: [0, 180, 0],
      torso: [high ? 12 : 20, 0, 0], chest: [high ? 6 : 10, 0, 0], noReach: true, look: on(b, "head"),
      lh: hand(high ? on(b, "l_wrist", [0, 0.1, 0]) : bodyPoint(b, "chest", 0.35, [0.12, 0, 0.1], "chest"), [0.7, 0.2, 0.1]),
      rh: hand(high ? on(b, "r_wrist", [0, 0.1, 0]) : bodyPoint(b, "chest", 0.35, [-0.12, 0, 0.1], "chest"), [-0.7, 0.2, 0.1]),
      lf: foot([-0.28, 0.09, high ? 0.08 : 0.36], { kneeAt: [-0.27, 0.08, high ? -0.32 : -0.12], toe: [0, -0.2, 1], up: [0, -1, 0] }),
      rf: foot([0.28, 0.09, high ? 0.08 : 0.36], { kneeAt: [0.27, 0.08, high ? -0.32 : -0.12], toe: [0, -0.2, 1], up: [0, -1, 0] }),
    };
    bottom = lying(a, {
      legs: high ? "straight" : "bent",
      lh: hand(high ? [0.18, 0.46, -0.56] : on(a, "pelvis", [0.2, 0.0, 0.02]), [0.6, -1, 0]),
      rh: hand(high ? [-0.18, 0.46, -0.56] : on(a, "pelvis", [-0.2, 0.0, 0.02]), [-0.6, -1, 0]),
    });
  } else if (kind === "low") {
    top = {
      hips: [0, 0.3, 0.3], rot: [0, 180, 0], torso: [16, 0, 0], chest: [8, 0, 0], noReach: true, look: on(b, "head"),
      lh: hand(bodyPoint(b, "chest", 0.4, [0.14, 0.04, 0.1], "chest"), [0.7, 0.3, -0.2]),
      rh: hand(bodyPoint(b, "chest", 0.4, [-0.14, 0.04, 0.1], "chest"), [-0.7, 0.3, -0.2]),
      // Feet hooked inside B's thighs, knees wide on the mat.
      lf: foot([0.16, 0.14, 0.48], { kneeAt: [0.38, 0.08, 0.28], toe: [0, 0.4, 1], up: [1, 0, 0] }),
      rf: foot([-0.16, 0.14, 0.48], { kneeAt: [-0.38, 0.08, 0.28], toe: [0, 0.4, 1], up: [-1, 0, 0] }),
    };
    bottom = lying(a, {
      legs: "bent",
      lh: hand(on(a, "torso", [0.16, 0.0, 0.1]), [0.6, -1, 0]),
      rh: hand(on(a, "torso", [-0.16, 0.0, 0.1]), [-0.6, -1, 0]),
    });
  } else {
    // B is turned onto its right side, head toward -z, knees drawn up. A rides the head side.
    bottom = {
      hips: [0, 0.14, 0], rot: rotFromAxes([0, 0, -1], [-1, 0, 0]), bend: [12, 0, 0], look: on(a, "head"),
      lh: hand([0.06, 0.28, -0.28], [0.2, 0.3, -0.2]),
      rh: hand([-0.2, 0.26, -0.32], [-0.2, 0.3, -0.2]),
      lf: foot([0.05, 0.16, 0.42], { kneeAt: [0.05, 0.3, 0.16], toe: [0, 0.4, 1], up: [0, 1, 0] }),
      rf: foot([-0.16, 0.18, 0.38], { kneeAt: [-0.18, 0.3, 0.12], toe: [0, 0.4, 1], up: [0, 1, 0] }),
    };
    if (kind === "smount") {
      top = {
        hips: [0.02, 0.38, -0.3], rot: [0, 180, 0], torso: [22, 0, 0], chest: [10, 0, 0], noReach: true,
        look: on(b, "head"),
        lh: hand(on(b, "r_wrist", [0, -0.04, 0]), [0.6, 0.4, 0.3]),
        rh: hand(on(b, "r_wrist", [0, -0.12, 0]), [-0.5, 0.4, 0.3]),
        lf: foot([0.4, 0.09, 0.06], { kneeAt: [0.2, 0.3, 0.02], toe: [0, 0, 1], up: [0, 1, 0] }),
        rf: foot([-0.16, 0.09, -0.6], { kneeAt: [-0.2, 0.1, -0.5], toe: [0, -0.4, 1], up: [0, -1, 0] }),
      };
    } else {
      top = {
        hips: [0.08, 0.38, -0.2], rot: [0, 180, 0], torso: [28, 0, 0], chest: [12, 0, 0], noReach: true,
        look: on(b, "head"),
        lh: hand(bodyPoint(b, "neck", 0.15, [0.02, 0, -0.06]), [0.6, 0.4, 0.3]),
        rh: hand(bodyPoint(b, "r_arm", 0.3, [0, 0, 0]), [-0.6, 0.4, 0.3]),
        lf: foot([0.42, 0.09, 0.02], { kneeAt: [0.24, 0.3, 0.0], toe: [0, 0, 1], up: [0, 1, 0] }),
        rf: foot([-0.1, 0.09, -0.56], { kneeAt: [-0.16, 0.1, -0.48], toe: [0, -0.4, 1], up: [0, -1, 0] }),
      };
    }
    return duo(a, top, bottom, {
      order: [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
      camera: { az: 120, el: 40, dist: 2.8, target: [0, 0.3, -0.2] },
    });
  }
  return duo(a, top, bottom, { camera: { az: 75, el: 38, dist: kind === "high" ? 2.9 : 3.0, target: [0, 0.35, 0.02] } });
}

/**
 * Scarf holds. A sits at B's right side (+x), hip against B's ribs, legs spread (near leg forward, far leg back).
 * kesa: faces B's head, arm around B's neck, B's near arm trapped under A's armpit. ushiro: faces B's feet. kuzure:
 * the arm goes under B's far armpit instead of around the neck and the other hand posts.
 */
function kesa(a: FigureKey, kind: "kesa" | "ushiro" | "kuzure"): PoseSpec {
  const b = other(a);
  const ushiro = kind === "ushiro";
  const top: FigSpec = {
    hips: [0.34, 0.24, -0.06], rot: [0, ushiro ? 0 : 180, 0],
    // The lean is mostly SIDEWAYS over the chest, not forward along the opponent: that is what makes it a pin at
    // the side instead of lying on top of the opponent.
    torso: [12, ushiro ? -40 : 40, 0], chest: [8, ushiro ? -18 : 18, 0], noReach: true,
    look: on(b, ushiro ? "pelvis" : "head"),
    rh: kind === "kuzure" ? hand(bodyPoint(b, "r_arm", 0.3, [0, 0, 0]), [-0.4, -0.4, 0.2])
      : hand(bodyPoint(b, ushiro ? "chest" : "neck", 0.2, [-0.06, 0, 0.04]), [-0.4, -0.4, 0.2]),
    lh: kind === "kuzure" ? hand([0.28, 0.05, 0.06], [0.4, 1, 0.2])
      : hand(bodyPoint(b, "l_arm", 0.25, [0, 0, 0]), [0.3, -0.4, 0.2]),
    // Near leg extended forward with the foot posted, far leg tucked with the shin on the mat.
    lf: foot([0.48, 0.1, ushiro ? 0.68 : -0.68], { kneeAt: [0.45, 0.28, ushiro ? 0.38 : -0.38], toe: [0, 0, ushiro ? 1 : -1], up: [0, -1, 0] }),
    rf: foot([0.52, 0.1, ushiro ? -0.56 : 0.56], { kneeAt: [0.46, 0.13, ushiro ? -0.18 : 0.18], toe: [0, 0, ushiro ? -1 : 1], up: [0, -1, 0] }),
  };
  const bottom = lying(a, {
    lh: hand(bodyPoint(a, ushiro ? "r_arm" : "l_arm", 0.2, [0, 0, 0]), [0.8, -0.5, 0]),
    rh: hand(bodyPoint(a, "pelvis", 0, [-0.2, 0.0, 0.02]), [-0.6, -1, 0.2]),
  });
  return duo(a, top, bottom, {
    order: [`${b}.lh`, `${b}.rh`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
    camera: { az: 92, el: 54, dist: 2.7, target: [0.1, 0.3, -0.1] },
  });
}

/** Knee on belly. A stands at B's right side facing across (-x), right knee/shin across B's stomach, left foot posted wide. */
function kob(a: FigureKey): PoseSpec {
  const b = other(a);
  const top: FigSpec = {
    hips: [0.34, 0.4, -0.02], rot: [0, -90, 0], torso: [26, -8, 0], chest: [12, -4, 0], noReach: true,
    look: on(b, "head"),
    lh: hand(bodyPoint(b, "neck", 0.2, [0, 0, 0]), [0, 0.5, 0.8]),
    rh: hand(bodyPoint(b, "pelvis", 0, [-0.16, 0, 0.06]), [0.4, 0.5, -0.6]),
    // Right knee on the belly, shin angled down across it; left foot posted wide.
    rf: foot([0.16, 0.09, 0.06], { kneeAt: [-0.02, 0.28, -0.12], toe: [-0.4, -0.4, 1], up: [0, -1, 0] }),
    lf: foot([0.66, 0.09, 0.16], { kneeAt: [0.6, 0.32, 0.12], toe: [0.4, 0, 1], up: [0, 1, 0] }),
  };
  const bottom = lying(a, {
    lh: hand(bodyPoint(a, "r_knee", 0.2, [0, 0, 0]), [0.6, -1, 0]),
    rh: hand(bodyPoint(a, "r_ankle", 0, [0, 0, 0]), [-0.6, -1, 0]),
  });
  return duo(a, top, bottom, {
    order: [`${b}.lh`, `${b}.rh`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
    camera: { az: 125, el: 45, dist: 2.8, target: [0.05, 0.35, -0.15] },
  });
}

/**
 * North-south. A lies chest down along B, head to hips: A's head toward B's hips (+z), A's hips beyond B's head (-z),
 * A's knees wide on the mat by B's head. A hugs B's waist; B pushes on A's hips.
 */
function northSouth(a: FigureKey): PoseSpec {
  const b = other(a);
  const top: FigSpec = {
    hips: [0, 0.3, -0.48], rot: [90, 0, 0], torso: [6, 0, 0], chest: [4, 0, 0], noReach: true, look: on(b, "pelvis"),
    lh: hand(bodyPoint(b, "pelvis", 0, [0.14, 0, 0.06]), [0.6, -0.4, 0.2]),
    rh: hand(bodyPoint(b, "pelvis", 0, [-0.14, 0, 0.06]), [-0.6, -0.4, 0.2]),
    lf: foot([0.5, 0.09, -0.86], { kneeAt: [0.46, 0.09, -0.5], toe: [0, 0, -1], up: [0, -1, 0] }),
    rf: foot([-0.5, 0.09, -0.86], { kneeAt: [-0.46, 0.09, -0.5], toe: [0, 0, -1], up: [0, -1, 0] }),
  };
  const bottom = lying(a, {
    lh: hand([0.16, 0.3, -0.42], [0.6, -1, 0.3]),
    rh: hand([-0.16, 0.3, -0.42], [-0.6, -1, 0.3]),
  });
  return duo(a, top, bottom, {
    order: [`${b}.lh`, `${b}.rh`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
    camera: { az: 118, el: 55, dist: 2.9, target: [0, 0.3, -0.25] },
  });
}

export const PINS: Record<string, PoseSpec> = {
  "side.top": side("you"),
  "side.bottom": side("them"),
  "side.kimura.top": side("you", true),
  "kesa.top": kesa("you", "kesa"),
  "kesa.bottom": kesa("them", "kesa"),
  "kob.top": kob("you"),
  "kob.bottom": kob("them"),
  "ns.top": northSouth("you"),
  "ns.bottom": northSouth("them"),
  "mount.top": mount("you", "normal"),
  "mount.bottom": mount("them", "normal"),
  "mount.high.top": mount("you", "high"),
};

export const PINS_EXTRA: Record<string, PoseSpec> = {
  "ushiro-kesa.top": kesa("you", "ushiro"),
  "ushiro-kesa.bottom": kesa("them", "ushiro"),
  "kuzure-kesa.top": kesa("you", "kuzure"),
  "kuzure-kesa.bottom": kesa("them", "kuzure"),
  "mount.smount.top": mount("you", "smount"),
  "mount.technical.top": mount("you", "technical"),
  "mount.low.top": mount("you", "low"),
};
void kneel;
