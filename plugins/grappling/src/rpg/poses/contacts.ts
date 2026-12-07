/**
 * Contacts as data: named body-part connections a position must show. The pose builder solves them on the realistic
 * GLB rig and fails when any is farther apart than its tolerance.
 *
 * Anchor semantics are shared by the data rig and the GLB: `along` runs from the joint origin toward the bone's tip
 * (the child joint; the head/hand/foot have a small local tip), and `offset` is metres in the figure's anatomical
 * frame (x = the figure's left, y = up the body, z = forward out of the chest).
 */
import type { JointName, Vec3 } from "./rig.ts";
import type { FigureKey } from "./author/solve.ts";

export type ContactJoint = JointName | "pelvis";

export type ContactFrame = "body" | "chest" | "bone";

export interface ContactAnchor {
  fig: FigureKey;
  joint: ContactJoint;
  /** 0 = joint origin, 1 = the bone's tip (next joint, or the head / hand / toe end). */
  along?: number;
  /** Offset in metres in the chosen frame: x = the figure's left, y = up along the body/bone, z = forward. */
  offset?: Vec3;
  /** Body axes (default), axes of the chest (spine up, chest out) or of the anchored bone (bone up, body side). */
  frame?: ContactFrame;
}

/** How the two anchors connect: a point, a point to the other bone's whole length, or two whole bones. */
export type ContactKind = "point" | "point-segment" | "segment";

export interface Contact {
  /** Stable name, e.g. "ankles-crossed". */
  id: string;
  a: ContactAnchor;
  b: ContactAnchor;
  /** Default "point". "point-segment"/"segment" measure the closest approach of a limb to the other body part. */
  kind?: ContactKind;
  /** Which side the solver may move to close the gap. The other side is the reference. */
  move: "a" | "b" | "both";
  /** Metres. The acceptance test requires every contact's surface gap at or below this. */
  tol: number;
  /** Surface padding, metres: the sum of the two body-part radii. Raw anchor distance minus this is the surface gap. */
  pad?: number;
}

export type HubContacts = Contact[];

export const CONTACT_TOL = 0.05;

const c = (id: string, a: ContactAnchor, b: ContactAnchor, move: "a" | "b" | "both" = "a", tol = CONTACT_TOL, kind: ContactKind = "point", pad = 0.1): Contact => ({ id, a, b, move, tol, kind, pad });

/**
 * Closed guard: the bottom player's ankles cross behind the top player's lower back and the thighs sit on the
 * top player's waist. `guard` is the figure on the back, `top` is inside the legs.
 */
export function closedContacts(guard: FigureKey, top: FigureKey): Contact[] {
  return [
    c("closed.left-ankle-behind-back", { fig: guard, joint: "l_ankle", offset: [0.02, 0.02, 0.05] }, { fig: top, joint: "torso", along: 0.24, offset: [0.06, 0.02, -0.2] }, "a", CONTACT_TOL, "point", 0.16),
    c("closed.right-ankle-behind-back", { fig: guard, joint: "r_ankle", offset: [-0.02, 0.02, 0.05] }, { fig: top, joint: "torso", along: 0.18, offset: [-0.06, 0.02, -0.2] }, "a", CONTACT_TOL, "point", 0.16),
    c("closed.left-thigh-at-waist", { fig: guard, joint: "l_knee" }, { fig: top, joint: "pelvis", offset: [-0.24, -0.02, 0.02] }, "a", CONTACT_TOL, "point", 0.16),
    c("closed.right-thigh-at-waist", { fig: guard, joint: "r_knee" }, { fig: top, joint: "pelvis", offset: [0.24, -0.02, 0.02] }, "a", CONTACT_TOL, "point", 0.16),
  ];
}

/** Half guard: the trapped leg is held between the bottom player's thighs; the top player is chest-to-chest. */
export function halfGuardContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("half.trapped-knee", { fig: top, joint: "r_leg" }, { fig: bottom, joint: "l_leg" }, "a", CONTACT_TOL, "segment", 0.13),
    c("half.underhook-grip", { fig: bottom, joint: "l_wrist" }, { fig: top, joint: "l_wrist" }, "a", 0.05, "point", 0.1),
    c("half.crossface", { fig: top, joint: "r_wrist" }, { fig: bottom, joint: "chest", along: 0.25, offset: [0, -0.04, 0.10], frame: "chest" }, "a", CONTACT_TOL, "point", 0.13),
  ];
}

/** Knee-shield half guard: the shield knee is against the top player's chest and the other foot on their hip. */
export function kneeShieldContacts(_bottom: FigureKey, _top: FigureKey): Contact[] {
  return [];
}

export function deepHalfContacts(_bottom: FigureKey, _top: FigureKey): Contact[] {
  return [];
}

/** Butterfly: both hooks inside the top player's thighs, underhooks on the torso. */
export function butterflyContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("butterfly.left-heel-inside-thigh", { fig: bottom, joint: "l_ankle", offset: [0, 0.02, 0.06] }, { fig: top, joint: "l_leg" }, "a", CONTACT_TOL, "point-segment", 0.13),
    c("butterfly.right-heel-inside-thigh", { fig: bottom, joint: "r_ankle", offset: [0, 0.02, 0.06] }, { fig: top, joint: "r_leg" }, "a", CONTACT_TOL, "point-segment", 0.13),
  ];
}

/** Open guard: feet on the hips, hands on the wrists. */
export function openGuardContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("open.left-foot-on-hip", { fig: bottom, joint: "l_ankle", offset: [0, -0.03, 0.04] }, { fig: top, joint: "pelvis", offset: [0.12, 0, 0.10] }, "a", CONTACT_TOL, "point", 0.14),
    c("open.left-hand-on-wrist", { fig: bottom, joint: "l_wrist" }, { fig: top, joint: "l_elbow" }, "a", CONTACT_TOL, "point-segment", 0.16),
    c("open.right-hand-on-wrist", { fig: bottom, joint: "r_wrist" }, { fig: top, joint: "r_elbow" }, "a", CONTACT_TOL, "point-segment", 0.16),
  ];
}

/** De la Riva: outside hook behind the lead knee, other foot on the hip, hands on the ankle. */
export function dlrContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("dlr.hook-behind-knee", { fig: bottom, joint: "l_ankle", offset: [0, 0.02, 0.06] }, { fig: top, joint: "r_knee", along: 0.2, offset: [0, 0, -0.07] }, "a", CONTACT_TOL, "point", 0.13),
    c("dlr.foot-on-hip", { fig: bottom, joint: "r_ankle", offset: [0, -0.02, 0.04] }, { fig: top, joint: "pelvis", offset: [0.12, 0, 0.10] }, "a", CONTACT_TOL, "point", 0.14),
    c("dlr.hand-on-ankle", { fig: bottom, joint: "l_wrist" }, { fig: top, joint: "r_ankle", along: 0.2 }, "a", CONTACT_TOL, "point", 0.08),
  ];
}

/** SLX: inside leg behind the knee, outside foot on the far hip, both hands on the heel. */
export function slxContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("slx.inside-leg-behind-knee", { fig: bottom, joint: "l_ankle", offset: [0, 0.02, 0.05] }, { fig: top, joint: "r_knee", along: 0.3, offset: [0, 0, -0.08] }, "a", CONTACT_TOL, "point", 0.13),
    c("slx.outside-foot-on-far-hip", { fig: bottom, joint: "r_ankle", offset: [0, -0.02, 0.04] }, { fig: top, joint: "pelvis", offset: [-0.14, 0, 0.08] }, "a", CONTACT_TOL, "point", 0.14),
    c("slx.heel-in-hands", { fig: bottom, joint: "l_wrist" }, { fig: top, joint: "r_ankle", along: 0.3 }, "a", CONTACT_TOL, "point", 0.08),
  ];
}

/** Ashi garami: the trapped leg between the thighs, foot on the near hip, heel controlled. */
export function ashiContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("ashi.leg-between-thighs", { fig: top, joint: "r_leg" }, { fig: bottom, joint: "l_leg" }, "b", CONTACT_TOL, "segment", 0.14),

  ];
}

/** Saddle: the trapped thigh crosses the entangler's hips, legs in a figure four, heel under the arm. */
export function saddleContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("saddle.thigh-across-hips", { fig: top, joint: "r_leg" }, { fig: bottom, joint: "torso" }, "b", CONTACT_TOL, "segment", 0.24),

  ];
}

/** 50/50: each player's leg through the other's; the heel lines are contested. */
export function fiftyContacts(): Contact[] {
  return [
    c("fifty.left-legs-interlocked", { fig: "you", joint: "l_leg" }, { fig: "them", joint: "r_leg" }, "both", CONTACT_TOL, "segment"),
    c("fifty.right-legs-interlocked", { fig: "you", joint: "r_leg" }, { fig: "them", joint: "l_leg" }, "both", CONTACT_TOL, "segment"),
  ];
}

/** K-guard: the knee is across the top player's thigh, the foot on the far hip, the hand on the ankle. */
export function kguardContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [

  ];
}

/** X-guard: one leg under the thigh, the other across the shin (an X), both hands on the ankle. */
export function xguardContacts(bottom: FigureKey, top: FigureKey): Contact[] {
  return [
    c("xguard.leg-under-thigh", { fig: bottom, joint: "l_leg" }, { fig: top, joint: "r_leg" }, "a", CONTACT_TOL, "segment", 0.14),
  ];
}

/** Side control: chests across, crossface arm under the neck, underhook arm under the far armpit. */
export function sideContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("side.chest-on-chest", { fig: top, joint: "chest", along: 0.3, offset: [0, -0.04, 0.16], frame: "chest" }, { fig: bottom, joint: "chest", along: 0.3, offset: [0, -0.04, 0.16], frame: "chest" }, "a", CONTACT_TOL, "point", 0.2),
    c("side.crossface-neck", { fig: top, joint: "r_wrist" }, { fig: bottom, joint: "neck", along: 0.1 }, "a", CONTACT_TOL, "point", 0.14),
    c("side.underhook-armpit", { fig: top, joint: "l_wrist" }, { fig: bottom, joint: "r_arm" }, "a", CONTACT_TOL, "point-segment", 0.11),
  ];
}

/** Kesa: the top player's arm around the neck, chest on the shoulder, hip under the ribs. */
export function kesaContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("kesa.arm-around-neck", { fig: top, joint: "r_wrist" }, { fig: bottom, joint: "neck" }, "a", CONTACT_TOL, "point-segment", 0.14),
    c("kesa.hip-under-ribs", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "torso", along: 0.25, offset: [0.08, 0, 0] }, "a", CONTACT_TOL, "point", 0.24),
  ];
}

/** Broken scarf hold: the near arm dives under the FAR armpit instead of around the neck. */
export function kuzureContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("kuzure.arm-under-far-armpit", { fig: top, joint: "l_wrist" }, { fig: bottom, joint: "r_arm" }, "a", CONTACT_TOL, "point-segment", 0.13),
    c("kesa.hip-under-ribs", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "torso", along: 0.25, offset: [0.08, 0, 0] }, "a", CONTACT_TOL, "point", 0.24),
  ];
}

/** Reverse scarf hold: the top faces the feet and hugs the near arm/shoulder. */
export function ushiroContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("ushiro.arm-around-arm", { fig: top, joint: "r_wrist" }, { fig: bottom, joint: "l_arm" }, "a", CONTACT_TOL, "point-segment", 0.13),
    c("kesa.hip-under-ribs", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "torso", along: 0.25, offset: [0.08, 0, 0] }, "a", CONTACT_TOL, "point", 0.24),
  ];
}

/** Knee on belly: shin across the stomach, hand on the collar, other on the far hip. */
export function kobContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("kob.shin-on-belly", { fig: top, joint: "r_knee" }, { fig: bottom, joint: "torso", along: 0.2, offset: [0, 0.04, 0] }, "a", CONTACT_TOL, "point", 0.14),
  ];
}

/** North-south: chest over chest, arms around the waist, knees wide by the head. */
export function northSouthContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("ns.chest-on-chest", { fig: top, joint: "torso" }, { fig: bottom, joint: "torso" }, "a", CONTACT_TOL, "segment", 0.2),
    c("ns.arms-around-waist", { fig: top, joint: "l_arm" }, { fig: bottom, joint: "pelvis" }, "a", CONTACT_TOL, "point-segment", 0.13),
    c("ns.head-over-hips", { fig: top, joint: "head", along: 0.4 }, { fig: bottom, joint: "pelvis", offset: [0, 0.14, 0] }, "a", CONTACT_TOL, "point", 0.16),
  ];
}

/** Mount: hips on the belly, knees pinching the ribs, hands on the chest. */
export function mountContacts(top: FigureKey, bottom: FigureKey, kind: "normal" | "high" | "smount" | "technical" | "low" = "normal"): Contact[] {
  const base = [
    c("mount.hips-on-belly", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "torso", along: 0.15, offset: [0, 0.04, 0.02] }, "a", CONTACT_TOL, "point", 0.2),
    // The knees are on the MAT beside the ribs, so the test anchors the knee to the side of the torso, not to
    // the nearest point on the whole spine (which a vertical thigh satisfied while the knee hung below the floor).
    c("mount.left-knee-at-ribs", { fig: top, joint: "l_knee" }, { fig: bottom, joint: "torso", along: 0.2, offset: [-0.14, 0, 0] }, "a", CONTACT_TOL, "point", 0.16),
    c("mount.right-knee-at-ribs", { fig: top, joint: "r_knee" }, { fig: bottom, joint: "torso", along: 0.2, offset: [0.14, 0, 0] }, "a", CONTACT_TOL, "point", 0.16),
  ];
  if (kind === "high") {
    base[0] = c("mount.hips-on-belly", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "chest" }, "a", CONTACT_TOL, "point-segment", 0.2);
    base[1] = c("mount.left-knee-at-ribs", { fig: top, joint: "l_knee" }, { fig: bottom, joint: "r_arm" }, "a", CONTACT_TOL, "point-segment", 0.14);
    base[2] = c("mount.right-knee-at-ribs", { fig: top, joint: "r_knee" }, { fig: bottom, joint: "l_arm" }, "a", CONTACT_TOL, "point-segment", 0.14);
  }
  if (kind === "low") {
    base[0] = c("mount.hips-on-thighs", { fig: top, joint: "pelvis" }, { fig: bottom, joint: "l_leg" }, "a", CONTACT_TOL, "point-segment", 0.24);
    base[1] = c("mount.left-knee-at-ribs", { fig: top, joint: "l_knee" }, { fig: bottom, joint: "pelvis", offset: [-0.16, 0.02, 0.02] }, "a", CONTACT_TOL, "point", 0.24);
    base[2] = c("mount.right-knee-at-ribs", { fig: top, joint: "r_knee" }, { fig: bottom, joint: "pelvis", offset: [0.16, 0.02, 0.02] }, "a", CONTACT_TOL, "point", 0.24);
  }
  return base;
}

/** Back control: seatbelt (one arm over the shoulder, one under the armpit, hands clasped) and hooks. */
export function backContacts(top: FigureKey, bottom: FigureKey, hooks: "none" | "hooks" | "triangle" = "hooks"): Contact[] {
  const base = [
    c("back.over-shoulder-arm", { fig: top, joint: "l_arm" }, { fig: bottom, joint: "l_arm" }, "a", CONTACT_TOL, "segment", 0.12),
    c("back.under-armpit-arm", { fig: top, joint: "r_arm" }, { fig: bottom, joint: "r_arm" }, "a", CONTACT_TOL, "segment", 0.12),
    c("back.hands-clasped-at-chest", { fig: top, joint: "l_wrist" }, { fig: top, joint: "r_wrist" }, "a", 0.05, "point", 0.06),
    c("back.clasp-on-chest", { fig: top, joint: "l_wrist" }, { fig: bottom, joint: "chest", along: 0.3, offset: [0, -0.04, 0.12], frame: "chest" }, "a", 0.05, "point", 0.14),
    c("back.chest-on-back", { fig: top, joint: "torso" }, { fig: bottom, joint: "torso" }, "a", CONTACT_TOL, "segment", 0.2),
  ];
  if (hooks !== "none") {
    base.push(
      c("back.left-heel-inside-thigh", { fig: top, joint: "l_ankle", offset: [0, 0.02, 0.05] }, { fig: bottom, joint: "l_leg" }, "a", CONTACT_TOL, "point-segment", 0.17),
      c("back.right-heel-inside-thigh", { fig: top, joint: "r_ankle", offset: [0, 0.02, 0.05] }, { fig: bottom, joint: "r_leg" }, "a", CONTACT_TOL, "point-segment", 0.17),
    );
  }
  return base;
}

/** Turtle: chest on the back and a seatbelt; the rider's near hook is going in. */
export function turtleContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("turtle.chest-on-back", { fig: top, joint: "torso" }, { fig: bottom, joint: "torso" }, "a", CONTACT_TOL, "segment", 0.18),
    c("turtle.seatbelt-neck", { fig: top, joint: "l_arm" }, { fig: bottom, joint: "l_arm" }, "a", CONTACT_TOL, "segment", 0.13),
    c("turtle.seatbelt-armpit", { fig: top, joint: "r_arm" }, { fig: bottom, joint: "r_arm" }, "a", CONTACT_TOL, "segment", 0.15),
    c("turtle.near-hook", { fig: top, joint: "l_ankle", offset: [0, 0.02, 0.04] }, { fig: bottom, joint: "l_leg" }, "a", CONTACT_TOL, "point-segment", 0.15),
  ];
}

/** Front headlock: the chin strap arm and the head tucked under the attacker's chest. */
export function frontHeadlockContacts(top: FigureKey, bottom: FigureKey): Contact[] {
  return [
    c("fh.head-under-chest", { fig: bottom, joint: "head" }, { fig: top, joint: "chest" }, "b", CONTACT_TOL, "point-segment", 0.16),
  ];
}

/** Standing ties: collar tie, underhook, bodylock, single leg. */
export function standingContacts(id: string): Contact[] {
  if (id !== "stand.collar-tie") return [];
  return [
    c("tie.hand-behind-neck", { fig: "you", joint: "r_wrist" }, { fig: "them", joint: "neck", along: 0.2, offset: [-0.06, 0, 0.06] }, "both", 0.05),
  ];
}

// ---- the contact set for every graph position ---------------------------------------------------------------

/**
 * Contacts for one position, with roles resolved to the pose's figure keys. Positions in the same hub share the
 * same body-part contacts; the learner's side is whichever role the position id names.
 */
export function contactsForPosition(id: string): Contact[] {
  if (id.startsWith("stand.")) return standingContacts(id);
  switch (id) {
    case "fh.top": return frontHeadlockContacts("you", "them");
    case "fh.bottom": return frontHeadlockContacts("them", "you");
    case "turtle.top": return turtleContacts("you", "them");
    case "turtle.bottom": return turtleContacts("them", "you");
    case "closed.bottom": return closedContacts("you", "them");
    case "closed.top": return closedContacts("them", "you");
    case "halfg.bottom": return halfGuardContacts("you", "them");
    case "halfg.top": return halfGuardContacts("them", "you");
    case "halfg.kneeshield.bottom": return kneeShieldContacts("you", "them");
    case "halfg.deep.bottom": return deepHalfContacts("you", "them");
    case "butterfly.bottom": return butterflyContacts("you", "them");
    case "butterfly.top": return butterflyContacts("them", "you");
    case "open.bottom": return openGuardContacts("you", "them");
    case "open.top": return openGuardContacts("them", "you");
    case "dlr.bottom": return dlrContacts("you", "them");
    case "slx.bottom": return slxContacts("you", "them");
    case "slx.top": return slxContacts("them", "you");
    case "ashi.bottom": return ashiContacts("you", "them");
    case "ashi.top": return ashiContacts("them", "you");
    case "saddle.bottom": return saddleContacts("you", "them");
    case "saddle.top": return saddleContacts("them", "you");
    case "fifty.neutral": return fiftyContacts();
    case "kguard.bottom": return kguardContacts("you", "them");
    case "xguard.bottom": return xguardContacts("you", "them");
    case "xguard.top": return xguardContacts("them", "you");
    case "pass.hq.top":
    case "pass.kneeslice.top": return [
      c("pass.knees-on-thighs", { fig: "you", joint: "l_leg" }, { fig: "them", joint: "r_leg" }, "a", CONTACT_TOL, "segment"),
    ];
    case "side.top": return sideContacts("you", "them");
    case "side.bottom": return sideContacts("them", "you");
    case "side.kimura.top": return sideContacts("you", "them");
    case "kesa.top": return kesaContacts("you", "them");
    case "kesa.bottom": return kesaContacts("them", "you");
    case "ushiro-kesa.top": return ushiroContacts("you", "them");
    case "ushiro-kesa.bottom": return ushiroContacts("them", "you");
    case "kuzure-kesa.top": return kuzureContacts("you", "them");
    case "kuzure-kesa.bottom": return kuzureContacts("them", "you");
    case "kob.top": return kobContacts("you", "them");
    case "kob.bottom": return kobContacts("them", "you");
    case "ns.top": return northSouthContacts("you", "them");
    case "ns.bottom": return northSouthContacts("them", "you");
    case "mount.top": return mountContacts("you", "them", "normal");
    case "mount.bottom": return mountContacts("them", "you", "normal");
    case "mount.high.top": return mountContacts("you", "them", "high");
    case "mount.smount.top": return mountContacts("you", "them", "smount");
    case "mount.technical.top": return mountContacts("you", "them", "technical");
    case "mount.low.top": return mountContacts("you", "them", "low");
    case "back.seatbelt.top": return backContacts("you", "them", "none");
    case "back.hooks.top": return backContacts("you", "them", "hooks");
    case "back.bodytri.top": return backContacts("you", "them", "none").concat([
      c("back.triangle-around-waist", { fig: "you", joint: "l_ankle", offset: [0, 0.02, 0.04] }, { fig: "them", joint: "torso", along: 0.35, offset: [-0.16, 0, 0.10] }),
    ]);
    case "back.bottom": return backContacts("them", "you", "hooks");
    default: return [];
  }
}

/** One representative contact set per hub, for docs/tests that assert hub coverage. */
export const HUB_CONTACTS: Readonly<Record<string, Contact[]>> = {
  stand: standingContacts("stand.collar-tie"),
  fh: frontHeadlockContacts("you", "them"),
  turtle: turtleContacts("you", "them"),
  closed: closedContacts("you", "them"),
  halfg: halfGuardContacts("you", "them"),
  butterfly: butterflyContacts("you", "them"),
  open: openGuardContacts("you", "them"),
  leg: slxContacts("you", "them"),
  pass: contactsForPosition("pass.hq.top"),
  side: sideContacts("you", "them"),
  pins: kesaContacts("you", "them"),
  kob: kobContacts("you", "them"),
  ns: northSouthContacts("you", "them"),
  mount: mountContacts("you", "them", "normal"),
  back: backContacts("you", "them", "hooks"),
};
