import { Region, X } from "./dsl.ts";

/** Side control from the bottom: survive, frame, reguard or come to the knees. */
export function sideBottom(r: Region) {
  const FLAT = "sit.side.bottom.flat";
  const FR = "sit.side.bottom.framed";
  const UH = "sit.side.bottom.underhook-in";
  const HT = "sit.side.bottom.hips-turned";
  const KT = "sit.side.bottom.kimura-trapped";
  const AT = "sit.side.bottom.arm-triangle-threat";
  const NW = "sit.side.bottom.ns-walking";
  const TOP = "sit.side.top.settled";
  const NSB = "sit.ns.bottom.pinned";

  r.sit(FLAT, "side.bottom", "Side control bottom: flat and pinned",
    "You are flat on your back, their chest across yours, cross-face turning your head away, near hip pinned. Your elbows have drifted away from your ribs and you have no frames yet.",
    "Do not strain: build frames and elbow-to-knee connection first; each second flat is a second for them to choose an attack.",
    { init: "them", danger: 2, you: [], them: ["cross-face", "near underhook or hip control"], p: ["frames", "elbow-knee", "hip-mobility"] });
  r.opt(FLAT, "frame", "Build frames: forearm to the neck, forearm to the hip", "frame", {
    req: ["elbows pulled back inside your ribs", "your chin turned toward them"],
    why: "Frames are bones against bone; they hold space against weight without using muscle. Everything else in this position needs a frame first.",
    risk: "Pushing through straight arms gets the arm trapped (kimura or armbar) or pulled across your face.",
    steps: ["Turn your chin toward them and slide the near forearm across their neck/jaw, not a push", "Place the far forearm against their near hip", "Keep both elbows tight to your own ribs", "Keep your knees up and feet flat"],
    p: ["frames", "elbow-knee"],
  }, [
    [FR, 5, "success", "settles for pressure while you frame"],
    [FLAT, 2, "stuffed", "drives your head away and strips the frame"],
    [KT, 1.5, "countered", "grabs the framing wrist as it goes out"],
  ]);
  r.opt(FLAT, "dig-underhook", "Dig the near underhook", "grip", {
    g: "t.side-underhook-to-knees", req: ["near elbow free", "their chest not flush with your arm"],
    why: "The underhook is the entry to knees and to your guard; you get it if they leave a gap at the armpit.",
    risk: "Reaching without a frame lets them hit the cross-face and cover the arm.",
    steps: ["Bring the near elbow tight to your ribs", "Slide the hand under their near armpit toward their back", "Turn onto the near hip and drive the shoulder under them"],
    p: ["underhook", "elbow-knee"],
  }, [
    [UH, 3, "success", "leaves a gap at the armpit"],
    [FLAT, 3, "stuffed", "squashes the arm with the cross-face"],
    [KT, 1.5, "countered", "turns the extended arm into a kimura grip"],
  ]);
  r.opt(FLAT, "bridge-roll", "Trap the near arm and bridge-roll (upa from side)", "escape", {
    g: "t.side-bridge-roll", req: ["their near arm trapped against your chest", "their hips close to yours"],
    why: "A sudden bridge into the pinned arm turns their weight over their shoulder. It is high-reward, low-percentage unless they are heavy on the shoulder.",
    risk: "If they base wide, you are left exposed and tired; if you turn away you give your back.",
    steps: ["Hug the near arm with both hands and pin it to your chest", "Pin your feet, push your hips up and toward them", "Turn your chest to them and drive over the trapped shoulder", "Land in side control or guard"],
    p: ["kuzushi", "hip-mobility"],
  }, [
    [TOP, 1.5, "success", "has weight on the arm, no base"],
    [FLAT, 4, "stuffed", "sprawls the hips back and bases wide"],
    [X.turtleBottom, 1.5, "partial", "keeps the roll going; you end on hands and knees"],
    [KT, 1, "countered", "steps over and takes a kimura on the exposed arm"],
  ]);
  r.opt(FLAT, "shrimp", "Hip-escape without frames", "escape", {
    req: ["a gap between your hip and theirs"],
    why: "Only works if they relaxed; otherwise it is a good way to lose energy.",
    risk: "Shrimping without a frame drops your head and gives them the underhook or the kimura.",
    steps: ["Plant your feet", "Push off the far foot and slide the hips away", "Replace the frame as you move"],
    p: ["hip-mobility"],
  }, [
    [HT, 2, "success", "gives up space and you slide out"],
    [FLAT, 4, "stuffed", "follows your hip and stays heavy"],
    [NW, 1.5, "countered", "walks toward north-south as your hips move"],
  ]);
  r.opt(FLAT, "turn-in", "Turn to your belly away from the crossface", "escape", {
    req: ["their chest weight not covering your shoulders"],
    why: "Turning away from the crossface and toward turtle is a last resort that keeps you out of the pin, but it shows the back.",
    risk: "Exposes the back, the front headlock or a back-take.",
    steps: ["Pull both knees under you", "Turn away from the crossface, not into the underhook", "Tuck your elbows and chin", "Get to elbows and knees, hands in front of your chest"],
    p: ["back-line", "posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "has no hook yet"],
    [X.backBottom, 2, "countered", "slides a seatbelt over the shoulder as you turn"],
    [FLAT, 2, "stuffed", "drives your chest back to the mat"],
  ]);
  r.opt(FLAT, "protect", "Protect the neck and arms: elbows in, chin tucked", "retention", {
    why: "When you cannot yet move, deny the submission. They will usually stay heavy and make a mistake.",
    risk: "Passive too long and they tire you.",
    steps: ["Pin both elbows to your ribs", "Chin tucked, clasp loosely over your chest", "Keep breathing and look for the gap in their weight"],
    p: ["posture-base", "elbow-knee"],
  }, [
    [FLAT, 4, "success", "shifts weight while you wait"],
    [KT, 1.5, "countered", "peels the loose wrist for a figure-four"],
    [FR, 2, "partial", "relaxes a little, giving you a frame"],
  ]);
  r.blk(FLAT, "push-with-hands", "Push their chest with straight arms", "low-percentage", "Straight arms leak and give them kimura or armbar leverage; strength loses to weight.", "Frame with forearms, elbows in.");
  r.blk(FLAT, "eye-gouge", "Dig fingers into the face or eyes", "illegal", "Eye gouging and face-clawing is illegal in all rule sets and injures.", "Frame on the jaw with the forearm, not fingers.");
  r.blk(FLAT, "grab-fingers", "Bend their fingers to escape", "illegal", "Bending fingers back is illegal at IBJJF white belt (row 24).", "Frame and shrimp.");
  r.thr(FLAT, "kimura", "Take the kimura grip on your far wrist", 4, KT, "far hand slides under your elbow toward your wrist", ["frame", "protect", "dig-underhook"]);
  r.thr(FLAT, "walk-ns", "Walk toward north-south", 3, NW, "their hips start to move toward your head", ["frame", "turn-in"]);
  r.thr(FLAT, "kob", "Knee on belly", 3, "sit.kob.bottom.pinned", "their hip comes up and the near shin slides across your belly", ["frame", "shrimp"]);
  r.thr(FLAT, "mount", "Step over to mount", 2, "sit.mount.bottom.flat", "their near knee lifts and slides across your belly", ["frame", "bridge-roll", "shrimp"]);
  r.thr(FLAT, "arm-triangle", "Trap your near arm and the head", 2, AT, "their shoulder digs onto your near arm beside the neck", ["frame", "dig-underhook", "protect"]);
  r.thr(FLAT, "americana", "Pin your wrist for the americana", 3, "sit.side.bottom.americana-threat", "their hand covers your far wrist and presses it toward the mat beside your head", ["frame", "protect", "dig-underhook"]);

  // ---------------------------------------------------------------- framed
  r.sit(FR, "side.bottom", "Side control bottom: frames in",
    "One forearm is across their neck/jaw without pushing, the other on their near hip. Elbows are tight to your ribs and knees are up; there is a small gap to move into.",
    "Frames hold the space; create angle with the hips and bring the knee between you.",
    { init: "contested", danger: 1, you: ["near forearm on neck", "far forearm on hip"], them: ["cross-face", "hip pressure"], p: ["frames", "hip-mobility", "elbow-knee"] });
  r.opt(FR, "shrimp-knee", "Shrimp and insert the knee shield", "escape", {
    g: "t.side-frame-shrimp", req: ["both frames in place", "their weight on your chest, not on your hips"],
    why: "The shrimp creates the gap; the knee closes it so you can reguard.",
    risk: "If your frame collapses mid-shrimp they take the underhook or kimura.",
    steps: ["Push the hip frame and the neck frame at the same moment you push off the far foot", "Slide the hips away as they move forward", "Bring your near knee between your chest and theirs, shin across their hips"],
    p: ["frames", "hip-mobility"],
  }, [
    [HT, 4, "success", "gives space against the frame"],
    [FR, 2.5, "partial", "follows the hip; the frame holds"],
    [FLAT, 2, "stuffed", "crushes the frame with the cross-face"],
    [KT, 1.5, "countered", "grabs the wrist of the hip frame"],
  ]);
  r.opt(FR, "underhook", "Switch the hip frame to an underhook", "grip", {
    g: "t.side-underhook-to-knees", req: ["their near arm is not wrapped around your head"],
    why: "When they compress the frame, the arm slips under their armpit instead.",
    risk: "You lose the frame and their cross-face hits.",
    steps: ["Slide the hip hand under their armpit", "Turn on your side and drive your shoulder into their ribs", "Replace the neck frame with a hand on their near bicep"],
    p: ["underhook", "frames"],
  }, [
    [UH, 4, "success", "leaves a gap at the armpit"],
    [FLAT, 3, "stuffed", "crushes the arm before the underhook gets in"],
    [AT, 1.5, "countered", "traps the near arm beside your neck"],
  ]);
  r.opt(FR, "recover-closed", "Recover guard directly: knee, then shin across, then lock", "escape", {
    g: "t.side-recover-guard", req: ["near knee already between your hips", "their hips close"],
    why: "A well-framed player often can slide the knee all the way and close guard.",
    risk: "Hooking a leg too early gives them the half-guard flattened position.",
    steps: ["Slide the near knee across their belt line", "Bring your hips out, outer foot hooks the hip", "Cross the other leg behind their back and lock"],
    p: ["hip-mobility", "elbow-knee"],
  }, [
    [X.closedBottomPostured, 3, "success", "is slow to stand"],
    [X.halfBottomFlat, 2.5, "partial", "pins your far knee and drops the cross-face; you land in half guard"],
    [FLAT, 1.5, "stuffed", "smashes the knee"],
  ]);
  r.opt(FR, "bridge-roll", "Trap the arm and bridge-roll from the frame", "escape", {
    g: "t.side-bridge-roll", req: ["near arm trapped under your forearm"],
    why: "The frame already pins the arm; the bridge converts it into a reversal if they are heavy on the shoulder.",
    risk: "Low-percentage against a wide base; your frames collapse if it fails.",
    steps: ["Clamp the arm with both hands", "Bridge toward them", "Turn onto your belly over their shoulder"],
    p: ["kuzushi"],
  }, [
    [TOP, 1.5, "success", "has their weight on one arm and trap"],
    [FR, 3, "stuffed", "bases wide and stands off"],
    [X.turtleBottom, 1.5, "partial", "turns over with you"],
  ]);
  r.opt(FR, "hold-and-breathe", "Hold the frames and defend", "retention", {
    why: "A held frame costs them effort. When their grips change, reset.",
    risk: "If they switch to kesa or kob, the frame is pushed aside.",
    steps: ["Elbows tight", "Push through the frame bones, not the arms", "Prepare the next hip escape"],
    p: ["frames"],
  }, [
    [FR, 4, "success", "stays heavy"],
    [NW, 2, "countered", "walks to north-south around the frames"],
    [FLAT, 1.5, "stuffed", "collapses the frames with a hip drop"],
  ]);
  r.blk(FR, "frame-on-throat", "Frame with the hand on the throat", "dangerous", "Pressing the hand or wrist into the throat can restrict breathing, is usually treated as a foul, and it lifts your elbow off your ribs so the frame is weak.", "Frame on the jaw or shoulder with the forearm and keep the elbow in.");
  r.blk(FR, "straight-arm", "Lock out your frames straight", "low-percentage", "A straight arm offers leverage for a kimura or armbar.", "Keep elbows bent and tight.");
  r.thr(FR, "ns", "Walk to north-south around the frames", 3, NW, "head grip and their hips start circling", ["shrimp-knee", "underhook"]);
  r.thr(FR, "crush", "Drop the hips and crush the frames", 3, FLAT, "weight settles and the frame arm compresses", ["underhook", "shrimp-knee"]);
  r.thr(FR, "americana", "Pin the hip-frame wrist for the americana", 2, "sit.side.bottom.americana-threat", "their hand flattens on your hip as they strip the frame", ["underhook", "hold-and-breathe"]);

  // ---------------------------------------------------------------- underhook in
  r.sit(UH, "side.bottom", "Side control bottom: your underhook is in",
    "Your near arm is under their armpit with a hand on their back or shoulder; you are on your side, head tight to their chest or ribs. Their cross-face is still on, their hips heavy.",
    "Keep your head tight and walk the knees; the underhook is your door to the knees or to guard.",
    { you: ["near underhook", "head on their chest"], them: ["cross-face", "hip pressure"], p: ["underhook", "head-position", "hip-mobility"] });
  r.opt(UH, "to-knees", "Come to your knees on the underhook", "escape", {
    g: "t.side-underhook-to-knees", req: ["head tight to their chest", "near knee under your hips"],
    why: "On your side with an underhook you can pull the knees under you and come out of side control.",
    risk: "If your head loses contact, they front-headlock or take your back.",
    steps: ["Pin your head to their ribs", "Slide your near knee under your hips", "Walk the other knee up and push into them", "Come to a base on your knees"],
    p: ["underhook", "posture-base"],
  }, [
    [X.turtleBottom, 4, "success", "does not stop the knees"],
    [FLAT, 2, "stuffed", "flattens you by sprawling and cross-facing"],
    [X.backBottom, 2, "countered", "steps around to the back as you turn"],
  ]);
  r.opt(UH, "stand-up", "Walk up on the underhook to a standing escape", "escape", {
    req: ["both knees under you", "underhook is deep"],
    why: "From knees with an underhook you can stand (technical stand) and reset to neutral.",
    risk: "Standing without hand control gives them a bodylock or a takedown.",
    steps: ["Post your far hand", "Plant your foot and stand while pushing into their ribs", "Reconnect hands at distance"],
    p: ["posture-base", "head-position"],
  }, [
    [X.neutral, 3, "success", "is late to follow"],
    [X.turtleBottom, 2, "partial", "keeps a waist grip; you stay in the turtle"],
    [X.backBottom, 1.5, "countered", "hooks the waist as you stand"],
  ]);
  r.opt(UH, "to-half", "Bring the knee in and recover half guard on the underhook", "escape", {
    g: "t.side-frame-shrimp", why: "The underhook means you recover half guard with a good position (dogfight).",
    risk: "If you get flattened you stay in side control.",
    steps: ["Keep the underhook and turn on your side", "Slide the near knee between you", "Hook a leg and get your head under theirs"],
    p: ["underhook", "hip-mobility"], req: ["their cross-face has not turned your face away"],
  }, [
    [X.halfBottomUnderhook, 4, "success", "is slow to flatten you"],
    [X.halfBottomFlat, 2, "partial", "cross-faces the half guard"],
    [FLAT, 1.5, "stuffed", "sprawls and re-pins"],
  ]);
  r.blk(UH, "release-head", "Pull your head away from their chest", "dangerous", "A gap at the head lets them guillotine, front-headlock or recover the cross-face.", "Keep the head glued to their ribs.");
  r.thr(UH, "flatten", "Flatten you by sprawling and cross-facing", 4, FLAT, "hips drop and cross-face tightens", ["to-knees", "to-half"]);

  // ---------------------------------------------------------------- hips turned
  r.sit(HT, "side.bottom", "Side control bottom: hips turned, knee between you",
    "You are on your side, near knee across their belt line and feet active, frames still in. Their hips are no longer square to yours, and their weight has started to float.",
    "Complete the reguard before they re-pin: one strong hook and angle.",
    { you: ["knee shield", "frames on neck and hip"], them: ["cross-face", "weight on your chest"], p: ["hip-mobility", "frames", "elbow-knee"] });
  r.opt(HT, "to-half", "Hook their leg: half guard", "escape", {
    g: "t.side-frame-shrimp", req: ["one of their legs reachable"],
    why: "Half guard is the quickest guard to establish from a knee shield.",
    risk: "Flattened half guard puts you back in heavy pressure.",
    steps: ["Underhook their near arm", "Slide the knee across their thigh", "Hook their leg with both of yours"],
    p: ["underhook", "hip-mobility"],
  }, [
    [X.halfBottomUnderhook, 4, "success", "does not flatten you"],
    [X.halfBottomFlat, 3, "partial", "cross-faces your head and drives you flat"],
    [FLAT, 1.5, "stuffed", "pushes the knee to the mat"],
  ]);
  r.opt(HT, "to-closed", "Close your guard", "escape", {
    g: "t.side-recover-guard", req: ["both of your legs wrap past their hips"],
    why: "Closed guard stops the pass and resets the fight.",
    risk: "If they have posture they open it.",
    steps: ["Bring the outside leg over their back", "Cross the ankles", "Break their posture with your hands"],
    p: ["distance", "hip-mobility"],
  }, [
    [X.closedBottomPostured, 3, "success", "is late"],
    [X.openBottom, 2, "partial", "steps back to avoid the lock; you stay in open guard"],
    [FLAT, 1.5, "stuffed", "drops weight onto the near knee"],
  ]);
  r.opt(HT, "to-butterfly", "Sit up with a butterfly hook", "escape", {
    req: ["their near knee is not blocking the hook"],
    why: "Butterfly hooks and an underhook give you sweeps from the seated position.",
    risk: "Seated position can be pushed back to flat.",
    steps: ["Sit up on an elbow", "Hook the near foot inside the thigh", "Underhook and head tight to their chest"],
    p: ["hip-mobility", "underhook"],
  }, [
    [X.butterflyBottom, 3, "success", "has no cross-face"],
    [X.halfBottomFlat, 2, "partial", "traps your leg"],
    [FLAT, 2, "stuffed", "pushes you flat"],
  ]);
  r.opt(HT, "to-open", "Push away and recover open guard", "escape", {
    req: ["both feet free to hit the hips"],
    why: "Open guard resets the distance if the pin is released.",
    risk: "Too slow and they re-pin.",
    steps: ["Frame and push their hips", "Sit up and place the feet on their hips", "Grip the wrists"],
    p: ["frames", "distance"],
  }, [
    [X.openBottom, 4, "success", "leaves the space"],
    [FLAT, 2, "stuffed", "keeps the pin"],
    [X.halfBottomFlat, 1.5, "countered", "slides a knee through"],
  ]);
  r.opt(HT, "stand-up", "Technical stand-up to neutral", "escape", {
    why: "Standing resets to neutral, not guard; it is a safe option if you can post.",
    risk: "You can be taken down again.",
    steps: ["Post a hand and a foot", "Lift the hips", "Step back, hands up"],
    p: ["distance", "posture-base"], req: ["they have given you distance"],
  }, [
    [X.neutral, 2.5, "success", "is slow to step in"],
    [X.turtleBottom, 2, "partial", "keeps a waist grip"],
    [FLAT, 1.5, "stuffed", "pins you again"],
  ]);
  r.blk(HT, "flat-leg-hook", "Hook both feet behind their knees while flat", "low-percentage", "Without the angle the hooks only bring them closer; they pass.", "Get on your side first.");
  r.thr(HT, "re-pin", "Drop the hips and re-flatten you", 4, FLAT, "weight shifts and cross-face tightens", ["to-half", "to-closed", "to-open"]);
  r.thr(HT, "pass-knee", "Pass the knee shield", 3, X.halfBottomFlat, "hand pinning the knee and hips low", ["to-half", "to-butterfly"]);

  // ---------------------------------------------------------------- kimura trapped
  r.sit(KT, "side.bottom", "Side control bottom: kimura grip on your far arm",
    "Their figure-four is on your far wrist with the elbow pinned near your head; their chest is over your shoulder. You can still defend the elbow, but each movement is a choice for them.",
    "Keep the elbow tight to your ribs and fight the grip; do not straighten the arm.",
    { init: "them", danger: 3, you: ["far wrist trapped"], them: ["figure-four on my wrist", "chest over shoulder"], p: ["isolate", "elbow-knee", "frames"] });
  r.opt(KT, "clasp-belt", "Lock your hands and keep the elbow bent", "retention", {
    req: ["free hand can reach the trapped hand"],
    why: "A clasp or a grip on the belt blocks the rotation; it buys time to change angle.",
    risk: "A passive clasp is stripped by a good player.",
    steps: ["Bring your free hand to the wrist", "Lock the fingers or grab your belt", "Keep your elbow glued to your ribs"],
    p: ["posture-base", "frames"],
  }, [
    [KT, 4, "success", "cannot rotate against the lock"],
    ["sit.side.bottom.tapped-kimura", 2, "countered", "strips the grip and finishes"],
    [FLAT, 2, "partial", "leaves the grip to take the pin"],
  ]);
  r.opt(KT, "turn-in", "Turn toward them and bring the elbow in", "escape", {
    req: ["your shoulder still on the mat"],
    why: "Turning into the kimura reduces the stress on the shoulder and puts you on the side facing them.",
    risk: "If you overturn they step to mount.",
    steps: ["Turn the chest toward them", "Pull the trapped elbow under you", "Bring the knee up as a frame"],
    p: ["frames", "hip-mobility"],
  }, [
    [FR, 3, "success", "loses the figure-four when you turn"],
    ["sit.mount.bottom.flat", 2, "countered", "steps over your hips as you turn"],
    ["sit.side.bottom.tapped-kimura", 1.5, "countered", "keeps the grip and cranks as you turn"],
  ]);
  r.opt(KT, "free-hand-underhook", "Dig the free-side underhook to move away", "grip", {
    req: ["your near arm is free"],
    why: "Moving your torso away from the grip prevents the rotation.",
    risk: "Loses the elbow guard.",
    steps: ["Slide the free arm under their armpit", "Turn to your side", "Pull the trapped elbow back toward your ribs"],
    p: ["underhook"],
  }, [
    [UH, 2, "success", "loosens as you turn"],
    [KT, 3, "stuffed", "tightens and keeps the pin"],
    ["sit.side.bottom.tapped-kimura", 1.5, "countered", "finishes as the arm moves"],
  ]);
  r.opt(KT, "roll-to-turtle", "Turn to your belly to escape the grip", "escape", {
    why: "Turning away removes the shoulder from the torque but exposes the back.",
    risk: "Exposes the back and the arm can still be torqued.",
    steps: ["Pull knees under you", "Keep the elbow tight to your ribs", "Face the mat with the head tucked"],
    p: ["posture-base"],
  }, [
    [X.turtleBottom, 2, "success", "loses the grip as you turn"],
    [X.backBottom, 3, "countered", "follows to the back with a seatbelt"],
    ["sit.side.bottom.tapped-kimura", 1.5, "countered", "keeps the figure-four and finishes"],
  ]);
  r.blk(KT, "straighten-arm", "Straighten the arm to escape the kimura", "dangerous", "Straightening opens the armbar and the shoulder stays in line.", "Keep the elbow bent and pinned to your ribs.");
  r.blk(KT, "yank-out", "Yank the arm out with force", "dangerous", "Yanking against the figure-four strains the shoulder; if the grip holds you hurt yourself.", "Rotate your body into the grip.");
  r.thr(KT, "finish", "Rotate the kimura", 5, "sit.side.bottom.tapped-kimura", "chest drops and wrist rotates toward your back", ["clasp-belt", "turn-in"]);
  r.thr(KT, "armbar", "Switch to the armbar", 2, "sit.side.bottom.tapped-armbar-side", "their near leg steps toward your head", ["turn-in", "clasp-belt"]);

  // ---------------------------------------------------------------- arm triangle threat
  r.sit(AT, "side.bottom", "Side control bottom: near arm jammed beside your neck",
    "Your near arm is pinned beside your neck by their shoulder; their arm is reaching under your neck for the head-and-arm choke. You feel pressure on the carotid if they lock.",
    "Pull the elbow out of the neck line before they connect the hands.",
    { init: "them", danger: 3, you: ["near arm trapped"], them: ["arm under my neck", "shoulder on my arm"], p: ["isolate", "frames", "hip-mobility"] });
  r.opt(AT, "elbow-out", "Pull your elbow out, shrug the shoulder to the ear", "escape", {
    req: ["their hands not yet locked"],
    why: "Once the trapped elbow is out of the neck line, the choke needs a new angle.",
    risk: "If hands lock first, the choke is sealed.",
    steps: ["Shrug the near shoulder to your ear", "Bring the elbow back toward your hip", "Frame the neck side with the free hand"],
    p: ["frames", "elbow-knee"],
  }, [
    [FR, 3, "success", "must reset the trap"],
    [AT, 2, "partial", "keeps squeezing"],
    ["sit.side.bottom.tapped-arm-triangle-side", 2, "countered", "locks hands and finishes"],
  ]);
  r.opt(AT, "bridge-toward", "Bridge toward their trapped-arm side and shrimp out", "escape", {
    req: ["your hips free", "their hips high"],
    why: "A bridge forces them to base and breaks the shoulder pressure on the neck.",
    risk: "Without a frame the bridge gets squashed.",
    steps: ["Plant the feet", "Bridge into them while pulling the elbow out", "Shrimp and bring a knee shield"],
    p: ["hip-mobility", "kuzushi"],
  }, [
    [HT, 2, "success", "rolls with the bridge and loosens"],
    [AT, 3, "stuffed", "bases wide and squeezes"],
    ["sit.side.bottom.tapped-arm-triangle-side", 2, "countered", "tightens the choke as you bridge"],
  ]);
  r.opt(AT, "underhook-turn", "Turn into them with the free arm underhooking", "escape", {
    req: ["free arm unpinned"],
    why: "Turning to your side prevents the neck from compressing.",
    risk: "Exposes the back if they step.",
    steps: ["Slide the free arm under their armpit", "Turn chest toward them", "Keep the trapped elbow tight"],
    p: ["underhook"],
  }, [
    [UH, 2, "success", "has not locked yet"],
    [AT, 2, "stuffed", "tightens"],
    [X.turtleBottom, 1.5, "partial", "lets you roll to knees"],
    ["sit.side.bottom.tapped-arm-triangle-side", 1.5, "countered", "locks the choke"],
  ]);
  r.blk(AT, "pull-head-out", "Rip your head out sideways", "low-percentage", "Moving the head against a locked arm only tightens the carotid pressure.", "Pull the elbow out first.");
  r.thr(AT, "lock", "Lock the hands and walk to 90 degrees", 5, "sit.side.bottom.tapped-arm-triangle-side", "hands connect behind your neck", ["elbow-out", "bridge-toward"]);

  // ---------------------------------------------------------------- americana threat
  const AM = "sit.side.bottom.americana-threat";
  r.sit(AM, "side.bottom", "Side control bottom: wrist pinned for the americana",
    "Their near hand covers your far wrist and presses it flat beside your head; their other hand is threading under your elbow and their chest keeps your shoulder on the mat. The elbow is bent about 90 degrees and the wrist is the anchor.",
    "The wrist must come off the mat or the elbow must come to your ribs before the shoulder rotates; do not straighten the arm.",
    { init: "them", danger: 2, you: ["far wrist pinned to the mat"], them: ["hand pinning my wrist", "other hand under my elbow"], p: ["isolate", "frames", "hip-mobility"] });
  r.opt(AM, "pull-elbow", "Pull the elbow to your ribs and turn the wrist toward their thumb", "escape", {
    req: ["the elbow is still bent"],
    why: "The americana needs the elbow away from the body; dragging it to your ribs removes the lever and lets the wrist follow.",
    risk: "Pulling with a straight arm gives them the armbar; keep the elbow bent.",
    steps: ["Keep the elbow bent and drag it toward your ribs", "Turn the wrist toward their thumb", "Frame their hip with the freed hand", "Shrimp and turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [FR, 3, "success", "has not pinned the elbow"],
    ["sit.side.bottom.tapped-americana-side", 2, "countered", "pins the elbow and rotates the shoulder"],
    [FLAT, 2, "partial", "the wrist comes free but the pin stays"],
  ]);
  r.opt(AM, "sit-up", "Sit up and take the wrist back", "escape", {
    req: ["their weight is not on your chest", "the wrist is not pinned above your shoulder line"],
    why: "Sitting up changes the angle of the pinned wrist and forces them to choose between the lock and the mount.",
    risk: "Sitting up with the wrist still pinned can drive the shoulder into the lock.",
    steps: ["Tuck the chin and sit up toward the pinned hand", "Turn the wrist toward their thumb as you rise", "Hug their near hip", "Stack them or come to half guard"],
    p: ["posture-base", "isolate"],
  }, [
    [FR, 2.5, "success", "cannot hold the wrist against the sit-up"],
    [FLAT, 2, "partial", "they release the wrist and re-pin you"],
    ["sit.side.bottom.tapped-americana-side", 2, "countered", "rides the sit-up and finishes the rotation"],
  ]);
  r.opt(AM, "clasp", "Clasp your own hands and hold", "retention", {
    req: ["the free hand can reach the pinned hand"],
    why: "Two hands on the wrist beat one and force them to spend time breaking the grip before the shoulder can rotate.",
    risk: "A clasp only buys time; if you never move they break it and finish.",
    steps: ["Grab your own pinned hand with the free hand", "Pull both hands to your chest and keep the elbow bent", "Keep the elbow off the mat", "Roll toward the pinned side as they fight the grip"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [FR, 2, "success", "cannot break the clasp quickly"],
    ["sit.side.bottom.tapped-americana-side", 1.5, "countered", "breaks the clasp and finishes"],
    [FLAT, 1.5, "partial", "they abandon the americana and re-pin"],
  ]);
  r.blk(AM, "straighten", "Straighten the arm to unpin the wrist", "dangerous", "Straightening the pinned arm is the armbar; the wrist stays on the mat and the elbow is the only thing keeping the arm safe.", "Keep the elbow bent and pull it to your ribs.");
  r.thr(AM, "finish", "Finish the americana", 5, "sit.side.bottom.tapped-americana-side", "their chest drops and the wrist drags toward your hip", ["pull-elbow", "sit-up", "clasp"]);
  r.thr(AM, "switch-kimura", "Switch to the kimura as the wrist comes up", 2, KT, "their hand slides under your elbow toward your wrist", ["pull-elbow", "clasp"]);

  // ---------------------------------------------------------------- ns walking
  r.sit(NW, "side.bottom", "Side control bottom: they are walking to north-south",
    "Their head is rising over your near shoulder, their hips are moving toward your head, and the cross-face is turning into a head control. Frames on the hip are now useless.",
    "Turn to your belly or re-frame before their chest lands on yours.",
    { init: "them", danger: 2, them: ["head control", "hips circling"], p: ["hip-mobility", "frames", "distance"] });
  r.opt(NW, "turn-turtle", "Turn to turtle before north-south lands", "escape", {
    g: "t.ns-turn-turtle", why: "In north-south the hip frame is gone; turtle is available only before they land.",
    risk: "Back exposure.",
    steps: ["Elbows and knees under you", "Chin tucked", "Turn away from their head"],
    p: ["posture-base", "back-line"], req: ["their chest has not yet dropped"],
  }, [
    [X.turtleBottom, 3, "success", "is mid-walk"],
    [X.backBottom, 2, "countered", "follows to the back"],
    [NSB, 2, "stuffed", "finishes the walk and clamps your arms"],
  ]);
  r.opt(NW, "reframe-hip", "Re-frame the near hip and shrimp toward their hips", "frame", {
    why: "Shrimp toward their hips to get back into a standard side-control position.",
    risk: "May lose to the walk.",
    steps: ["Hip frame on their near hip", "Shrimp toward their hips", "Return to a knee shield"],
    p: ["frames", "hip-mobility"], req: ["hip frame still on"],
  }, [
    [FR, 3, "success", "loses the angle"],
    [NSB, 3, "stuffed", "keeps circling"],
  ]);
  r.opt(NW, "hug-and-sit", "Hug their waist and sit up", "escape", {
    why: "A tight waist hug takes away the clamp on your arms.",
    risk: "If they sprawl before your hips come up, you stay pinned and lose the arm frames.",
    steps: ["Wrap both arms around their waist", "Sit up to the near hip", "Pull into a guard"],
    p: ["inside-space", "frames"], req: ["their chest has not yet landed"],
  }, [
    [X.butterflyBottom, 2, "success", "does not stuff the sit"],
    [NSB, 2, "stuffed", "sprawls on your back"],
    [X.turtleBottom, 1.5, "partial", "lets you escape to knees"],
  ]);
  r.blk(NW, "chase-hips", "Chase their hips by crawling", "low-percentage", "Crawling after a moving hip exposes the arm and does not recover position.", "Re-frame the hip first.");
  r.thr(NW, "land", "Finish the walk to north-south", 5, NSB, "head control and circling hips", ["turn-turtle", "reframe-hip", "hug-and-sit"]);

  // ---------------------------------------------------------------- buggy choke
  const BG = "sit.side.bottom.buggy";
  r.opt(FLAT, "buggy-entry", "Turn on your side and throw the legs over (buggy choke)", "submission", {
    g: "s.buggy", req: ["their head is low and their near arm is across your waist or chest", "you can turn onto your side and bring your near knee to your chest"],
    why: "The buggy choke is a sweep and a submission at once: when they keep the head low and the near arm across your body, your legs can wrap the head and arm before they posture. It is the learner's own bottom-side-control attack.",
    risk: "If their head is high or their arm is outside your legs, the legs close on nothing and you are still flat under side control with your hips open.",
    steps: ["Turn onto your side facing them as if you were shrimping", "Bring your near knee to your chest and shoot that arm under the knee in an uppercut motion", "Wrap the top leg over their head and near arm and clasp your hands under your own knee", "Triangle your legs and crunch onto your outside hip"],
    p: ["isolate", "angle", "chain"],
  }, [
    [BG, 2.5, "success", "keeps the head low and the near arm across your body"],
    [FR, 2, "partial", "lifts their head and you keep the frames instead"],
    [FLAT, 3, "stuffed", "postures up and pulls the head and arm out before the legs close"],
    [KT, 1, "countered", "takes the kimura grip on the arm you shoot under the knee"],
  ]);
  r.blk(FLAT, "buggy-high-head", "Throw the legs over while their head is high", "missing-prerequisite", "The inverted triangle needs their head and near arm below your hip line; if their head is up and their arm is outside your legs there is nothing to wrap, and you open your own guard for the pass.", "Wait for their head to drop, or turn to your side and build frames first.");
  r.blk(FR, "buggy-flat-back", "Buggy choke with your back flat", "low-percentage", "The choke needs you on your side to close the triangle and crunch; flat on your back you cannot bring the knee and hip into the neck, and they can simply posture and step over.", "Turn onto your side first.");

  r.sit(BG, "side.bottom", "Side control bottom: buggy choke closing",
    "Your back is on the mat and your legs are wrapped over their head and near arm; your hands are clasped under your own knee and their trapped shoulder is pressed against the side of your neck. Their head is low, their near arm is trapped across your chest and their hands are on your hips.",
    "Close the triangle and crunch onto your outside hip. If their head comes up or the arm pulls out, bail to half guard before you lose the position.",
    { init: "you", danger: 1, you: ["legs wrapped over their head and near arm", "gable grip under my knee", "back on the mat"], them: ["head low and trapped", "near arm across my chest", "hands on my hips"], p: ["isolate", "angle", "chain"] });
  r.opt(BG, "finish-buggy", "Close the buggy and crunch", "submission", {
    g: "s.buggy", req: ["their head and near arm are inside your legs", "your hands are clasped under your own knee"],
    why: "It is an inverted triangle: your thigh and their own trapped shoulder close the neck. Crunching onto your outside hip and pulling the knee toward your chest finishes it without letting them posture.",
    risk: "Staying flat lets them stack; cranking the neck instead of squeezing the triangle is a foul and does not finish the choke.",
    steps: ["Triangle your legs over their shoulder and lock the ankle behind your own knee", "Pull your clasped hands toward your chest and their trapped shoulder into your neck", "Crunch onto your outside hip and side-bend, like a reverse triangle", "Hold until the tap and release at once"],
    p: ["isolate", "angle", "fulcrum"],
  }, [
    ["sit.side.bottom.tap-buggy", 2.5, "success", "cannot posture out of the triangle"],
    [X.halfBottomFlat, 2, "partial", "creates enough space to relieve the neck; you keep half guard instead"],
    ["sit.mount.bottom.flat", 1.5, "countered", "stacks your hips and steps over your legs into mount"],
    [BG, 1.5, "stuffed", "keeps their base low and waits out the squeeze"],
  ]);
  r.opt(BG, "buggy-sweep", "Roll them over with the buggy", "sweep", {
    g: "s.buggy", req: ["their weight is forward over your chest", "their near hand is posted on your hip or the mat"],
    why: "When they post to stop the choke, the same triangle is a sweep: their head and arm are trapped, so rolling onto your hip takes them over.",
    risk: "If their hips are back and their legs are wide, the roll stalls and you end up underneath with the legs open.",
    steps: ["Keep the triangle and the clasped hands", "Turn onto your outside hip and drive your knee across their neck", "Roll their trapped shoulder toward the mat", "Follow the roll and settle on top in side control"],
    p: ["kuzushi", "angle", "chain"],
  }, [
    [TOP, 2.5, "success", "posts on the mat and has no base against the roll"],
    ["sit.side.bottom.buggy", 2, "stuffed", "bases wide and keeps their hips back"],
    ["sit.side.bottom.framed", 1.5, "partial", "the roll stalls but you end with frames"],
    ["sit.mount.bottom.flat", 1.5, "countered", "steps over your legs and takes mount"],
  ]);
  r.opt(BG, "bail-half", "Open the legs and recover half guard", "escape", {
    req: ["their head is rising or the arm is slipping out", "their near knee is inside your hip line"],
    why: "A buggy that is losing is a worse position than half guard: open the legs on your terms, get the near knee inside and lock the half before they settle.",
    risk: "Opening the legs without the knee inside lets them step over to mount.",
    steps: ["Release the clasp and slide the top leg off their head", "Bring the near knee inside their hip line", "Lock your legs around their trapped thigh", "Turn onto your side and hunt the underhook"],
    p: ["frames", "hip-mobility", "inside-space"],
  }, [
    [X.halfBottomFlat, 3, "success", "is slow to follow the leg as it opens"],
    [X.halfBottomUnderhook, 1.5, "success", "leaves the underhook open as you turn"],
    [BG, 2, "stuffed", "drives their shoulder back into your neck"],
    ["sit.mount.bottom.flat", 2, "countered", "steps over the opening legs into mount"],
  ]);
  r.blk(BG, "crank-neck", "Crank their neck with the leg instead of squeezing", "illegal", "A neck crank is a spinal lock (IBJJF row 22, illegal at every belt; banned in sub-only and ADCC as a neck crank). The buggy is legal only as a choke: squeeze the triangle, do not lever the head.", "Close the triangle and pull their shoulder into the neck.");
  r.thr(BG, "posture", "They posture up and pull the head and arm out", 4, FLAT, "their chest lifts, their hands push your top knee and their near elbow slides toward your hip", ["finish-buggy", "bail-half"]);
  r.thr(BG, "stack", "They stack and step over your legs", 3, "sit.mount.bottom.flat", "their hips rise and their near knee walks toward your head", ["buggy-sweep", "bail-half"]);
  r.thr(BG, "kimura", "They take the kimura on the arm under your knee", 2, KT, "their far hand cups the wrist of the arm you shot under your knee", ["finish-buggy", "buggy-sweep"]);

  // ---------------------------------------------------------------- terminals (they win)
  r.term("sit.side.bottom.tap-buggy", "side.bottom", "Tap: buggy choke",
    "The inverted triangle is closed, their own trapped shoulder presses one carotid and your thigh the other; they tap.", "you-win", "You finished the buggy choke from the bottom.", "s.buggy");
  r.term("sit.side.bottom.tapped-kimura", "side.bottom", "Tapped: kimura from side control",
    "Your arm is rotated behind your back with the elbow pinned, so you tap before the shoulder tears.", "you-lose", "They finished the kimura from the top.", "s.kimura");
  r.term("sit.side.bottom.tapped-arm-triangle-side", "side.bottom", "Tapped: head-and-arm choke from side control",
    "Your own trapped shoulder and their shoulder close both carotids, so you tap before the lights dim.", "you-lose", "They finished the arm triangle from the top.", "s.arm-triangle-side");
  r.term("sit.side.bottom.tapped-armbar-side", "side.bottom", "Tapped: armbar from side control",
    "Your elbow is extended past its range over their hips, so you tap before the joint pops.", "you-lose", "They finished the armbar from the top.", "s.armbar-side");
  r.term("sit.side.bottom.tapped-americana-side", "side.bottom", "Tapped: americana from side control",
    "Your wrist is pinned and the elbow is lifted toward your hip; you tap to the shoulder rotation.", "you-lose", "They finished the americana from the top.", "s.americana");
}
