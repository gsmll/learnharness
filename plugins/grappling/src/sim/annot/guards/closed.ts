import type { OptionSim, SituationSim, ThreatSim } from "../../types.ts";
import { ctl, dial, force, gain, head, lose, needBody, needCtl, needHead, needNo, opt, situation, threat } from "./helpers.ts";

/** Closed guard, bottom and top, plus the finishes and taps. */
export const situations: SituationSim[] = [
  situation("sit.closed.bottom.posture-broken", [
    ctl("you", "closed-guard", 3), ctl("you", "posture-break", 2), ctl("you", "head-control", 3),
    ctl("them", "frame-hip", 1), ctl("them", "chest-pressure", 1),
  ], { posture: 0.6, base: 0.55, square: 0.8, pressure: 0.45, mobility: 0.75, head: "above" },
  { posture: 0.15, base: 0.35, square: 0.55, pressure: 0.3, mobility: 0.35, head: "below" }),

  situation("sit.closed.bottom.they-postured", [
    ctl("you", "closed-guard", 2), ctl("you", "frame-bicep", 1),
    ctl("them", "frame-hip", 2),
  ], { posture: 0.35, base: 0.5, square: 0.7, pressure: 0.3, mobility: 0.65, head: "below" },
  { posture: 0.9, base: 0.75, square: 0.7, pressure: 0.5, mobility: 0.5, head: "above" }),

  situation("sit.closed.bottom.wrist-control", [
    ctl("you", "closed-guard", 3), ctl("you", "two-on-one", 3),
  ], { posture: 0.55, base: 0.55, square: 0.75, pressure: 0.4, mobility: 0.7, head: "above" },
  { posture: 0.5, base: 0.6, square: 0.6, pressure: 0.35, mobility: 0.4, head: "neutral" }),

  situation("sit.closed.bottom.overhook-angle", [
    ctl("you", "closed-guard", 3), ctl("you", "overhook", 3), ctl("them", "frame-hip", 1),
  ], { posture: 0.7, base: 0.6, square: 0.45, pressure: 0.5, mobility: 0.7, head: "inside" },
  { posture: 0.45, base: 0.5, square: 0.55, pressure: 0.4, mobility: 0.45, head: "outside" }),

  situation("sit.closed.bottom.head-low", [
    ctl("you", "closed-guard", 3), ctl("you", "guillotine-grip", 2), ctl("you", "head-control", 2),
    ctl("them", "frame-hip", 1),
  ], { posture: 0.6, base: 0.5, square: 0.75, pressure: 0.5, mobility: 0.7, head: "above" },
  { posture: 0.1, base: 0.3, square: 0.5, pressure: 0.3, mobility: 0.3, head: "below" }),

  situation("sit.closed.bottom.stacked", [
    ctl("you", "closed-guard", 2), ctl("them", "chest-pressure", 3), ctl("them", "near-hip-block", 2),
  ], { posture: 0.2, base: 0.15, square: 0.35, pressure: 0.15, mobility: 0.25, head: "below" },
  { posture: 0.8, base: 0.7, square: 0.8, pressure: 0.9, mobility: 0.55, head: "above" }),

  situation("sit.closed.bottom.they-opening", [
    ctl("you", "closed-guard", 2), ctl("them", "frame-hip", 2), ctl("them", "near-hip-block", 1),
  ], { posture: 0.4, base: 0.3, square: 0.7, pressure: 0.2, mobility: 0.5, head: "below" },
  { posture: 0.85, base: 0.6, square: 0.75, pressure: 0.45, mobility: 0.6, head: "above" }),

  situation("sit.closed.bottom.tap-triangle", [
    ctl("you", "triangle-lock", 3), ctl("you", "head-control", 2), ctl("them", "frame-neck", 1),
  ], { posture: 0.7, base: 0.5, square: 0.6, pressure: 0.7, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.05, square: 0.3, pressure: 0.05, mobility: 0.05, fatigue: 0.65, head: "below" }),

  situation("sit.closed.bottom.tap-armbar-guard", [
    ctl("you", "armbar-fulcrum", 3), ctl("you", "two-on-one", 3),
  ], { posture: 0.65, base: 0.5, square: 0.6, pressure: 0.6, mobility: 0.5, head: "above" },
  { posture: 0.2, base: 0.1, square: 0.25, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.closed.bottom.tap-kimura", [
    ctl("you", "kimura-grip", 3), ctl("you", "figure-four", 3),
  ], { posture: 0.65, base: 0.55, square: 0.4, pressure: 0.55, mobility: 0.5, head: "above" },
  { posture: 0.2, base: 0.2, square: 0.3, pressure: 0.1, mobility: 0.1, fatigue: 0.65, head: "below" }),

  situation("sit.closed.bottom.tap-omoplata", [
    ctl("you", "leg-entanglement", 3), ctl("you", "arm-isolated", 3),
  ], { posture: 0.7, base: 0.55, square: 0.45, pressure: 0.6, mobility: 0.55, head: "above" },
  { posture: 0.15, base: 0.15, square: 0.25, pressure: 0.1, mobility: 0.1, fatigue: 0.65, head: "below" }),

  situation("sit.closed.bottom.tap-guillotine", [
    ctl("you", "guillotine-grip", 3), ctl("you", "closed-guard", 2),
  ], { posture: 0.65, base: 0.5, square: 0.7, pressure: 0.6, mobility: 0.45, head: "above" },
  { posture: 0.1, base: 0.15, square: 0.35, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.closed.bottom.tap-gogoplata", [
    ctl("you", "triangle-lock", 3), ctl("you", "head-control", 3),
  ], { posture: 0.65, base: 0.5, square: 0.55, pressure: 0.65, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.3, pressure: 0.05, mobility: 0.05, fatigue: 0.65, head: "below" }),

  situation("sit.closed.top.postured", [
    ctl("you", "frame-hip", 2), ctl("them", "closed-guard", 3),
  ], { posture: 0.9, base: 0.8, square: 0.8, pressure: 0.5, mobility: 0.6, head: "above" },
  { posture: 0.5, base: 0.45, square: 0.7, pressure: 0.35, mobility: 0.6, head: "below" }),

  situation("sit.closed.top.posture-broken-by-them", [
    ctl("them", "head-control", 3), ctl("them", "closed-guard", 3),
  ], { posture: 0.15, base: 0.35, square: 0.5, pressure: 0.2, mobility: 0.4, head: "below" },
  { posture: 0.65, base: 0.55, square: 0.7, pressure: 0.55, mobility: 0.65, head: "above" }),

  situation("sit.closed.top.arm-trapped", [
    ctl("them", "two-on-one", 2), ctl("them", "closed-guard", 2), ctl("you", "frame-hip", 1),
  ], { posture: 0.1, base: 0.25, square: 0.35, pressure: 0.1, mobility: 0.3, head: "below" },
  { posture: 0.7, base: 0.5, square: 0.7, pressure: 0.6, mobility: 0.7, head: "above" }),

  situation("sit.closed.top.standing-base", [
    ctl("you", "frame-hip", 2), ctl("them", "closed-guard", 3),
  ], { posture: 0.9, base: 0.45, square: 0.75, pressure: 0.4, mobility: 0.6, head: "above" },
  { posture: 0.5, base: 0.4, square: 0.65, pressure: 0.35, mobility: 0.55, head: "below" }),

  situation("sit.closed.top.tapped-triangle", [
    ctl("them", "triangle-lock", 3), ctl("them", "head-control", 2),
  ], { posture: 0.05, base: 0.05, square: 0.2, pressure: 0.05, mobility: 0.05, fatigue: 0.7, head: "below" },
  { posture: 0.7, base: 0.5, square: 0.6, pressure: 0.7, mobility: 0.4, head: "above" }),

  situation("sit.closed.top.tapped-armbar-guard", [
    ctl("them", "armbar-fulcrum", 3), ctl("them", "two-on-one", 3),
  ], { posture: 0.15, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.65, base: 0.5, square: 0.6, pressure: 0.6, mobility: 0.5, head: "above" }),

  situation("sit.closed.top.tapped-omoplata", [
    ctl("them", "leg-entanglement", 3), ctl("them", "arm-isolated", 3),
  ], { posture: 0.15, base: 0.15, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.65, head: "below" },
  { posture: 0.7, base: 0.55, square: 0.45, pressure: 0.6, mobility: 0.55, head: "above" }),

  situation("sit.closed.top.tapped-guillotine", [
    ctl("them", "guillotine-grip", 3), ctl("them", "closed-guard", 2),
  ], { posture: 0.1, base: 0.15, square: 0.3, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.65, base: 0.5, square: 0.7, pressure: 0.6, mobility: 0.45, head: "above" }),
];

export const options: OptionSim[] = [
  // posture-broken
  opt("opt.closed.bottom.posture-broken.triangle", "triangle", {
    needs: [
      needCtl("you", "posture-break", "his head is already pulled below your chest line; without it he postures out of the entry", 2, true),
      needNo("them", "inside-position", "one of his arms must be out and one in, or there is no neck to close the triangle on"),
      needBody("you", "mobility", ">=", 0.5, "your hips must pivot to the 45-degree angle before the leg locks"),
    ],
    effects: [gain("you", "triangle-lock", 3), dial("them", "posture", -0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["stack", "posture-up", "strip-grip"],
    forces: [force("you", "near-leg", "neck", "squeeze", 0.85, "your near leg closes on his neck"), force("them", "near-arm", "chest", "push-away", 0.5, "his near arm pries at your leg")],
    beats: 2, effort: 0.35,
  }),
  opt("opt.closed.bottom.posture-broken.armbar", "armbar", {
    needs: [
      needCtl("you", "two-on-one", "you need both hands on the wrist so the elbow stays over your hip", 2, true),
      needCtl("you", "posture-break", "if his head comes up he stacks before the leg crosses his face", 1),
      needBody("you", "mobility", ">=", 0.55, "pivoting your hips out is what puts the elbow on the fulcrum"),
    ],
    effects: [gain("you", "armbar-fulcrum", 3), dial("them", "posture", -0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["stack", "posture-up", "strip-grip"],
    forces: [force("you", "near-hip", "near-elbow", "lift", 0.8, "your hip lifts into his elbow"), force("you", "near-leg", "chest", "squeeze", 0.7, "your thigh pinches his shoulder")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.closed.bottom.posture-broken.arm-drag-back", "arm-drag", {
    needs: [
      needCtl("you", "two-on-one", "the dragged wrist must cross your centreline, or he squares back", 2, true),
      needBody("you", "mobility", ">=", 0.55, "your hips must slide out beside his arm before you sit up"),
    ],
    effects: [gain("you", "underhook", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["posture-up", "strip-grip", "pass-torreando"],
    forces: [force("you", "near-wrist", "near-wrist", "drag-across", 0.75, "you drag his wrist across your chest"), force("you", "far-wrist", "far-elbow", "pull-in", 0.6, "your other hand pulls his triceps in")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.posture-broken.sit-to-overhook", "angle-off", {
    needs: [
      needCtl("you", "head-control", "you need his head controlled to sit up without eating a guillotine", 2, true),
      needCtl("you", "overhook", "the overhook is the whole point of the angle", 2),
      needBody("you", "mobility", ">=", 0.5, "you have to hip out to the overhook side"),
    ],
    effects: [gain("you", "overhook", 3), dial("you", "square", -0.2), head("you", "inside")],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["posture-up", "stack"],
    forces: [force("you", "near-shoulder", "near-arm", "pull-in", 0.7, "you clamp his near arm with the overhook"), force("them", "chest", "near-shoulder", "drive-down", 0.5, "he drives down as you sit up")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.closed.bottom.posture-broken.grip-wrist", "two-on-one", {
    needs: [needCtl("you", "closed-guard", "your legs keep him close while both hands leave the head", 2, true)],
    effects: [gain("you", "two-on-one", 3), lose("you", "head-control")],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["strip-grip", "posture-up"],
    forces: [force("you", "near-wrist", "near-wrist", "pull-in", 0.7, "you pin his wrist to your ribs"), force("them", "far-wrist", "near-hip", "push-away", 0.45, "his free hand posts on your hip")],
    beats: 1, effort: 0.18,
  }),
  opt("opt.closed.bottom.posture-broken.hold-and-tire", "pressure", {
    needs: [needCtl("you", "head-control", "without the head tie he rebuilds posture immediately", 2, true)],
    effects: [gain("you", "posture-break", 1), dial("you", "fatigue", -0.03), dial("them", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["posture-up", "break-posture"],
    forces: [force("you", "near-wrist", "head", "pull-in", 0.6, "your hands hold his head to your chest"), force("you", "near-leg", "back", "squeeze", 0.6, "your legs squeeze his ribs")],
    beats: 1, effort: 0.12,
  }),

  // they-postured
  opt("opt.closed.bottom.they-postured.break-posture-climb", "break-posture", {
    needs: [
      needCtl("you", "closed-guard", "the leg climb only works with the ankles locked", 2, true),
      needBody("them", "posture", ">=", 0.7, "he is upright, so the hips must climb before the head pull"),
      needBody("you", "mobility", ">=", 0.45, "you have to walk your hips up his back"),
    ],
    effects: [gain("you", "posture-break", 2), dial("them", "posture", -0.3), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["posture-up", "base-out", "stand-up"],
    forces: [force("you", "hips", "back", "drive-forward", 0.7, "your hips climb his back"), force("you", "near-wrist", "near-wrist", "pull-in", 0.65, "you pull his elbows toward your hips")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.closed.bottom.they-postured.hip-bump", "sweep-hip-bump", {
    needs: [
      needCtl("you", "closed-guard", "you need the legs to snap his base as you sit up", 2, true),
      needCtl("you", "overhook", "the tight overhook across his back is what stops the far post", 2),
      needBody("them", "base", "<=", 0.65, "his base must be tall or shifted forward for the bump to take it"),
    ],
    effects: [gain("you", "overhook", 3), dial("them", "base", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["base-out", "sprawl", "stack"],
    forces: [force("you", "hips", "near-hip", "lift", 0.8, "your hips bump through his base"), force("you", "far-arm", "back", "pull-in", 0.6, "your overhook pulls his back to you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.they-postured.scissor", "sweep-scissor", {
    needs: [
      needCtl("you", "closed-guard", "the closed legs are the spring for the scissor", 2, true),
      needCtl("you", "two-on-one", "one of his arms must be controlled so he cannot post on that side", 1),
      needBody("them", "base", "<=", 0.7, "the sweep needs his weight forward enough to roll over the shin"),
    ],
    effects: [gain("you", "two-on-one", 2), dial("them", "base", -0.25), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["stand-up", "pass-knee-slice", "pass-torreando"],
    forces: [force("you", "near-leg", "chest", "push-away", 0.8, "your shin drives across his belly"), force("you", "far-leg", "near-knee", "drag-across", 0.7, "your top leg chops his knee across")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.closed.bottom.they-postured.flower-sweep", "flower-sweep", {
    needs: [
      needCtl("you", "two-on-one", "his near wrist must be trapped against your chest or he posts", 2, true),
      needCtl("you", "foot-on-hip", "the same-side foot on his hip is the pendulum's pivot", 2),
      needBody("you", "mobility", ">=", 0.55, "the pendulum needs your hips off the mat and shrimped to the angle"),
    ],
    effects: [gain("you", "two-on-one", 3), dial("them", "base", -0.35), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["stand-up", "strip-grip", "base-out", "pass-torreando"],
    forces: [force("you", "far-arm", "far-knee", "pull-in", 0.75, "your far arm hooks his knee"), force("you", "near-leg", "far-knee", "drag-across", 0.8, "your leg swings his knee over the trapped arm")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.closed.bottom.they-postured.wrist-control-grips", "hand-fight", {
    needs: [needCtl("you", "closed-guard", "the legs keep him from stepping back while your hands work", 2, true)],
    effects: [gain("you", "two-on-one", 3), dial("them", "posture", -0.1), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["strip-grip", "stack"],
    forces: [force("you", "near-wrist", "near-wrist", "pull-in", 0.65, "you cup and pull his posted wrist"), force("them", "far-wrist", "near-hip", "push-away", 0.4, "his free hand frames your hip")],
    beats: 1, effort: 0.16,
  }),
  opt("opt.closed.bottom.they-postured.open-guard-retain", "open-guard", {
    needs: [
      needCtl("you", "closed-guard", "you must unlock on your own schedule, not his", 2, true),
      needCtl("you", "foot-on-hip", "the feet must land on his hips as the ankles open", 1),
    ],
    effects: [gain("you", "foot-on-hip", 2), lose("you", "closed-guard"), dial("you", "square", 0.1)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["pass-knee-slice", "pass-torreando", "pressure"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.7, "your feet push his hips away"), force("you", "near-wrist", "near-wrist", "pull-in", 0.5, "you take wrist control as you sit up")],
    beats: 1, effort: 0.2,
  }),

  // wrist-control
  opt("opt.closed.bottom.wrist-control.kimura", "kimura", {
    needs: [
      needCtl("you", "two-on-one", "the wrist must be pinned to your chest before the figure-four closes", 2, true),
      needCtl("you", "closed-guard", "your legs keep his hips from stepping out of the shoulder lock", 1),
      needBody("you", "mobility", ">=", 0.5, "you have to hip out and sit up to turn the shoulder"),
    ],
    effects: [gain("you", "kimura-grip", 3), gain("you", "figure-four", 3), dial("them", "posture", -0.2)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["posture-up", "strip-grip", "stack"],
    forces: [force("you", "near-wrist", "near-wrist", "twist", 0.8, "you rotate his wrist behind his back"), force("you", "far-arm", "near-elbow", "pull-in", 0.6, "your figure-four traps his elbow")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.wrist-control.armbar", "armbar", {
    needs: [
      needCtl("you", "two-on-one", "both hands on the wrist keep the elbow over your hip", 2, true),
      needBody("you", "mobility", ">=", 0.55, "you must pivot your hips to bring the leg across the face"),
    ],
    effects: [gain("you", "armbar-fulcrum", 3), dial("them", "posture", -0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["posture-up", "stack"],
    forces: [force("you", "near-leg", "chest", "squeeze", 0.75, "your leg cuts across his face"), force("you", "near-hip", "near-elbow", "lift", 0.7, "your hip lifts into the elbow")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.wrist-control.omoplata", "omoplata", {
    needs: [
      needCtl("you", "two-on-one", "the wrist stays pinned so his shoulder cannot roll out", 2, true),
      needHead("you", "above", "your head must stay above his shoulder as you sit up"),
      needBody("you", "mobility", ">=", 0.55, "the leg has to swing over his back, not around it"),
    ],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "arm-isolated", 3), dial("them", "square", -0.3)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["stack", "roll-turtle", "pass-torreando", "strip-grip"],
    forces: [force("you", "near-leg", "far-shoulder", "drag-across", 0.8, "your leg swings over his shoulder"), force("you", "near-wrist", "near-wrist", "pull-in", 0.65, "you pull his arm across your hip")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.closed.bottom.wrist-control.arm-drag-back", "arm-drag", {
    needs: [
      needCtl("you", "two-on-one", "the wrist is the handle that turns him away", 2, true),
      needBody("you", "mobility", ">=", 0.5, "you must slide your hips out behind his arm"),
    ],
    effects: [gain("you", "underhook", 2), dial("them", "square", -0.25), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["strip-grip", "posture-up"],
    forces: [force("you", "near-wrist", "near-wrist", "drag-across", 0.75, "you drag the wrist across your chest"), force("you", "far-wrist", "far-elbow", "pull-in", 0.6, "your other hand pulls his triceps")],
    beats: 2, effort: 0.3,
  }),

  // overhook-angle
  opt("opt.closed.bottom.overhook-angle.omoplata", "omoplata", {
    needs: [
      needCtl("you", "overhook", "the overhook pins the shoulder you are about to leg-lock", 2, true),
      needBody("you", "square", "<=", 0.6, "the 45-degree angle is the entry; square hips cannot swing the leg over"),
      needBody("you", "mobility", ">=", 0.55, "you have to sit up and bring the hips forward"),
    ],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "arm-isolated", 3), dial("them", "posture", -0.15)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["stack", "base-out", "strip-grip", "posture-up"],
    forces: [force("you", "near-leg", "far-shoulder", "drag-across", 0.85, "your leg rides over his shoulder"), force("you", "near-wrist", "far-hip", "pull-in", 0.5, "your hand controls his far hip")],
    beats: 2, effort: 0.35,
  }),
  opt("opt.closed.bottom.overhook-angle.back-take", "back-take", {
    needs: [
      needCtl("you", "overhook", "the overhook is your lever behind his arm", 2, true),
      needBody("you", "mobility", ">=", 0.55, "you have to hip out and follow with the shoulder"),
    ],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["posture-up", "base-out"],
    forces: [force("you", "near-shoulder", "near-arm", "drive-forward", 0.7, "your shoulder follows behind his arm"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "your outside foot posts to hip out")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.closed.bottom.overhook-angle.armbar", "armbar", {
    needs: [
      needCtl("you", "two-on-one", "the wrist must stay in your hands as the legs open", 2, true),
      needCtl("you", "overhook", "the overhook keeps his elbow above your hip", 1),
    ],
    effects: [gain("you", "armbar-fulcrum", 3), dial("you", "mobility", -0.05), dial("them", "posture", -0.1)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["stack", "strip-grip", "posture-up"],
    forces: [force("you", "far-leg", "neck", "squeeze", 0.75, "your far leg pins his neck line"), force("you", "near-hip", "near-elbow", "lift", 0.75, "your hip lifts the elbow")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.overhook-angle.gogoplata", "gogoplata", {
    needs: [
      needCtl("you", "overhook", "the near arm must stay trapped against your chest", 3, true),
      needBody("you", "mobility", ">=", 0.55, "you need the hip mobility to bring the shin across the throat"),
      needBody("them", "posture", "<=", 0.6, "his posture must be broken enough to bring the leg high"),
    ],
    effects: [gain("you", "triangle-lock", 2), gain("you", "head-control", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1), dial("you", "base", -0.04)],
    counter: ["posture-up", "stack"],
    forces: [force("you", "near-leg", "neck", "drag-across", 0.8, "your shin slides across the front of his throat"), force("you", "far-arm", "head", "pull-in", 0.7, "your hands pull his head into the shin")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.closed.bottom.overhook-angle.reclose-flat", "closed-guard", {
    needs: [needCtl("you", "closed-guard", "the ankles stay crossed while you turn square", 1, true)],
    effects: [gain("you", "closed-guard", 2), dial("you", "square", 0.2), lose("you", "overhook")],
    fail: [dial("you", "fatigue", 0.03)],
    counter: ["posture-up"],
    forces: [force("you", "hips", "far-hip", "twist", 0.5, "you turn your hips back square"), force("you", "near-leg", "back", "pull-in", 0.55, "your legs pull him back in")],
    beats: 1, effort: 0.15,
  }),

  // head-low
  opt("opt.closed.bottom.head-low.guillotine", "guillotine", {
    needs: [
      needCtl("you", "guillotine-grip", "the neck must already be wrapped with the forearm under the chin", 2, true),
      needCtl("you", "closed-guard", "the closed legs are the power source for the finish", 2),
      needHead("them", "below", "his head must be below yours; a postured neck has no guillotine"),
    ],
    effects: [gain("you", "guillotine-grip", 3), dial("them", "posture", -0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["posture-up", "strip-grip", "stack"],
    forces: [force("you", "near-arm", "neck", "squeeze", 0.85, "your forearm closes under his chin"), force("you", "hips", "chest", "lift", 0.7, "your hips lift into the choke")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.closed.bottom.head-low.guillotine-sweep", "sweep-hip-bump", {
    needs: [
      needCtl("you", "guillotine-grip", "the neck grip keeps his weight on the free arm", 1),
      needBody("them", "base", "<=", 0.6, "he must be postured onto one arm for the bump"),
    ],
    effects: [gain("you", "overhook", 2), dial("them", "base", -0.25), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["posture-up", "base-out"],
    forces: [force("you", "hips", "near-hip", "lift", 0.75, "your hips bump through the trapped side"), force("you", "far-arm", "far-arm", "pull-in", 0.55, "you change the neck grip to an overhook")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.closed.bottom.head-low.break-down", "break-posture", {
    needs: [needCtl("you", "head-control", "your hand must be on the back of his head", 1, true)],
    effects: [gain("you", "posture-break", 2), dial("them", "posture", -0.2)],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["posture-up", "strip-grip"],
    forces: [force("you", "near-wrist", "head", "pull-in", 0.7, "your hand cups the back of his head"), force("you", "near-leg", "back", "squeeze", 0.55, "your legs squeeze him down")],
    beats: 1, effort: 0.16,
  }),

  // stacked
  opt("opt.closed.bottom.stacked.unstack-hip-turn", "shrimp", {
    needs: [
      needBody("you", "mobility", ">=", 0.35, "you need enough hip room to turn your chest to a knee"),
      needNo("them", "chest-pressure", "his weight cannot be square on your sternum or the turn stalls"),
    ],
    effects: [dial("you", "square", -0.2), dial("you", "base", 0.1), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "your hand frames his hip"), force("you", "hips", "near-shoulder", "twist", 0.7, "your hips turn toward a shoulder")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.closed.bottom.stacked.triangle-from-stack", "triangle", {
    needs: [
      needNo("them", "inside-position", "one arm must be across your centreline; both arms in has no neck gap", true),
      needBody("you", "mobility", ">=", 0.4, "you must walk your hips out to the side while stacked"),
    ],
    effects: [gain("you", "triangle-lock", 2), dial("them", "base", -0.2), dial("you", "fatigue", 0.1)],
    fail: [dial("you", "fatigue", 0.12)],
    counter: ["pass-torreando", "pressure", "posture-up"],
    forces: [force("you", "near-leg", "far-shoulder", "lift", 0.8, "your shin slides over his shoulder"), force("you", "near-ankle", "far-knee", "pull-in", 0.6, "your foot hooks behind your knee")],
    beats: 2, effort: 0.4,
  }),
  opt("opt.closed.bottom.stacked.kick-through", "shrimp", {
    needs: [needBody("you", "mobility", ">=", 0.3, "one hip must still be free enough to kick the leg through")],
    effects: [lose("you", "closed-guard"), dial("you", "base", 0.2), dial("them", "pressure", -0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.6, "your foot posts and drives the hip to the mat"), force("you", "near-leg", "near-hip", "drag-across", 0.65, "your leg kicks through the gap")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.closed.bottom.stacked.spin-to-turtle", "roll-turtle", {
    needs: [needBody("you", "mobility", ">=", 0.3, "you must be able to turn your hips to the shoulder")],
    effects: [lose("you", "closed-guard"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.1)],
    fail: [dial("you", "fatigue", 0.12)],
    counter: ["snap-down", "back-take"],
    forces: [force("you", "near-shoulder", "near-hip", "drive-forward", 0.6, "you turn to the shoulder and post"), force("you", "hips", "near-knee", "twist", 0.65, "your hips rotate out from under him")],
    beats: 1, effort: 0.32,
  }),

  // they-opening
  opt("opt.closed.bottom.they-opening.feet-on-hips", "open-guard", {
    needs: [
      needCtl("you", "closed-guard", "you must be the one to unlock", 1, true),
      needCtl("them", "frame-hip", "his hips have to be within foot reach as you sit up", 1),
    ],
    effects: [gain("you", "foot-on-hip", 2), lose("you", "closed-guard"), dial("them", "base", -0.1)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["pass-knee-slice", "pass-torreando", "pressure"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.75, "both feet frame his hips"), force("you", "near-wrist", "near-wrist", "pull-in", 0.5, "your hands take his wrists as you sit up")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.closed.bottom.they-opening.reclose-guard", "pull-guard", {
    needs: [needNo("them", "near-hip-block", "his hands cannot already be prying your knees apart", true)],
    effects: [gain("you", "closed-guard", 2), dial("them", "posture", -0.15), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["posture-up", "base-out", "pass-torreando"],
    forces: [force("you", "near-leg", "hips", "pull-in", 0.7, "your legs drag his waist back in"), force("you", "near-wrist", "head", "pull-in", 0.6, "you pull his head down as the ankles cross")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.closed.bottom.they-opening.technical-stand-up", "technical-stand-up", {
    needs: [
      needNo("them", "head-control", "his hands cannot be on your head as you post behind you", true),
      needBody("you", "mobility", ">=", 0.45, "you need space to sit up and bring the far foot under you"),
    ],
    effects: [lose("you", "closed-guard"), dial("you", "base", 0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["snap-down", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "your hand posts behind your hip"), force("you", "far-ankle", "near-hip", "drive-down", 0.6, "your far foot comes under you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.bottom.they-opening.slx-from-opening", "slx-entry", {
    needs: [
      needBody("them", "base", "<=", 0.6, "a wide, settled base lets him step out of the hook"),
      needBody("you", "mobility", ">=", 0.45, "you have to slide your hips under his knee"),
    ],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pass-knee-slice", "pass-torreando"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "both hands catch his standing ankle"), force("you", "far-ankle", "near-hip", "push-away", 0.6, "your foot lands on his hip")],
    beats: 2, effort: 0.32,
  }),

  // closed top: postured
  opt("opt.closed.top.postured.stand-open", "stand-up", {
    needs: [
      needCtl("you", "frame-hip", "your hands on his hips keep his legs from following you up", 1, true),
      needBody("you", "posture", ">=", 0.65, "standing with a bent spine feeds a triangle"),
      needBody("you", "base", ">=", 0.5, "you need one foot posted before the second leaves the mat"),
    ],
    effects: [lose("them", "closed-guard"), dial("you", "base", 0.2), dial("you", "posture", 0.05), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["break-posture", "pull-guard"],
    forces: [force("you", "near-wrist", "near-knee", "drive-down", 0.75, "your elbow drives his thigh down"), force("you", "near-ankle", "near-hip", "push-away", 0.6, "your foot posts to break the ankles")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.closed.top.postured.stack", "stack", {
    needs: [
      needNo("them", "frame-neck", "no neck frame means you can walk your knees in", true),
      needNo("them", "frame-hip", "his hips must be free of a strong hip frame", true),
      needCtl("you", "frame-hip", "your hands must already be on his hips or thighs", 1),
    ],
    effects: [gain("you", "chest-pressure", 2), dial("them", "base", -0.25), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "armbar", "shrimp"],
    forces: [force("you", "chest", "hips", "drive-down", 0.8, "your chest drives his hips over his shoulders"), force("you", "near-arm", "far-leg", "lift", 0.6, "your arm scoops under his thigh")],
    beats: 2, effort: 0.36,
  }),
  opt("opt.closed.top.postured.knee-slide-open", "pass-knee-slice", {
    needs: [
      needBody("you", "posture", ">=", 0.65, "a tall spine keeps his legs from locking the knee out"),
      needNo("them", "closed-guard", "his ankles must be unlocked before the knee can enter"),
    ],
    effects: [gain("you", "knee-shield", 1), gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "closed-guard", "pressure"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.65, "your knee wedges between his legs"), force("you", "near-shoulder", "chest", "drive-forward", 0.6, "your head drives to his ribs")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.closed.top.postured.strip-grips", "hand-fight", {
    needs: [needBody("you", "posture", ">=", 0.55, "you must stay tall while your hands leave the hips")],
    effects: [lose("them", "head-control"), lose("them", "two-on-one"), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["break-posture", "pull-guard"],
    forces: [force("you", "near-wrist", "near-wrist", "pry-open", 0.6, "you peel his hands off your elbows"), force("you", "far-wrist", "near-wrist", "pry-open", 0.6, "your other hand strips the second grip")],
    beats: 1, effort: 0.15,
  }),
  opt("opt.closed.top.postured.wait-and-base", "pressure", {
    needs: [needBody("you", "posture", ">=", 0.65, "you can only rest while your spine is still tall")],
    effects: [dial("you", "fatigue", -0.05), dial("you", "base", 0.05)],
    fail: [dial("you", "fatigue", 0.02)],
    counter: ["break-posture", "pull-guard"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.5, "your hands hold his hips at distance"), force("you", "hips", "near-hip", "drive-forward", 0.4, "you sit your hips under you")],
    beats: 1, effort: 0.08,
  }),

  // closed top: posture broken
  opt("opt.closed.top.posture-broken-by-them.posture-up-hands", "posture-up", {
    needs: [
      needCtl("you", "frame-hip", "your hands must find his hips, not his chest", 1, true),
      needNo("them", "head-control", "his hands cannot already be locked behind your head", true),
      needBody("you", "base", ">=", 0.35, "you need your knees under you to sit back into posture"),
    ],
    effects: [gain("you", "frame-hip", 2), dial("you", "posture", 0.35), dial("them", "posture", -0.05)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["isolate-arm", "two-on-one", "break-posture"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.7, "your hands push his hips down and away"), force("you", "chest", "head", "lift", 0.6, "you straighten your spine against his legs")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.closed.top.posture-broken-by-them.hand-fight-wrists", "hand-fight", {
    needs: [
      needNo("them", "two-on-one", "your arm must not yet be trapped in a two-on-one", true),
      needBody("you", "posture", ">=", 0.2, "you need a little spine to draw the elbow back"),
    ],
    effects: [lose("them", "two-on-one"), dial("you", "posture", 0.15), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["two-on-one", "kimura"],
    forces: [force("you", "near-wrist", "far-wrist", "pry-open", 0.65, "your free hand peels his grip"), force("you", "near-elbow", "near-hip", "pull-in", 0.55, "you draw your elbow back to your ribs")],
    beats: 1, effort: 0.18,
  }),
  opt("opt.closed.top.posture-broken-by-them.stack-out", "stack", {
    needs: [
      needNo("them", "triangle-lock", "the triangle must not be locked yet, or stacking tightens it", true),
      needBody("you", "base", ">=", 0.4, "you need your knees under you to drive forward"),
    ],
    effects: [gain("you", "chest-pressure", 2), dial("you", "posture", 0.2), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "shrimp", "reguard"],
    forces: [force("you", "chest", "hips", "drive-down", 0.7, "your chest drives over his hips"), force("you", "near-elbow", "near-hip", "pull-in", 0.5, "your trapped elbow stays tight to your chest")],
    beats: 2, effort: 0.32,
  }),

  // closed top: arm trapped
  opt("opt.closed.top.arm-trapped.elbow-tight-pull", "isolate-arm", {
    needs: [
      needNo("them", "leg-entanglement", "no leg may already be over your shoulder", true),
      needBody("you", "posture", ">=", 0.25, "you must lift your head as you pull the elbow"),
    ],
    effects: [lose("them", "two-on-one"), dial("you", "posture", 0.2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["armbar", "two-on-one"],
    forces: [force("you", "near-wrist", "far-wrist", "pull-in", 0.55, "you rotate your palm toward your hip"), force("you", "near-elbow", "near-hip", "pull-in", 0.7, "your elbow comes back to your ribs")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.closed.top.arm-trapped.stack-defense", "stack", {
    needs: [
      needNo("them", "triangle-lock", "stacking a locked triangle just tightens it", true),
      needBody("you", "base", ">=", 0.35, "you need a base to walk your knees in"),
    ],
    effects: [gain("you", "chest-pressure", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.11)],
    counter: ["triangle", "shrimp", "reguard"],
    forces: [force("you", "chest", "hips", "drive-down", 0.8, "your chest drives his hips toward his head"), force("you", "near-arm", "near-hip", "pull-in", 0.5, "your arm pulls free as you stack")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.closed.top.arm-trapped.posture-with-knee", "posture-up", {
    needs: [needNo("them", "two-on-one", "the wrist cannot be locked in a two-on-one", true)],
    effects: [dial("you", "posture", 0.3), dial("you", "square", -0.15), dial("them", "mobility", -0.1)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["omoplata", "triangle"],
    forces: [force("you", "near-knee", "near-hip", "push-away", 0.6, "your near knee steps out beside his hip"), force("you", "chest", "head", "lift", 0.55, "you sit back and straighten")],
    beats: 1, effort: 0.22,
  }),

  // standing base
  opt("opt.closed.top.standing-base.break-guard", "stand-up", {
    needs: [
      needBody("you", "base", ">=", 0.4, "one foot must be posted wide before you pivot"),
      needCtl("you", "frame-hip", "your hands on his knees keep the ankles from re-locking", 1),
    ],
    effects: [lose("them", "closed-guard"), gain("you", "frame-hip", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pull-guard", "break-posture", "closed-guard"],
    forces: [force("you", "near-wrist", "near-knee", "drive-down", 0.7, "you push his knees toward the mat"), force("you", "near-ankle", "near-hip", "push-away", 0.65, "your back foot walks out and pivots")],
    beats: 2, effort: 0.26,
  }),
  opt("opt.closed.top.standing-base.sit-to-knees", "disengage", {
    needs: [needBody("you", "base", ">=", 0.3, "you need to be able to lower one knee under you")],
    effects: [gain("you", "frame-hip", 2), dial("you", "base", 0.15), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["break-posture", "pull-guard"],
    forces: [force("you", "near-knee", "near-hip", "drive-down", 0.6, "you lower your knee back to the mat"), force("you", "near-wrist", "near-hip", "push-away", 0.5, "your hands stay on his hips")],
    beats: 1, effort: 0.16,
  }),
  opt("opt.closed.top.standing-base.stack-from-stand", "stack", {
    needs: [
      needBody("you", "base", ">=", 0.5, "you need a wide base to sit back into the lift"),
      needBody("them", "base", "<=", 0.4, "his hips must be light enough to lift off the mat"),
    ],
    effects: [gain("you", "chest-pressure", 2), dial("them", "base", -0.25), dial("you", "fatigue", 0.1)],
    fail: [dial("you", "fatigue", 0.12)],
    counter: ["break-posture", "triangle", "shrimp"],
    forces: [force("you", "near-arm", "far-leg", "lift", 0.75, "you scoop under his thighs"), force("you", "hips", "hips", "drive-down", 0.6, "you sit your hips down under the lift")],
    beats: 2, effort: 0.36,
  }),
];

export const threats: ThreatSim[] = [
  threat("thr.closed.bottom.they-postured.stand-open", "stand-up", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a posted foot before he can pry the ankles"), needCtl("them", "frame-hip", "his hands are on your hips or thighs")],
    counter: ["break-posture", "hand-fight", "open-guard"],
    forces: [force("them", "near-wrist", "near-knee", "drive-down", 0.7, "his elbow drives your thigh down"), force("them", "far-ankle", "near-hip", "push-away", 0.6, "he plants a foot to open the guard")],
    effort: 0.3,
  }),
  threat("thr.closed.bottom.they-postured.stack-it", "stack", {
    needs: [needCtl("them", "frame-hip", "his hands pin your hips or thighs"), needBody("them", "base", ">=", 0.6, "he needs his knees under him for the drive")],
    counter: ["break-posture", "hand-fight"],
    forces: [force("them", "hips", "near-hip", "drive-forward", 0.8, "his hips drive over your hips"), force("them", "chest", "chest", "drive-down", 0.7, "his chest pins your upper back")],
    effort: 0.4,
  }),
  threat("thr.closed.bottom.they-postured.hip-push-open", "pressure", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a base to drive both elbows in"), needBody("them", "posture", ">=", 0.6, "a broken posture has no leverage to pry the knees")],
    counter: ["open-guard", "break-posture"],
    forces: [force("them", "near-elbow", "near-knee", "pry-open", 0.8, "his elbow drives into your inner thigh"), force("them", "far-elbow", "far-knee", "pry-open", 0.8, "his other elbow pries the second knee")],
    effort: 0.35,
  }),
  threat("thr.closed.bottom.stacked.walk-over", "pass-torreando", {
    needs: [needBody("them", "pressure", ">=", 0.6, "he needs his weight on your upper back"), needBody("you", "mobility", "<=", 0.3, "your hips must still be pinned")],
    counter: ["shrimp", "reguard", "roll-turtle", "triangle"],
    forces: [force("them", "near-knee", "near-hip", "drag-across", 0.7, "his knee slides off your hip"), force("them", "chest", "chest", "drive-down", 0.7, "his chest keeps you flat as he walks")],
    effort: 0.35,
  }),
  threat("thr.closed.bottom.stacked.smash-pass-ns", "pressure", {
    needs: [needCtl("them", "near-hip-block", "he has your knees held together"), needBody("them", "pressure", ">=", 0.7, "he needs heavy chest pressure to shuffle")],
    counter: ["shrimp", "reguard", "roll-turtle"],
    forces: [force("them", "chest", "near-knee", "drive-down", 0.8, "his chest smashes your knees together"), force("them", "hips", "head", "drive-forward", 0.7, "he shuffles toward your head")],
    effort: 0.4,
  }),
  threat("thr.closed.bottom.they-opening.step-through", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.6, "he needs a standing base to step through"), needBody("you", "mobility", "<=", 0.4, "your hips must still be flat")],
    counter: ["open-guard", "technical-stand-up", "pull-guard"],
    forces: [force("them", "near-elbow", "near-leg", "drive-down", 0.7, "his elbow drives your thigh down"), force("them", "near-knee", "near-hip", "drag-across", 0.7, "his knee turns away from your knee")],
    effort: 0.32,
  }),
  threat("thr.closed.bottom.they-opening.knee-slide-half", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.55, "he needs his weight on the lead leg"), needBody("you", "mobility", "<=", 0.4, "your hips must not be shrimping away")],
    counter: ["open-guard", "pull-guard", "slx-entry"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.7, "his knee wedges at your hip"), force("them", "near-wrist", "near-knee", "drive-down", 0.5, "his hand keeps your thigh down")],
    effort: 0.28,
  }),
  threat("thr.closed.bottom.posture-broken.drop-head", "pressure", {
    needs: [needBody("them", "base", ">=", 0.4, "he needs to be able to drive forward"), needBody("them", "posture", "<=", 0.4, "he is already bent forward")],
    counter: ["triangle", "armbar", "angle-off"],
    forces: [force("them", "head", "chest", "drive-down", 0.7, "his head drops to your chest"), force("them", "hips", "hips", "drive-forward", 0.6, "his hips drive forward to stack")],
    effort: 0.28,
  }),
  threat("thr.closed.top.posture-broken-by-them.triangle", "triangle", {
    needs: [needCtl("them", "two-on-one", "she has one of your wrists across her hip"), needCtl("them", "head-control", "your head is pulled down")],
    counter: ["posture-up", "hand-fight", "stack"],
    forces: [force("them", "near-leg", "neck", "squeeze", 0.8, "her leg comes over your shoulder"), force("them", "near-wrist", "near-wrist", "pull-in", 0.7, "she pulls your wrist across her centreline")],
    effort: 0.4,
  }),
  threat("thr.closed.top.posture-broken-by-them.armbar", "armbar", {
    needs: [needCtl("them", "two-on-one", "she has your wrist controlled"), needBody("them", "mobility", ">=", 0.5, "her hips must pivot to the arm")],
    counter: ["posture-up", "hand-fight", "stack"],
    forces: [force("them", "near-hip", "near-elbow", "lift", 0.8, "her hip rises into your elbow"), force("them", "near-leg", "neck", "drag-across", 0.7, "her leg cuts across your face")],
    effort: 0.38,
  }),
  threat("thr.closed.top.posture-broken-by-them.hip-bump", "sweep-hip-bump", {
    needs: [needCtl("them", "overhook", "she has a tight overhook across your back"), needBody("them", "mobility", ">=", 0.5, "she must be able to sit up")],
    counter: ["posture-up", "hand-fight"],
    forces: [force("them", "hips", "near-hip", "lift", 0.75, "her hips bump through your base"), force("them", "far-arm", "back", "pull-in", 0.6, "her overhook pulls your back down")],
    effort: 0.3,
  }),
  threat("thr.closed.top.posture-broken-by-them.guillotine", "guillotine", {
    needs: [needBody("you", "posture", "<=", 0.3, "your head must be low and forward"), needCtl("them", "closed-guard", "her legs keep you from pulling away")],
    counter: ["posture-up", "stack"],
    forces: [force("them", "near-arm", "neck", "squeeze", 0.8, "her forearm slides under your chin"), force("them", "hips", "chest", "lift", 0.6, "her hips lift into the choke")],
    effort: 0.3,
  }),
  threat("thr.closed.top.arm-trapped.armbar", "armbar", {
    needs: [needCtl("them", "two-on-one", "she has your wrist pinned to her chest"), needBody("them", "mobility", ">=", 0.5, "her hips must pivot")],
    counter: ["isolate-arm", "stack", "posture-up"],
    forces: [force("them", "near-leg", "neck", "drag-across", 0.8, "her leg cuts across your face"), force("them", "near-hip", "near-elbow", "lift", 0.8, "her hip lifts your elbow")],
    effort: 0.4,
  }),
  threat("thr.closed.top.arm-trapped.triangle", "triangle", {
    needs: [needCtl("them", "two-on-one", "she controls the trapped wrist"), needBody("them", "mobility", ">=", 0.5, "her hips angle for the leg over the shoulder")],
    counter: ["isolate-arm", "stack", "posture-up"],
    forces: [force("them", "near-leg", "far-shoulder", "lift", 0.8, "her shin slides over your shoulder"), force("them", "near-leg", "neck", "squeeze", 0.85, "her legs close the triangle")],
    effort: 0.4,
  }),
  threat("thr.closed.top.arm-trapped.omoplata", "omoplata", {
    needs: [needCtl("them", "overhook", "she sits up with the overhook"), needBody("them", "square", "<=", 0.6, "her hips must be off your centreline")],
    counter: ["isolate-arm", "stack", "posture-up"],
    forces: [force("them", "near-leg", "far-shoulder", "drag-across", 0.8, "her leg swings over your shoulder"), force("them", "near-wrist", "near-wrist", "pull-in", 0.6, "she pulls your arm across her hip")],
    effort: 0.4,
  }),
];
