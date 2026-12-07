/** Options and threats for the mount family from the top: square, high, S, technical, low, and the attack webs. */
import type { OptionSim, ThreatSim } from "../../types.ts";
import { dial as d, gain as g, lose as l, need as n, opt, thr } from "./helpers.ts";

const OPTIONS: OptionSim[] = [
  // ---------------------------------------------------------------- mount top: settled
  opt("opt.mount.top.settled.climb-high", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 2, "your knees are already pinching his ribs, so the climb has a base"),
      n.body("them", "mobility", "<=", 0.4, "his elbows are still inside, not framing your knees away"),
    ],
    effects: [g("you", "mount-base", 3), g("you", "arm-isolated", 1, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.technical", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 2, "you need the square mount base before posting a foot"),
      n.soft("you", "wrist-tie", 1, "his near arm is controlled, so it cannot catch the posted leg"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "head-control", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in", "knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.low-mount", "switch-base", {
    needs: [
      n.ctl("you", "mount-base", 2, "you are high enough on the ribs to slide the hips down"),
      n.body("them", "base", "<=", 0.4, "his hips are not already turned, so the low weight lands square"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "mobility", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.americana-entry", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 2, "your knees must hold the mount while a hand leaves the head"),
      n.body("them", "mobility", "<=", 0.3, "his far hand is flat beside his head and not sliding"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "figure-four", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.arm-triangle-entry", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 2, "the mount has to stay tight while the head drops to the trapped-arm side"),
      n.body("them", "square", "<=", 0.45, "his near arm is above his shoulder line or across his own neck"),
    ],
    effects: [g("you", "arm-isolated", 2, "near"), g("you", "head-control", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.kimura-grip", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 2, "your base has to survive the reach across his centre line"),
      n.soft("you", "wrist-tie", 1, "you already have a hand on his wrist, so the figure-four is close"),
      n.body("them", "square", "<=", 0.5, "his elbow is bent and close to his ribs, in kimura range"),
    ],
    effects: [g("you", "kimura-grip", 2, "far"), g("you", "arm-isolated", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.ezekiel", "finish", {
    needs: [
      n.ctl("you", "mount-base", 2, "the mount keeps his shoulders flat while the forearm slides under the chin"),
      n.ctl("you", "head-control", 2, "your head hand has to pull his head into the forearm, not push it away"),
    ],
    effects: [g("you", "guillotine-grip", 2), d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["hand-fight", "strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.settled.take-the-back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 2, "your hips must stay behind his as the shoulder turns"),
      n.body("them", "square", "<=", 0.35, "his near shoulder has started to turn away from the mat"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in", "stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.settled.gift-wrap", "gift-wrap", {
    needs: [
      n.ctl("you", "mount-base", 2, "the mount must hold while one hand leaves the head"),
      n.soft("them", "frame-hip", 1, "his near elbow is loose enough to be threaded behind his back"),
    ],
    effects: [g("you", "arm-isolated", 3, "near")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.settled.tighten", "pressure", {
    needs: [n.soft("you", "mount-base", 1, "the mount is already set; tightening only deepens it")],
    effects: [d("them", "fatigue", 0.02), d("you", "pressure", 0.02)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- mount top: gift wrap
  opt("opt.mount.top.gift-wrap.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his near wrist is threaded behind his back and cannot frame"),
      n.ctl("you", "head-control", 1, "his head is controlled so he cannot turn into the step-over"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.gift-wrap.back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the wrapped arm stops him hand-fighting the seatbelt"),
      n.body("them", "square", "<=", 0.3, "his shoulder is turning away under the wrapped arm"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.gift-wrap.kimura", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the wrapped arm must stay bent and pinned"),
      n.body("them", "square", "<=", 0.45, "his shoulder is flat enough for the rotation"),
    ],
    effects: [g("you", "kimura-grip", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm", "strip-grip"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- mount top: they frame
  opt("opt.mount.top.they-framing.pin-elbow-americana", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 1, "the mount keeps his hips still while your hands leave the head"),
      n.soft("them", "frame-hip", 1, "one framing hand is flat on the mat line, where it can be pinned"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "figure-four", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["bridge", "strip-grip"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.they-framing.arm-triangle-through-frame", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 1, "the mount holds the hips while your shoulder drives the frame across the neck"),
      n.soft("them", "frame-hip", 1, "his near forearm is on your chest, where it can be walked to his own neck"),
    ],
    effects: [g("you", "arm-isolated", 3, "near"), g("you", "head-control", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge", "strip-grip"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.they-framing.smount-from-push", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips are low enough to slide the knee under the pushing shoulder"),
      n.soft("them", "frame-hip", 1, "his push creates the space the S-mount needs"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "arm-isolated", 1, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.they-framing.armbar-posted-arm", "finish", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips stay low enough to trap the wrist without lifting off him"),
      n.soft("them", "frame-hip", 1, "one hand is posted straight on the mat or your chest"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "armbar-fulcrum", 1, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.they-framing.sit-tall", "posture-up", {
    needs: [n.soft("you", "mount-base", 1, "your knees are tight enough to sit up without sliding off")],
    effects: [d("you", "posture", 0.15), l("them", "frame-hip")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- mount top: they bridge
  opt("opt.mount.top.they-bridging.ride-base", "base-out", {
    needs: [n.soft("you", "mount-base", 1, "your base is still under you as the bridge rises")],
    effects: [g("you", "mount-base", 2), d("them", "fatigue", 0.02)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield", "bridge"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.mount.top.they-bridging.low-mount", "switch-base", {
    needs: [
      n.ctl("you", "mount-base", 1, "you are still on top of the bridge, not in front of it"),
      n.body("them", "base", ">=", 0.5, "his hips are lifting, so sliding down to the thighs is available"),
    ],
    effects: [g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.they-bridging.technical-mount", "step-mount", {
    needs: [
      n.soft("you", "mount-base", 1, "the bridge is turning him slightly, which opens the posted-foot base"),
      n.body("them", "square", "<=", 0.55, "he is turning off square as the bridge crests"),
    ],
    effects: [g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.they-bridging.posted-arm", "finish", {
    needs: [
      n.soft("you", "mount-base", 1, "you are balanced enough to reach for the posted arm"),
      n.body("them", "mobility", ">=", 0.3, "one arm is reaching out to stop the roll, straight and posted"),
    ],
    effects: [g("you", "arm-isolated", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.they-bridging.take-the-back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips are still behind his as the bridge dies"),
      n.body("them", "square", "<=", 0.4, "his shoulder turns as the bridge fails"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up", "turn-in"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- mount top: they turn away
  opt("opt.mount.top.they-turning.technical", "step-mount", {
    needs: [
      n.soft("you", "mount-base", 1, "your base is under you as the shoulder turns"),
      n.body("them", "square", "<=", 0.4, "his shoulder is turning but his hips have not followed"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "head-control", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.they-turning.back", "back-take", {
    needs: [
      n.body("them", "square", "<=", 0.3, "his shoulder has cleared your chest"),
      n.body("you", "mobility", ">=", 0.4, "your hips can slide behind his"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.they-turning.armbar", "finish", {
    needs: [
      n.ctl("you", "head-control", 1, "your head hand keeps him from completing the turn while you trap the arm"),
      n.body("them", "mobility", ">=", 0.3, "his far arm is reaching back for your leg, straight and away from his body"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "armbar-fulcrum", 1, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm", "turn-away"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.they-turning.remount", "step-mount", {
    needs: [
      n.body("them", "square", ">=", 0.25, "his hips have not turned past 45 degrees"),
      n.ctl("you", "mount-base", 1, "your knees are still in position to drive the shoulder back"),
    ],
    effects: [g("you", "mount-base", 3), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- high mount
  opt("opt.mount.high.top.settled.mounted-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "one arm is trapped between your legs and his neck"),
      n.ctl("you", "mount-base", 2, "your hips are high and the knee can clear his shoulder"),
      n.body("them", "square", "<=", 0.45, "his head is controlled and flat under the high hips"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "one wrist is loose above your knee line"),
      n.ctl("you", "mount-base", 2, "the high hips keep his shoulder pinned for the short step-over"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.settled.smount", "step-mount", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "one arm is isolated under a knee for the S-mount knee to slide under"),
      n.body("you", "base", ">=", 0.5, "you need the hips low to shift without giving the bridge"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "armbar-fulcrum", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.high.top.settled.americana", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his far wrist is flat beside his head and the elbow is inside your knee"),
      n.body("them", "mobility", "<=", 0.3, "the hand is not sliding out from under the knee"),
    ],
    effects: [g("you", "figure-four", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.settled.arm-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm is across his own neck"),
      n.ctl("you", "head-control", 2, "your head can slide to the trapped-arm side without losing the mount"),
    ],
    effects: [g("you", "head-control", 3), d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.settled.back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips are behind his as the shoulder turns"),
      n.body("them", "square", "<=", 0.35, "his near shoulder turns away under the knees"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.high.top.settled.tighten", "pressure", {
    needs: [n.soft("you", "mount-base", 1, "the knees are already deep enough to tighten")],
    effects: [d("them", "fatigue", 0.02)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.05,
  }),
  opt("opt.mount.high.top.arm-isolated.mounted-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the trapped arm is across his own neck and cannot hide"),
      n.ctl("you", "mount-base", 1, "the near leg can clear the trapped shoulder without lifting the hips"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.arm-isolated.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the arm is trapped under the knee, wrist above the line"),
      n.body("them", "mobility", "<=", 0.3, "his wrist is loose but not moving out of the knee pin"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.arm-isolated.arm-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the trapped forearm lies across his own neck"),
      n.ctl("you", "head-control", 1, "you can bring your head to the trapped-arm side"),
    ],
    effects: [g("you", "head-control", 3), d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["hide-arm", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.high.top.arm-isolated.back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "the trapped arm keeps his far shoulder from posting"),
      n.body("them", "square", "<=", 0.35, "his far shoulder is turning to relieve the pin"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- S-mount
  opt("opt.mount.smount.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his wrist is trapped at your sternum, thumb up"),
      n.ctl("you", "armbar-fulcrum", 1, "his elbow is on or below your hip line"),
      n.body("them", "mobility", "<=", 0.3, "his hips are pinned by the heel, so the sit-back is safe"),
    ],
    effects: [g("you", "armbar-fulcrum", 3, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm", "stack"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.smount.top.settled.mounted-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his trapped arm is across his own neck, inside the legs"),
      n.body("them", "mobility", "<=", 0.35, "his head is low enough for the near leg to clear the shoulder"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.smount.top.settled.americana", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his trapped wrist can be driven flat beside his head"),
      n.body("them", "mobility", "<=", 0.3, "the elbow stays bent under your knee"),
    ],
    effects: [g("you", "figure-four", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.smount.top.settled.back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "the trapped arm stops his near hand from fighting the seatbelt"),
      n.body("them", "square", "<=", 0.35, "his shoulder turns away from the trapped arm"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.smount.top.settled.tighten", "pressure", {
    needs: [n.soft("you", "arm-isolated", 1, "the arm is already trapped; the knee and heel are the position")],
    effects: [d("them", "fatigue", 0.02), g("you", "armbar-fulcrum", 1)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.05,
  }),
  opt("opt.mount.smount.top.settled.return", "step-mount", {
    needs: [n.soft("you", "arm-isolated", 1, "the arm is controlled enough to release without losing the pin")],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.mount.smount.top.arm-isolated.finish", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the wrist is trapped at your sternum, thumb up, and the elbow is on the hip line"),
      n.ctl("you", "armbar-fulcrum", 2, "the knee is under the shoulder, so the hips can finish"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["hide-arm", "stack"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.smount.top.arm-isolated.switch-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the arm is still inside the legs as he pulls it out"),
      n.body("them", "square", "<=", 0.45, "his head is still low and controlled"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.smount.top.arm-isolated.break-clasp", "strip-grip", {
    needs: [
      n.soft("you", "arm-isolated", 1, "the arm is trapped but he has clasped to stop the extension"),
      n.body("you", "base", ">=", 0.4, "you need base to change the angle without sitting up"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.smount.top.arm-isolated.back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "the trapped arm keeps his near shoulder from posting"),
      n.body("them", "square", "<=", 0.35, "his shoulder turns away from the trapped arm"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.smount.top.arm-isolated.return", "step-mount", {
    needs: [n.soft("you", "arm-isolated", 1, "the arm is in a defensive clasp that the S-mount cannot finish")],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),

  // ---------------------------------------------------------------- technical mount
  opt("opt.mount.technical.top.settled.back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 1, "the posted foot gives you a base behind his hips"),
      n.ctl("you", "head-control", 1, "your far hand on the head keeps the shoulder turning"),
      n.body("them", "square", "<=", 0.45, "his near shoulder has turned away from the mat"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in", "stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.technical.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "head-control", 1, "his head is controlled on the far side while the leg steps"),
      n.body("them", "mobility", "<=", 0.35, "his near wrist is loose above your knee and not retracting"),
    ],
    effects: [g("you", "arm-isolated", 2, "near"), g("you", "armbar-fulcrum", 1, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm", "turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.technical.top.settled.mounted-triangle", "finish", {
    needs: [
      n.ctl("you", "head-control", 2, "his head is low and controlled under the technical knee"),
      n.soft("you", "underhook", 1, "your near arm keeps his shoulder from turning into the leg"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.technical.top.settled.kimura", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 1, "the posted foot keeps your hips behind his while you reach"),
      n.ctl("you", "underhook", 1, "your near arm is under his armpit, close to the bent elbow"),
    ],
    effects: [g("you", "kimura-grip", 2, "near")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.technical.top.settled.tighten", "pressure", {
    needs: [n.soft("you", "mount-base", 1, "the base is set; the corrections are small")],
    effects: [d("them", "fatigue", 0.02)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.05,
  }),
  opt("opt.mount.technical.top.settled.return", "step-mount", {
    needs: [n.soft("you", "mount-base", 1, "the posted foot can come back without losing the knee")],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.mount.technical.top.they-turn-away.back", "back-take", {
    needs: [
      n.ctl("you", "head-control", 1, "your far hand on the head keeps the shoulder turning through"),
      n.body("them", "square", "<=", 0.25, "his back is already turning to you"),
    ],
    effects: [g("you", "seatbelt", 2), g("you", "back-hooks", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.technical.top.they-turn-away.ride", "turtle-ride", {
    needs: [n.soft("you", "mount-base", 1, "your hips are low enough to follow him to turtle")],
    effects: [g("you", "turtle-ride", 2), g("you", "seatbelt", 1)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["stand-up"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.technical.top.they-turn-away.remount", "step-mount", {
    needs: [
      n.body("them", "square", ">=", 0.2, "his hips have not passed your knee line"),
      n.ctl("you", "mount-base", 1, "your knee is still beside his shoulder for the pull-back"),
    ],
    effects: [g("you", "mount-base", 3), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- low mount
  opt("opt.mount.low.top.settled.climb-high", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 1, "your low weight is on his thighs, keeping the hips quiet"),
      n.body("them", "mobility", "<=", 0.3, "his elbows are not framing your knees away"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.low.top.settled.technical", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 1, "the low hips are already behind his"),
      n.body("them", "mobility", "<=", 0.35, "his hips are pinned enough to post a foot safely"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "head-control", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.low.top.settled.americana", "finish", {
    needs: [
      n.ctl("you", "mount-base", 1, "the low hips keep him from sitting up while the hands work"),
      n.body("them", "mobility", "<=", 0.25, "his far hand is flat and not moving"),
    ],
    effects: [g("you", "arm-isolated", 2, "far"), g("you", "figure-four", 1, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.low.top.settled.kimura-grip", "isolate-arm", {
    needs: [
      n.ctl("you", "mount-base", 1, "the low hips stop him bridging while you reach"),
      n.soft("you", "wrist-tie", 1, "you have a hand on his wrist already"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "base", -0.05)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.low.top.settled.back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips are already behind his"),
      n.body("them", "square", "<=", 0.4, "his shoulder turns away from the low weight"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.low.top.settled.leg-ride", "switch-base", {
    needs: [n.body("you", "base", ">=", 0.5, "your base must be wide enough to hook the legs inside")],
    effects: [g("you", "mount-base", 2), d("them", "mobility", -0.1)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["reguard"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.mount.low.top.they-turn.climb-high", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 1, "the low weight still holds his hips as the shoulders turn"),
      n.body("them", "square", "<=", 0.35, "his turn leaves the armpits open for the climbing knees"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.low.top.they-turn.technical", "step-mount", {
    needs: [
      n.ctl("you", "mount-base", 1, "you are still on top of the turn, not beside it"),
      n.body("them", "square", "<=", 0.4, "his shoulder turn is shallow enough to post against"),
    ],
    effects: [g("you", "mount-base", 2), g("you", "head-control", 1)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.low.top.they-turn.back", "back-take", {
    needs: [
      n.ctl("you", "mount-base", 1, "your hips are already behind his"),
      n.body("them", "square", "<=", 0.3, "his shoulder clears your chest as he turns"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.low.top.they-turn.re-pin", "pressure", {
    needs: [
      n.body("them", "square", ">=", 0.2, "the turn has not passed 45 degrees"),
      n.ctl("you", "mount-base", 1, "you still have weight on his thighs"),
    ],
    effects: [g("you", "mount-base", 3), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 1,
    effort: 0.15,
  }),

  // ---------------------------------------------------------------- americana set
  opt("opt.mount.top.americana-set.finish", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his wrist is pinned to the mat and the elbow is bent in the figure-four"),
      n.ctl("you", "figure-four", 2, "your hands are connected under the elbow"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.americana-set.kimura", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the wrist is still trapped and the elbow bent"),
      n.body("them", "mobility", ">=", 0.2, "his hand is coming off the mat, which is the kimura cue"),
    ],
    effects: [g("you", "kimura-grip", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm", "strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.americana-set.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the wrist must stay trapped while the elbow lifts"),
      n.body("them", "mobility", ">=", 0.25, "his elbow is coming off the mat, which is the armbar cue"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.americana-set.reset", "reset", {
    needs: [n.soft("you", "figure-four", 1, "the grip is slipping and no longer worth holding")],
    effects: [l("you", "figure-four"), g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- arm triangle set (mount)
  opt("opt.mount.top.arm-triangle-set.finish", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his near arm is trapped across his own neck"),
      n.ctl("you", "head-control", 3, "your head is on the trapped-arm side and the hands are locked"),
      n.body("them", "base", "<=", 0.3, "his bridge cannot lift your chest off the shoulder"),
    ],
    effects: [d("them", "fatigue", 0.18)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge", "turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.arm-triangle-set.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the trapped arm is still isolated as it straightens"),
      n.body("them", "mobility", ">=", 0.25, "he straightens the arm to relieve the neck"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.arm-triangle-set.back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "the trapped arm keeps his near shoulder from posting"),
      n.body("them", "square", "<=", 0.3, "his shoulder turns away from the choke"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.arm-triangle-set.relock", "isolate-arm", {
    needs: [n.soft("you", "arm-isolated", 1, "the arm is across the neck but the grip is shallow")],
    effects: [g("you", "arm-isolated", 3), g("you", "head-control", 3)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.mount.top.arm-triangle-set.side-reset", "side-control", {
    needs: [n.soft("you", "arm-isolated", 1, "the arm is trapped but the choke is not closing")],
    effects: [g("you", "crossface", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),

  // ---------------------------------------------------------------- mount kimura
  opt("opt.mount.top.kimura-grip.finish", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 3, "the figure-four is locked on the wrist"),
      n.ctl("you", "arm-isolated", 2, "his elbow is pinned at his ribs so the shoulder can rotate"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["hide-arm", "straighten-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-grip.armbar", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist stays in the figure-four as the elbow extends"),
      n.body("them", "mobility", ">=", 0.25, "his elbow lifts, which is the armbar cue"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-grip.americana", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the figure-four can be reversed onto the same elbow"),
      n.body("them", "mobility", ">=", 0.2, "he turns the wrist flat to relieve the kimura"),
    ],
    effects: [g("you", "figure-four", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-grip.back", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 1, "the grip turns his shoulders and stops the near hand from posting"),
      n.body("them", "square", "<=", 0.35, "his far shoulder turns away from the grip"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.kimura-grip.reset", "reset", {
    needs: [n.soft("you", "kimura-grip", 1, "the grip is dead and the elbow is free")],
    effects: [l("you", "kimura-grip"), g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["bridge"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.mount.top.kimura-bent.break-clasp", "strip-grip", {
    needs: [
      n.soft("you", "kimura-grip", 1, "the grip is on the wrist but his hands are clasped"),
      n.ctl("you", "arm-isolated", 1, "his elbow is still pinned while you change the angle"),
    ],
    effects: [g("you", "arm-isolated", 3, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.top.kimura-bent.americana", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the figure-four is still on the clasped hands"),
      n.ctl("you", "arm-isolated", 3, "the clasped elbow is pinned below your knee line"),
    ],
    effects: [g("you", "figure-four", 2, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-bent.armbar", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist stays in the figure-four as the clasp lifts"),
      n.body("them", "mobility", ">=", 0.25, "his clasped elbow comes off the ribs"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-bent.back", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 1, "the grip keeps the far arm trapped as he turns"),
      n.body("them", "square", "<=", 0.35, "his clasped hands turn him to one side"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.top.kimura-straight.armbar", "finish", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist is still trapped as the arm straightens"),
      n.ctl("you", "arm-isolated", 3, "his elbow is isolated above your hip line"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.top.kimura-straight.rebend", "isolate-arm", {
    needs: [
      n.ctl("you", "kimura-grip", 2, "the wrist must still be controlled for the re-bend"),
      n.body("them", "mobility", "<=", 0.4, "his elbow is still below your shoulder line"),
    ],
    effects: [g("you", "arm-isolated", 3, "far"), g("you", "kimura-grip", 3, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["straighten-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.mount.top.kimura-straight.back", "back-take", {
    needs: [
      n.ctl("you", "kimura-grip", 1, "the grip turns the shoulder while the arm is straight"),
      n.body("them", "square", "<=", 0.3, "he rolls the shoulder away from the straight arm"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
];

const THREATS: ThreatSim[] = [
  thr("thr.mount.top.settled.upa", "bridge", [
    n.soft("you", "mount-base", 1, "your base is high enough for him to trap an arm and a foot"),
    n.body("them", "base", ">=", 0.3, "his feet are planted close enough to load the roll"),
  ], 0.3),
  thr("thr.mount.top.settled.knee-in", "knee-shield", [
    n.soft("you", "mount-base", 1, "your knees are not deep enough to stop the near knee sliding in"),
    n.body("them", "mobility", ">=", 0.4, "his hip is turning toward the knee line"),
  ], 0.25),
  thr("thr.mount.top.settled.turtle", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his far shoulder is dropping to the mat"),
    n.body("them", "mobility", ">=", 0.3, "his knees can come under his hips"),
  ], 0.2),
  thr("thr.mount.top.they-framing.elbow-knee", "elbow-knee", [
    n.ctl("them", "frame-hip", 2, "both hands are framing your hips, holding the space"),
    n.body("them", "mobility", ">=", 0.4, "his hip can turn toward the framed side"),
  ], 0.25),
  thr("thr.mount.top.they-framing.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted under his hips"),
    n.soft("you", "mount-base", 1, "your weight is high enough on his chest for the bridge to unseat you"),
  ], 0.25),
  thr("thr.mount.top.they-bridging.trap-roll", "bridge", [
    n.body("them", "base", ">=", 0.6, "both feet are planted and the bridge is loaded"),
    n.soft("you", "mount-base", 1, "your base is narrow enough to be rolled over"),
  ], 0.3),
  thr("thr.mount.top.they-bridging.turtle", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his far shoulder drops as the bridge falls"),
    n.body("them", "mobility", ">=", 0.3, "both knees can come under him"),
  ], 0.2),
  thr("thr.mount.top.they-turning.turtle", "turn-away", [
    n.body("them", "square", "<=", 0.2, "his back is turning to you"),
    n.ctl("them", "inside-position", 1, "his elbows are tucking under him as he turns"),
  ], 0.2),
  thr("thr.mount.top.they-turning.come-up", "stand-up", [
    n.body("them", "base", ">=", 0.4, "one hand has your ankle and his hips can rise"),
    n.soft("you", "mount-base", 1, "your weight is forward enough for him to come up under it"),
  ], 0.25),
  thr("thr.mount.high.top.settled.elbow-in", "knee-shield", [
    n.body("them", "mobility", ">=", 0.2, "one elbow can turn and slide up your inner thigh"),
    n.soft("you", "mount-base", 1, "the knee is not deep enough in the armpit to stop it"),
  ], 0.2),
  thr("thr.mount.high.top.settled.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted under your high hips"),
    n.body("them", "mobility", ">=", 0.3, "his hips can lift into the space under you"),
  ], 0.25),
  thr("thr.mount.high.top.arm-isolated.pull-arm", "strip-grip", [
    n.ctl("you", "arm-isolated", 2, "the arm is trapped but the knee pin is not deep"),
    n.body("them", "mobility", ">=", 0.2, "his elbow can turn down your inner thigh"),
  ], 0.2),
  thr("thr.mount.smount.top.settled.turn-in", "turn-in", [
    n.body("them", "square", ">=", 0.35, "his near shoulder is turning toward your knee"),
    n.soft("you", "arm-isolated", 1, "the trapped arm is not tight enough to stop the turn"),
  ], 0.2),
  thr("thr.mount.smount.top.settled.free-arm", "strip-grip", [
    n.ctl("you", "arm-isolated", 2, "the arm is trapped but the wrist is not pinned"),
    n.body("them", "mobility", ">=", 0.2, "his elbow can slide down your inner thigh"),
  ], 0.2),
  thr("thr.mount.smount.top.arm-isolated.clasp", "hide-arm", [
    n.ctl("you", "arm-isolated", 2, "the arm is trapped but he can still reach his own hand"),
    n.body("them", "mobility", ">=", 0.2, "his free hand can lock the fingers"),
  ], 0.15),
  thr("thr.mount.smount.top.arm-isolated.stack", "stack", [
    n.body("them", "base", ">=", 0.4, "his free hand can post and his torso can rise"),
    n.soft("you", "mount-base", 1, "your hips are high enough for him to sit up under"),
  ], 0.2),
  thr("thr.mount.technical.top.settled.turn-in", "reguard", [
    n.body("them", "square", ">=", 0.4, "his near shoulder turns under your knee"),
    n.soft("you", "mount-base", 1, "your posted foot is far enough back to be a lever"),
  ], 0.2),
  thr("thr.mount.technical.top.settled.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted toward the posted foot"),
    n.body("them", "mobility", ">=", 0.3, "his hips can lift under the base"),
  ], 0.25),
  thr("thr.mount.technical.top.they-turn-away.stand", "stand-up", [
    n.body("them", "base", ">=", 0.4, "one foot plants and his hips rise"),
    n.soft("you", "mount-base", 1, "your weight is on the knee, not behind his hips"),
  ], 0.25),
  thr("thr.mount.technical.top.they-turn-away.grab-leg", "turn-in", [
    n.soft("you", "mount-base", 1, "your posted leg is within reach"),
    n.body("them", "mobility", ">=", 0.3, "his near hand can lock on your ankle"),
  ], 0.2),
  thr("thr.mount.low.top.settled.upa", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted close to his hips"),
    n.soft("you", "mount-base", 1, "the low weight is on his thighs, where the roll can lift it"),
  ], 0.25),
  thr("thr.mount.low.top.settled.knee-in", "knee-shield", [
    n.body("them", "mobility", ">=", 0.3, "his near knee is turning toward your hip line"),
    n.soft("you", "mount-base", 1, "your knees are wide and not pinching the leg"),
  ], 0.2),
  thr("thr.mount.low.top.settled.turtle", "turn-away", [
    n.body("them", "square", "<=", 0.2, "his far shoulder drops and the knees come under"),
    n.body("them", "mobility", ">=", 0.25, "his hips can turn under the low weight"),
  ], 0.2),
  thr("thr.mount.low.top.settled.turn", "turn-in", [
    n.body("them", "square", "<=", 0.2, "his near shoulder turns under your hips"),
    n.body("them", "mobility", ">=", 0.3, "his near knee starts toward your thigh"),
  ], 0.2),
  thr("thr.mount.low.top.they-turn.knee-in", "knee-shield", [
    n.body("them", "mobility", ">=", 0.3, "the near knee is crossing your thigh"),
    n.soft("you", "mount-base", 1, "the low hips are not pinching the knee out"),
  ], 0.2),
  thr("thr.mount.low.top.they-turn.roll", "bridge", [
    n.body("them", "base", ">=", 0.5, "one arm traps yours and the same-side foot plants high"),
    n.soft("you", "mount-base", 1, "your weight is low enough for the roll to catch"),
  ], 0.25),
  thr("thr.mount.top.americana-set.free-wrist", "strip-grip", [
    n.ctl("you", "arm-isolated", 2, "the wrist pin is shallow"),
    n.body("them", "mobility", ">=", 0.2, "his hand can turn inside your palm"),
  ], 0.2),
  thr("thr.mount.top.americana-set.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "both feet are planted and the hips are loaded"),
    n.soft("you", "figure-four", 1, "your weight is forward on the hands, not through the hips"),
  ], 0.25),
  thr("thr.mount.top.arm-triangle-set.bridge", "bridge", [
    n.body("them", "base", ">=", 0.3, "his feet are still planted under the choke"),
    n.soft("you", "arm-isolated", 2, "the trapped arm is loose enough that the bridge turns you"),
  ], 0.25),
  thr("thr.mount.top.arm-triangle-set.half", "reguard", [
    n.body("them", "mobility", ">=", 0.4, "his near knee can slide across your shin"),
    n.soft("you", "mount-base", 1, "your hips are high enough for the knee to come through"),
  ], 0.2),
  thr("thr.mount.top.kimura-grip.clasp", "hide-arm", [
    n.ctl("you", "kimura-grip", 2, "your figure-four is on but his free hand can reach the trapped hand"),
    n.body("them", "mobility", ">=", 0.2, "his hands can lock together"),
  ], 0.15),
  thr("thr.mount.top.kimura-grip.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted under your hips"),
    n.soft("you", "mount-base", 1, "your weight has shifted toward the grip"),
  ], 0.25),
  thr("thr.mount.top.kimura-bent.straighten", "straighten-arm", [
    n.ctl("you", "kimura-grip", 2, "the grip is on the wrist but the elbow can still push away"),
    n.body("them", "mobility", ">=", 0.2, "his elbow can slide away from the ribs"),
  ], 0.2),
  thr("thr.mount.top.kimura-bent.turn", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his near shoulder rotates toward the mat"),
    n.soft("you", "arm-isolated", 2, "the trapped arm is loose enough to let him turn"),
  ], 0.2),
  thr("thr.mount.top.kimura-straight.pull-out", "strip-grip", [
    n.ctl("you", "kimura-grip", 1, "the figure-four is shallow on the straight arm"),
    n.body("them", "mobility", ">=", 0.25, "his elbow can bend and the wrist can turn out"),
  ], 0.2),
  thr("thr.mount.top.kimura-straight.roll", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his shoulder turns away from the straight arm"),
    n.body("them", "base", ">=", 0.4, "his hips can come off the mat with the turn"),
  ], 0.2),
];

export const MOUNTTOP_OPTIONS = OPTIONS;
export const MOUNTTOP_THREATS = THREATS;
