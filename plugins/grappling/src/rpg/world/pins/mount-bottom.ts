import { Region, X } from "./dsl.ts";

/**
 * Mount from the bottom: survival, the upa, the elbow-knee escape, frames and reguard, the underhook to knees,
 * and the defence against the mounted arm triangle, mounted triangle, S-mount armbar, kimura and americana.
 * Every success lands on a canonical guard id (or turtle); every back exposure goes to the standing back ids.
 */
export function mountBottom(r: Region) {
  const FLAT = "sit.mount.bottom.flat";
  const FR = "sit.mount.bottom.frames-in";
  const UP = "sit.mount.bottom.upa-set";
  const HI = "sit.mount.bottom.high";
  const TE = "sit.mount.bottom.technical";
  const AT = "sit.mount.bottom.arm-triangle";
  const MT = "sit.mount.bottom.mounted-triangle";
  const SA = "sit.mount.bottom.smount-armbar";
  const KG = "sit.mount.bottom.kimura-grip";
  const WP = "sit.mount.bottom.wrist-pinned";
  const HR = "sit.mount.bottom.half-recovered";
  const EZ = "sit.mount.bottom.ezekiel";

  // ================================================================ flat and pinned
  r.sit(FLAT, "mount.bottom", "Mount bottom: flat and pinned",
    "You are flat on your back under their hips, their knees pinching your ribs, your arms low beside your body and your feet flat and close to your hips. You have no frames and their weight sits on your chest.",
    "Do not bench-press them. Get the elbows inside the knees, build frames, then move the hips in the space the frames buy.",
    { init: "them", danger: 2, you: [], them: ["knees pinching the ribs", "hips on my chest"], p: ["frames", "elbow-knee", "hip-mobility"] });
  r.opt(FLAT, "frames", "Build frames on the hips", "frame", {
    req: ["elbows pulled back inside their knees", "feet flat and close to the hips"],
    why: "Frames are bones against bone: they hold space against weight without strength, and every escape needs one.",
    risk: "Framing with straight arms gives them a lever for the americana or the armbar.",
    steps: ["Slide both forearms inside their knees, palms on their hip bones", "Keep the elbows bent and glued to your ribs", "Plant the feet close to your hips", "Push only enough to stop their weight, not to lift them"],
    p: ["frames", "elbow-knee"],
  }, [
    [FR, 5, "success", "settles for pressure while you frame"],
    [FLAT, 2, "stuffed", "swims your elbows back outside the knees"],
    [UP, 1.5, "partial", "the frames make enough space to load a bridge"],
  ]);
  r.opt(FLAT, "elbow-knee", "Elbow-knee escape to half guard", "escape", {
    g: "t.mount-elbow-knee", req: ["one frame on the hip", "space to turn onto your side"],
    why: "The elbow-knee is the highest-percentage mount escape: it turns the flat pin into a side position and gives you a leg to hold.",
    risk: "Shrimping flat without turning the hip just pushes you under them, and a half guard without an underhook gets flattened.",
    steps: ["Frame the near hip and turn onto your side toward the frame", "Shrimp the hips away and drive the near elbow to the mat", "Slide the near knee inside their hip line", "Lock the half guard and fight for the underhook"],
    p: ["elbow-knee", "hip-mobility", "frames"],
  }, [
    [X.halfBottomFlat, 2, "success", "is late to follow the hip"],
    [FR, 2, "partial", "follows the hip and you keep frames instead"],
    [FLAT, 3, "stuffed", "keeps the hips square and the knee outside"],
    [SA, 1, "countered", "steps over the turning knee and takes the arm"],
  ]);
  r.opt(FLAT, "upa", "Trap an arm and bridge (upa)", "escape", {
    g: "t.mount-trap-roll", req: ["their near arm can be hugged to your chest", "your feet are close enough to plant"],
    why: "The upa is the classic reversal: trap one arm and the same-side foot and roll them over their shoulder.",
    risk: "From flat with no frames the upa is low percentage; if they base wide you land flat and tired, and a failed roll can expose the back.",
    steps: ["Hug their near arm to your chest with both hands", "Plant the same-side foot tight to your hip", "Bridge diagonally over your shoulder, not straight up", "Follow the roll and close your guard"],
    p: ["kuzushi", "hip-mobility"],
  }, [
    ["sit.closed.top.postured", 1.5, "success", "has their weight on the trapped arm with no base"],
    [UP, 2, "partial", "bases wide and you land with the arm still trapped"],
    [FLAT, 3, "stuffed", "sprawls the hips back and flattens the bridge"],
    [HI, 1, "countered", "steps over your head as the bridge turns you"],
  ]);
  r.opt(FLAT, "turn-to-knees", "Turn to your knees (last resort)", "escape", {
    g: "t.mount-to-turtle", req: ["their chest weight has shifted off your shoulders", "you can get both knees under you"],
    why: "Last resort only. Turning to your knees from a held mount gives the back; it is the lesser evil when the armbar or the choke is already landing and you cannot get the elbow-knee. Elbow-knee and upa first.",
    risk: "It shows the back immediately, and a good top player takes the seatbelt before you are on all fours. The escape succeeds only if their chest weight has actually left your shoulders.",
    steps: ["Tuck the elbows and the chin", "Turn onto one shoulder and pull both knees under", "Keep the hands in front of the chest, not on the mat far away", "Come up to the knees with the elbows tight"],
    p: ["back-line", "posture-base"],
  }, [
    [X.turtleBottom, 1, "success", "has no seatbelt yet and their weight is off your shoulders"],
    [X.backBottom, 2.5, "countered", "slides a seatbelt over the shoulder as you turn"],
    [FLAT, 2.5, "stuffed", "drives your chest back to the mat"],
  ]);
  r.opt(FLAT, "bridge-to-open", "Bridge to open space for the frames", "off-balance", {
    req: ["feet flat and close to the hips"],
    why: "A short bridge does not have to reverse; it only has to make them post, and the post buys the space for a frame.",
    risk: "A bridge with no arm trapped is a free ride for them and burns your energy.",
    steps: ["Plant the feet close and bridge the hips up and to one side", "As they post, slide the near forearm to the hip", "Come down onto your side, not flat", "Keep the frame as you land"],
    p: ["kuzushi", "frames"],
  }, [
    [UP, 3, "success", "posts a hand to stop the bridge"],
    [FLAT, 2, "stuffed", "rides the bridge without posting"],
    [FR, 2, "partial", "the bridge opens just enough for one frame"],
  ]);
  r.opt(FLAT, "protect", "Protect the neck and arms", "retention", {
    req: [],
    why: "When there is no space to move, deny the submissions: elbows in, chin down, hands ready to fight the wrist.",
    risk: "Staying passive too long lets them climb to high mount and open the arm attacks anyway.",
    steps: ["Pin both elbows to your ribs", "Tuck the chin and keep the hands between your neck and their hands", "Keep the feet flat and the knees up", "Breathe and wait for their weight to shift"],
    p: ["posture-base", "elbow-knee"],
  }, [
    [FLAT, 4, "success", "stays heavy without opening an attack"],
    [HI, 2, "partial", "climbs toward high mount as you defend"],
    [WP, 1.5, "countered", "pins a wrist to the mat while you wait"],
  ]);
  r.blk(FLAT, "bench-press", "Bench-press them off your chest", "dangerous", "Straight arms against body weight do not work and hand them both wrists for the americana or the armbar; a 145 lb white belt will lose this exchange every time.", "Frame with bent arms and move the hips.");
  r.blk(FLAT, "push-chest", "Push their chest with both palms", "low-percentage", "Pushing the chest moves your arms away from your ribs with no frame and no base; they simply pin the wrists.", "Put the palms on the hips, elbows in.");
  r.blk(FLAT, "wrist-lock", "Crank their wrist from the bottom", "illegal", "Wrist locks are illegal for adult white belts at IBJJF (row 10) and are a poor use of a hand you need for frames.", "Frame the hip instead.", undefined, "XLL");
  r.blk(FLAT, "neck-crank", "Pull their head down and crank the neck", "illegal", "A neck crank is a spinal lock, illegal at IBJJF white belt (row 22) and in ADCC, and a cervical-injury risk; from the bottom it also breaks your own posture.", "Defend the neck, do not attack it.", undefined, "XXX");
  r.thr(FLAT, "mounted-armbar", "Isolate an arm for the mounted armbar", 3, SA, "they pin your wrist to your chest and start to shift their hips", ["frames", "protect", "elbow-knee"]);
  r.thr(FLAT, "arm-triangle", "Trap the near arm for the head-and-arm choke", 2, AT, "their shoulder slides under your near arm beside your neck", ["frames", "protect"]);
  r.thr(FLAT, "mounted-triangle", "Climb the leg for the mounted triangle", 2, MT, "their knee walks up toward your shoulder", ["frames", "protect", "elbow-knee"]);
  r.thr(FLAT, "americana", "Pin the wrist for the americana", 2, WP, "their hand covers your wrist and presses it toward the mat", ["protect", "frames"]);
  r.thr(FLAT, "technical", "Step to technical mount", 1.5, TE, "their foot posts beside your ribs and the knee stays heavy on the ribs", ["frames", "protect", "turn-to-knees"]);
  r.thr(FLAT, "ezekiel", "Slide the forearm under your chin", 2, EZ, "their near forearm slides under your chin and their free hand goes behind your head", ["frames", "protect", "turn-to-knees"]);
  r.thr(FLAT, "gift-wrap", "Thread your wrist behind your back", 2, "sit.mount.bottom.gift-wrap", "their near hand pulls your wrist behind your back", ["frames", "protect", "turn-to-knees"]);

  // ================================================================ ezekiel (bottom)
  r.sit(EZ, "mount.bottom", "Mount bottom: forearm under the chin (Ezekiel)",
    "Their near forearm has slid under your chin, blade up, and their other hand is behind your head or gripping their own wrist. The elbow is tight to their collarbone and they are starting to close the choke.",
    "Get the forearm off the neck before the hands close: turn the chin and peel the wrist, or bridge to make them post.",
    { init: "them", danger: 3, you: [], them: ["forearm under my chin", "hand behind my head"], p: ["isolate", "frames", "head-position"] });
  r.opt(EZ, "chin-peel", "Tuck the chin and peel the forearm down", "escape", {
    req: ["their hands are not fully locked"],
    why: "The Ezekiel needs the forearm blade under the chin; tucking the chin and peeling the wrist down opens the neck before the grip closes.",
    risk: "Pulling the wrist with the elbow tight can drive the forearm into the throat; move the elbow first.",
    steps: ["Tuck your chin and turn it toward their elbow", "Grab their wrist with both hands", "Pull the wrist down toward your chest", "Bridge and turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [FR, 3, "success", "has not locked the hands"],
    ["sit.mount.bottom.tapped-ezekiel", 2.5, "countered", "locks the grip and squeezes"],
    [FLAT, 1.5, "partial", "the forearm comes loose but the pin stays"],
  ]);
  r.opt(EZ, "bridge-roll", "Bridge toward the choking arm", "escape", {
    req: ["feet planted close to the hips"],
    why: "A bridge toward the choking side forces them to post and loosens the forearm before the grip closes.",
    risk: "Bridging under a locked choke burns oxygen you do not have.",
    steps: ["Plant the feet close and bridge toward the choking arm", "Turn your chest into them as you bridge", "Keep both hands on the wrist", "Land on your side and frame"],
    p: ["kuzushi", "frames"],
  }, [
    [UP, 2, "success", "posts and the grip loosens"],
    ["sit.mount.bottom.tapped-ezekiel", 3, "countered", "rides the bridge and tightens"],
    [FR, 1.5, "partial", "the bridge opens the grip but not the position"],
  ]);
  r.opt(EZ, "turn-knees", "Turn to the knees out of the choke", "escape", {
    g: "t.mount-to-turtle", req: ["their chest weight has shifted", "one arm is free"],
    why: "Turning away takes the throat out of the forearm line and changes the choke into a back ride, which is survivable.",
    risk: "Exposes the back and can let them follow to a seatbelt.",
    steps: ["Tuck the chin and the free arm", "Turn onto the shoulder away from the choking arm", "Pull the knees under you", "Keep the elbows tight and rise"],
    p: ["back-line", "posture-base"],
  }, [
    [X.turtleBottom, 2.5, "success", "loses the forearm line as you turn"],
    [X.backBottom, 2, "countered", "follows to the back"],
    ["sit.mount.bottom.tapped-ezekiel", 2, "countered", "keeps the choke as you turn"],
  ]);
  r.blk(EZ, "pull-head", "Pull their hand off the back of your head", "low-percentage", "The hand behind the head is not the choke; pulling it frees your hand from the wrist that is actually closing the forearm.", "Peel the choking wrist and turn the chin.");
  r.thr(EZ, "finish", "Close the wrist and squeeze", 5, "sit.mount.bottom.tapped-ezekiel", "the elbow tightens to their collarbone and the hands close behind your head", ["chin-peel", "bridge-roll", "turn-knees"]);
  r.thr(EZ, "switch-armbar", "Release the choke and trap your wrist", 2, SA, "they let the forearm go and their hand covers your wrist", ["chin-peel", "turn-knees"]);

  // ================================================================ gift wrap (bottom)
  const GWB = "sit.mount.bottom.gift-wrap";
  r.sit(GWB, "mount.bottom", "Mount bottom: gift wrap",
    "Their near wrist is threaded behind your back and their chest pins it there; their other hand controls your far shoulder or head. Your near shoulder is trapped and you cannot frame on that side.",
    "Keep the trapped elbow bent and turn into them; do not turn away or let them flatten you.",
    { init: "them", danger: 2, you: [], them: ["near wrist threaded behind my back", "far shoulder/head control"], p: ["isolate", "frames", "back-line"] });
  r.opt(GWB, "turn-in", "Turn into the trapped arm and bring the near knee inside", "escape", {
    req: ["the wrist is not pinned flat to your back yet"],
    why: "Turning into the gift wrap reduces the shoulder torque and lets you bring a knee inside before they take the back.",
    risk: "Turning away hands them the back; turn into the trapped arm.",
    steps: ["Keep the trapped elbow bent", "Turn the near shoulder toward them", "Bring the near knee inside their hip", "Lock half guard and hunt the underhook"],
    p: ["frames", "elbow-knee", "hip-mobility"],
  }, [
    [FR, 3, "success", "cannot keep the shoulder pinned against the turn"],
    [X.backBottom, 2, "countered", "follows the turn to the back"],
    [FLAT, 2, "stuffed", "flattens you before the knee arrives"],
  ]);
  r.opt(GWB, "elbow-in", "Keep the elbow tight and bridge", "escape", {
    req: ["the wrist thread is not locked"],
    why: "A bent elbow is harder to pin behind the back; the bridge forces them to post and loosens the thread.",
    risk: "Bridging under a locked gift wrap burns energy and can expose the arm.",
    steps: ["Keep the trapped elbow bent and tight to your ribs", "Bridge toward the trapped-arm side", "Turn onto your side as they post", "Pull the elbow free"],
    p: ["frames", "kuzushi", "isolate"],
  }, [
    [FLAT, 2.5, "success", "loses the wrist thread"],
    [GWB, 2, "stuffed", "re-threads the arm"],
    ["sit.mount.bottom.tapped-armbar-mount", 1.5, "countered", "steps over the trapped arm"],
  ]);
  r.opt(GWB, "back-defense", "Tuck the chin and block the seatbelt", "retention", {
    req: ["they are turning you away", "your free hand can reach their over-arm"],
    why: "If the turn is already happening, denying the seatbelt is better than fighting the gift wrap; the back is worse than mount.",
    risk: "Both hands on the seatbelt leaves the trapped arm available for the armbar.",
    steps: ["Tuck the chin and keep the near shoulder high", "Grip their over-arm with the free hand", "Keep the trapped elbow bent", "Wait for the head hand to move"],
    p: ["back-line", "posture-base"],
  }, [
    [GWB, 2.5, "success", "cannot thread the seatbelt under the chin"],
    ["sit.mount.bottom.tapped-armbar-mount", 2, "countered", "abandons the back and steps over the arm"],
    [X.backBottom, 1.5, "partial", "threads a shallow seatbelt as you defend"],
  ]);
  r.thr(GWB, "armbar", "Step over the trapped arm", 3, "sit.mount.bottom.tapped-armbar-mount", "their leg steps over your head", ["turn-in", "elbow-in"]);
  r.thr(GWB, "back", "Slide behind you for the seatbelt", 3, X.backBottom, "their chest slides behind your shoulder", ["turn-in", "back-defense"]);

  // ================================================================ frames in
  r.sit(FR, "mount.bottom", "Mount bottom: frames in",
    "Both forearms are inside their knees on the hip bones, elbows tight, feet flat and close. You have a few centimetres of space and your hips can move, but their cross-face is still light.",
    "This is the moment to move: pick the escape the frames open, and keep the elbow-knee connection as you go.",
    { init: "contested", danger: 1, you: ["both forearms on the hips", "elbows inside the knees"], them: ["hips on my forearms", "hands light on my chest"], p: ["frames", "elbow-knee", "hip-mobility"] });
  r.opt(FR, "elbow-knee", "Elbow-knee to half guard", "escape", {
    g: "t.mount-elbow-knee", req: ["the near frame holds", "you can turn onto your side"],
    why: "With the frames in, the elbow-knee has the space it needs; it is still the highest-percentage escape from mount.",
    risk: "If the top player follows the hip and cross-faces, half guard is flat and hard to play.",
    steps: ["Keep the near frame and turn onto your side", "Shrimp the hips away and post the near elbow", "Slide the near knee inside their hip line", "Lock the half and fight for the underhook immediately"],
    p: ["elbow-knee", "frames", "hip-mobility"],
  }, [
    [X.halfBottomFlat, 3, "success", "is late to follow the hip"],
    [HR, 2, "partial", "keeps the knee in but stays heavy on top of the hip"],
    [FR, 2, "stuffed", "follows the hip and re-settles mount"],
    [FLAT, 2, "countered", "squares you back flat as you turn"],
  ]);
  r.opt(FR, "upa", "Upa from the frames", "escape", {
    g: "t.mount-trap-roll", req: ["their near arm can be trapped against your chest", "the foot on the trapped side is planted"],
    why: "A frame makes the upa work: one hand traps the arm while the other keeps the hip framed, so the bridge has a lever.",
    risk: "If they base wide the roll fails; a half-committed upa into a flat back is worse than not trying.",
    steps: ["Hug the near arm with the frame-side hand and pin it to your chest", "Plant the same-side foot close to your hip", "Bridge over your shoulder and turn into them", "Come up and close the guard"],
    p: ["kuzushi", "frames", "hip-mobility"],
  }, [
    ["sit.closed.top.postured", 2, "success", "has weight on the trapped arm and no base"],
    [FR, 2, "stuffed", "bases wide and you stay under them"],
    [X.halfBottomFlat, 1.5, "partial", "the roll stalls but leaves you on your side with a leg"],
  ]);
  r.opt(FR, "recover-half", "Recover half guard directly", "escape", {
    g: "t.mount-elbow-knee", req: ["their near knee is outside your hip line", "you can bring your near heel to your buttock"],
    why: "The frame on the hip holds their weight while the near leg threads inside; you do not need a full shrimp to get half guard.",
    risk: "A half guard without the underhook is a slow flattening, not an escape.",
    steps: ["Keep the near forearm on the hip", "Slide the near heel toward your own buttock", "Turn the knee inside their near thigh", "Lock your legs and hunt the underhook"],
    p: ["elbow-knee", "inside-space"],
  }, [
    [X.halfBottomFlat, 3, "success", "cannot free the leg before it locks"],
    [FR, 2, "stuffed", "pins the knee outside with a hand"],
    [FLAT, 1.5, "countered", "flattens you as the leg comes in"],
  ]);
  r.opt(FR, "underhook-knees", "Underhook and come to the knees", "escape", {
    req: ["their near arm is not inside your underhook line", "you can get onto your side"],
    why: "If they sit tall or their weight goes to the far side, the near underhook lets you turn in and come up instead of staying underneath.",
    risk: "Coming to the knees without the underhook is a back exposure; a half underhook gets you flattened.",
    steps: ["Slide the near arm under their armpit, palm on their back", "Turn onto the near hip and drive the shoulder under them", "Get the near knee under your hip", "Come up to the knees with the underhook tight"],
    p: ["underhook", "hip-mobility"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "leaves the armpit open as they sit up"],
    [X.turtleBottom, 2, "partial", "the turn is shallow; you end in turtle"],
    [FLAT, 2, "stuffed", "cross-faces and flattens the underhook"],
  ]);
  r.opt(FR, "bridge-shrimp", "Bridge, then shrimp on the landing", "off-balance", {
    req: ["feet flat and close"],
    why: "The bridge makes them post; the shrimp on the way down uses the post to create the gap for a bigger escape.",
    risk: "Two movements with no frame between them is just wasted energy.",
    steps: ["Bridge up and to one side", "As they post, land on your side and shrimp the hips away", "Keep the near forearm on the hip", "Re-set the frames before they re-settle"],
    p: ["kuzushi", "hip-mobility", "frames"],
  }, [
    [UP, 2, "success", "posts and stays off balance"],
    [FR, 2, "partial", "rides the bridge and you keep the frames"],
    [FLAT, 2, "stuffed", "rides the bridge and lands back on you"],
  ]);
  r.opt(FR, "protect", "Hold the frames and defend", "retention", {
    req: [],
    why: "If the frames are holding and no escape is open, keeping them in place is progress: the top player has to spend energy to break them.",
    risk: "Frames alone do not escape; stalling lets them climb to high mount.",
    steps: ["Keep both forearms on the hips, elbows bent", "Keep the feet flat and the knees up", "Watch their knees for the climb to high mount", "Take the first opening they give"],
    p: ["frames", "posture-base"],
  }, [
    [FR, 3, "success", "spends energy trying to break the frames"],
    [HI, 2, "partial", "climbs toward high mount"],
    [FLAT, 1.5, "countered", "pins the elbows and flattens the frames"],
  ]);
  r.blk(FR, "arm-outside", "Frame with one arm outside their knee", "low-percentage", "An arm outside the knee is a lever for the armbar and the americana; the elbow must stay inside the knee line.", "Pull the elbow inside before framing.");
  r.thr(FR, "high", "Climb to high mount", 3, HI, "their knees walk up your ribs toward the armpits", ["elbow-knee", "upa", "protect"]);
  r.thr(FR, "mounted-triangle", "Climb the leg for the triangle", 2, MT, "their knee rises toward your shoulder and the far arm is trapped", ["elbow-knee", "upa"]);
  r.thr(FR, "armbar", "Step over for the armbar", 2, SA, "they trap your wrist and shift their weight toward your head", ["protect", "elbow-knee"]);
  r.thr(FR, "kimura", "Thread the kimura grip on the framing arm", 2, KG, "their free hand cups your wrist and the other slides under your elbow", ["protect", "elbow-knee", "upa"]);

  // ================================================================ upa set
  r.sit(UP, "mount.bottom", "Mount bottom: the upa is loaded",
    "Their near arm is hugged to your chest and your same-side foot is planted tight to your hip. Your hips are loaded to bridge diagonally over your shoulder.",
    "The roll is committed: bridge over the shoulder, not straight up, and follow it into the guard.",
    { init: "contested", danger: 1, you: ["near arm hugged to my chest", "same-side foot planted"], them: ["weight on the trapped arm", "wide base"], p: ["kuzushi", "hip-mobility"] });
  r.opt(UP, "upa", "Bridge and roll them over", "escape", {
    g: "t.mount-trap-roll", req: ["the arm stays trapped to your chest", "the foot stays planted through the roll"],
    why: "Once the arm and the foot are trapped, the roll is a mechanical reversal; the bridge goes over your shoulder, not to the ceiling.",
    risk: "If they free the arm or step wide they land on top of the bridge; if you bridge straight up you only lift them.",
    steps: ["Clamp the arm to your chest with both hands", "Bridge diagonally over the trapped-arm shoulder", "Keep the foot planted and drive the hips through", "Follow the roll and close your guard"],
    p: ["kuzushi", "hip-mobility"],
  }, [
    ["sit.closed.top.postured", 4, "success", "has no base on the trapped side"],
    [FLAT, 2, "stuffed", "sprawls the hips back and lands on you"],
    [HI, 2, "countered", "frees the arm and steps over your head"],
  ]);
  r.opt(UP, "elbow-knee-fallback", "Abort the roll into the elbow-knee", "escape", {
    g: "t.mount-elbow-knee", req: ["the roll does not move them", "you still have one frame"],
    why: "A failed upa leaves you on your side, which is exactly the elbow-knee starting position; do not fight a roll that is not moving.",
    risk: "Switching late can strand you on your side with no frame.",
    steps: ["Let the bridge die and stay on your side", "Post the near elbow and keep the hip frame", "Slide the near knee inside their hip line", "Lock half guard"],
    p: ["chain", "elbow-knee"],
  }, [
    [X.halfBottomFlat, 3, "success", "is still recovering from the bridge"],
    [FR, 2, "partial", "the knee does not get inside; you keep frames"],
    [FLAT, 2, "stuffed", "flattens you before the knee arrives"],
  ]);
  r.opt(UP, "turn-to-knees", "Turn the failed roll into turtle", "escape", {
    g: "t.mount-to-turtle", req: ["the bridge turns your hips away from them", "their chest weight has moved forward"],
    why: "A bridge that does not reverse still turns you; continuing the turn to the knees is a legitimate exit when the mount has opened.",
    risk: "The back is exposed the whole way and a seatbelt ends the escape.",
    steps: ["Keep the arm trapped as a shield", "Turn onto the shoulder away from them", "Tuck the elbows and pull the knees under", "Come up with the hands in front of the chest"],
    p: ["back-line", "hip-mobility"],
  }, [
    [X.turtleBottom, 2, "success", "is off balance from the bridge"],
    [X.backBottom, 2, "countered", "rides the turn and takes the seatbelt"],
    [FLAT, 2, "stuffed", "re-settles on top before you get the knees under"],
  ]);
  r.opt(UP, "hold", "Hold the load and breathe", "retention", {
    req: [],
    why: "If they have posted wide and the roll is dead, holding the trapped arm keeps a hand off your neck and gives you a second attempt.",
    risk: "Holding the arm costs your frames and lets them climb.",
    steps: ["Keep the arm hugged but slide the other forearm to the hip", "Keep the feet flat and the hips loaded", "Watch their base; roll the moment it narrows", "Do not bridge until the arm is tight"],
    p: ["frames", "kuzushi"],
  }, [
    [UP, 3, "success", "stays wide and heavy"],
    [FLAT, 1.5, "countered", "frees the arm and flattens you"],
    [HI, 1.5, "partial", "climbs while you hold"],
  ]);
  r.thr(UP, "free-arm", "Free the trapped arm and post", 3, HI, "their arm turns and the elbow slides toward your chest line", ["upa", "hold"]);
  r.thr(UP, "back-take", "Roll with the turn and take the back", 2, X.backBottom, "they feel the turn and slide behind your shoulder", ["elbow-knee-fallback", "hold"]);

  // ================================================================ high mount bottom
  r.sit(HI, "mount.bottom", "High mount bottom: knees in the armpits",
    "Their knees are up in your armpits and their hips are high on your chest; your arms are pinned under the knees or trapped against your own body. There is almost no space and the submissions are close.",
    "The elbows are the whole fight: get them inside the knees or the armbar and the triangle come without a scramble.",
    { init: "them", danger: 2, you: [], them: ["knees in my armpits", "hips high on my chest"], p: ["isolate", "frames", "elbow-knee"] });
  r.opt(HI, "elbows-in", "Get the elbows inside the knees", "frame", {
    req: ["your hands are not pinned above your head"],
    why: "High mount is an arm-control position; the elbows inside the knees are the only frame that stops the mounted triangle and the armbar.",
    risk: "Pulling an elbow in with a straight arm invites the armbar; the elbow must stay bent.",
    steps: ["Pull the elbows down toward your ribs, hands close to your chest", "Turn the forearms so the palms face your own chest", "Keep the elbows bent and tight", "Slide them inside their knees one at a time"],
    p: ["elbow-knee", "frames"],
  }, [
    [FR, 3, "success", "keeps the knees wide and lets the elbows in"],
    [HI, 2, "stuffed", "closes the knees and pins the elbows"],
    [SA, 1.5, "countered", "traps the straight arm as it pulls"],
  ]);
  r.opt(HI, "knee-in", "Walk a knee inside their hip line", "escape", {
    g: "t.mount-elbow-knee", req: ["one elbow is inside the knee", "your hip can turn toward that side"],
    why: "From high mount the half guard is underneath you; a knee inside the hip line converts the arm-control pin into a leg fight.",
    risk: "If the knee does not get past their hip they simply climb back to high mount.",
    steps: ["Keep the elbow inside the knee", "Turn onto that side and draw the near heel to your buttock", "Drive the knee inside their hip line", "Lock the half guard and hunt the underhook"],
    p: ["elbow-knee", "inside-space"],
  }, [
    [X.halfBottomFlat, 3, "success", "keeps the hips high and cannot stop the knee"],
    [HR, 1.5, "partial", "the knee gets inside but the hips stay pinned"],
    [HI, 2, "stuffed", "pins the knee outside with a hand"],
    [FR, 2, "partial", "you get one elbow in but no knee"],
  ]);
  r.opt(HI, "turn-to-knees", "Turn to the knees out of high mount (last resort)", "escape", {
    g: "t.mount-to-turtle", req: ["their hips are high enough to let your shoulders turn", "one elbow is free"],
    why: "Last resort. High mount keeps the shoulders down, so a turn is hard; when it works it is because the hips came high, but it gives the back and the mounted triangle if the leg follows. Try the elbows inside the knees and the elbow-knee first.",
    risk: "Turning under high mount gives the back and the mounted triangle if the leg follows.",
    steps: ["Tuck the chin and the free arm", "Turn onto the shoulder and pull the knees under", "Keep the elbows tight to the ribs", "Rise to the knees with the hands in front"],
    p: ["back-line", "hip-mobility"],
  }, [
    [X.turtleBottom, 1.5, "success", "is slow to follow the turn"],
    [X.backBottom, 2.5, "countered", "follows the turn and takes the seatbelt"],
    [HI, 2, "stuffed", "keeps the hips low and flattens the turn"],
  ]);
  r.opt(HI, "bridge", "Bridge to unseat the high hips", "off-balance", {
    req: ["feet flat and close to the hips"],
    why: "A bridge under high mount does not reverse, but it makes them post and lowers their hips, which is enough to get an elbow inside.",
    risk: "Bridging with the arms still trapped is pure energy loss.",
    steps: ["Plant the feet close and bridge up and to one side", "As they post, pull the elbows toward the ribs", "Land on your side, not flat", "Build the frames from the new space"],
    p: ["kuzushi", "frames"],
  }, [
    [UP, 2, "success", "posts a hand to stop the bridge"],
    [HI, 3, "stuffed", "rides the bridge and stays high"],
    [FR, 1.5, "partial", "the bridge buys one elbow inside"],
  ]);
  r.opt(HI, "protect", "Protect the neck and the arms", "retention", {
    req: [],
    why: "With no frames, the job is to survive the next thirty seconds without giving a wrist or the neck.",
    risk: "Passivity lets them set the arm triangle or the triangle with no resistance.",
    steps: ["Pin the elbows to the ribs and the hands to the chest", "Tuck the chin and turn the forehead toward their near knee", "Keep the knees up to block the hip climb", "Breathe and wait for the hips to move"],
    p: ["posture-base", "isolate"],
  }, [
    [HI, 3, "success", "stays heavy without opening a submission"],
    [MT, 2, "countered", "climbs the leg while you defend"],
    [AT, 1.5, "countered", "traps the near arm as you hold"],
  ]);
  r.blk(HI, "straight-arm-frame", "Frame straight up against their chest", "dangerous", "Straight arms under high mount are exactly the arms the mounted triangle and the armbar need; they cannot hold body weight.", "Keep the elbows bent and inside the knees.");
  r.blk(HI, "sit-up", "Sit straight up into them", "low-percentage", "Sitting up under high mount puts your head and arm between their legs; it is how the mounted triangle gets locked.", "Turn to the side instead.");
  r.thr(HI, "mounted-triangle", "Lock the mounted triangle", 4, MT, "their near knee climbs past your shoulder and the hip slides up", ["elbows-in", "protect", "bridge"]);
  r.thr(HI, "armbar", "Step over for the armbar", 3, SA, "they trap a wrist and start to turn their hips toward your head", ["elbows-in", "protect"]);

  // ================================================================ technical mount bottom
  r.sit(TE, "mount.bottom", "Technical mount bottom: half-turned under the knee",
    "Their knee is up beside your ribs and their other foot is posted behind you; their hand is on your head or near shoulder and your far side is open. You are half-turned and the back is exposed.",
    "Do not turn away: fight the head hand, keep the near shoulder facing them, and recover half guard before the seatbelt goes in.",
    { init: "them", danger: 2, you: ["near forearm across their knee"], them: ["knee on the ribs", "hand on my head", "foot posted"], p: ["back-line", "frames", "head-position"] });
  r.opt(TE, "turn-in", "Turn into them and recover half", "escape", {
    g: "t.mount-elbow-knee", req: ["their head hand is not locked on the far shoulder", "the near knee can slide inside"],
    why: "Facing them removes the back take and puts the near leg between you; technical mount is weakest when you turn into the knee.",
    risk: "Turning into a posted knee can drive the knee into your ribs and flatten you.",
    steps: ["Strip the head hand with your near forearm", "Turn the near shoulder toward their knee", "Slide the near knee inside their hip line", "Lock the half guard and underhook"],
    p: ["inside-space", "elbow-knee", "head-position"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "keeps the knee light and lets you turn in"],
    [FR, 2, "partial", "you get frames but not the leg"],
    [X.backBottom, 2, "countered", "follows the turn and takes the seatbelt"],
  ]);
  r.opt(TE, "hip-escape", "Hip-escape away from the posted foot", "escape", {
    req: ["the head hand is light", "space between your hip and their knee"],
    why: "The posted foot cannot follow a hip escape as fast as a knee; moving away from the post is the shortest route to half guard.",
    risk: "Escaping toward the posted foot gives them the back.",
    steps: ["Frame the knee with the near forearm", "Shrimp the hips away from the posted foot", "Bring the near heel to the buttock and the knee inside", "Lock the half guard"],
    p: ["hip-mobility", "frames"],
  }, [
    [X.halfBottomFlat, 3, "success", "cannot slide the posted foot fast enough"],
    [TE, 2, "stuffed", "follows the hip with the knee"],
    [X.backBottom, 1.5, "countered", "uses the gap to take the back"],
  ]);
  r.opt(TE, "grab-knee", "Frame the knee and push it across", "frame", {
    req: ["the knee is beside your ribs, not on your chest"],
    why: "The knee on the ribs is the pin; pushing it across the centreline opens the hip escape and the turn-in at the same time.",
    risk: "Pushing the knee with a straight arm exposes the elbow to the armbar.",
    steps: ["Grip the knee or the shin with the near hand", "Push it across your centreline with a bent arm", "Keep the far forearm on the posted thigh", "Move the hips into the space"],
    p: ["frames", "inside-space"],
  }, [
    [FR, 3, "success", "lets the knee be pushed across"],
    [TE, 1.5, "stuffed", "drives the knee back into the ribs"],
    [SA, 1, "countered", "traps the pushing arm as it extends"],
  ]);
  r.opt(TE, "bridge", "Bridge into the posted foot", "off-balance", {
    req: ["feet flat and close"],
    why: "A bridge toward the posted foot can unseat the light technical base; even a small post buys the frames.",
    risk: "Bridging away from the post rolls you toward the back exposure.",
    steps: ["Plant the feet and bridge toward the posted foot", "As they post, pull the elbows inside", "Land on your side toward the knee", "Build frames and look for half guard"],
    p: ["kuzushi", "frames"],
  }, [
    [UP, 2, "success", "has to post to keep the base"],
    [HI, 1.5, "partial", "they ride the bridge and climb"],
    [TE, 2, "stuffed", "the posted foot holds and you stay under"],
  ]);
  r.opt(TE, "protect-back", "Protect the back: chin, elbows, shoulder", "retention", {
    req: [],
    why: "If the turn is not available, denying the seatbelt is the priority: the back is worse than mount.",
    risk: "Defending the back with both hands leaves the near arm open for the armbar.",
    steps: ["Tuck the chin and keep the near shoulder high", "Keep both elbows inside their reach", "Pin the near wrist to your own chest", "Wait for the head hand to move"],
    p: ["back-line", "posture-base"],
  }, [
    [TE, 3, "success", "cannot get the seatbelt under the chin"],
    [X.backBottom, 2, "countered", "threads the seatbelt as you defend"],
    [SA, 1.5, "countered", "takes the near arm while both hands defend the back"],
  ]);
  r.thr(TE, "back-take", "Slide behind for the seatbelt", 3, X.backBottom, "their hips slide toward your far hip and the head hand pulls your shoulder", ["turn-in", "protect-back"]);
  r.thr(TE, "armbar", "Step over the near arm", 2, SA, "they trap your near wrist against their chest", ["grab-knee", "protect-back"]);

  // ================================================================ mounted arm triangle (bottom)
  r.sit(AT, "mount.bottom", "Mount bottom: the arm triangle is closing",
    "Their shoulder is under your near arm and your own arm is pressed against your neck. Their hands are locking behind your neck and the first squeeze has started.",
    "This is a choke, not a pin: get the trapped elbow out or turn into them before the grip closes, and tap if it locks.",
    { init: "them", danger: 3, you: [], them: ["shoulder under my near arm", "hands locked behind my neck"], p: ["isolate", "frames", "dilemma"] });
  r.opt(AT, "elbow-out", "Pull the trapped elbow out and frame", "escape", {
    req: ["their hands are not fully locked", "the elbow can turn toward your ribs"],
    why: "The choke needs your arm across your own neck; pulling the elbow to the ribs removes one side of the choke.",
    risk: "Pulling the elbow with a straight arm feeds the armbar; the elbow stays bent.",
    steps: ["Shrug the trapped shoulder toward your ear", "Turn the elbow toward your ribs and pull it down", "Frame the near hip with the freed hand", "Turn onto your side and shrimp"],
    p: ["isolate", "frames"],
  }, [
    [FR, 3, "success", "has not locked the hands yet"],
    ["sit.mount.bottom.tapped-arm-triangle-mount", 3, "countered", "locks the grip as the elbow turns"],
    [X.halfBottomFlat, 1.5, "partial", "the elbow comes free and you get half guard"],
  ]);
  r.opt(AT, "bridge-toward", "Bridge toward the trapped arm", "escape", {
    req: ["feet flat and close to the hips"],
    why: "Bridging toward the trapped side turns the choke into a roll and forces them to post, which opens the grip.",
    risk: "A bridge under a locked choke burns oxygen you do not have.",
    steps: ["Plant the feet and bridge toward the trapped-arm side", "Turn your chest into theirs as you bridge", "Keep the elbow bent and tight", "Land on your side and frame"],
    p: ["kuzushi", "dilemma"],
  }, [
    [UP, 2, "success", "posts to stop the roll and the grip loosens"],
    ["sit.mount.bottom.tapped-arm-triangle-mount", 3, "countered", "rides the bridge and tightens the choke"],
    [FR, 1.5, "partial", "the bridge opens the grip but not the position"],
  ]);
  r.opt(AT, "pull-arm-free", "Pull the trapped arm free and turn to half", "escape", {
    req: ["their grip is shallow", "the near knee can slide inside"],
    why: "If the hands are not locked, ripping the elbow out while turning to the knees beats waiting for the squeeze.",
    risk: "A half-freed arm still in the choke tightens it when you turn.",
    steps: ["Turn the trapped wrist toward their thumb", "Pull the elbow down and out in one motion", "Turn onto the near side and bring the knee inside", "Lock half guard before they re-lock"],
    p: ["isolate", "elbow-knee"],
  }, [
    [X.halfBottomFlat, 2, "success", "has not locked the hands"],
    ["sit.mount.bottom.tapped-arm-triangle-mount", 3, "countered", "closes the grip as the arm pulls"],
    [FR, 2, "partial", "the arm comes free but the pin stays"],
  ]);
  r.opt(AT, "defend", "Defend the neck and wait for the grip to slip", "retention", {
    req: [],
    why: "A shallow arm triangle can be survived; keep the trapped shoulder from closing the neck and let them burn their grip.",
    risk: "A locked arm triangle does not slip; waiting on a locked choke is how people go to sleep.",
    steps: ["Turn the forehead toward the trapped arm to open the neck", "Keep the trapped elbow bent and off your neck", "Keep both hands between their hands and your neck", "Tap early if the pressure closes"],
    p: ["posture-base", "isolate"],
  }, [
    [AT, 2, "success", "cannot close the grip"],
    ["sit.mount.bottom.tapped-arm-triangle-mount", 2, "countered", "closes the grip and squeezes"],
    [FR, 1.5, "partial", "their grip loosens and you get a frame"],
  ]);
  r.blk(AT, "push-head", "Push their head away with the free hand", "low-percentage", "Pushing the head does nothing to the shoulder that is choking you and uses the hand you need to fight the grip.", "Fight the grip and the trapped elbow.");
  r.blk(AT, "wait-it-out", "Wait to see if the choke finishes", "dangerous", "A locked arm triangle closes the carotids in seconds; waiting costs consciousness, not just position.", "Defend early and tap when it locks.");
  r.thr(AT, "finish", "Walk the hips and finish the choke", 5, "sit.mount.bottom.tapped-arm-triangle-mount", "their hips walk toward the trapped arm and the hands lock behind your neck", ["elbow-out", "bridge-toward", "pull-arm-free"]);

  // ================================================================ mounted triangle (bottom)
  r.sit(MT, "mount.bottom", "Mount bottom: the mounted triangle is locked",
    "Their leg is over your shoulder and the ankle is locked under their other knee; your near arm is trapped across your own neck and they are still sitting high on your chest.",
    "The triangle needs your trapped shoulder; pull the arm out or sit up and stack before the squeeze closes.",
    { init: "them", danger: 3, you: [], them: ["leg over my shoulder", "ankle locked", "near arm trapped"], p: ["isolate", "fulcrum", "dilemma"] });
  r.opt(MT, "pull-arm-out", "Pull the trapped arm out of the triangle", "escape", {
    req: ["the ankle is not fully locked", "the elbow can turn toward your chest"],
    why: "Without the trapped shoulder the triangle is only a leg across the neck; the arm is the first thing to free.",
    risk: "Pulling the arm while the legs are locked can drive the shoulder into your own neck.",
    steps: ["Turn the trapped wrist toward their thumb", "Pull the elbow down to your ribs in one motion", "Frame the near hip with the freed hand", "Turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [FR, 2, "success", "has not locked the ankle yet"],
    ["sit.mount.bottom.tapped-mounted-triangle", 3, "countered", "locks the ankle as the arm pulls"],
    [X.halfBottomFlat, 1.5, "partial", "the arm comes free and you get half"],
  ]);
  r.opt(MT, "sit-up-stack", "Sit up and stack into them", "escape", {
    req: ["their hips are high enough to let you sit up", "the trapped arm is across your chest, not your neck"],
    why: "Sitting up shortens the triangle and puts your weight into their hips; it is the standard mounted-triangle defence.",
    risk: "Sitting up with the arm across your neck tightens the choke.",
    steps: ["Tuck the chin and keep the trapped arm across your chest", "Sit up and drive the top of your head toward their hip", "Hug their hips and stack them", "Come to your knees as they open the legs"],
    p: ["posture-base", "pressure"],
  }, [
    ["sit.closed.top.postured", 2, "success", "cannot keep the legs closed against the stack"],
    ["sit.mount.bottom.tapped-mounted-triangle", 2, "countered", "pulls the head down and re-tightens"],
    [X.halfBottomFlat, 1.5, "partial", "the stack opens the legs but they recover half"],
  ]);
  r.opt(MT, "turn-in", "Turn toward the trapped arm and shrimp", "escape", {
    req: ["their hips are light on the trapped side"],
    why: "Turning toward the trapped arm relieves the shoulder and opens the hip escape; turning away is exactly what the choke wants.",
    risk: "Turning the wrong way drives the shoulder into the neck.",
    steps: ["Turn the forehead toward the trapped arm", "Shrimp the hips away from the triangle side", "Bring the near knee inside their hip", "Lock half guard"],
    p: ["angle", "hip-mobility"],
  }, [
    [X.halfBottomFlat, 2, "success", "keeps the hips light on that side"],
    ["sit.mount.bottom.tapped-mounted-triangle", 2, "countered", "follows the turn and re-tightens"],
    [FR, 1.5, "partial", "the turn buys a frame but no leg"],
  ]);
  r.opt(MT, "protect", "Defend the neck and wait", "retention", {
    req: [],
    why: "If the legs are locked and the arm cannot come free, keeping the trapped shoulder off the neck is the only defence.",
    risk: "A locked triangle finishes; waiting is not a plan beyond a few seconds.",
    steps: ["Keep the trapped arm across your chest, not your throat", "Turn the forehead toward the trapped arm", "Keep the free hand on their hip to stop the angle", "Tap early if it closes"],
    p: ["posture-base", "isolate"],
  }, [
    [MT, 2, "success", "cannot close the angle"],
    ["sit.mount.bottom.tapped-mounted-triangle", 2, "countered", "closes the angle and squeezes"],
  ]);
  r.blk(MT, "stand-up", "Stand and lift them to slam out", "dangerous", "Standing with the triangle locked lets you lift them, and a drop is a slam. It is illegal in IBJJF and sub-only and at ADCC Opens; ADCC Adult Trials/Worlds allows a slam only while locked in a submission, but a drop on the head or neck is still a spinal-injury risk. Stack from your knees or tap.", "Keep your knees on the mat and stack, never lift and drop.");
  r.thr(MT, "finish", "Close the angle and squeeze", 5, "sit.mount.bottom.tapped-mounted-triangle", "their hips turn and the ankle locks tighter", ["pull-arm-out", "sit-up-stack", "turn-in"]);
  r.thr(MT, "switch-armbar", "Switch to the armbar", 2, "sit.mount.bottom.tapped-armbar-mount", "they release the leg and step over your head", ["protect", "turn-in"]);

  // ================================================================ S-mount armbar (bottom)
  r.sit(SA, "mount.bottom", "Mount bottom: the S-mount armbar is extending",
    "Their knee is under the shoulder of your trapped arm and their heel is on your far hip; your wrist is trapped at their chest, thumb up, and your elbow sits on their hip line. The arm is starting to extend.",
    "The armbar is beaten before it extends: clasp, hide the thumb and bend, or sit up and stack. Once the hips lift, tap.",
    { init: "them", danger: 3, you: [], them: ["knee under my shoulder", "heel on my far hip", "wrist trapped at their chest"], p: ["fulcrum", "isolate", "alignment"] });
  r.opt(SA, "clasp", "Clasp your hands and hold the arm bent", "retention", {
    req: ["your free hand can reach the trapped hand", "the elbow is not already past your shoulder line"],
    why: "Clasping doubles the strength on the trapped arm and forces them to break the grip before the hips can extend.",
    risk: "A clasp only buys time; if you hold it without turning or sitting up they break it and finish.",
    steps: ["Grab your own trapped wrist with the free hand", "Pull both hands to your chest and bend the elbow", "Turn the thumbs up and keep the elbow off the hip line", "Look for the turn-in as they fight the grip"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [SA, 3, "success", "cannot break the clasp quickly"],
    ["sit.mount.bottom.tapped-armbar-mount", 2, "countered", "breaks the clasp and extends the arm"],
    [FR, 1.5, "partial", "they release the armbar and re-settle S-mount"],
  ]);
  r.opt(SA, "hide-thumb-bend", "Hide the thumb and bend the elbow", "escape", {
    req: ["the wrist is not pinned past your midline", "the elbow can turn toward your ribs"],
    why: "The armbar needs the thumb up and the elbow on the hip line; turning the thumb down and bending removes both.",
    risk: "Bending late, once the hips are lifting, only makes the elbow extend against the turn.",
    steps: ["Turn the thumb down and rotate the forearm toward your ribs", "Pull the elbow below their hip line", "Frame their near hip with the freed hand", "Shrimp away from the knee"],
    p: ["alignment", "isolate"],
  }, [
    [FR, 2, "success", "the elbow comes off the hip line"],
    ["sit.mount.bottom.tapped-armbar-mount", 3, "countered", "keeps the wrist and extends as you turn"],
    [X.halfBottomFlat, 1.5, "partial", "the arm comes free and you recover half"],
  ]);
  r.opt(SA, "sit-up-stack", "Sit up and stack the knee", "escape", {
    req: ["their hips are still low", "the trapped arm is across your chest"],
    why: "Sitting up takes the space the armbar needs; the top player has to sit back to finish, which opens the legs.",
    risk: "Sitting up with the arm still extended straightens it further.",
    steps: ["Tuck the chin and hug the trapped arm to your chest", "Sit up and drive your head toward their near hip", "Stack their hips over their shoulders", "Come to your knees as the knee opens"],
    p: ["posture-base", "pressure"],
  }, [
    ["sit.closed.top.postured", 2, "success", "cannot keep the knee under the shoulder against the stack"],
    ["sit.mount.bottom.tapped-armbar-mount", 2, "countered", "sits back and extends as you rise"],
    [X.halfBottomFlat, 1.5, "partial", "the stack opens the knee and you recover half"],
  ]);
  r.opt(SA, "roll-toward", "Roll toward the trapped arm", "escape", {
    req: ["their far foot is not blocking the roll", "the arm is still bent"],
    why: "Rolling toward the trapped arm takes the pressure off the elbow and can carry you into their guard or half guard.",
    risk: "Rolling the wrong way or with a straight arm finishes the armbar for them.",
    steps: ["Turn the trapped thumb down and keep the elbow bent", "Roll the shoulder toward their knee", "Keep the arm hugged to your chest", "Come up into half or closed guard"],
    p: ["angle", "hip-mobility"],
  }, [
    [X.halfBottomFlat, 2, "success", "follows the roll too late"],
    ["sit.mount.bottom.tapped-armbar-mount", 3, "countered", "rides the roll and extends the elbow"],
  ]);
  r.blk(SA, "straighten-pull", "Straighten the arm to pull it out", "dangerous", "Straightening the arm is the armbar; the elbow is already on the hip line and the hips only have to lift.", "Bend the elbow and turn the thumb down.");
  r.blk(SA, "lift-and-slam", "Lift them and slam out of the armbar", "dangerous", "Lifting and dropping a training partner is a slam: illegal in IBJJF and a spinal-injury risk; it also does not break the armbar grip.", "Stack from the knees or tap.");
  r.thr(SA, "finish", "Lift the hips and finish", 5, "sit.mount.bottom.tapped-armbar-mount", "their knees pinch and the hips start to rise", ["clasp", "hide-thumb-bend", "roll-toward"]);
  r.thr(SA, "switch-triangle", "Switch to the mounted triangle", 2, "sit.mount.bottom.tapped-mounted-triangle", "they release the wrist and bring the leg over your shoulder", ["sit-up-stack", "clasp"]);

  // ================================================================ kimura grip (bottom)
  r.sit(KG, "mount.bottom", "Mount bottom: they have the kimura grip",
    "Their figure-four is on your wrist from mount, your elbow is pinned to your ribs and your shoulder is being rotated. Your hand is off the mat and the rotation is starting.",
    "Keep the elbow bent and grab your own body; rolling toward the grip is the escape, straightening the arm is the injury.",
    { init: "them", danger: 2, you: [], them: ["figure-four on my wrist", "elbow pinned to my ribs"], p: ["isolate", "chain", "hip-mobility"] });
  r.opt(KG, "clasp-roll", "Clasp your body and roll toward the grip", "escape", {
    req: ["the elbow is still bent", "your feet are planted"],
    why: "Rolling toward the trapped shoulder relieves the rotation and can carry you over into their guard; the grip cannot follow the roll.",
    risk: "Rolling away from the grip tears the shoulder; the roll must go toward the trapped arm.",
    steps: ["Grab your own thigh or belt with the trapped hand", "Tuck the elbow to your ribs", "Bridge and roll toward the trapped shoulder", "Come up into closed guard or half"],
    p: ["hip-mobility", "isolate"],
  }, [
    ["sit.closed.top.postured", 2, "success", "cannot follow the roll with the grip"],
    [UP, 2, "partial", "the roll stalls but the rotation stops"],
    ["sit.mount.bottom.tapped-kimura-mount", 2, "countered", "rides the roll and re-rotates the wrist"],
  ]);
  r.opt(KG, "grab-thigh", "Grab your own thigh and stall the rotation", "retention", {
    req: ["the trapped hand can reach your own leg"],
    why: "A hand anchored to your own body is much harder to rotate; it buys the time to set up the roll.",
    risk: "Stalling without rolling lets them switch to the armbar.",
    steps: ["Grip your own thigh with the trapped hand", "Pull the elbow tight to the ribs", "Keep the shoulder square to the mat", "Bridge and roll the moment their weight shifts"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [KG, 3, "success", "cannot rotate the anchored arm"],
    ["sit.mount.bottom.tapped-kimura-mount", 2, "countered", "peels the hand and finishes the rotation"],
    [FR, 1.5, "partial", "they release the kimura and frame"],
  ]);
  r.opt(KG, "turn-in", "Turn into them to relieve the shoulder", "escape", {
    req: ["their weight is on the far side", "the near knee can come inside"],
    why: "Turning into the grip reduces the rotation and puts your knee in the way of their hips.",
    risk: "Turning into a locked kimura can still finish the shoulder; keep the elbow bent.",
    steps: ["Keep the elbow bent and the hand on your own body", "Turn the near shoulder toward them", "Bring the near knee inside their hip", "Lock half guard"],
    p: ["angle", "elbow-knee"],
  }, [
    [X.halfBottomFlat, 2, "success", "cannot keep the shoulder square against the turn"],
    ["sit.mount.bottom.tapped-kimura-mount", 2, "countered", "follows the turn and finishes"],
    [FR, 1.5, "partial", "the turn buys a frame"],
  ]);
  r.blk(KG, "straighten", "Straighten the arm to slip the grip", "dangerous", "A straight arm in a kimura grip is an armbar waiting; straightening also loads the shoulder in the worst direction.", "Keep the elbow bent and roll toward the grip.");
  r.blk(KG, "yank", "Yank the arm out against the figure-four", "dangerous", "Yanking against a locked figure-four strains the shoulder and elbow before you can tap; the grip does not open to strength.", "Roll toward the grip instead.");
  r.thr(KG, "finish", "Rotate the kimura", 5, "sit.mount.bottom.tapped-kimura-mount", "their chest drops and the wrist rotates toward your back", ["clasp-roll", "grab-thigh", "turn-in"]);
  r.thr(KG, "switch-armbar", "Switch to the armbar", 2, "sit.mount.bottom.tapped-armbar-mount", "they release the wrist and step the leg over your head", ["grab-thigh", "turn-in"]);

  // ================================================================ wrist pinned (americana threat)
  r.sit(WP, "mount.bottom", "Mount bottom: your wrist is pinned for the americana",
    "Their hand covers your wrist and presses it to the mat beside your head; their other hand is sliding under your elbow. The elbow is bent and the shoulder is about to rotate.",
    "The americana needs the wrist on the mat and the elbow pinned: pull the elbow to the ribs, or sit up and take the wrist back.",
    { init: "them", danger: 2, you: [], them: ["hand pinning my wrist to the mat", "other hand under my elbow"], p: ["isolate", "frames", "hip-mobility"] });
  r.opt(WP, "pull-elbow", "Pull the elbow to your ribs", "escape", {
    req: ["the wrist is not pinned above your head", "the elbow is still bent"],
    why: "The americana needs the elbow away from the body; pulling it to the ribs removes the lever and the wrist follows.",
    risk: "Pulling with a straight arm lets them switch to the armbar.",
    steps: ["Keep the elbow bent and drag it toward your ribs", "Turn the wrist toward their thumb", "Frame their hip with the freed hand", "Shrimp and turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [FR, 3, "success", "has not pinned the elbow yet"],
    ["sit.mount.bottom.tapped-americana-mount", 2, "countered", "pins the elbow and rotates the shoulder"],
    [X.halfBottomFlat, 1.5, "partial", "the wrist comes free and you recover half"],
  ]);
  r.opt(WP, "sit-up", "Sit up and take the wrist back", "escape", {
    req: ["their weight is not on your chest", "the wrist is not pinned above the shoulder line"],
    why: "Sitting up changes the angle of the pinned wrist and forces them to choose between the lock and the mount.",
    risk: "Sitting up with the wrist still pinned can drive the shoulder into the lock.",
    steps: ["Tuck the chin and sit up toward the pinned hand", "Turn the wrist toward their thumb as you rise", "Hug their near hip", "Stack them or come to half guard"],
    p: ["posture-base", "isolate"],
  }, [
    [UP, 2, "success", "cannot hold the wrist against the sit-up"],
    [FR, 2, "partial", "they release the americana and frame"],
    ["sit.mount.bottom.tapped-americana-mount", 2, "countered", "rides the sit-up and finishes the rotation"],
  ]);
  r.opt(WP, "turn-in", "Turn into them with the elbow tight", "escape", {
    req: ["the near knee can come inside", "the elbow is bent"],
    why: "Turning the shoulder into them takes the rotation out of the americana and opens the half-guard route.",
    risk: "Turning with the wrist still pinned can finish the lock against your own body.",
    steps: ["Pull the elbow to the ribs", "Turn the near shoulder toward them", "Slide the near knee inside their hip", "Lock half guard"],
    p: ["angle", "elbow-knee"],
  }, [
    [X.halfBottomFlat, 2, "success", "cannot keep the wrist pinned against the turn"],
    ["sit.mount.bottom.tapped-americana-mount", 2, "countered", "follows the turn and finishes"],
    [FR, 1.5, "partial", "the turn frees the wrist but not the position"],
  ]);
  r.opt(WP, "clasp", "Clasp your own hands and hold", "retention", {
    req: ["the free hand can reach the pinned hand"],
    why: "Two hands on the wrist beat one; the clasp forces them to spend time breaking it, which is time for the hips to move.",
    risk: "A clasp does not escape; if you never move they break it and finish.",
    steps: ["Grab your own pinned hand with the free hand", "Pull both hands to your chest", "Keep the elbow bent and off the mat", "Roll toward the pinned side as they fight the grip"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [WP, 2.5, "success", "cannot break the clasp quickly"],
    ["sit.mount.bottom.tapped-americana-mount", 1.5, "countered", "breaks the clasp and finishes"],
    [FR, 1.5, "partial", "they abandon the americana and re-settle"],
  ]);
  r.blk(WP, "straight-arm", "Straighten the arm to unpin the wrist", "dangerous", "Straightening the arm is the armbar: the wrist is pinned and the elbow is the only thing keeping the arm safe.", "Keep the elbow bent and pull it to the ribs.");
  r.thr(WP, "finish", "Finish the americana", 4, "sit.mount.bottom.tapped-americana-mount", "their chest drops and the wrist drags toward your hip", ["pull-elbow", "sit-up", "clasp"]);
  r.thr(WP, "switch-armbar", "Switch to the armbar", 2, "sit.mount.bottom.tapped-armbar-mount", "they release the wrist and step the leg over your head", ["pull-elbow", "clasp"]);
  r.thr(WP, "switch-kimura", "Switch to the kimura", 2, "sit.mount.bottom.tapped-kimura-mount", "they thread the figure-four as your hand comes off the mat", ["pull-elbow", "turn-in"]);

  // ================================================================ half recovered
  r.sit(HR, "mount.bottom", "Mount bottom: half guard recovered",
    "Your near knee is inside their hip line and your shin is across their thigh; half guard is nearly locked but their cross-face is still on and your hips are flat.",
    "Half guard is only an escape when you are on your side with the underhook; lock the leg, get the underhook, then come up.",
    { init: "contested", danger: 1, you: ["near knee inside the hip", "shin across the thigh"], them: ["cross-face", "near arm inside"], p: ["underhook", "inside-space", "elbow-knee"] });
  r.opt(HR, "lock-half", "Lock the half guard and turn to your side", "escape", {
    req: ["the near leg is inside their thigh", "their cross-face is not locked on the far shoulder"],
    why: "A locked half guard with the hips on their side is the difference between a pin and a leg fight; lock it before you fight for the underhook.",
    risk: "A flat half guard with no underhook is the easiest position in the sport to flatten and pass.",
    steps: ["Triangle your legs around their trapped thigh", "Turn onto your side toward the trapped leg", "Keep the top knee under their ribs", "Hunt the underhook with the top arm"],
    p: ["inside-space", "underhook"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "cannot free the leg once it locks"],
    [FLAT, 2, "countered", "cross-faces and flattens you before the lock"],
  ]);
  r.opt(HR, "dogfight", "Come up to the dogfight", "escape", {
    req: ["the near underhook is available", "you can get onto the elbow"],
    why: "The dogfight is half guard played standing: the underhook and the knee under their hip put you in a position to sweep or take the back.",
    risk: "Coming up without the underhook is a guillotine and a flattened half guard.",
    steps: ["Dig the near underhook, palm on their far shoulder blade", "Come up onto the near elbow", "Bring the near knee under their hip", "Drive your head into their ribs and stand the torso up"],
    p: ["underhook", "posture-base", "back-line"],
  }, [
    [X.halfBottomUnderhook, 3, "success", "keeps the underhook shallow and lets you rise"],
    [FLAT, 2, "countered", "whizzers and flattens you back down"],
    [X.halfBottomFlat, 1.5, "stuffed", "steps over the trapped leg before you rise"],
  ]);
  r.opt(HR, "close-guard", "Bring the shin across and close the guard", "escape", {
    req: ["their posture is broken or they are low", "the far foot can reach their back"],
    why: "If they stay low, closing the guard turns the half guard into a full guard with distance control.",
    risk: "Closing the guard with a strong top player already cross-facing means the guard gets opened again immediately.",
    steps: ["Keep the half lock and turn the top knee across", "Bring the far foot around their back", "Lock the ankles and break their posture", "Keep the cross-face off your neck"],
    p: ["inside-space", "posture-base"],
  }, [
    ["sit.closed.bottom.posture-broken", 2, "success", "stays low and lets the foot come around"],
    [X.halfBottomFlat, 2, "stuffed", "keeps the posture and blocks the far foot"],
    [FLAT, 1.5, "countered", "flattens you before the ankles cross"],
  ]);
  r.opt(HR, "bridge", "Bridge to finish the escape", "off-balance", {
    req: ["feet planted and the half lock in place"],
    why: "The half lock keeps their leg; a bridge now can roll them into the guard or open the underhook.",
    risk: "Bridging without the underhook lets them ride and re-flatten.",
    steps: ["Plant the free foot and bridge into their trapped leg", "Keep the half lock and the top knee under their ribs", "Turn onto your side as they post", "Take the underhook or come to the knees"],
    p: ["kuzushi", "inside-space"],
  }, [
    [UP, 2, "success", "posts and the half lock holds"],
    [FLAT, 2, "countered", "rides the bridge and re-flattens"],
    [X.halfBottomUnderhook, 1.5, "partial", "the bridge opens the underhook"],
  ]);
  r.opt(HR, "keep-knee", "Keep the knee line and defend the pass", "retention", {
    req: [],
    why: "If the underhook is not there, the priority is the knee line: keep the knee under their ribs and wait for the pass attempt.",
    risk: "A passive half guard gets cross-faced and flattened.",
    steps: ["Keep the top knee under their ribs and the shin across the thigh", "Keep the elbows inside the knee line", "Turn onto your side, never flat", "Take the underhook the moment their hand leaves the mat"],
    p: ["inside-space", "frames"],
  }, [
    [HR, 3, "success", "cannot pass the knee line"],
    [X.halfBottomFlat, 1.5, "stuffed", "flattens the knee and passes"],
    [FLAT, 1.5, "countered", "steps over and re-mounts"],
  ]);
  r.blk(HR, "flat-knee", "Play half guard flat with the knee outside", "low-percentage", "Half guard only works on your side with the knee under their ribs; flat, it is a worse mount bottom.", "Turn onto your side first.");
  r.thr(HR, "flatten", "Cross-face and flatten the half guard", 3, X.halfBottomFlat, "their cross-face tightens and their hips drop", ["lock-half", "dogfight", "keep-knee"]);
  r.thr(HR, "step-over", "Step over the trapped leg and re-mount", 3, FLAT, "their free leg lifts and the knee comes across your thigh", ["bridge", "close-guard", "keep-knee"]);

  // ================================================================ terminals (you lose, bottom)
  r.term("sit.mount.bottom.tapped-armbar-mount", "mount.bottom", "Tapped: S-mount armbar",
    "The elbow is extended across their hip line with the knee under your shoulder; you tap before it pops.", "you-lose", "They finished the S-mount armbar.", "s.armbar-mount");
  r.term("sit.mount.bottom.tapped-mounted-triangle", "mount.bottom", "Tapped: mounted triangle",
    "The leg and your own trapped shoulder close the neck while you are flat under mount; you tap.", "you-lose", "They finished the mounted triangle.", "s.mounted-triangle");
  r.term("sit.mount.bottom.tapped-arm-triangle-mount", "mount.bottom", "Tapped: arm triangle from mount",
    "Your own trapped shoulder and their shoulder close both carotids; you tap before the lights dim.", "you-lose", "They finished the arm triangle from mount.", "s.arm-triangle-mount");
  r.term("sit.mount.bottom.tapped-kimura-mount", "mount.bottom", "Tapped: kimura from mount",
    "Your arm is rotated behind your back with the elbow pinned; you tap to the shoulder.", "you-lose", "They finished the kimura from mount.", "s.kimura");
  r.term("sit.mount.bottom.tapped-americana-mount", "mount.bottom", "Tapped: americana from mount",
    "Your wrist is dragged toward your hip while the elbow is pinned; you tap to the shoulder rotation.", "you-lose", "They finished the americana from mount.", "s.americana");
  r.term("sit.mount.bottom.tapped-ezekiel", "mount.bottom", "Tapped: Ezekiel choke from mount",
    "The forearm blade and the hand behind your head close both carotids; you tap before the lights dim.", "you-lose", "They finished the Ezekiel from mount.", "s.ezekiel");
}
