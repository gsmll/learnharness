/** Options and threats for knee-on-belly and north-south, top and bottom. */
import type { OptionSim, ThreatSim } from "../../types.ts";
import { dial as d, gain as g, lose as l, need as n, opt, thr } from "./helpers.ts";

const OPTIONS: OptionSim[] = [
  // ---------------------------------------------------------------- knee on belly top: settled
  opt("opt.kob.top.settled.to-mount", "step-mount", {
    needs: [
      n.ctl("you", "knee-on-belly", 2, "the knee must be carrying real weight for him to push at it"),
      n.soft("them", "frame-hip", 1, "his hands are on the knee, not on your hip, so they cannot catch the leg"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield", "bridge"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.top.settled.to-ns", "north-south", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee keeps him pinned while your hips turn toward his head"),
      n.body("them", "mobility", "<=", 0.55, "he is not hip-escaping away from the knee yet"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["shrimp", "turn-away"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kob.top.settled.kimura-trap", "isolate-arm", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee keeps his torso still while your hand leaves the wrist"),
      n.ctl("you", "wrist-tie", 1, "you already have his near wrist, so the far arm is the next handle"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip", "knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kob.top.settled.re-pin-side", "side-control", {
    needs: [n.soft("you", "knee-on-belly", 1, "the knee pressure is what keeps him from sitting up during the drop")],
    effects: [g("you", "crossface", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.kob.top.settled.ride", "turtle-ride", {
    needs: [n.body("them", "square", "<=", 0.3, "his far shoulder is dropping and his knees are coming under")],
    effects: [g("you", "turtle-ride", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["stand-up"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kob.top.settled.armbar-far", "finish", {
    needs: [
      n.ctl("you", "knee-on-belly", 2, "the knee stays on the belly while the far arm is trapped"),
      n.body("them", "mobility", ">=", 0.25, "his far wrist is loose above your knee line, where the step-over starts"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["reguard", "knee-shield"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kob.top.settled.adjust-weight", "pressure", {
    needs: [n.soft("you", "knee-on-belly", 1, "there is still weight on the knee to adjust")],
    effects: [d("them", "fatigue", 0.02), d("you", "base", 0.02)],
    counters: ["frame-hip"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- knee on belly top: knee grabbed
  opt("opt.kob.top.pushing-knee.mount", "step-mount", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee is still on the belly as the far leg swings"),
      n.soft("them", "frame-hip", 1, "both his hands are on the knee, so neither can block the hip"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.top.pushing-knee.ns", "north-south", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee anchors you while the hips spin"),
      n.body("you", "base", ">=", 0.4, "you need balance over the posted foot during the spin"),
    ],
    effects: [g("you", "chest-pressure", 2), l("them", "frame-hip")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["shrimp"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.top.pushing-knee.strip-and-reset", "strip-grip", {
    needs: [n.soft("them", "frame-hip", 1, "one of his hands can be slapped off the knee")],
    effects: [g("you", "knee-on-belly", 2), l("them", "frame-hip")],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["reguard"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- knee on belly top: hips escaping
  opt("opt.kob.top.hips-escaping.ns", "north-south", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee is still in contact as the hips move away"),
      n.body("them", "mobility", ">=", 0.4, "his hips have actually moved off your knee line"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["reguard"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kob.top.hips-escaping.side", "side-control", {
    needs: [n.soft("you", "knee-on-belly", 1, "the knee can be traded for the heavier side-control pin")],
    effects: [g("you", "crossface", 1), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.kob.top.hips-escaping.mount-gap", "step-mount", {
    needs: [
      n.body("them", "square", "<=", 0.4, "his hips are turned away, which exposes the far side of mount"),
      n.body("you", "base", ">=", 0.4, "you need a posted foot to step into the gap"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- knee on belly top: turning away
  opt("opt.kob.top.turning-away.ride", "turtle-ride", {
    needs: [n.ctl("you", "knee-on-belly", 1, "the knee keeps his hip still as he turns under it")],
    effects: [g("you", "turtle-ride", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["stand-up"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kob.top.turning-away.back", "back-take", {
    needs: [n.body("them", "square", "<=", 0.2, "his shoulders are already rolling to the mat")],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.top.turning-away.mount", "step-mount", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee holds the near hip while the far side is stepped over"),
      n.ctl("you", "near-hip-block", 1, "your far hand keeps the hip from following the turn"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.top.turning-away.armbar-post", "finish", {
    needs: [
      n.ctl("you", "knee-on-belly", 1, "the knee must stay on the belly while the posted arm is trapped"),
      n.body("them", "mobility", ">=", 0.3, "his far arm is reaching out to post, which is the armbar cue"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- north-south top: settled
  opt("opt.ns.top.settled.choke", "finish", {
    needs: [
      n.ctl("you", "head-control", 2, "your shoulder is already across his neck line"),
      n.ctl("you", "chest-pressure", 2, "your chest keeps him from turning out during the finish"),
      n.body("them", "square", "<=", 0.45, "he turns to his side, which is what opens the neck for the choke"),
    ],
    effects: [g("you", "head-control", 3), d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["turn-away", "stack"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.settled.kimura", "finish", {
    needs: [
      n.ctl("you", "chest-pressure", 2, "your chest keeps his hugged arm pinned to his own body"),
      n.body("them", "square", "<=", 0.5, "his shoulder is flat enough that the rotation cannot roll him"),
    ],
    effects: [g("you", "kimura-grip", 2, "far"), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "chest-pressure", 2, "your chest must stay heavy while the leg steps over"),
      n.body("them", "mobility", ">=", 0.25, "one arm is reaching across your hips, away from his body"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "armbar-fulcrum", 1, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.settled.to-side", "side-control", {
    needs: [n.soft("you", "chest-pressure", 1, "your chest is the pin that survives the walk back")],
    effects: [g("you", "crossface", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.ns.top.settled.to-mount", "step-mount", {
    needs: [
      n.ctl("you", "chest-pressure", 2, "your chest has to keep his hips flat as the leg comes over"),
      n.body("them", "mobility", "<=", 0.4, "his hips are flat and not already turning"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.ns.top.settled.tighten", "pressure", {
    needs: [n.soft("you", "chest-pressure", 1, "you already have chest contact to tighten")],
    effects: [d("them", "fatigue", 0.02), d("you", "pressure", 0.02)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- north-south top: choke set
  opt("opt.ns.top.choke-set.finish", "finish", {
    needs: [
      n.ctl("you", "head-control", 3, "his head is trapped against your belly and cannot slide out"),
      n.body("them", "base", "<=", 0.3, "his bridge is too small to lift your shoulder off the neck"),
    ],
    effects: [d("them", "fatigue", 0.18)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["shrug-out", "turn-away"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.choke-set.back-to-kimura", "finish", {
    needs: [n.soft("you", "head-control", 1, "the head control buys the moment to release the choke")],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.choke-set.mount", "step-mount", {
    needs: [
      n.soft("you", "head-control", 1, "the neck control keeps him from turning into the step"),
      n.body("them", "mobility", "<=", 0.4, "his hips are flat enough to receive the knee"),
    ],
    effects: [g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- north-south top: arms hugged
  opt("opt.ns.top.arms-hugged.to-side-kimura", "isolate-arm", {
    needs: [n.soft("them", "inside-position", 1, "his hugged elbow is close enough to be reached from side control")],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.ns.top.arms-hugged.choke-turn", "wait", {
    needs: [],
    effects: [d("them", "fatigue", 0.02), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.05,
  }),
  opt("opt.ns.top.arms-hugged.to-mount", "step-mount", {
    needs: [
      n.body("them", "base", "<=", 0.4, "his hugged arms leave him no frame on the hip"),
      n.body("you", "base", ">=", 0.4, "you need a posted foot to step over the clasped arms"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- north-south top: arm extended
  opt("opt.ns.top.arm-extended.armbar", "finish", {
    needs: [
      n.soft("them", "frame-hip", 1, "his reaching arm is extended across your hips, where the step-over is"),
      n.ctl("you", "chest-pressure", 1, "your chest keeps his shoulder down while the leg comes over"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.arm-extended.kimura", "finish", {
    needs: [
      n.ctl("you", "chest-pressure", 1, "you need chest contact to catch the arm as it retracts"),
      n.body("them", "mobility", ">=", 0.25, "his elbow is bending back toward his chest, into kimura range"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.arm-extended.mount", "step-mount", {
    needs: [
      n.ctl("you", "chest-pressure", 1, "your chest keeps him flat under the step"),
      n.body("them", "square", "<=", 0.5, "his extended arm keeps that shoulder off the mat"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- north-south top: shrimping
  opt("opt.ns.top.they-shrimping.to-side", "side-control", {
    needs: [n.ctl("you", "chest-pressure", 1, "your chest has to follow his turn to side control")],
    effects: [g("you", "crossface", 1), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["reguard"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.ns.top.they-shrimping.kimura", "finish", {
    needs: [
      n.body("them", "square", "<=", 0.4, "his turn bends the arm and exposes the shoulder"),
      n.soft("you", "chest-pressure", 1, "your chest is what keeps him from rolling through the lock"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["reguard"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.top.they-shrimping.mount", "step-mount", {
    needs: [
      n.soft("them", "knee-shield", 1, "his near knee is not yet inside your hip line"),
      n.ctl("you", "chest-pressure", 1, "your chest keeps his arms controlled during the step"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield", "reguard"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- knee on belly bottom
  opt("opt.kob.bottom.pinned.frame-knee", "frame-hip", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your elbows can still come inside your ribs to frame")],
    effects: [g("you", "frame-hip", 2, "near"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure", "isolate-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.kob.bottom.pinned.buck-and-roll", "bridge", {
    needs: [
      n.body("you", "base", ">=", 0.2, "your feet must be flat enough to bridge"),
      n.soft("them", "near-hip-block", 1, "his far hand is not yet gripping your hip"),
    ],
    effects: [g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["step-mount", "base-out"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kob.bottom.pinned.turn-turtle", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.25, "your hips must be free enough to turn under the knee")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.kob.bottom.knee-framed.shrimp-out", "shrimp", {
    needs: [
      n.ctl("you", "frame-hip", 2, "the frame on the knee/shin must hold his weight off"),
      n.body("you", "mobility", ">=", 0.4, "your hips must be free to move with the frame in place"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kob.bottom.knee-framed.half-guard", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame holds the knee long enough to scoop the leg"),
      n.body("you", "mobility", ">=", 0.3, "your hips must be free to turn into the leg"),
    ],
    effects: [g("you", "half-guard-lockdown", 1), g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.bottom.knee-framed.to-closed", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame keeps his hips close enough to lock the legs"),
      n.body("them", "posture", "<=", 0.75, "his posture is low enough that the ankles can cross"),
    ],
    effects: [g("you", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kob.bottom.knee-framed.stand", "stand-up", {
    needs: [
      n.ctl("you", "frame-hip", 1, "one frame must hold the knee off while the hips rise"),
      n.body("them", "pressure", "<=", 0.8, "he is not driving down hard enough to stop the post"),
    ],
    effects: [d("you", "base", 0.3), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["step-mount"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kob.bottom.turning.to-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.4, "your hips are already turning under you")],
    effects: [g("you", "inside-position", 1), d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kob.bottom.turning.turn-back-in", "turn-in", {
    needs: [n.body("you", "mobility", ">=", 0.3, "your hips must still turn back toward him")],
    effects: [g("you", "frame-hip", 1, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kob.bottom.turning.buck", "bridge", {
    needs: [n.body("you", "base", ">=", 0.3, "your feet must be flat enough to bridge toward the knee")],
    effects: [g("you", "frame-hip", 1, "near")],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["step-mount"],
    beats: 1,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- north-south bottom
  opt("opt.ns.bottom.pinned.shrimp-out", "shrimp", {
    needs: [n.body("you", "mobility", ">=", 0.2, "one hip must be free enough to move before the arms are re-clamped")],
    effects: [g("you", "frame-hip", 2, "far"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.ns.bottom.pinned.turn-turtle", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.25, "your hips must be free enough to turn you to your knees")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.ns.bottom.pinned.hug-and-sit", "sit-up", {
    needs: [
      n.body("you", "mobility", ">=", 0.35, "your hips must be free enough to sit up under the hug"),
      n.soft("you", "inside-position", 1, "your arms are inside enough to wrap his waist"),
    ],
    effects: [g("you", "bodylock", 2), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["sprawl"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.bottom.pinned.protect-neck", "defend-neck", {
    needs: [n.soft("you", "inside-position", 1, "your hands are inside your own neck line")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["isolate-arm"],
    beats: 1,
    effort: 0.05,
  }),
  opt("opt.ns.bottom.hips-turned.to-guard", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 2, "the far-hip frame keeps him from re-clamping as the knee arrives"),
      n.ctl("you", "knee-shield", 1, "the near knee is already under his chest"),
    ],
    effects: [g("you", "knee-shield", 2, "near"), g("you", "half-guard-lockdown", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.ns.bottom.hips-turned.to-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.4, "your hips are already half-turned out of the pin")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.ns.bottom.hips-turned.to-side", "side-control", {
    needs: [
      n.ctl("you", "frame-hip", 2, "the frame on the far hip is what stops him re-clamping as you turn"),
      n.ctl("you", "knee-shield", 1, "the near knee has to stay in his way"),
    ],
    effects: [g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["isolate-arm"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.ns.bottom.arm-vulnerable.clasp-and-turn", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your free hand must reach the trapped hand")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish", "strip-grip"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.ns.bottom.arm-vulnerable.turn-turtle", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.25, "your hips must still turn you off your back")],
    effects: [d("you", "square", 0.2), l("them", "kimura-grip")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take", "finish"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.ns.bottom.arm-vulnerable.roll-through", "bridge", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips must still roll toward the trapped shoulder"),
      n.body("them", "base", "<=", 0.7, "his weight is over your shoulder, where the roll can carry him"),
    ],
    effects: [l("them", "kimura-grip"), d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ns.bottom.choke-threat.chin-turn", "defend-neck", {
    needs: [n.body("you", "mobility", ">=", 0.15, "your neck must still turn the chin into the crook")],
    effects: [l("them", "head-control"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["finish"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.ns.bottom.choke-threat.turn-turtle", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your hips must still turn your throat off his shoulder")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take", "finish"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.ns.bottom.choke-threat.peel", "two-on-one", {
    needs: [
      n.soft("them", "head-control", 1, "his hands are not locked yet, so the wrist can be peeled"),
      n.body("you", "mobility", ">=", 0.15, "your free hand must reach the choking wrist"),
    ],
    effects: [l("them", "head-control"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
];

const THREATS: ThreatSim[] = [
  // knee on belly top
  thr("thr.kob.top.settled.push-knee", "frame-hip", [
    n.ctl("you", "knee-on-belly", 1, "his shin is close enough to grab"),
    n.body("them", "mobility", ">=", 0.3, "his hands are free to find the knee"),
  ], 0.2),
  thr("thr.kob.top.settled.shrimp", "shrimp", [
    n.body("them", "mobility", ">=", 0.4, "his hips can turn away from the knee"),
    n.soft("you", "knee-on-belly", 1, "the knee pressure is light enough for the hips to move"),
  ], 0.2),
  thr("thr.kob.top.settled.turn", "turn-away", [
    n.body("them", "square", "<=", 0.35, "his far shoulder is dropping toward the mat"),
    n.body("them", "mobility", ">=", 0.3, "his knees can come under his hips"),
  ], 0.2),
  thr("thr.kob.top.pushing-knee.pull-through", "reguard", [
    n.ctl("them", "frame-hip", 2, "both hands are on your shin, pushing it across"),
    n.body("them", "mobility", ">=", 0.4, "his hips are turning with the push"),
  ], 0.25),
  thr("thr.kob.top.hips-escaping.reguard", "reguard", [
    n.ctl("them", "knee-shield", 1, "a knee shield is forming as the hips move"),
    n.body("them", "mobility", ">=", 0.5, "his hips are already away from the knee"),
  ], 0.25),
  thr("thr.kob.top.turning-away.stand", "stand-up", [
    n.body("them", "base", ">=", 0.4, "his knees are under his hips"),
    n.soft("you", "knee-on-belly", 1, "your knee pressure has left his back"),
  ], 0.25),

  // north-south top
  thr("thr.ns.top.settled.shrimp", "shrimp", [
    n.body("them", "mobility", ">=", 0.4, "his hips and knees are turning to your side"),
    n.soft("you", "chest-pressure", 1, "your chest is light enough at the hip line for the hips to move"),
  ], 0.2),
  thr("thr.ns.top.settled.turn-belly", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his far shoulder is rotating to the mat"),
    n.body("them", "mobility", ">=", 0.3, "his hips can follow the shoulder"),
  ], 0.2),
  thr("thr.ns.top.settled.hug", "hide-arm", [
    n.body("them", "mobility", ">=", 0.2, "his elbows can fold tight to his own chest"),
    n.soft("you", "bodylock", 1, "your arm clamp is loose enough for the hug"),
  ], 0.15),
  thr("thr.ns.top.settled.reach", "isolate-arm", [
    n.soft("you", "chest-pressure", 1, "your chest is high enough for a hand to leave his body"),
    n.body("them", "mobility", ">=", 0.3, "his shoulder is free enough to extend an arm"),
  ], 0.2),
  thr("thr.ns.top.choke-set.slip", "shrug-out", [
    n.ctl("you", "head-control", 2, "your head control is the only thing holding his head"),
    n.body("them", "mobility", ">=", 0.3, "his neck can turn toward your hip"),
  ], 0.2),
  thr("thr.ns.top.arms-hugged.shrimp", "shrimp", [
    n.body("them", "mobility", ">=", 0.4, "his hugged arms leave his hips free"),
    n.soft("you", "chest-pressure", 1, "your chest is high enough for the hips to slide"),
  ], 0.2),
  thr("thr.ns.top.arm-extended.retract", "hide-arm", [
    n.body("them", "mobility", ">=", 0.3, "his elbow can fold back to his chest"),
    n.soft("you", "chest-pressure", 1, "your chest is not pinning the shoulder hard enough to stop it"),
  ], 0.2),
  thr("thr.ns.top.they-shrimping.reguard", "reguard", [
    n.ctl("them", "knee-shield", 2, "his knee is under your chest and turning you"),
    n.body("them", "mobility", ">=", 0.5, "his hips are already escaping"),
  ], 0.25),

  // knee on belly bottom
  thr("thr.kob.bottom.pinned.mount", "step-mount", [
    n.body("you", "mobility", "<=", 0.35, "your hips are pinned and cannot turn into the step"),
    n.ctl("them", "near-hip-block", 1, "his far hand has your hip"),
  ], 0.25),
  thr("thr.kob.bottom.pinned.arm", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your near hand is outside your ribs, where it can be cupped"),
    n.ctl("them", "knee-on-belly", 1, "the knee keeps your torso still for the grip"),
  ], 0.2),
  thr("thr.kob.bottom.knee-framed.reset", "knee-on-belly", [
    n.body("you", "mobility", ">=", 0.35, "you have moved the knee enough that he must re-set it"),
    n.soft("you", "frame-hip", 1, "your frame is shallow enough to be cleared"),
  ], 0.2),
  thr("thr.kob.bottom.turning.back", "back-take", [
    n.body("you", "square", "<=", 0.2, "you are already turning belly-down"),
    n.ctl("them", "knee-on-belly", 1, "his knee slides to your hip as you turn"),
  ], 0.25),

  // north-south bottom
  thr("thr.ns.bottom.pinned.kimura", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your arm is outside your ribs, where the wrist can be cupped"),
    n.body("you", "mobility", "<=", 0.3, "your shoulder is flat and cannot turn out of the grip"),
  ], 0.2),
  thr("thr.ns.bottom.pinned.choke", "finish", [
    n.body("you", "mobility", "<=", 0.3, "your neck is flat and cannot turn away"),
    n.ctl("them", "chest-pressure", 1, "his chest is already across your upper body"),
  ], 0.25),
  thr("thr.ns.bottom.hips-turned.re-clamp", "pressure", [
    n.body("them", "pressure", ">=", 0.5, "his chest is still heavy over you"),
    n.body("you", "mobility", "<=", 0.55, "your hips are only half out"),
  ], 0.2),
  thr("thr.ns.bottom.arm-vulnerable.finish", "finish", [
    n.ctl("them", "kimura-grip", 3, "his figure-four is locked on your wrist"),
    n.ctl("them", "arm-isolated", 2, "your elbow is pinned away from your ribs"),
  ], 0.3),
  thr("thr.ns.bottom.arm-vulnerable.armbar", "finish", [
    n.ctl("them", "arm-isolated", 2, "your arm is isolated and extending"),
    n.body("them", "mobility", ">=", 0.3, "his leg can step over your head"),
  ], 0.25),
  thr("thr.ns.bottom.choke-threat.finish", "finish", [
    n.ctl("them", "head-control", 2, "his arm is around your neck"),
    n.ctl("them", "chest-pressure", 2, "his shoulder is already across the throat"),
  ], 0.3),
];

export const KOBNS_OPTIONS = OPTIONS;
export const KOBNS_THREATS = THREATS;
