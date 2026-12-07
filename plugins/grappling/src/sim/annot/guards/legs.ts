import type { OptionSim, SituationSim, ThreatSim } from "../../types.ts";
import { ctl, dial, force, gain, head, lose, needBody, needCtl, needHead, needNo, opt, situation, threat } from "./helpers.ts";

/** Leg entanglements: SLX, outside ashi, the saddle, and the 50/50, both sides. */
export const situations: SituationSim[] = [
  // SLX
  situation("sit.slx.bottom.entered", [
    ctl("you", "leg-entanglement", 3), ctl("you", "single-leg", 3), ctl("you", "foot-on-hip", 2),
  ], { posture: 0.45, base: 0.4, square: 0.35, pressure: 0.45, mobility: 0.6, head: "below" },
  { posture: 0.85, base: 0.45, square: 0.65, pressure: 0.5, mobility: 0.45, head: "above" }),

  situation("sit.slx.bottom.standing-tall", [
    ctl("them", "single-leg", 2), ctl("you", "leg-entanglement", 1), ctl("them", "posture-break", 1),
  ], { posture: 0.4, base: 0.3, square: 0.35, pressure: 0.3, mobility: 0.45, head: "below" },
  { posture: 0.95, base: 0.6, square: 0.65, pressure: 0.55, mobility: 0.5, head: "above" }),

  situation("sit.slx.top.caught", [
    ctl("them", "leg-entanglement", 3), ctl("them", "single-leg", 3), ctl("them", "foot-on-hip", 2),
  ], { posture: 0.55, base: 0.35, square: 0.55, pressure: 0.3, mobility: 0.45, head: "above" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.5, mobility: 0.55, head: "below" }),

  // outside ashi
  situation("sit.ashi.bottom.entangled", [
    ctl("you", "leg-entanglement", 3), ctl("you", "heel-exposed", 3), ctl("you", "foot-on-hip", 2),
  ], { posture: 0.45, base: 0.4, square: 0.35, pressure: 0.5, mobility: 0.55, head: "below" },
  { posture: 0.8, base: 0.45, square: 0.6, pressure: 0.5, mobility: 0.4, head: "above" }),

  situation("sit.ashi.bottom.they-knee-line", [
    ctl("them", "near-hip-block", 2), ctl("you", "leg-entanglement", 1), ctl("you", "heel-exposed", 1),
  ], { posture: 0.35, base: 0.3, square: 0.4, pressure: 0.3, mobility: 0.4, head: "below" },
  { posture: 0.75, base: 0.55, square: 0.6, pressure: 0.6, mobility: 0.55, head: "above" }),

  situation("sit.ashi.top.caught", [
    ctl("them", "leg-entanglement", 3), ctl("them", "heel-exposed", 2), ctl("them", "single-leg", 2),
  ], { posture: 0.55, base: 0.3, square: 0.55, pressure: 0.25, mobility: 0.45, head: "above" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.5, mobility: 0.55, head: "below" }),

  // saddle
  situation("sit.saddle.bottom.locked", [
    ctl("you", "leg-entanglement", 3), ctl("you", "figure-four", 3), ctl("you", "heel-exposed", 3),
  ], { posture: 0.5, base: 0.4, square: 0.35, pressure: 0.55, mobility: 0.5, head: "below" },
  { posture: 0.65, base: 0.4, square: 0.55, pressure: 0.5, mobility: 0.3, head: "above" }),

  situation("sit.saddle.bottom.they-hide-heel", [
    ctl("them", "near-hip-block", 2), ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 2),
  ], { posture: 0.4, base: 0.35, square: 0.35, pressure: 0.4, mobility: 0.4, head: "below" },
  { posture: 0.65, base: 0.5, square: 0.55, pressure: 0.6, mobility: 0.5, head: "above" }),

  situation("sit.saddle.top.caught", [
    ctl("them", "leg-entanglement", 3), ctl("them", "figure-four", 3), ctl("them", "heel-exposed", 3),
  ], { posture: 0.6, base: 0.3, square: 0.55, pressure: 0.2, mobility: 0.4, head: "above" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.55, mobility: 0.55, head: "below" }),

  // 50/50
  situation("sit.fifty.neutral.heel-control", [
    ctl("you", "leg-entanglement", 3), ctl("you", "heel-exposed", 3),
  ], { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.45, mobility: 0.5, head: "below" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.45, mobility: 0.5, head: "below" }),

  situation("sit.fifty.neutral.they-heel-control", [
    ctl("them", "leg-entanglement", 3), ctl("them", "heel-exposed", 3),
  ], { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.45, mobility: 0.5, head: "below" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.45, mobility: 0.5, head: "below" }),

  situation("sit.fifty.neutral.neutral", [
    ctl("you", "leg-entanglement", 2), ctl("them", "leg-entanglement", 2),
  ], { posture: 0.45, base: 0.4, square: 0.4, pressure: 0.4, mobility: 0.5, head: "below" },
  { posture: 0.45, base: 0.4, square: 0.4, pressure: 0.4, mobility: 0.5, head: "below" }),

  situation("sit.fifty.neutral.they-standing", [
    ctl("you", "leg-entanglement", 2), ctl("them", "single-leg", 2),
  ], { posture: 0.35, base: 0.3, square: 0.4, pressure: 0.25, mobility: 0.45, head: "below" },
  { posture: 0.9, base: 0.6, square: 0.65, pressure: 0.5, mobility: 0.5, head: "above" }),

  // terminals
  situation("sit.slx.bottom.tap-straight-ankle", [
    ctl("you", "leg-entanglement", 2), ctl("you", "single-leg", 3),
  ], { posture: 0.6, base: 0.5, square: 0.6, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.1, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.slx.bottom.tap-kneebar", [
    ctl("you", "leg-entanglement", 2), ctl("you", "armbar-fulcrum", 2), ctl("you", "single-leg", 3),
  ], { posture: 0.6, base: 0.5, square: 0.55, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.1, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.slx.top.tapped-straight-ankle", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 3),
  ], { posture: 0.1, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.6, base: 0.5, square: 0.6, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.slx.top.tapped-kneebar", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 3),
  ], { posture: 0.1, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.6, base: 0.5, square: 0.55, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.ashi.bottom.tap-outside-heel-hook", [
    ctl("you", "leg-entanglement", 3), ctl("you", "heel-exposed", 3),
  ], { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.ashi.bottom.tap-straight-ankle", [
    ctl("you", "leg-entanglement", 2), ctl("you", "single-leg", 3),
  ], { posture: 0.55, base: 0.5, square: 0.8, pressure: 0.6, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.ashi.bottom.tap-kneebar", [
    ctl("you", "leg-entanglement", 2), ctl("you", "armbar-fulcrum", 2), ctl("you", "single-leg", 2),
  ], { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.ashi.bottom.tap-toe-hold", [
    ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 3), ctl("you", "single-leg", 2),
  ], { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.6, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.ashi.top.tapped-outside-heel-hook", [
    ctl("them", "leg-entanglement", 3), ctl("them", "heel-exposed", 3),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.ashi.top.tapped-kneebar", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 2),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.ashi.top.tapped-straight-ankle", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 3),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.8, pressure: 0.6, mobility: 0.4, head: "above" }),

  situation("sit.ashi.top.tapped-toe-hold", [
    ctl("them", "leg-entanglement", 2), ctl("them", "figure-four", 3),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.6, mobility: 0.4, head: "above" }),

  situation("sit.saddle.bottom.tap-inside-heel-hook", [
    ctl("you", "leg-entanglement", 3), ctl("you", "figure-four", 3), ctl("you", "heel-exposed", 3),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.7, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.saddle.bottom.tap-kneebar", [
    ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 2), ctl("you", "single-leg", 2),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.saddle.bottom.tapped-kneebar", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 2),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.saddle.bottom.tap-calf-slicer", [
    ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 3),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.7, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.saddle.bottom.tap-estima-lock", [
    ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 2),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.saddle.bottom.tap-knee-slicer", [
    ctl("you", "leg-entanglement", 2), ctl("you", "figure-four", 3),
  ], { posture: 0.5, base: 0.5, square: 0.4, pressure: 0.7, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.saddle.top.tapped-inside-heel-hook", [
    ctl("them", "leg-entanglement", 3), ctl("them", "figure-four", 3), ctl("them", "heel-exposed", 3),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.7, mobility: 0.4, head: "above" }),

  situation("sit.saddle.top.tapped-kneebar", [
    ctl("them", "leg-entanglement", 2), ctl("them", "single-leg", 2),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" }),

  situation("sit.fifty.neutral.tap-outside-heel-hook", [
    ctl("you", "leg-entanglement", 3), ctl("you", "heel-exposed", 3),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.fifty.neutral.tap-straight-ankle", [
    ctl("you", "leg-entanglement", 2), ctl("you", "single-leg", 3),
  ], { posture: 0.55, base: 0.5, square: 0.8, pressure: 0.6, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.fifty.neutral.tap-banana-split", [
    ctl("you", "leg-entanglement", 3), ctl("you", "single-leg", 2),
  ], { posture: 0.5, base: 0.45, square: 0.35, pressure: 0.65, mobility: 0.35, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.fifty.neutral.tapped-outside-heel-hook", [
    ctl("them", "leg-entanglement", 3), ctl("them", "heel-exposed", 3),
  ], { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.65, mobility: 0.4, head: "above" }),
];

export const options: OptionSim[] = [
  // SLX bottom entered
  opt("opt.slx.bottom.entered.slx-sweep", "sweep-x", {
    needs: [
      needCtl("you", "leg-entanglement", "the outside hook behind the knee is the lift", 3, true),
      needCtl("you", "single-leg", "the ankle in your hands is the base pull", 3, true),
      needBody("them", "base", "<=", 0.55, "his weight must be on the trapped leg"),
    ],
    effects: [dial("them", "base", -0.4), gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "free-leg", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "you pull his ankle to your chest"), force("you", "far-ankle", "near-knee", "lift", 0.85, "your outside hook lifts his knee")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.slx.bottom.entered.ankle-lock", "straight-ankle", {
    needs: [
      needCtl("you", "single-leg", "the ankle must be pinched above your hip", 3, true),
      needCtl("you", "leg-entanglement", "the knee line must stay pinned between your legs", 2, true),
      needNo("them", "foot-on-hip", "his free foot cannot be inside your knee line"),
    ],
    effects: [gain("you", "single-leg", 3), dial("you", "fatigue", 0.07), dial("them", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "posture-up", "strip-grip"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm blade bites the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips extend into the ankle")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.slx.bottom.entered.kneebar", "kneebar", {
    needs: [
      needCtl("you", "leg-entanglement", "the knee must be clamped between your knees", 3, true),
      needBody("them", "base", "<=", 0.55, "his leg must be straight enough to bridge over"),
      needCtl("you", "single-leg", "his ankle must be trapped under your arm", 2),
    ],
    effects: [gain("you", "armbar-fulcrum", 2), dial("them", "base", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "hips", "near-knee", "lift", 0.85, "your hips bridge over his thigh"), force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pull his ankle to your shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.slx.bottom.entered.to-ashi", "ashi-entry", {
    needs: [needCtl("you", "leg-entanglement", "the hook must still be behind the knee", 2, true), needCtl("you", "single-leg", "the ankle grip is the anchor", 2)],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "heel-exposed", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside leg crosses over his thigh"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot frames his hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.slx.bottom.entered.technical-stand-up", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip keeps the leg as you stand", 2, true), needBody("you", "base", ">=", 0.35, "you need a hand to post")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),

  // SLX standing tall
  opt("opt.slx.bottom.standing-tall.re-pin", "re-pin-knee-line", {
    needs: [needCtl("you", "single-leg", "the ankle must still be in your hands", 2, true), needBody("you", "mobility", ">=", 0.4, "you must turn your hips under his base")],
    effects: [gain("you", "leg-entanglement", 2), dial("them", "base", -0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["base-out", "free-leg", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "you pull the ankle to your sternum"), force("you", "near-ankle", "near-hip", "push-away", 0.6, "your inside foot kicks back onto his hip")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.slx.bottom.standing-tall.to-ashi-now", "ashi-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the anchor", 2, true), needBody("them", "base", ">=", 0.4, "his weight must still be on the trapped leg")],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "heel-exposed", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside leg swings over his thigh"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your inside foot frames his hip")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.slx.bottom.standing-tall.finish-ankle-now", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "the ankle must still be above your hip", 2, true), needCtl("you", "leg-entanglement", "the knee line must still be pinned", 1)],
    effects: [gain("you", "single-leg", 3), dial("you", "fatigue", 0.07), dial("them", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "strip-grip"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm locks the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips arch back into the foot")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.slx.bottom.standing-tall.stand-up", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip is kept as you stand", 1, true), needBody("you", "base", ">=", 0.35, "you need a hand to post")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.slx.bottom.standing-tall.switch-x", "xguard-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip must survive the switch", 2, true), needBody("them", "base", "<=", 0.55, "his weight must be on the trapped leg")],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-ankle", "near-leg", "pull-in", 0.75, "your inside foot slides under his thigh"), force("you", "far-ankle", "near-knee", "pull-in", 0.7, "your outside hook goes behind his knee")],
    beats: 2, effort: 0.32,
  }),

  // SLX top caught
  opt("opt.slx.top.caught.free-foot", "free-leg", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a base behind the trapped leg"), needNo("them", "single-leg", "their ankle grip cannot already be locked", true)],
    effects: [lose("them", "single-leg"), lose("them", "leg-entanglement"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sweep-x", "sweep-hip-bump"],
    forces: [force("you", "near-wrist", "near-ankle", "pry-open", 0.75, "you peel their grip off your ankle"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "you turn your knee away from their hips")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.slx.top.caught.backstep-pass", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.4, "their hook must be shallow enough to back-step"), needNo("them", "single-leg", "the ankle must be free before the knee turns", true)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sweep-x", "sweep-hip-bump"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee turns out"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you back-step over their hook")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.slx.top.caught.squat-strip", "posture-up", {
    needs: [needBody("you", "base", ">=", 0.4, "you need the leg strength to sit your hips down"), needNo("them", "leg-entanglement", "their hips cannot already be under yours", true)],
    effects: [dial("you", "base", 0.15), lose("them", "single-leg"), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sweep-x", "straight-ankle"],
    forces: [force("you", "hips", "near-hip", "drive-down", 0.8, "you squat your hips onto their hook"), force("you", "near-wrist", "near-ankle", "pry-open", 0.6, "you peel their ankle grip")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.slx.top.caught.stand-tall-circle", "stand-up", {
    needs: [needBody("you", "posture", ">=", 0.6, "you must stand tall, not bent over the hook"), needNo("them", "single-leg", "their ankle grip must be shallow", true)],
    effects: [lose("them", "single-leg"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["sweep-x", "back-take"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.65, "you keep the knee turned out"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you circle your free foot around their hook")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.slx.top.caught.tap-reset", "disengage", {
    needs: [needCtl("them", "single-leg", "their ankle or knee lock is already set", 2, true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.02)],
    counter: [],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you tap and stop the rotation")],
    beats: 1, effort: 0.05,
  }),

  // ashi bottom
  opt("opt.ashi.bottom.entangled.outside-heel-hook", "heel-hook", {
    needs: [
      needCtl("you", "heel-exposed", "the heel must sit against your ribs under the forearm", 3, true),
      needCtl("you", "leg-entanglement", "the knee line must be pinched hip-to-hip", 3, true),
      needNo("them", "single-leg", "his free foot cannot be inside your knee line"),
    ],
    effects: [gain("you", "heel-exposed", 3), dial("them", "fatigue", 0.08), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["free-leg", "re-pin-knee-line", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "twist", 0.85, "your forearm rotates the heel"), force("you", "near-leg", "near-knee", "squeeze", 0.75, "your legs pinch the knee line")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.ashi.bottom.entangled.straight-ankle", "straight-ankle", {
    needs: [
      needCtl("you", "single-leg", "the foot must be pinched to your chest", 2, true),
      needCtl("you", "leg-entanglement", "the knee line must stay pinned", 2, true),
    ],
    effects: [gain("you", "single-leg", 3), dial("you", "fatigue", 0.07), dial("them", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "re-pin-knee-line"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm blade bites the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips extend into the ankle")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.ashi.bottom.entangled.kneebar", "kneebar", {
    needs: [
      needCtl("you", "leg-entanglement", "the knee must stay clamped between your knees", 3, true),
      needNo("them", "heel-exposed", "a bent knee has no kneebar; the leg must straighten into the bridge", true),
      needCtl("you", "single-leg", "his ankle must be trapped under your arm", 2),
    ],
    effects: [gain("you", "armbar-fulcrum", 2), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "hips", "near-knee", "lift", 0.85, "your hips bridge over the knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pull the ankle to your shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.ashi.bottom.entangled.toe-hold", "toe-hold", {
    needs: [
      needCtl("you", "single-leg", "the foot must be in your hands with the toes curled", 2, true),
      needCtl("you", "leg-entanglement", "the knee line must stay pinned so the knee does not turn", 2, true),
    ],
    effects: [gain("you", "figure-four", 3), gain("you", "single-leg", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "re-pin-knee-line"],
    forces: [force("you", "near-wrist", "near-ankle", "twist", 0.8, "you twist the foot toward the little toe"), force("you", "near-leg", "near-knee", "squeeze", 0.65, "your legs keep the knee line")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.ashi.bottom.entangled.to-saddle", "saddle-entry", {
    needs: [needCtl("you", "heel-exposed", "the heel must be under your forearm to carry into the saddle", 2, true), needCtl("you", "foot-on-hip", "the inside foot must still be on his hip", 1)],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "figure-four", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-hip", "pull-in", 0.75, "your top leg crosses over his hip"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot pushes off his hip")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.ashi.bottom.entangled.come-on-top", "pass-knee-slice", {
    needs: [needBody("them", "base", "<=", 0.45, "his weight must be back off the trapped leg", true), needCtl("you", "single-leg", "the ankle grip keeps the leg as you ride up", 2)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "base", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "sweep-hip-bump", "hide-heel"],
    forces: [force("you", "near-ankle", "near-hip", "lift", 0.8, "your outside hook drives his far hip"), force("you", "chest", "near-leg", "drive-forward", 0.7, "your chest turns over the trapped leg")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.ashi.bottom.entangled.stand-ashi", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip is kept as you stand", 2, true), needBody("them", "pressure", "<=", 0.6, "his weight cannot be over your chest")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),

  // ashi knee line escaping
  opt("opt.ashi.bottom.they-knee-line.re-pin-knee", "re-pin-knee-line", {
    needs: [needCtl("you", "heel-exposed", "the heel must still be within reach", 1, true), needBody("you", "mobility", ">=", 0.4, "you must turn your hips under his")],
    effects: [gain("you", "heel-exposed", 2), gain("you", "leg-entanglement", 2), dial("them", "base", -0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.75, "you pull the heel back to your ribs"), force("you", "near-ankle", "near-knee", "lift", 0.6, "your hook climbs higher behind the knee")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.ashi.bottom.they-knee-line.saddle-now", "saddle-entry", {
    needs: [needCtl("you", "heel-exposed", "the heel must still be gripped as the knee turns", 2, true), needBody("them", "square", "<=", 0.55, "his knee must be turning down for the entry")],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "figure-four", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-hip", "pull-in", 0.75, "your top leg steps over his hip"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot pushes off his hip")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.ashi.bottom.they-knee-line.finish-ankle-fast", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "the forearm must still be behind the Achilles", 1, true)],
    effects: [gain("you", "single-leg", 3), dial("them", "fatigue", 0.06), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm locks the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips bridge into the foot")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.ashi.bottom.they-knee-line.bailed-seated", "open-guard", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need space to shrimp out")],
    effects: [lose("you", "leg-entanglement"), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the heel and hook"), force("you", "hips", "near-shoulder", "twist", 0.6, "you shrimp back to seated")],
    beats: 1, effort: 0.22,
  }),

  // ashi top
  opt("opt.ashi.top.caught.knee-out-escape", "free-leg", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a base on the free leg"), needNo("them", "heel-exposed", "their heel control cannot already be fully set", true)],
    effects: [lose("them", "leg-entanglement"), lose("them", "heel-exposed"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["heel-hook", "re-pin-knee-line"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "you turn your toes out and the knee down"), force("you", "near-wrist", "near-ankle", "pry-open", 0.65, "you peel their foot off your hip")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.ashi.top.caught.backstep-pass", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.4, "their hook must be shallow enough to back-step"), needNo("them", "heel-exposed", "the heel must be free of their forearm", true)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["heel-hook", "sweep-hip-bump"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee turns out"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you back-step over their hook")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.ashi.top.caught.boot-and-stack", "posture-up", {
    needs: [needNo("them", "leg-entanglement", "their hips cannot already be under yours", true), needBody("them", "pressure", "<=", 0.6, "their grip must be shallow enough to boot")],
    effects: [lose("them", "single-leg"), dial("them", "base", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["kneebar", "heel-hook"],
    forces: [force("you", "near-ankle", "near-wrist", "push-away", 0.8, "you point your toes and drive the foot through"), force("you", "chest", "hips", "drive-down", 0.7, "your chest stacks their hips")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.ashi.top.caught.strip-heel-escape", "hide-heel", {
    needs: [needNo("them", "heel-exposed", "their heel grip cannot already be locked", true), needBody("you", "mobility", ">=", 0.4, "your free hand must be able to reach your own heel")],
    effects: [lose("them", "heel-exposed"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["heel-hook", "re-pin-knee-line"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.8, "you pull your heel to your own hip"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "you turn your knee out")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.ashi.top.caught.sit-back-reset", "posture-up", {
    needs: [needNo("them", "heel-exposed", "the heel must not yet be under their forearm", true)],
    effects: [lose("them", "leg-entanglement"), dial("you", "base", 0.15), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["heel-hook", "sweep-hip-bump"],
    forces: [force("you", "hips", "near-hip", "drive-down", 0.7, "you sit your hips back over your heels"), force("you", "near-wrist", "near-ankle", "pry-open", 0.55, "you peel their foot off your hip")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.ashi.top.caught.tap-reset", "disengage", {
    needs: [needCtl("them", "heel-exposed", "their heel hook or knee lock is already set", 2, true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.02)],
    counter: [],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you tap and stop the rotation")],
    beats: 1, effort: 0.05,
  }),

  // saddle bottom locked
  opt("opt.saddle.bottom.locked.inside-heel-hook", "heel-hook", {
    needs: [
      needCtl("you", "heel-exposed", "the heel must be under your armpit", 3, true),
      needCtl("you", "figure-four", "the figure-four clamp must hold the thigh", 3, true),
      needBody("you", "mobility", ">=", 0.4, "your hips must stay under his hips through the rotation"),
    ],
    effects: [gain("you", "heel-exposed", 3), dial("them", "fatigue", 0.1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["hide-heel", "pressure", "free-leg"],
    forces: [force("you", "near-arm", "near-heel", "twist", 0.85, "your torso rotates the heel"), force("you", "near-leg", "near-knee", "squeeze", 0.75, "your knees pinch the knee line")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.saddle.bottom.locked.kneebar", "kneebar", {
    needs: [
      needCtl("you", "figure-four", "the clamp must still hold the thigh", 2, true),
      needNo("you", "heel-exposed", "a straightening leg has no heel; the kneebar is the alternative", true),
    ],
    effects: [gain("you", "armbar-fulcrum", 2), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "hips", "near-knee", "lift", 0.85, "your hips bridge over the knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pull the ankle to your shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.saddle.bottom.locked.calf-slicer", "calf-slicer", {
    needs: [
      needCtl("you", "figure-four", "the thigh clamp must be secure", 2, true),
      needNo("them", "heel-exposed", "the leg must stay bent for the compression", true),
      needCtl("you", "single-leg", "the foot must be trapped against your chest", 1),
    ],
    effects: [gain("you", "figure-four", 2), dial("them", "fatigue", 0.08), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-leg", "near-leg", "squeeze", 0.8, "your shin presses behind his calf"), force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pull the foot to your chest")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.saddle.bottom.locked.estima-lock", "estima-lock", {
    needs: [
      needCtl("you", "figure-four", "the clamp must hold his thigh while the foot is rotated", 2, true),
      needCtl("you", "heel-exposed", "the foot must be exposed enough to clamp under your armpit", 1),
      needBody("them", "base", "<=", 0.55, "he cannot be standing tall over the clamp"),
    ],
    effects: [gain("you", "single-leg", 2), dial("them", "fatigue", 0.08), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-arm", "near-ankle", "twist", 0.8, "your armpit clamps his foot and your torso rotates the ankle"), force("you", "near-leg", "near-knee", "squeeze", 0.65, "your legs keep the knee from turning with the foot")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.saddle.bottom.locked.knee-slicer", "knee-slicer", {
    needs: [
      needCtl("you", "figure-four", "the thigh clamp must be secure", 2, true),
      needBody("them", "base", "<=", 0.6, "his leg must stay bent; a straight leg is a kneebar, not a slicer"),
    ],
    effects: [gain("you", "figure-four", 2), dial("them", "fatigue", 0.08), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-leg", "near-leg", "squeeze", 0.8, "your shin wedges behind his knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.65, "you fold the foot toward his buttock")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.saddle.bottom.locked.back-take-saddle", "back-take", {
    needs: [needCtl("you", "figure-four", "the clamp is the anchor as you sit up", 2, true), needBody("them", "square", "<=", 0.55, "his shoulders must be turning away")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-arm", "near-hip", "pull-in", 0.6, "you keep the leg as you sit up"), force("you", "chest", "back", "drag-across", 0.65, "your chest slides to his back")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.saddle.bottom.locked.to-ashi", "ashi-entry", {
    needs: [needCtl("you", "heel-exposed", "the heel must still be gripped", 2, true), needBody("them", "base", "<=", 0.55, "his knee must stay bent for the re-thread")],
    effects: [lose("you", "figure-four"), gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.7, "your outside leg goes back over his thigh"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your inside foot frames his hip")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.saddle.bottom.locked.bail-fifty", "fifty-entry", {
    needs: [needCtl("you", "heel-exposed", "the heel must still be gripped", 2, true), needBody("you", "mobility", ">=", 0.4, "your hips must follow his leg through the switch")],
    effects: [lose("you", "figure-four"), gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.65, "you keep the heel as the legs re-cross"), force("you", "hips", "near-hip", "twist", 0.6, "your hips turn with his leg")],
    beats: 1, effort: 0.26,
  }),

  // saddle hide heel
  opt("opt.saddle.bottom.they-hide-heel.re-expose-heel", "re-pin-knee-line", {
    needs: [needCtl("you", "figure-four", "the clamp must still hold the thigh", 2, true)],
    effects: [gain("you", "heel-exposed", 2), dial("them", "base", -0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.75, "you pull the toes toward your chest"), force("you", "near-ankle", "near-knee", "twist", 0.65, "you turn the knee back toward your armpit")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.saddle.bottom.they-hide-heel.kneebar-now", "kneebar", {
    needs: [needCtl("you", "figure-four", "the clamp must still hold the thigh", 2, true), needBody("them", "base", "<=", 0.55, "his knee must be straightening into the bridge")],
    effects: [gain("you", "armbar-fulcrum", 2), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "hips", "near-knee", "lift", 0.85, "your hips bridge over the knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pull the ankle to your shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.saddle.bottom.they-hide-heel.bail-ashi", "ashi-entry", {
    needs: [needCtl("you", "single-leg", "the foot must still be gripped", 1, true)],
    effects: [lose("you", "figure-four"), gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["free-leg", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.7, "your outside leg goes over the thigh"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your inside foot frames his hip")],
    beats: 1, effort: 0.24,
  }),

  // saddle top
  opt("opt.saddle.top.caught.early-knee-turn", "free-leg", {
    needs: [needNo("them", "heel-exposed", "the heel cannot already be under the armpit", true), needBody("you", "base", ">=", 0.35, "you need your hips above theirs to turn the knee")],
    effects: [lose("them", "leg-entanglement"), lose("them", "heel-exposed"), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.85, "you turn the knee down and out"), force("you", "near-wrist", "near-heel", "pull-in", 0.7, "you pull your heel toward your hip")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.saddle.top.caught.boot-and-turn", "posture-up", {
    needs: [needBody("them", "pressure", "<=", 0.6, "their grip must be shallow enough to boot"), needBody("you", "base", ">=", 0.3, "you need a free foot to step in")],
    effects: [lose("them", "single-leg"), dial("them", "base", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["kneebar", "heel-hook"],
    forces: [force("you", "near-ankle", "near-wrist", "push-away", 0.8, "you point the toes and drive through"), force("you", "near-knee", "near-leg", "drag-across", 0.7, "you turn the knee down and out")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.saddle.top.caught.strip-and-stand", "hide-heel", {
    needs: [needNo("them", "heel-exposed", "their heel grip cannot already be locked", true), needBody("you", "base", ">=", 0.3, "you need the free leg to post")],
    effects: [lose("them", "heel-exposed"), dial("you", "base", 0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.8, "you pull your heel to your hip"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot steps under you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.saddle.top.caught.tap-reset", "disengage", {
    needs: [needCtl("them", "heel-exposed", "the heel is under their armpit and the knee line is pinched", 3, true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.02)],
    counter: [],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you tap as soon as the heel is under the armpit")],
    beats: 1, effort: 0.05,
  }),

  // 50/50 heel control
  opt("opt.fifty.neutral.heel-control.outside-heel-hook", "heel-hook", {
    needs: [
      needCtl("you", "heel-exposed", "the heel must be under your forearm at your ribs", 3, true),
      needCtl("you", "leg-entanglement", "your knee line must point at his chest", 2, true),
    ],
    effects: [gain("you", "heel-exposed", 3), dial("them", "fatigue", 0.08), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "twist", 0.85, "you rotate the heel with your torso"), force("you", "near-leg", "near-knee", "squeeze", 0.7, "your legs keep the knee line")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.fifty.neutral.heel-control.straight-ankle", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "the foot must be pulled to your chest", 2, true), needCtl("you", "leg-entanglement", "the knee line must be kept", 2, true)],
    effects: [gain("you", "single-leg", 3), dial("them", "fatigue", 0.05), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["heel-hook", "free-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm blade bites the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips extend into the foot")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.fifty.neutral.heel-control.fifty-sweep", "sweep-50-50", {
    needs: [needCtl("you", "heel-exposed", "the heel grip is the lever as you sit up", 2, true), needBody("them", "base", "<=", 0.55, "his weight must be back off the trapped leg")],
    effects: [dial("them", "base", -0.3), gain("you", "near-hip-block", 1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.65, "you keep the heel as you sit up"), force("you", "far-leg", "near-knee", "lift", 0.8, "your outside leg lifts his knee")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.fifty.neutral.heel-control.backstep-pass", "pass-knee-slice", {
    needs: [needNo("them", "heel-exposed", "your own heel must be free before you turn", true), needBody("them", "mobility", "<=", 0.4, "his knee line must not yet be pinched")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["heel-hook", "sweep-50-50"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.6, "you pull your heel to your hip"), force("you", "near-knee", "near-leg", "drag-across", 0.75, "you turn the knee out and back-step")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.fifty.neutral.heel-control.to-saddle", "saddle-entry", {
    needs: [needCtl("you", "heel-exposed", "the heel must stay gripped as the knee turns", 2, true), needBody("them", "square", "<=", 0.55, "his knee must be bending down into the entry")],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "figure-four", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "far-ankle", "near-hip", "pull-in", 0.75, "your top leg steps over his hip"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot pushes off his hip")],
    beats: 2, effort: 0.32,
  }),

  // 50/50 they heel control
  opt("opt.fifty.neutral.they-heel-control.strip-heel-first", "hide-heel", {
    needs: [needNo("them", "heel-exposed", "their grip cannot already be locked", true), needBody("you", "mobility", ">=", 0.4, "you must be able to turn your knee out")],
    effects: [lose("them", "heel-exposed"), gain("you", "leg-entanglement", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["heel-hook", "re-pin-knee-line"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.8, "you pull your heel to your own hip"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "you turn your knee out and sit up")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.fifty.neutral.they-heel-control.counter-ankle", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "their foot must be in front of you", 1, true), needBody("you", "fatigue", "<=", 0.5, "you cannot race a set heel hook with tired hips")],
    effects: [gain("you", "single-leg", 2), dial("them", "fatigue", 0.06), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "your forearm slides behind their Achilles"), force("you", "hips", "near-ankle", "lift", 0.75, "your hips extend before they rotate")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.fifty.neutral.they-heel-control.stand-up-5050", "technical-stand-up", {
    needs: [needNo("them", "heel-exposed", "your heel must be clear before you stand", true), needBody("you", "base", ">=", 0.3, "you need the free leg to post")],
    effects: [lose("them", "leg-entanglement"), dial("you", "base", 0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "sweep-50-50"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "you turn the trapped knee out"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot steps under you")],
    beats: 2, effort: 0.3,
  }),

  // neutral
  opt("opt.fifty.neutral.neutral.sit-up-first", "heel-control", {
    needs: [needBody("you", "mobility", ">=", 0.45, "you must sit up on your hip before the grip"), needNo("them", "heel-exposed", "they cannot already have your heel", true)],
    effects: [gain("you", "heel-exposed", 2), dial("them", "base", -0.1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.8, "your forearm gets behind the heel"), force("you", "near-hip", "near-ankle", "push-away", 0.5, "your free hand posts behind you")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.fifty.neutral.neutral.stand-up-early", "technical-stand-up", {
    needs: [needNo("them", "heel-exposed", "they cannot already have your heel", true), needBody("you", "base", ">=", 0.3, "your free leg must have a base")],
    effects: [lose("them", "leg-entanglement"), dial("you", "base", 0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "sweep-50-50"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "you turn the trapped knee out"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.fifty.neutral.neutral.backstep-now", "pass-knee-slice", {
    needs: [needNo("them", "heel-exposed", "you must free your own heel first", true), needBody("them", "mobility", "<=", 0.4, "their grip must not be set")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "base", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-heel", "pull-in", 0.6, "you pull your heel to your hip"), force("you", "near-knee", "near-leg", "drag-across", 0.75, "you back-step over their hook")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.fifty.neutral.neutral.ankle-race", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "their foot must be reachable", 1, true), needNo("them", "heel-exposed", "their heel cannot already be locked", true)],
    effects: [gain("you", "single-leg", 2), dial("them", "fatigue", 0.06), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["heel-hook", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "your forearm slides behind their Achilles"), force("you", "hips", "near-ankle", "lift", 0.75, "your hips extend before they rotate")],
    beats: 1, effort: 0.3,
  }),

  // they standing
  opt("opt.fifty.neutral.they-standing.sit-up-take-ankle", "straight-ankle", {
    needs: [needCtl("you", "single-leg", "his foot must be within reach at your chest", 1, true), needBody("you", "mobility", ">=", 0.4, "you must sit up to get the forearm behind the Achilles")],
    effects: [gain("you", "single-leg", 2), dial("them", "base", -0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "your forearm locks the Achilles"), force("you", "hips", "near-ankle", "lift", 0.8, "your hips bridge into the foot")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.fifty.neutral.they-standing.banana-split", "banana-split", {
    needs: [
      needCtl("you", "leg-entanglement", "the trapped leg must stay hooked for the split", 2, true),
      needCtl("them", "single-leg", "his free leg must be extended and reachable above the knee", 1),
      needBody("them", "base", "<=", 0.8, "his base must be broken enough to hold the far thigh"),
    ],
    effects: [dial("them", "fatigue", 0.12), dial("you", "fatigue", 0.08), dial("them", "base", -0.15)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["technical-stand-up", "free-leg"],
    forces: [force("you", "near-leg", "near-knee", "drag-across", 0.8, "your leg hooks his trapped leg"), force("you", "far-arm", "far-knee", "pull-in", 0.75, "your arm pulls the far thigh across the groin")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.fifty.neutral.they-standing.switch-to-ashi", "ashi-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip must survive the switch", 1, true), needBody("them", "base", ">=", 0.4, "his weight must be on the trapped leg")],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "heel-exposed", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside leg crosses over his thigh"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot frames his hip")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.fifty.neutral.they-standing.stand-up", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip is kept as you stand", 1, true), needBody("you", "base", ">=", 0.3, "you need a hand and foot to post")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),
];

export const threats: ThreatSim[] = [
  threat("thr.slx.bottom.entered.stand-tall", "posture-up", {
    needs: [needBody("them", "base", ">=", 0.55, "he needs to stand tall on the trapped leg"), needBody("you", "base", "<=", 0.35, "your hips must still be under him")],
    counter: ["straight-ankle", "ashi-entry", "technical-stand-up"],
    forces: [force("them", "near-wrist", "near-ankle", "pry-open", 0.7, "his free hand pries your ankle grip"), force("them", "near-knee", "near-leg", "drag-across", 0.65, "he turns the trapped knee out")],
    effort: 0.36,
  }),
  threat("thr.slx.bottom.standing-tall.strip-and-back-out", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.55, "he needs a standing base"), needCtl("them", "single-leg", "he has your ankle grip broken")],
    counter: ["ashi-entry", "re-pin-knee-line", "technical-stand-up"],
    forces: [force("them", "near-wrist", "near-ankle", "pry-open", 0.75, "he strips your ankle grip"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "he steps his foot back")],
    effort: 0.34,
  }),
  threat("thr.slx.bottom.standing-tall.knee-cut", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs his free knee over your thigh"), needBody("you", "mobility", "<=", 0.4, "your hook must be slipping")],
    counter: ["re-pin-knee-line", "ashi-entry"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "his free knee cuts through your half-hook"), force("them", "near-wrist", "near-hip", "drive-down", 0.55, "his hand pins your hip")],
    effort: 0.36,
  }),
  threat("thr.slx.bottom.standing-tall.ankle-turn", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a standing base"), needCtl("them", "single-leg", "he turns the trapped toes and ankle")],
    counter: ["re-pin-knee-line", "straight-ankle"],
    forces: [force("them", "near-ankle", "near-wrist", "twist", 0.75, "he turns the toes inward"), force("them", "near-heel", "near-ankle", "pull-in", 0.65, "his heel slides off your forearm")],
    effort: 0.34,
  }),
  threat("thr.slx.top.caught.sweep", "sweep-x", {
    needs: [needCtl("them", "leg-entanglement", "their hook is on your knee"), needCtl("them", "single-leg", "they have your ankle")],
    counter: ["free-leg", "pass-knee-slice", "posture-up"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "they pull your ankle in"), force("them", "near-ankle", "near-leg", "lift", 0.85, "their hook lifts your knee")],
    effort: 0.38,
  }),
  threat("thr.slx.top.caught.ankle", "straight-ankle", {
    needs: [needCtl("them", "single-leg", "they have your ankle at their chest"), needCtl("them", "leg-entanglement", "their knee line is pinned")],
    counter: ["free-leg", "posture-up"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.85, "their forearm bites your Achilles"), force("them", "hips", "near-ankle", "lift", 0.8, "their hips extend")],
    effort: 0.4,
  }),
  threat("thr.slx.top.caught.knee", "kneebar", {
    needs: [needCtl("them", "leg-entanglement", "your knee is clamped"), needBody("you", "base", ">=", 0.3, "your leg must straighten into the bridge")],
    counter: ["free-leg", "pass-knee-slice"],
    forces: [force("them", "hips", "near-knee", "lift", 0.85, "their hips bridge over your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.7, "they pull your ankle to their shoulder")],
    effort: 0.4,
  }),
  threat("thr.ashi.bottom.they-knee-line.stand-up", "posture-up", {
    needs: [needBody("them", "base", ">=", 0.55, "he needs to stand tall"), needBody("you", "base", "<=", 0.4, "your hips must still be flat")],
    counter: ["re-pin-knee-line", "saddle-entry", "straight-ankle"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "he turns the trapped knee out"), force("them", "near-wrist", "near-ankle", "pry-open", 0.7, "his free hand strips your foot")],
    effort: 0.38,
  }),
  threat("thr.ashi.bottom.they-knee-line.backstep", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a base to back-step"), needBody("them", "mobility", ">=", 0.5, "he must free the knee first")],
    counter: ["saddle-entry", "open-guard"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "he frees the knee and steps the leg behind your hook"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "he circles to your side")],
    effort: 0.36,
  }),
  threat("thr.ashi.bottom.they-knee-line.strip-heel", "hide-heel", {
    needs: [needCtl("them", "single-leg", "he pulls the heel to his hip"), needBody("them", "pressure", ">=", 0.5, "he drops his weight onto your legs")],
    counter: ["straight-ankle", "re-pin-knee-line"],
    forces: [force("them", "near-wrist", "near-heel", "pull-in", 0.85, "he pulls the heel to his hip"), force("them", "hips", "near-hip", "drive-down", 0.7, "he sits his weight on your legs")],
    effort: 0.38,
  }),
  threat("thr.ashi.top.caught.outside-heel", "heel-hook", {
    needs: [needCtl("them", "heel-exposed", "their forearm is behind your heel"), needCtl("them", "leg-entanglement", "their knee line is pinned")],
    counter: ["free-leg", "hide-heel", "pass-knee-slice"],
    forces: [force("them", "near-wrist", "near-heel", "twist", 0.85, "they rotate your heel with their torso"), force("them", "near-leg", "near-knee", "squeeze", 0.7, "their legs pinch the knee line")],
    effort: 0.4,
  }),
  threat("thr.ashi.top.caught.kneebar", "kneebar", {
    needs: [needCtl("them", "leg-entanglement", "your knee is clamped"), needNo("you", "heel-exposed", "your leg must straighten into the bridge")],
    counter: ["free-leg", "posture-up"],
    forces: [force("them", "hips", "near-knee", "lift", 0.85, "their hips bridge over your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.7, "they pull your ankle to their shoulder")],
    effort: 0.4,
  }),
  threat("thr.ashi.top.caught.ankle", "straight-ankle", {
    needs: [needCtl("them", "single-leg", "they have your foot at their chest"), needCtl("them", "leg-entanglement", "their knee line is pinned")],
    counter: ["hide-heel", "posture-up"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.85, "their forearm bites your Achilles"), force("them", "hips", "near-ankle", "lift", 0.8, "their hips extend")],
    effort: 0.4,
  }),
  threat("thr.ashi.top.caught.sweep", "sweep-hip-bump", {
    needs: [needCtl("them", "leg-entanglement", "their hook is on your knee"), needBody("them", "base", ">=", 0.4, "they need to turn their hips under you")],
    counter: ["pass-knee-slice", "posture-up"],
    forces: [force("them", "near-ankle", "near-leg", "drag-across", 0.75, "they lift your trapped knee"), force("them", "hips", "near-hip", "lift", 0.8, "their hips drive under you")],
    effort: 0.38,
  }),
  threat("thr.ashi.top.caught.toe-hold", "toe-hold", {
    needs: [needCtl("them", "single-leg", "they have your foot"), needCtl("them", "figure-four", "they figure-four the foot")],
    counter: ["hide-heel", "posture-up"],
    forces: [force("them", "near-wrist", "near-ankle", "twist", 0.8, "they twist your foot toward the little toe"), force("them", "near-leg", "near-knee", "squeeze", 0.65, "their legs keep the knee line")],
    effort: 0.38,
  }),
  threat("thr.ashi.top.caught.saddle", "saddle-entry", {
    needs: [needCtl("them", "leg-entanglement", "they have the ashi hook"), needCtl("them", "heel-exposed", "they control the heel")],
    counter: ["free-leg", "hide-heel"],
    forces: [force("them", "far-ankle", "near-hip", "pull-in", 0.8, "their top leg crosses your hip"), force("them", "near-ankle", "near-hip", "push-away", 0.55, "their inside foot pushes off your hip")],
    effort: 0.4,
  }),
  threat("thr.saddle.bottom.they-hide-heel.clear-and-stand", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a base to stand"), needCtl("them", "single-leg", "he strips your foot")],
    counter: ["re-pin-knee-line", "kneebar", "ashi-entry"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "he straightens and turns the knee out"), force("them", "near-wrist", "near-ankle", "pry-open", 0.7, "he strips your foot")],
    effort: 0.38,
  }),
  threat("thr.saddle.bottom.they-hide-heel.backstep", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a base to back-step"), needCtl("them", "leg-entanglement", "he frees the knee from your clamp")],
    counter: ["re-pin-knee-line", "ashi-entry"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "he steps the trapped leg over your clamp"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "he circles to your side")],
    effort: 0.38,
  }),
  threat("thr.saddle.bottom.they-hide-heel.counter-kneebar", "kneebar", {
    needs: [needNo("you", "heel-exposed", "your heel must be out of the armpit"), needCtl("them", "single-leg", "he traps your ankle under his arm")],
    counter: ["kneebar", "re-pin-knee-line"],
    forces: [force("them", "hips", "near-knee", "lift", 0.85, "he bridges into your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.7, "he pulls your ankle to his shoulder")],
    effort: 0.4,
  }),
  threat("thr.saddle.top.caught.inside-heel", "heel-hook", {
    needs: [needCtl("them", "heel-exposed", "the heel is under their armpit"), needCtl("them", "figure-four", "their clamp holds your thigh")],
    counter: ["free-leg", "posture-up", "hide-heel"],
    forces: [force("them", "near-arm", "near-heel", "twist", 0.9, "their torso rotates your heel"), force("them", "near-leg", "near-knee", "squeeze", 0.8, "their knees pinch the knee line")],
    effort: 0.4,
  }),
  threat("thr.saddle.top.caught.kneebar", "kneebar", {
    needs: [needCtl("them", "leg-entanglement", "your knee is clamped"), needNo("you", "heel-exposed", "your leg must straighten into the bridge")],
    counter: ["free-leg", "posture-up"],
    forces: [force("them", "hips", "near-knee", "lift", 0.85, "their hips bridge over your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.7, "they pull your ankle to their shoulder")],
    effort: 0.4,
  }),
  threat("thr.fifty.neutral.heel-control.they-stand", "technical-stand-up", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs to stand with the leg trapped"), needBody("you", "base", "<=", 0.4, "your hips must still be on the mat")],
    counter: ["sweep-50-50", "pass-knee-slice"],
    forces: [force("them", "near-ankle", "near-hip", "push-away", 0.6, "he stands up with your leg"), force("them", "near-wrist", "near-ankle", "pull-in", 0.55, "he keeps the entanglement")],
    effort: 0.36,
  }),
  threat("thr.fifty.neutral.they-heel-control.heel-hook", "heel-hook", {
    needs: [needCtl("them", "heel-exposed", "their forearm is behind your heel"), needCtl("them", "leg-entanglement", "the 50/50 is set")],
    counter: ["hide-heel", "straight-ankle", "technical-stand-up"],
    forces: [force("them", "near-wrist", "near-heel", "twist", 0.85, "they rotate your heel with their torso"), force("them", "near-leg", "near-knee", "squeeze", 0.7, "their legs keep the knee line")],
    effort: 0.4,
  }),
  threat("thr.fifty.neutral.they-heel-control.sweep", "sweep-50-50", {
    needs: [needCtl("them", "heel-exposed", "they have your heel"), needBody("them", "base", ">=", 0.4, "they need to turn their hips over the leg")],
    counter: ["technical-stand-up", "hide-heel"],
    forces: [force("them", "far-leg", "near-knee", "lift", 0.8, "their outside leg lifts your knee"), force("them", "hips", "near-hip", "lift", 0.75, "their hips turn over your leg")],
    effort: 0.38,
  }),
  threat("thr.fifty.neutral.neutral.they-sit-up", "heel-control", {
    needs: [needBody("them", "mobility", ">=", 0.4, "they must sit up on a hip"), needNo("you", "heel-exposed", "they cannot already have your heel")],
    counter: ["heel-control"],
    forces: [force("them", "near-wrist", "near-heel", "pull-in", 0.8, "their forearm gets behind your heel"), force("them", "near-hip", "near-ankle", "push-away", 0.5, "their free hand posts behind them")],
    effort: 0.36,
  }),
  threat("thr.fifty.neutral.neutral.backstep", "pass-knee-slice", {
    needs: [needNo("you", "heel-exposed", "their heel must be free"), needBody("them", "base", ">=", 0.4, "they need a base to back-step")],
    counter: ["heel-control", "technical-stand-up"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "they turn the trapped knee out"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "they step the leg over your hook")],
    effort: 0.36,
  }),
  threat("thr.fifty.neutral.they-standing.step-out", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a standing base"), needCtl("them", "single-leg", "he controls the ankle")],
    counter: ["straight-ankle", "ashi-entry", "technical-stand-up"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "he turns the knee out"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "he steps the leg back over your hook")],
    effort: 0.36,
  }),
  threat("thr.fifty.neutral.they-standing.kick-through", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a standing base"), needBody("them", "pressure", ">=", 0.5, "he must drive the leg through")],
    counter: ["ashi-entry", "technical-stand-up"],
    forces: [force("them", "near-ankle", "near-hip", "drive-down", 0.8, "he drives the trapped leg through your hooks"), force("them", "near-ankle", "near-hip", "pull-in", 0.6, "he steps over your hips")],
    effort: 0.38,
  }),
];
