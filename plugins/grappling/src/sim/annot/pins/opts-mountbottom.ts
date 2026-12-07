/** Options and threats for the mount family from the bottom: escapes, defences and tap insurance. */
import type { OptionSim, ThreatSim } from "../../types.ts";
import { dial as d, gain as g, lose as l, need as n, opt, thr } from "./helpers.ts";

const OPTIONS: OptionSim[] = [
  // ---------------------------------------------------------------- flat under mount
  opt("opt.mount.bottom.flat.frames", "frame-hip", {
    needs: [n.body("you", "mobility", ">=", 0.2, "you need a few centimetres of hip movement to pull the elbows inside")],
    effects: [g("you", "frame-hip", 2), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["crossface", "isolate-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.mount.bottom.flat.elbow-knee", "elbow-knee", {
    needs: [
      n.soft("you", "frame-hip", 1, "one frame on the hip gives the turn its space"),
      n.body("you", "mobility", ">=", 0.2, "your hip must be free enough to turn onto its side"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "step-mount"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.flat.upa", "bridge", {
    needs: [
      n.soft("you", "overhook", 1, "his near arm must be hug-able to your chest for the trap"),
      n.body("them", "base", "<=", 0.7, "his weight is on the trapped arm, not posted wide on that side"),
    ],
    effects: [l("them", "mount-base"), g("them", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["base-out", "step-mount"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.flat.turn-to-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your hips must be free enough to turn you to all fours")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.flat.bridge-to-open", "bridge", {
    needs: [n.body("you", "base", ">=", 0.3, "your feet must be flat and close to the hips to bridge")],
    effects: [g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "base-out"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.flat.protect", "hand-fight", {
    needs: [n.body("you", "posture", ">=", 0.05, "you need enough neck posture to tuck the chin")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["isolate-arm"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- Ezekiel under mount
  opt("opt.mount.bottom.ezekiel.chin-peel", "defend-neck", {
    needs: [
      n.soft("them", "guillotine-grip", 1, "his hands are not fully locked on the Ezekiel yet"),
      n.body("you", "mobility", ">=", 0.1, "your chin must still tuck toward the crook of his arm"),
    ],
    effects: [l("them", "guillotine-grip"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.ezekiel.bridge-roll", "bridge", {
    needs: [n.body("you", "base", ">=", 0.3, "your feet must be planted close to the hips to bridge")],
    effects: [g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["finish", "base-out"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.ezekiel.turn-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your hips must turn your throat off the forearm line")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take", "finish"],
    beats: 1,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- gift wrap bottom
  opt("opt.mount.bottom.gift-wrap.turn-in", "turn-in", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your hips must turn your chest into him, not away")],
    effects: [l("them", "arm-isolated"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.gift-wrap.elbow-in", "hide-arm", {
    needs: [
      n.soft("them", "arm-isolated", 1, "his wrist thread is not yet locked behind your back"),
      n.body("you", "base", ">=", 0.2, "your feet must be able to drive the bridge"),
    ],
    effects: [g("you", "inside-position", 2), l("them", "arm-isolated")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.gift-wrap.back-defense", "defend-neck", {
    needs: [n.body("you", "mobility", ">=", 0.15, "your free hand must reach his over-arm")],
    effects: [g("you", "inside-position", 2)] ,
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- frames in
  opt("opt.mount.bottom.frames-in.elbow-knee", "elbow-knee", {
    needs: [
      n.ctl("you", "frame-hip", 2, "the hip frame must hold his weight off while the elbow and knee meet"),
      n.ctl("you", "elbow-knee-connection", 1, "your elbow and knee have to stay connected through the turn"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure", "step-mount"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.frames-in.upa", "bridge", {
    needs: [
      n.ctl("you", "frame-hip", 1, "one frame keeps his weight off the trapped side"),
      n.soft("them", "mount-base", 1, "his weight is on the trapped arm, not a wide base"),
    ],
    effects: [l("them", "mount-base"), g("them", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.07)],
    counters: ["base-out"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.frames-in.recover-half", "reguard", {
    needs: [
      n.ctl("you", "frame-hip", 2, "the hip frame holds his weight while the near leg threads inside"),
      n.body("you", "mobility", ">=", 0.35, "your near heel must reach your buttock to lock the half"),
    ],
    effects: [g("you", "half-guard-lockdown", 2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.frames-in.underhook-knees", "pummel-underhook", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame keeps his chest off while the near arm turns under"),
      n.body("them", "mobility", ">=", 0.3, "he has sat tall enough to open the armpit"),
    ],
    effects: [g("you", "underhook", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["crossface"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.frames-in.bridge-shrimp", "bridge", {
    needs: [
      n.ctl("you", "frame-hip", 1, "the frame holds the space the bridge creates"),
      n.body("you", "base", ">=", 0.35, "your feet must be flat and close for the bridge"),
    ],
    effects: [g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.frames-in.protect", "defend-neck", {
    needs: [n.soft("you", "frame-hip", 1, "the frames are already in place; the job is to keep them")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- upa loaded
  opt("opt.mount.bottom.upa-set.upa", "bridge", {
    needs: [
      n.ctl("you", "overhook", 1, "his near arm is hugged to your chest and must stay there through the roll"),
      n.body("them", "base", "<=", 0.75, "his base is not posted wide on the trapped side"),
    ],
    effects: [l("them", "mount-base"), g("them", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["base-out", "step-mount"],
    beats: 1,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.upa-set.elbow-knee-fallback", "elbow-knee", {
    needs: [
      n.soft("you", "frame-hip", 1, "you still have one frame to keep the space"),
      n.body("you", "mobility", ">=", 0.3, "the failed roll leaves you on your side, where the elbow-knee starts"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.upa-set.turn-to-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.3, "the bridge must carry your hips far enough to continue the turn")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.upa-set.hold", "wait", {
    needs: [n.soft("you", "overhook", 1, "the trapped arm is still hugged, keeping a hand off your neck")],
    effects: [d("them", "fatigue", 0.02)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- high mount bottom
  opt("opt.mount.bottom.high.elbows-in", "frame-hip", {
    needs: [n.body("you", "mobility", ">=", 0.1, "your hands are not pinned above your head and can pull in")],
    effects: [g("you", "inside-position", 2), g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["isolate-arm", "step-mount"],
    beats: 2,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.high.knee-in", "knee-shield", {
    needs: [
      n.soft("you", "inside-position", 1, "one elbow is already inside the knee line"),
      n.body("you", "mobility", ">=", 0.15, "your hip can turn toward that side"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.high.turn-to-knees", "turn-away", {
    needs: [n.body("you", "mobility", ">=", 0.15, "his hips are high enough for your shoulders to turn")],
    effects: [d("you", "square", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.high.bridge", "bridge", {
    needs: [n.body("you", "base", ">=", 0.2, "your feet must be flat and close to the hips")],
    effects: [g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["base-out"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.high.protect", "defend-neck", {
    needs: [n.soft("you", "inside-position", 1, "your hands are in front of your neck")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["isolate-arm"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- technical mount bottom
  opt("opt.mount.bottom.technical.turn-in", "turn-in", {
    needs: [
      n.soft("them", "head-control", 1, "his head hand is not locked on the far shoulder"),
      n.body("you", "mobility", ">=", 0.2, "your near knee can slide inside as you turn"),
    ],
    effects: [g("you", "knee-shield", 2, "near"), g("you", "half-guard-lockdown", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.technical.hip-escape", "shrimp", {
    needs: [
      n.soft("you", "frame-hip", 1, "the near forearm frame keeps the knee off while the hip moves"),
      n.body("you", "mobility", ">=", 0.2, "your hip must be free enough to move away from the post"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["back-take"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.technical.grab-knee", "frame-hip", {
    needs: [n.soft("you", "frame-hip", 1, "the knee is beside your ribs and within reach")],
    effects: [g("you", "frame-hip", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["isolate-arm"],
    beats: 1,
    effort: 0.15,
  }),
  opt("opt.mount.bottom.technical.bridge", "bridge", {
    needs: [n.body("you", "base", ">=", 0.2, "your feet must be flat and close enough to bridge toward the post")],
    effects: [g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.technical.protect-back", "defend-neck", {
    needs: [n.body("you", "mobility", ">=", 0.1, "your free hand must reach his over-arm to block the seatbelt")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- arm triangle bottom
  opt("opt.mount.bottom.arm-triangle.elbow-out", "shrug-out", {
    needs: [
      n.soft("them", "arm-isolated", 1, "his hands are not locked yet, so the elbow can still turn"),
      n.body("you", "mobility", ">=", 0.1, "the trapped elbow must turn toward your ribs"),
    ],
    effects: [l("them", "arm-isolated"), g("you", "frame-neck", 1)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.arm-triangle.bridge-toward", "bridge", {
    needs: [n.body("you", "base", ">=", 0.2, "your feet must be flat enough to bridge toward the trapped side")],
    effects: [g("you", "frame-hip", 1)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.arm-triangle.pull-arm-free", "strip-grip", {
    needs: [
      n.soft("them", "head-control", 1, "his hands have not closed the choke"),
      n.body("you", "mobility", ">=", 0.15, "your near knee can slide inside while the arm pulls"),
    ],
    effects: [l("them", "arm-isolated"), g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.arm-triangle.defend", "defend-neck", {
    needs: [n.soft("you", "inside-position", 1, "your trapped shoulder must stay off your own neck")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- mounted triangle bottom
  opt("opt.mount.bottom.mounted-triangle.pull-arm-out", "strip-grip", {
    needs: [
      n.soft("them", "triangle-lock", 1, "his ankle is not fully locked under the other knee"),
      n.body("you", "mobility", ">=", 0.1, "the trapped elbow can turn toward your chest"),
    ],
    effects: [l("them", "arm-isolated")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.mounted-triangle.sit-up-stack", "stack", {
    needs: [
      n.soft("them", "triangle-lock", 1, "the legs are not closed tightly enough to stop the rise"),
      n.body("you", "base", ">=", 0.2, "your hips can still sit up under his weight"),
    ],
    effects: [g("them", "closed-guard", 2), l("them", "triangle-lock")],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.mounted-triangle.turn-in", "turn-in", {
    needs: [n.body("you", "mobility", ">=", 0.15, "his hips must be light on the trapped side for the turn")],
    effects: [g("you", "knee-shield", 1, "near")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.mounted-triangle.protect", "defend-neck", {
    needs: [n.soft("you", "inside-position", 1, "your trapped shoulder must stay off your neck")],
    effects: [g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish"],
    beats: 1,
    effort: 0.05,
  }),

  // ---------------------------------------------------------------- S-mount armbar bottom
  opt("opt.mount.bottom.smount-armbar.clasp", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.15, "your free hand must reach the trapped hand")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.mount.bottom.smount-armbar.hide-thumb-bend", "hide-arm", {
    needs: [
      n.body("you", "mobility", ">=", 0.15, "the wrist is not pinned past your midline"),
      n.soft("them", "armbar-fulcrum", 1, "his hips are still low, not extending yet"),
    ],
    effects: [l("them", "arm-isolated"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.04)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.smount-armbar.sit-up-stack", "stack", {
    needs: [
      n.body("you", "base", ">=", 0.2, "your hips can still sit up into him"),
      n.soft("them", "armbar-fulcrum", 1, "his hips have not lifted for the finish"),
    ],
    effects: [g("them", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.smount-armbar.roll-toward", "bridge", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips must roll toward the trapped arm, not away"),
      n.body("you", "base", ">=", 0.2, "your feet can push the roll"),
    ],
    effects: [g("you", "half-guard-lockdown", 1), l("them", "armbar-fulcrum")],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 2,
    effort: 0.3,
  }),

  // ---------------------------------------------------------------- mount kimura bottom
  opt("opt.mount.bottom.kimura-grip.clasp-roll", "bridge", {
    needs: [
      n.soft("them", "kimura-grip", 2, "his figure-four is on but the elbow can still stay bent"),
      n.body("you", "base", ">=", 0.2, "your feet must be planted to roll toward the trapped shoulder"),
    ],
    effects: [l("them", "kimura-grip"), g("them", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.08)],
    counters: ["finish"],
    beats: 2,
    effort: 0.3,
  }),
  opt("opt.mount.bottom.kimura-grip.grab-thigh", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.15, "the trapped hand must reach your own thigh")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.02)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),
  opt("opt.mount.bottom.kimura-grip.turn-in", "turn-in", {
    needs: [
      n.body("you", "mobility", ">=", 0.2, "your hips must turn your chest into the trapped arm"),
      n.body("them", "base", "<=", 0.8, "his weight is on the far side, so the turn is available"),
    ],
    effects: [g("you", "knee-shield", 2, "near")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),

  // ---------------------------------------------------------------- wrist pinned bottom
  opt("opt.mount.bottom.wrist-pinned.pull-elbow", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your elbow must still travel to your ribs")],
    effects: [l("them", "arm-isolated"), g("you", "inside-position", 1)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.wrist-pinned.sit-up", "sit-up", {
    needs: [
      n.soft("them", "chest-pressure", 1, "his weight is not fully on your chest"),
      n.body("you", "mobility", ">=", 0.2, "your hips can still sit up under the pinned wrist"),
    ],
    effects: [g("you", "frame-hip", 1), l("them", "figure-four")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.wrist-pinned.turn-in", "turn-in", {
    needs: [n.body("you", "mobility", ">=", 0.2, "your hips must turn the shoulder into him")],
    effects: [g("you", "knee-shield", 2, "near"), l("them", "figure-four")],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["finish"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.wrist-pinned.clasp", "hide-arm", {
    needs: [n.body("you", "mobility", ">=", 0.15, "your free hand must reach the pinned hand")],
    effects: [g("you", "inside-position", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["finish"],
    beats: 1,
    effort: 0.1,
  }),

  // ---------------------------------------------------------------- half recovered
  opt("opt.mount.bottom.half-recovered.lock-half", "reguard", {
    needs: [
      n.ctl("you", "knee-shield", 2, "the near knee is inside his hip line"),
      n.ctl("you", "half-guard-lockdown", 1, "the shin is across his thigh and can be locked"),
    ],
    effects: [g("you", "half-guard-lockdown", 2)],
    failEffects: [d("you", "fatigue", 0.03)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.2,
  }),
  opt("opt.mount.bottom.half-recovered.dogfight", "sit-up", {
    needs: [
      n.body("you", "mobility", ">=", 0.3, "your elbows must be free to come up to the dogfight"),
      n.soft("you", "underhook", 1, "the near underhook is available as he sits tall"),
    ],
    effects: [g("you", "underhook", 2, "near"), d("you", "posture", 0.2)],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["whizzer", "pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.half-recovered.close-guard", "reguard", {
    needs: [
      n.ctl("you", "knee-shield", 2, "the near knee has to hold his weight while the far foot comes around"),
      n.body("them", "posture", "<=", 0.75, "his posture is low enough for the ankles to cross"),
    ],
    effects: [g("you", "closed-guard", 2)],
    failEffects: [d("you", "fatigue", 0.05)],
    counters: ["pressure"],
    beats: 2,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.half-recovered.bridge", "bridge", {
    needs: [
      n.ctl("you", "half-guard-lockdown", 1, "the half lock must hold his leg through the bridge"),
      n.body("you", "base", ">=", 0.3, "your feet must be planted to bridge"),
    ],
    effects: [g("you", "underhook", 1, "near")],
    failEffects: [d("you", "fatigue", 0.06)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.25,
  }),
  opt("opt.mount.bottom.half-recovered.keep-knee", "knee-shield", {
    needs: [n.soft("you", "knee-shield", 1, "the knee is inside, even if the lock is not set")],
    effects: [g("you", "knee-shield", 2)],
    failEffects: [d("you", "fatigue", 0.01)],
    counters: ["pressure"],
    beats: 1,
    effort: 0.05,
  }),
];

const THREATS: ThreatSim[] = [
  thr("thr.mount.bottom.flat.mounted-armbar", "finish", [
    n.ctl("you", "inside-position", 1, "one of your arms is outside the knee line, where it can be isolated"),
    n.body("you", "mobility", "<=", 0.25, "your hips are too flat to turn into the arm"),
  ], 0.25),
  thr("thr.mount.bottom.flat.arm-triangle", "finish", [
    n.body("you", "mobility", "<=", 0.25, "your shoulder is flat and cannot turn out"),
    n.soft("you", "frame-neck", 1, "your near arm is beside your neck, where it can be trapped"),
  ], 0.25),
  thr("thr.mount.bottom.flat.mounted-triangle", "finish", [
    n.soft("you", "inside-position", 1, "your arm is inside the leg line and can be caught with the neck"),
    n.body("you", "mobility", "<=", 0.25, "your hips are flat enough for the leg to climb"),
  ], 0.25),
  thr("thr.mount.bottom.flat.americana", "finish", [
    n.soft("you", "inside-position", 1, "your far wrist is where it can be covered"),
    n.body("them", "base", ">=", 0.5, "he has the balance to pin and thread"),
  ], 0.25),
  thr("thr.mount.bottom.flat.technical", "step-mount", [
    n.soft("you", "frame-hip", 1, "your frames are not stopping the foot from posting"),
    n.body("them", "mobility", ">=", 0.4, "he can shift his base to the posted foot"),
  ], 0.2),
  thr("thr.mount.bottom.flat.ezekiel", "finish", [
    n.soft("you", "inside-position", 1, "your hands are low and not guarding the chin line"),
    n.ctl("them", "mount-base", 1, "his mount keeps your shoulders flat for the forearm slide"),
  ], 0.25),
  thr("thr.mount.bottom.flat.gift-wrap", "isolate-arm", [
    n.soft("you", "inside-position", 1, "your near wrist is loose and can be pulled behind your back"),
    n.body("you", "mobility", "<=", 0.3, "your shoulder is flat enough to be threaded"),
  ], 0.2),
  thr("thr.mount.bottom.ezekiel.finish", "finish", [
    n.ctl("them", "guillotine-grip", 2, "his forearm is under your chin and the other hand is behind your head"),
    n.ctl("them", "head-control", 2, "your head is trapped against the forearm"),
  ], 0.3),
  thr("thr.mount.bottom.ezekiel.switch-armbar", "isolate-arm", [
    n.body("you", "mobility", ">=", 0.1, "your near wrist is exposed as you peel the choke"),
    n.ctl("them", "mount-base", 1, "he can release the choke and still hold the mount"),
  ], 0.2),
  thr("thr.mount.bottom.gift-wrap.armbar", "finish", [
    n.ctl("them", "arm-isolated", 2, "your near wrist is threaded behind your back"),
    n.body("you", "mobility", "<=", 0.25, "your shoulder is pinned and cannot turn into him"),
  ], 0.25),
  thr("thr.mount.bottom.gift-wrap.back", "back-take", [
    n.ctl("them", "arm-isolated", 1, "the wrapped arm stops your near side from framing"),
    n.body("you", "square", "<=", 0.3, "your chest is already turning away"),
  ], 0.25),
  thr("thr.mount.bottom.frames-in.high", "step-mount", [
    n.body("them", "mobility", ">=", 0.4, "his knees can walk up your ribs"),
    n.soft("you", "frame-hip", 1, "your frames are holding but not stopping the climb"),
  ], 0.2),
  thr("thr.mount.bottom.frames-in.mounted-triangle", "finish", [
    n.soft("you", "inside-position", 1, "one arm is inside the leg line and can be caught with the neck"),
    n.body("them", "mobility", ">=", 0.35, "his knee can rise toward your shoulder"),
  ], 0.25),
  thr("thr.mount.bottom.frames-in.armbar", "finish", [
    n.soft("you", "frame-hip", 1, "one framing arm is extended enough to be trapped"),
    n.body("them", "base", ">=", 0.5, "he can shift his weight toward your head"),
  ], 0.25),
  thr("thr.mount.bottom.frames-in.kimura", "isolate-arm", [
    n.soft("you", "frame-hip", 1, "your framing wrist is exposed under his cup"),
    n.body("them", "mobility", ">=", 0.3, "his free hand can slide under your elbow"),
  ], 0.2),
  thr("thr.mount.bottom.upa-set.free-arm", "strip-grip", [
    n.ctl("you", "overhook", 1, "your hug on his arm is shallow"),
    n.body("them", "mobility", ">=", 0.3, "his elbow can slide toward your chest line and out"),
  ], 0.2),
  thr("thr.mount.bottom.upa-set.back-take", "back-take", [
    n.body("you", "square", "<=", 0.25, "your turn is exposing your back"),
    n.soft("you", "overhook", 1, "your trapped arm leaves your near side open"),
  ], 0.25),
  thr("thr.mount.bottom.high.mounted-triangle", "finish", [
    n.body("them", "mobility", ">=", 0.4, "his near knee can climb past your shoulder"),
    n.soft("you", "inside-position", 1, "your arm is trapped where the triangle can catch it"),
  ], 0.3),
  thr("thr.mount.bottom.high.armbar", "finish", [
    n.soft("you", "inside-position", 1, "a wrist is loose outside the knee line"),
    n.body("them", "mobility", ">=", 0.35, "his hips can turn toward your head"),
  ], 0.25),
  thr("thr.mount.bottom.technical.back-take", "back-take", [
    n.body("you", "square", "<=", 0.2, "your shoulder is already turning away"),
    n.soft("them", "head-control", 1, "his head hand is pulling your shoulder around"),
  ], 0.25),
  thr("thr.mount.bottom.technical.armbar", "finish", [
    n.soft("you", "frame-hip", 1, "your near wrist is exposed against his chest"),
    n.body("them", "mobility", ">=", 0.3, "his knee is beside the shoulder for the step-over"),
  ], 0.25),
  thr("thr.mount.bottom.arm-triangle.finish", "finish", [
    n.ctl("them", "arm-isolated", 2, "your near arm is pressed against your own neck"),
    n.ctl("them", "head-control", 2, "his hands are locking behind your neck"),
  ], 0.3),
  thr("thr.mount.bottom.mounted-triangle.finish", "finish", [
    n.ctl("them", "triangle-lock", 2, "the ankle is locking under the other knee"),
    n.ctl("them", "arm-isolated", 2, "your near arm is trapped across your own neck"),
  ], 0.3),
  thr("thr.mount.bottom.mounted-triangle.switch-armbar", "finish", [
    n.body("them", "mobility", ">=", 0.3, "he can release the leg and step over your head"),
    n.soft("you", "inside-position", 1, "your near arm is exposed as the triangle opens"),
  ], 0.25),
  thr("thr.mount.bottom.smount-armbar.finish", "finish", [
    n.ctl("them", "arm-isolated", 2, "your wrist is trapped at his sternum and the elbow is on his hip line"),
    n.ctl("them", "armbar-fulcrum", 2, "his knee is under the shoulder and the heel is on your far hip"),
  ], 0.3),
  thr("thr.mount.bottom.smount-armbar.switch-triangle", "finish", [
    n.body("them", "mobility", ">=", 0.3, "he can bring the leg over your shoulder as the arm releases"),
    n.soft("you", "inside-position", 1, "your near arm is still inside the leg line"),
  ], 0.25),
  thr("thr.mount.bottom.kimura-grip.finish", "finish", [
    n.ctl("them", "kimura-grip", 3, "his figure-four is locked on your wrist"),
    n.ctl("them", "arm-isolated", 2, "your elbow is pinned to your ribs"),
  ], 0.3),
  thr("thr.mount.bottom.kimura-grip.switch-armbar", "finish", [
    n.body("them", "mobility", ">=", 0.3, "he can release the wrist and step the leg over"),
    n.soft("you", "inside-position", 1, "your arm is still extended from the grip fight"),
  ], 0.25),
  thr("thr.mount.bottom.wrist-pinned.finish", "finish", [
    n.ctl("them", "arm-isolated", 2, "your wrist is pinned to the mat"),
    n.ctl("them", "figure-four", 2, "his other hand is under your elbow"),
  ], 0.3),
  thr("thr.mount.bottom.wrist-pinned.switch-armbar", "finish", [
    n.body("them", "mobility", ">=", 0.3, "he can let the wrist go and step over"),
    n.soft("you", "inside-position", 1, "your elbow lifts as you defend the americana"),
  ], 0.25),
  thr("thr.mount.bottom.wrist-pinned.switch-kimura", "isolate-arm", [
    n.body("you", "mobility", ">=", 0.2, "your hand comes off the mat as you defend"),
    n.soft("them", "figure-four", 1, "his hands are already connected under the elbow"),
  ], 0.2),
  thr("thr.mount.bottom.half-recovered.flatten", "crossface", [
    n.ctl("them", "crossface", 1, "his cross-face is already on and tightens as you stay flat"),
    n.body("you", "square", "<=", 0.4, "your shoulders are still flat, not on your side"),
  ], 0.25),
  thr("thr.mount.bottom.half-recovered.step-over", "step-mount", [
    n.body("you", "mobility", "<=", 0.4, "your half lock is not set enough to stop the step"),
    n.ctl("you", "knee-shield", 1, "your knee is not high enough to block the free leg"),
  ], 0.25),
];

export const MOUNTBOTTOM_OPTIONS = OPTIONS;
export const MOUNTBOTTOM_THREATS = THREATS;
