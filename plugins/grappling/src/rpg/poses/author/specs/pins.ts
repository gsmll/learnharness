import type { FigSpec, FigureKey, FootTarget, HandTarget, PoseSpec } from "../solve.ts";
import { duo, flat, foot, hand, kneel, on, other, rotFromAxes, straightLegs, supine } from "../kit.ts";

interface Lying { lh: HandTarget; rh: HandTarget; legs?: "bent" | "straight"; bend?: number; look?: FigureKey; noReach?: boolean }

/** The player on their back, head toward -z, pelvis at the origin; the base of every pin. Knees up with feet flat, or legs flat. */
function lying(b: FigureKey, o: Lying): FigSpec {
  const legs = o.legs === "straight"
    ? straightLegs(0, 0)
    : { lf: flat(0.2, 0.55, 0, [0.3, 1, 0]) as FootTarget, rf: flat(-0.2, 0.55, 0, [-0.3, 1, 0]) as FootTarget };
  return supine(0, 0, 180, { bend: [o.bend ?? 6, 0, 0], look: on(o.look ?? b, "head"), lh: o.lh, rh: o.rh, ...(o.noReach ? { noReach: true } : {}), ...legs });
}

/**
 * Side control, a T. B (bottom) is flat on the back. A (top) kneels at B's near side (+x) facing B, chest across B's chest with
 * both knees on the mat, one by B's hip and one by B's shoulder. A's near-head arm goes under B's neck (crossface side), the other
 * under B's far armpit; with `kimura` the hands make a figure-four on B's far wrist instead.
 */
function side(a: FigureKey, kimura = false): PoseSpec {
  const b = other(a);
  const top = kneel(0.42, -0.3, -90, {
    look: on(b, "head"),
    rh: hand(kimura ? on(b, "r_wrist", [0, -0.06, 0]) : on(b, "neck", [0, 0, -0.1]), [0.2, 1, -0.5]),
    lh: hand(kimura ? on(b, "r_wrist", [0, 0.02, 0]) : on(b, "r_arm", [0, 0, -0.1]), [0.3, 1, 0.5]),
  }, { width: 0.5, lean: 72, hipsY: 0.44 });
  const bottom = lying(a, {
    lh: hand(on(a, "neck", [0, 0.02, 0.02]), [0.6, -1, 0]),
    rh: kimura ? hand([-0.32, 0.15, -0.66], [-0.3, -1, 0]) : hand(on(a, "r_arm", [0, 0.0, 0.02]), [-0.6, -1, 0]),
  });
  return duo(a, top, bottom, kimura ? { order: [`${b}.rh`, `${a}.lh`, `${a}.rh`, `${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${b}.lh`] } : {});
}

/**
 * Mount. A straddles B (on the back). `kind`: normal (hips on the belly, knees by the ribs), high (knees in the armpits),
 * low (sitting on the thighs, feet hooked inside B's legs: a grapevine), smount (one knee by the head, the other foot planted
 * by the hip, B's arm isolated), technical (B turned on the side, A's knee by the head and the other leg posted).
 */
function mount(a: FigureKey, kind: "normal" | "high" | "low" | "smount" | "technical"): PoseSpec {
  const b = other(a);
  const belly = on(b, "chest", [0.12, 0.06, 0.12]);
  const bellyR = on(b, "chest", [-0.12, 0.06, 0.12]);
  let top: FigSpec;
  let bottom: FigSpec;
  if (kind === "normal" || kind === "high") {
    const high = kind === "high";
    top = kneel(0, high ? -0.4 : -0.1, 180, { look: on(b, "head"), lh: hand(belly, [0.7, 0.3, 0.2]), rh: hand(bellyR, [-0.7, 0.3, 0.2]) },
      { width: high ? 0.4 : 0.5, lean: high ? 28 : 22, hipsY: high ? 0.36 : 0.33 });
    bottom = lying(a, { lh: hand(on(a, "pelvis", [0.2, 0.0, 0.02]), [0.6, -1, 0]), rh: hand(on(a, "pelvis", [-0.2, 0.0, 0.02]), [-0.6, -1, 0]) });
  } else if (kind === "low") {
    top = kneel(0, 0.2, 180, {
      look: on(b, "head"),
      lh: hand(on(b, "chest", [0.2, 0.05, 0.1]), [0.8, 0.3, -0.2]), rh: hand(on(b, "chest", [-0.2, 0.05, 0.1]), [-0.8, 0.3, -0.2]),
    }, { width: 0.5, lean: 28, hipsY: 0.32,
      lf: foot([0.1, 0.1, 0.58], { toe: [0, 0.2, 1], up: [1, 0, 0], knee: [0.5, 1, -0.5] }),
      rf: foot([-0.1, 0.1, 0.58], { toe: [0, 0.2, 1], up: [-1, 0, 0], knee: [-0.5, 1, -0.5] }) });
    bottom = lying(a, { legs: "straight", noReach: true, lh: hand(on(a, "torso", [0.16, 0.0, 0.1]), [0.6, -1, 0]), rh: hand(on(a, "torso", [-0.16, 0.0, 0.1]), [-0.6, -1, 0]) });
  } else if (kind === "smount") {
    top = {
      hips: [0.02, 0.4, -0.3], rot: [0, 180, 0], bend: [28, -10, 0], look: on(b, "head"),
      lh: hand(on(b, "r_wrist", [0, -0.05, 0]), [0.6, 0.5, 0.3]), rh: hand(on(b, "r_wrist", [0, -0.12, 0]), [-0.5, 0.5, 0.3]),
      lf: flat(0.34, 0.02, 180, [0.4, 1, -0.6]),
      rf: foot([-0.27, 0.07, -0.12], { toe: [0, -0.6, 1], up: [0, -1, 0], knee: [0, -1, -1] }),
    };
    bottom = lying(a, { lh: hand(on(a, "pelvis", [0.2, 0.0, 0.02]), [0.6, -1, 0]), rh: hand(on(a, "chest", [0.0, 0.05, 0.1]), [-1, -0.5, 0]) });
  } else {
    top = {
      hips: [0.12, 0.4, -0.2], rot: [0, 180, 0], bend: [38, 0, 0], look: on(b, "head"),
      lh: hand(on(b, "chest", [0.1, 0.1, 0.1]), [0.6, 0.4, 0.2]), rh: hand(on(b, "neck", [0.02, 0.0, -0.08]), [-0.4, 0.6, 0.3]),
      lf: flat(0.34, -0.08, 180, [0.4, 1, -0.6]),
      rf: foot([0.1, 0.07, 0.12], { toe: [0, -0.6, 1], up: [0, -1, 0], knee: [0, -1, -1] }),
    };
    // B rolled onto the right side, chest toward -x, knees drawn up toward A.
    bottom = {
      hips: [0, 0.14, 0], rot: rotFromAxes([0, 0, -1], [-1, 0, 0]), bend: [14, 0, 0], look: on(a, "head"),
      lh: hand(on(a, "pelvis", [0.2, 0.0, 0.1]), [0.5, 0.5, 0]), rh: hand(on(a, "r_wrist", [0, 0, 0]), [-0.5, 0.5, 0]),
      lf: foot([-0.15, 0.12, 0.5], { knee: [-1, 0.4, -0.3], toe: [-0.3, 0, 1] }), rf: foot([-0.2, 0.2, 0.42], { knee: [-1, 0.5, -0.3], toe: [-0.3, 0, 1] }),
    };
    return duo(a, top, bottom, { order: [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`] });
  }
  return duo(a, top, bottom);
}

/**
 * Scarf holds. A sits on the mat at B's near side (+x), hip against B's ribs, legs spread wide (near leg forward, far leg back).
 * kesa: faces B's head, arm around B's neck, B's near arm trapped under A's armpit. ushiro: faces B's feet. kuzure: the arm goes
 * under B's far armpit instead of around the neck and the other hand posts.
 */
function kesa(a: FigureKey, kind: "kesa" | "ushiro" | "kuzure"): PoseSpec {
  const b = other(a);
  const ushiro = kind === "ushiro";
  const yaw = ushiro ? 0 : 180;
  const sgn = ushiro ? -1 : 1;
  const top: FigSpec = {
    hips: [0.33, 0.13, ushiro ? -0.18 : -0.36], rot: [0, yaw, 0], bend: [16, sgn * 38, 0], look: on(b, ushiro ? "pelvis" : "head"),
    rh: kind === "kuzure" ? hand([0.64, 0.07, -0.5], [0.6, 0.6, 0.2], [0, 0, -1]) : hand(kind === "kesa" ? on(b, "neck", [-0.07, -0.02, -0.02]) : on(b, "chest", [-0.12, 0.1, 0.1]), [0.5, 0.6, 0.3]),
    lh: kind === "kuzure" ? hand(on(b, "r_arm", [0, -0.04, -0.12]), [-0.2, 1, -0.4]) : hand(on(b, "l_arm", [0, -0.12, 0]), [-0.4, 0.6, 0.3]),
    lf: foot(ushiro ? [0.68, 0.09, 0.2] : [0.68, 0.09, -0.62], { knee: [0.4, 1, 0] }),
    rf: foot(ushiro ? [0.66, 0.09, -0.36] : [0.68, 0.09, -0.12], { knee: [0.4, 1, 0] }),
  };
  const bottom = lying(a, {
    legs: "straight",
    lh: hand(on(a, ushiro ? "r_arm" : "l_arm", [0, 0, 0]), [1, -0.5, 0]),
    rh: hand(on(a, "pelvis", [0.2, 0.0, 0.02]), [-0.6, -1, 0.2]),
  });
  return duo(a, top, bottom, { order: [`${b}.lh`, `${b}.rh`, `${b}.lf`, `${b}.rf`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`] });
}

/** Knee on belly. A stands at B's side facing B, right knee across B's stomach, left foot posted wide, hands on collar and far hip. */
function kob(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    {
      hips: [0.3, 0.62, -0.08], rot: [0, -90, 0], bend: [18, 0, 0], look: on(b, "head"),
      lh: hand(on(b, "chest", [0.1, 0.05, 0.1]), [0, 0.6, 0.8]),
      rh: hand(on(b, "r_arm", [0, -0.1, 0]), [0.6, 0.5, -0.4]),
      lf: flat(0.5, -0.38, -90, [-1, 0.2, 0]),
      rf: foot([-0.05, 0.28, 0.18], { knee: [0, -0.2, -1], toe: [0, -1, 0.5] }),
    },
    lying(a, {
      lh: hand(on(a, "r_knee", [0, -0.06, 0.0]), [0.6, -1, 0]),
      rh: hand(on(a, "r_ankle", [0, 0.0, 0.0]), [-0.6, -1, 0]),
    }),
  );
}

/**
 * North-south. A lies chest down on B's chest with the bodies aligned head to hips: A's head toward B's hips, A's hips
 * beyond B's head, A's knees wide on the mat by B's head. A hugs B's waist; B pushes on A's hips.
 */
function northSouth(a: FigureKey): PoseSpec {
  const b = other(a);
  const top: FigSpec = {
    hips: [0, 0.3, -1.12], rot: [90, 0, 0], bend: [-24, 0, 0], neck: [-25, 0, 0], look: on(b, "pelvis"),
    lh: hand(on(b, "torso", [0.15, -0.05, -0.04]), [0.6, 0.6, 0]),
    rh: hand(on(b, "torso", [-0.15, -0.05, -0.04]), [-0.6, 0.6, 0]),
    lf: foot([0.5, 0.08, -1.5], { knee: [1, 0.2, 0.7], toe: [0, -0.5, -1], up: [0, -1, 0] }),
    rf: foot([-0.5, 0.08, -1.5], { knee: [-1, 0.2, 0.7], toe: [0, -0.5, -1], up: [0, -1, 0] }),
  };
  const bottom = lying(a, {
    bend: 4,
    lh: hand(on(a, "pelvis", [0.19, 0.0, 0.0]), [0.6, -1, 0.3]),
    rh: hand(on(a, "pelvis", [-0.19, 0.0, 0.0]), [-0.6, -1, 0.3]),
  });
  return duo(a, top, bottom);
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
