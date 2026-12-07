/** Options and threats for the scarf-hold family: kesa, ushiro kesa and kuzure kesa. */
import type { OptionSim, ThreatSim } from "../../types.ts";
import { dial as d, gain as g, lose as l, need as n, opt, thr } from "./helpers.ts";

const OPTIONS: OptionSim[] = [
  // ---------------------------------------------------------------- kesa top: settled
  opt("opt.kesa.top.settled.kimura", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm is clamped under your armpit, so the wrist is already trapped"),
      n.soft("you", "head-control", 1, "your head control keeps his shoulder flat while you change grips"),
    ],
    effects: [g("you", "kimura-grip", 3, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["straighten-arm", "turn-away", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must be trapped against your ribs to step over it"),
      n.body("them", "mobility", "<=", 0.4, "his hips must be pinned enough that the step-over is safe"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in", "hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.settled.kata-gatame", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his arm must be pressed against his own neck, not outside it"),
      n.ctl("you", "head-control", 2, "your arm around his head is what closes the other side of the choke"),
    ],
    effects: [g("you", "head-control", 3), d("them", "fatigue", 0.1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge", "pummel-underhook"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.settled.waki", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his wrist and half-straight arm must be seated in your armpit"),
      n.body("them", "mobility", "<=", 0.4, "his hips are pinned, so the chest can roll over the arm"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["bridge", "straighten-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.settled.to-ushiro", "switch-kesa", {
    needs: [
      n.soft("you", "arm-isolated", 1, "the near arm must stay clamped as you turn your back to his feet"),
      n.body("you", "base", ">=", 0.5, "you need a base before the hips leave the shoulder"),
    ],
    effects: [g("you", "underhook", 2, "near"), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kesa.top.settled.to-kuzure", "switch-kesa", {
    needs: [
      n.ctl("you", "underhook", 2, "your near arm is already under his near arm; thread it to the far armpit"),
      n.ctl("you", "arm-isolated", 1, "the clamp on his near arm must not be lost before the far underhook lands"),
    ],
    effects: [g("you", "underhook", 3, "far"), g("you", "arm-isolated", 1, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kesa.top.settled.to-mount", "step-mount", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must stay trapped through the leg swing"),
      n.body("them", "base", "<=", 0.4, "his hips are pinned, so they cannot load the upa under the step"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield", "bridge"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kesa.top.settled.to-side", "side-control", {
    needs: [n.soft("you", "head-control", 1, "the head grip has to survive the release of the scarf hold")],
    effects: [g("you", "crossface", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),

  // ---------------------------------------------------------------- kesa top: arm trapped
  opt("opt.kesa.top.arm-trapped.kata-gatame", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his arm is folded against his own head under your armpit"),
      n.ctl("you", "head-control", 3, "your arm around the head must close behind his neck"),
    ],
    effects: [d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge", "strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.arm-trapped.ude-garami", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his near elbow is folded and pinned, so the shoulder is the only joint left"),
      n.body("them", "square", "<=", 0.4, "his shoulder must stay flat through the rotation"),
    ],
    effects: [g("you", "kimura-grip", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["straighten-arm", "bridge"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.arm-trapped.drop-armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "the arm is trapped; it must also straighten for the armbar"),
      n.body("them", "mobility", ">=", 0.25, "he is extending the arm to relieve the neck pressure"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- kesa top: bridging
  opt("opt.kesa.top.they-bridging.ride-and-base", "switch-base", {
    needs: [n.body("you", "base", ">=", 0.4, "your base has to widen under the bridge instead of rising with it")],
    effects: [g("you", "chest-pressure", 2), d("them", "fatigue", 0.02)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.kesa.top.they-bridging.kata-from-bridge", "finish", {
    needs: [
      n.ctl("you", "head-control", 2, "his head is driving into your shoulder, which is the choke angle"),
      n.ctl("you", "arm-isolated", 2, "his arm has to be against his own head for the shoulder to close the neck"),
    ],
    effects: [g("you", "arm-isolated", 3, "near"), d("them", "fatigue", 0.1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.they-bridging.to-mount-on-bridge", "step-mount", {
    needs: [
      n.body("them", "base", ">=", 0.5, "his hips are in the air, so they cannot carry his weight"),
      n.body("you", "base", ">=", 0.5, "you need a posted foot before the leg swings over"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.15)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- kesa top: neck frame
  opt("opt.kesa.top.they-framing-neck.armbar", "finish", {
    needs: [
      n.soft("them", "frame-neck", 1, "his framing elbow is straight past your shoulder line, where the armbar lives"),
      n.ctl("you", "arm-isolated", 2, "the near arm is still clamped, so he cannot turn into the step-over"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in", "strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.top.they-framing-neck.drop-head", "pressure", {
    needs: [n.soft("you", "head-control", 1, "your head must be high enough to drop below the frame")],
    effects: [g("you", "chest-pressure", 2), l("them", "frame-neck")],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["frame-neck"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.kesa.top.they-framing-neck.kata", "finish", {
    needs: [
      n.ctl("you", "head-control", 2, "your head control closes behind the neck on the frame side"),
      n.soft("them", "frame-neck", 1, "his framing elbow must cross his own neck for the choke"),
    ],
    effects: [g("you", "arm-isolated", 3, "far")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- kesa top: they turn in
  opt("opt.kesa.top.they-turning-in.mount", "step-mount", {
    needs: [
      n.soft("them", "knee-shield", 1, "his knee has not crossed your hip yet"),
      n.soft("you", "arm-isolated", 1, "the trapped arm keeps him from squaring his shoulders against the step"),
    ],
    effects: [g("you", "mount-base", 3)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kesa.top.they-turning-in.to-side", "side-control", {
    needs: [n.soft("you", "head-control", 1, "the head grip has to survive the re-set")],
    effects: [g("you", "crossface", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.15,
  }),
  opt("opt.kesa.top.they-turning-in.armbar-turn", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must still be trapped as he turns in"),
      n.body("them", "square", ">=", 0.5, "his chest is turning toward you, which extends the near arm"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- kesa top: they turn away
  opt("opt.kesa.top.they-turning-away.ushiro", "switch-kesa", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must stay clamped through the spin"),
      n.body("you", "base", ">=", 0.5, "you need a base to pivot around his shoulder"),
    ],
    effects: [g("you", "chest-pressure", 2), g("you", "underhook", 1, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kesa.top.they-turning-away.take-back", "back-take", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the trapped arm keeps him from hand-fighting the seatbelt"),
      n.body("them", "square", "<=", 0.25, "his near shoulder is already rotating to the mat"),
    ],
    effects: [g("you", "seatbelt", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kesa.top.they-turning-away.kimura-turn", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his near wrist is bent behind his back as he turns"),
      n.ctl("you", "arm-isolated", 2, "his near wrist is bent behind his back as he turns"),
    ],
    effects: [d("them", "fatigue", 0.12)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["stand-up"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- ushiro kesa top
  opt("opt.ushiro-kesa.top.settled.reverse-triangle", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must be beside his head for the leg to close the shoulder in"),
      n.soft("you", "underhook", 1, "the near-arm hook keeps him from turning his head out during the swing"),
    ],
    effects: [g("you", "triangle-lock", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["turn-in"],
    beats: 2,
    effort: 0.35,
  }),
  opt("opt.ushiro-kesa.top.settled.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his far arm has to be extended toward you, away from his chest"),
      n.body("them", "mobility", ">=", 0.3, "his hips must be free enough to turn for the spin to matter"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "far")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["reguard"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ushiro-kesa.top.settled.to-technical", "step-mount", {
    needs: [n.body("them", "square", "<=", 0.4, "his shoulders are flat enough to receive the posted knee")],
    effects: [g("you", "mount-base", 2)],
    failEffects: [d("you", "base", -0.1)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.ushiro-kesa.top.settled.back-to-kesa", "switch-kesa", {
    needs: [n.soft("you", "underhook", 1, "the near-arm hook must survive the turn back to the head")],
    effects: [g("you", "head-control", 2), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["knee-shield"],
    beats: 2,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- ushiro kesa: triangle set
  opt("opt.ushiro-kesa.top.reverse-triangle-set.lock", "finish", {
    needs: [
      n.ctl("you", "triangle-lock", 2, "the leg is over the head and arm but the ankle is not locked yet"),
      n.ctl("you", "arm-isolated", 2, "his trapped arm is what closes the choke across the neck"),
    ],
    effects: [g("you", "triangle-lock", 3, "near"), d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["turn-away"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ushiro-kesa.top.reverse-triangle-set.to-armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his near arm must be isolated inside the leg"),
      n.body("them", "mobility", "<=", 0.4, "his head is still controlled, so the switch does not give the neck back"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["turn-in"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ushiro-kesa.top.reverse-triangle-set.reset", "reset", {
    needs: [
      n.soft("you", "triangle-lock", 1, "the triangle is loose enough that keeping it is worse than resetting"),
      n.ctl("you", "chest-pressure", 1, "your chest must stay on his shoulder while the leg comes off"),
    ],
    effects: [l("you", "triangle-lock"), g("you", "chest-pressure", 2)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["turn-away"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- kuzure kesa top
  opt("opt.kuzure-kesa.top.settled.pin-arm", "isolate-arm", {
    needs: [
      n.ctl("you", "arm-isolated", 1, "his near wrist is under your free hand, not yet a full grip"),
      n.ctl("you", "near-hip-block", 2, "the knee block keeps his hips from turning as the hand works"),
    ],
    effects: [g("you", "arm-isolated", 2, "near"), g("you", "figure-four", 1, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip", "bridge"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.kuzure-kesa.top.settled.kata-gatame", "finish", {
    needs: [
      n.soft("you", "arm-isolated", 1, "his near arm is close enough to his own head to be driven across the neck"),
      n.ctl("you", "chest-pressure", 2, "your chest must keep his shoulder flat as the head comes down"),
    ],
    effects: [g("you", "head-control", 3), g("you", "arm-isolated", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["bridge", "pummel-underhook"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kuzure-kesa.top.settled.walk-ns", "north-south", {
    needs: [
      n.ctl("you", "near-hip-block", 2, "the knee block must hold his hips while your feet walk"),
      n.soft("you", "underhook", 1, "the far underhook keeps his shoulder from turning under you"),
    ],
    effects: [g("you", "chest-pressure", 3)],
    failEffects: [d("you", "base", -0.05)],
    counters: ["shrimp"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kuzure-kesa.top.settled.re-clamp", "switch-kesa", {
    needs: [n.soft("you", "underhook", 1, "the far underhook can be traded back for the near-arm clamp")],
    effects: [g("you", "head-control", 3), g("you", "arm-isolated", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["bridge"],
    beats: 2,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- kuzure kesa: arm isolated
  opt("opt.kuzure-kesa.top.arm-isolated.americana", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 3, "his wrist is pinned to the mat and his elbow is loaded in the figure-four"),
      n.ctl("you", "figure-four", 2, "your hands must be connected under the elbow before the drag"),
    ],
    effects: [d("them", "fatigue", 0.15)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kuzure-kesa.top.arm-isolated.kimura", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "his wrist must still be controlled as it lifts off the mat"),
      n.body("them", "mobility", ">=", 0.25, "he is lifting the hand, which turns the americana into the kimura"),
    ],
    effects: [g("you", "kimura-grip", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip", "hide-arm"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kuzure-kesa.top.arm-isolated.armbar", "finish", {
    needs: [
      n.ctl("you", "arm-isolated", 2, "the wrist must stay controlled while the elbow lifts"),
      n.body("them", "mobility", ">=", 0.3, "his elbow is rising off the mat, which is the armbar cue"),
    ],
    effects: [g("you", "armbar-fulcrum", 2, "near")],
    failEffects: [d("you", "base", -0.1)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- kuzure kesa: head pushed
  opt("opt.kuzure-kesa.top.head-pushed.finish", "finish", {
    needs: [
      n.soft("them", "frame-neck", 1, "his pushing arm is crossing his own neck, which makes the choke"),
      n.ctl("you", "chest-pressure", 2, "your chest keeps his shoulder flat while the head drops"),
    ],
    effects: [g("you", "head-control", 3), g("you", "arm-isolated", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kuzure-kesa.top.head-pushed.americana", "finish", {
    needs: [
      n.soft("you", "arm-isolated", 1, "the pushing wrist is on your face, where it can be pinned"),
      n.ctl("you", "chest-pressure", 2, "his shoulder must stay flat for the shoulder rotation"),
    ],
    effects: [g("you", "figure-four", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kuzure-kesa.top.head-pushed.kimura", "finish", {
    needs: [
      n.soft("them", "frame-neck", 1, "his pushing elbow is bent beside your chest, in kimura range"),
      n.soft("you", "arm-isolated", 1, "his wrist is within reach before he retracts it"),
    ],
    effects: [g("you", "kimura-grip", 2, "near")],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["strip-grip"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- kesa bottom: trapped
  opt("opt.kesa.bottom.trapped.free-head", "shrug-out", {
    needs: [n.body("you", "mobility", ">=", 0.15, "you need a little neck and shoulder movement to back your head out")],
    effects: [l("them", "head-control"), g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure", "finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kesa.bottom.trapped.bridge-turn", "bridge", {
    needs: [
      n.body("you", "base", ">=", 0.2, "your feet must be flat and close enough to bridge"),
      n.body("you", "mobility", ">=", 0.2, "your hips must be free to turn after the bridge"),
    ],
    effects: [d("you", "square", 0.2), l("them", "head-control")],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.kesa.bottom.trapped.hip-frame", "frame-hip", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips need room to move away from the pin"),
      n.soft("them", "head-control", 1, "his head grip is not locked, so he cannot follow your hips at once"),
    ],
    effects: [g("you", "frame-hip", 2)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.kesa.bottom.trapped.protect-arm", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.1, "the trapped arm still has to be able to turn its elbow in")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish", "strip-grip"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- kesa bottom: arm free
  opt("opt.kesa.bottom.far-arm-free.shrimp-guard", "shrimp", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame on his hip is the fulcrum for the shrimp"),
      n.body("you", "mobility", ">=", 0.3, "your hips must be free to move away from the pin"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.kesa.bottom.far-arm-free.bridge-to-knees", "turn-away", {
    needs: [
      n.body("you", "mobility", ">=", 0.3, "your hips must turn under you after the bridge"),
      n.soft("them", "head-control", 1, "his head control is loose enough to let you turn"),
    ],
    effects: [d("you", "square", 0.2), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kesa.bottom.far-arm-free.butterfly", "sit-up", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame holds his hips off while you sit up"),
      n.body("you", "mobility", ">=", 0.4, "your hips must be free enough to sit up onto a hook"),
    ],
    effects: [g("you", "butterfly-hook", 2, "near"), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- kesa bottom: head-arm clamped
  opt("opt.kesa.bottom.head-arm-clamped.elbow-out-bridge", "shrug-out", {
    needs: [
      n.body("you", "mobility", ">=", 0.15, "the trapped elbow must still be able to turn toward your ribs"),
      n.body("you", "base", ">=", 0.15, "your feet must be flat enough to add the bridge"),
    ],
    effects: [l("them", "arm-isolated"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["finish"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.kesa.bottom.head-arm-clamped.grip-and-turn-in", "turn-in", {
    needs: [
      n.body("you", "mobility", ">=", 0.15, "your hips must be free to turn your chest into him"),
      n.soft("them", "head-control", 1, "his head grip is not locked, so the turn can open it"),
    ],
    effects: [g("you", "frame-neck", 2)], 
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kesa.bottom.head-arm-clamped.peel-wrist", "two-on-one", {
    needs: [
      n.soft("them", "kimura-grip", 1, "his hands are not fully locked on the choke yet"),
      n.body("you", "mobility", ">=", 0.15, "your free hand must reach the choking wrist"),
    ],
    effects: [l("them", "kimura-grip"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),

  // ---------------------------------------------------------------- ushiro kesa bottom
  opt("opt.ushiro-kesa.bottom.trapped.bridge-turtle", "bridge", {
    needs: [
      n.body("you", "base", ">=", 0.2, "your feet must be flat under you to bridge"),
      n.body("you", "mobility", ">=", 0.25, "your hips must be free to turn out"),
    ],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.ushiro-kesa.bottom.trapped.shrimp-open", "shrimp", {
    needs: [
      n.soft("you", "frame-hip", 1, "your free hand on his hip gives the shrimp a push point"),
      n.body("you", "mobility", ">=", 0.3, "your hips must move toward the far side"),
    ],
    effects: [g("you", "foot-on-hip", 1), l("them", "underhook")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.ushiro-kesa.bottom.trapped.protect-arms", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.1, "your elbows must be able to tuck to your ribs")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- kuzure kesa bottom
  opt("opt.kuzure-kesa.bottom.trapped.slide-out", "shrimp", {
    needs: [
      n.soft("them", "near-hip-block", 1, "his knee block is light enough to slide the hips under"),
      n.body("you", "mobility", ">=", 0.3, "your hips must be free to move before the free hand finds your arm"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.kuzure-kesa.bottom.trapped.pull-arm-in", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your near elbow must turn in before his free hand finds the wrist")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish", "strip-grip"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.kuzure-kesa.bottom.trapped.bridge-underhook", "bridge", {
    needs: [
      n.body("you", "base", ">=", 0.2, "your feet must be planted to bridge"),
      n.body("them", "base", "<=", 0.7, "his weight must be on the underhook side, not a wide base"),
    ],
    effects: [g("you", "underhook", 2, "near"), d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.3,
  }),
];

const THREATS: ThreatSim[] = [
  // kesa top: settled
  thr("thr.kesa.top.settled.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted close enough to load a real bridge"),
    n.body("them", "mobility", ">=", 0.4, "his hips can still lift under the scarf hold"),
  ], 0.25),
  thr("thr.kesa.top.settled.turn-in", "turn-in", [
    n.ctl("them", "knee-shield", 1, "a knee is starting to rise between you"),
    n.soft("you", "head-control", 1, "your head control is loose enough for the turn"),
  ], 0.2),
  thr("thr.kesa.top.settled.neck-frame", "frame-neck", [
    n.body("them", "mobility", ">=", 0.3, "his far arm is free to reach your jaw"),
    n.soft("you", "head-control", 1, "your head is low enough for his forearm to find the neck"),
  ], 0.15),

  // kesa top: arm trapped / bridging / framing / turning
  thr("thr.kesa.top.arm-trapped.bridge", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are planted and the bridge is loaded"),
    n.soft("you", "arm-isolated", 1, "the arm clamp is the only thing holding the bridge down"),
  ], 0.25),
  thr("thr.kesa.top.they-bridging.roll", "bridge", [
    n.body("them", "base", ">=", 0.6, "his hips are high and his feet are under him"),
    n.body("you", "base", "<=", 0.6, "your base is narrow enough to be rolled over his head"),
  ], 0.3),
  thr("thr.kesa.top.they-framing-neck.escape", "shrimp", [
    n.ctl("them", "frame-neck", 1, "his straight frame is opening the space at your shoulder"),
    n.body("them", "mobility", ">=", 0.3, "his hips are starting to move with the frame"),
  ], 0.2),
  thr("thr.kesa.top.they-turning-in.half", "reguard", [
    n.ctl("them", "knee-shield", 1, "his knee is crossing your hip"),
    n.soft("you", "head-control", 1, "your head control is slipping as he turns"),
  ], 0.25),
  thr("thr.kesa.top.they-turning-away.knees", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his shoulders are already turning toward his belly"),
    n.body("them", "mobility", ">=", 0.4, "his hips can follow the shoulders to the knees"),
  ], 0.25),

  // ushiro kesa
  thr("thr.ushiro-kesa.top.settled.bridge-roll", "bridge", [
    n.body("them", "base", ">=", 0.5, "his feet are flat and the bridge is loaded"),
    n.soft("you", "underhook", 1, "your near-arm hook is shallow enough to be rolled through"),
  ], 0.3),
  thr("thr.ushiro-kesa.top.settled.turn-away", "turn-away", [
    n.body("them", "square", "<=", 0.3, "his shoulders are turning to the mat"),
    n.body("them", "mobility", ">=", 0.3, "his knees can come under him"),
  ], 0.25),
  thr("thr.ushiro-kesa.top.reverse-triangle-set.slip", "turn-away", [
    n.ctl("you", "triangle-lock", 1, "the ankle is not locked, so the head can slide out"),
    n.body("them", "mobility", ">=", 0.3, "his chin and shoulder can turn away"),
  ], 0.2),

  // kuzure kesa
  thr("thr.kuzure-kesa.top.settled.underhook", "pummel-underhook", [
    n.soft("you", "underhook", 1, "the far underhook is shallow enough for his near arm to slip inside"),
    n.body("them", "mobility", ">=", 0.3, "his arm is free to slide under your armpit"),
  ], 0.2),
  thr("thr.kuzure-kesa.top.arm-isolated.pull", "strip-grip", [
    n.body("them", "mobility", ">=", 0.3, "his hand can slide toward his chest"),
    n.soft("you", "figure-four", 1, "the figure-four is still half built"),
  ], 0.2),
  thr("thr.kuzure-kesa.top.head-pushed.elbow-through", "pummel-underhook", [
    n.body("them", "mobility", ">=", 0.4, "his elbow can turn down your neck line"),
    n.soft("them", "frame-neck", 1, "his hand is already on your head"),
  ], 0.2),

  // kesa bottom
  thr("thr.kesa.bottom.trapped.kimura", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your near elbow is outside your ribs, where it can be cupped"),
    n.body("them", "mobility", ">=", 0.3, "his free hand can travel to your wrist"),
  ], 0.2),
  thr("thr.kesa.bottom.trapped.armbar", "finish", [
    n.soft("you", "arm-isolated", 1, "your near arm is trapped against his ribs, where the step-over starts"),
    n.body("them", "base", ">=", 0.5, "he is balanced enough to lift the near leg"),
  ], 0.25),
  thr("thr.kesa.bottom.trapped.kata", "finish", [
    n.ctl("them", "head-control", 2, "his arm is around your head"),
    n.ctl("them", "arm-isolated", 2, "your near arm is clamped against his own chest"),
  ], 0.25),
  thr("thr.kesa.bottom.trapped.to-ushiro", "switch-kesa", [
    n.ctl("them", "arm-isolated", 1, "the arm clamp is still on as he pivots"),
    n.body("you", "mobility", "<=", 0.3, "your hips cannot chase his pivot"),
  ], 0.2),
  thr("thr.kesa.bottom.far-arm-free.re-clamp", "switch-kesa", [
    n.body("them", "base", ">=", 0.5, "he can re-seat his hips beside your shoulder"),
    n.soft("you", "frame-hip", 1, "your frame is shallow enough to be cleared"),
  ], 0.2),
  thr("thr.kesa.bottom.far-arm-free.to-kuzure", "switch-kesa", [
    n.body("them", "mobility", ">=", 0.4, "he can thread the far underhook as your arm comes free"),
    n.soft("you", "frame-hip", 1, "your near arm no longer blocks the underhook"),
  ], 0.2),
  thr("thr.kesa.bottom.head-arm-clamped.finish", "finish", [
    n.ctl("them", "arm-isolated", 3, "your near arm is bent against your own neck"),
    n.ctl("them", "head-control", 3, "his arm is wrapping behind your head"),
  ], 0.3),

  // ushiro kesa bottom
  thr("thr.ushiro-kesa.bottom.trapped.armbar", "finish", [
    n.ctl("them", "arm-isolated", 2, "your far arm is exposed to the spin"),
    n.body("them", "mobility", ">=", 0.4, "his hips are free to swing toward your far arm"),
  ], 0.25),

  // kuzure kesa bottom
  thr("thr.kuzure-kesa.bottom.trapped.attack-arm", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your near arm is not yet tucked inside your ribs"),
    n.body("them", "mobility", ">=", 0.3, "his free hand can travel to your wrist"),
  ], 0.2),
];

export const KESA_OPTIONS = OPTIONS;
export const KESA_THREATS = THREATS;
