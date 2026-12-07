import type { OptionSim, SituationSim, ThreatSim } from "../../types.ts";
import { ctl, dial, force, gain, head, lose, needBody, needCtl, needHead, needNo, opt, situation, threat } from "./helpers.ts";

/** Passing platforms: headquarters, knee slice, over-under, leg drag, stack, toreando and body lock. */
export const situations: SituationSim[] = [
  situation("sit.pass.hq.top.entered", [
    ctl("you", "near-hip-block", 2), ctl("you", "frame-hip", 1), ctl("them", "foot-on-hip", 2),
  ], { posture: 0.8, base: 0.65, square: 0.7, pressure: 0.55, mobility: 0.55, head: "above" },
  { posture: 0.5, base: 0.45, square: 0.45, pressure: 0.35, mobility: 0.6, head: "below" }),

  situation("sit.pass.hq.top.they-dlr", [
    ctl("them", "dlr-hook", 2), ctl("them", "single-leg", 2), ctl("you", "near-hip-block", 1),
  ], { posture: 0.6, base: 0.35, square: 0.6, pressure: 0.4, mobility: 0.4, head: "above" },
  { posture: 0.5, base: 0.4, square: 0.4, pressure: 0.45, mobility: 0.65, head: "below" }),

  situation("sit.pass.hq.top.they-sit-up", [
    ctl("them", "single-leg", 2), ctl("them", "foot-on-hip", 2), ctl("you", "near-hip-block", 1),
  ], { posture: 0.6, base: 0.4, square: 0.65, pressure: 0.4, mobility: 0.4, head: "above" },
  { posture: 0.55, base: 0.5, square: 0.5, pressure: 0.4, mobility: 0.6, head: "below" }),

  situation("sit.pass.kneeslice.top.cutting", [
    ctl("you", "crossface", 3), ctl("you", "underhook", 3), ctl("them", "half-guard-lockdown", 1),
  ], { posture: 0.8, base: 0.65, square: 0.65, pressure: 0.8, mobility: 0.55, head: "above" },
  { posture: 0.2, base: 0.3, square: 0.3, pressure: 0.25, mobility: 0.3, head: "below" }),

  situation("sit.pass.kneeslice.top.stalled", [
    ctl("you", "crossface", 1), ctl("them", "knee-shield", 3), ctl("them", "underhook", 2),
  ], { posture: 0.6, base: 0.5, square: 0.6, pressure: 0.5, mobility: 0.4, head: "above" },
  { posture: 0.5, base: 0.45, square: 0.4, pressure: 0.45, mobility: 0.55, head: "below" }),

  situation("sit.pass.kneeslice.top.they-turn", [
    ctl("you", "crossface", 1), ctl("you", "underhook", 2), ctl("them", "half-guard-lockdown", 1),
  ], { posture: 0.65, base: 0.55, square: 0.35, pressure: 0.65, mobility: 0.5, head: "above" },
  { posture: 0.25, base: 0.3, square: 0.15, pressure: 0.3, mobility: 0.3, head: "below" }),

  situation("sit.pass.overunder.top.locked", [
    ctl("you", "underhook", 3), ctl("you", "bodylock", 2), ctl("you", "chest-pressure", 2),
  ], { posture: 0.7, base: 0.65, square: 0.7, pressure: 0.85, mobility: 0.45, head: "inside" },
  { posture: 0.2, base: 0.25, square: 0.25, pressure: 0.2, mobility: 0.25, head: "below" }),

  situation("sit.pass.overunder.top.stalled", [
    ctl("them", "near-hip-block", 2), ctl("you", "underhook", 1), ctl("you", "chest-pressure", 1),
  ], { posture: 0.55, base: 0.5, square: 0.55, pressure: 0.5, mobility: 0.4, head: "above" },
  { posture: 0.45, base: 0.45, square: 0.4, pressure: 0.5, mobility: 0.5, head: "below" }),

  situation("sit.pass.legdrag.top.dragging", [
    ctl("you", "near-hip-block", 3), ctl("you", "underhook", 2), ctl("them", "frame-hip", 1),
  ], { posture: 0.75, base: 0.6, square: 0.45, pressure: 0.7, mobility: 0.55, head: "above" },
  { posture: 0.25, base: 0.25, square: 0.15, pressure: 0.2, mobility: 0.25, head: "below" }),

  situation("sit.pass.legdrag.top.they-turn", [
    ctl("you", "near-hip-block", 2), ctl("them", "frame-hip", 2), ctl("you", "underhook", 1),
  ], { posture: 0.65, base: 0.5, square: 0.6, pressure: 0.55, mobility: 0.45, head: "above" },
  { posture: 0.4, base: 0.45, square: 0.45, pressure: 0.4, mobility: 0.55, head: "below" }),

  situation("sit.pass.stack.top.stacked", [
    ctl("you", "chest-pressure", 3), ctl("you", "near-hip-block", 2), ctl("them", "head-control", 1),
  ], { posture: 0.85, base: 0.7, square: 0.75, pressure: 0.9, mobility: 0.5, head: "above" },
  { posture: 0.05, base: 0.1, square: 0.2, pressure: 0.1, mobility: 0.1, fatigue: 0.4, head: "below" }),

  situation("sit.pass.stack.top.they-invert", [
    ctl("them", "leg-entanglement", 2), ctl("you", "chest-pressure", 1), ctl("you", "frame-hip", 1),
  ], { posture: 0.55, base: 0.4, square: 0.55, pressure: 0.5, mobility: 0.4, head: "above" },
  { posture: 0.35, base: 0.4, square: 0.25, pressure: 0.4, mobility: 0.6, head: "below" }),

  situation("sit.pass.toreando.top.running", [
    ctl("you", "near-hip-block", 3), ctl("them", "near-hip-block", 1),
  ], { posture: 0.7, base: 0.6, square: 0.55, pressure: 0.55, mobility: 0.7, head: "above" },
  { posture: 0.25, base: 0.2, square: 0.4, pressure: 0.2, mobility: 0.35, head: "below" }),

  situation("sit.pass.toreando.top.blocked", [
    ctl("them", "foot-on-hip", 2), ctl("them", "dlr-hook", 1), ctl("you", "near-hip-block", 1),
  ], { posture: 0.6, base: 0.4, square: 0.55, pressure: 0.4, mobility: 0.45, head: "above" },
  { posture: 0.5, base: 0.45, square: 0.5, pressure: 0.4, mobility: 0.6, head: "below" }),

  situation("sit.pass.bodylock.top.locked", [
    ctl("you", "bodylock", 3), ctl("you", "chest-pressure", 2), ctl("them", "frame-neck", 1),
  ], { posture: 0.7, base: 0.65, square: 0.75, pressure: 0.85, mobility: 0.45, head: "inside" },
  { posture: 0.3, base: 0.35, square: 0.4, pressure: 0.3, mobility: 0.3, head: "below" }),

  situation("sit.pass.bodylock.top.they-frame", [
    ctl("them", "frame-neck", 2), ctl("you", "bodylock", 2),
  ], { posture: 0.55, base: 0.5, square: 0.65, pressure: 0.5, mobility: 0.4, head: "above" },
  { posture: 0.45, base: 0.45, square: 0.4, pressure: 0.45, mobility: 0.5, head: "below" }),
];

export const options: OptionSim[] = [
  // HQ entered
  opt("opt.pass.hq.top.entered.knee-slice", "pass-knee-slice", {
    needs: [
      needCtl("you", "near-hip-block", "your knee must already be inside his knee line", 2, true),
      needBody("you", "posture", ">=", 0.6, "your head must stay above his hip line"),
      needBody("them", "mobility", "<=", 0.5, "he must be flat enough to cut across"),
    ],
    effects: [gain("you", "crossface", 1), gain("you", "underhook", 1), dial("them", "square", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "knee-shield", "pressure"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your knee cuts across his thigh"), force("you", "near-wrist", "near-hip", "drive-down", 0.65, "your hand pins his far hip")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.hq.top.entered.leg-drag", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "you need his ankle or shin in hand", 1, true), needBody("them", "mobility", "<=", 0.55, "his near leg must be light enough to drag")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "foot-on-hip"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you drag his ankle across your hip"), force("you", "far-wrist", "near-leg", "pull-in", 0.6, "your far hand pins his thigh")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.hq.top.entered.over-under", "pass-over-under", {
    needs: [needBody("them", "mobility", "<=", 0.45, "his knees must be close enough to wrap"), needBody("you", "posture", ">=", 0.55, "you need a base above his hips")],
    effects: [gain("you", "underhook", 2), gain("you", "chest-pressure", 1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-arm", "near-leg", "pull-in", 0.8, "your arm drives under his near leg"), force("you", "far-arm", "far-leg", "pull-in", 0.75, "your far arm wraps over his other leg")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.hq.top.entered.toreando", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "both shins must be within reach", 1, true), needBody("you", "base", ">=", 0.5, "you need a base to circle")],
    effects: [gain("you", "near-hip-block", 3), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.75, "you pin both shins to one hip"), force("you", "near-ankle", "near-hip", "drag-across", 0.7, "your lead foot passes his hip line")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.hq.top.entered.stack-entry", "stack", {
    needs: [needCtl("you", "near-hip-block", "you need a grip under his thigh or around his hips", 1, true), needNo("them", "foot-on-hip", "his feet cannot already be under your hips")],
    effects: [gain("you", "chest-pressure", 2), dial("them", "base", -0.25), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "frame-hip", "shrimp"],
    forces: [force("you", "near-arm", "far-leg", "lift", 0.8, "you lift his hips toward his head"), force("you", "chest", "hips", "drive-down", 0.75, "your chest drives over his hips")],
    beats: 2, effort: 0.36,
  }),
  opt("opt.pass.hq.top.entered.disengage", "disengage", {
    needs: [needNo("them", "single-leg", "his grips cannot be locked on your ankles", true)],
    effects: [dial("you", "fatigue", 0.02)],
    fail: [dial("you", "fatigue", 0.04)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.5, "you step back out of his feet"), force("you", "near-wrist", "near-ankle", "push-away", 0.4, "you release the ankle")],
    beats: 1, effort: 0.12,
  }),
  opt("opt.pass.hq.top.entered.bodylock-entry", "bodylock", {
    needs: [needNo("them", "frame-neck", "his hands cannot already be on your head", true), needBody("you", "base", ">=", 0.45, "you need to drop your level under his frames")],
    effects: [gain("you", "bodylock", 3), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.85, "your arms lock around his waist"), force("you", "head", "chest", "drive-forward", 0.5, "your head goes on his ribs")],
    beats: 2, effort: 0.32,
  }),

  // HQ vs DLR
  opt("opt.pass.hq.top.they-dlr.backstep-out", "free-leg", {
    needs: [needBody("you", "base", ">=", 0.35, "you need the free leg behind you"), needNo("them", "single-leg", "their ankle grip must be shallow", true)],
    effects: [lose("them", "dlr-hook"), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sweep-dlr", "back-take"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.7, "you turn the hooked knee out"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you step the leg back")],
    beats: 1, effort: 0.24,
  }),
  opt("opt.pass.hq.top.they-dlr.strip-the-hook", "strip-grip", {
    needs: [needNo("them", "dlr-hook", "their hook cannot already be deep", true)],
    effects: [lose("them", "dlr-hook"), gain("you", "near-hip-block", 2), dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["sweep-dlr", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "drive-down", 0.7, "you pin their hooking foot to the mat"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "your knee steps over the shin")],
    beats: 1, effort: 0.22,
  }),
  opt("opt.pass.hq.top.they-dlr.knee-slice-now", "pass-knee-slice", {
    needs: [needBody("them", "mobility", "<=", 0.5, "their hook must be shallow enough to cut across"), needCtl("you", "near-hip-block", "your knee must still be inside their knee line", 1)],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sweep-dlr", "dlr-entry"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your knee cuts across before the hook sets"), force("you", "near-wrist", "near-hip", "drive-down", 0.6, "your hand pins the far hip")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.hq.top.they-dlr.disengage", "disengage", {
    needs: [needNo("them", "single-leg", "their ankle grip cannot be locked", true)],
    effects: [lose("them", "dlr-hook"), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["slx-entry", "dlr-entry"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.5, "you stand and step back"), force("you", "near-knee", "near-leg", "drag-across", 0.5, "you keep the knee turned out")],
    beats: 1, effort: 0.16,
  }),
  opt("opt.pass.hq.top.they-dlr.single-leg-counter", "snap-down", {
    needs: [needBody("them", "square", "<=", 0.45, "their shoulders must be coming off the mat"), needBody("you", "base", ">=", 0.4, "you need your hips back to sprawl")],
    effects: [gain("them", "front-headlock", 1), gain("you", "head-control", 2), dial("them", "posture", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["sweep-dlr", "back-take"],
    forces: [force("you", "near-wrist", "head", "pull-in", 0.75, "you snap their head down as they rise"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "you sprawl the hooked leg free")],
    beats: 1, effort: 0.28,
  }),

  // HQ they sit up
  opt("opt.pass.hq.top.they-sit-up.bodylock-now", "bodylock", {
    needs: [needNo("them", "frame-neck", "their hands are on your ankle, not your head", true)],
    effects: [gain("you", "bodylock", 3), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.85, "your arms lock around their waist"), force("you", "head", "chest", "drive-forward", 0.5, "your head goes on their ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.hq.top.they-sit-up.toreando-now", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "both shins must be gripped as they sit", 1, true), needBody("you", "base", ">=", 0.45, "you need a base to run around")],
    effects: [gain("you", "near-hip-block", 3), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.75, "you pin both shins to one hip"), force("you", "near-ankle", "near-hip", "drag-across", 0.7, "your lead foot passes their hip line")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.hq.top.they-sit-up.stand-and-strip", "strip-grip", {
    needs: [needBody("you", "base", ">=", 0.4, "you need your base behind the gripped foot"), needNo("them", "single-leg", "their ankle grip must not already be locked", true)],
    effects: [lose("them", "single-leg"), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["slx-entry", "xguard-entry"],
    forces: [force("you", "near-wrist", "near-ankle", "pry-open", 0.7, "you peel their hands off your ankle"), force("you", "near-ankle", "near-hip", "push-away", 0.5, "you step back out of their feet")],
    beats: 1, effort: 0.2,
  }),

  // knee slice cutting
  opt("opt.pass.kneeslice.top.cutting.finish-side", "pass-knee-slice", {
    needs: [needCtl("you", "crossface", "the crossface keeps his shoulders flat through the finish", 3, true), needCtl("you", "underhook", "the underhook controls his far arm and hip", 2, true)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your shin clears his thigh"), force("you", "near-hip", "near-hip", "drive-down", 0.7, "your hip drops beside him")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.kneeslice.top.cutting.to-mount", "pass-knee-slice", {
    needs: [needBody("them", "square", ">=", 0.5, "his shoulders must stay flat for the step"), needCtl("you", "crossface", "the crossface holds him down", 2)],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your far leg steps over his thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.kneeslice.top.cutting.backstep", "pass-knee-slice", {
    needs: [needBody("them", "square", "<=", 0.5, "his shoulders must be turning away"), needNo("them", "knee-shield", "the trapped shin must be clearing, not shielded", true)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "back-take"],
    forces: [force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you post your free foot beside his hip"), force("you", "near-knee", "near-leg", "drag-across", 0.7, "your slicing leg back-steps over his thigh")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.kneeslice.top.cutting.kob-transition", "knee-cut", {
    needs: [needCtl("you", "crossface", "your crossface keeps his torso flat for the knee", 2, true), needNo("them", "knee-shield", "the knee line must be clear before the shin lands", true)],
    effects: [gain("you", "knee-on-belly", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "pummel-underhook"],
    forces: [force("you", "near-knee", "chest", "drive-down", 0.8, "your knee steps onto his belly"), force("you", "near-wrist", "near-hip", "pull-in", 0.55, "your hand controls the far hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.pass.kneeslice.top.cutting.switch-leg-drag", "pass-leg-drag", {
    needs: [needCtl("you", "underhook", "the underhook keeps his far arm from re-framing", 2, true), needCtl("you", "near-hip-block", "his ankle must be within reach", 1)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you drag his ankle across your hip"), force("you", "near-ankle", "near-hip", "drag-across", 0.6, "you circle to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.kneeslice.top.cutting.to-kesa", "pass-knee-slice", {
    needs: [needCtl("you", "crossface", "the crossface keeps his head turned", 2, true), needCtl("you", "underhook", "the underhook traps the far arm", 1)],
    effects: [gain("you", "head-control", 2), dial("them", "posture", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "bridge"],
    forces: [force("you", "near-hip", "near-shoulder", "drive-down", 0.75, "your hip drops over his far shoulder"), force("you", "near-arm", "head", "pull-in", 0.6, "you hug his head and arm")],
    beats: 2, effort: 0.3,
  }),

  // knee slice stalled
  opt("opt.pass.kneeslice.top.stalled.smash-shield", "smash-shield", {
    needs: [needCtl("you", "crossface", "the crossface must still be on his jaw", 1, true), needBody("you", "base", ">=", 0.45, "your hip must be lower than his knee to smash")],
    effects: [dial("them", "mobility", -0.25), gain("you", "crossface", 1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-hip", "near-knee", "drive-down", 0.85, "your hip drives into the shield"), force("you", "near-shoulder", "chin", "drive-down", 0.65, "your crossface keeps his jaw turned")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.kneeslice.top.stalled.switch-leg-drag", "pass-leg-drag", {
    needs: [needCtl("you", "crossface", "the crossface keeps his shoulders controlled during the switch", 1, true), needCtl("you", "near-hip-block", "his ankle must be reachable", 1)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you drag his ankle across your hip"), force("you", "near-ankle", "near-hip", "drag-across", 0.6, "you circle to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.kneeslice.top.stalled.backstep-out", "disengage", {
    needs: [needNo("them", "knee-shield", "the shield must be clearing before you step back", true)],
    effects: [gain("you", "near-hip-block", 1), dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you post your free foot"), force("you", "near-knee", "near-leg", "drag-across", 0.6, "you back-step the slicing leg over his thigh")],
    beats: 1, effort: 0.22,
  }),

  // knee slice they turn
  opt("opt.pass.kneeslice.top.they-turn.back-take", "back-take", {
    needs: [needCtl("you", "underhook", "the underhook must stay on his far arm as he turns", 2, true), needBody("them", "square", "<=", 0.4, "his chest must be turning down")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "pummel-underhook"],
    forces: [force("you", "chest", "back", "drag-across", 0.75, "your chest follows to his back"), force("you", "near-arm", "far-arm", "pull-in", 0.65, "your underhook becomes the seatbelt")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.kneeslice.top.they-turn.mount-step", "pass-knee-slice", {
    needs: [needBody("them", "square", "<=", 0.35, "his back must be exposed with his hips flat"), needBody("you", "base", ">=", 0.45, "you need a base to step the far leg over")],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pressure", "roll-turtle"],
    forces: [force("you", "far-ankle", "near-hip", "drag-across", 0.7, "your far leg steps over his hips"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.kneeslice.top.they-turn.turn-to-side", "crossface", {
    needs: [needCtl("you", "crossface", "your crossface must re-set on the jaw", 1, true), needBody("them", "square", "<=", 0.5, "his hips must still be on the mat")],
    effects: [gain("you", "crossface", 2), dial("them", "square", 0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "roll-turtle"],
    forces: [force("you", "near-shoulder", "chin", "drive-down", 0.8, "your chest drives into his shoulder"), force("you", "hips", "near-hip", "drive-down", 0.65, "your hips sprawl to flatten him")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.pass.kneeslice.top.they-turn.to-kesa", "pass-knee-slice", {
    needs: [needBody("them", "square", "<=", 0.4, "his shoulder must be turned down"), needCtl("you", "underhook", "the near arm must be within reach to trap", 1)],
    effects: [gain("you", "head-control", 2), dial("them", "posture", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["bridge", "pummel-underhook"],
    forces: [force("you", "near-hip", "near-shoulder", "drive-down", 0.75, "your hip slides over his shoulder"), force("you", "near-arm", "near-arm", "pull-in", 0.6, "you trap the near arm against your ribs")],
    beats: 2, effort: 0.3,
  }),

  // over-under locked
  opt("opt.pass.overunder.top.locked.walk-to-side", "pass-over-under", {
    needs: [needCtl("you", "underhook", "the near thigh must stay under your armpit", 3, true), needCtl("you", "bodylock", "the hands must stay locked over the far leg", 2, true)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "chest", "hips", "drive-down", 0.8, "your chest stays heavy on his hips"), force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you walk your hips to his head")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.overunder.top.locked.to-mount", "pass-over-under", {
    needs: [needCtl("you", "bodylock", "the lock must stay closed as you step", 2, true), needBody("them", "square", ">=", 0.5, "his hips must stay flat")],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your free leg steps over his folded thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.overunder.top.locked.stack-finish", "stack", {
    needs: [needCtl("you", "bodylock", "the lock is what lets you lift his hips", 2, true), needBody("them", "base", "<=", 0.5, "his hips must be light enough to lift")],
    effects: [gain("you", "chest-pressure", 2), dial("them", "base", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "armbar"],
    forces: [force("you", "chest", "hips", "drive-down", 0.85, "your chest drives his hips toward his head"), force("you", "near-arm", "far-leg", "lift", 0.7, "your lock lifts the folded legs")],
    beats: 2, effort: 0.36,
  }),
  opt("opt.pass.overunder.top.locked.leg-drag-switch", "pass-leg-drag", {
    needs: [needCtl("you", "bodylock", "the overhook on the far leg must still be on", 2, true), needCtl("you", "near-hip-block", "his ankle must be reachable as the hips turn", 1)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you release the thigh and take the ankle"), force("you", "near-ankle", "near-hip", "drag-across", 0.6, "you circle to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.overunder.top.locked.disengage", "disengage", {
    needs: [needNo("them", "single-leg", "his grips cannot be locked on your ankles", true)],
    effects: [gain("you", "near-hip-block", 1), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the lock"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you step back to HQ")],
    beats: 1, effort: 0.16,
  }),
  opt("opt.pass.overunder.top.locked.to-north-south", "pass-over-under", {
    needs: [needCtl("you", "bodylock", "the lock must stay closed around the hips", 2, true), needHead("them", "below", "his head must be clear of your hip as you walk")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "shrimp"],
    forces: [force("you", "near-ankle", "near-hip", "drag-across", 0.7, "you walk your hips around his head"), force("you", "near-arm", "far-arm", "pull-in", 0.6, "you take the far arm or head")],
    beats: 2, effort: 0.3,
  }),

  // over-under stalled
  opt("opt.pass.overunder.top.stalled.re-lock", "re-lock", {
    needs: [needCtl("you", "near-hip-block", "his near knee must not yet be past your elbow", 1, true), needBody("you", "pressure", ">=", 0.5, "you need chest pressure to drop on the hip")],
    effects: [gain("you", "underhook", 2), gain("you", "bodylock", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["pummel-underhook", "knee-shield"],
    forces: [force("you", "chest", "near-hip", "drive-down", 0.8, "your chest pins his near hip"), force("you", "near-arm", "near-leg", "pull-in", 0.7, "your arm swims back under the thigh")],
    beats: 1, effort: 0.28,
  }),
  opt("opt.pass.overunder.top.stalled.walk-through", "pass-over-under", {
    needs: [needCtl("you", "bodylock", "the lock must still be closed", 1, true), needBody("them", "square", ">=", 0.4, "his hips must still be on the mat")],
    effects: [gain("you", "chest-pressure", 2), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "pummel-underhook"],
    forces: [force("you", "chest", "hips", "drive-down", 0.8, "your chest drives forward"), force("you", "near-ankle", "near-hip", "drag-across", 0.65, "you walk your hips toward his head")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.overunder.top.stalled.disengage", "disengage", {
    needs: [needBody("you", "base", ">=", 0.35, "you need your base behind you to step back")],
    effects: [gain("you", "near-hip-block", 1), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["pummel-underhook", "pressure"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the lock"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you sit your hips back")],
    beats: 1, effort: 0.18,
  }),

  // leg drag
  opt("opt.pass.legdrag.top.dragging.finish-side", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "the ankle must stay pinned across your hip", 3, true), needBody("them", "square", "<=", 0.4, "his hips must be turned away")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "chest", "far-shoulder", "drive-down", 0.8, "your chest turns over his far shoulder"), force("you", "near-hip", "back", "drive-down", 0.7, "your hip drops behind his back")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.legdrag.top.dragging.take-the-back", "back-take", {
    needs: [needCtl("you", "near-hip-block", "the ankle stays pinned as he turns", 2, true), needBody("them", "square", "<=", 0.35, "his shoulders must be turning away")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "shrimp"],
    forces: [force("you", "chest", "back", "drag-across", 0.75, "your chest follows to his back"), force("you", "near-arm", "far-shoulder", "pull-in", 0.65, "your arm locks the seatbelt")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.legdrag.top.dragging.to-kob", "knee-cut", {
    needs: [needCtl("you", "near-hip-block", "the ankle must stay pinned with one hand", 2, true), needBody("them", "square", "<=", 0.5, "his torso must be turning up")],
    effects: [gain("you", "knee-on-belly", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "near-knee", "chest", "drive-down", 0.8, "your shin steps across his belly"), force("you", "near-wrist", "far-hip", "pull-in", 0.55, "your hand takes the far hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.pass.legdrag.top.dragging.mount-step", "pass-knee-slice", {
    needs: [needCtl("you", "near-hip-block", "the ankle must stay pinned under the step", 2, true), needBody("them", "square", ">=", 0.45, "his hips must stay flat")],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your far leg steps over his thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.legdrag.top.dragging.reset-range", "disengage", {
    needs: [needNo("them", "single-leg", "his grips cannot be locked on your ankles", true)],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the ankle"), force("you", "near-ankle", "near-hip", "push-away", 0.45, "you step back to range")],
    beats: 1, effort: 0.14,
  }),
  opt("opt.pass.legdrag.top.dragging.to-north-south", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "the ankle must stay pinned through the walk", 2, true), needBody("them", "square", "<=", 0.45, "his hips must stay turned away")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "near-ankle", "near-hip", "drag-across", 0.7, "you walk around his head"), force("you", "near-arm", "far-arm", "pull-in", 0.6, "you take the far arm or head")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.legdrag.top.they-turn.re-turn-hip", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "the ankle must still be gripped", 1, true), needBody("them", "square", "<=", 0.6, "his knee must be within reach to drive across")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["shrimp", "pummel-underhook"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you pull the ankle higher across your hip"), force("you", "far-wrist", "near-knee", "drag-across", 0.7, "your far hand drives his knee across")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.legdrag.top.they-turn.switch-to-stack", "stack", {
    needs: [needCtl("you", "near-hip-block", "the ankle must stay gripped for the lift", 1, true), needBody("them", "base", "<=", 0.55, "his hips must be light enough to lift")],
    effects: [gain("you", "chest-pressure", 1), dial("them", "base", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "shrimp"],
    forces: [force("you", "near-ankle", "near-leg", "lift", 0.8, "you lift the leg toward his head"), force("you", "chest", "hips", "drive-down", 0.75, "your chest drives over his hips")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.legdrag.top.they-turn.disengage", "disengage", {
    needs: [needBody("you", "base", ">=", 0.35, "you need your base behind you to step back")],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the ankle"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you sit back to range")],
    beats: 1, effort: 0.14,
  }),

  // stack
  opt("opt.pass.stack.top.stacked.cut-through", "pass-knee-slice", {
    needs: [needCtl("you", "chest-pressure", "your chest must stay over his hips", 2, true), needCtl("you", "near-hip-block", "his hips must stay stacked over his shoulders", 1)],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["invert", "triangle", "shrimp"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.7, "your knees walk to one side of his head"), force("you", "near-hip", "chest", "drive-down", 0.65, "your hip drops beside his ribs")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.stack.top.stacked.to-mount", "pass-knee-slice", {
    needs: [needCtl("you", "chest-pressure", "the stack must keep his hips high", 2, true), needNo("them", "head-control", "his arms cannot be free to catch your leg", true)],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["invert", "triangle"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your far leg steps over his thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.stack.top.stacked.to-ns", "pass-knee-slice", {
    needs: [needHead("them", "below", "his head must be clear of your hip to walk around"), needCtl("you", "chest-pressure", "your chest must stay over his hips", 2)],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["invert", "shrimp"],
    forces: [force("you", "near-ankle", "near-hip", "drag-across", 0.7, "you walk your hips around his head"), force("you", "near-arm", "far-arm", "pull-in", 0.6, "you take the far arm or head")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.stack.top.stacked.around-the-legs", "pass-knee-slice", {
    needs: [needCtl("you", "near-hip-block", "one hand on his hips and one on his thigh", 1, true), needBody("you", "base", ">=", 0.45, "you need a base to circle")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["triangle", "armbar"],
    forces: [force("you", "near-ankle", "near-hip", "drag-across", 0.7, "you walk around his feet"), force("you", "near-hip", "back", "drive-down", 0.65, "your hip drops behind his back")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.stack.top.stacked.release", "disengage", {
    needs: [needBody("you", "base", ">=", 0.4, "your base must still be under you to lower him")],
    effects: [dial("them", "base", 0.1), dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["triangle", "shrimp"],
    forces: [force("you", "near-ankle", "near-hip", "push-away", 0.5, "you step your hips back"), force("you", "near-wrist", "near-leg", "push-away", 0.45, "your hands lower his hips")],
    beats: 1, effort: 0.18,
  }),
  opt("opt.pass.stack.top.stacked.to-kesa", "pass-knee-slice", {
    needs: [needCtl("you", "near-hip-block", "his near arm must be trapped against your chest", 1, true), needBody("them", "base", "<=", 0.4, "the stack must be deep enough to sit the hip down")],
    effects: [gain("you", "head-control", 2), dial("them", "posture", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pummel-underhook", "bridge"],
    forces: [force("you", "near-hip", "near-shoulder", "drive-down", 0.75, "your hip sits over his near shoulder"), force("you", "near-arm", "head", "pull-in", 0.6, "you hug his head and arm")],
    beats: 2, effort: 0.3,
  }),

  // stack they invert
  opt("opt.pass.stack.top.they-invert.square-and-clear", "pass-stack", {
    needs: [needBody("you", "base", ">=", 0.4, "you need your hips behind you to sit back"), needNo("them", "leg-entanglement", "their legs cannot already be locked around your head", true)],
    effects: [lose("them", "leg-entanglement"), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["triangle", "back-take"],
    forces: [force("you", "near-wrist", "near-ankle", "pry-open", 0.7, "you peel their top leg off your shoulder"), force("you", "hips", "near-hip", "push-away", 0.6, "you sit your hips back square")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.pass.stack.top.they-invert.backstep", "free-leg", {
    needs: [needNo("them", "leg-entanglement", "their legs cannot yet be locked around your head", true), needBody("you", "base", ">=", 0.35, "you need a leg to back-step")],
    effects: [dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["slx-entry", "triangle"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.75, "you turn the near knee out"), force("you", "near-ankle", "near-hip", "drive-down", 0.6, "you back-step away from their hips")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.pass.stack.top.they-invert.disengage", "disengage", {
    needs: [needBody("you", "base", ">=", 0.4, "you need your base under you to stand"), needCtl("you", "near-hip-block", "your hands must be on their hips")],
    effects: [dial("you", "fatigue", 0.04)],
    fail: [dial("you", "fatigue", 0.06)],
    counter: ["slx-entry", "triangle"],
    forces: [force("you", "near-wrist", "near-hip", "push-away", 0.7, "your hands post on their hips"), force("you", "near-ankle", "near-ankle", "drive-down", 0.6, "you stand and step back")],
    beats: 1, effort: 0.22,
  }),

  // toreando running
  opt("opt.pass.toreando.top.running.run-to-side", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "both shins must stay pinned to one hip", 2, true), needBody("you", "base", ">=", 0.5, "you need a base to keep circling")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "mobility", -0.3), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "pull-in", 0.8, "you keep the shins pinned"), force("you", "near-ankle", "near-hip", "drag-across", 0.75, "your lead foot passes his head")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.toreando.top.running.to-kob", "knee-cut", {
    needs: [needCtl("you", "near-hip-block", "the shins must stay pinned with one hand", 2, true), needBody("them", "square", ">=", 0.45, "his torso must be flat for the knee")],
    effects: [gain("you", "knee-on-belly", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-knee", "chest", "drive-down", 0.8, "your shin steps across his belly"), force("you", "near-wrist", "far-hip", "pull-in", 0.55, "your hand takes the far hip")],
    beats: 2, effort: 0.28,
  }),
  opt("opt.pass.toreando.top.running.to-mount", "pass-torreando", {
    needs: [needCtl("you", "near-hip-block", "the shins must stay pinned as you step over", 2, true), needBody("them", "square", ">=", 0.45, "his hips must stay flat")],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your far leg steps over his thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knees settle into his ribs")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.toreando.top.running.release-reset", "disengage", {
    needs: [needNo("them", "single-leg", "his grips cannot be locked on your ankles", true)],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the shins"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you step back to HQ")],
    beats: 1, effort: 0.16,
  }),
  opt("opt.pass.toreando.top.running.bodylock-follow", "bodylock", {
    needs: [needNo("them", "frame-neck", "his hands cannot be on your head as you step in", true), needBody("them", "mobility", "<=", 0.45, "his feet must be light enough to close the last step")],
    effects: [gain("you", "bodylock", 3), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.85, "your arm locks around his waist"), force("you", "head", "chest", "drive-forward", 0.5, "your head goes on his ribs")],
    beats: 2, effort: 0.32,
  }),

  // toreando blocked
  opt("opt.pass.toreando.top.blocked.bodylock-now", "bodylock", {
    needs: [needNo("them", "frame-neck", "his hands cannot be on your head", true), needBody("you", "base", ">=", 0.4, "you need to drop your level under his frames")],
    effects: [gain("you", "bodylock", 3), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.08)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.85, "your arms lock around his waist"), force("you", "head", "chest", "drive-forward", 0.5, "your head goes on his ribs")],
    beats: 2, effort: 0.32,
  }),
  opt("opt.pass.toreando.top.blocked.switch-to-legdrag", "pass-leg-drag", {
    needs: [needCtl("you", "near-hip-block", "the blocking ankle must be within reach", 1, true), needBody("them", "square", ">=", 0.4, "his shoulders must be square for the drag")],
    effects: [gain("you", "near-hip-block", 2), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "near-ankle", "drag-across", 0.8, "you take the blocking ankle and drag it across"), force("you", "near-ankle", "near-hip", "drag-across", 0.6, "you circle to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.toreando.top.blocked.disengage", "disengage", {
    needs: [needBody("you", "base", ">=", 0.4, "you need a base to stand")],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["slx-entry", "dlr-entry"],
    forces: [force("you", "near-wrist", "near-ankle", "push-away", 0.5, "you release the shins"), force("you", "near-ankle", "near-hip", "push-away", 0.45, "you stand and step back")],
    beats: 1, effort: 0.16,
  }),

  // body lock locked
  opt("opt.pass.bodylock.top.locked.walk-to-side", "pass-bodylock", {
    needs: [needCtl("you", "bodylock", "the lock must be closed at the low back", 3, true), needBody("them", "mobility", "<=", 0.5, "his hips must stay on the mat")],
    effects: [gain("you", "near-hip-block", 1), dial("them", "mobility", -0.25), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.09)],
    counter: ["frame-neck", "pummel-underhook"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.85, "your lock pulls his hips to you"), force("you", "near-ankle", "near-hip", "drag-across", 0.7, "you step your hips to his side")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.bodylock.top.locked.to-mount", "pass-bodylock", {
    needs: [needCtl("you", "bodylock", "the lock must stay tight as you step", 2, true), needBody("them", "square", ">=", 0.4, "his hips must stay flat")],
    effects: [gain("you", "mount-base", 2), dial("them", "pressure", 0.1), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["frame-neck", "pummel-underhook"],
    forces: [force("you", "far-ankle", "near-leg", "drag-across", 0.75, "your leg steps over his thigh"), force("you", "near-knee", "chest", "drive-down", 0.6, "your knee settles into his ribs")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.bodylock.top.locked.stack-lift", "stack", {
    needs: [needCtl("you", "bodylock", "the lock is what lets you lift", 2, true), needBody("them", "base", "<=", 0.5, "his hips must be light enough to lift")],
    effects: [gain("you", "chest-pressure", 1), dial("them", "base", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "frame-neck"],
    forces: [force("you", "near-arm", "hips", "lift", 0.8, "your lock lifts his hips"), force("you", "chest", "hips", "drive-down", 0.7, "your chest drives over his hips")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.bodylock.top.locked.back-take", "back-take", {
    needs: [needCtl("you", "bodylock", "the lock becomes a seatbelt as he turns", 2, true), needBody("them", "square", "<=", 0.5, "his shoulders must be turning away")],
    effects: [gain("you", "seatbelt", 2), dial("them", "square", -0.3), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["pressure", "frame-neck"],
    forces: [force("you", "chest", "back", "drag-across", 0.75, "your chest follows to his back"), force("you", "near-arm", "far-shoulder", "pull-in", 0.65, "your lock changes to a seatbelt")],
    beats: 2, effort: 0.3,
  }),
  opt("opt.pass.bodylock.top.locked.release-reset", "disengage", {
    needs: [needNo("them", "frame-neck", "his frames cannot already be inside the lock", true)],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "hips", "push-away", 0.5, "you release the lock"), force("you", "near-ankle", "near-hip", "push-away", 0.4, "you step back to HQ")],
    beats: 1, effort: 0.14,
  }),
  opt("opt.pass.bodylock.top.locked.knee-slice-from-lock", "pass-knee-slice", {
    needs: [needCtl("you", "bodylock", "one arm must keep the hips locked as the knee cuts", 1, true), needBody("them", "mobility", ">=", 0.3, "his legs must be opening to frame")],
    effects: [gain("you", "crossface", 1), dial("them", "square", -0.2), dial("you", "fatigue", 0.07)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["knee-shield", "frame-neck"],
    forces: [force("you", "near-knee", "near-leg", "drag-across", 0.8, "your knee cuts across his thigh"), force("you", "near-arm", "near-hip", "pull-in", 0.6, "your arm keeps the lock")],
    beats: 2, effort: 0.32,
  }),

  // body lock framed
  opt("opt.pass.bodylock.top.they-frame.re-tighten", "re-lock", {
    needs: [needCtl("you", "bodylock", "the lock must still be on", 1, true), needHead("you", "inside", "your head must stay on his ribs, chin tucked")],
    effects: [gain("you", "bodylock", 2), dial("them", "mobility", -0.2), dial("you", "fatigue", 0.06)],
    fail: [dial("you", "fatigue", 0.08)],
    counter: ["frame-neck", "guillotine"],
    forces: [force("you", "near-arm", "hips", "pull-in", 0.8, "you pull his hips into you"), force("you", "near-arm", "near-hip", "pull-in", 0.6, "your elbows pin to your ribs")],
    beats: 1, effort: 0.26,
  }),
  opt("opt.pass.bodylock.top.they-frame.head-safe", "defend-neck", {
    needs: [needNo("them", "guillotine-grip", "their hands cannot already be clasped behind your neck", true)],
    effects: [dial("you", "fatigue", 0.05)],
    fail: [dial("you", "fatigue", 0.07)],
    counter: ["guillotine", "frame-neck"],
    forces: [force("you", "head", "far-shoulder", "twist", 0.7, "you turn your head outside their shoulder"), force("you", "near-shoulder", "near-arm", "drive-down", 0.6, "your shoulder pins their forearm")],
    beats: 1, effort: 0.2,
  }),
  opt("opt.pass.bodylock.top.they-frame.switch-to-stack", "stack", {
    needs: [needCtl("you", "bodylock", "the lock must survive the lift", 1, true), needBody("them", "base", "<=", 0.55, "his hips must be within lifting range")],
    effects: [gain("you", "chest-pressure", 1), dial("them", "base", -0.3), dial("you", "fatigue", 0.09)],
    fail: [dial("you", "fatigue", 0.1)],
    counter: ["triangle", "frame-neck"],
    forces: [force("you", "near-arm", "hips", "lift", 0.8, "your lock lifts his hips"), force("you", "chest", "hips", "drive-down", 0.7, "your chest drives over his hips")],
    beats: 2, effort: 0.34,
  }),
  opt("opt.pass.bodylock.top.they-frame.disengage", "disengage", {
    needs: [needBody("you", "base", ">=", 0.35, "you need your base behind you to step away")],
    effects: [dial("you", "fatigue", 0.03)],
    fail: [dial("you", "fatigue", 0.05)],
    counter: ["foot-on-hip", "single-leg"],
    forces: [force("you", "near-wrist", "hips", "push-away", 0.5, "you release the lock"), force("you", "near-ankle", "near-hip", "push-away", 0.45, "you sit back and step away")],
    beats: 1, effort: 0.16,
  }),
];

export const threats: ThreatSim[] = [
  threat("thr.pass.hq.top.entered.dlr", "dlr-entry", {
    needs: [needCtl("them", "foot-on-hip", "they have a foot on your hip"), needBody("them", "mobility", ">=", 0.5, "they must be able to slide the hook behind your knee")],
    counter: ["pass-knee-slice", "pass-leg-drag"],
    forces: [force("them", "far-ankle", "near-leg", "pull-in", 0.75, "their outside foot slips behind your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.6, "their hand takes your ankle")],
    effort: 0.36,
  }),
  threat("thr.pass.hq.top.entered.sit-up", "sit-up", {
    needs: [needCtl("them", "single-leg", "they take your near ankle"), needBody("them", "mobility", ">=", 0.5, "they can sit up and bring their feet to your hips")],
    counter: ["disengage", "bodylock", "pass-torreando"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "their hands pull your near ankle"), force("them", "near-ankle", "near-hip", "push-away", 0.65, "their feet come to your hips")],
    effort: 0.36,
  }),
  threat("thr.pass.hq.top.they-dlr.dlr-sweep", "sweep-dlr", {
    needs: [needCtl("them", "dlr-hook", "their hook is behind your knee"), needCtl("them", "single-leg", "they have your ankle")],
    counter: ["free-leg", "strip-grip", "pass-knee-slice"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "they pull your ankle in"), force("them", "near-ankle", "near-leg", "lift", 0.85, "their hook lifts your knee")],
    effort: 0.38,
  }),
  threat("thr.pass.hq.top.they-dlr.back-take", "back-take", {
    needs: [needCtl("them", "dlr-hook", "their hook is behind your knee"), needBody("you", "square", "<=", 0.4, "you must be turning your hips away")],
    counter: ["free-leg", "disengage"],
    forces: [force("them", "near-ankle", "near-hip", "pull-in", 0.7, "they pull your leg toward the back"), force("them", "chest", "back", "drive-forward", 0.65, "their chest climbs behind your knee")],
    effort: 0.38,
  }),
  threat("thr.pass.hq.top.they-sit-up.ankle-pull", "sweep-scissor", {
    needs: [needCtl("them", "single-leg", "they have your ankle"), needCtl("them", "foot-on-hip", "their feet are on your hips")],
    counter: ["bodylock", "pass-torreando", "strip-grip"],
    forces: [force("them", "near-wrist", "near-ankle", "pull-in", 0.8, "they pull the ankle to their chest"), force("them", "near-ankle", "near-hip", "push-away", 0.8, "their feet push your hips off line")],
    effort: 0.38,
  }),
  threat("thr.pass.hq.top.they-sit-up.slx-entry", "slx-entry", {
    needs: [needCtl("them", "single-leg", "they have the ankle"), needBody("them", "mobility", ">=", 0.5, "they can slide their hips under your leg")],
    counter: ["strip-grip", "bodylock"],
    forces: [force("them", "far-ankle", "near-knee", "pull-in", 0.75, "their outside foot hooks behind your knee"), force("them", "near-ankle", "near-hip", "push-away", 0.55, "their inside foot goes to your hip")],
    effort: 0.38,
  }),
  threat("thr.pass.kneeslice.top.cutting.stall", "knee-shield", {
    needs: [needCtl("them", "knee-shield", "their bottom knee comes through"), needCtl("them", "underhook", "their far arm reaches your underhook")],
    counter: ["pass-knee-slice", "pass-leg-drag"],
    forces: [force("them", "near-knee", "chest", "push-away", 0.8, "their knee shield comes between you"), force("them", "far-arm", "near-arm", "pull-in", 0.65, "their far arm reaches your underhook")],
    effort: 0.36,
  }),
  threat("thr.pass.kneeslice.top.cutting.turn-away", "turn-away", {
    needs: [needBody("them", "square", "<=", 0.4, "their chin and shoulders must turn to the mat"), needBody("them", "mobility", ">=", 0.4, "they must be able to follow the turn with the hips")],
    counter: ["pass-knee-slice", "crossface"],
    forces: [force("them", "chin", "near-shoulder", "twist", 0.8, "their chin turns toward the mat"), force("them", "hips", "near-hip", "twist", 0.7, "their hips follow the shoulders")],
    effort: 0.34,
  }),
  threat("thr.pass.kneeslice.top.stalled.recover-half", "knee-shield", {
    needs: [needCtl("them", "knee-shield", "their bottom knee is through"), needCtl("them", "underhook", "they take your far arm")],
    counter: ["smash-shield", "pass-leg-drag", "disengage"],
    forces: [force("them", "near-knee", "chest", "push-away", 0.8, "their shield comes between you"), force("them", "far-arm", "near-arm", "pull-in", 0.65, "their underhook takes your far arm")],
    effort: 0.36,
  }),
  threat("thr.pass.kneeslice.top.stalled.sweep", "sweep-hip-bump", {
    needs: [needCtl("them", "knee-shield", "their shield is set"), needBody("them", "base", ">=", 0.4, "they must turn their hips under you")],
    counter: ["smash-shield", "disengage"],
    forces: [force("them", "near-knee", "chest", "push-away", 0.8, "their shield extends into your chest"), force("them", "hips", "near-hip", "lift", 0.75, "their hips turn under you")],
    effort: 0.38,
  }),
  threat("thr.pass.kneeslice.top.they-turn.turtle", "roll-turtle", {
    needs: [needBody("them", "square", "<=", 0.3, "their chest must be turning face down"), needCtl("them", "half-guard-lockdown", "they pull the trapped leg out")],
    counter: ["back-take", "pass-knee-slice", "crossface"],
    forces: [force("them", "near-knee", "near-hip", "drive-forward", 0.75, "they come to their knees"), force("them", "near-wrist", "near-hip", "pull-in", 0.6, "they pull the trapped leg out")],
    effort: 0.34,
  }),
  threat("thr.pass.kneeslice.top.they-turn.stand-up", "technical-stand-up", {
    needs: [needBody("them", "base", ">=", 0.4, "they need a base to sit through"), needCtl("them", "single-leg", "they free the trapped leg")],
    counter: ["crossface", "pass-knee-slice"],
    forces: [force("them", "near-ankle", "near-hip", "push-away", 0.7, "they free the leg and sit through"), force("them", "near-wrist", "near-hip", "push-away", 0.65, "they post a hand and come up")],
    effort: 0.34,
  }),
  threat("thr.pass.overunder.top.locked.turn-in", "turn-in", {
    needs: [needCtl("them", "near-hip-block", "their near hand posts"), needBody("them", "square", "<=", 0.5, "their hips must turn toward you")],
    counter: ["pass-over-under", "disengage"],
    forces: [force("them", "near-wrist", "near-hip", "push-away", 0.7, "their near hand posts on the mat"), force("them", "hips", "near-hip", "twist", 0.7, "their hips turn toward you")],
    effort: 0.34,
  }),
  threat("thr.pass.overunder.top.stalled.recover-half", "knee-shield", {
    needs: [needCtl("them", "knee-shield", "their knee comes inside your arm"), needBody("them", "square", ">=", 0.4, "they must turn to their side")],
    counter: ["re-lock", "pass-over-under", "disengage"],
    forces: [force("them", "near-knee", "near-arm", "push-away", 0.8, "their knee comes inside your arm"), force("them", "near-shoulder", "chest", "twist", 0.65, "they turn to their side")],
    effort: 0.36,
  }),
  threat("thr.pass.overunder.top.stalled.back-take", "back-take", {
    needs: [needBody("them", "square", "<=", 0.4, "they must hip out as the lock breaks"), needBody("them", "mobility", ">=", 0.5, "they must be free to climb behind")],
    counter: ["re-lock", "disengage"],
    forces: [force("them", "hips", "near-hip", "twist", 0.75, "their hips slide out"), force("them", "chest", "back", "drive-forward", 0.65, "their chest climbs behind you")],
    effort: 0.38,
  }),
  threat("thr.pass.legdrag.top.dragging.turn-in", "turn-in", {
    needs: [needCtl("them", "near-hip-block", "their near shoulder squares to you"), needBody("them", "mobility", ">=", 0.45, "their knee must come inside your pin")],
    counter: ["pass-leg-drag", "back-take", "disengage"],
    forces: [force("them", "near-shoulder", "chest", "twist", 0.75, "their near shoulder turns back to you"), force("them", "near-knee", "near-hip", "push-away", 0.65, "their knee comes inside your pin")],
    effort: 0.34,
  }),
  threat("thr.pass.legdrag.top.they-turn.recover-guard", "reguard", {
    needs: [needCtl("them", "foot-on-hip", "they re-seat their feet on your hips"), needBody("them", "square", ">=", 0.4, "their hips must square back up")],
    counter: ["pass-leg-drag", "stack", "disengage"],
    forces: [force("them", "near-ankle", "near-hip", "push-away", 0.75, "they plant their feet on your hips"), force("them", "hips", "near-hip", "twist", 0.65, "their hips square to you")],
    effort: 0.36,
  }),
  threat("thr.pass.legdrag.top.they-turn.back-take", "back-take", {
    needs: [needBody("them", "mobility", ">=", 0.5, "they must hip out and follow your circle"), needBody("you", "square", "<=", 0.5, "you must be circling with your back exposed")],
    counter: ["pass-leg-drag", "disengage"],
    forces: [force("them", "hips", "near-hip", "twist", 0.7, "their hips follow behind you"), force("them", "near-wrist", "near-arm", "pull-in", 0.6, "their hand takes your far shoulder")],
    effort: 0.38,
  }),
  threat("thr.pass.stack.top.they-invert.triangle", "invert", {
    needs: [needCtl("them", "leg-entanglement", "their legs come over your shoulder"), needBody("you", "posture", "<=", 0.5, "your head must be low enough to lock")],
    counter: ["pass-stack", "free-leg", "disengage"],
    forces: [force("them", "near-ankle", "neck", "squeeze", 0.85, "their ankle locks behind your neck"), force("them", "near-leg", "neck", "squeeze", 0.8, "their other leg closes the triangle")],
    effort: 0.4,
  }),
  threat("thr.pass.stack.top.they-invert.back-take", "back-take", {
    needs: [needBody("them", "mobility", ">=", 0.5, "they must keep rolling"), needBody("you", "square", "<=", 0.45, "you must be turning toward their legs")],
    counter: ["pass-stack", "disengage"],
    forces: [force("them", "hips", "near-hip", "twist", 0.8, "their hips keep rolling behind you"), force("them", "chest", "back", "drive-forward", 0.7, "their chest comes to your back")],
    effort: 0.4,
  }),
  threat("thr.pass.stack.top.they-invert.armbar", "armbar", {
    needs: [needCtl("them", "two-on-one", "they trap your arm as the hips turn"), needBody("them", "mobility", ">=", 0.5, "their hips must pivot out")],
    counter: ["pass-stack", "free-leg"],
    forces: [force("them", "near-leg", "neck", "drag-across", 0.8, "their leg cuts across your face"), force("them", "near-hip", "near-elbow", "lift", 0.75, "their hip lifts your elbow")],
    effort: 0.4,
  }),
  threat("thr.pass.toreando.top.blocked.recover-guard", "reguard", {
    needs: [needCtl("them", "foot-on-hip", "they plant both feet on your hips"), needBody("them", "square", ">=", 0.4, "their shoulders must square to you")],
    counter: ["pass-leg-drag", "bodylock", "disengage"],
    forces: [force("them", "near-ankle", "near-hip", "push-away", 0.8, "their feet re-seat on your hips"), force("them", "near-wrist", "near-knee", "push-away", 0.5, "their hands re-frame your knees")],
    effort: 0.36,
  }),
  threat("thr.pass.toreando.top.blocked.dlr-entry", "dlr-entry", {
    needs: [needCtl("them", "foot-on-hip", "they have a foot on your hip"), needBody("them", "mobility", ">=", 0.5, "their outside foot must slip behind your knee")],
    counter: ["bodylock", "disengage"],
    forces: [force("them", "far-ankle", "near-leg", "pull-in", 0.75, "their outside foot hooks behind your knee"), force("them", "near-wrist", "near-ankle", "pull-in", 0.6, "their hand takes your ankle")],
    effort: 0.36,
  }),
  threat("thr.pass.bodylock.top.they-frame.recover-guard", "reguard", {
    needs: [needCtl("them", "frame-neck", "they get both hands inside your arms"), needCtl("them", "foot-on-hip", "their feet come to your hips")],
    counter: ["re-lock", "defend-neck", "stack", "disengage"],
    forces: [force("them", "near-wrist", "near-shoulder", "push-away", 0.8, "their hands frame your face and shoulders"), force("them", "near-ankle", "near-hip", "push-away", 0.7, "their feet re-seat on your hips")],
    effort: 0.38,
  }),
  threat("thr.pass.bodylock.top.they-frame.guillotine", "guillotine", {
    needs: [needHead("you", "above", "your head must rise in front of their chest"), needCtl("them", "guillotine-grip", "their arm wraps your neck")],
    counter: ["defend-neck", "re-lock"],
    forces: [force("them", "near-arm", "neck", "squeeze", 0.85, "their arm wraps your neck"), force("them", "hips", "chest", "lift", 0.6, "their hips lift into the choke")],
    effort: 0.4,
  }),
];
