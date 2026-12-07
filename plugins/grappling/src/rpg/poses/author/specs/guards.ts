import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { bodyPoint, duo, foot, hand, kneel, on, other, supine } from "../kit.ts";

/** Closed guard. A = guard player on the back (head toward -z), B = kneeling inside the locked legs facing -z. */
function closed(a: FigureKey, mode: "grips" | "posture"): PoseSpec {
  const b = other(a);
  const grips = mode === "grips";
  // The top player's pelvis sits on the guard player's pelvis; his knees are on the mat just forward of it, his feet
  // behind. The guard player's knees ride the sides of his waist, the ankles cross behind his lumbar spine.
  const top = kneel(0, -0.02, 180, {
    bend: [grips ? 28 : 42, 0, 0], noReach: true, look: on(a, "head"),
    rh: hand(bodyPoint(a, "chest", 0.32, [0.12, 0.02, 0.12], "chest"), [-0.6, -0.2, -0.5]),
    lh: hand(bodyPoint(a, "chest", 0.32, [-0.12, 0.02, 0.12], "chest"), [0.6, -0.2, -0.5]),
  }, { width: 0.5, hipsY: 0.5 });
  const guard = supine(0, 0, 180, {
    bend: [grips ? 14 : 24, 0, 0], noReach: true, look: on(b, "head"),
    rh: hand(bodyPoint(b, "l_wrist", 0, [0, -0.02, 0]), [-0.3, -1, 0.1]),
    lh: hand(bodyPoint(b, "r_wrist", 0, [0, -0.02, 0]), [0.3, -1, 0.1]),
    // Ankles cross behind the top player's lumbar spine, clear of his body; knees pinch the waist.
    lf: foot([0.05, 0.44, 0.27], { kneeAt: [0.3, 0.42, -0.04], toe: [0.2, 0.4, 1], up: [0, 1, 0] }),
    rf: foot([-0.05, 0.43, 0.27], { kneeAt: [-0.3, 0.42, -0.04], toe: [-0.2, 0.4, 1], up: [0, 1, 0] }),
  });
  return duo(a, guard, top, {
    camera: { az: 62, el: 34, dist: 2.7, target: [0, 0.4, 0.1] },
    order: [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
  });
}

/**
 * Half guard. A = bottom, on the back turned toward its left, B's right leg trapped between A's thighs.
 * A has the underhook (left arm behind B's shoulder); B has a crossface.
 */
function half(a: FigureKey): PoseSpec {
  const b = other(a);
  const bottom = supine(0, 0, 180, {
    bend: [6, 10, 24], noReach: true, look: on(b, "head"),
    // Left leg hooks over the trapped right thigh; right foot posts on the top player's hip.
    lf: foot([0.04, 0.28, 0.34], { kneeAt: [0.28, 0.3, 0.14], toe: [0.3, 0.2, 1], up: [0, 1, -0.2] }),
    rf: foot([0.12, 0.34, 0.12], { kneeAt: [-0.02, 0.26, 0.04], toe: [0.4, 0.2, 1], up: [0, 1, 0] }),
    lh: hand(bodyPoint(b, "l_arm", 0.4, [0, 0, 0.05]), [0.5, -0.3, 0.2]),
    rh: hand(bodyPoint(b, "neck", 0.2, [0, 0, -0.04]), [-0.5, -0.3, 0.2]),
  });
  const top: FigSpec = {
    hips: [0.02, 0.36, 0.12] as [number, number, number], rot: [0, 180, 0] as [number, number, number],
    torso: [52, 0, 0] as [number, number, number], chest: [18, 0, 0] as [number, number, number],
    noReach: true, look: on(a, "head"),
    // The trapped right knee is lifted between A's thighs, the foot off the mat; the left knee is on the mat wide.
    rf: foot([0.05, 0.14, 0.56], { kneeAt: [0.14, 0.3, 0.38], toe: [0, -0.2, 1], up: [0, -1, 0] }),
    joints: { l_leg: [-12, 26, 0], l_knee: 112, l_ankle: [22, 0, 0] },
    rh: hand(bodyPoint(a, "head", 0, [0.02, 0, -0.08]), [-0.6, -0.3, -0.2]),
    lh: hand(bodyPoint(a, "r_arm", 0.2, [0, 0, 0.06]), [0.4, -0.3, -0.2]),
  };
  return duo(a, bottom, top, {
    camera: { az: 112, el: 36, dist: 2.7, target: [0, 0.3, 0.2] },
    order: [`${b}.rf`, `${b}.lf`, `${a}.lf`, `${a}.rf`, `${b}.rh`, `${b}.lh`, `${a}.lh`, `${a}.rh`],
  });
}

/** Butterfly. A = seated bottom facing +z with hooks inside B's thighs; B kneeling facing -z. */
function butterfly(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    {
      hips: [0, 0.16, 0], rot: [0, 0, 0], bend: [24, 0, 0], noReach: true, look: on(b, "head"),
      lh: hand(bodyPoint(b, "chest", 0.25, [0.17, 0, 0.10]), [1, 0.3, 0]),
      rh: hand(bodyPoint(b, "chest", 0.25, [-0.17, 0, 0.10]), [-1, 0.3, 0]),
      // Both heels hook inside the top player's thighs.
      lf: foot(bodyPoint(b, "l_leg", 0.5, [-0.06, 0, 0.04]), { kneeAt: [0.36, 0.28, 0.24], toe: [0.3, 0.2, 1], up: [0, 1, -0.2] }),
      rf: foot(bodyPoint(b, "r_leg", 0.5, [0.06, 0, 0.04]), { kneeAt: [-0.36, 0.28, 0.24], toe: [-0.3, 0.2, 1], up: [0, 1, -0.2] }),
    },
    kneel(0, 0.56, 180, { look: on(a, "head"), noReach: true,
      lh: hand(bodyPoint(a, "neck", 0.15, [0.08, 0, 0.06]), [1, 0.5, 0.2]),
      rh: hand(bodyPoint(a, "neck", 0.15, [-0.08, 0, 0.06]), [-1, 0.5, 0.2]),
    }, { width: 0.7, lean: 18, hipsY: 0.50 }),
    {
      camera: { az: 105, el: 30, dist: 2.8, target: [0, 0.3, 0.25] },
      order: [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
    },
  );
}

/** Open guard. A = on the back with feet on B's hips and wrist grips; B leans forward with hands on A's chest. */
function open(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    supine(0, 0, 180, {
      bend: [66, 0, 0], noReach: true, look: on(b, "head"),
      lh: hand(bodyPoint(b, "l_wrist", 0, [0, -0.04, 0]), [0.5, -1, 0]),
      rh: hand(bodyPoint(b, "r_wrist", 0, [0, -0.04, 0]), [-0.5, -1, 0]),
      lf: foot([0.16, 0.46, 0.5], { kneeAt: [0.3, 0.34, 0.22], toe: [0, 1, 0], up: [0, 0, -1] }),
      rf: foot([-0.16, 0.46, 0.5], { kneeAt: [-0.3, 0.34, 0.22], toe: [0, 1, 0], up: [0, 0, -1] }),
    }),
    {
      hips: [0, 0.48, 0.52], rot: [0, 180, 0], bend: [34, 0, 0], noReach: true, look: on(a, "head"),
      lh: hand(bodyPoint(a, "l_knee", 0, [0, 0, 0]), [0.5, 0.2, 0.4]),
      rh: hand(bodyPoint(a, "r_knee", 0, [0, 0, 0]), [-0.5, 0.2, 0.4]),
      lf: foot([-0.3, 0.09, 0.92], { kneeAt: [-0.34, 0.34, 0.72], toe: [0, 0, 1], up: [0, 1, 0] }),
      rf: foot([0.3, 0.09, 1.05], { kneeAt: [0.34, 0.34, 0.85], toe: [0, 0, 1], up: [0, 1, 0] }),
    },
    {
      camera: { az: 70, el: 30, dist: 3.0, target: [0, 0.4, 0.3] },
      order: [`${a}.lf`, `${a}.rf`, `${b}.lf`, `${b}.rf`, `${a}.lh`, `${a}.rh`, `${b}.lh`, `${b}.rh`],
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
