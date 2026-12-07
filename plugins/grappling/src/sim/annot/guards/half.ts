import type { OptionSim, SituationSim, ThreatSim } from "../../types.ts";
import { ctl, dial, force, gain, head, lose, needBody, needCtl, needHead, needNo, opt, situation, threat } from "./helpers.ts";

/** Half guard: underhook, flattened, dogfight, knee shield, deep half, and the top. */
export const situations: SituationSim[] = [
  situation("sit.halfg.bottom.underhook", [
    ctl("you", "underhook", 3), ctl("you", "half-guard-lockdown", 2),
    ctl("them", "chest-pressure", 2), ctl("them", "crossface", 1),
  ], { posture: 0.55, base: 0.5, square: 0.45, pressure: 0.4, mobility: 0.6, head: "inside" },
  { posture: 0.6, base: 0.55, square: 0.55, pressure: 0.65, mobility: 0.45, head: "above" }),

  situation("sit.halfg.bottom.flattened", [
    ctl("them", "crossface", 3), ctl("them", "chest-pressure", 3), ctl("them", "near-hip-block", 2),
    ctl("you", "half-guard-lockdown", 1),
  ], { posture: 0.15, base: 0.2, square: 0.25, pressure: 0.1, mobility: 0.3, head: "below" },
  { posture: 0.85, base: 0.7, square: 0.8, pressure: 0.85, mobility: 0.55, head: "above" }),

  situation("sit.halfg.bottom.dogfight", [
    ctl("you", "underhook", 3), ctl("them", "whizzer", 3),
  ], { posture: 0.6, base: 0.45, square: 0.5, pressure: 0.5, mobility: 0.55, head: "inside" },
  { posture: 0.55, base: 0.5, square: 0.6, pressure: 0.6, mobility: 0.45, head: "above" }),

  situation("sit.halfg.bottom.kimura-grip", [
    ctl("you", "kimura-grip", 3), ctl("you", "figure-four", 3), ctl("them", "frame-hip", 1),
  ], { posture: 0.55, base: 0.5, square: 0.4, pressure: 0.45, mobility: 0.5, head: "inside" },
  { posture: 0.4, base: 0.45, square: 0.5, pressure: 0.5, mobility: 0.35, head: "above" }),

  situation("sit.halfg.kneeshield.bottom.framed", [
    ctl("you", "knee-shield", 3), ctl("you", "half-guard-lockdown", 2), ctl("you", "frame-neck", 2),
  ], { posture: 0.5, base: 0.45, square: 0.35, pressure: 0.35, mobility: 0.65, head: "below" },
  { posture: 0.7, base: 0.6, square: 0.6, pressure: 0.55, mobility: 0.5, head: "above" }),

  situation("sit.halfg.kneeshield.bottom.crushed", [
    ctl("them", "crossface", 2), ctl("them", "chest-pressure", 3), ctl("you", "knee-shield", 1),
  ], { posture: 0.2, base: 0.25, square: 0.3, pressure: 0.15, mobility: 0.25, head: "below" },
  { posture: 0.8, base: 0.65, square: 0.75, pressure: 0.9, mobility: 0.5, head: "above" }),

  situation("sit.halfg.kneeshield.bottom.underhook-shield", [
    ctl("you", "underhook", 3), ctl("you", "knee-shield", 3),
  ], { posture: 0.6, base: 0.5, square: 0.4, pressure: 0.45, mobility: 0.6, head: "inside" },
  { posture: 0.6, base: 0.55, square: 0.6, pressure: 0.55, mobility: 0.45, head: "above" }),

  situation("sit.halfg.deep.bottom.entered", [
    ctl("you", "deep-half-underhook", 3), ctl("you", "half-guard-lockdown", 2), ctl("them", "frame-hip", 1),
  ], { posture: 0.35, base: 0.4, square: 0.35, pressure: 0.4, mobility: 0.55, head: "below" },
  { posture: 0.7, base: 0.6, square: 0.7, pressure: 0.6, mobility: 0.4, head: "above" }),

  situation("sit.halfg.deep.bottom.pinned", [
    ctl("them", "chest-pressure", 3), ctl("them", "near-hip-block", 2), ctl("you", "deep-half-underhook", 2),
  ], { posture: 0.1, base: 0.15, square: 0.25, pressure: 0.1, mobility: 0.2, fatigue: 0.25, head: "below" },
  { posture: 0.85, base: 0.7, square: 0.8, pressure: 0.9, mobility: 0.5, head: "above" }),

  situation("sit.halfg.top.crossface-underhook", [
    ctl("you", "crossface", 3), ctl("you", "underhook", 3), ctl("them", "half-guard-lockdown", 2),
  ], { posture: 0.8, base: 0.7, square: 0.7, pressure: 0.8, mobility: 0.55, head: "above" },
  { posture: 0.2, base: 0.3, square: 0.25, pressure: 0.2, mobility: 0.3, head: "below" }),

  situation("sit.halfg.top.flattened-out", [
    ctl("you", "crossface", 2), ctl("you", "chest-pressure", 3), ctl("them", "half-guard-lockdown", 1),
  ], { posture: 0.85, base: 0.7, square: 0.75, pressure: 0.9, mobility: 0.55, head: "above" },
  { posture: 0.1, base: 0.2, square: 0.2, pressure: 0.1, mobility: 0.15, head: "below" }),

  situation("sit.halfg.top.underhooked", [
    ctl("them", "underhook", 3), ctl("you", "whizzer", 2), ctl("them", "half-guard-lockdown", 2),
  ], { posture: 0.55, base: 0.5, square: 0.6, pressure: 0.5, mobility: 0.45, head: "above" },
  { posture: 0.6, base: 0.45, square: 0.45, pressure: 0.55, mobility: 0.55, head: "inside" }),

  situation("sit.halfg.top.vs-knee-shield", [
    ctl("you", "crossface", 2), ctl("them", "knee-shield", 3), ctl("them", "frame-neck", 2),
  ], { posture: 0.7, base: 0.6, square: 0.65, pressure: 0.55, mobility: 0.5, head: "above" },
  { posture: 0.55, base: 0.45, square: 0.35, pressure: 0.45, mobility: 0.55, head: "below" }),

  situation("sit.halfg.top.vs-deep-half", [
    ctl("them", "deep-half-underhook", 3), ctl("them", "half-guard-lockdown", 2),
  ], { posture: 0.6, base: 0.5, square: 0.65, pressure: 0.5, mobility: 0.45, head: "above" },
  { posture: 0.35, base: 0.4, square: 0.3, pressure: 0.45, mobility: 0.55, head: "below" }),

  situation("sit.halfg.bottom.tap-kimura", [
    ctl("you", "kimura-grip", 3), ctl("you", "figure-four", 3),
  ], { posture: 0.6, base: 0.5, square: 0.4, pressure: 0.55, mobility: 0.4, head: "inside" },
  { posture: 0.1, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.halfg.bottom.tap-darce", [
    ctl("you", "darce-grip", 3), ctl("you", "figure-four", 2),
  ], { posture: 0.6, base: 0.5, square: 0.5, pressure: 0.6, mobility: 0.4, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.halfg.top.tap-darce", [
    ctl("you", "darce-grip", 3), ctl("you", "figure-four", 2),
  ], { posture: 0.75, base: 0.6, square: 0.7, pressure: 0.8, mobility: 0.5, head: "above" },
  { posture: 0.1, base: 0.15, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" }),

  situation("sit.halfg.top.tapped-darce", [
    ctl("them", "darce-grip", 3), ctl("them", "figure-four", 2),
  ], { posture: 0.1, base: 0.15, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.7, head: "below" },
  { posture: 0.75, base: 0.6, square: 0.7, pressure: 0.8, mobility: 0.5, head: "above" }),
];

export const options: OptionSim[] = [
  // bottom underhook
  opt("opt.halfg.bottom.underhook.underhook-sweep", "sweep-hip-bump", {
    needs: [
      needCtl("you", "underhook", "the underhook must be deep to the far shoulder, not a shallow wrist", 3, true),
      needBody("you", "base", ">=", 0.4, "you need a knee under you to come up on the sweep"),
      needHead("you", "inside", "your head tight under his chin stops the crossface"),
    ],
    effects: [gain("you", "underhook", 3), dial("them", "base", -0.3), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sprawl", "crossface", "snap-down"],
    forces: [force("you", "near-shoulder", "chest", "drive-forward", 0.8, "your shoulder drives through his ribs"), force("you", "near-knee", "near-leg", "lift", 0.7, "your knee lifts his trapped leg")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.bottom.underhook.back-take", "back-take", {
    needs: [
      needCtl("you", "underhook", "the underhook becomes the seatbelt as you turn behind", 3, true),
      needBody("you", "mobility", ">=", 0.5, "you have to hip out before your shoulders turn"),
      needBody("them", "pressure", ">=", 0.5, "he must be leaning forward for the back to open"),
    ],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.35), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "crossface"],
    forces: [force("you", "near-arm", "far-shoulder", "pull-in", 0.7, "your underhook pulls across his back"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide behind his hip")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.bottom.underhook.darce", "darce", {
    needs: [
      needCtl("you", "underhook", "the underhook arm threads under his neck for the D'arce", 3, true),
      needHead("them", "below", "his head must be low enough to thread the arm"),
      needBody("you", "mobility", ">=", 0.5, "you have to walk your hips toward the choking side"),
    ],
    effects: [gain("you", "darce-grip", 3), gain("you", "figure-four", 2), dial("them", "posture", -0.2)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "pressure"],
    forces: [force("you", "near-arm", "neck", "squeeze", 0.85, "your arm threads under his neck"), force("you", "near-shoulder", "chest", "drive-down", 0.6, "your shoulder drives his head down")],
    beats: 2, effort: 0.36,
  }),
  opt("opt.halfg.bottom.underhook.kimura-trap", "kimura", {
    needs: [
      needCtl("you", "underhook", "the underhook arm becomes the figure-four over his wrist", 2, true),
      needCtl("you", "frame-hip", "your free hand must control his wrist on your back or chest", 1),
    ],
    effects: [gain("you", "kimura-grip", 3), gain("you", "figure-four", 2), dial("them", "square", -0.2)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["crossface", "pressure", "strip-grip"],
    forces: [force("you", "near-wrist", "far-wrist", "twist", 0.75, "your forearm traps his wrist"), force("you", "near-shoulder", "chest", "drive-forward", 0.5, "you sit toward him to load the shoulder")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.bottom.underhook.knee-shield", "knee-shield", {
    needs: [
      needCtl("you", "half-guard-lockdown", "the trapped leg must be held between your knees", 1, true),
      needBody("you", "mobility", ">=", 0.45, "you need a gap to bring the top knee through"),
    ],
    effects: [gain("you", "knee-shield", 3), gain("you", "frame-neck", 1), dial("them", "pressure", -0.1)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-knee", "near-hip", "push-away", 0.75, "your shin crosses his hip"), force("you", "near-wrist", "near-hip", "pull-in", 0.5, "your hand frames his neck line")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.halfg.bottom.underhook.dive-deep", "sweep-hip-bump", {
    needs: [
      needCtl("you", "half-guard-lockdown", "the trapped leg is the anchor you dive under", 2, true),
      needBody("them", "posture", ">=", 0.6, "he must be upright enough for your head to pass under his hip"),
    ],
    effects: [gain("you", "deep-half-underhook", 2), dial("you", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "pressure", "crossface"],
    forces: [force("you", "head", "near-leg", "drive-down", 0.7, "your head drops under his thigh"), force("you", "near-arm", "near-knee", "pull-in", 0.6, "your arm hugs the trapped leg")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.bottom.underhook.recover-closed", "closed-guard", {
    needs: [
      needNo("them", "knee-line-passed", "his knee cannot already be past your knee line", true),
      needBody("you", "mobility", ">=", 0.45, "you must shrimp to free the trapped knee"),
    ],
    effects: [gain("you", "closed-guard", 2), lose("you", "half-guard-lockdown"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "you push his hip to make room"), force("you", "near-leg", "hips", "pull-in", 0.7, "your legs come back around his waist")],
    beats: 2, effort: 0.24,
  }),

  // flattened
  opt("opt.halfg.bottom.flattened.frame-crossface", "frame-neck", {
    needs: [needNo("them", "crossface", "the crossface arm cannot already be locked on your jaw", true)],
    effects: [gain("you", "frame-neck", 2), dial("them", "pressure", -0.1), dial("you", "mobility", 0.05)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-arm", "near-shoulder", "push-away", 0.7, "your forearm frames his shoulder"), force("you", "far-wrist", "near-hip", "push-away", 0.5, "your other hand frames his hip")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.halfg.bottom.flattened.hip-escape-underhook", "shrimp", {
    needs: [
      needBody("you", "mobility", ">=", 0.35, "you need hip room to shrimp onto your side"),
      needNo("them", "near-hip-block", "his far hand cannot be pinning your hip flat", true),
    ],
    effects: [gain("you", "underhook", 2), gain("you", "elbow-knee-connection", 1), dial("you", "square", -0.3), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.75, "your hips shrimp to your side"), force("you", "near-arm", "far-arm", "pull-in", 0.6, "your arm pummels under his armpit")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.halfg.bottom.flattened.knee-shield-frame", "knee-shield", {
    needs: [needBody("you", "mobility", ">=", 0.35, "you need a slight gap to bring the knee between you")],
    effects: [gain("you", "knee-shield", 2), gain("you", "frame-neck", 1), dial("them", "pressure", -0.15)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "near-knee", "near-hip", "push-away", 0.75, "your knee comes between his chest and your hip"), force("you", "near-arm", "near-arm", "push-away", 0.5, "your hand frames his bicep")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.halfg.bottom.flattened.roll-to-turtle", "roll-turtle", {
    needs: [needNo("them", "body-triangle", "his legs cannot already be locked around your hips", true)],
    effects: [lose("you", "half-guard-lockdown"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["back-take", "pressure"],
    forces: [force("you", "near-shoulder", "far-hip", "twist", 0.7, "you bridge toward the crossface side"), force("you", "near-knee", "near-hip", "drive-forward", 0.6, "your knees come under you")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.halfg.bottom.flattened.recover-closed", "closed-guard", {
    needs: [needNo("them", "knee-line-passed", "his knee is still inside yours; once it is past, the guard cannot close", true)],
    effects: [gain("you", "closed-guard", 2), lose("you", "half-guard-lockdown"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pass-knee-slice", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "you frame the hip and shrimp away"), force("you", "near-knee", "hips", "pull-in", 0.65, "you draw the knee through and lock the ankles")],
    beats: 2, effort: 0.26,
  }),
  opt("opt.halfg.bottom.flattened.buggy", "buggy", {
    needs: [
      needBody("you", "mobility", ">=", 0.2, "you must free the trapped leg enough to bring the near knee to your chest"),
      needBody("them", "posture", "<=", 0.9, "his head and near arm are low enough to wrap with your legs"),
      needNo("them", "knee-line-passed", "his knee cannot already be past your hip line or the legs cannot close", true),
    ],
    effects: [gain("you", "triangle-lock", 1), gain("you", "inside-position", 1), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08), dial("you", "base", -0.04)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-knee", "chest", "pull-in", 0.7, "your near knee comes to your chest"), force("you", "far-leg", "neck", "drag-across", 0.65, "your top leg wraps over his head and near arm")],
    beats: 2, effort: 0.3,
  }),

  // dogfight
  opt("opt.halfg.bottom.dogfight.come-up-to-feet", "technical-stand-up", {
    needs: [
      needCtl("you", "underhook", "the underhook must stay deep as you rise", 3, true),
      needHead("you", "inside", "your head must stay under his chin, not in front of his chest"),
      needBody("you", "base", ">=", 0.45, "you need one foot planted to stand"),
    ],
    effects: [gain("you", "underhook", 3), dial("you", "base", 0.3), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "sprawl", "pressure"],
    forces: [force("you", "near-shoulder", "chest", "drive-forward", 0.75, "your shoulder drives into his ribs"), force("you", "near-ankle", "near-hip", "push-away", 0.6, "your inside foot steps up")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.bottom.dogfight.take-the-back", "back-take", {
    needs: [
      needCtl("you", "underhook", "the underhook lifts to his armpit for the seatbelt", 3, true),
      needHead("you", "outside", "your head must slide to his back, not stay under his chin"),
    ],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.35), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "crossface"],
    forces: [force("you", "near-arm", "far-shoulder", "pull-in", 0.7, "your underhook pulls across his shoulder"), force("you", "head", "back", "drag-across", 0.6, "your head slides behind his shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.halfg.bottom.dogfight.sweep-over", "sweep-hip-bump", {
    needs: [
      needCtl("you", "underhook", "the underhook is the lever over the trapped leg", 3, true),
      needBody("them", "base", "<=", 0.55, "his base must be narrow enough to take over the trapped knee"),
    ],
    effects: [dial("them", "base", -0.35), dial("you", "pressure", 0.1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sprawl", "base-out", "crossface"],
    forces: [force("you", "near-shoulder", "near-knee", "drive-forward", 0.75, "your shoulder drives his knee back"), force("you", "near-arm", "far-shoulder", "pull-in", 0.6, "your underhook pulls him over the trapped leg")],
    beats: 2, effort: 0.32,
  }),

  // kimura grip
  opt("opt.halfg.bottom.kimura-grip.finish-kimura", "kimura", {
    needs: [
      needCtl("you", "kimura-grip", "the figure-four must already be closed", 3, true),
      needHead("you", "inside", "your head stays tight so he cannot roll out"),
      needBody("you", "mobility", ">=", 0.45, "you must be able to sit up into the shoulder"),
    ],
    effects: [gain("you", "kimura-grip", 3), dial("them", "posture", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["strip-grip", "pressure", "roll-turtle"],
    forces: [force("you", "near-wrist", "far-wrist", "twist", 0.85, "you turn the wrist behind his back"), force("you", "near-shoulder", "chest", "drive-forward", 0.55, "you sit up to load the shoulder")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.halfg.bottom.kimura-grip.kimura-sweep", "sweep-hip-bump", {
    needs: [
      needCtl("you", "kimura-grip", "the grip is the handle that rolls him", 3, true),
      needBody("you", "base", ">=", 0.4, "you need a hip and foot under you to drive"),
    ],
    effects: [dial("them", "base", -0.3), gain("you", "kimura-grip", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "pressure"],
    forces: [force("you", "near-wrist", "far-wrist", "pull-in", 0.7, "you pull the arm to your chest"), force("you", "hips", "near-hip", "lift", 0.7, "your hips drive into him")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.bottom.kimura-grip.kimura-back", "back-take", {
    needs: [
      needCtl("you", "kimura-grip", "the arm stays trapped as you climb", 3, true),
      needBody("you", "mobility", ">=", 0.5, "you must hip out and lift the arm to slide behind"),
    ],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "strip-grip"],
    forces: [force("you", "near-wrist", "far-wrist", "lift", 0.7, "you lift the trapped arm"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide behind his")],
    beats: 2, effort: 0.32,
  }),

  // knee shield framed
  opt("opt.halfg.kneeshield.bottom.framed.get-underhook", "pummel-underhook", {
    needs: [
      needCtl("you", "knee-shield", "the shield holds him off while your arm pummels", 2, true),
      needBody("you", "mobility", ">=", 0.4, "you need a hip shift to make the arm space"),
    ],
    effects: [gain("you", "underhook", 2), dial("them", "pressure", -0.1), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "far-arm", "far-arm", "pull-in", 0.65, "your far arm swims under his armpit"), force("you", "near-wrist", "near-arm", "push-away", 0.5, "your near hand frames his bicep")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.halfg.kneeshield.bottom.framed.to-open-guard", "open-guard", {
    needs: [needBody("them", "pressure", "<=", 0.65, "his weight cannot already be past your knee"), needBody("you", "mobility", ">=", 0.4, "you must shrimp to free the bottom leg")],
    effects: [gain("you", "foot-on-hip", 2), lose("you", "knee-shield"), lose("you", "half-guard-lockdown"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pass-knee-slice", "pressure"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.7, "both feet come to his hips"), force("you", "hips", "near-shoulder", "twist", 0.5, "you shrimp the bottom leg free")],
    beats: 2, effort: 0.24,
  }),
  opt("opt.halfg.kneeshield.bottom.framed.old-school", "sweep-hip-bump", {
    needs: [
      needCtl("you", "underhook", "the underhook is the lever over the trapped leg", 2, true),
      needCtl("you", "knee-shield", "the shield keeps his weight off while you reach the far ankle", 2),
      needBody("them", "base", "<=", 0.6, "his far foot must be light enough to lift"),
    ],
    effects: [dial("them", "base", -0.3), gain("you", "underhook", 2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sprawl", "crossface"],
    forces: [force("you", "far-wrist", "far-ankle", "pull-in", 0.65, "your free hand grabs his far ankle"), force("you", "near-shoulder", "chest", "drive-forward", 0.6, "your head drives into his ribs")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.kneeshield.bottom.framed.technical-stand-up", "technical-stand-up", {
    needs: [needBody("you", "base", ">=", 0.35, "you need a posted hand and foot to rise"), needBody("them", "pressure", "<=", 0.6, "he must not be crushing the shield as you stand")],
    effects: [dial("you", "base", 0.35), lose("you", "knee-shield"), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "your hand posts on his hip"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "your foot comes under you")],
    beats: 2, effort: 0.3,
  }),

  // knee shield crushed
  opt("opt.halfg.kneeshield.bottom.crushed.turn-hips-recover", "bridge", {
    needs: [needBody("you", "mobility", ">=", 0.3, "you need to be able to bridge on the shoulder side")],
    effects: [gain("you", "knee-shield", 2), dial("them", "pressure", -0.1), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.7, "your hips turn out from under his chest"), force("you", "near-knee", "near-hip", "push-away", 0.65, "your knee re-inserts on his hip")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.halfg.kneeshield.bottom.crushed.underhook-fight", "pummel-underhook", {
    needs: [needNo("you", "frame-bicep", "your arm must be free to swim, not pinned to your own chest", true)],
    effects: [gain("you", "underhook", 2), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["crossface", "pressure"],
    forces: [force("you", "near-arm", "far-arm", "pull-in", 0.7, "your arm digs under his armpit"), force("you", "head", "chest", "pull-in", 0.5, "your head comes to his chest")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.halfg.kneeshield.bottom.crushed.roll-turtle-ks", "roll-turtle", {
    needs: [needBody("you", "mobility", ">=", 0.25, "you need space on one side to turn")],
    effects: [lose("you", "knee-shield"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["back-take", "pressure"],
    forces: [force("you", "near-shoulder", "near-hip", "twist", 0.7, "you turn to the side of your trapped leg"), force("you", "near-knee", "near-hip", "drive-forward", 0.6, "your knees come under you")],
    beats: 1, effort: 0.3,
  }),

  // knee shield + underhook
  opt("opt.halfg.kneeshield.bottom.underhook-shield.tsu", "technical-stand-up", {
    needs: [
      needCtl("you", "underhook", "the underhook keeps him from following you up", 2, true),
      needCtl("you", "knee-shield", "the shield pushes his hips away as you stand", 2),
      needBody("you", "base", ">=", 0.35, "you need a hand and foot posted"),
    ],
    effects: [dial("you", "base", 0.35), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["snap-down", "pressure"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "your free hand posts"), force("you", "near-ankle", "near-ankle", "drive-down", 0.55, "your foot comes under you")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.kneeshield.bottom.underhook-shield.dogfight-up", "sweep-hip-bump", {
    needs: [needCtl("you", "underhook", "the underhook drives the rise", 3, true), needBody("you", "base", ">=", 0.4, "you need a knee to come up onto")],
    effects: [gain("you", "underhook", 3), dial("you", "posture", 0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["sprawl", "crossface"],
    forces: [force("you", "near-shoulder", "chest", "drive-forward", 0.7, "your head drives into his ribs"), force("you", "near-knee", "near-hip", "lift", 0.55, "your knee comes under you")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.halfg.kneeshield.bottom.underhook-shield.shield-back", "back-take", {
    needs: [needCtl("you", "underhook", "the underhook becomes the seatbelt", 3, true), needBody("them", "pressure", ">=", 0.5, "he must be leaning forward for the back to show")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "crossface"],
    forces: [force("you", "near-arm", "far-shoulder", "pull-in", 0.7, "your underhook pulls across his back"), force("you", "hips", "near-hip", "twist", 0.65, "your hips slide behind his")],
    beats: 2, effort: 0.32,
  }),

  // deep half entered
  opt("opt.halfg.deep.bottom.entered.deep-sweep", "sweep-hip-bump", {
    needs: [
      needCtl("you", "deep-half-underhook", "your arm must stay tight around the trapped thigh", 3, true),
      needBody("them", "base", "<=", 0.55, "his posted leg must be narrow enough to lift"),
      needBody("you", "mobility", ">=", 0.45, "you must be able to lift with the hips and shoulder"),
    ],
    effects: [dial("them", "base", -0.35), gain("you", "deep-half-underhook", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sprawl", "pressure"],
    forces: [force("you", "near-shoulder", "near-hip", "lift", 0.8, "your shoulder lifts the trapped thigh"), force("you", "hips", "near-hip", "drive-forward", 0.7, "your hips come up outside the leg")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.deep.bottom.entered.backdoor", "back-take", {
    needs: [
      needCtl("you", "deep-half-underhook", "the thigh grip keeps him from turning into you", 3, true),
      needHead("you", "outside", "your head must slide behind his hip"),
    ],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pressure", "sprawl"],
    forces: [force("you", "head", "far-hip", "drag-across", 0.7, "your head slides behind his hip"), force("you", "near-arm", "near-leg", "pull-in", 0.6, "your arm holds the thigh as you leave")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.deep.bottom.entered.out-to-closed", "closed-guard", {
    needs: [needBody("you", "mobility", ">=", 0.4, "you must be able to shrimp out of the leg")],
    effects: [lose("you", "deep-half-underhook"), gain("you", "closed-guard", 1), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["pressure", "pass-knee-slice"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.6, "you frame the hip"), force("you", "hips", "near-shoulder", "twist", 0.6, "you shrimp out and bring the legs around")],
    beats: 2, effort: 0.26,
  }),

  // deep half pinned
  opt("opt.halfg.deep.bottom.pinned.escape-out-the-front", "shrimp", {
    needs: [needBody("you", "mobility", ">=", 0.25, "you must get your hips moving before your head"), needNo("them", "near-hip-block", "his hand cannot already pin your hip to the mat", true)],
    effects: [dial("you", "square", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "pass-torreando"],
    forces: [force("you", "hips", "near-shoulder", "twist", 0.65, "your hips shrimp out from under his weight"), force("you", "near-wrist", "near-hip", "push-away", 0.55, "your hand frames his hip")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.halfg.deep.bottom.pinned.roll-out-back", "roll-turtle", {
    needs: [needBody("you", "mobility", ">=", 0.3, "you need room under his hips to roll")],
    effects: [lose("you", "deep-half-underhook"), gain("them", "turtle-ride", 1), dial("you", "fatigue", 0.1)],
    fail: [dial("you", "fatigue", 0.12)],
    counter: ["back-take", "pressure"],
    forces: [force("you", "near-arm", "near-leg", "pull-in", 0.6, "you keep the thigh as you roll"), force("you", "hips", "far-hip", "twist", 0.7, "your hips roll under his")],
    beats: 2, effort: 0.34,
  }),

  // top half
  opt("opt.halfg.top.crossface-underhook.free-the-leg", "pass-knee-slice", {
    needs: [
      needCtl("you", "crossface", "the crossface keeps his shoulders flat while the leg comes free", 2, true),
      needCtl("you", "underhook", "the underhook pins his far hip", 2, true),
    ],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "your knee turns out and slides free"), force("you", "near-shoulder", "chin", "drive-down", 0.7, "your crossface keeps his head turned")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.top.crossface-underhook.knee-slice", "pass-knee-slice", {
    needs: [needCtl("you", "crossface", "the crossface is the head control for the cut", 2, true), needBody("them", "mobility", "<=", 0.4, "his hips must be low and slow")],
    effects: [gain("you", "knee-shield", 1), dial("them", "square", -0.25), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee cuts across his thigh"), force("you", "near-shoulder", "chin", "drive-down", 0.6, "your shoulder drives his jaw away")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.top.crossface-underhook.darce-top", "darce", {
    needs: [
      needCtl("you", "underhook", "the underhook arm threads under his neck", 2, true),
      needBody("them", "square", "<=", 0.5, "his head must be turned toward you for the thread"),
    ],
    effects: [gain("you", "darce-grip", 3), gain("you", "figure-four", 2), dial("them", "posture", -0.2)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-arm", "neck", "squeeze", 0.85, "your arm threads under his neck"), force("you", "near-shoulder", "chest", "drive-down", 0.65, "your shoulder drives his head down")],
    beats: 2, effort: 0.36,
  }),
  opt("opt.halfg.top.crossface-underhook.kob-step", "knee-cut", {
    needs: [needCtl("you", "underhook", "the underhook pins his far hip as you step up", 2, true), needBody("them", "mobility", "<=", 0.4, "his torso must be flat enough to step on")],
    effects: [gain("you", "knee-on-belly", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "chest", "drive-down", 0.8, "your knee steps onto his belly"), force("you", "far-ankle", "near-hip", "push-away", 0.5, "your far foot posts")],
    beats: 2, effort: 0.28,
  }),

  // top flattened
  opt("opt.halfg.top.flattened-out.slice-through", "pass-knee-slice", {
    needs: [needBody("them", "square", ">=", 0.5, "his shoulders must be flat for the knee to clear"), needCtl("you", "crossface", "the crossface holds the shoulders down", 2)],
    effects: [gain("you", "knee-shield", 1), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pressure"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your knee slices over his thigh"), force("you", "near-hip", "near-hip", "drive-down", 0.6, "your hip drops beside him")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.top.flattened-out.free-and-pass", "pass-knee-slice", {
    needs: [needCtl("you", "crossface", "the crossface keeps him flat as the leg frees", 2, true), needCtl("you", "underhook", "the underhook controls the far hip", 2, true)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "your knee turns out and the leg slides free"), force("you", "near-wrist", "near-hip", "drive-down", 0.6, "your hand pins the far hip")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.halfg.top.flattened-out.to-mount", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.35, "his hips must be flat and slow"), needCtl("you", "crossface", "your crossface keeps his shoulders down as you step", 1)],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.15), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "chest", "drag-across", 0.75, "your knee slides across his belly"), force("you", "far-ankle", "far-hip", "drive-down", 0.6, "your far leg steps over")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.halfg.top.flattened-out.scarf-pivot", "pass-knee-slice", {
    needs: [needCtl("you", "head-control", "his head and near arm must be held for the scarf", 2, true)],
    effects: [gain("you", "head-control", 2), dial("them", "posture", -0.15), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "bridge"],
    forces: [force("you", "near-hip", "near-shoulder", "drive-down", 0.7, "your hip sits to his ribs"), force("you", "near-arm", "head", "pull-in", 0.65, "you hug his head and arm")],
    beats: 2, effort: 0.28,
  }),

  // top underhooked
  opt("opt.halfg.top.underhooked.whizzer-sprawl", "whizzer", {
    needs: [needCtl("you", "whizzer", "your arm must already be over his underhook", 2, true), needBody("you", "base", ">=", 0.4, "you need to be able to sprawl your hips back")],
    effects: [gain("you", "whizzer", 2), dial("you", "base", 0.15), dial("them", "pressure", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08), dial("them", "posture", -0.04), dial("you", "base", 0.04)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-arm", "far-arm", "twist", 0.7, "your whizzer lifts his underhook"), force("you", "hips", "near-hip", "drive-down", 0.65, "your hips sprawl back and down")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.halfg.top.underhooked.crossface-flatten", "crossface", {
    needs: [needNo("you", "frame-bicep", "your far arm must be free to cross his jaw", true)],
    effects: [gain("you", "crossface", 2), dial("them", "posture", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08), dial("them", "posture", -0.05), dial("them", "square", -0.03)],
    counter: ["pummel-underhook", "bridge"],
    forces: [force("you", "far-arm", "chin", "drag-across", 0.7, "your forearm drives across his jaw"), force("you", "near-shoulder", "near-shoulder", "drive-down", 0.65, "your shoulder drives into his chin")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.halfg.top.underhooked.step-to-back", "back-take", {
    needs: [needBody("them", "square", "<=", 0.55, "his hips must be rotating away for the back step"), needCtl("you", "whizzer", "the whizzer keeps his underhook from turning you", 1)],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.6, "you pull your trapped leg free"), force("you", "chest", "back", "drag-across", 0.7, "your chest slides to his back")],
    beats: 2, effort: 0.3,
  }),

  // top vs knee shield
  opt("opt.halfg.top.vs-knee-shield.smash-shield", "smash-shield", {
    needs: [
      needCtl("you", "crossface", "head control stops him turning into the shield", 2, true),
      needBody("you", "pressure", ">=", 0.55, "you need chest pressure to bend the shield"),
    ],
    effects: [dial("them", "mobility", -0.25), gain("you", "crossface", 2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "chest", "near-knee", "drive-down", 0.8, "your chest presses over his shield"), force("you", "hips", "near-hip", "drag-across", 0.65, "your hips walk around the knee")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.halfg.top.vs-knee-shield.step-around-kesa", "pass-knee-slice", {
    needs: [needCtl("you", "crossface", "his head must be controlled to step around", 1), needBody("them", "square", "<=", 0.6, "his hips must be turned enough to expose the far side")],
    effects: [gain("you", "head-control", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you step around the end of the shield"), force("you", "near-arm", "head", "pull-in", 0.6, "you clamp his head and arm")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.halfg.top.vs-knee-shield.knee-cut", "pass-knee-slice", {
    needs: [needBody("you", "posture", ">=", 0.6, "you need a base over the shield to cut the knee"), needCtl("you", "crossface", "head control keeps his shoulders down", 1)],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your knee cuts across the shield"), force("you", "near-wrist", "near-hip", "drive-down", 0.55, "your hand pins the far hip")],
    beats: 2, effort: 0.3,
  }),

  // top vs deep half
  opt("opt.halfg.top.vs-deep-half.sprawl-and-pull-leg", "sprawl", {
    needs: [needBody("you", "base", ">=", 0.45, "you need your hips behind you to sprawl"), needNo("them", "deep-half-underhook", "if the thigh is already hugged, the leg will not pull free", true)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "pressure", -0.15), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sweep-hip-bump", "back-take"],
    forces: [force("you", "hips", "near-hip", "drive-down", 0.7, "your hips sprawl back over his head"), force("you", "near-wrist", "head", "push-away", 0.5, "your hand controls his head")],
    beats: 1, effort: 0.3,
  }),
  opt("opt.halfg.top.vs-deep-half.crossface-the-hip", "crossface", {
    needs: [needBody("you", "base", ">=", 0.4, "you need your hips low and heavy"), needNo("you", "deep-half-underhook", "your leg must still be free enough to turn under you", true)],
    effects: [gain("you", "crossface", 2), gain("you", "near-hip-block", 1), dial("them", "pressure", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["sweep-hip-bump", "back-take"],
    forces: [force("you", "far-arm", "chin", "drag-across", 0.65, "your forearm drives across his jaw"), force("you", "hips", "head", "drive-down", 0.7, "your hips sit on his head")],
    beats: 2, effort: 0.32,
  }),
];

export const threats: ThreatSim[] = [
  threat("thr.halfg.bottom.flattened.pass-side", "pass-knee-slice", {
    needs: [needCtl("them", "crossface", "his crossface keeps your shoulders flat"), needBody("them", "pressure", ">=", 0.7, "he needs heavy shoulder pressure to step over")],
    counter: ["frame-neck", "shrimp", "knee-shield"],
    forces: [force("them", "near-shoulder", "chin", "drive-down", 0.8, "his shoulder drives into your jaw"), force("them", "near-knee", "near-leg", "drag-across", 0.7, "his knee steps over your thigh")],
    effort: 0.38,
  }),
  threat("thr.halfg.bottom.flattened.kesa-turn", "pressure", {
    needs: [needCtl("them", "crossface", "he has the crossface arm"), needBody("them", "base", ">=", 0.5, "he needs a base to walk his hips around")],
    counter: ["frame-neck", "shrimp", "roll-turtle"],
    forces: [force("them", "near-arm", "head", "pull-in", 0.75, "his arm clamps your head"), force("them", "hips", "near-hip", "drive-forward", 0.7, "his hips walk to your side")],
    effort: 0.34,
  }),
  threat("thr.halfg.bottom.flattened.knee-slice", "pass-knee-slice", {
    needs: [needBody("them", "base", ">=", 0.55, "he needs his hips free to turn the knee in"), needBody("you", "mobility", "<=", 0.35, "your hips must still be pinned")],
    counter: ["knee-shield", "shrimp", "closed-guard"],
    forces: [force("them", "near-knee", "near-leg", "drag-across", 0.8, "his knee presses across your shin"), force("them", "hips", "near-hip", "drive-forward", 0.65, "his hips turn toward your toes")],
    effort: 0.36,
  }),
  threat("thr.halfg.kneeshield.bottom.crushed.pass", "pass-knee-slice", {
    needs: [needBody("them", "pressure", ">=", 0.75, "he has to keep his chest on the shield"), needBody("you", "mobility", "<=", 0.3, "your hips must be flat")],
    counter: ["shrimp", "pummel-underhook", "roll-turtle"],
    forces: [force("them", "chest", "near-knee", "drive-down", 0.8, "his chest flattens the shield"), force("them", "hips", "near-hip", "drag-across", 0.7, "his hips swing toward your legs")],
    effort: 0.38,
  }),
  threat("thr.halfg.kneeshield.bottom.crushed.kesa", "pressure", {
    needs: [needCtl("them", "crossface", "he has your head controlled"), needBody("them", "base", ">=", 0.5, "he needs a base to slide to the shoulder")],
    counter: ["shrimp", "roll-turtle"],
    forces: [force("them", "near-arm", "head", "pull-in", 0.75, "he hugs your head and arm"), force("them", "hips", "near-hip", "drive-forward", 0.65, "his hips slide to your shoulder")],
    effort: 0.34,
  }),
  threat("thr.halfg.deep.bottom.pinned.pull-out", "free-leg", {
    needs: [needBody("them", "base", ">=", 0.5, "he needs a base to step the leg back"), needBody("you", "mobility", "<=", 0.3, "your head must still be pinned")],
    counter: ["shrimp", "roll-turtle"],
    forces: [force("them", "near-leg", "near-hip", "pull-in", 0.7, "he steps the trapped leg back"), force("them", "near-wrist", "head", "drive-down", 0.6, "his hand keeps your head down")],
    effort: 0.34,
  }),
  threat("thr.halfg.deep.bottom.pinned.kesa", "pressure", {
    needs: [needCtl("them", "crossface", "he has your head and arm"), needBody("them", "base", ">=", 0.5, "he needs a base to shift")],
    counter: ["shrimp", "roll-turtle"],
    forces: [force("them", "near-arm", "head", "pull-in", 0.75, "he hugs your head"), force("them", "hips", "near-hip", "drag-across", 0.65, "his hips shift to your side")],
    effort: 0.34,
  }),
  threat("thr.halfg.top.crossface-underhook.deep-half", "sweep-hip-bump", {
    needs: [needBody("them", "base", "<=", 0.45, "his hips must be light enough to dive under"), needBody("you", "pressure", ">=", 0.5, "you must be leaning forward over him")],
    counter: ["pass-knee-slice", "darce"],
    forces: [force("them", "head", "near-leg", "drive-down", 0.7, "his head drops under your hip"), force("them", "near-arm", "near-leg", "pull-in", 0.65, "his arm wraps your thigh")],
    effort: 0.36,
  }),
  threat("thr.halfg.top.underhooked.come-up", "sweep-hip-bump", {
    needs: [needCtl("them", "underhook", "she has the underhook on your far arm"), needBody("them", "base", ">=", 0.4, "she needs a knee under her to rise")],
    counter: ["whizzer", "crossface"],
    forces: [force("them", "head", "chest", "drive-forward", 0.75, "her head drives into your ribs"), force("them", "hips", "near-hip", "pull-in", 0.65, "she pulls her hips toward you")],
    effort: 0.34,
  }),
  threat("thr.halfg.top.underhooked.back-take", "back-take", {
    needs: [needCtl("them", "underhook", "she has the underhook to your shoulder"), needBody("them", "square", "<=", 0.55, "her hips must be turning away")],
    counter: ["whizzer", "crossface"],
    forces: [force("them", "near-arm", "far-shoulder", "pull-in", 0.7, "her underhook pulls across your back"), force("them", "hips", "near-hip", "twist", 0.6, "her hips turn behind you")],
    effort: 0.38,
  }),
  threat("thr.halfg.top.underhooked.darce", "darce", {
    needs: [needCtl("them", "underhook", "she uses the underhook arm to thread your neck"), needBody("you", "posture", "<=", 0.35, "your head must be pushed down")],
    counter: ["whizzer", "crossface"],
    forces: [force("them", "near-arm", "neck", "squeeze", 0.8, "her arm threads under your neck"), force("them", "near-shoulder", "chest", "drive-down", 0.6, "her shoulder drives your head down")],
    effort: 0.4,
  }),
  threat("thr.halfg.top.vs-deep-half.sweep", "sweep-hip-bump", {
    needs: [needBody("them", "base", "<=", 0.5, "her posted leg must be narrow"), needBody("you", "base", "<=", 0.4, "your hips must be over her head")],
    counter: ["sprawl", "crossface"],
    forces: [force("them", "near-shoulder", "near-hip", "lift", 0.8, "her shoulder lifts your thigh"), force("them", "head", "far-hip", "drive-forward", 0.65, "her head drives toward your far hip")],
    effort: 0.38,
  }),
  threat("thr.halfg.top.vs-deep-half.back", "back-take", {
    needs: [needBody("them", "mobility", ">=", 0.5, "she must be able to slide her head behind your hip"), needBody("you", "square", ">=", 0.5, "you must be bent forward")],
    counter: ["sprawl", "crossface"],
    forces: [force("them", "head", "far-hip", "drag-across", 0.7, "her head slides behind your hip"), force("them", "near-arm", "near-leg", "pull-in", 0.6, "she keeps the thigh as she leaves")],
    effort: 0.38,
  }),
];
