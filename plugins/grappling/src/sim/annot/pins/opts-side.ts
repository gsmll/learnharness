/** Options and threats for the side-control region (side top, bottom, kimura trap, americana). */
import type { OptionSim, ThreatSim } from "../../types.ts";
import { dial as d, gain as g, lose as l, need as n, opt, thr } from "./helpers.ts";

const OPTIONS: OptionSim[] = [
  // ---------------------------------------------------------------- side top: settled
  opt("opt.side.top.settled.kimura-grip", "isolate-arm", {
    needs: [
      n.ctl("you", "chest-pressure", 2, "your chest must stay over his shoulder while the hand reaches, or he shrimps out"),
      n.body("them", "square", "<=", 0.55, "his far shoulder is still flat enough to pin while you take the wrist"),
      n.ctl("you", "crossface", 1, "the cross-face keeps his head turned away from the reaching hand"),
    ],
    effects: [g("you", "kimura-grip", 3, "far"), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "base", -0.05), d("you", "fatigue", 0.03)],
    counters: ["shrimp", "pummel-underhook"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.top.settled.pin-wrist", "isolate-arm", {
    needs: [
      n.ctl("you", "crossface", 2, "his head must stay turned or he will look at the wrist and strip it"),
      n.body("them", "square", "<=", 0.5, "his far shoulder must be flat, not rolled up toward you"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "figure-four", 1, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["pummel-underhook", "shrimp"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.top.settled.switch-kesa", "switch-kesa", {
    needs: [
      n.ctl("you", "underhook", 2, "your near arm must stay clamped under his near arm through the hip slide"),
      n.body("you", "base", ">=", 0.5, "you need a wide base before your hips leave the side-control pin"),
    ],
    effects: [g("you", "head-control", 3), d("them", "posture", -0.1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["pummel-underhook", "knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.settled.walk-ns", "north-south", {
    needs: [
      n.ctl("you", "head-control", 2, "you need a head grip to hold him flat as your feet move around his head"),
      n.body("them", "mobility", "<=", 0.6, "his hips must not chase your head while you walk"),
    ],
    effects: [g("you", "chest-pressure", 3), d("them", "mobility", -0.05)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["frame-neck", "frame-hip"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.settled.kob", "knee-on-belly", {
    needs: [
      n.ctl("you", "near-hip-block", 1, "you need the far hand on his hip to stay balanced over the knee"),
      n.soft("them", "frame-hip", 1, "his hip frame is light, not a locked post under your knee"),
    ],
    effects: [g("you", "knee-on-belly", 2), l("you", "near-hip-block")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["frame-hip", "knee-shield"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.top.settled.step-mount", "step-mount", {
    needs: [
      n.ctl("you", "near-hip-block", 2, "his near hip frame must be pinned before the knee crosses"),
      n.body("them", "base", "<=", 0.4, "his near knee is below your hips, so it cannot catch the stepping leg"),
    ],
    effects: [g("you", "mount-base", 3), l("you", "near-hip-block")],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield", "bridge"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.top.settled.arm-triangle", "isolate-arm", {
    needs: [
      n.ctl("you", "crossface", 2, "his head must stay turned while the near arm is walked up beside it"),
      n.body("them", "square", "<=", 0.45, "his shoulder must be flat enough to trap the arm against his own neck"),
    ],
    effects: [g("you", "arm-isolated", 2, "near"), g("you", "head-control", 3)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pummel-underhook", "frame-neck"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.settled.tighten", "pressure", {
    needs: [n.body("you", "pressure", ">=", 0.5, "tightening only works while your weight is already through him")],
    effects: [d("them", "fatigue", 0.02), d("you", "pressure", 0.02)],
    failEffects: [d("you", "mobility", -0.05)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.side.top.settled.ride-turtle", "turtle-ride", {
    needs: [n.body("them", "square", "<=", 0.45, "he has to be turning away before you can ride the turn")],
    effects: [g("you", "turtle-ride", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["stand-up"],
    beats: 1,
    effort: 0.15,
  }),

  // ---------------------------------------------------------------- side top: underhook fight
  opt("opt.side.top.underhook-fight.crossface-sprawl", "crossface", {
    needs: [
      n.body("you", "base", ">=", 0.4, "your hips must be under you enough to sprawl them back"),
      n.soft("you", "crossface", 1, "you still have a hand on his jaw to rebuild the head control"),
    ],
    effects: [g("you", "crossface", 3), d("them", "posture", -0.1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.underhook-fight.whizzer-underhook", "whizzer", {
    needs: [
      n.ctl("them", "underhook", 2, "his underhook must be deep enough for your elbow to come over it"),
      n.body("you", "mobility", ">=", 0.4, "your near elbow must be free to circle over his arm"),
    ],
    effects: [l("them", "underhook"), g("you", "underhook", 2), g("you", "crossface", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.underhook-fight.switch-ns", "north-south", {
    needs: [
      n.ctl("you", "crossface", 1, "you need a hand on his head to keep him flat while you step around the underhook"),
      n.body("them", "mobility", "<=", 0.65, "his hips have not chased your head yet"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.underhook-fight.ride-turn", "turtle-ride", {
    needs: [n.body("them", "square", "<=", 0.5, "his chest is turning toward you with his head past your shoulder")],
    effects: [g("you", "turtle-ride", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["stand-up"],
    beats: 1,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- side top: framed
  opt("opt.side.top.they-framed.strip-neck-frame", "crossface", {
    needs: [
      n.body("you", "posture", ">=", 0.4, "you must drop your head under the frame instead of sitting up into it"),
      n.soft("them", "frame-neck", 1, "his frame elbow is bent, not a locked straight arm"),
    ],
    effects: [l("them", "frame-neck"), g("you", "crossface", 3)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.top.they-framed.attack-frame-kimura", "isolate-arm", {
    needs: [
      n.soft("them", "frame-neck", 1, "the framing arm is bent above your shoulder line, where it can be gripped"),
      n.body("you", "base", ">=", 0.5, "you must keep your weight on him while both hands work"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["shrimp"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.they-framed.walk-ns-past-frame", "north-south", {
    needs: [
      n.ctl("you", "chest-pressure", 2, "your chest has to stay on him or the walk becomes a scramble"),
      n.body("you", "base", ">=", 0.5, "you need balance over your feet while both frames are still in"),
    ],
    effects: [g("you", "chest-pressure", 3), l("them", "frame-hip")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["shrimp"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.top.they-framed.kob-over-frame", "knee-on-belly", {
    needs: [
      n.ctl("you", "near-hip-block", 1, "the far hand must hold the hip as the knee steps over the frame"),
      n.body("them", "posture", "<=", 0.5, "his chest is flat, so the knee can pass over the hip frame"),
    ],
    effects: [g("you", "knee-on-belly", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["frame-hip", "knee-shield"],
    beats: 1,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- side top: they are shrimping
  opt("opt.side.top.they-shrimping.follow-hips", "pressure", {
    needs: [n.body("you", "base", ">=", 0.4, "you must be able to move your hips with his instead of reaching")],
    effects: [g("you", "crossface", 2), g("you", "near-hip-block", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.side.top.they-shrimping.knee-slice-pass", "pass-knee-slice", {
    needs: [
      n.ctl("them", "knee-shield", 1, "his knee shield is between your hip and his torso, so it can be sliced"),
      n.ctl("you", "near-hip-block", 1, "your hip must stay heavy on his hip through the slice"),
    ],
    effects: [g("you", "knee-line-passed", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["bridge", "reguard"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.top.they-shrimping.step-over-mount", "step-mount", {
    needs: [
      n.ctl("you", "near-hip-block", 1, "you need the hip pinned before the knee leaves it"),
      n.ctl("them", "knee-shield", 1, "his knee has not cleared your hip yet, so the mount space is still there"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield", "bridge"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.top.they-shrimping.walk-ns-away", "north-south", {
    needs: [
      n.ctl("you", "crossface", 1, "your head-side hand has to keep his head turned as you leave the hip"),
      n.body("you", "base", ">=", 0.4, "you need a foot to step toward his head without falling into the shrimp"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- side top: head-and-arm set
  opt("opt.side.top.arm-triangle-set.finish", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his near arm must be trapped beside his own neck, shoulder to shoulder with your chest"),
      n.ctl("you", "head-control", 3, "your head must stay on the trapped-arm side or he turns out of the choke"),
      n.body("them", "base", "<=", 0.3, "his bridge is too small to lift your chest off the shoulder"),
    ],
    effects: [d("them", "fatigue", 0.15), d("them", "base", -0.1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["bridge", "pummel-underhook"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.top.arm-triangle-set.walk-to-square", "angle-off", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the trapped arm must stay across the neck while the feet move"),
      n.body("you", "base", ">=", 0.5, "you need a low, wide base to walk the hips without lifting the shoulder"),
    ],
    effects: [g("you", "chest-pressure", 3), g("you", "head-control", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["pummel-underhook"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.top.arm-triangle-set.drop-to-kesa", "switch-kesa", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the near arm must stay clamped under your armpit through the switch"),
      n.ctl("you", "chest-pressure", 2, "your chest must keep his shoulder flat as the hips slide"),
    ],
    effects: [g("you", "head-control", 3)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["pummel-underhook"],
    beats: 2,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- kimura trap: grip set
  opt("opt.side.kimura.top.grip-set.read-bent", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the figure-four must be locked on the wrist before the rotation"),
      n.ctl("you", "arm-isolated", 2, "his elbow must be pinned near his head or ribs, not free to straighten"),
      n.body("them", "square", "<=", 0.45, "his shoulder must be flat so the rotation cannot roll him over"),
    ],
    effects: [d("them", "fatigue", 0.12), g("you", "kimura-grip", 3, "far")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["hide-arm", "straighten-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.grip-set.read-straight", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist control is what lets you follow the straightening arm"),
      n.body("them", "posture", "<=", 0.5, "his shoulder stays flat enough that the step-over is safe"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "armbar-fulcrum", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.grip-set.read-away", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the grip is the seatbelt: it traps his near arm while you slide behind"),
      n.body("them", "square", "<=", 0.4, "his shoulder is already turning to the mat"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.grip-set.read-in", "step-mount", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the grip keeps his arm from framing as the leg steps over"),
      n.body("them", "square", ">=", 0.45, "his chest is turning toward you, so the far hip is exposed"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.grip-set.read-shrimp", "north-south", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the grip must survive the walk around his head"),
      n.body("them", "mobility", ">=", 0.4, "he is actually moving his hips away, which is the cue for the walk"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["shrimp"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.kimura.top.grip-set.tighten-grip", "isolate-arm", {
    needs: [n.soft("you", "kimura-grip", 1, "the figure-four is loose enough that it needs re-seating")],
    effects: [g("you", "kimura-grip", 3, "far"), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["hide-arm"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- kimura trap: bent / straight / turning
  opt("opt.side.kimura.top.elbow-bent.finish", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the figure-four is tight on the wrist"),
      n.ctl("you", "arm-isolated", 3, "his elbow is pinned at his ribs, so the shoulder has nowhere to go"),
      n.body("them", "square", "<=", 0.4, "his shoulder is flat; a rolled shoulder turns the lock into a reversal"),
    ],
    effects: [d("them", "fatigue", 0.15), d("them", "posture", -0.05)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["straighten-arm", "turn-away"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.elbow-bent.stack-the-hips", "pressure", {
    needs: [n.body("you", "pressure", ">=", 0.5, "you need real weight over his shoulder to stop the roll")],
    effects: [g("you", "chest-pressure", 3), d("them", "mobility", -0.05)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["turn-away"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.kimura.top.elbow-bent.to-mount-with-kimura", "step-mount", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "you must keep the figure-four through the step"),
      n.body("you", "base", ">=", 0.5, "your base must be under you before the leg crosses"),
    ],
    effects: [g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.arm-straightens.armbar", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist control is the armbar grip; keep it as the leg steps over"),
      n.ctl("you", "arm-isolated", 3, "his arm must be straight and isolated past your hip line"),
      n.body("you", "mobility", ">=", 0.5, "your hips must be free to step over his head"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm", "turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.arm-straightens.back-to-kimura", "isolate-arm", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the figure-four must still hold the wrist while you pull"),
      n.body("them", "posture", "<=", 0.5, "his shoulder is low enough that re-bending does not lift your base"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "kimura-grip", 3, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["straighten-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.kimura.top.arm-straightens.ns-armbar", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist must stay in the figure-four through the walk"),
      n.ctl("you", "arm-isolated", 2, "the arm must be straight enough to extend on the walk"),
      n.body("you", "base", ">=", 0.4, "you need balance to walk around his head without falling into him"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["turn-in", "straighten-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.turning-away.back-take", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the grip traps his near arm so he cannot hand-fight the seatbelt"),
      n.body("them", "square", "<=", 0.3, "his shoulders have rotated away from the mat"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.turning-away.kimura-from-turtle", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the wrist must still be bent behind his back"),
      n.ctl("you", "arm-isolated", 2, "his elbow is trapped behind him, not free to straighten"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["stand-up", "turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.turning-away.armbar-turn", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist stays in the figure-four while the elbow straightens"),
      n.ctl("you", "arm-isolated", 2, "the turning arm must be isolated past your hip line"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.turning-in.mount", "step-mount", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the grip keeps his arm from posting as the leg comes over"),
      n.body("them", "square", ">=", 0.5, "his chest is turning into you, which opens the far hip"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.turning-in.kimura-from-mount", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the figure-four is already on; keep it locked through the turn"),
      n.ctl("you", "arm-isolated", 1, "his elbow stays bent near the ribs"),
    ],
    effects: [d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.turning-in.armbar-in", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist must stay controlled as the arm extends across your chest"),
      n.body("them", "square", ">=", 0.45, "he is turning in, which is what straightens the trapped arm"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm", "knee-shield"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.shrimping.ns", "north-south", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the figure-four must be intact before you walk with it"),
      n.body("you", "base", ">=", 0.4, "you need balance to follow his hips without dropping the grip"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["shrimp", "reguard"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.shrimping.follow-hip", "pressure", {
    needs: [n.body("you", "mobility", ">=", 0.5, "your hip must be free to chase his, not glued to the mat")],
    effects: [g("you", "chest-pressure", 2), g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["shrimp"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.kimura.top.shrimping.finish", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the figure-four must be tight enough to rotate against the shrimp"),
      n.ctl("you", "arm-isolated", 2, "his shoulder must still be on the mat, not lifted by the escape"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["reguard", "straighten-arm"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- americana set (wrist pinned)
  opt("opt.side.kimura.top.wrist-pinned.finish", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his wrist must stay flat on the mat and his elbow bent under your forearm"),
      n.ctl("you", "figure-four", 2, "your hands must be connected under the elbow before the drag"),
    ],
    effects: [d("them", "fatigue", 0.15), d("them", "base", -0.05)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.wrist-pinned.switch-to-kimura", "isolate-arm", {
    needs: [n.soft("you", "figure-four", 1, "the americana grip can be re-threaded into the kimura as the hand pulls")],
    effects: [g("you", "kimura-grip", 2, "far"), g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["strip-grip"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.kimura.top.wrist-pinned.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the wrist pin is the armbar grip only if it stays on his wrist"),
      n.body("you", "mobility", ">=", 0.4, "your hips must be free to step over his head"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.kimura.top.arms-locked.ns-kimura", "north-south", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the figure-four must stay on the clasped hand through the walk"),
      n.body("you", "base", ">=", 0.4, "you need a base to walk without giving him the turn"),
    ],
    effects: [g("you", "chest-pressure", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.kimura.top.arms-locked.switch-kesa-pry", "switch-kesa", {
    needs: [n.soft("you", "kimura-grip", 1, "the grip is only a handle here; the free hand does the prizing")],
    effects: [g("you", "head-control", 2), g("you", "arm-isolated", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.kimura.top.arms-locked.turn-away-back", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 1, "the grip keeps one arm busy while the seatbelt goes in"),
      n.body("them", "square", "<=", 0.4, "his shoulder has to turn away before the back is there"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "arm-isolated", 1, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- side bottom: flat
  opt("opt.side.bottom.flat.frame", "frame-neck", {
    needs: [n.body("you", "mobility", ">=", 0.15, "you need a few centimetres of hip movement to get the elbows inside")],
    effects: [g("you", "frame-neck", 2), g("you", "frame-hip", 2), g("you", "elbow-knee-connection", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["crossface", "isolate-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.bottom.flat.dig-underhook", "pummel-underhook", {
    needs: [
      n.body("them", "pressure", "<=", 0.85, "his chest must be light enough at the armpit to slide the arm in"),
      n.body("you", "mobility", ">=", 0.2, "your shoulder must be able to turn toward him"),
    ],
    effects: [g("you", "underhook", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["crossface", "isolate-arm"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.bottom.flat.bridge-roll", "bridge", {
    needs: [
      n.soft("you", "overhook", 1, "his near arm must be hugged to your chest before the bridge"),
      n.body("them", "base", "<=", 0.7, "his weight has to be on the trapped arm, not a wide base"),
    ],
    effects: [l("them", "crossface"), g("you", "underhook", 1, "near")],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["base-out", "isolate-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.bottom.flat.shrimp", "shrimp", {
    needs: [n.body("you", "mobility", ">=", 0.2, "you need a gap at the hip to move into")],
    effects: [g("you", "knee-shield", 1, "near"), g("you", "frame-hip", 1, "far")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "north-south"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.flat.turn-in", "turn-away", {
    needs: [
      n.body("them", "pressure", "<=", 0.85, "his chest weight must not be covering both your shoulders"),
      n.body("you", "mobility", ">=", 0.2, "your hips must be free enough to turn under him"),
    ],
    effects: [d("you", "square", 0.2), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take", "crossface"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.flat.protect", "defend-neck", {
    needs: [n.body("you", "posture", ">=", 0.1, "you need enough neck posture to tuck the chin")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["isolate-arm"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- side bottom: framed
  opt("opt.side.bottom.framed.shrimp-knee", "shrimp", {
    needs: [
      n.ctl("you", "frame-neck", 2, "the neck frame must hold his chest off while the hips move"),
      n.ctl("you", "frame-hip", 2, "the hip frame must hold his weight off your hip"),
      n.body("them", "pressure", "<=", 0.85, "his weight is on your chest, not your hips"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["crossface", "isolate-arm"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.bottom.framed.underhook", "pummel-underhook", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the hip frame has to hold his arm off while your near arm turns under it"),
      n.body("you", "mobility", ">=", 0.3, "your shoulder must be free to turn the frame into an underhook"),
    ],
    effects: [l("you", "frame-hip"), g("you", "underhook", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["crossface"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.side.bottom.framed.recover-closed", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the hip frame keeps his hips close enough to lock the legs"),
      n.body("you", "mobility", ">=", 0.3, "your hips must be free to slide the knee across"),
    ],
    effects: [g("you", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.framed.bridge-roll", "bridge", {
    needs: [
      n.ctl("you", "frame-neck", 1, "the near frame has to pin his arm to your chest for the trap"),
      n.body("them", "base", "<=", 0.7, "his weight must be on the trapped arm"),
    ],
    effects: [l("them", "crossface"), g("you", "underhook", 1, "near")],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["base-out", "turn-away"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.bottom.framed.hold-and-breathe", "defend-neck", {
    needs: [n.soft("you", "frame-neck", 1, "the neck frame must still be in place to hold the space")],
    effects: [g("you", "inside-position", 1), d("them", "fatigue", 0.01)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["north-south", "pressure"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- side bottom: underhook in
  opt("opt.side.bottom.underhook-in.to-knees", "turn-away", {
    needs: [
      n.ctl("you", "underhook", 3, "the underhook is the lever that pulls your knees under you"),
      n.ctl("you", "head-position-inside", 1, "your head must stay tight to his chest as you turn"),
    ],
    effects: [d("you", "base", 0.2), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["crossface", "back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.underhook-in.stand-up", "stand-up", {
    needs: [
      n.ctl("you", "underhook", 3, "the underhook must stay deep while you post and rise"),
      n.body("you", "base", ">=", 0.4, "both knees must be under you before the stand"),
    ],
    effects: [d("you", "base", 0.3), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["back-take", "pressure"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.bottom.underhook-in.to-half", "reguard", {
    needs: [
      n.ctl("you", "underhook", 3, "the underhook means the half guard is a dogfight, not a flat pin"),
      n.body("them", "square", ">=", 0.5, "his cross-face has not turned your face away yet"),
    ],
    effects: [g("you", "half-guard-lockdown", 1), g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["crossface"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- side bottom: hips turned
  opt("opt.side.bottom.hips-turned.to-half", "reguard", {
    needs: [
      n.ctl("you", "knee-shield", 2, "the knee shield must hold his chest off while the hook goes in"),
      n.ctl("you", "frame-hip", 2, "the hip frame keeps his hips close enough to trap the leg"),
    ],
    effects: [g("you", "half-guard-lockdown", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.hips-turned.to-closed", "reguard", {
    needs: [
      n.ctl("you", "knee-shield", 2, "the knee is already between you; the far leg has to follow"),
      n.body("them", "posture", "<=", 0.6, "his posture is not set too tall to lock the ankles"),
    ],
    effects: [g("you", "closed-guard", 3)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.hips-turned.to-butterfly", "sit-up", {
    needs: [
      n.ctl("you", "knee-shield", 2, "the shield keeps his weight off while you sit up"),
      n.body("you", "mobility", ">=", 0.5, "your hips must be free enough to sit up onto the hook"),
    ],
    effects: [g("you", "butterfly-hook", 2, "near"), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "step-mount"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.hips-turned.to-open", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the hip frame gives your feet a target on his hips"),
      n.body("you", "mobility", ">=", 0.4, "your hips must be free to push away"),
    ],
    effects: [g("you", "foot-on-hip", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.hips-turned.stand-up", "stand-up", {
    needs: [n.body("them", "pressure", "<=", 0.65, "he has to have given you distance to post a hand and foot")],
    effects: [d("you", "base", 0.3), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["pressure", "back-take"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- side bottom: kimura trapped
  opt("opt.side.bottom.kimura-trapped.clasp-belt", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your free hand can reach the trapped hand before the rotation")],
    effects: [g("you", "inside-position", 2), g("you", "elbow-knee-connection", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip", "finish"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.bottom.kimura-trapped.turn-in", "turn-in", {
    needs: [
      n.body("you", "square", ">=", 0.2, "your shoulder is still on the mat, so you can turn into the grip"),
      n.soft("them", "kimura-grip", 1, "his figure-four is on, which is exactly why the turn has to relieve it"),
    ],
    effects: [l("them", "kimura-grip"), g("you", "frame-neck", 2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["step-mount", "finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.kimura-trapped.free-hand-underhook", "pummel-underhook", {
    needs: [
      n.soft("them", "kimura-grip", 2, "his grip is on the far arm; your near arm is free to underhook"),
      n.body("you", "mobility", ">=", 0.2, "your torso has to move away from the grip as the arm goes in"),
    ],
    effects: [g("you", "underhook", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.kimura-trapped.roll-to-turtle", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.3, "your hips must still be able to turn you off your back")],
    effects: [d("you", "square", 0.2), l("them", "kimura-grip")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take", "finish"],
    beats: 1,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- side bottom: arm triangle threat
  opt("opt.side.bottom.arm-triangle-threat.elbow-out", "shrug-out", {
    needs: [n.soft("you", "inside-position", 1, "you need a little space to turn the trapped elbow toward your ribs")],
    effects: [l("them", "arm-isolated"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.arm-triangle-threat.bridge-toward", "bridge", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips must be free to bridge toward the trapped-arm side"),
      n.body("them", "base", "<=", 0.75, "his weight must be high enough that the bridge unseats him"),
    ],
    effects: [g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["finish", "base-out"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.side.bottom.arm-triangle-threat.underhook-turn", "turn-in", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips must be free to turn you onto your side"),
      n.body("them", "pressure", "<=", 0.9, "he has not locked the choke yet, so the turn is still available"),
    ],
    effects: [g("you", "underhook", 2, "near"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- side bottom: americana threat
  opt("opt.side.bottom.americana-threat.pull-elbow", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your elbow must still be able to travel to your ribs")],
    effects: [l("them", "figure-four"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.americana-threat.sit-up", "sit-up", {
    needs: [n.body("them", "pressure", "<=", 0.8, "his chest must not be fully on yours, or the sit-up feeds the lock")],
    effects: [g("you", "frame-neck", 2), l("them", "figure-four")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.side.bottom.americana-threat.clasp", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "the free hand must reach the pinned hand")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish", "strip-grip"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- side bottom: north-south walk
  opt("opt.side.bottom.ns-walking.turn-turtle", "turn-away", {
    needs: [
      n.body("them", "pressure", "<=", 0.85, "his chest has not landed on yours yet"),
      n.body("you", "mobility", ">=", 0.25, "your hips must be free enough to turn you to your knees"),
    ],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.side.bottom.ns-walking.reframe-hip", "frame-hip", {
    needs: [n.ctl("you", "frame-hip", 1, "the hip frame is still in place to shrimp back against")],
    effects: [g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["north-south"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.side.bottom.ns-walking.hug-and-sit", "sit-up", {
    needs: [
      n.body("them", "pressure", "<=", 0.8, "his chest is still moving, so the waist is reachable"),
      n.body("you", "mobility", ">=", 0.4, "your hips must be able to sit up under the hug"),
    ],
    effects: [g("you", "bodylock", 2), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["sprawl"],
    beats: 2,
    effort: 0.3,
  }),
  // ---------------------------------------------------------------- buggy choke (bottom and top)
  opt("opt.side.bottom.flat.buggy-entry", "buggy", {
    needs: [
      n.soft("them", "crossface", 1, "his crossface keeps his head and near arm low across your body"),
      n.body("you", "mobility", ">=", 0.15, "you need the hips to turn onto your side and bring the near knee to your chest"),
      n.body("them", "posture", "<=", 0.85, "his head is low enough for your legs to wrap it"),
    ],
    effects: [g("you", "triangle-lock", 1), g("you", "inside-position", 1), l("them", "crossface")],
    failEffects: [d("you", "fatigue", 0.06), d("you", "base", -0.04)],
    counters: ["posture-up", "isolate-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.top.settled.posture-free-head", "posture-up", {
    needs: [
      n.body("you", "posture", ">=", 0.6, "you need a spine and a base to push your chest up"),
      n.soft("you", "near-hip-block", 1, "the near hip block gives you a post to push off"),
    ],
    effects: [l("them", "triangle-lock"), g("you", "head-control", 2), d("them", "mobility", -0.05)],
    failEffects: [d("you", "base", -0.06), d("you", "fatigue", 0.04)],
    counters: ["buggy", "isolate-arm"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.side.bottom.buggy.finish-buggy", "finish", {
    needs: [
      n.ctl("you", "triangle-lock", 2, "the inverted triangle has to be closed over his shoulder and your own knee"),
      n.soft("them", "crossface", 1, "his trapped shoulder is still pressed toward your neck"),
    ],
    effects: [g("you", "triangle-lock", 3), g("you", "chest-pressure", 1), d("them", "fatigue", 0.05)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["posture-up", "stack"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.bottom.buggy.buggy-sweep", "buggy-sweep", {
    needs: [
      n.ctl("you", "triangle-lock", 2, "the head and arm have to stay inside the triangle for the roll"),
      n.soft("them", "mount-base", 1, "his weight is forward over your chest, not back on his heels"),
    ],
    effects: [g("you", "mount-base", 2), l("you", "triangle-lock")],
    failEffects: [d("you", "fatigue", 0.06), d("you", "base", -0.05)],
    counters: ["base-out", "stack"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.side.bottom.buggy.bail-half", "reguard", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "you need the hips to open the legs and bring the knee inside"),
    ],
    effects: [g("you", "half-guard-lockdown", 2), l("you", "triangle-lock"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["pressure", "step-mount"],
    beats: 1,
    effort: 0.15,
  }),
];

const THREATS: ThreatSim[] = [
  // side top: settled
  thr("thr.side.top.settled.shrimp-recover", "shrimp", [
    n.soft("them", "frame-hip", 1, "his near forearm is on your hip, giving the shrimp a fulcrum"),
    n.body("them", "mobility", ">=", 0.4, "his hips must be free enough to rotate toward you"),
  ], 0.2),
  thr("thr.side.top.settled.underhook-bridge", "pummel-underhook", [
    n.body("them", "mobility", ">=", 0.4, "his near elbow can still slide toward your armpit"),
    n.body("them", "base", ">=", 0.3, "the bridge needs his feet under him"),
  ], 0.25),
  thr("thr.side.top.settled.turn-turtle", "turn-away", [
    n.body("them", "square", "<=", 0.35, "his far shoulder is already turning to the mat"),
    n.body("them", "mobility", ">=", 0.3, "his hips must be free enough to lift"),
  ], 0.2),
  thr("thr.side.top.settled.bridge-roll", "bridge", [
    n.ctl("you", "crossface", 1, "he must have your near arm controlled to trap it for the roll"),
    n.body("them", "base", ">=", 0.3, "his feet must be planted for the bridge"),
  ], 0.25),

  // side top: underhook fight
  thr("thr.side.top.underhook-fight.knees", "turn-away", [
    n.ctl("them", "underhook", 2, "the underhook is what lets him turn his hips under him"),
    n.body("them", "base", ">=", 0.4, "he needs a knee under his hips to turn"),
  ], 0.25),
  thr("thr.side.top.underhook-fight.roll-over", "bridge", [
    n.ctl("them", "underhook", 2, "his deeper underhook is the lever for the roll"),
    n.body("you", "base", "<=", 0.6, "your base must be light on the underhook side for the roll to work"),
  ], 0.25),

  // side top: framed
  thr("thr.side.top.they-framed.shrimp", "shrimp", [
    n.ctl("them", "frame-hip", 2, "the hip frame is what makes the shrimp stick"),
    n.ctl("them", "frame-neck", 1, "the neck frame holds your chest off him"),
  ], 0.2),
  thr("thr.side.top.they-framed.elbow-through", "pummel-underhook", [
    n.ctl("them", "frame-hip", 1, "the hip frame keeps his elbow free to turn under you"),
    n.body("them", "mobility", ">=", 0.4, "his shoulder must be free to turn the arm in"),
  ], 0.2),

  // side top: shrimping
  thr("thr.side.top.they-shrimping.reguard", "reguard", [
    n.ctl("them", "knee-shield", 1, "the knee shield is already forming between you"),
    n.body("them", "mobility", ">=", 0.5, "his hips are mid-shrimp with room to finish the rotation"),
  ], 0.25),

  // side top: head-and-arm set
  thr("thr.side.top.arm-triangle-set.bridge-out", "bridge", [
    n.soft("you", "head-control", 2, "your head control must be loose enough for the bridge to lift you"),
    n.body("them", "base", ">=", 0.2, "his feet are still planted enough to bridge"),
  ], 0.25),

  // kimura trap: grip set
  thr("thr.side.kimura.top.grip-set.straighten", "straighten-arm", [
    n.ctl("you", "kimura-grip", 1, "your figure-four must be shallow enough for him to extend the arm"),
    n.body("them", "mobility", ">=", 0.3, "his elbow must be free enough to push away from the ribs"),
  ], 0.2),
  thr("thr.side.kimura.top.grip-set.clasp", "hide-arm", [
    n.body("them", "mobility", ">=", 0.3, "his free hand must reach the trapped wrist"),
    n.ctl("you", "kimura-grip", 1, "the grip must be loose enough that a clasp blocks it"),
  ], 0.15),
  thr("thr.side.kimura.top.grip-set.turn-in", "turn-in", [
    n.body("them", "mobility", ">=", 0.4, "his shoulders must be free to rotate toward you"),
    n.ctl("you", "chest-pressure", 1, "your chest pressure must be light enough to turn under"),
  ], 0.2),

  // kimura trap: bent / straight / turning
  thr("thr.side.kimura.top.elbow-bent.roll", "turn-away", [
    n.ctl("you", "chest-pressure", 1, "your chest pressure must be light enough to roll the shoulder"),
    n.body("them", "mobility", ">=", 0.3, "his hips must be free to roll toward the grip"),
  ], 0.2),
  thr("thr.side.kimura.top.arm-straightens.rebend", "hide-arm", [
    n.ctl("you", "kimura-grip", 1, "your grip must loosen enough for the elbow to re-bend"),
    n.body("them", "mobility", ">=", 0.3, "his elbow must be free to tuck"),
  ], 0.2),
  thr("thr.side.kimura.top.turning-away.stand", "stand-up", [
    n.body("them", "base", ">=", 0.4, "he needs his knees under his hips to stand"),
    n.soft("you", "kimura-grip", 1, "he stands only if the grip has slipped"),
  ], 0.25),
  thr("thr.side.kimura.top.turning-in.guard", "reguard", [
    n.body("them", "mobility", ">=", 0.5, "his knees are rising between your hips"),
    n.soft("you", "chest-pressure", 1, "your chest must be high enough for him to turn in"),
  ], 0.25),
  thr("thr.side.kimura.top.shrimping.reguard", "reguard", [
    n.body("them", "mobility", ">=", 0.6, "his hips are already moving away with the trapped arm"),
    n.ctl("them", "knee-shield", 1, "a knee is coming between you"),
  ], 0.25),
  thr("thr.side.kimura.top.wrist-pinned.pull-out", "strip-grip", [
    n.ctl("you", "figure-four", 1, "your wrist pin must be shallow enough for the hand to slide"),
    n.body("them", "mobility", ">=", 0.3, "his arm must be free to pull"),
  ], 0.2),
  thr("thr.side.kimura.top.arms-locked.stall", "shrimp", [
    n.body("them", "mobility", ">=", 0.5, "his clasped arms leave his hips free to shrimp"),
    n.soft("you", "chest-pressure", 1, "your weight must be high enough for the hips to move"),
  ], 0.2),

  // side bottom: flat
  thr("thr.side.bottom.flat.kimura", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your far hand is outside your ribs, where it can be cupped"),
    n.body("them", "mobility", ">=", 0.2, "his hand can travel under your elbow"),
  ], 0.2),
  thr("thr.side.bottom.flat.walk-ns", "north-south", [
    n.soft("you", "frame-neck", 1, "your frames are not set, so his hips can circle your head"),
    n.ctl("them", "crossface", 1, "the cross-face keeps your head turned away from the walk"),
  ], 0.2),
  thr("thr.side.bottom.flat.kob", "knee-on-belly", [
    n.ctl("them", "near-hip-block", 1, "his far hand has your hip controlled"),
    n.body("you", "mobility", "<=", 0.4, "your hips are too flat to lift the knee off"),
  ], 0.2),
  thr("thr.side.bottom.flat.mount", "step-mount", [
    n.ctl("them", "near-hip-block", 1, "your near hip is pinned, so the knee can cross"),
    n.body("you", "base", "<=", 0.3, "you have no base to catch the stepping leg"),
  ], 0.2),
  thr("thr.side.bottom.flat.arm-triangle", "isolate-arm", [
    n.body("you", "mobility", "<=", 0.35, "your shoulder is flat and unable to turn out of the trap"),
    n.ctl("them", "crossface", 1, "the cross-face walks your near arm toward your own neck"),
  ], 0.25),
  thr("thr.side.bottom.flat.americana", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your far wrist is lying where it can be covered"),
    n.body("them", "base", ">=", 0.5, "he needs balance to pin the wrist and thread the elbow"),
  ], 0.25),

  // side bottom: framed
  thr("thr.side.bottom.framed.ns", "north-south", [
    n.ctl("them", "head-control", 1, "he has head control and can circle away from your hip frame"),
    n.body("you", "mobility", ">=", 0.3, "you are framed but still flat enough to be walked around"),
  ], 0.2),
  thr("thr.side.bottom.framed.crush", "pressure", [
    n.body("them", "pressure", ">=", 0.5, "his weight is already settling through your frames"),
    n.soft("you", "frame-neck", 1, "your neck frame is the one he is collapsing"),
  ], 0.2),
  thr("thr.side.bottom.framed.americana", "isolate-arm", [
    n.ctl("you", "frame-hip", 1, "your hip frame hand is exposed to the wrist pin"),
    n.body("them", "base", ">=", 0.4, "he has the balance to thread under the elbow"),
  ], 0.25),

  // side bottom: underhook in
  thr("thr.side.bottom.underhook-in.flatten", "sprawl", [
    n.ctl("them", "crossface", 1, "his cross-face is still on and turns your head away"),
    n.body("them", "base", ">=", 0.5, "he has the base to sprawl his hips back"),
  ], 0.25),

  // side bottom: hips turned
  thr("thr.side.bottom.hips-turned.re-pin", "pressure", [
    n.body("them", "base", ">=", 0.5, "his weight is floating but his base is still under him"),
    n.ctl("them", "crossface", 1, "the cross-face is what flattens you again"),
  ], 0.2),
  thr("thr.side.bottom.hips-turned.pass-knee", "pass-knee-slice", [
    n.ctl("you", "knee-shield", 1, "your knee shield is between you and his hips"),
    n.body("them", "base", ">=", 0.5, "he can post a hand on the knee and slice"),
  ], 0.25),

  // side bottom: kimura trapped
  thr("thr.side.bottom.kimura-trapped.finish", "finish", [
    n.ctl("them", "kimura-grip", 3, "his figure-four is locked on your wrist"),
    n.ctl("them", "arm-isolated", 3, "your elbow is pinned near your head"),
  ], 0.3),
  thr("thr.side.bottom.kimura-trapped.armbar", "finish", [
    n.ctl("them", "kimura-grip", 2, "he can keep the wrist and step his leg over"),
    n.body("them", "mobility", ">=", 0.4, "his hips must be free to step over your head"),
  ], 0.25),

  // side bottom: arm triangle threat
  thr("thr.side.bottom.arm-triangle-threat.lock", "finish", [
    n.ctl("them", "arm-isolated", 2, "your near arm is already jammed beside your neck"),
    n.ctl("them", "head-control", 2, "his head is on the trapped-arm side, ready to walk square"),
  ], 0.3),

  // side bottom: americana threat
  thr("thr.side.bottom.americana-threat.finish", "finish", [
    n.ctl("them", "arm-isolated", 3, "your wrist is pinned to the mat and the elbow is loaded"),
    n.ctl("them", "figure-four", 2, "his hands are already connected under your elbow"),
  ], 0.3),
  thr("thr.side.bottom.americana-threat.switch-kimura", "isolate-arm", [
    n.ctl("them", "arm-isolated", 2, "your wrist comes off the mat as you defend"),
    n.body("them", "mobility", ">=", 0.3, "he can re-thread the figure-four"),
  ], 0.2),

  // side bottom: north-south walk
  thr("thr.side.bottom.ns-walking.land", "north-south", [
    n.ctl("them", "head-control", 2, "his head is already over your near shoulder"),
    n.body("you", "mobility", "<=", 0.4, "your hips are too flat to re-frame before he lands"),
  ], 0.25),
  // side top: the buggy choke tell
  thr("thr.side.top.settled.buggy", "buggy", [
    n.soft("them", "crossface", 1, "his crossface keeps your head low and your near arm across his body"),
    n.body("them", "mobility", ">=", 0.3, "his hips are free enough to turn onto his side"),
  ], 0.25),

  // side bottom: buggy choke counters
  thr("thr.side.bottom.buggy.posture", "posture-up", [
    n.ctl("you", "triangle-lock", 2, "your inverted triangle is only as good as the closed lock"),
    n.body("them", "posture", ">=", 0.5, "he has the base to push his chest up"),
  ], 0.25),
  thr("thr.side.bottom.buggy.stack", "stack", [
    n.ctl("you", "triangle-lock", 1, "the legs are wrapped but not fully closed"),
    n.body("them", "base", ">=", 0.5, "he can drive his hips over your head"),
  ], 0.3),
  thr("thr.side.bottom.buggy.kimura", "isolate-arm", [
    n.body("you", "mobility", ">=", 0.25, "your arm is threaded under your own knee where his far hand can reach the wrist"),
  ], 0.2),
];
export const SIDE_OPTIONS = OPTIONS;
export const SIDE_THREATS = THREATS;
