import { Region, X } from "./dsl.ts";

/** Side control from the top: settled pin, the fights inside it, the kimura-trap web and its finishes. */
export function sideTop(r: Region) {
  const SET = "sit.side.top.settled";
  const UH = "sit.side.top.underhook-fight";
  const FR = "sit.side.top.they-framed";
  const SH = "sit.side.top.they-shrimping";
  const AT = "sit.side.top.arm-triangle-set";
  const KG = "sit.side.kimura.top.grip-set";
  const KEB = "sit.side.kimura.top.elbow-bent";
  const KAS = "sit.side.kimura.top.arm-straightens";
  const KTA = "sit.side.kimura.top.turning-away";
  const KTI = "sit.side.kimura.top.turning-in";
  const KSH = "sit.side.kimura.top.shrimping";
  const KWP = "sit.side.kimura.top.wrist-pinned";
  const KLK = "sit.side.kimura.top.arms-locked";

  // ---------------------------------------------------------------- settled
  r.sit(SET, "side.top", "Side control: settled",
    "Chest across their chest, your near hip tight to their near ribs, your far arm cross-facing across their jaw to turn their chin away, your near arm underhooking their near arm (or controlling the far hip). Hips low, weight through your sternum and shoulder, knees pinched near their hip so a knee shield cannot slide in.",
    "Pressure first, then a threat: make them react so a new route opens, and never hop to a position you cannot hold.",
    { you: ["cross-face with far arm", "near arm under their near arm (underhook)"], them: ["near forearm on my hip", "far arm tucked or shielding the head"], p: ["pressure", "head-position", "position-first"] });

  r.opt(SET, "kimura-grip", "Take the kimura grip on the far arm", "transition", {
    g: "t.side-kimura-grip", req: ["their far elbow near their head or ribs", "your head and chest still over their shoulder line"],
    why: "The grip turns side control into a multi-way fork: bent arm is a kimura, straight arm an armbar, turning away a back take. It is the centre of your top game.",
    risk: "Reaching with your head up and hips light lets them shrimp or take an underhook while your hand is busy.",
    steps: ["Keep the cross-face; slide the far-arm hand under their far wrist/forearm", "Pin the far elbow against the mat or their ribs with your forearm, do not lift it", "Figure-four your hands around the wrist: palm over their wrist, other hand grabbing your own wrist", "Drop your far shoulder and chest back over their shoulder to hold them flat"],
    p: ["isolate", "chain"],
  }, [
    [KG, 5, "success", "leaves the far arm bent beside the head, hands apart"],
    [KLK, 3, "partial", "clasps both hands together on their own chest/belt", "Do not fight the clasp with the grip alone; change the angle (see arms-locked)."],
    [SH, 2, "stuffed", "uses the moment your hand is busy to shrimp and slide a knee in"],
    [UH, 1.5, "countered", "swims their near arm under your armpit while you reach"],
  ]);
  r.opt(SET, "pin-wrist", "Pin the far wrist for an americana", "transition", {
    req: ["their far hand within reach, palm down or sideways", "cross-face holds the head turned"],
    why: "If the arm stays flat and low the americana (figure-four away from the head) is the high-percentage answer; it needs no rotation of their shoulder.",
    risk: "If the elbow is not pinned to the mat the arm just slides under and becomes their underhook.",
    steps: ["Cover the back of their wrist with your far hand, palm over it, thumb side down", "Slide your near hand under their elbow to meet your own wrist (figure-four) while chest keeps them flat", "Keep the wrist pinned to the mat and the elbow bent", "Drag the wrist toward their hip while the elbow lifts; stop at the tap"],
    p: ["isolate", "pressure"],
  }, [
    [KWP, 5, "success", "leaves the hand flat, trying to bridge"],
    [UH, 2, "countered", "yanks the hand out and threads it under your armpit"],
    [SH, 2, "stuffed", "frames on your hip and hip-escapes away from the pinned arm"],
  ]);
  r.opt(SET, "switch-kesa", "Switch to kesa gatame (scarf hold)", "transition", {
    g: "t.side-to-kesa", req: ["their near arm still beside their head or ribs", "your near hip free to slide"],
    why: "Kesa pins the head and one arm together, and is stable when they are strong in frames or shrimping toward your hips.",
    risk: "While your hips slide, your chest weight lifts and their near knee can pop in.",
    steps: ["Keep the cross-face, then slide your near hip under their near shoulder", "Clamp their near arm under your near armpit and wrap your head-side arm around their head", "Sit your hips beside their armpit, legs spread wide as a base, far leg out", "Keep your head low beside their head on the face side"],
    p: ["pressure", "head-position"],
  }, [
    ["sit.kesa.top.settled", 5, "success", "stays flat as the hip slides in"],
    [UH, 2, "countered", "gets the near underhook as the hip passes through"],
    [X.halfTop, 2, "stuffed", "pops the near knee between you and recovers half guard"],
  ]);
  r.opt(SET, "walk-ns", "Walk to north-south", "transition", {
    g: "t.side-to-ns", req: ["you keep a head grip", "their hips do not chase you"],
    why: "North-south ends their hip escape (no near hip to frame) and opens the kimura, americana and north-south choke.",
    risk: "If your chest rises while you walk they can go to turtle or take a back-step escape.",
    steps: ["Cup the far shoulder/head, keep chest glued", "Walk your feet in small steps around the head, hips low", "Drop your chest on their ribs at the end and clamp their arms with your elbows"],
    p: ["pressure", "weight-distribution"],
  }, [
    ["sit.ns.top.settled", 5, "success", "stays flat as you circle"],
    [FR, 2, "stuffed", "frames on your neck/hip so the walk stalls midway"],
    [X.turtleTop, 1.5, "partial", "turns to hands and knees; you end up riding"],
  ]);
  r.opt(SET, "kob", "Knee on belly", "transition", {
    g: "t.kob-from-side", req: ["their elbows are not framing hard into your hip", "their near arm is not past your knee line"],
    why: "KOB turns pressure into a mobile threat: a free hand to attack arms and an easy step into mount.",
    risk: "A light KOB lets them shrimp out or grab the knee and recover half guard.",
    steps: ["Grip the far hip/belt or collar with the far hand", "Slide your near shin across the belly, knee on the lower ribs/upper belly, not the sternum", "Foot of the other leg wide with toes pointing away", "Keep your weight on the knee but stay balanced over the far hip hand"],
    p: ["pressure", "weight-distribution"],
  }, [
    ["sit.kob.top.settled", 5, "success", "stays on the back as the knee arrives"],
    ["sit.kob.top.pushing-knee", 3, "partial", "grabs the knee/shin with both hands and shoves"],
    [X.halfTop, 2, "countered", "traps the dropping leg between their knees"],
  ]);
  r.opt(SET, "step-mount", "Slide the knee across to mount", "transition", {
    g: "t.side-to-mount", req: ["their near hip frame is cleared or pinned", "your hips are lower than their near knee"],
    why: "Mount is the best pin: slide through once the near knee is blocked, because they cannot recover guard from it as easily.",
    risk: "Mid-step you are on one leg: they can bridge and trap the foot, or catch the knee and recover half guard.",
    steps: ["Clamp their near arm/ribs with your elbow", "Lift the near knee over the belly like a slow step, hips low", "Plant that foot on the far side of their body, then bring the other leg over", "Settle your knees tight at their ribs and your hips on their belt line"],
    p: ["pressure", "position-first"],
  }, [
    ["sit.mount.top.settled", 4, "success", "is flat when you step through"],
    [X.halfTop, 3, "countered", "closes the knees on your leg as you cross"],
    [X.closedBottomPostured, 1, "reversal", "bridges, traps the foot and rolls you, ending in guard on top of you", "A mount step with the far foot trapped is the classic upa opening."],
  ]);
  r.opt(SET, "arm-triangle", "Set up the head-and-arm choke (kata-gatame)", "transition", {
    g: "t.side-arm-triangle", req: ["their near arm pushed above their head or across their face", "your head on the side of the trapped arm"],
    why: "When they frame or push your head, the near arm can be trapped against their neck. It is a strong finish with little exposure.",
    risk: "If you lose head position or give space on the far side they can get an underhook and escape to knees.",
    steps: ["Pin the near arm against their face/neck with your shoulder", "Slide your arm under their neck, grab the opposite biceps/wrist", "Lock a gable or wrist grip and walk your hips toward their head", "Turn your chest toward them as you squeeze"],
    p: ["isolate", "pressure"],
  }, [
    [AT, 4, "success", "has the near arm pinned beside the head"],
    [UH, 2, "countered", "rips the arm back out and gets an underhook"],
    [FR, 2, "stuffed", "keeps the elbow in front of the neck as a frame"],
  ]);
  r.opt(SET, "tighten", "Tighten the pin: cross-face and hip-to-shoulder", "retention", {
    req: [],
    why: "A heavy pin costs them energy. It is the right move when you are not sure which attack comes next.",
    risk: "Stalling too long gives them time to frame and recover; keep a threat in your head.",
    steps: ["Turn your cross-face forearm so their chin points away", "Drop your hips and drive your near hip into their near hip", "Pinch your knees together near their hip, toes active", "Keep your head low next to theirs, no belly space"],
    p: ["pressure", "weight-distribution"],
  }, [
    [SET, 5, "success", "wastes effort trying to bridge", "Weight tightened; look for the next fork."],
    [FR, 2, "partial", "builds a stiff frame on your neck and hip as you adjust"],
    [SH, 1.5, "countered", "hip escapes into the gap while you adjust"],
  ]);
  r.opt(SET, "ride-turtle", "Follow the turn into a turtle ride", "transition", {
    g: "t.side-to-turtle-ride", req: ["they have started to turn away onto elbows and knees"],
    why: "If they turn their back, ride rather than force the pin; you gain a back-take chance.",
    risk: "If you hesitate they get to their knees and stand or reguard.",
    steps: ["Slide your near arm across their back/hip and hook the nearest leg", "Chest to their shoulder blades, seatbelt grip if available", "Look to hook and seatbelt before chasing a finish"],
    p: ["back-line", "chain"],
  }, [
    [X.turtleTop, 5, "success", "stays on hands and knees"],
    [X.neutral, 2, "countered", "scrambles to their feet or sprawls out and resets distance"],
  ]);
  r.opt(SET, "posture-free-head", "Posture up and free your head and near arm", "retention", {
    req: ["their legs are not yet locked over your head", "you can push your chest up off their chest"],
    why: "The buggy choke needs your head low and your near arm across their body. Posture up, rip the arm back to your ribs and re-pin with your head high; it is also the correct defence to a half-formed inverted triangle.",
    risk: "Posturing straight up without freeing the arm leaves the arm inside their legs; they close the triangle as you rise.",
    steps: ["Post both hands on their ribs and push your chest up", "Rip your near arm back to your ribs, elbow bent", "Walk your knees back and keep your head above their hip line", "Re-settle the cross-face and the near hip block"],
    p: ["posture-base", "frames", "isolate"],
  }, [
    [SET, 4, "success", "cannot close the legs before you are upright"],
    [FR, 2, "partial", "their legs fall open and they frame instead"],
    [X.halfTop, 2, "stuffed", "you end in half guard as they turn under you"],
    ["sit.side.bottom.buggy", 2, "countered", "closes the triangle as you posture without freeing the arm"],
  ]);
  r.blk(SET, "buggy", "Keep your head low and let them wrap the near arm", "dangerous", "Bottom side control is where the buggy choke lives: their head is low, your near arm is across their body and their legs can wrap both. Posture up and free the arm before the triangle closes.", "Posture up and re-pin with your head high.", "s.buggy");
  r.thr(SET, "buggy", "They throw their legs over for the buggy choke", 2.5, "sit.side.bottom.buggy", "their near knee comes to their chest and their hands pull your near arm across their body", ["posture-free-head", "step-mount"]);
  r.blk(SET, "wrist-lock", "Crank the wrist", "illegal", "Wrist locks are illegal at IBJJF white belt (rules book 6.2.3 M, row 10), though legal in ADCC and sub-only; they carry injury risk, especially on a flexible partner.", "Rules where wrist locks are legal.", "t.side-wristlock", "XLL");
  r.blk(SET, "baseball-bat", "Baseball-bat choke", "missing-prerequisite", "It needs a lapel or collar; this is a no-gi syllabus, so there is nothing to grip. Gi-only.", "Gi training only.", "s.baseball-bat");
  r.blk(SET, "paper-cutter", "Paper-cutter choke", "missing-prerequisite", "It needs a gi collar and sleeve; no-gi has no grip for the choking forearm. Gi-only.", "Gi training only.", "s.paper-cutter");
  r.blk(SET, "neck-crank", "Crank their head toward their chest", "illegal", "A neck crank/can opener without a choke is a spinal lock: illegal at IBJJF white belt (row 22) and can injure the neck.", "Use the head control to pin, not to crank.", "s.can-opener", "XLX");
  r.blk(SET, "knee-on-face", "Plant the knee on their neck or face", "dangerous", "Driving weight through the knee into the throat or jaw injures and is usually penalised as unsporting; it is not a pin.", "Keep the knee on the belly (KOB).");
  r.thr(SET, "shrimp-recover", "Frame and shrimp to recover guard", 4, X.halfTop, "near forearm on your hip/neck and their hips start to rotate toward you", ["tighten", "walk-ns", "kimura-grip", "switch-kesa"]);
  r.thr(SET, "underhook-bridge", "Bridge and drive the near underhook", 3, UH, "their near elbow slides toward your armpit and their chest lifts", ["tighten", "switch-kesa", "kob"]);
  r.thr(SET, "turn-turtle", "Turn away to hands and knees", 2, X.turtleTop, "their hips lift and their far shoulder turns to the mat", ["ride-turtle", "step-mount"]);
  r.thr(SET, "bridge-roll", "Trap the arm and bridge-roll", 1.5, X.openBottom, "they pin your near arm to their chest with both hands and bridge hard", ["tighten", "kimura-grip", "switch-kesa"]);

  // ---------------------------------------------------------------- underhook fight
  r.sit(UH, "side.top", "Side control: they have the near underhook",
    "Their near arm is under your armpit with a hand on your far shoulder blade, and they are turning to their side, hips facing you. If their head gets out beyond your chest they will reach their knees.",
    "Win the head: re-establish the cross-face and sprawl your hips back before they get to the knees.",
    { init: "them", danger: 2, you: ["cross-face half-lost"], them: ["near underhook, hand on your back"], p: ["underhook", "head-position", "distance"] });
  r.opt(UH, "crossface-sprawl", "Re-crossface and sprawl the hips back", "frame", {
    why: "Their underhook only works if they can turn toward you. A cross-face turns the head away and a sprawl removes the space they climb through.",
    risk: "Overcommitting your weight to the head side lets them roll you over the far side.",
    steps: ["Drive your cross-face forearm onto the jaw/cheek and turn their head away", "Slide your near hip back and low, hips behind their shoulder line", "Pinch their underhook elbow against your ribs with your near arm", "Walk your chest back over their near shoulder"],
    p: ["head-position", "weight-distribution"],
  }, [
    [SET, 5, "success", "gets stuck facing away"],
    [UH, 2, "partial", "keeps the elbow in and wiggles"],
    [X.turtleTop, 2, "reversal", "gets the knees under them and you follow to a ride"],
  ]);
  r.opt(UH, "whizzer-underhook", "Whizzer over the underhook and pummel inside", "grip", {
    req: ["your near elbow free to come over their underhook arm"],
    why: "Their underhook only works while their elbow is inside yours; a whizzer over their arm plus a hip-back pummel replaces it without pulling against their leverage.",
    risk: "You lose cross-face pressure while you pummel.",
    steps: ["Whizzer your near arm over their underhook, elbow tight to their shoulder", "Kick your near hip back and drop your chest onto their shoulder", "Pummel your near forearm inside their elbow and clamp their arm", "Re-crossface with the far hand, chest forward"],
    p: ["underhook", "inside-space"],
  }, [
    [SET, 4, "success", "stays flat as you swim"],
    [UH, 2, "stuffed", "tightens the underhook and keeps it"],
    [X.turtleTop, 2, "partial", "uses your swim to turn onto the knees"],
  ]);
  r.opt(UH, "switch-ns", "Switch to north-south away from the underhook", "transition", {
    g: "t.side-to-ns", req: ["their hips have not chased your head"],
    why: "Moving to their head side puts you behind the underhook; it is blocked at the head.",
    risk: "If you walk while their elbow is deep, they get to the knees.",
    steps: ["Post a hand on the far hip and climb the head", "Lower chest onto their upper chest", "Control both arms with elbows tight"],
    p: ["angle", "pressure"],
  }, [
    ["sit.ns.top.settled", 4, "success", "stuck as you step around"],
    [X.turtleTop, 2, "partial", "turns to knees as you step"],
    [FR, 1.5, "stuffed", "builds a frame across your neck"],
  ]);
  r.opt(UH, "ride-turn", "Follow the turn to the back (turtle ride)", "transition", {
    g: "t.side-to-turtle-ride", req: ["their chest turning toward you with head past your shoulder"],
    why: "When you cannot stop the turn, go with it and look for hooks instead of losing position.",
    risk: "If you commit to the ride too late they come up and stand.",
    steps: ["Slide your chest to their back as they turn", "Hook the far leg with your near leg", "Seatbelt over/under the head"],
    p: ["back-line", "chain"],
  }, [
    [X.turtleTop, 5, "success", "completes the turn to turtle"],
    [X.neutral, 2, "countered", "gets one knee up and stands, clearing you"],
  ]);
  r.blk(UH, "pull-the-arm", "Rip the underhook arm out by pulling it", "low-percentage", "Pulling a deep underhook against their leverage wastes your strength; they simply re-thread.", "Block the elbow with a crossface and move your hips first.");
  r.blk(UH, "sit-up", "Sit back onto your heels", "dangerous", "Raising your chest to \"look\" lets them roll and escape to a stand or sweep you.", "Keep your chest over their shoulder.");
  r.thr(UH, "knees", "Turn in to the knees", 5, X.turtleTop, "hips shift to your near side and the underhook hand reaches for your back", ["crossface-sprawl", "ride-turn", "switch-ns"]);
  r.thr(UH, "roll-over", "Run the pipe / roll you over the far shoulder", 2, X.openBottom, "they drive their chest into your torso and kick their hips out", ["crossface-sprawl", "whizzer-underhook"]);

  // ---------------------------------------------------------------- framed
  r.sit(FR, "side.top", "Side control: they are framing",
    "One forearm is across your neck or jaw and the other on your near hip. The hips are creating space; their knees are trying to come between you.",
    "Frames are weak to rotation and to attacking the framing arm, so attack the arm or move to where the frame is absent.",
    { init: "contested", danger: 1, them: ["forearm on my neck", "hand on my near hip"], p: ["frames", "isolate", "angle"] });
  r.opt(FR, "strip-neck-frame", "Strip the neck frame and re-crossface", "grip", {
    req: ["your head is low", "their frame elbow is not locked straight"],
    why: "Dropping the shoulder past the frame forces the wrist off the neck and rebuilds the cross-face.",
    risk: "If you shift weight to your hands, they replace the frame and shrimp.",
    steps: ["Tuck your chin and drop your head under the frame wrist", "Slide your cross-face arm across their face and push the wrist aside", "Drive your shoulder into their jaw and settle"],
    p: ["frames", "head-position"],
  }, [
    [SET, 5, "success", "cannot hold the frame against the head drop"],
    [SH, 2, "stuffed", "uses the moment to hip-escape"],
    [FR, 2, "partial", "swaps frames and keeps them in place"],
  ]);
  r.opt(FR, "attack-frame-kimura", "Attack the framing arm: kimura grip", "transition", {
    g: "t.side-kimura-grip", req: ["their far wrist reachable", "framing elbow is above your shoulder line"],
    why: "A framing arm that straightens becomes an armbar and a bent arm a kimura; the frame is a gift.",
    risk: "Reaching under your own head support can cost the pin.",
    steps: ["Cup the framing wrist", "Slide your other hand under the elbow and into a figure-four", "Pin their elbow against their ribs while you rotate hips forward"],
    p: ["isolate", "chain"],
  }, [
    [KG, 4, "success", "keeps the frame as you grab it"],
    [SH, 3, "stuffed", "drops the frame and hip-escapes away"],
  ]);
  r.opt(FR, "walk-ns-past-frame", "Walk to north-south around the frames", "transition", {
    g: "t.side-to-ns", why: "North-south removes the hip frame and the neck frame at the same time; they have no direction to frame.",
    risk: "A slow walk gives them time to turn.",
    steps: ["Keep the head tie with your far hand", "Step your near foot back and circle with small steps", "Clamp both arms to your chest on arrival"],
    p: ["angle", "pressure"], req: ["you can keep chest weight on them while stepping"],
  }, [
    ["sit.ns.top.settled", 4, "success", "has no frame on the new side"],
    [X.turtleTop, 2, "partial", "turns to knees"],
    [SH, 2, "stuffed", "stiff-arms and slides the hips out"],
  ]);
  r.opt(FR, "kob-over-frame", "Knee on belly over the hip frame", "transition", {
    g: "t.kob-from-side", req: ["their near hand is on your hip rather than your knee"],
    why: "KOB steps over the hip frame; the knee goes to the belly, not the hip.",
    risk: "Their forearm becomes a knee-line shove if you step slowly.",
    steps: ["Grip their far hip with your far hand", "Slide the near shin across the belly", "Pin the near arm with your weight, toes pointed away"],
    p: ["pressure", "weight-distribution"],
  }, [
    ["sit.kob.top.settled", 4, "success", "framing arm collapses under pressure"],
    ["sit.kob.top.pushing-knee", 3, "partial", "converts the frame into a knee push"],
  ]);
  r.blk(FR, "arm-vs-frame", "Push through the frame with your arms", "low-percentage", "Pushing a frame with arms costs strength and lets them grow the gap; weight and angle beat strength.", "Use head position and hip pressure.");
  r.blk(FR, "neck-crank-the-frame", "Twist their head to relieve the frame", "illegal", "Cranking the neck is a spinal lock; illegal for IBJJF white belts (row 22), illegal in ADCC, and an injury risk.", "Use the cross-face as a pin, not a crank.", undefined, "XXX");
  r.thr(FR, "shrimp", "Shrimp away and insert the knee", 4, X.halfTop, "frame straightens and hips shift away", ["strip-neck-frame", "walk-ns-past-frame", "attack-frame-kimura"]);
  r.thr(FR, "elbow-through", "Push the far elbow under your arm", 2, UH, "far hand starts working under your armpit", ["strip-neck-frame", "kob-over-frame"]);

  // ---------------------------------------------------------------- shrimping
  r.sit(SH, "side.top", "Side control: they are escaping their hips",
    "Their hips are turned away, near knee beginning to appear between your hip and their torso. You can feel the pin getting loose.",
    "Close the gap before the knee gets in: follow the hips, or switch to a position the escape does not reach.",
    { init: "them", danger: 2, them: ["knee shield forming", "frame on hip"], p: ["hip-mobility", "distance", "pressure"] });
  r.opt(SH, "follow-hips", "Follow the hips, pinch the knees and re-settle", "retention", {
    why: "A shrimp creates one gap per move; follow each one with your hip.",
    risk: "If you follow without a cross-face they can finish the rotation and reguard.",
    steps: ["Slide your hip back to their hip as they shift", "Pin the near knee to the mat with your elbow/thigh", "Re-establish the cross-face", "Keep your toes on the ground"],
    p: ["distance", "pressure"],
  }, [
    [SET, 5, "success", "is stuck as the hip returns"],
    [SH, 2, "partial", "keeps shrimping, still gap-making"],
    [X.halfTop, 2, "stuffed", "gets the knee shield in and reaches half guard"],
  ]);
  r.opt(SH, "knee-slice-pass", "Cut the knee line: knee slide to half guard top", "pass", {
    req: ["their knee shield is between your hip and theirs"],
    why: "If you cannot stop the knee, pass it: block the shield with your hand and slide through to a controlled half guard.",
    risk: "It lets them keep a leg, so you start the pass again from half guard.",
    steps: ["Pin the shield knee with your near hand", "Slide your shin over their thigh, hip low", "Cross-face and underhook as you land"],
    p: ["knee-line", "head-position"],
  }, [
    [X.halfTop, 4, "success", "has the shield pinned"],
    [X.openBottom, 2, "reversal", "gets the knee between us and rolls you out, you land in guard"],
  ]);
  r.opt(SH, "step-over-mount", "Step to mount before the knee shield closes", "transition", {
    g: "t.side-to-mount", req: ["their near knee has not yet cleared your hip"],
    why: "Shrimping exposes the hips; if the near knee has not arrived, mount takes the space they were making.",
    risk: "A hurried step leaves your foot trapped.",
    steps: ["Pinch their near arm", "Slide the near knee across the belt line", "Bring the other leg over and drop your hips"],
    p: ["position-first", "pressure"],
  }, [
    ["sit.mount.top.settled", 4, "success", "is mid-shrimp when you step"],
    [X.halfTop, 3, "countered", "traps the stepping leg with knees"],
  ]);
  r.opt(SH, "walk-ns-away", "Walk to north-south away from the knee", "transition", {
    g: "t.side-to-ns", why: "The shrimp is a hip escape; north-south removes the hips from reach.",
    risk: "If your head control is weak they follow to turtle.",
    steps: ["Cup the far shoulder", "Circle with small steps, chest down", "Clamp their arms with your elbows"],
    p: ["angle", "pressure"],
  }, [
    ["sit.ns.top.settled", 4, "success", "loses the hip frame when you leave the hip"],
    [X.turtleTop, 2, "partial", "turns to knees in the gap"],
  ]);
  r.blk(SH, "chase-with-hands", "Grab at the hip to chase it", "low-percentage", "Hands alone cannot hold a hip that is already moving; they just open more space.", "Use your hip and chest weight.");
  r.thr(SH, "reguard", "Complete the shrimp and recover half guard", 5, X.halfTop, "knee shield between you and hip rotation finished", ["follow-hips", "knee-slice-pass", "step-over-mount"]);

  // ---------------------------------------------------------------- arm-triangle set
  r.sit(AT, "side.top", "Side control: near arm trapped beside the neck (head-and-arm)",
    "Their near arm is jammed across or beside their own neck by your shoulder, your arm is under the far side of the neck and hands are connected or close. You are on the side of the trapped arm.",
    "Finish the choke with chest turn and hip walk; do not release the head side shoulder.",
    { you: ["arm under neck", "shoulder pinning their near arm"], them: ["near arm trapped", "frame on hip"], p: ["isolate", "pressure", "head-position"] });
  r.opt(AT, "finish", "Finish the head-and-arm choke", "submission", {
    g: "s.arm-triangle-side", req: ["hands locked (gable, S-grip or wrist)", "head and trapped arm on the same side of your chest"],
    why: "The shoulder compresses one carotid and their own arm the other. Control the head and the choke is mostly mechanical.",
    risk: "If you rotate toward the wrong side or lose the shoulder, the arm slips out and they escape to the knees.",
    steps: ["Seal the hands behind the neck", "Walk your hips toward their head until square, 90 degrees to their body", "Keep their shoulder pinned to their ear with your head", "Squeeze with the shoulder and chest; keep the elbow tight and do not lift it"],
    p: ["pressure", "isolate"],
  }, [
    ["sit.side.top.tap-arm-triangle-side", 5, "success", "taps or loses consciousness warning in a few seconds"],
    [AT, 2, "stuffed", "bridges to keep the arm from the neck and stalls the squeeze"],
    [UH, 2, "countered", "frees the trapped arm and gets underhook", "Never let the trapped arm retreat past the ear."],
  ]);
  r.opt(AT, "walk-to-square", "Walk the hips to the head before squeezing", "transition", {
    req: ["hands already locked", "you are still low"],
    why: "The squeeze is weak from a parallel angle; walking to 90 degrees drives the shoulder into the carotid.",
    risk: "Stepping while loosely connected lets the arm slide out.",
    steps: ["Small steps toward their head, keep head low", "Chest to their ribs, hips just past their head line", "Re-lock and tighten the grip"],
    p: ["angle", "pressure"],
  }, [
    [AT, 4, "success", "stays pinned; the angle is improved"],
    [UH, 2, "countered", "slips the trapped arm during the step"],
  ]);
  r.opt(AT, "drop-to-kesa", "Use the trap to settle into kesa gatame", "transition", {
    g: "t.side-to-kesa", req: ["trapped arm stays under your armpit"],
    why: "If the choke stalls, kesa keeps the arm trapped and sets up armlocks.",
    risk: "You leave the choke if they relax the arm.",
    steps: ["Slide your hip under their shoulder", "Trap the arm against your ribs", "Posture low, legs wide"],
    p: ["position-first", "chain"],
  }, [
    ["sit.kesa.top.arm-trapped", 4, "success", "does not follow the hip"],
    [SET, 2, "partial", "recovers the arm so you reset to side control"],
  ]);
  r.blk(AT, "yank-neck", "Yank their head with the choking arm", "illegal", "Lifting the head against a trapped arm without compression is a spinal lock; illegal at IBJJF white (row 22) and in ADCC.", "Finish with the shoulder pressure and hip walk.", undefined, "XXX");
  r.blk(AT, "wrong-side", "Go to their other side to finish", "low-percentage", "Moving to the free-arm side removes the shoulder from the carotid and frees the trapped arm.", "Finish from the side of the trapped arm.");
  r.thr(AT, "bridge-out", "Bridge and hip-escape toward the trapped arm", 4, UH, "their hips lift and their free arm shoves your hip", ["finish", "walk-to-square"]);

  // ---------------------------------------------------------------- kimura trap web
  r.sit(KG, "side.kimura.top", "Kimura trap: grip set",
    "Your figure-four is on their far wrist; their elbow is close to their head and pinned against their ribs or the mat, your chest is high over their shoulder and your hips are low. Everything they do now answers a different branch.",
    "Do not finish yet: read where their elbow goes and take the branch. Keep their far shoulder pinned.",
    { you: ["figure-four on far wrist", "chest over their shoulder"], them: ["far arm trapped", "near hand framing"], p: ["isolate", "dilemma", "chain"] });
  r.opt(KG, "read-bent", "Rotate the bent arm: kimura", "submission", {
    g: "t.kimura-finish", req: ["elbow bent about 90 degrees", "their shoulder pinned to the mat"],
    why: "A bent arm that cannot straighten is the kimura. Rotation comes from your hips, not just the grip.",
    risk: "Jerking or cranking the shoulder injures; ramp the pressure.",
    steps: ["Pin the elbow close to their ribs", "Pull the wrist toward their back by rotating your hips and chest", "Lift the elbow slightly and keep their shoulder from rolling with you", "Stop at the tap"],
    p: ["isolate", "fulcrum"],
  }, [
    ["sit.side.kimura.top.tap-kimura", 4, "success", "has no way to straighten the arm"],
    [KAS, 2.5, "partial", "straightens the arm to defend, opening the armbar"],
    [KLK, 2, "countered", "clasps the hands to stop the rotation"],
  ]);
  r.opt(KG, "read-straight", "Step to the head for the armbar", "transition", {
    g: "t.kimura-armbar", req: ["elbow straightening toward your hip"],
    why: "When the arm straightens, the kimura cannot turn; switch to the armbar before they re-bend.",
    risk: "Stepping over too early gives up chest control and they can roll.",
    steps: ["Keep the wrist grip, pin the arm to your chest", "Step your near leg to their head, knee on the neck side", "Swing the other leg over and sit close"],
    p: ["fulcrum", "chain"],
  }, [
    [KAS, 5, "success", "extends the arm; you follow the line"],
    [KG, 2, "stuffed", "re-bends the elbow and holds the wrist"],
  ]);
  r.opt(KG, "read-away", "Take the back as they turn away", "back-take", {
    g: "t.kimura-back-take", req: ["their shoulder is turning to the mat", "you can keep the kimura grip while moving"],
    why: "Defenders often turn their back to escape; if they do, the grip becomes a seatbelt.",
    risk: "If the arm releases, they may reach their knees and stand.",
    steps: ["Keep the wrist while you slide your chest to their back", "Pull their wrist across your own chest, hook with the near leg", "Switch to seatbelt as they commit"],
    p: ["back-line", "dilemma"],
  }, [
    [X.seatbeltTop, 4, "success", "turns and lets you slide in"],
    [X.turtleTop, 2, "partial", "ends on elbows and knees with you on the top"],
    [X.neutral, 1.5, "countered", "pops to the feet and clears the grip"],
  ]);
  r.opt(KG, "read-in", "Step over to mount as they turn into you", "transition", {
    g: "t.kimura-to-mount", req: ["their chest turning toward you"],
    why: "A defender turning in hands you the mount; the trapped arm keeps them from framing.",
    risk: "Slow footwork lets them catch the leg with knees.",
    steps: ["Keep the arm pinned", "Swing your near leg over the hips", "Land the knees tight and re-establish the kimura grip from mount"],
    p: ["position-first", "chain"],
  }, [
    ["sit.mount.top.settled", 4, "success", "turns into you; the leg passes cleanly"],
    [X.halfTop, 2, "countered", "traps the leg as you cross"],
  ]);
  r.opt(KG, "read-shrimp", "Walk to north-south as they hip-escape", "transition", {
    g: "t.kimura-to-ns", req: ["their hips are moving away"],
    why: "A shrimp leaves the hip you are riding; north-south keeps the grip and removes the escape route.",
    risk: "The kimura grip must not drop while walking.",
    steps: ["Keep the wrist figure-four", "Walk around the head with small steps", "Drop chest on the ribs, pull the wrist to your chest"],
    p: ["angle", "pressure"],
  }, [
    ["sit.ns.top.settled", 4, "success", "shrimps into the walk"],
    [KSH, 2, "stuffed", "keeps moving and breaks your grip"],
  ]);
  r.opt(KG, "tighten-grip", "Adjust the grip: take the second hand under the elbow", "grip", {
    why: "A loose figure-four is useless. Reset the hands before the opponent reacts.",
    risk: "If you reset slowly they can use the time to turn.",
    steps: ["Pin the wrist with your palm", "Re-thread the lower hand under their elbow", "Re-lock and re-establish chest weight"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [KG, 5, "success", "is flat while you adjust"],
    [KLK, 2, "countered", "locks hands as you re-grip"],
    [KSH, 1.5, "partial", "shrimps in the pause"],
  ]);
  r.blk(KG, "rip-the-elbow", "Yank the elbow up to kimura", "dangerous", "Lifting the elbow without pinning the shoulder tears the shoulder joint and lets them roll out; use rotation of the wrist toward the back.", "Pin the shoulder, rotate through the torso.");
  r.blk(KG, "release-chest", "Sit up to look at the arm", "low-percentage", "Lifting your chest frees their shoulder, hips and head; the whole web collapses.", "Keep the chest on their shoulder.");
  r.thr(KG, "straighten", "Straighten the arm to avoid the kimura", 4, KAS, "elbow slides away from the ribs and the hand pushes", ["read-straight", "read-bent"]);
  r.thr(KG, "clasp", "Clasp their hands or grab their own belt", 3, KLK, "free hand wraps onto the trapped wrist", ["tighten-grip", "read-shrimp"]);
  r.thr(KG, "turn-in", "Turn into you to frame", 2, KTI, "shoulders rotating toward you", ["read-in", "read-bent"]);

  r.sit(KEB, "side.kimura.top", "Kimura trap: elbow bent, shoulder pinned",
    "The arm is bent at roughly 90 degrees behind or beside the head and your figure-four is tight. Their free hand may be pushing your hips but cannot straighten the arm.",
    "Finish smoothly: rotation through the hips, not a jerk.",
    { you: ["figure-four", "far elbow pinned"], them: ["bent arm", "free hand posting"], p: ["fulcrum", "isolate"] });
  r.opt(KEB, "finish", "Finish the kimura (ude garami)", "submission", {
    g: "s.kimura", req: ["their shoulder is flat on the mat", "elbow stays at about 90 degrees"],
    why: "With the arm bent and the shoulder pinned, the rotation locks the shoulder in a fulcrum.",
    risk: "A fast crank can injure the shoulder; slow pressure is also more reliable.",
    steps: ["Sit your hips toward their head", "Pull the wrist toward their back while the elbow stays close to their ribs", "Chest keeps their torso from rolling", "Stop at the tap"],
    p: ["isolate", "fulcrum"],
  }, [
    ["sit.side.kimura.top.tap-kimura", 5, "success", "taps"],
    [KTA, 2, "partial", "rolls toward the hurt shoulder and turns away"],
    [KAS, 1.5, "countered", "pushes the elbow straight and escapes rotation"],
  ]);
  r.opt(KEB, "stack-the-hips", "Drop your hips and pin the shoulder harder", "retention", {
    why: "When they roll to relieve the kimura, a tighter pin turns the roll into a tap.",
    risk: "Over-committing weight with a loose grip drops the figure-four.",
    steps: ["Slide your knees close to their ribs", "Lower the chest over their shoulder", "Re-tighten the figure-four"],
    p: ["pressure", "isolate"],
  }, [
    [KEB, 4, "success", "stays bent and flat"],
    [KTA, 2, "partial", "turns to the knees"],
  ]);
  r.opt(KEB, "to-mount-with-kimura", "Step to mount and keep the kimura", "transition", {
    g: "t.kimura-to-mount", why: "If the finish is blocked, step to mount while keeping the grip so they cannot recover.",
    risk: "You may drop the grip while stepping.", steps: ["Hold the wrist, swing the near leg over", "Land in mount with knees tight", "Keep the figure-four as you land in mount"], p: ["position-first", "chain"],
  }, [
    ["sit.mount.top.kimura-grip", 4, "success", "is flat under the step; the figure-four stays on"],
    [X.halfTop, 2, "countered", "traps the leg"],
  ]);
  r.blk(KEB, "crank-fast", "Spike or jerk the wrist back", "dangerous", "A jerk on a loaded shoulder tears the labrum or rotator cuff; kimura is legal but must be applied with control.", "Ramp the pressure and stop at the tap.");
  r.thr(KEB, "roll", "Roll toward the grip to relieve it", 4, KTA, "shoulder rotates toward the bent arm and the hips lift", ["finish", "stack-the-hips"]);

  r.sit(KAS, "side.kimura.top", "Kimura trap: arm straightening",
    "Their elbow has pushed straight and is extending toward your hips or away from their body; the kimura cannot turn it anymore. Your figure-four still holds the wrist.",
    "Take the armbar now, before they re-bend the elbow.",
    { you: ["wrist control", "chest over the shoulder"], them: ["straightening arm"], p: ["fulcrum", "isolate", "dilemma"] });
  r.opt(KAS, "armbar", "Step over the head and armbar", "submission", {
    g: "s.armbar-side", req: ["their arm is past 150 degrees", "your knee near their neck"],
    why: "A straightened arm is the armbar; the kimura grip becomes the wrist control.",
    risk: "If your hips are not tight to their shoulder the elbow slips out and you lose the pin.",
    steps: ["Pin their palm to your chest with the thumb up", "Swing the far leg over the head, heel to their ribs", "Sit back, knees together, thumb up and hips elevated"],
    p: ["fulcrum", "heel-line"],
  }, [
    ["sit.side.kimura.top.tap-armbar", 4, "success", "has no way to bend the elbow"],
    [KG, 2, "stuffed", "re-bends the elbow and clasps"],
    [KTI, 1.5, "countered", "turns into you and stacks"],
  ]);
  r.opt(KAS, "back-to-kimura", "Re-bend the elbow with a wrist pull", "grip", {
    why: "If the extension is partial, a small pull re-bends it into kimura range.",
    risk: "Pulling hard when the arm is straight stretches the elbow wrong.",
    steps: ["Rotate your grip palm down", "Drag the wrist toward their ribs", "Hips follow the pull"],
    p: ["isolate", "chain"],
  }, [
    [KEB, 3, "success", "does not straighten again"],
    [KAS, 2, "partial", "stiffens the arm"],
  ]);
  r.opt(KAS, "ns-armbar", "Walk around the head for the north-south armbar", "submission", {
    g: "s.armbar-ns", req: ["the wrist is still in the figure-four", "their arm is straight enough to extend"],
    why: "If the near-side step-over is blocked by their head or shoulder, walking around the head keeps the wrist and turns the same grip into the north-south armbar.",
    risk: "Walking with a loose wrist lets them re-bend the elbow; keep the wrist pinned to your chest.",
    steps: ["Keep the figure-four on the wrist, thumb up", "Walk your feet around their head until your hips are beside their shoulder", "Sit back with the arm across your hips and pinch your knees", "Lift the hips slowly into the elbow"],
    p: ["fulcrum", "chain", "angle"],
  }, [
    ["sit.ns.top.tap-armbar-ns", 3, "success", "cannot re-bend the elbow during the walk"],
    [KAS, 2, "stuffed", "re-bends the elbow and pulls it to the chest"],
    [KTI, 1.5, "countered", "turns into you and stacks"],
  ]);
  r.blk(KAS, "force-the-elbow", "Stand and drag the arm over your knee", "dangerous", "Hyperextension with leverage and no control can break the elbow before the tap.", "Armbar with hips and wrist, slow.");
  r.thr(KAS, "rebend", "Re-bend and clasp", 4, KG, "elbow starts to tuck while your grip is loose", ["armbar", "back-to-kimura"]);

  r.sit(KTA, "side.kimura.top", "Kimura trap: they are turning away",
    "Their shoulders have rotated toward the mat, hips lifted, trying to roll away from the arm. Your figure-four is still on the wrist.",
    "A defender who turns away shows the back: take it.",
    { you: ["figure-four"], them: ["rolling away"], p: ["back-line", "dilemma"] });
  r.opt(KTA, "back-take", "Take the back with the grip", "back-take", {
    g: "t.kimura-back-take", req: ["hips behind their shoulder"],
    why: "The grip traps the near arm so they cannot hand-fight the seatbelt.",
    risk: "Losing the wrist frees them to come to the knees.",
    steps: ["Slide your chest to their back", "Feed the wrist across your chest into a seatbelt", "Hook the near leg"],
    p: ["back-line"],
  }, [
    [X.seatbeltTop, 4, "success", "continues to turn"],
    [X.turtleTop, 2, "partial", "ends on knees"],
    [X.neutral, 1.5, "countered", "stands up"],
  ]);
  r.opt(KTA, "kimura-from-turtle", "Keep the kimura and finish the rolled arm", "submission", {
    g: "s.kimura", req: ["the wrist is still bent behind their back"],
    why: "A turning defender often leaves the arm bent behind them.",
    risk: "If they stand, the angle is lost.",
    steps: ["Pull the wrist toward their spine", "Keep your chest on their upper back", "Slow rotation"],
    p: ["isolate"],
  }, [
    ["sit.side.kimura.top.tap-kimura", 3, "success", "turns with the arm trapped"],
    [X.turtleTop, 2, "partial", "reaches the knees and clears the arm"],
  ]);
  r.opt(KTA, "armbar-turn", "Armbar the turning arm", "submission", {
    g: "s.armbar-side", req: ["their near wrist stays in the figure-four", "their elbow straightens as they turn"],
    why: "A defender who turns away often straightens the trapped arm to clear it; the wrist is already controlled, so the step-over is the finish.",
    risk: "If the elbow stays bent, the armbar is a stack; re-bend to the kimura.",
    steps: ["Keep the wrist pinned to your chest, thumb up", "Step the near leg over their head as the shoulder turns", "Pinch your knees and sit back", "Lift your hips into the elbow"],
    p: ["fulcrum", "chain", "dilemma"],
  }, [
    ["sit.side.kimura.top.tap-armbar", 3, "success", "straightens the arm to escape the turn"],
    [KTA, 2, "stuffed", "keeps the elbow bent and turns the shoulder"],
    [X.turtleTop, 2, "partial", "turns to the knees; you ride"],
  ]);
  r.thr(KTA, "stand", "Come to knees and stand", 3, X.neutral, "knees under hips and head lifting", ["back-take"]);

  r.sit(KTI, "side.kimura.top", "Kimura trap: they turn into you",
    "They have turned their chest toward you with the trapped arm between your bodies; their legs are opening toward guard recovery.",
    "Step to mount before the legs close around you.",
    { you: ["figure-four"], them: ["chest turned toward me"], p: ["position-first", "chain"] });
  r.opt(KTI, "mount", "Step over to mount", "transition", {
    g: "t.kimura-to-mount", req: ["your near knee clear of their hips"],
    why: "Their turn closes their frames; mount is available.",
    risk: "If you lift your chest, the guard recovers.",
    steps: ["Pin the arm", "Lift the near knee and swing over", "Land your hips on their belt"],
    p: ["position-first"],
  }, [
    ["sit.mount.top.settled", 4, "success", "has no knee shield yet"],
    [X.halfTop, 3, "countered", "has already closed the legs"],
  ]);
  r.opt(KTI, "kimura-from-mount", "Keep the grip for a kimura from the top", "submission", {
    g: "s.kimura", req: ["their elbow is still bent"],
    why: "The figure-four is already on; the turn rotates the shoulder toward you.",
    risk: "Over-rotating without the shoulder pinned gives them a roll.",
    steps: ["Keep their shoulder against the mat", "Rotate the wrist toward their hips", "Hold at the tap"],
    p: ["isolate"],
  }, [
    ["sit.side.kimura.top.tap-kimura", 3, "success", "cannot straighten"],
    [KTI, 2, "stuffed", "pushes your hips and holds the position"],
  ]);
  r.opt(KTI, "armbar-in", "Armbar as they turn in", "submission", {
    g: "s.armbar-side", req: ["their trapped arm extends inside your chest", "you can keep the wrist"],
    why: "Turning in to frame often straightens the trapped arm across your body; the armbar is available before the legs close.",
    risk: "If the arm stays bent, stepping over gives up the mount; keep the kimura grip.",
    steps: ["Keep the wrist pinned to your chest, thumb up", "Step the near leg over their head as they turn", "Pinch your knees and sit back", "Lift your hips into the elbow"],
    p: ["fulcrum", "chain", "position-first"],
  }, [
    ["sit.side.kimura.top.tap-armbar", 2.5, "success", "extends the arm as they turn in"],
    [KTI, 2, "stuffed", "keeps the elbow bent and turns into you"],
    [X.halfTop, 1.5, "countered", "closes the legs before the step"],
  ]);
  r.thr(KTI, "guard", "Turn fully in and reguard", 4, X.halfTop, "knees rising between your hips", ["mount"]);

  r.sit(KSH, "side.kimura.top", "Kimura trap: they are shrimping away",
    "Their hips are moving away from you, bringing the trapped arm with them and risking breaking your figure-four.",
    "Go to north-south and keep the arm.",
    { init: "them", danger: 1, you: ["figure-four"], them: ["hip escape"], p: ["angle", "distance"] });
  r.opt(KSH, "ns", "Walk to north-south with the grip", "transition", {
    g: "t.kimura-to-ns", req: ["figure-four still intact"],
    why: "They leave their hip; the figure-four goes with you to north-south where the kimura is stronger.",
    risk: "Drop the grip and the escape is complete.",
    steps: ["Keep chest weight on their shoulder", "Circle your hips around their head", "Pull the wrist toward your chest"],
    p: ["angle", "pressure"],
  }, [
    ["sit.ns.top.settled", 4, "success", "does not outrun the walk"],
    [X.halfTop, 2, "countered", "gets the knee in and recovers"],
  ]);
  r.opt(KSH, "follow-hip", "Close the gap with your hip and re-pin", "retention", {
    why: "Shrimps need a gap; fill it and the kimura holds.",
    risk: "You lose the angle for the walk.",
    steps: ["Slide your hip with theirs", "Pin their near knee", "Re-set the cross-face"],
    p: ["distance", "pressure"],
  }, [
    [KG, 4, "success", "is slowed by the hip pin"],
    [X.halfTop, 3, "stuffed", "wins the knee and the hips"],
  ]);
  r.opt(KSH, "finish", "Finish the kimura as they shrimp", "submission", {
    g: "s.kimura", req: ["the figure-four is still tight", "their shoulder is still on the mat"],
    why: "A shrimp moves the hips, not the shoulder; if the grip is tight, rotating the wrist finishes while they are still flat.",
    risk: "If the shoulder lifts, the rotation turns into a roll; re-pin with your chest first.",
    steps: ["Keep your chest on their shoulder", "Pull the wrist toward their back in a slow arc", "Follow their hip with your knee", "Stop at the tap"],
    p: ["isolate", "fulcrum", "pressure"],
  }, [
    ["sit.side.kimura.top.tap-kimura", 2.5, "success", "cannot turn the shoulder under the chest"],
    [X.halfTop, 2, "countered", "completes the shrimp and breaks the grip"],
    [KSH, 1.5, "partial", "stalls the rotation but keeps the grip"],
  ]);
  r.thr(KSH, "reguard", "Finish the shrimp", 5, X.halfTop, "knees across and hip lifted", ["ns", "follow-hip"]);

  r.sit(KWP, "side.kimura.top", "Americana set: wrist pinned to the mat",
    "Their far wrist is pinned flat beside their head and your other hand is under the elbow into a figure-four. The elbow is low and trapped by your forearm.",
    "Keep the wrist glued to the mat and drag it toward their hip while the elbow lifts; the shoulder rotates like a paintbrush. Do not push the elbow toward the head.",
    { you: ["wrist pin", "figure-four under the elbow"], them: ["bridging", "frame on hip"], p: ["isolate", "fulcrum"] });
  r.opt(KWP, "finish", "Finish the americana", "submission", {
    g: "s.americana", req: ["wrist stays flat on the mat", "elbow bent about 90 degrees"],
    why: "The wrist stays on the mat while the elbow lifts and the hand travels to their hip: that is the paintbrush shoulder rotation.",
    risk: "If the wrist lifts off the mat the rotation goes to the elbow, and pushing the elbow toward the head removes the angle.",
    steps: ["Pin the wrist with your palm", "Drag the wrist along the mat toward their hip while the elbow lifts", "Keep the figure-four tight", "Stop at the tap"],
    p: ["isolate", "fulcrum"],
  }, [
    ["sit.side.kimura.top.tap-americana", 4, "success", "has no escape"],
    [KEB, 2, "partial", "pulls the wrist out and bends the elbow tightly (a kimura chance)"],
    [UH, 1.5, "countered", "slides the hand out and takes the underhook"],
  ]);
  r.opt(KWP, "switch-to-kimura", "Switch to the kimura as they pull the hand", "transition", {
    g: "t.kimura-finish", why: "A pulled hand rotates the wrist into a kimura grip.",
    risk: "Time lost resetting.", steps: ["Cup the wrist as it moves", "Thread your arm to figure-four", "Rotate into a kimura"], p: ["chain", "isolate"],
  }, [
    [KEB, 4, "success", "keeps the bent arm"],
    [UH, 2, "countered", "frees the arm"],
  ]);
  r.opt(KWP, "armbar", "Step over for the armbar if the elbow lifts", "submission", {
    g: "s.armbar-side", req: ["the elbow comes off the mat", "the wrist is still pinned"],
    why: "An elbow that lifts to escape the americana is the armbar; the wrist pin becomes the grip and the leg steps over.",
    risk: "If the wrist is not pinned, the armbar is a stack; keep the thumb up.",
    steps: ["Keep the wrist pinned, thumb up", "Step the near leg over their head", "Pinch your knees and slide your hips", "Lift your hips into the elbow"],
    p: ["fulcrum", "chain"],
  }, [
    ["sit.side.kimura.top.tap-armbar", 2.5, "success", "lifts the elbow to escape the shoulder lock"],
    [KWP, 2, "stuffed", "keeps the elbow on the mat"],
    [UH, 1.5, "countered", "pulls the wrist free as you step"],
  ]);
  r.blk(KWP, "lift-the-wrist", "Lift the wrist off the mat while you crank", "dangerous", "A wrist lift moves the stress to the elbow and risks hyperextension.", "Drag along the mat.");
  r.thr(KWP, "pull-out", "Pull the wrist out and underhook", 3, UH, "their hand tries to slide under your armpit", ["finish", "switch-to-kimura"]);

  r.sit(KLK, "side.kimura.top", "Kimura trap: they clasp their hands",
    "Both of their hands are locked together on their chest or belt with the trapped arm inside. Pulling the wrist alone will not break the clasp.",
    "Change the angle: go to north-south or the back, or make them let go by threatening something else.",
    { you: ["figure-four on a clasped hand"], them: ["clasped hands"], init: "contested", p: ["angle", "dilemma"] });
  r.opt(KLK, "ns-kimura", "Walk to north-south and kimura from there", "transition", {
    g: "t.kimura-to-ns", why: "North-south changes the angle so the clasp has no leverage against the rotation.",
    risk: "They may turn to the belly.",
    steps: ["Keep the figure-four", "Circle your hips around the head", "Pull toward your far hip"],
    p: ["angle"],
  }, [
    ["sit.ns.top.settled", 4, "success", "keeps the clasp"],
    [X.turtleTop, 2, "partial", "turns on the knees"],
  ]);
  r.opt(KLK, "switch-kesa-pry", "Move to kesa and pry the clasp with a second hand", "transition", {
    g: "t.side-to-kesa", why: "From kesa you have a free hand to split the clasp at the pinky side without bending fingers.",
    risk: "You lose the grip.", steps: ["Slide to kesa", "Split the clasp at the pinky side with your palm/wrist, not by bending fingers", "Grab the wrist again"], p: ["isolate", "grip-hierarchy"],
  }, [
    ["sit.kesa.top.settled", 4, "success", "does not follow"],
    [SET, 3, "partial", "holds the clasp and resets"],
  ]);
  r.opt(KLK, "turn-away-back", "Take the back if they turn", "back-take", {
    g: "t.kimura-back-take", req: ["their shoulder turns away"],
    why: "A clasp means both hands are busy; the seatbelt is easy.",
    risk: "They may get to their knees.",
    steps: ["Slide to their back", "Seatbelt around the clasp", "Hook the legs"],
    p: ["back-line"],
  }, [
    [X.seatbeltTop, 4, "success", "turns away and exposes the back"],
    [X.turtleTop, 2, "partial", "reaches knees"],
  ]);
  r.blk(KLK, "pry-fingers", "Bend their fingers back to open the clasp", "illegal", "Bending fingers back is illegal at IBJJF white belt (row 24).", "Pry the pinky side or change the angle.");
  r.thr(KLK, "stall", "Hold the clasp and shrimp out", 3, X.halfTop, "elbows locked in", ["ns-kimura", "switch-kesa-pry"]);

  // ---------------------------------------------------------------- terminals (you win)
  r.term("sit.side.top.tap-arm-triangle-side", "side.top", "Tap: head-and-arm choke from side control",
    "The shoulder-and-arm squeeze closes both carotids; they tap.", "you-win", "Kata-gatame / arm triangle from side control.", "s.arm-triangle-side");
  r.term("sit.side.kimura.top.tap-kimura", "side.kimura.top", "Tap: kimura from side control",
    "The arm is rotated behind their back; they tap.", "you-win", "Kimura (ude garami) from the kimura trap.", "s.kimura");
  r.term("sit.side.kimura.top.tap-armbar", "side.kimura.top", "Tap: armbar from the kimura trap",
    "The straightened arm is extended over your hips; they tap.", "you-win", "Armbar from side control via the kimura branch.", "s.armbar-side");
  r.term("sit.side.kimura.top.tap-americana", "side.kimura.top", "Tap: americana from the kimura trap",
    "The wrist is pinned and the elbow is lifted toward the hip; they tap.", "you-win", "Americana from side control.", "s.americana");
}
