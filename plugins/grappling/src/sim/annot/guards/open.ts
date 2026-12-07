import type { OptionSim, SituationSim, ThreatSim } from "../../types.ts";
import { ctl, dial, force, gain, head, lose, needBody, needCtl, needHead, needNo, opt, situation, threat } from "./helpers.ts";

/** Butterfly, seated/toreando open guard, De La Riva, K-guard and X-guard. */
export const situations: SituationSim[] = [
  // butterfly
  situation("sit.butterfly.bottom.seated", [
    ctl("you", "butterfly-hook", 3), ctl("them", "chest-pressure", 1),
  ], { posture: 0.65, base: 0.5, square: 0.6, pressure: 0.45, mobility: 0.7, head: "inside" },
  { posture: 0.65, base: 0.6, square: 0.7, pressure: 0.5, mobility: 0.5, head: "above" }),

  situation("sit.butterfly.bottom.double-underhooks", [
    ctl("you", "underhook", 3), ctl("you", "butterfly-hook", 3), ctl("you", "head-control", 2),
  ], { posture: 0.75, base: 0.55, square: 0.6, pressure: 0.6, mobility: 0.6, head: "inside" },
  { posture: 0.45, base: 0.5, square: 0.55, pressure: 0.45, mobility: 0.4, head: "above" }),

  situation("sit.butterfly.bottom.head-low", [
    ctl("you", "guillotine-grip", 2), ctl("you", "butterfly-hook", 2), ctl("you", "head-control", 2),
  ], { posture: 0.6, base: 0.5, square: 0.55, pressure: 0.5, mobility: 0.65, head: "above" },
  { posture: 0.1, base: 0.35, square: 0.5, pressure: 0.35, mobility: 0.35, head: "below" }),

  situation("sit.butterfly.bottom.hooks-stuffed", [
    ctl("them", "chest-pressure", 3), ctl("them", "near-hip-block", 2), ctl("you", "butterfly-hook", 1),
  ], { posture: 0.3, base: 0.25, square: 0.5, pressure: 0.15, mobility: 0.35, head: "below" },
  { posture: 0.8, base: 0.7, square: 0.75, pressure: 0.85, mobility: 0.55, head: "above" }),

  situation("sit.butterfly.top.inside-hooks", [
    ctl("them", "butterfly-hook", 3), ctl("you", "head-control", 1), ctl("you", "frame-hip", 1),
  ], { posture: 0.7, base: 0.6, square: 0.7, pressure: 0.55, mobility: 0.5, head: "above" },
  { posture: 0.6, base: 0.5, square: 0.55, pressure: 0.5, mobility: 0.65, head: "inside" }),

  situation("sit.butterfly.top.they-underhooked", [
    ctl("them", "underhook", 3), ctl("them", "butterfly-hook", 3), ctl("you", "frame-bicep", 1),
  ], { posture: 0.35, base: 0.4, square: 0.55, pressure: 0.3, mobility: 0.4, head: "below" },
  { posture: 0.7, base: 0.55, square: 0.6, pressure: 0.6, mobility: 0.55, head: "inside" }),

  situation("sit.butterfly.bottom.tap-guillotine", [
    ctl("you", "guillotine-grip", 3), ctl("you", "butterfly-hook", 2),
  ], { posture: 0.65, base: 0.5, square: 0.6, pressure: 0.65, mobility: 0.45, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  // open
  situation("sit.open.bottom.seated", [
    ctl("you", "foot-on-hip", 2), ctl("you", "foot-on-bicep", 1), ctl("them", "near-hip-block", 1),
  ], { posture: 0.55, base: 0.5, square: 0.6, pressure: 0.35, mobility: 0.7, head: "neutral" },
  { posture: 0.7, base: 0.6, square: 0.65, pressure: 0.4, mobility: 0.55, head: "above" }),

  situation("sit.open.bottom.feet-on-hips", [
    ctl("you", "foot-on-hip", 3), ctl("you", "frame-bicep", 2), ctl("them", "frame-hip", 1),
  ], { posture: 0.6, base: 0.55, square: 0.65, pressure: 0.45, mobility: 0.6, head: "neutral" },
  { posture: 0.6, base: 0.55, square: 0.65, pressure: 0.45, mobility: 0.5, head: "above" }),

  situation("sit.open.bottom.passer-engaged", [
    ctl("them", "near-hip-block", 3), ctl("them", "crossface", 1), ctl("you", "foot-on-hip", 1),
  ], { posture: 0.3, base: 0.3, square: 0.45, pressure: 0.2, mobility: 0.4, head: "below" },
  { posture: 0.75, base: 0.65, square: 0.75, pressure: 0.75, mobility: 0.55, head: "above" }),

  situation("sit.open.bottom.ankle-grip", [
    ctl("you", "single-leg", 2), ctl("you", "foot-on-hip", 2),
  ], { posture: 0.55, base: 0.5, square: 0.55, pressure: 0.4, mobility: 0.65, head: "neutral" },
  { posture: 0.7, base: 0.5, square: 0.65, pressure: 0.45, mobility: 0.45, head: "above" }),

  situation("sit.open.top.standing", [
    ctl("you", "frame-hip", 1), ctl("you", "near-hip-block", 2), ctl("them", "foot-on-hip", 2),
  ], { posture: 0.85, base: 0.6, square: 0.7, pressure: 0.4, mobility: 0.65, head: "above" },
  { posture: 0.55, base: 0.5, square: 0.6, pressure: 0.35, mobility: 0.7, head: "neutral" }),

  situation("sit.open.top.ankles-grabbed", [
    ctl("them", "single-leg", 3), ctl("them", "foot-on-hip", 2), ctl("you", "frame-hip", 1),
  ], { posture: 0.55, base: 0.3, square: 0.6, pressure: 0.3, mobility: 0.4, head: "below" },
  { posture: 0.6, base: 0.5, square: 0.6, pressure: 0.5, mobility: 0.65, head: "above" }),

  situation("sit.open.top.bodylock", [
    ctl("you", "bodylock", 3), ctl("them", "foot-on-hip", 2), ctl("them", "frame-neck", 1),
  ], { posture: 0.6, base: 0.55, square: 0.7, pressure: 0.75, mobility: 0.45, head: "inside" },
  { posture: 0.4, base: 0.45, square: 0.55, pressure: 0.35, mobility: 0.4, head: "below" }),

  situation("sit.open.top.legs-pinned", [
    ctl("you", "near-hip-block", 3), ctl("you", "crossface", 2), ctl("them", "frame-neck", 1),
  ], { posture: 0.8, base: 0.65, square: 0.75, pressure: 0.7, mobility: 0.5, head: "above" },
  { posture: 0.3, base: 0.3, square: 0.4, pressure: 0.25, mobility: 0.3, head: "below" }),

  // DLR
  situation("sit.dlr.bottom.hooked", [
    ctl("you", "dlr-hook", 3), ctl("you", "single-leg", 2), ctl("you", "foot-on-hip", 2),
    ctl("them", "frame-hip", 1),
  ], { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.4, mobility: 0.7, head: "neutral" },
  { posture: 0.8, base: 0.55, square: 0.65, pressure: 0.5, mobility: 0.5, head: "above" }),

  situation("sit.dlr.bottom.passer-stripping", [
    ctl("them", "near-hip-block", 2), ctl("them", "crossface", 1), ctl("you", "dlr-hook", 1), ctl("you", "single-leg", 1),
  ], { posture: 0.3, base: 0.3, square: 0.4, pressure: 0.2, mobility: 0.45, head: "below" },
  { posture: 0.8, base: 0.65, square: 0.7, pressure: 0.65, mobility: 0.55, head: "above" }),

  // K-guard
  situation("sit.kguard.bottom.entered", [
    ctl("you", "leg-entanglement", 2), ctl("you", "foot-on-hip", 2), ctl("you", "single-leg", 2),
  ], { posture: 0.5, base: 0.45, square: 0.4, pressure: 0.4, mobility: 0.6, head: "below" },
  { posture: 0.8, base: 0.55, square: 0.65, pressure: 0.5, mobility: 0.5, head: "above" }),

  situation("sit.kguard.bottom.stalled", [
    ctl("them", "near-hip-block", 2), ctl("you", "leg-entanglement", 1),
  ], { posture: 0.3, base: 0.3, square: 0.4, pressure: 0.2, mobility: 0.4, head: "below" },
  { posture: 0.8, base: 0.6, square: 0.7, pressure: 0.6, mobility: 0.55, head: "above" }),

  // X-guard
  situation("sit.xguard.bottom.set", [
    ctl("you", "leg-entanglement", 3), ctl("you", "single-leg", 3), ctl("you", "foot-on-hip", 2),
  ], { posture: 0.45, base: 0.4, square: 0.35, pressure: 0.45, mobility: 0.6, head: "below" },
  { posture: 0.8, base: 0.5, square: 0.65, pressure: 0.5, mobility: 0.45, head: "above" }),

  situation("sit.xguard.bottom.they-stepping", [
    ctl("them", "near-hip-block", 2), ctl("you", "leg-entanglement", 1), ctl("you", "single-leg", 1),
  ], { posture: 0.3, base: 0.3, square: 0.35, pressure: 0.2, mobility: 0.4, head: "below" },
  { posture: 0.75, base: 0.55, square: 0.65, pressure: 0.6, mobility: 0.55, head: "above" }),

  situation("sit.xguard.top.caught", [
    ctl("them", "leg-entanglement", 3), ctl("them", "single-leg", 3), ctl("you", "frame-hip", 1),
  ], { posture: 0.7, base: 0.35, square: 0.6, pressure: 0.3, mobility: 0.45, head: "above" },
  { posture: 0.45, base: 0.4, square: 0.35, pressure: 0.5, mobility: 0.55, head: "below" }),
];

export const options: OptionSim[] = [
  // butterfly seated
  opt("opt.butterfly.bottom.seated.butterfly-sweep", "sweep-butterfly", {
    needs: [
      needCtl("you", "underhook", "the underhook on one side is the upper-body pull", 2, true),
      needCtl("you", "butterfly-hook", "the hook on that side is the lift", 3, true),
      needBody("them", "base", "<=", 0.65, "his weight must be forward enough to roll over the hook"),
    ],
    effects: [gain("you", "underhook", 2), dial("them", "base", -0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "base-out", "pressure"],
    forces: [force("you", "near-arm", "far-shoulder", "pull-in", 0.75, "your underhook pulls him over your shoulder"), force("you", "near-ankle", "near-leg", "lift", 0.85, "your hook lifts his thigh")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.butterfly.bottom.seated.underhooks", "pummel-underhook", {
    needs: [
      needCtl("you", "butterfly-hook", "the hooks keep your hips connected while both arms work", 2, true),
      needBody("them", "base", "<=", 0.6, "he must be leaning in for the underhooks to be there"),
    ],
    effects: [gain("you", "underhook", 3), gain("you", "head-control", 1), dial("them", "posture", -0.15)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["sprawl", "crossface"],
    forces: [force("you", "near-arm", "far-arm", "pull-in", 0.65, "your arms swim inside his elbows"), force("you", "hips", "near-hip", "pull-in", 0.5, "you pull your hips under his chest")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.butterfly.bottom.seated.guillotine-snap", "guillotine", {
    needs: [
      needHead("them", "below", "his head must be forward at your chest line", true),
      needCtl("you", "butterfly-hook", "the hooks keep him from posturing out as you sit back", 2),
    ],
    effects: [gain("you", "guillotine-grip", 3), dial("them", "posture", -0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["sprawl", "posture-up"],
    forces: [force("you", "near-arm", "neck", "squeeze", 0.85, "your forearm wraps under his chin"), force("you", "hips", "chest", "lift", 0.65, "you sit back and lift with the hooks")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.butterfly.bottom.seated.arm-drag-back", "arm-drag", {
    needs: [
      needCtl("you", "butterfly-hook", "the hooks hold his hips while you turn", 2, true),
      needBody("them", "pressure", ">=", 0.45, "he must be leaning in for the arm drag"),
    ],
    effects: [gain("you", "underhook", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sprawl", "pressure"],
    forces: [force("you", "near-wrist", "near-wrist", "drag-across", 0.7, "you drag his wrist across your chest"), force("you", "far-wrist", "near-elbow", "pull-in", 0.55, "your other hand pulls his triceps")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.butterfly.bottom.seated.to-slx", "slx-entry", {
    needs: [
      needCtl("you", "butterfly-hook", "the deep hook is the leg you replace with SLX", 2, true),
      needBody("them", "base", "<=", 0.55, "his weight must be on one leg to slide under"),
    ],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["sprawl", "pass-knee-slice"],
    forces: [force("you", "far-ankle", "near-hip", "push-away", 0.6, "your outside foot pushes his hip"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide under his leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.butterfly.bottom.seated.tsu", "technical-stand-up", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a hand posted to lift the hips")],
    effects: [dial("you", "base", 0.35), lose("you", "butterfly-hook"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.55, "your hand posts behind you"), force("you", "near-ankle", "near-ankle", "drive-down", 0.55, "your foot steps under you")],
    beats: 2, effort: 0.28,
  }),

  // butterfly double underhooks
  opt("opt.butterfly.bottom.double-underhooks.elevate-sweep", "sweep-butterfly", {
    needs: [
      needCtl("you", "underhook", "both underhooks must be deep so he cannot posture", 3, true),
      needCtl("you", "butterfly-hook", "the far hook is the elevation", 3, true),
      needBody("them", "base", "<=", 0.6, "his base must be narrow enough to lift"),
    ],
    effects: [dial("them", "base", -0.4), gain("you", "underhook", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sprawl", "base-out"],
    forces: [force("you", "near-ankle", "far-leg", "lift", 0.9, "your hook elevates his far thigh"), force("you", "near-arm", "chest", "pull-in", 0.7, "your double underhooks pull his chest to you")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.butterfly.bottom.double-underhooks.climb-to-back", "back-take", {
    needs: [needCtl("you", "underhook", "one underhook lifts to his armpit for the seatbelt", 3, true), needBody("them", "square", "<=", 0.55, "his hips must be turning away")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "sprawl"],
    forces: [force("you", "near-arm", "far-shoulder", "pull-in", 0.7, "your underhook climbs to his shoulder"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide to his side")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.butterfly.bottom.double-underhooks.come-up-to-feet", "technical-stand-up", {
    needs: [needCtl("you", "underhook", "the underhooks pull you up", 3, true), needBody("you", "base", ">=", 0.35, "you need a foot under you")],
    effects: [dial("you", "base", 0.35), dial("them", "pressure", -0.1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "snap-down"],
    forces: [force("you", "near-arm", "far-arm", "pull-in", 0.7, "your underhooks pull your chest up"), force("you", "near-ankle", "near-hip", "drive-down", 0.55, "your foot plants")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.butterfly.bottom.double-underhooks.close-guard", "closed-guard", {
    needs: [needCtl("you", "butterfly-hook", "the hooks must be in to pull him close", 1, true)],
    effects: [gain("you", "closed-guard", 2), lose("you", "butterfly-hook"), dial("them", "posture", -0.15)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["posture-up", "base-out"],
    forces: [force("you", "near-ankle", "hips", "pull-in", 0.7, "your ankles cross behind his back"), force("you", "near-arm", "head", "pull-in", 0.55, "you pull his head to your chest")],
    beats: 1, effort: 0.22,
  }),

  // butterfly head low
  opt("opt.butterfly.bottom.head-low.guillotine", "guillotine", {
    needs: [needCtl("you", "guillotine-grip", "the neck must already be wrapped", 2, true), needCtl("you", "butterfly-hook", "the hooks keep him from pulling out", 2)],
    effects: [gain("you", "guillotine-grip", 3), dial("them", "posture", -0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "posture-up"],
    forces: [force("you", "near-arm", "neck", "squeeze", 0.85, "your high elbow closes the neck"), force("you", "hips", "chest", "lift", 0.6, "your hooks lift as you sit back")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.butterfly.bottom.head-low.snap-and-sweep", "sweep-butterfly", {
    needs: [needCtl("you", "guillotine-grip", "the head wrap is the lever for the roll", 2, true), needCtl("you", "butterfly-hook", "the near hook rolls him over", 2)],
    effects: [dial("them", "base", -0.3), gain("you", "guillotine-grip", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["sprawl", "base-out"],
    forces: [force("you", "near-arm", "neck", "pull-in", 0.8, "you keep the neck wrap and lean back"), force("you", "near-ankle", "near-leg", "lift", 0.75, "your hook rolls his leg over")],
    beats: 2, effort: 0.32,
  }),

  // butterfly stuffed
  opt("opt.butterfly.bottom.hooks-stuffed.reguard-open", "reguard", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need a hip escape to free the feet")],
    effects: [lose("you", "butterfly-hook"), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.6, "you hip out from under his weight"), force("you", "near-ankle", "near-hip", "push-away", 0.65, "your foot plants on his hip")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.butterfly.bottom.hooks-stuffed.hip-to-half", "reguard", {
    needs: [needNo("them", "knee-line-passed", "his knee cannot already be past your knee line", true)],
    effects: [gain("you", "half-guard-lockdown", 2), gain("you", "underhook", 1), lose("you", "butterfly-hook"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-leg", "near-leg", "pull-in", 0.65, "you trap his near leg between your knees"), force("you", "near-arm", "far-arm", "pull-in", 0.55, "your arm underhooks his far arm")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.butterfly.bottom.hooks-stuffed.roll-turtle", "roll-turtle", {
    needs: [needBody("you", "mobility", ">=", 0.3, "you need to be able to turn your hips")],
    effects: [lose("you", "butterfly-hook"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["back-take", "pressure"],
    forces: [force("you", "near-shoulder", "near-hip", "twist", 0.7, "you turn away to your knees"), force("you", "near-knee", "near-hip", "drive-down", 0.6, "your knees come under you")],
    beats: 1, effort: 0.3,
  }),

  // butterfly top
  opt("opt.butterfly.top.inside-hooks.sprawl-pass", "sprawl", {
    needs: [needCtl("you", "near-hip-block", "you need a hand on his far hip to keep him square", 1), needBody("you", "base", ">=", 0.45, "you need your hips behind you to sprawl")],
    effects: [dial("them", "pressure", -0.2), dial("you", "base", 0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "sweep-butterfly"],
    forces: [force("you", "hips", "near-hip", "drive-down", 0.8, "your hips sprawl back over his hooks"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "your leg steps around the hooks")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.butterfly.top.inside-hooks.knee-slice", "pass-knee-slice", {
    needs: [needCtl("you", "head-control", "head control keeps him from turning into the cut", 1, true), needBody("them", "mobility", "<=", 0.45, "his hips must be slow enough to cut across")],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "your knee cuts across his thigh"), force("you", "near-wrist", "near-hip", "drive-down", 0.55, "your hand pins his hip")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.butterfly.top.inside-hooks.snap-down", "snap-down", {
    needs: [needHead("them", "below", "his head must be forward as he reaches for underhooks", true)],
    effects: [gain("them", "front-headlock", 1), gain("you", "head-control", 2), dial("them", "posture", -0.25)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["pummel-underhook", "posture-up"],
    forces: [force("you", "near-wrist", "head", "pull-in", 0.75, "your hands snap his head down"), force("you", "hips", "near-hip", "drive-down", 0.5, "you sprawl as you snap")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.butterfly.top.inside-hooks.stand-out", "base-out", {
    needs: [needBody("you", "base", ">=", 0.4, "you need to be able to post a foot"), needBody("them", "base", "<=", 0.45, "his hooks must not be loaded to lift")],
    effects: [lose("them", "butterfly-hook"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pummel-underhook", "sweep-butterfly"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.65, "you post and stand"), force("you", "near-wrist", "near-knee", "push-away", 0.5, "your hands push his knees down")],
    beats: 1, effort: 0.22,
  }),

  // butterfly top underhooked
  opt("opt.butterfly.top.they-underhooked.sprawl-whizzer", "whizzer", {
    needs: [needCtl("you", "whizzer", "your arm must be over his underhook", 2, true), needBody("you", "base", ">=", 0.4, "you need a base to sprawl back")],
    effects: [gain("you", "whizzer", 2), dial("them", "pressure", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "sweep-butterfly"],
    forces: [force("you", "near-arm", "far-arm", "twist", 0.7, "your whizzer lifts his underhook"), force("you", "hips", "near-hip", "drive-down", 0.7, "your hips sprawl back")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.butterfly.top.they-underhooked.posture-break-underhooks", "posture-up", {
    needs: [needBody("you", "posture", ">=", 0.3, "you need a little spine to pull the elbows back")],
    effects: [dial("you", "posture", 0.3), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["back-take", "pummel-underhook"],
    forces: [force("you", "near-elbow", "near-hip", "pull-in", 0.6, "you pull your elbows back"), force("you", "hips", "near-hip", "push-away", 0.5, "you shuffle your hips away")],
    beats: 1, effort: 0.2,
  }),

  // pread seated
  opt("opt.open.bottom.seated.open-sweep", "sweep-scissor", {
    needs: [
      needCtl("you", "foot-on-hip", "the pushing foot is the base attack", 1, true),
      needBody("them", "base", "<=", 0.6, "his weight must be on the leg you hook"),
    ],
    effects: [dial("them", "base", -0.3), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["base-out", "pressure"],
    forces: [force("you", "near-ankle", "far-ankle", "pull-in", 0.7, "your foot hooks behind his ankle"), force("you", "far-ankle", "near-hip", "push-away", 0.8, "your other foot pushes his opposite hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.open.bottom.seated.tripod-sweep", "sweep-scissor", {
    needs: [
      needCtl("you", "single-leg", "his near ankle must be in your hand", 2, true),
      needCtl("you", "foot-on-hip", "your foot must be on his hip as the push", 2),
      needBody("them", "base", "<=", 0.55, "his weight must be on the near leg"),
    ],
    effects: [dial("them", "base", -0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["base-out", "pressure", "pass-torreando"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "you pull his ankle toward you"), force("you", "near-ankle", "near-hip", "push-away", 0.85, "your foot pushes his hip away")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.bottom.seated.to-dlr", "dlr-entry", {
    needs: [needCtl("them", "foot-on-hip", "his near leg must be planted for the hook", 1), needBody("them", "base", ">=", 0.4, "he must be standing or kneeling with weight on that leg")],
    effects: [gain("you", "dlr-hook", 2), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside foot hooks behind his knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.55, "your hand takes his ankle")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.open.bottom.seated.to-slx", "slx-entry", {
    needs: [needBody("them", "base", "<=", 0.55, "his weight must be on the near leg to slide under"), needCtl("you", "single-leg", "you need the ankle before the hips go under", 1)],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.65, "you grip the ankle"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide under his leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.bottom.seated.to-xguard", "xguard-entry", {
    needs: [needBody("them", "base", "<=", 0.55, "his stance must be wide and light"), needBody("them", "base", ">=", 0.35, "he must still be standing, not sitting on you")],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "single-leg", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside foot hooks behind his knee"), force("you", "near-ankle", "near-leg", "push-away", 0.6, "your inside leg crosses his thigh")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.bottom.seated.to-kguard", "kguard-entry", {
    needs: [needCtl("them", "foot-on-hip", "his leg must be planted to swing the shin across", 1)],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-leg", "near-leg", "drag-across", 0.7, "your shin swings across his thigh"), force("you", "near-wrist", "near-ankle", "pull-in", 0.5, "your hand keeps his ankle")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.open.bottom.seated.grab-ankle", "single-leg", {
    needs: [needBody("them", "base", "<=", 0.6, "his weight must be shifting off the near ankle")],
    effects: [gain("you", "single-leg", 2), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you take the ankle with both hands"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "your foot comes to his hip")],
    beats: 1, effort: 0.15,
  }),
  opt("opt.open.bottom.seated.to-butterfly", "pummel-underhook", {
    needs: [needCtl("them", "frame-hip", "he must be close enough on his knees to hook", 1, true)],
    effects: [gain("you", "butterfly-hook", 3), gain("you", "underhook", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sprawl", "pressure"],
    forces: [force("you", "near-ankle", "near-leg", "pull-in", 0.75, "your feet hook inside his thighs"), force("you", "near-wrist", "far-arm", "pull-in", 0.5, "your hand reaches for an underhook")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.open.bottom.seated.reclose", "pull-guard", {
    needs: [needCtl("them", "frame-hip", "he must be low and close for the ankles to reach", 1, true)],
    effects: [gain("you", "closed-guard", 2), lose("you", "foot-on-hip"), dial("them", "posture", -0.1)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["posture-up", "base-out"],
    forces: [force("you", "near-ankle", "hips", "pull-in", 0.75, "your ankles cross behind his back"), force("you", "near-wrist", "head", "pull-in", 0.5, "you pull his head down")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.open.bottom.seated.tsu", "technical-stand-up", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a hand to post behind you")],
    effects: [dial("you", "base", 0.35), lose("you", "foot-on-hip"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.55, "your hand posts"), force("you", "near-ankle", "near-ankle", "drive-down", 0.55, "your foot steps under you")],
    beats: 2, effort: 0.28,
  }),

  // feet on hips
  opt("opt.open.bottom.feet-on-hips.push-and-stand", "technical-stand-up", {
    needs: [needCtl("you", "foot-on-hip", "both feet must be on his hips to push away", 3, true)],
    effects: [dial("them", "base", -0.2), dial("you", "base", 0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.8, "both feet push his hips away"), force("you", "near-wrist", "near-hip", "push-away", 0.4, "your hand posts as you stand")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.bottom.feet-on-hips.hook-sweep", "sweep-scissor", {
    needs: [needCtl("you", "foot-on-hip", "the push foot is the base attack", 2, true), needBody("them", "base", "<=", 0.6, "his weight must be forward")],
    effects: [dial("them", "base", -0.3), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["base-out", "pressure"],
    forces: [force("you", "far-ankle", "near-ankle", "pull-in", 0.7, "your foot hooks his heel"), force("you", "near-ankle", "near-hip", "push-away", 0.8, "your other foot pushes his hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.open.bottom.feet-on-hips.to-dlr", "dlr-entry", {
    needs: [needCtl("them", "foot-on-hip", "his near leg must be stepping or planted", 1)],
    effects: [gain("you", "dlr-hook", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "far-ankle", "near-leg", "pull-in", 0.75, "your outside foot hooks behind his knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.5, "your hand takes the ankle")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.open.bottom.feet-on-hips.ankle-pick-grab", "foot-on-hip", {
    needs: [needBody("them", "base", "<=", 0.65, "his weight must be on the near leg")],
    effects: [gain("you", "single-leg", 2), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you grip the near ankle"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "your foot stays on his hip")],
    beats: 1, effort: 0.16,
  }),

  // passer engaged
  opt("opt.open.bottom.passer-engaged.re-frame-feet", "frame-hip", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need a shrimp to get your hips under you")],
    effects: [gain("you", "foot-on-hip", 2), dial("them", "pressure", -0.1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.75, "your feet re-frame his hips"), force("you", "near-wrist", "near-wrist", "pull-in", 0.45, "your hands reset on his wrists")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.open.bottom.passer-engaged.shin-shield-half", "knee-shield", {
    needs: [needNo("them", "knee-line-passed", "his knee cannot already be past yours", true)],
    effects: [gain("you", "knee-shield", 2), gain("you", "half-guard-lockdown", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-knee", "near-hip", "push-away", 0.7, "your knee slides between you"), force("you", "near-leg", "near-leg", "pull-in", 0.55, "your legs trap his near leg")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.open.bottom.passer-engaged.hip-escape-reset", "shrimp", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need hip room to sit up and reset")],
    effects: [dial("you", "square", -0.2), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.7, "your hips shrimp out"), force("you", "near-wrist", "near-wrist", "push-away", 0.5, "your hands push his wrists away")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.open.bottom.passer-engaged.roll-turtle", "roll-turtle", {
    needs: [needBody("you", "mobility", ">=", 0.3, "you need to be able to turn to your knees")],
    effects: [lose("you", "foot-on-hip"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["back-take", "pressure"],
    forces: [force("you", "near-shoulder", "near-hip", "twist", 0.7, "you turn to your knees"), force("you", "near-elbow", "near-knee", "pull-in", 0.55, "your elbows tuck inside your knees")],
    beats: 1, effort: 0.32,
  }),

  // ankle grip
  opt("opt.open.bottom.ankle-grip.to-slx", "slx-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the anchor for the entry", 2, true), needBody("them", "base", "<=", 0.55, "his weight must be on the gripped leg")],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you keep the ankle"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide under his leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.bottom.ankle-grip.pick-sweep", "sweep-scissor", {
    needs: [needCtl("you", "single-leg", "the ankle is the pull", 2, true), needCtl("you", "foot-on-hip", "the foot on his hip is the push", 2)],
    effects: [dial("them", "base", -0.35), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["base-out", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "you pull the ankle toward you"), force("you", "near-ankle", "near-hip", "push-away", 0.75, "your foot kicks his hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.open.bottom.ankle-grip.to-xguard", "xguard-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the anchor", 2, true), needBody("them", "base", "<=", 0.55, "his stance must be wide enough to go under")],
    effects: [gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.65, "you hold the ankle"), force("you", "far-ankle", "near-leg", "pull-in", 0.65, "your outside foot hooks the leg")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.open.bottom.ankle-grip.release-reset", "disengage", {
    needs: [needNo("them", "single-leg", "he cannot already control your ankle", true)],
    effects: [dial("you", "square", 0.1), gain("you", "foot-on-hip", 1)],
    fail: [dial("you", "fatigue", 0.03)],
    counter: ["pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the ankle"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your feet come back to his hips")],
    beats: 1, effort: 0.1,
  }),

  // open top standing
  opt("opt.open.top.standing.hq-entry", "pressure", {
    needs: [needCtl("you", "frame-hip", "you need a hand on his ankle or shin", 1), needBody("you", "posture", ">=", 0.6, "you need to keep your head above his hip line")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["dlr-entry", "slx-entry", "xguard-entry"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "your hand controls the ankle"), force("you", "near-knee", "near-leg", "drive-down", 0.65, "your knee pins his leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.standing.knee-slice-half", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.45, "his legs must be flat and slow"), needBody("you", "posture", ">=", 0.6, "a tall spine keeps him from catching your knee")],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "dlr-entry"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "your knee steps over his thigh"), force("you", "near-wrist", "far-knee", "drive-down", 0.55, "you hold his far knee")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.standing.to-legs-pinned", "near-hip-block", {
    needs: [needNo("them", "foot-on-hip", "his feet cannot already be on your hips", true), needBody("you", "posture", ">=", 0.55, "you need to stay behind your hips as you circle")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you pin both shins to one hip"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your lead foot passes his hip line")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.standing.level-change-bodylock", "bodylock", {
    needs: [needNo("them", "foot-on-hip", "his feet must not be framing your hips", true), needHead("you", "outside", "your head must stay beside his ribs, not in front of his chest")],
    effects: [gain("you", "bodylock", 3), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.8, "your arms lock around his waist"), force("you", "head", "chest", "drive-forward", 0.5, "your head goes beside his ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.open.top.standing.over-under", "pass-over-under", {
    needs: [needBody("them", "mobility", "<=", 0.45, "his legs must be close enough to wrap"), needBody("you", "posture", ">=", 0.55, "you need a base over his legs")],
    effects: [gain("you", "underhook", 2), gain("you", "chest-pressure", 1), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-arm", "near-leg", "pull-in", 0.75, "your arm drives under his near leg"), force("you", "far-arm", "far-leg", "pull-in", 0.7, "your far arm wraps over his other leg")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.open.top.standing.leg-drag", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "you need a grip on the ankle or shin", 1), needBody("them", "mobility", "<=", 0.5, "his legs must be light enough to drag")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you drag his ankle across your hip"), force("you", "far-wrist", "near-leg", "pull-in", 0.6, "your far hand pins his thigh")],
    beats: 2, effort: 0.3,
  }),

  // ankles grabbed
  opt("opt.open.top.ankles-grabbed.strip-and-back-out", "strip-grip", {
    needs: [needNo("them", "single-leg", "his grips cannot already be locked high on your ankles", true)],
    effects: [lose("them", "single-leg"), lose("them", "foot-on-hip"), dial("you", "base", 0.15), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["sweep-scissor", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pry-open", 0.7, "you peel his hands off your ankle"), force("you", "hips", "near-hip", "push-away", 0.55, "you sit your hips back")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.open.top.ankles-grabbed.sit-back-hq", "pressure", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a leg behind you to sit back onto")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["slx-entry", "xguard-entry"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.55, "you hold the ankle as you sit back"), force("you", "near-knee", "near-leg", "drive-down", 0.6, "your knee presses his leg")],
    beats: 2, effort: 0.28,
  }),

  // bodylock
  opt("opt.open.top.bodylock.walk-to-side", "pass-bodylock", {
    needs: [needCtl("you", "bodylock", "the lock at the small of his back must be closed", 3, true)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["frame-neck", "pummel-underhook"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.8, "you keep his hips locked"), force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you walk your hips to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.bodylock.stack-from-lock", "stack", {
    needs: [needCtl("you", "bodylock", "the lock is what lets you lift", 3, true), needBody("them", "base", "<=", 0.45, "his hips must be light enough to lift")],
    effects: [gain("you", "chest-pressure", 1), dial("them", "base", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "frame-neck"],
    forces: [force("you", "near-arm", "hips", "lift", 0.8, "you lift his hips with the lock"), force("you", "chest", "hips", "drive-down", 0.7, "your chest drives over his hips")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.open.top.bodylock.knee-slice-from-lock", "pass-knee-slice", {
    needs: [needCtl("you", "bodylock", "the lock keeps his hips controlled as the knee cuts", 2, true)],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "frame-neck"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee cuts across his thigh"), force("you", "near-arm", "hips", "pull-in", 0.6, "your arm keeps the lock")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.bodylock.step-back", "disengage", {
    needs: [needNo("them", "foot-on-hip", "his feet cannot already be on your hips", true)],
    effects: [lose("you", "bodylock"), dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "hips", "push-away", 0.5, "you release the lock"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you step back")],
    beats: 1, effort: 0.12,
  }),

  // legs pinned
  opt("opt.open.top.legs-pinned.slide-to-side", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "the shins must stay pinned to your hip", 2, true)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.7, "you keep the shins pinned"), force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you circle around his legs")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.legs-pinned.to-kesa", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "his legs must stay pinned while you step over", 2, true)],
    effects: [gain("you", "crossface", 1), gain("you", "near-hip-block", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["shrimp", "bridge"],
    forces: [force("you", "near-ankle", "near-leg", "drag-across", 0.65, "you step over the near leg"), force("you", "near-hip", "near-shoulder", "drive-down", 0.7, "your hip drops to his ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.open.top.legs-pinned.finish-leg-drag", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "the shins are already pinned, the ankle is the next grip", 2, true)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.75, "you drag the ankle across your hip"), force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you circle to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.open.top.legs-pinned.release-reset", "disengage", {
    needs: [needNo("them", "single-leg", "he cannot already hold your ankle", true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the shins"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you step back")],
    beats: 1, effort: 0.12,
  }),

  // DLR
  opt("opt.dlr.bottom.hooked.dlr-sweep", "sweep-dlr", {
    needs: [
      needCtl("you", "dlr-hook", "the hook behind his knee is the lift", 3, true),
      needCtl("you", "single-leg", "his ankle in your hand is the base pull", 2, true),
      needBody("them", "base", "<=", 0.6, "his weight must be on the hooked leg"),
    ],
    effects: [dial("them", "base", -0.35), gain("you", "single-leg", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "you pull his ankle to your chest"), force("you", "near-ankle", "near-leg", "lift", 0.85, "your hook lifts behind his knee")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.dlr.bottom.hooked.dlr-back-take", "back-take", {
    needs: [needCtl("you", "dlr-hook", "the hook keeps his leg while you turn behind", 3, true), needBody("them", "square", "<=", 0.55, "his hips must be turning away")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.65, "you pull the ankle and hip toward his back"), force("you", "hips", "near-hip", "twist", 0.7, "your hips rotate behind him")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.dlr.bottom.hooked.to-slx", "slx-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the anchor", 1)],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "hips", "near-hip", "twist", 0.6, "your hips slide under his leg")],
    beats: 2, effort: 0.26,
  }),
  opt("opt.dlr.bottom.hooked.pull-seated", "disengage", {
    needs: [needNo("them", "single-leg", "he cannot already control your ankle", true)],
    effects: [lose("you", "dlr-hook"), gain("you", "foot-on-hip", 1)],
    fail: [dial("you", "fatigue", 0.03)],
    counter: ["pressure"],
    forces: [force("you", "near-wrist", "near-knee", "push-away", 0.5, "you release the hook"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your feet come to his hips")],
    beats: 1, effort: 0.12,
  }),
  opt("opt.dlr.bottom.hooked.to-kguard", "kguard-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip must survive the switch", 1, true)],
    effects: [gain("you", "leg-entanglement", 2), lose("you", "dlr-hook"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-leg", "near-leg", "drag-across", 0.7, "your shin swings across his thigh"), force("you", "near-wrist", "near-ankle", "pull-in", 0.5, "your hand keeps the ankle")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.dlr.bottom.passer-stripping.re-hook-or-slx", "dlr-entry", {
    needs: [needCtl("you", "single-leg", "the ankle must still be in your hand", 1, true), needCtl("you", "dlr-hook", "some hook must still be behind the knee", 1)],
    effects: [gain("you", "dlr-hook", 2), gain("you", "leg-entanglement", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["near-hip-block", "pressure"],
    forces: [force("you", "near-ankle", "near-leg", "pull-in", 0.7, "you re-set the hook"), force("you", "near-wrist", "near-ankle", "pull-in", 0.55, "your hand keeps the ankle")],
    beats: 2, effort: 0.26,
  }),
  opt("opt.dlr.bottom.passer-stripping.reset-seated", "open-guard", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need a hip escape to re-seat")],
    effects: [lose("you", "dlr-hook"), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.65, "you hip out and sit up"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your feet come to his hips")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.dlr.bottom.passer-stripping.tsu-dlr", "technical-stand-up", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a hand to post behind you")],
    effects: [dial("you", "base", 0.35), lose("you", "dlr-hook"), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.55, "your hand posts behind you"), force("you", "near-ankle", "near-ankle", "drive-down", 0.55, "your far foot comes under you")],
    beats: 2, effort: 0.28,
  }),

  // K-guard
  opt("opt.kguard.bottom.entered.to-saddle", "saddle-entry", {
    needs: [needCtl("you", "leg-entanglement", "the shin across his thigh is the saddle entry", 2, true), needCtl("you", "single-leg", "the ankle grip keeps the leg", 2)],
    effects: [gain("you", "leg-entanglement", 3), gain("you", "heel-exposed", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "far-ankle", "near-hip", "pull-in", 0.75, "your far leg crosses over his hip"), force("you", "near-ankle", "near-hip", "pull-in", 0.6, "your legs triangle the thigh")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.kguard.bottom.entered.to-ashi", "ashi-entry", {
    needs: [needCtl("you", "leg-entanglement", "the shin across the thigh must stay as you swing", 2, true), needCtl("you", "single-leg", "the ankle grip keeps the leg", 2)],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "heel-exposed", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-ankle", "far-knee", "pull-in", 0.7, "your outside leg swings behind his knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "your hands keep the ankle")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.kguard.bottom.entered.matrix-back", "back-take", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the turn's pivot", 2, true), needBody("them", "base", "<=", 0.55, "his weight must be on the near leg")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.75, "you pull the ankle through"), force("you", "hips", "near-hip", "twist", 0.7, "your hips rotate behind his leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.kguard.bottom.entered.reset", "disengage", {
    needs: [needNo("them", "single-leg", "he cannot already control your ankle", true)],
    effects: [lose("you", "leg-entanglement"), gain("you", "foot-on-hip", 1)],
    fail: [dial("you", "fatigue", 0.03)],
    counter: ["pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the leg"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "your feet come to his hips")],
    beats: 1, effort: 0.12,
  }),
  opt("opt.kguard.bottom.stalled.reshape-ashi", "ashi-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip must survive the re-shape", 1, true), needBody("you", "mobility", ">=", 0.35, "you need to turn your hips under the leg")],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "heel-exposed", 1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "far-ankle", "near-knee", "pull-in", 0.7, "your outside leg re-hooks behind the knee"), force("you", "near-wrist", "near-ankle", "pull-in", 0.5, "your hands keep the ankle")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.kguard.bottom.stalled.reset-seated", "open-guard", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need a hip escape to re-seat")],
    effects: [lose("you", "leg-entanglement"), gain("you", "foot-on-hip", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.6, "you hip out and sit up"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your feet come to his hips")],
    beats: 1, effort: 0.2,
  }),

  // X-guard
  opt("opt.xguard.bottom.set.x-sweep", "sweep-x", {
    needs: [
      needCtl("you", "leg-entanglement", "both hooks must be on the leg", 3, true),
      needCtl("you", "single-leg", "the ankle in your hand is the pull", 3, true),
      needBody("them", "base", "<=", 0.55, "his weight must be on the trapped leg"),
    ],
    effects: [dial("them", "base", -0.4), gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.85, "you pull his ankle to your chest"), force("you", "far-ankle", "near-leg", "lift", 0.85, "your outside hook lifts his knee")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.xguard.bottom.set.to-slx-from-x", "slx-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip is the anchor", 2, true), needCtl("you", "leg-entanglement", "the hooks must still be on the leg", 2)],
    effects: [gain("you", "leg-entanglement", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "far-ankle", "near-knee", "pull-in", 0.6, "your outside leg slides behind the knee")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.xguard.bottom.set.tsu-x", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip keeps the leg as you stand", 2, true), needBody("you", "base", ">=", 0.35, "you need a hand to post")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "back-take"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "far-ankle", "near-ankle", "drive-down", 0.6, "your far foot comes under you")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.xguard.bottom.set.reset-x", "disengage", {
    needs: [needNo("them", "single-leg", "he cannot already control your ankle", true)],
    effects: [lose("you", "leg-entanglement"), gain("you", "foot-on-hip", 1)],
    fail: [dial("you", "fatigue", 0.03)],
    counter: ["pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the ankle and hook"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "your feet come back to his hips")],
    beats: 1, effort: 0.12,
  }),
  opt("opt.xguard.bottom.they-stepping.to-slx-from-x", "slx-entry", {
    needs: [needCtl("you", "single-leg", "the ankle grip must survive the switch", 2, true)],
    effects: [gain("you", "leg-entanglement", 2), gain("you", "foot-on-hip", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "free-leg"],
    forces: [force("you", "far-ankle", "near-knee", "pull-in", 0.7, "your outside leg slides behind his knee"), force("you", "near-ankle", "near-hip", "push-away", 0.55, "your inside foot goes to his hip")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.xguard.bottom.they-stepping.tsu-x", "technical-stand-up", {
    needs: [needCtl("you", "single-leg", "the ankle grip is kept as you stand", 1, true), needBody("you", "base", ">=", 0.35, "you need a hand to post")],
    effects: [dial("you", "base", 0.35), lose("you", "leg-entanglement"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.6, "you keep the ankle"), force("you", "far-ankle", "near-ankle", "drive-down", 0.6, "your free foot comes under you")],
    beats: 2, effort: 0.3,
  }),

  // X-guard top
  opt("opt.xguard.top.caught.free-the-leg", "free-leg", {
    needs: [needNo("them", "single-leg", "their ankle grip cannot already be locked", true), needBody("you", "base", ">=", 0.35, "you need to sit your hips back over the free leg")],
    effects: [lose("them", "single-leg"), lose("them", "leg-entanglement"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sweep-x", "sweep-hip-bump"],
    forces: [force("you", "near-wrist", "near-ankle", "pry-open", 0.75, "you peel their ankle grip"), force("you", "hips", "near-hip", "push-away", 0.6, "you sit your hips back")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.xguard.top.caught.sit-back-sprawl", "posture-up", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a base behind the trapped leg")],
    effects: [dial("you", "base", 0.15), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sweep-x", "slx-entry"],
    forces: [force("you", "hips", "near-hip", "drive-down", 0.75, "your hips sprawl back"), force("you", "near-wrist", "head", "push-away", 0.5, "your hands post on their head")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.xguard.top.caught.step-over-pass", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.4, "their hooks must be shallow enough to back-step"), needNo("them", "single-leg", "the ankle must be free before the knee turns", true)],
    effects: [dial("them", "base", -0.2), gain("you", "near-hip-block", 1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sweep-x", "sweep-hip-bump"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee turns out and steps over the hook"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you circle to their side")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.xguard.top.caught.tap-reset", "disengage", {
    needs: [needCtl("them", "leg-entanglement", "their hooks are locked and the sweep is landing", 2, true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.02)],
    counter: [],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you tap and stop the rotation")],
    beats: 1, effort: 0.05,
  }),
];

export const threats: ThreatSim[] = [
  threat("thr.butterfly.bottom.hooks-stuffed.pass-side", "pass-torreando", {
    needs: [needBody("them", "pressure", ">=", 0.7, "their hips must be low and heavy"), needCtl("them", "near-hip-block", "they have your hooks pinned")],
    counter: ["reguard", "knee-shield", "roll-turtle"],
    forces: [force("them", "hips", "near-hip", "drag-across", 0.75, "their hips slide away from your hooks"), force("them", "near-wrist", "near-shoulder", "drive-down", 0.65, "their hands pin your shoulders")],
    effort: 0.36,
  }),
  threat("thr.butterfly.bottom.hooks-stuffed.knee-cut-half", "pass-knee-slice", {
    needs: [needCtl("them", "near-hip-block", "they have your feet pinned"), needBody("you", "mobility", "<=", 0.35, "your hips must still be flat")],
    counter: ["reguard", "knee-shield"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.75, "their knee lifts across your thigh"), force("them", "near-wrist", "near-hip", "drive-down", 0.5, "their hand keeps your hip down")],
    effort: 0.34,
  }),
  threat("thr.butterfly.bottom.hooks-stuffed.back-step", "back-take", {
    needs: [needBody("you", "square", "<=", 0.45, "you must be turning away"), needCtl("them", "near-hip-block", "they have a hand on your shoulder")],
    counter: ["reguard", "knee-shield"],
    forces: [force("them", "near-wrist", "near-arm", "drag-across", 0.7, "their hand slides over your shoulder"), force("them", "chest", "back", "drive-forward", 0.6, "their chest follows you around")],
    effort: 0.36,
  }),
  threat("thr.butterfly.top.they-underhooked.sweep", "sweep-butterfly", {
    needs: [needCtl("them", "underhook", "they have both underhooks"), needCtl("them", "butterfly-hook", "their hooks are loaded")],
    counter: ["whizzer", "posture-up"],
    forces: [force("them", "near-ankle", "near-leg", "lift", 0.85, "their hook lifts your thigh"), force("them", "near-arm", "chest", "pull-in", 0.75, "their underhooks pull your chest down")],
    effort: 0.4,
  }),
  threat("thr.butterfly.top.they-underhooked.back", "back-take", {
    needs: [needCtl("them", "underhook", "their underhook is climbing to your armpit"), needBody("you", "square", "<=", 0.5, "your hips must be turning away")],
    counter: ["whizzer", "posture-up"],
    forces: [force("them", "near-arm", "far-shoulder", "pull-in", 0.75, "their underhook climbs your shoulder"), force("them", "hips", "near-hip", "twist", 0.65, "their hips step behind you")],
    effort: 0.38,
  }),
  threat("thr.open.bottom.passer-engaged.pass", "pass-torreando", {
    needs: [needCtl("them", "near-hip-block", "both hands are on your knees"), needBody("them", "base", ">=", 0.5, "they need a base to swing their hips")],
    counter: ["frame-hip", "knee-shield", "shrimp"],
    forces: [force("them", "near-wrist", "near-knee", "drive-down", 0.8, "their hands pin your knees"), force("them", "hips", "near-hip", "drag-across", 0.7, "their hips swing toward your hip")],
    effort: 0.36,
  }),
  threat("thr.open.bottom.passer-engaged.knee-cut", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.5, "they need their trail leg back"), needBody("you", "mobility", "<=", 0.4, "your hips must still be flat")],
    counter: ["frame-hip", "knee-shield", "shrimp"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "their knee slices into your thigh"), force("them", "near-wrist", "near-hip", "drive-down", 0.55, "their hand pins your hip")],
    effort: 0.34,
  }),
  threat("thr.open.bottom.passer-engaged.stack", "stack", {
    needs: [needBody("them", "pressure", ">=", 0.7, "they need to drive their weight forward"), needCtl("them", "near-hip-block", "they have a hand under your thigh")],
    counter: ["frame-hip", "shrimp"],
    forces: [force("them", "near-arm", "far-leg", "lift", 0.75, "their arm lifts under your thigh"), force("them", "chest", "hips", "drive-down", 0.75, "their chest stacks your hips")],
    effort: 0.4,
  }),
  threat("thr.open.top.ankles-grabbed.sweep", "sweep-scissor", {
    needs: [needCtl("them", "single-leg", "they have both ankles"), needCtl("them", "foot-on-hip", "their feet are on your hips")],
    counter: ["strip-grip", "pressure"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "they pull your ankles toward them"), force("them", "near-ankle", "near-hip", "push-away", 0.85, "their feet push your hips off line")],
    effort: 0.38,
  }),
  threat("thr.open.top.ankles-grabbed.slx", "slx-entry", {
    needs: [needCtl("them", "single-leg", "they have one ankle"), needCtl("them", "foot-on-hip", "their foot is on your hip")],
    counter: ["strip-grip", "pressure"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.65, "they hook your ankle"), force("them", "hips", "near-hip", "twist", 0.7, "their hips slide under your leg")],
    effort: 0.38,
  }),
  threat("thr.open.top.ankles-grabbed.xguard", "xguard-entry", {
    needs: [needCtl("them", "single-leg", "they have the ankle"), needBody("them", "mobility", ">=", 0.5, "they must be able to slide under you")],
    counter: ["strip-grip", "pressure"],
    forces: [force("them", "far-ankle", "near-leg", "pull-in", 0.75, "their outside foot hooks your knee"), force("them", "near-ankle", "near-hip", "push-away", 0.6, "their inside leg crosses your thigh")],
    effort: 0.4,
  }),
  threat("thr.dlr.bottom.passer-stripping.pass", "pass-torreando", {
    needs: [needCtl("them", "near-hip-block", "they have your hook knee pinned"), needBody("them", "base", ">=", 0.55, "they need a standing base to step through")],
    counter: ["dlr-entry", "open-guard", "technical-stand-up"],
    forces: [force("them", "near-wrist", "near-knee", "drive-down", 0.8, "they pin your hook knee"), force("them", "near-knee", "near-leg", "drag-across", 0.65, "their knee steps through")],
    effort: 0.38,
  }),
  threat("thr.dlr.bottom.passer-stripping.leg-drag", "pass-leg-drag", {
    needs: [needCtl("them", "near-hip-block", "they have your hook ankle or knee"), needBody("them", "base", ">=", 0.5, "they need a base to drag")],
    counter: ["open-guard", "dlr-entry"],
    forces: [force("them", "near-wrist", "near-leg", "drag-across", 0.8, "they drag your hook leg across their hip"), force("them", "near-ankle", "near-hip", "drive-down", 0.6, "they circle toward your side")],
    effort: 0.36,
  }),
  threat("thr.dlr.bottom.passer-stripping.knee-slice", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.5, "they need their free foot back"), needCtl("them", "near-hip-block", "they have your knee controlled")],
    counter: ["open-guard", "dlr-entry"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "their knee slices across your thigh"), force("them", "near-wrist", "near-hip", "drive-down", 0.55, "their hand pins your hip")],
    effort: 0.36,
  }),
  threat("thr.kguard.bottom.stalled.pass", "pass-torreando", {
    needs: [needCtl("them", "near-hip-block", "they have your shin pinned"), needBody("them", "base", ">=", 0.55, "they need a base to step across")],
    counter: ["ashi-entry", "open-guard"],
    forces: [force("them", "near-wrist", "near-leg", "drive-down", 0.8, "they pin your shin"), force("them", "near-knee", "near-leg", "drag-across", 0.7, "their knee steps across")],
    effort: 0.36,
  }),
  threat("thr.kguard.bottom.stalled.turn-back", "back-take", {
    needs: [needBody("you", "square", "<=", 0.4, "you must be turning away"), needCtl("them", "near-hip-block", "they have a hand on your shoulder")],
    counter: ["ashi-entry", "open-guard"],
    forces: [force("them", "near-wrist", "near-arm", "drag-across", 0.7, "their hand slides to your armpit"), force("them", "chest", "back", "drive-forward", 0.6, "their chest follows you")],
    effort: 0.36,
  }),
  threat("thr.xguard.bottom.they-stepping.pass", "pass-torreando", {
    needs: [needCtl("them", "near-hip-block", "they pin your knee"), needBody("them", "base", ">=", 0.55, "they need a base to step across")],
    counter: ["slx-entry", "technical-stand-up"],
    forces: [force("them", "near-wrist", "near-knee", "drive-down", 0.8, "they push your knee down"), force("them", "near-ankle", "near-hip", "drag-across", 0.7, "they step across your hook")],
    effort: 0.38,
  }),
  threat("thr.xguard.top.caught.sweep", "sweep-x", {
    needs: [needCtl("them", "leg-entanglement", "their hooks are on your leg"), needCtl("them", "single-leg", "they have your ankle")],
    counter: ["free-leg", "posture-up"],
    forces: [force("them", "near-ankle", "near-leg", "lift", 0.85, "their hook lifts your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "they pull your ankle in")],
    effort: 0.4,
  }),
  threat("thr.xguard.top.caught.slx", "slx-entry", {
    needs: [needCtl("them", "leg-entanglement", "their hooks are on your leg"), needCtl("them", "single-leg", "they have your ankle")],
    counter: ["free-leg", "posture-up"],
    forces: [force("them", "far-ankle", "near-knee", "pull-in", 0.75, "their outside leg slides behind your knee"), force("them", "near-ankle", "near-hip", "push-away", 0.55, "their inside foot goes to your hip")],
    effort: 0.36,
  }),
];
