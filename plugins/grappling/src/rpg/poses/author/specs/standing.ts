import type { FigSpec, FigureKey, PoseSpec } from "../solve.ts";
import { bodyPoint, duo, flat, foot, hand, kneel, on, other, prone, stand } from "../kit.ts";

const neutral: PoseSpec = {
  you: stand(0, -0.62, 0, {
    bend: [8, 0, 0], look: on("them", "head", [0, 0.1, 0]),
    lh: hand(on("you", "chest", [0.2, 0.2, 0.42]), [0.5, 0, -0.6]),
    rh: hand(on("you", "chest", [-0.16, 0.12, 0.4]), [-0.5, 0, -0.6]),
    lf: flat(0.17, -0.45, 0), rf: flat(-0.17, -0.8, 0),
  }, 0.07),
  them: stand(0, 0.62, 180, {
    bend: [8, 0, 0], look: on("you", "head", [0, 0.1, 0]),
    lh: hand(on("them", "chest", [0.2, 0.2, 0.42]), [0.5, 0, 0.6]),
    rh: hand(on("them", "chest", [-0.16, 0.12, 0.4]), [-0.5, 0, 0.6]),
    lf: flat(-0.17, 0.45, 180), rf: flat(0.17, 0.8, 180),
  }, 0.07),
};

/** Collar tie: your right hand behind their neck, left hand on their right elbow; their head is pulled down. */
const collarTie: PoseSpec = {
  you: stand(0, -0.4, 0, {
    bend: [10, 0, 0], look: on("them", "head"),
    rh: hand(on("them", "neck", [0, 0.0, -0.07]), [-0.5, -1, 0]),
    lh: hand(on("them", "r_elbow", [0, 0, 0.05]), [0.7, 0, -0.4]),
    lf: flat(0.18, -0.2, 0), rf: flat(-0.18, -0.62, 0),
  }, 0.08),
  them: stand(0, 0.42, 180, {
    bend: [30, 0, 0], look: on("you", "chest"),
    lh: hand(on("you", "l_arm", [0, -0.12, 0.06]), [0.7, 0, 0.4]),
    rh: hand(on("you", "chest", [-0.2, 0.1, 0.12]), [-0.6, 0, 0.4]),
    lf: flat(-0.2, 0.3, 180), rf: flat(0.2, 0.66, 180),
  }, 0.1),
};

/** Over-under clinch: you hold the underhook on their left, they have an overhook. */
const underhook: PoseSpec = {
  you: stand(0, -0.3, 0, {
    bend: [14, 0, 0], head: [0, -8, 0],
    rh: hand(on("them", "chest", [0.14, 0.1, -0.1]), [-1, -0.4, 0]),
    lh: hand(on("them", "r_arm", [0, 0.0, -0.1]), [1, 0.2, -0.3]),
    lf: flat(0.18, -0.12, 0), rf: flat(-0.18, -0.5, 0),
  }, 0.1),
  them: stand(0, 0.3, 180, {
    bend: [14, 0, 0],
    lh: hand(on("you", "r_arm", [0, 0.0, -0.08]), [0.5, 0.3, 0.6]),
    rh: hand(on("you", "chest", [0.2, 0.0, 0.1]), [-1, -0.2, 0.3]),
    lf: flat(-0.18, 0.12, 180), rf: flat(0.18, 0.5, 180),
  }, 0.1),
};

/** Bodylock: you hug their waist, head on their ribs. */
const bodylock: PoseSpec = {
  you: stand(0, -0.28, 0, {
    bend: [22, 0, 0], head: [0, 0, 0],
    lh: hand(on("them", "torso", [0.04, 0.0, -0.13]), [1, -0.3, -0.2]),
    rh: hand(on("them", "torso", [-0.04, 0.0, -0.13]), [-1, -0.3, -0.2]),
    lf: flat(0.2, -0.1, 0), rf: flat(-0.2, -0.48, 0),
  }, 0.12),
  them: stand(0, 0.26, 180, {
    bend: [20, 0, 0],
    lh: hand(on("you", "neck", [0.1, 0.05, 0]), [0.7, 0.2, 0.4]),
    rh: hand(on("you", "chest", [-0.14, 0.1, -0.1]), [-0.7, 0.2, 0.4]),
    lf: flat(-0.2, 0.1, 180), rf: flat(0.2, 0.5, 180),
  }, 0.12),
};

/** Front headlock. A = attacker, standing wide with the chin strap; B = bent forward with the head under A's arm. */
function frontHeadlock(a: FigureKey): PoseSpec {
  const b = other(a);
  return duo(a,
    stand(0, -0.45, 0, {
      bend: [46, 0, 0], noReach: true, look: on(b, "head"),
      rh: hand(on(b, "head", [0, -0.02, 0.1]), [-0.8, -0.2, -0.5]),
      lh: hand(on(b, "r_wrist", [0, 0, 0]), [0.8, 0.2, -0.3]),
      lf: flat(0.28, -0.35, 0), rf: flat(-0.28, -0.8, 0),
    }, 0.08),
    stand(0, 0.22, 180, {
      bend: [140, 0, 0], neck: [22, 0, 0], noReach: true,
      lh: hand(on(a, "pelvis", [0.2, 0.0, 0.12]), [0.5, 0.5, 0.8]),
      rh: hand(on(a, "pelvis", [-0.2, 0.0, 0.12]), [-0.5, 0.5, 0.8]),
      lf: flat(-0.25, 0.5, 180), rf: flat(0.25, 0.7, 180),
    }, 0.04),
  );
}

/** Turtle. B (defender) is compact on knees and elbows facing -z, head tucked. A rides behind with the chest on B's
 * back and a seatbelt around the chest; A's arms wrap the torso instead of reaching past the head. */
function turtle(a: FigureKey): PoseSpec {
  const b = other(a);
  const shell: FigSpec = kneel(0, 0.14, 180, {
    bend: [98, 0, 0], neck: [-20, 0, 0], head: [-10, 0, 0], noReach: true,
    lh: hand([0.2, 0.05, -0.2], [0.2, -1, 0.5], [0, 0, -1]),
    rh: hand([-0.2, 0.05, -0.2], [-0.2, -1, 0.5], [0, 0, -1]),
  }, {
    width: 0.3, hipsY: 0.26,
    lf: foot([0.24, 0.09, 0.26], { kneeAt: [0.22, 0.08, -0.02], toe: [0, 0.2, 1], up: [0, -1, 0] }),
    rf: foot([-0.24, 0.09, 0.26], { kneeAt: [-0.22, 0.08, -0.02], toe: [0, 0.2, 1], up: [0, -1, 0] }),
  });
  const rider: FigSpec = {
    hips: [0, 0.34, 0.56], rot: [0, 180, 0], torso: [46, 0, 0], chest: [24, 0, 0], noReach: true, look: on(b, "head"),
    // Seatbelt around the shell's chest, hands together under the near shoulder.
    lh: hand([0.12, 0.32, 0.04], [0.4, 0.6, 0.4]),
    rh: hand([-0.12, 0.3, 0.08], [-0.4, 0.6, 0.4]),
    lf: foot([-0.11, 0.2, 0.14], { kneeAt: [-0.42, 0.3, 0.4], toe: [0.3, 0, 1], up: [0, 1, 0] }),
    rf: foot([-0.32, 0.09, 0.92], { kneeAt: [-0.3, 0.08, 0.56], toe: [0, -0.2, 1], up: [0, -1, 0] }),
  };
  return duo(a, rider, shell, {
    camera: { az: 115, el: 48, dist: 2.8, target: [0, 0.35, 0.2] },
    order: [`${b}.lh`, `${b}.rh`, `${b}.lf`, `${b}.rf`, `${a}.lf`, `${a}.rf`, `${a}.lh`, `${a}.rh`],
  });
}

export const STANDING: Record<string, PoseSpec> = {
  "stand.neutral": neutral,
  "stand.collar-tie": collarTie,
  "stand.underhook": underhook,
  "stand.bodylock": bodylock,
  "fh.top": frontHeadlock("you"),
  "fh.bottom": frontHeadlock("them"),
  "turtle.top": turtle("you"),
  "turtle.bottom": turtle("them"),
};
void prone; void foot;
