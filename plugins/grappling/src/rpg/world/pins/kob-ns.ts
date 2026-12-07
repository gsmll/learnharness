import { Region, X } from "./dsl.ts";

/** Knee on belly and north-south, both sides. */
export function kobNs(r: Region) {
  const SIDE = "sit.side.top.settled";
  const MNT = "sit.mount.top.settled";
  const KS = "sit.kob.top.settled";
  const KP = "sit.kob.top.pushing-knee";
  const KE = "sit.kob.top.hips-escaping";
  const KT = "sit.kob.top.turning-away";
  const NS = "sit.ns.top.settled";
  const NC = "sit.ns.top.choke-set";
  const NH = "sit.ns.top.arms-hugged";
  const NA = "sit.ns.top.arm-extended";
  const NSH = "sit.ns.top.they-shrimping";

  // ================================================================ KOB top
  r.sit(KS, "kob.top", "Knee on belly: settled",
    "Your near shin lies across their belly with the knee just under the ribs, your far leg out wide with the toes pointing away. Your far hand grips their far hip, belt or collar-side shoulder to hold your balance, and your near hand controls their near arm or wrist.",
    "Make them carry your weight while you keep a free hand; step to mount or north-south when they react.",
    { you: ["far hand on their hip or shoulder", "near hand on their near wrist"], them: ["hands on my knee or shin"], p: ["pressure", "weight-distribution", "dilemma"] });
  r.opt(KS, "to-mount", "Slide over to mount", "transition", {
    g: "t.kob-to-mount", req: ["they push at the knee with their arms or turn toward it", "your far hand holds their far hip"],
    why: "KOB is a bridge: the moment they push the knee, the leg swings over to mount, and the same push opens the near arm.",
    risk: "If you lift off the knee too early they recover half guard.",
    steps: ["Keep the far hand on their hip and the near knee on the belly", "Swing the far (base) leg over their body, toes wide", "As that foot lands, slide the near knee across to settle mount", "Drop your hips and pinch your knees at their ribs"],
    p: ["position-first", "pressure"],
  }, [
    [MNT, 4, "success", "reacts too late to the changeover"],
    [X.halfTop, 2.5, "countered", "pulls the knee between your legs as you step"],
    [KS, 1.5, "stuffed", "bridges and you stay on the belly"],
  ]);
  r.opt(KS, "to-ns", "Switch to north-south", "transition", {
    g: "t.kob-to-ns", req: ["they shrimp or turn toward your near knee"],
    why: "When they hip away from the knee, north-south removes the escape and keeps the chest pin.",
    risk: "Slow circle gives them knees.",
    steps: ["Keep a hand on their shoulder or far hip", "Pivot your hips toward their head", "Drop your chest across their upper chest and clamp their arms"],
    p: ["angle", "pressure"],
  }, [
    [NS, 4, "success", "loses the hip frame"],
    [X.turtleTop, 2, "partial", "turns onto their belly"],
    [X.halfTop, 1.5, "countered", "wedges a knee"],
  ]);
  r.opt(KS, "kimura-trap", "Isolate the far arm into the kimura grip", "transition", {
    g: "t.side-kimura-grip", req: ["their far arm in reach"],
    why: "From KOB the free hand can take the arm and chain into the kimura web.",
    risk: "You lose the knee pressure while stepping back to side control.",
    steps: ["Pin the far wrist", "Settle your hips on the near side", "Figure-four the wrist, elbow pinned"],
    p: ["isolate", "chain"],
  }, [
    ["sit.side.kimura.top.grip-set", 3, "success", "leaves the arm exposed"],
    [KE, 2.5, "stuffed", "uses the pause to hip-escape"],
    [KP, 2, "countered", "grabs the knee and shoves"],
  ]);
  r.opt(KS, "re-pin-side", "Drop to side control and re-settle", "retention", {
    why: "If KOB is losing pressure, side control is a safer reset.",
    risk: "None big.",
    steps: ["Slide the knee off the belly", "Chest across their chest", "Cross-face and underhook"],
    p: ["position-first"], req: [],
  }, [
    [SIDE, 4, "success", "stays flat"],
    [X.halfTop, 2, "stuffed", "wedges a knee"],
  ]);
  r.opt(KS, "ride", "Follow the turn into a turtle ride", "transition", {
    g: "t.side-to-turtle-ride", req: ["their far shoulder is dropping and their knees are coming under"],
    why: "When they turn belly-down, chasing the knee with the KOB is slower than riding the turn and taking the back.",
    risk: "If you follow late they reach their knees and stand.",
    steps: ["Keep your chest on their turning shoulder", "Slide your near arm across their back and hook the near leg", "Keep your hips behind their hips", "Seatbelt before you chase a finish"],
    p: ["back-line", "chain"],
  }, [
    [X.turtleTop, 4, "success", "reaches hands and knees with you on top"],
    [X.neutral, 1.5, "countered", "stands and clears your hooks"],
  ]);
  r.opt(KS, "armbar-far", "Step over the far arm for the armbar", "submission", {
    g: "s.armbar-side", req: ["their far wrist is loose above your knee line", "their near arm is controlled"],
    why: "The far arm is the high-percentage armbar from KOB: keep the knee on the belly, trap the wrist, and step over the head.",
    risk: "Stepping over without the wrist lets them sit up and recover half guard.",
    steps: ["Pin the far wrist to your chest, thumb up", "Step the far leg over their head as the near knee keeps pressure", "Pinch your knees and sit back", "Lift your hips into the elbow"],
    p: ["fulcrum", "isolate", "dilemma"],
  }, [
    ["sit.kob.top.tap-armbar", 2.5, "success", "leaves the far wrist above the knee line"],
    [KS, 2, "stuffed", "pulls the arm in and blocks the step"],
    [X.halfTop, 1.5, "countered", "turns into the step and recovers half"],
  ]);
  r.opt(KS, "adjust-weight", "Adjust the weight: lean over the knee with a wide base", "retention", {
    why: "A well-set KOB is about balance, not crushing; stay light on the foot and heavy on the shin.",
    risk: "Over-leaning pushes you past the knee.",
    steps: ["Plant the far foot wide", "Shift your hips behind the knee", "Keep the far hand on their hip"],
    p: ["weight-distribution", "pressure"], req: [],
  }, [
    [KS, 4, "success", "wastes strength pushing"],
    [KP, 2, "countered", "grabs the shin"],
    [KE, 1.5, "countered", "slides out while you adjust"],
  ]);
  r.blk(KS, "knee-on-throat", "Slide the knee up to their chest or neck", "dangerous", "Sliding the knee to the throat or neck is a foul and a neck-injury risk; the sternum is also a poor KOB surface because it lets them bridge. Keep the knee at the lower ribs/upper belly.", "Knee on the lower ribs or upper belly, not the chest or throat.");
  r.blk(KS, "drop-full-weight", "Drop your full weight onto the knee at once", "dangerous", "Sudden weight on ribs injures a training partner and makes you overbalance.", "Apply the weight gradually.");
  r.blk(KS, "lapel-grip", "Grip their lapel or collar for balance", "missing-prerequisite", "No-gi there is no collar to grip; hold the hip or their shoulder.", "Gi training only.");
  r.thr(KS, "push-knee", "Grab the knee and shin and shove", 4, KP, "both hands grab your shin or knee", ["to-mount", "to-ns", "adjust-weight"]);
  r.thr(KS, "shrimp", "Shrimp the hips away from the knee", 4, KE, "hips turn away and the near knee comes up", ["to-ns", "re-pin-side", "to-mount"]);
  r.thr(KS, "turn", "Turn belly-down to escape the pressure", 2, KT, "far shoulder dropping toward the mat", ["ride", "to-mount", "kimura-trap"]);

  r.sit(KP, "kob.top", "Knee on belly: they have grabbed the knee",
    "Both of their hands grip your shin or knee and push it away; their hips are starting to turn. Your weight is on your far foot and the far hand.",
    "A defender pushing with both hands has no frames elsewhere: step through.",
    { init: "contested", danger: 1, them: ["both hands on my knee"], p: ["weight-distribution", "dilemma"] });
  r.opt(KP, "mount", "Step the far leg over to mount", "transition", {
    g: "t.kob-to-mount", req: ["their arms busy on the knee"],
    why: "Their hands are on the knee, not the hip: the leg goes over and the hands are trapped against their body.",
    risk: "A trapped foot.",
    steps: ["Keep pressure on the near knee", "Swing the far leg over", "Settle"],
    p: ["position-first"],
  }, [
    [MNT, 4, "success", "has no hip frame"],
    [X.halfTop, 2.5, "countered", "catches the leg"],
  ]);
  r.opt(KP, "ns", "Spin to north-south and clamp the arms", "transition", {
    g: "t.kob-to-ns", why: "Spinning off the pushed knee puts their arms behind you.",
    risk: "Losing balance.", steps: ["Pull the knee out", "Spin to north-south", "Clamp their arms"], p: ["angle"], req: [],
  }, [
    [NS, 4, "success", "keeps pushing the empty air"],
    [KE, 2, "countered", "shrimps as you spin"],
  ]);
  r.opt(KP, "strip-and-reset", "Strip a hand and reset the knee", "retention", {
    why: "A single hand slap lets you reset the knee on the belly.",
    risk: "Time lost.",
    steps: ["Sprawl hips back", "Pry one hand", "Reset the knee"],
    p: ["frames", "pressure"], req: [],
  }, [
    [KS, 3, "success", "loses a grip"],
    [X.halfTop, 2, "countered", "pulls the knee through"],
  ]);
  r.thr(KP, "pull-through", "Pull the knee through to half guard", 4, X.halfTop, "knee crossing their hips", ["mount", "ns"]);

  r.sit(KE, "kob.top", "Knee on belly: they are shrimping out",
    "Their hips are away from the knee and the near leg is starting to bend, pulling a knee between your leg and torso.",
    "Do not chase the hips: switch to a position where the hips cannot go.",
    { init: "them", danger: 2, them: ["hip escape"], p: ["distance", "angle"] });
  r.opt(KE, "ns", "Go to north-south", "transition", {
    g: "t.kob-to-ns", req: ["their hips moved away from your hips"],
    why: "The escaping hip leaves your knee line; north-south keeps both of you aligned.",
    risk: "Turtle.",
    steps: ["Step the far leg around", "Chest on ribs", "Clamp the arms"],
    p: ["angle"],
  }, [
    [NS, 4, "success", "loses the hip"],
    [X.turtleTop, 2, "partial", "turns away"],
    [X.halfTop, 1.5, "countered", "slips the knee"],
  ]);
  r.opt(KE, "side", "Drop into side control", "transition", {
    why: "A sit-through to side control cuts off the hip escape.",
    risk: "Half guard.", steps: ["Drop your hips on their ribs", "Cross-face", "Pin the near hip"], p: ["pressure"], req: [],
  }, [
    [SIDE, 4, "success", "is not fast enough"],
    [X.halfTop, 2.5, "countered", "wins the knee"],
  ]);
  r.opt(KE, "mount-gap", "Slide over to mount into the gap they leave", "transition", {
    g: "t.kob-to-mount", req: ["their hips turned away; near leg bent"],
    why: "The turned hips expose the far side.",
    risk: "Leg trap.", steps: ["Step over the legs", "Hips down", "Knees tight"], p: ["position-first"],
  }, [
    [MNT, 3, "success", "turns away from the step"],
    [X.halfTop, 3, "countered", "closes the knees on your leg"],
  ]);
  r.thr(KE, "reguard", "Complete the shrimp and recover half guard", 4, X.halfTop, "knee shield forms", ["ns", "side", "mount-gap"]);

  r.sit(KT, "kob.top", "Knee on belly: they are turning belly-down",
    "Their shoulders are rolling away to the mat and the hips are lifting, trying to escape to hands and knees.",
    "A turned back is a turtle ride or a back take.",
    { init: "contested", danger: 1, them: ["rolling away"], p: ["back-line", "chain"] });
  r.opt(KT, "ride", "Follow to the turtle ride", "transition", {
    g: "t.side-to-turtle-ride", req: ["near hip against their hip"],
    why: "A defender who turns to turtle shows the back: follow with chest weight.",
    risk: "Late: they stand.",
    steps: ["Chest to shoulder blades", "Hook the far leg", "Seatbelt"],
    p: ["back-line"],
  }, [
    [X.turtleTop, 4, "success", "reaches turtle with you on top"],
    [X.neutral, 2, "countered", "stands or sprawls out"],
  ]);
  r.opt(KT, "back", "Take the back directly", "back-take", {
    g: "t.mount-back-exposed", req: ["both hands free"],
    why: "A belly-down turn on a pinned hip can be followed straight into hooks.",
    risk: "If they get a knee under they stand.",
    steps: ["Slide your chest to the back", "Seatbelt", "Hook the near leg"],
    p: ["back-line"],
  }, [
    [X.seatbeltTop, 3, "success", "is flat"],
    [X.turtleTop, 3, "partial", "gets to knees"],
    [X.neutral, 1.5, "countered", "pops up"],
  ]);
  r.opt(KT, "mount", "Step over the hips to mount", "transition", {
    g: "t.kob-to-mount", req: ["their hips are turning belly-down under your knee", "you can keep a hand on the far hip"],
    why: "A belly-down turn flattens the hips and exposes the far side; stepping over the hips converts the turn into mount.",
    risk: "If you step before the hips are flat they catch the leg and recover half guard.",
    steps: ["Keep the knee on the belly and the far hand on the hip", "Step the far leg over their hips as they flatten", "Drop your hips onto their belt line", "Pinch the knees and settle"],
    p: ["position-first", "pressure"],
  }, [
    [MNT, 3.5, "success", "flattens under the step"],
    [X.halfTop, 2, "countered", "catches the leg and recovers half"],
    [KT, 1.5, "stuffed", "keeps turning and blocks the leg"],
  ]);
  r.opt(KT, "armbar-post", "Armbar the arm that posts", "submission", {
    g: "s.armbar-side", req: ["their far arm reaches out to post", "the wrist is above your knee line"],
    why: "A hand posted to stop the turn is a straight arm; trap the wrist and step over the head.",
    risk: "Reaching for the posted arm can lift your knee off the belly and let them finish the turn.",
    steps: ["Pin the posted wrist to your chest, thumb up", "Step the far leg over their head", "Pinch your knees and sit back", "Lift your hips into the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    ["sit.kob.top.tap-armbar", 2.5, "success", "posts the arm to stop the turn"],
    [KT, 2, "stuffed", "pulls the arm in and completes the turn"],
    [X.turtleTop, 1.5, "countered", "turtles before the step"],
  ]);
  r.thr(KT, "stand", "Come to knees and stand", 3, X.neutral, "knees under hips and head lifting", ["ride", "back"]);

  r.term("sit.kob.top.tap-armbar", "kob.top", "Tap: armbar from knee on belly", "Their far elbow is extended across your hip line with the wrist controlled; they tap.", "you-win", "Armbar from knee on belly.", "s.armbar-side");

  // ================================================================ NS top
  r.sit(NS, "ns.top", "North-south: settled",
    "Your chest lies across their upper chest with your hips facing their feet, head near their belt. Your elbows clamp both their arms to their body and your hips are low, knees wide as a base. Their head is near your belly.",
    "Keep both arms trapped and chest heavy; take the submission the reaction gives (choke if they turn, kimura if they hug, armbar if they reach).",
    { you: ["elbows clamping their arms", "chest across their chest"], them: ["arms hugged to the body"], p: ["pressure", "weight-distribution", "isolate", "dilemma"] });
  r.opt(NS, "choke", "North-south choke", "submission", {
    g: "t.ns-choke-entry", req: ["they turn to their side or belly", "your arm can circle their neck"],
    why: "A defender who turns away presents the neck; the choke needs only the shoulder and a hip sprawl.",
    risk: "Without sprawling the hips they can turn out and take your back.",
    steps: ["Slide an arm under their neck and hold it against your ribs", "Clasp a gable grip with the far hand, palm over the far shoulder", "Sprawl hips back and drop the shoulder across the throat", "Squeeze with the chest and keep the elbow tight"],
    p: ["pressure", "weight-distribution"],
  }, [
    ["sit.ns.top.tap-ns-choke", 2.5, "success", "turns into the choke"],
    [NC, 3, "partial", "stalls with the arm trapped"],
    [NS, 2, "stuffed", "shrugs the head out and re-hugs"],
  ]);
  r.opt(NS, "kimura", "North-south kimura", "submission", {
    g: "t.ns-kimura", req: ["they hug an arm to their chest", "your head low on their ribs"],
    why: "The hugged arm is bent; the figure-four rotates it while your head blocks the roll.",
    risk: "Releasing head control lets them bridge.",
    steps: ["Pin the wrist with your near hand", "Thread the other arm under the elbow and grab your wrist", "Pin their shoulder with your chest", "Rotate slowly"],
    p: ["isolate", "chain"],
  }, [
    ["sit.ns.top.tap-kimura", 3, "success", "cannot straighten the arm"],
    [NH, 3, "partial", "clasps the hands and stalls"],
    [NSH, 2, "stuffed", "turns to the side and slides the hips"],
  ]);
  r.opt(NS, "armbar", "North-south armbar", "submission", {
    g: "t.ns-armbar", req: ["one arm extended across your hips or toward your knee"],
    why: "A reaching arm is the armbar; the step-over comes from the north-south hip.",
    risk: "Mid-step they roll to your back.",
    steps: ["Trap the wrist on your chest", "Step over their head", "Sit back and lift the hips"],
    p: ["fulcrum", "isolate"],
  }, [
    ["sit.ns.top.tap-armbar-ns", 3, "success", "extends the arm"],
    [NS, 3, "stuffed", "pulls the arm back"],
    [NSH, 1.5, "countered", "turns away and escapes"],
  ]);
  r.opt(NS, "to-side", "Walk back to side control", "transition", {
    g: "t.ns-to-side", why: "If north-south is not producing, side control reconnects the cross-face.",
    risk: "None big.", steps: ["Step your hips toward their hip", "Cross-face", "Underhook"], p: ["position-first"], req: [],
  }, [
    [SIDE, 4, "success", "stays flat"],
    [X.halfTop, 2, "stuffed", "wedges a knee"],
  ]);
  r.opt(NS, "to-mount", "Step to mount", "transition", {
    g: "t.mount-from-ns", req: ["their arms clamped and their hips flat"],
    why: "Mount is a better hold and from north-south the far hip is exposed.",
    risk: "Half guard.",
    steps: ["Walk your hips toward their hips", "Swing the near leg over", "Land in mount"],
    p: ["position-first", "pressure"],
  }, [
    [MNT, 3, "success", "turns slowly"],
    [X.halfTop, 3, "countered", "traps a leg"],
  ]);
  r.opt(NS, "tighten", "Tighten the pin: elbows in, chest heavy", "retention", {
    why: "A tight north-south drains them and prepares for the next attack.",
    risk: "Passive.",
    steps: ["Squeeze both elbows into their arms", "Drop the chest", "Knees wide"],
    p: ["pressure", "weight-distribution"], req: [],
  }, [
    [NS, 4, "success", "wastes energy"],
    [NSH, 2, "countered", "slides into the gap"],
  ]);
  r.blk(NS, "knee-on-head", "Drop your knee onto their head or neck", "dangerous", "A knee on the head or neck is a foul and risks injury.", "Keep the chest, not the knee, on the head.");
  r.blk(NS, "neck-crank", "Crank the neck from north-south", "illegal", "A neck crank without a choke is a spinal lock; illegal at IBJJF white (row 22) and in ADCC.", "Use the north-south choke.", undefined, "XXX");
  r.blk(NS, "sit-on-face", "Sit your belly on their face", "dangerous", "Sitting on the face blocks breathing and risks panic.", "Keep your chest over their upper chest.");
  r.thr(NS, "shrimp", "Shrimp the hips out", 3, NSH, "hips and knees turn to your side", ["to-side", "kimura", "to-mount"]);
  r.thr(NS, "turn-belly", "Turn belly-down to escape", 3, X.turtleTop, "far shoulder rotating to the mat", ["choke", "to-side"]);
  r.thr(NS, "hug", "Hug your arms and hold", 3, NH, "elbows folding tight to their chest", ["kimura", "tighten"]);
  r.thr(NS, "reach", "Reach an arm across to push your hip", 2, NA, "their near hand leaves their chest and extends toward your hip", ["kimura", "to-side", "armbar"]);

  r.sit(NC, "ns.top", "North-south: choke set",
    "Your arm circles their neck, held against your ribs; your shoulder lies across the throat and your hips are low. Their head is stuck against your belly.",
    "Sprawl the hips and squeeze; do not let their head slide out toward your hip.",
    { you: ["arm around the neck"], them: ["head trapped"], p: ["pressure", "weight-distribution"] });
  r.opt(NC, "finish", "Sprawl and finish the choke", "submission", {
    g: "s.ns-choke", req: ["gable grip, palm over the far shoulder"],
    why: "The shoulder compresses the neck and the arm closes the opposite side.",
    risk: "If the head slides out the grip is useless.",
    steps: ["Sprawl hips back", "Drop the shoulder across the throat", "Squeeze with the chest and keep the elbow tight"],
    p: ["pressure", "weight-distribution"],
  }, [
    ["sit.ns.top.tap-ns-choke", 4, "success", "cannot free the head"],
    [NS, 2, "stuffed", "slips the head out"],
    [X.turtleTop, 1.5, "partial", "turns away; you follow"],
  ]);
  r.opt(NC, "back-to-kimura", "Release and kimura the loose arm", "submission", {
    g: "t.ns-kimura", why: "If the choke stalls, the near arm is free.", risk: "Gives up the choke.",
    steps: ["Cup the wrist", "Figure-four", "Rotate"], p: ["chain", "isolate"], req: ["their near arm exposed"],
  }, [
    ["sit.ns.top.tap-kimura", 2.5, "success", "has no defence"],
    [NS, 3, "stuffed", "tucks the arm"],
  ]);
  r.opt(NC, "mount", "Step to mount with the neck controlled", "transition", {
    g: "t.mount-from-ns", req: ["their hips are flat and their arms clamped"],
    why: "If the choke is not finishing, mount is the better pin and keeps the neck threat alive.",
    risk: "Releasing the choke to step lets them turn into half guard.",
    steps: ["Keep the choking arm around the neck and the shoulder heavy", "Walk your hips toward their hips", "Swing the near leg over into mount", "Settle before you re-attack the neck"],
    p: ["position-first", "chain"],
  }, [
    [MNT, 2.5, "success", "stays flat under the step"],
    [NC, 2, "stuffed", "keeps the choke and blocks the leg"],
    [X.halfTop, 1.5, "countered", "traps the leg as you step"],
  ]);
  r.thr(NC, "slip", "Slip the head out", 3, NS, "head turning toward your hip", ["finish", "back-to-kimura"]);

  r.sit(NH, "ns.top", "North-south: they hug their arms",
    "They have wrapped both arms into their chest, elbows tight to their ribs and hands clasped; the kimura grip is hard to thread.",
    "Do not fight the clasp directly; go to a position where the clasp opens.",
    { init: "contested", danger: 0, them: ["arms hugged"], p: ["isolate", "dilemma"] });
  r.opt(NH, "to-side-kimura", "Walk back and take the kimura trap", "transition", {
    g: "t.side-kimura-grip", req: ["their elbow near your reach"],
    why: "From side control you can attack the clasp from a different angle.",
    risk: "None big.",
    steps: ["Walk the hips toward the near hip", "Pin the elbow", "Figure-four"],
    p: ["angle", "isolate"],
  }, [
    ["sit.side.kimura.top.grip-set", 3, "success", "keeps the clasp"],
    [NS, 2, "stuffed", "re-hugs and holds"],
  ]);
  r.opt(NH, "choke-turn", "Wait for the turn and choke", "wait", {
    why: "A defender who hugs will eventually turn to relieve pressure; keep pressure and be ready.",
    risk: "None.",
    steps: ["Keep weight on the chest", "Hips low", "Chin ready"],
    p: ["pressure"], req: [],
  }, [
    [NS, 3, "success", "tires"],
    [NSH, 2, "countered", "shrimps while the arms hug"],
  ]);
  r.opt(NH, "to-mount", "Step to mount over the clasped arms", "transition", {
    g: "t.mount-from-ns", why: "A hugged defender can't frame the hip.",
    risk: "Half guard.", steps: ["Walk the hips", "Swing the leg", "Settle"], p: ["position-first"], req: [],
  }, [
    [MNT, 3, "success", "has no frame"],
    [X.halfTop, 2, "countered", "traps the leg"],
  ]);
  r.thr(NH, "shrimp", "Shrimp out with the arms still hugged", 3, NSH, "hips turning", ["to-side-kimura", "to-mount"]);

  r.sit(NA, "ns.top", "North-south: their arm is reaching",
    "One arm has extended across your hips or toward your knee to push you away; the elbow is straightening.",
    "A reaching arm is the armbar; take it before it retracts.",
    { init: "contested", them: ["arm extended"], p: ["fulcrum", "isolate", "dilemma"] });
  r.opt(NA, "armbar", "Step over and armbar", "submission", {
    g: "s.armbar-ns", req: ["arm past 150 degrees", "your hips near their shoulder"],
    why: "The extended arm is already between your legs.",
    risk: "If you mistime the step they roll.",
    steps: ["Pin the wrist", "Step over", "Sit and lift"],
    p: ["fulcrum"],
  }, [
    ["sit.ns.top.tap-armbar-ns", 3, "success", "cannot bend the elbow"],
    [NS, 3, "stuffed", "pulls the arm back"],
    [X.turtleTop, 1.5, "partial", "turns away"],
  ]);
  r.opt(NA, "kimura", "Re-bend and kimura", "submission", {
    g: "t.ns-kimura", why: "A retracting arm can be caught as a kimura.", risk: "Time.",
    steps: ["Cup the wrist", "Figure-four", "Rotate"], p: ["isolate"], req: ["elbow bending"],
  }, [
    ["sit.ns.top.tap-kimura", 2.5, "success", "cannot straighten again"],
    [NS, 3, "stuffed", "tucks the arm"],
  ]);
  r.opt(NA, "mount", "Step over the extended arm to mount", "transition", {
    g: "t.mount-from-ns", req: ["their arm stays extended across your hips", "their hips are flat"],
    why: "A reaching arm keeps their shoulder off the mat; stepping over it converts the arm control into mount.",
    risk: "Stepping over a bent arm gives them a frame; keep the wrist controlled.",
    steps: ["Keep the wrist pinned to your chest", "Walk your hips toward their hips", "Step the near leg over their arm and settle mount", "Re-pin the arm under your knee"],
    p: ["position-first", "chain"],
  }, [
    [MNT, 2.5, "success", "leaves the arm extended"],
    [NA, 2, "stuffed", "retracts the arm"],
    [X.halfTop, 1.5, "countered", "turns into the step"],
  ]);
  r.thr(NA, "retract", "Retract the arm and hug", 4, NH, "elbow folding back", ["armbar", "kimura"]);

  r.sit(NSH, "ns.top", "North-south: they are hip-escaping",
    "Their hips are turning and the near knee is coming up under your chest, moving to side control or half guard.",
    "Cut the angle: follow into side control or switch to a submission.",
    { init: "them", danger: 2, them: ["shrimp", "frame on hip"], p: ["distance", "pressure"] });
  r.opt(NSH, "to-side", "Walk to side control", "transition", {
    g: "t.ns-to-side", why: "A hip escape in north-south leads to side control; take it before they reguard.",
    risk: "Half guard.", steps: ["Step toward their hip", "Cross-face", "Underhook"], p: ["position-first"], req: [],
  }, [
    [SIDE, 4, "success", "is slow"],
    [X.halfTop, 3, "countered", "wins the knee"],
  ]);
  r.opt(NSH, "kimura", "Kimura the arm they turned", "submission", {
    g: "t.ns-kimura", req: ["their arm still bent"],
    why: "The shrimp bends the arm.",
    risk: "Losing position.",
    steps: ["Cup the wrist", "Figure-four", "Rotate"], p: ["isolate"],
  }, [
    ["sit.ns.top.tap-kimura", 2.5, "success", "has no angle"],
    [X.halfTop, 3, "countered", "continues the escape"],
  ]);
  r.opt(NSH, "mount", "Step to mount over the shrimp", "transition", {
    g: "t.mount-from-ns", req: ["their hips turn under you", "their arms are still controlled"],
    why: "A hip escape in north-south leaves the far hip open; stepping over it is faster than chasing side control.",
    risk: "If the near knee gets inside, you land in half guard.",
    steps: ["Keep your chest on their chest", "Walk your hips toward their hips", "Swing the near leg over their hip", "Settle mount with knees tight"],
    p: ["position-first", "pressure"],
  }, [
    [MNT, 2.5, "success", "cannot bring the knee inside"],
    [X.halfTop, 2, "countered", "gets the knee inside and recovers half"],
    [NSH, 1.5, "stuffed", "continues the shrimp under the step"],
  ]);
  r.thr(NSH, "reguard", "Complete the escape to half guard", 4, X.halfTop, "knee under your chest", ["to-side", "kimura"]);

  r.term("sit.ns.top.tap-ns-choke", "ns.top", "Tap: north-south choke", "The shoulder and arm compress the neck; they tap.", "you-win", "North-south choke.", "s.ns-choke");
  r.term("sit.ns.top.tap-kimura", "ns.top", "Tap: kimura from north-south", "The arm rotates behind their back; they tap.", "you-win", "Kimura from north-south.", "s.kimura");
  r.term("sit.ns.top.tap-armbar-ns", "ns.top", "Tap: armbar from north-south", "The isolated arm is extended across their chest and hips; they tap before the elbow pops.", "you-win", "North-south armbar.", "s.armbar-ns");

  // ================================================================ KOB bottom
  const KB = "sit.kob.bottom.pinned";
  const KF = "sit.kob.bottom.knee-framed";
  const KR = "sit.kob.bottom.turning";
  const SBF = "sit.side.bottom.framed";
  const SBT = "sit.side.bottom.hips-turned";
  r.sit(KB, "kob.bottom", "Knee on belly bottom: pinned",
    "Their shin lies across your belly with the knee under your ribs, their far leg wide and one hand on your hip or far shoulder. Breathing is hard; their balance depends on the hand and the wide foot.",
    "Do not buck: attack their balance with frames on the knee and the hip.",
    { init: "them", danger: 2, them: ["knee on belly", "far hand on my hip"], p: ["frames", "hip-mobility", "weight-distribution"] });
  r.opt(KB, "frame-knee", "Frame the knee and hip with both forearms", "frame", {
    req: ["elbows tight to your ribs"],
    why: "Frames on the shin and the hip take weight off the belly and open the hips.",
    risk: "Straight-arming loses the elbows to a kimura grip.",
    steps: ["Forearm on the knee/shin, the other on their near hip", "Turn onto your side toward the knee", "Keep your elbows inside"],
    p: ["frames", "elbow-knee"],
  }, [
    [KF, 4, "success", "keeps the knee but loses weight"],
    [KB, 2, "stuffed", "re-sets with more weight"],
    [KR, 1.5, "partial", "lifts the hips while you adjust"],
  ]);
  r.opt(KB, "buck-and-roll", "Buck hard to off-balance the knee", "escape", {
    g: "t.kob-escape", req: ["their far hand is not gripping"],
    why: "The knee is balance on one point: a sharp bridge toward the knee can tip them off.",
    risk: "If they step to mount, your bridge feeds the mount.",
    steps: ["Plant feet", "Bridge toward their knee", "Turn onto your side as they lose base"],
    p: ["kuzushi", "hip-mobility"],
  }, [
    [SBT, 2.5, "success", "falls forward off the knee"],
    [KB, 3, "stuffed", "bases wide and drives down"],
    ["sit.mount.bottom.flat", 2, "countered", "steps to mount over you"],
  ]);
  r.opt(KB, "turn-turtle", "Turn to your belly and come to the knees", "escape", {
    g: "t.ns-turn-turtle", req: ["hips free from the knee"],
    why: "When framing fails, turning away is possible if their hand grip is weak.",
    risk: "Back exposure.",
    steps: ["Roll toward your belly", "Bring the knees under you", "Tuck the arms"],
    p: ["posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "loses the knee"],
    [X.backBottom, 2, "countered", "follows to the back"],
    [KB, 2, "stuffed", "re-sets the knee"],
  ]);
  r.blk(KB, "push-with-arms", "Shove the knee with straight arms", "low-percentage", "Straight arms are weak against body weight and expose the kimura.", "Frame with bent arms.");
  r.blk(KB, "grab-leg-crank", "Twist their knee or ankle as they stand on it", "illegal", "Attacking the leg with a twisting lock is illegal at IBJJF white (heel hooks/knee twisting, rows 17-18) and under sub-only rules; ADCC allows it.", "Use frames and the hip escape.", undefined, "XLL");
  r.thr(KB, "mount", "Step over to mount", 3, "sit.mount.bottom.flat", "their weight shifts forward", ["frame-knee", "buck-and-roll"]);
  r.thr(KB, "arm", "Attack the arm you left exposed", 3, "sit.side.bottom.kimura-trapped", "their near hand slides to your wrist", ["frame-knee", "turn-turtle"]);

  r.sit(KF, "kob.bottom", "Knee on belly bottom: knee and hip framed",
    "Your forearms are on the knee/shin and on their hip, you are on your side and some weight is off your belly. Your far knee is coming up.",
    "Open the hips and bring your knee across before they reset.",
    { init: "contested", danger: 1, you: ["forearms on the knee and hip"], them: ["knee still on belly"], p: ["frames", "hip-mobility"] });
  r.opt(KF, "shrimp-out", "Shrimp away and bring the knee shield", "escape", {
    g: "t.kob-escape", req: ["both frames set"],
    why: "The shrimp is possible because the frame holds the knee in place for a moment.",
    risk: "Chasing hips.",
    steps: ["Push the knee away", "Hip escape toward your frames", "Pull the near knee across"],
    p: ["frames", "hip-mobility"],
  }, [
    [SBT, 3, "success", "loses the hip pin"],
    [KB, 2.5, "stuffed", "follows with the knee"],
    [SBF, 2, "partial", "steps back to side control"],
  ]);
  r.opt(KF, "half-guard", "Hook the leg and recover half guard", "escape", {
    req: ["their near leg within reach"],
    why: "When the knee is framed, you can scoop the leg into half guard.",
    risk: "Flattened half guard.",
    steps: ["Hook the leg", "Underhook", "Turn to your side"],
    p: ["underhook"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "loses the leg"],
    [X.halfBottomFlat, 2, "partial", "wins the cross-face"],
    [KB, 1.5, "stuffed", "re-sets"],
  ]);
  r.opt(KF, "to-closed", "Slide the shin across and close guard", "escape", {
    g: "t.side-recover-guard", req: ["both legs free to wrap"],
    why: "The ideal escape: knee across, guard closed.",
    risk: "Getting passed.",
    steps: ["Shrimp", "Slide the shin across", "Lock the guard"],
    p: ["hip-mobility"],
  }, [
    [X.closedBottomPostured, 3, "success", "loses the pin"],
    [X.openBottom, 2, "partial", "steps back"],
    [KB, 1.5, "stuffed", "re-sets"],
  ]);
  r.opt(KF, "stand", "Technical stand-up out of the knee", "escape", {
    req: ["one frame holds the knee", "the far foot can post behind you"],
    why: "With the knee framed, the hips are free enough to post a hand and a foot and stand; standing resets to neutral without giving the back.",
    risk: "If the frame collapses mid-stand they re-pin you or take the back.",
    steps: ["Keep the forearm on the knee", "Post the far hand and near foot behind you", "Lift the hips and step back", "Stand with the hands up"],
    p: ["posture-base", "frames"],
  }, [
    [X.neutral, 2.5, "success", "is slow to follow the stand"],
    [KB, 2, "stuffed", "re-sets the knee as you post"],
    ["sit.mount.bottom.flat", 1.5, "countered", "steps over the posting leg into mount"],
  ]);
  r.thr(KF, "reset", "Re-set the knee on the belly", 3, KB, "weight shifts back over the belly", ["shrimp-out", "half-guard"]);

  r.sit(KR, "kob.bottom", "Knee on belly bottom: you are turning away",
    "You have started to turn onto your belly; their knee still sits near your ribs. Your back is partly exposed.",
    "Finish the turn to the knees and keep elbows tight.",
    { init: "them", danger: 2, them: ["follows with knee"], p: ["posture-base", "back-line"] });
  r.opt(KR, "to-knees", "Finish the turn and come to the knees", "escape", {
    why: "A complete turn gets you out of the knee.",
    risk: "Back exposure.",
    steps: ["Pull the knees under", "Tuck the elbows", "Come to turtle"],
    p: ["posture-base"], req: ["the knee has not yet landed on your back"],
  }, [
    [X.turtleBottom, 3, "success", "loses the knee"],
    [X.backBottom, 3, "countered", "steps to the back"],
  ]);
  r.opt(KR, "turn-back-in", "Turn back toward them and frame", "escape", {
    why: "If the back is exposed, rolling back into them restores frames.",
    risk: "Loses the escape.",
    steps: ["Roll back", "Frame the knee", "Hip escape"],
    p: ["frames"], req: [],
  }, [
    [KF, 3, "success", "lets you turn"],
    [KB, 2, "stuffed", "re-pins"],
  ]);
  r.opt(KR, "buck", "Bridge into the knee and turn back in", "escape", {
    g: "t.kob-escape", req: ["their far hand is light", "the knee is still on the belly"],
    why: "The knee is a one-point balance; a sharp bridge toward it makes them post, and the post opens the turn back in.",
    risk: "If they step to mount, the bridge feeds the mount.",
    steps: ["Plant the near foot and bridge toward the knee", "Turn onto your side as they post", "Frame the knee and bring the near knee inside", "Lock half guard or come to your knees"],
    p: ["kuzushi", "hip-mobility"],
  }, [
    [KF, 2.5, "success", "posts and loses the knee pressure"],
    ["sit.mount.bottom.flat", 2, "countered", "steps over the bridge into mount"],
    [KB, 1.5, "stuffed", "bases wide and re-sets the knee"],
  ]);
  r.thr(KR, "back", "Take the back as you turn", 4, X.backBottom, "knee slides to your hip and a hand to your waist", ["to-knees", "turn-back-in"]);

  // ================================================================ NS bottom
  const NB = "sit.ns.bottom.pinned";
  const NT = "sit.ns.bottom.hips-turned";
  const NV = "sit.ns.bottom.arm-vulnerable";
  const NK = "sit.ns.bottom.choke-threat";
  r.sit(NB, "ns.bottom", "North-south bottom: pinned",
    "They lie chest-down across your upper body with hips facing your feet; their elbows clamp your arms and their head is near your belt. You have no hip frame to use and breathing is restricted.",
    "Get your hips moving to one side; protect the neck and arms.",
    { init: "them", danger: 2, them: ["chest on my chest", "elbows clamping my arms"], p: ["hip-mobility", "frames", "elbow-knee"] });
  r.opt(NB, "shrimp-out", "Frame their hip and shrimp out to side control", "escape", {
    g: "t.ns-shrimp-out", req: ["one arm free to frame their hip"],
    why: "Frame the near hip and shrimp so the hips are out from under the chest; then reframe.",
    risk: "Exposes the back during the turn.",
    steps: ["Free an arm", "Forearm on their hip", "Shrimp away and face them"],
    p: ["frames", "hip-mobility"],
  }, [
    [SBF, 3, "success", "relaxes the clamp"],
    [NB, 3, "stuffed", "re-clamps the arms"],
    [NK, 1.5, "countered", "slides an arm around your neck"],
  ]);
  r.opt(NB, "turn-turtle", "Turn to your belly and come to the knees", "escape", {
    g: "t.ns-turn-turtle", req: ["your hips free"],
    why: "In north-south the turn is the cleanest way to put weight on your knees.",
    risk: "Back exposure.",
    steps: ["Turn away from their chest", "Bring the knees under you", "Tuck the elbows"],
    p: ["posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "loses the clamp"],
    [X.backBottom, 2, "countered", "follows to the back"],
    [NB, 2, "stuffed", "re-pins"],
  ]);
  r.opt(NB, "hug-and-sit", "Bear-hug the waist and sit up", "escape", {
    req: ["both arms around their waist"],
    why: "A waist hug stops the clamp and gives you a guard shape.",
    risk: "If they sprawl and drop the chest, you stay pinned and lose the arm frames.",
    steps: ["Wrap both arms around their waist", "Sit up", "Pull into a butterfly guard"],
    p: ["inside-space"],
  }, [
    [X.butterflyBottom, 2.5, "success", "loses the pin"],
    [NB, 3, "stuffed", "sprawls"],
    [X.turtleBottom, 1.5, "partial", "gives up and you get to knees"],
  ]);
  r.opt(NB, "protect-neck", "Chin tucked, hands in, protect the arms", "retention", {
    why: "Deny the choke and arm attacks while you wait for the hip to move.",
    risk: "Passive.",
    steps: ["Tuck your chin", "Clasp the hands", "Elbows in"],
    p: ["elbow-knee"], req: [],
  }, [
    [NB, 4, "success", "wastes time"],
    [NV, 2, "countered", "traps an arm"],
    [NK, 1.5, "countered", "turns you onto the neck"],
  ]);
  r.blk(NB, "bridge-up", "Bridge straight up to throw them off", "low-percentage", "Their chest is over your head and hips; a bridge has no leverage here and exhausts you.", "Shrimp or turn.");
  r.blk(NB, "grab-fingers", "Bend their fingers back", "illegal", "Bending fingers is illegal at IBJJF white (row 24).", "Frame the hip.");
  r.thr(NB, "kimura", "Trap your arm for a kimura", 3, NV, "their hand cups your wrist", ["protect-neck", "shrimp-out"]);
  r.thr(NB, "choke", "Wrap an arm around the neck for the choke", 3, NK, "their elbow slides toward your neck", ["protect-neck", "turn-turtle"]);

  r.sit(NT, "ns.bottom", "North-south bottom: hips turned out",
    "You have shrimped one hip out and your near knee is coming under their chest. Your forearm frames their hip; their chest weight is shifting.",
    "Finish the escape to guard or side control; do not stay half-turned.",
    { init: "contested", danger: 1, you: ["frame on their hip"], them: ["chest on my chest"], p: ["frames", "hip-mobility"] });
  r.opt(NT, "to-guard", "Bring the knee shield and recover guard", "escape", {
    g: "t.ns-shrimp-out", req: ["frame in place"],
    why: "A shrimped hip and a knee shield escape the pin to guard or side control.",
    risk: "Half guard flattened.",
    steps: ["Push their hip", "Bring the knee across", "Hook"],
    p: ["frames", "hip-mobility"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "loses the pin"],
    [X.halfBottomFlat, 2, "partial", "gets the cross-face"],
    [NB, 2, "stuffed", "re-clamps"],
  ]);
  r.opt(NT, "to-knees", "Come to the knees", "escape", {
    g: "t.ns-turn-turtle", req: ["hips out"],
    why: "From a half-turn you can complete the turn onto the knees.",
    risk: "Back exposure.",
    steps: ["Turn onto the belly", "Knees under", "Tuck the arms"],
    p: ["posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "loses the clamp"],
    [X.backBottom, 2, "countered", "follows"],
    [NB, 1.5, "stuffed", "re-clamps"],
  ]);
  r.opt(NT, "to-side", "Frame the far hip and come to side control", "escape", {
    g: "t.ns-shrimp-out", req: ["the near knee is under their chest", "their chest weight is shifting"],
    why: "A half-turned hip is enough to come to side control; the frame on the far hip keeps them from re-clamping.",
    risk: "If you turn flat they re-clamp; keep the near knee in the way.",
    steps: ["Frame their far hip with the near forearm", "Turn onto your side and bring the near knee under their chest", "Walk your hips to their hip line", "Re-frame the neck and hip"],
    p: ["frames", "hip-mobility"],
  }, [
    [SBF, 2.5, "success", "loses the clamp as you turn"],
    [NB, 2, "stuffed", "re-clamps before the turn"],
    ["sit.side.bottom.americana-threat", 1.5, "countered", "catches the framing wrist"],
  ]);
  r.thr(NT, "re-clamp", "Drop weight and re-clamp", 3, NB, "chest dropping onto you", ["to-guard", "to-knees"]);

  r.sit(NV, "ns.bottom", "North-south bottom: your arm is trapped",
    "They have your arm in a kimura or armbar position; their chest is high over your shoulder.",
    "Keep the elbow tight and bring the hand to your chest; do not straighten.",
    { init: "them", danger: 3, them: ["figure-four on my wrist"], p: ["isolate", "elbow-knee"] });
  r.opt(NV, "clasp-and-turn", "Clasp the hands and turn toward them", "escape", {
    req: ["free hand reaches the trapped hand"],
    why: "A clasp blocks the rotation; turning relieves the stress.",
    risk: "Loses the escape if stripped.",
    steps: ["Clasp the hands", "Elbow tight", "Turn on your side"],
    p: ["elbow-knee", "frames"],
  }, [
    [NB, 3, "success", "cannot rotate"],
    ["sit.ns.bottom.tapped-kimura", 2, "countered", "strips the clasp and finishes"],
    [NT, 1.5, "partial", "loses the angle"],
  ]);
  r.opt(NV, "turn-turtle", "Turn to your belly out of the grip", "escape", {
    g: "t.ns-turn-turtle", why: "Turning removes the shoulder from the torque.",
    risk: "Back exposure.", steps: ["Roll toward the belly", "Pull elbow in", "Knees under"], p: ["posture-base"], req: [],
  }, [
    [X.turtleBottom, 2, "success", "loses the grip"],
    [X.backBottom, 3, "countered", "follows to the back"],
    ["sit.ns.bottom.tapped-kimura", 1.5, "countered", "keeps the figure-four"],
  ]);
  r.opt(NV, "roll-through", "Roll toward the grip and come on top", "escape", {
    g: "t.side-bridge-roll", req: ["the elbow stays bent", "their weight is over your shoulder"],
    why: "Rolling toward the kimura takes the shoulder out of the rotation and can carry you into top position.",
    risk: "Rolling away from the grip tears the shoulder; the roll must go toward the trapped arm.",
    steps: ["Grab your own thigh with the trapped hand", "Tuck the elbow to your ribs", "Bridge and roll toward the trapped shoulder", "Come up into side control or guard"],
    p: ["hip-mobility", "isolate"],
  }, [
    [SIDE, 2.5, "success", "cannot follow the roll with the grip"],
    [NV, 2, "stuffed", "rides the roll and re-rotates"],
    ["sit.ns.bottom.tapped-kimura", 1.5, "countered", "keeps the grip and finishes"],
  ]);
  r.blk(NV, "straighten-arm", "Straighten the arm to pull out", "dangerous", "Straightening opens the armbar and the elbow.", "Keep the elbow bent and pinned to your ribs.");
  r.thr(NV, "finish", "Rotate the kimura", 4, "sit.ns.bottom.tapped-kimura", "their hips drop and the wrist rotates", ["clasp-and-turn", "turn-turtle", "roll-through"]);
  r.thr(NV, "armbar", "Step over for the armbar", 2, "sit.ns.bottom.tapped-armbar-ns", "their leg steps over your head", ["clasp-and-turn", "turn-turtle"]);

  r.sit(NK, "ns.bottom", "North-south bottom: neck wrapped",
    "Their arm is around your neck with the shoulder across the throat; they are sprawling their hips back. Breathing is restricted.",
    "Turn your chin into the crook and tuck, or turn to your belly before the sprawl.",
    { init: "them", danger: 3, them: ["arm around my neck"], p: ["head-position", "frames"] });
  r.opt(NK, "chin-turn", "Tuck the chin and turn toward their chest", "escape", {
    req: ["their sprawl not finished"],
    why: "Turning the chin into the choking arm turns the jaw out of the shoulder line and buys space to peel the grip.",
    risk: "Too late.",
    steps: ["Tuck the chin", "Turn the head toward them", "Hip escape toward the choking arm"],
    p: ["head-position", "frames"],
  }, [
    [NB, 3, "success", "loses the lock"],
    ["sit.ns.bottom.tapped-ns-choke", 3, "countered", "sprawls and finishes"],
    [NT, 1.5, "partial", "lets you out"],
  ]);
  r.opt(NK, "turn-turtle", "Turn to your belly out of the choke", "escape", {
    g: "t.ns-turn-turtle", why: "Turning removes the throat from the shoulder.",
    risk: "Back exposure.", steps: ["Turn away", "Knees under", "Tuck chin"], p: ["posture-base"], req: [],
  }, [
    [X.turtleBottom, 2, "success", "loses the choke"],
    [X.backBottom, 3, "countered", "follows to the back"],
    ["sit.ns.bottom.tapped-ns-choke", 2, "countered", "keeps the choke as you turn"],
  ]);
  r.opt(NK, "peel", "Two-on-one the choking wrist and peel it down", "escape", {
    req: ["the choking hands are not locked", "you can reach the wrist"],
    why: "The north-south choke needs the forearm against the neck; peeling the wrist down and turning the elbow out breaks the seal before the sprawl lands.",
    risk: "Pulling the wrist while the shoulder stays on the neck can tighten the choke; move the elbow first.",
    steps: ["Grab the choking wrist with both hands", "Pull it down toward your chest and turn your chin into the crook", "Shrug the trapped shoulder to your ear and pull the elbow out", "Bridge and turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [NB, 2.5, "success", "loses the wrist seal"],
    ["sit.ns.bottom.tapped-ns-choke", 2, "countered", "re-locks and sprawls"],
    [NT, 1.5, "partial", "the grip loosens but the chest stays heavy"],
  ]);
  r.thr(NK, "finish", "Sprawl and finish the choke", 5, "sit.ns.bottom.tapped-ns-choke", "hips drop back and the shoulder digs into the throat", ["chin-turn", "turn-turtle", "peel"]);

  r.term("sit.ns.bottom.tapped-ns-choke", "ns.bottom", "Tapped: north-south choke", "Their shoulder and arm close the neck and the lights narrow; you tap in time.", "you-lose", "North-south choke.", "s.ns-choke");
  r.term("sit.ns.bottom.tapped-kimura", "ns.bottom", "Tapped: kimura from north-south", "Your arm is rotated behind your back with the elbow pinned; you tap to the shoulder.", "you-lose", "Kimura.", "s.kimura");
  r.term("sit.ns.bottom.tapped-armbar-ns", "ns.bottom", "Tapped: armbar from north-south", "Your arm is extended across their hips at north-south; you tap before the elbow pops.", "you-lose", "Armbar.", "s.armbar-ns");
}
