import { Region, X } from "./dsl.ts";

/**
 * Mount from the top: the mount family (settled, high, S-mount, technical, low), the arm triangle,
 * the mounted triangle, the S-mount armbar and the kimura-trap web. Judo pins are covered by kesa.ts;
 * this file is the modern mount game the learner's declared top game is built on.
 */
export function mountTop(r: Region) {
  const SET = "sit.mount.top.settled";
  const FR = "sit.mount.top.they-framing";
  const BR = "sit.mount.top.they-bridging";
  const TU = "sit.mount.top.they-turning";
  const HI = "sit.mount.high.top.settled";
  const HAI = "sit.mount.high.top.arm-isolated";
  const SM = "sit.mount.smount.top.settled";
  const SAI = "sit.mount.smount.top.arm-isolated";
  const TE = "sit.mount.technical.top.settled";
  const TT = "sit.mount.technical.top.they-turn-away";
  const LO = "sit.mount.low.top.settled";
  const LO2 = "sit.mount.low.top.they-turn";
  const AM = "sit.mount.top.americana-set";
  const AT = "sit.mount.top.arm-triangle-set";
  const KG = "sit.mount.top.kimura-grip";
  const KB = "sit.mount.top.kimura-bent";
  const KS = "sit.mount.top.kimura-straight";
  const GW = "sit.mount.top.gift-wrap";

  // ================================================================ settled mount
  r.sit(SET, "mount.top", "Mount: settled",
    "Your knees pinch their ribs and your hips sit on their lower ribs, feet wide or toes tucked for base. One hand controls their chin or head, the other floats over their wrist or posts on the mat. Your chest is upright and your weight runs forward through the hips, not through your hands.",
    "Pinch the knees and keep the hips low: every arm outside the knee line is an attack, and every shoulder turn is a back take.",
    { you: ["one hand on the head/chin", "other hand over their wrist or posting"], them: ["hands on my hips or chest"], p: ["position-first", "pressure", "weight-distribution"] });

  r.opt(SET, "climb-high", "Climb the knees to high mount", "transition", {
    g: "t.mount-to-high", req: ["their elbows are not blocking your knees", "you can walk the knees up without lifting the hips"],
    why: "High mount pins the arms under your knees and removes the elbow-knee escape; every submission is closer from there.",
    risk: "If you climb with your weight on your hands they bridge and recover half guard, and a knee that slides too high gives an armbar.",
    steps: ["Keep the head hand heavy and the hips low", "Walk one knee at a time toward their armpit, toes tucked", "Pin their elbows under your knees as the knees arrive", "Sit up tall only after both knees are high"],
    p: ["position-first", "pressure"],
  }, [
    [HI, 5, "success", "keeps their elbows in and lets you climb"],
    [SET, 2, "partial", "keeps the elbows tight and blocks the second knee"],
    [X.halfTop, 1.5, "stuffed", "catches a knee between their legs on the way up"],
    [BR, 1.5, "countered", "bridges as your weight moves to your hands"],
  ]);
  r.opt(SET, "technical", "Step to technical mount", "transition", {
    g: "t.mount-to-technical", req: ["their near arm is controlled", "you can post a foot beside their hip"],
    why: "Technical mount puts one knee up beside their head/shoulder while the other foot posts beside their hip; it is the safest base against the upa and the gateway to the back.",
    risk: "Posting the foot too far back lifts your hips and gives them the elbow-knee escape.",
    steps: ["Keep the head hand on the near side", "Post one foot flat beside their near hip", "Slide the other knee up beside their far shoulder/head and turn it into the shoulder", "Keep the hips low and the chest on their shoulder"],
    p: ["position-first", "weight-distribution"],
  }, [
    [TE, 4, "success", "stays flat as the foot posts"],
    [TU, 2, "partial", "turns into the space the post leaves"],
    [SET, 2, "stuffed", "bridges before the foot is set"],
  ]);
  r.opt(SET, "low-mount", "Drop to low mount", "transition", {
    g: "t.mount-to-low", req: ["their hips are not already turned", "your knees can slide down their ribs"],
    why: "Low mount controls the hips and kills the upa, at the cost of some arm control; it is the right base against a strong bridger.",
    risk: "Dropping the hips too low lets them trap a leg and recover half guard.",
    steps: ["Slide your hips down onto their upper thighs", "Keep the knees wide and the feet hooked or posted", "Keep the chest up and the hands on their chest or hips", "Watch their near knee for the half-guard entry"],
    p: ["weight-distribution", "pressure"],
  }, [
    [LO, 4, "success", "cannot lift the hips against the low weight"],
    [SET, 2, "partial", "keeps the elbows in and stalls the slide"],
    [X.halfTop, 1.5, "countered", "loads a bridge as the hips come down"],
  ]);
  r.opt(SET, "americana-entry", "Pin the wrist for the americana", "transition", {
    g: "t.mount-americana", req: ["their far hand is flat on the mat beside their head", "the elbow is bent about 90 degrees"],
    why: "The americana is the safest first attack from mount: it needs a pinned wrist and a bent elbow, not a rotated shoulder.",
    risk: "Reaching for a wrist that is not pinned lets them sit up or take your arm, and a straight elbow turns the attack into nothing.",
    steps: ["Cover their far wrist with your near hand, palm down", "Slide the other hand under the elbow and grip your own wrist", "Keep the wrist pinned to the mat and let the elbow lift as the wrist travels", "Drag the wrist toward their hip in a slow arc; do not drive the elbow toward their head"],
    p: ["isolate", "pressure"],
  }, [
    [AM, 4, "success", "leaves the hand flat and the elbow down"],
    [FR, 2, "countered", "rips the wrist free and frames on your hips"],
    [X.halfTop, 1.5, "stuffed", "bridges while your hand is committed"],
  ]);
  r.opt(SET, "arm-triangle-entry", "Trap the arm for the head-and-arm choke", "transition", {
    g: "t.mount-arm-triangle", req: ["their near arm is above their shoulder line or across their own neck", "your head can get to the trapped-arm side"],
    why: "When they frame or push your head, the near arm is already beside the neck; the mount turns their frame into the choke.",
    risk: "Chasing the choke with a loose head lets them get an underhook and roll you into half guard.",
    steps: ["Pin their near arm against their own neck with your shoulder", "Slide your head to the trapped-arm side and your arm under their neck", "Lock your hands behind the neck, gable or S-grip", "Keep the hips low until the grip is closed"],
    p: ["isolate", "pressure", "alignment"],
  }, [
    [AT, 4, "success", "keeps the arm across their own neck"],
    [FR, 2, "countered", "rips the arm out and frames"],
    [SET, 2, "stuffed", "keeps the elbow in front of the neck as a shield"],
  ]);
  r.opt(SET, "kimura-grip", "Take the kimura grip from mount", "transition", {
    req: ["their far wrist is reachable without lifting your chest", "their elbow is bent and close to their ribs"],
    why: "The kimura grip is the hub of the mount attack web: bent arm is a kimura, straight arm an armbar, turning away a back take.",
    risk: "Reaching across your own base lets them bridge; losing the pin to chase a grip is a bad trade.",
    steps: ["Cup their far wrist with the near hand", "Thread the other hand under the elbow and grip your own wrist", "Pin the elbow to their ribs with your forearm", "Sit back toward their head to keep the shoulder loaded"],
    p: ["isolate", "chain"],
  }, [
    [KG, 4, "success", "leaves the arm bent and the elbow exposed"],
    [FR, 2, "countered", "yanks the wrist loose and frames"],
    [BR, 1.5, "stuffed", "bridges as you reach across"],
  ]);
  r.opt(SET, "ezekiel", "Ezekiel choke (no-gi hand version)", "submission", {
    g: "t.mount-ezekiel", req: ["their hands are low or trapped under your knees", "your forearm can slide under the chin without crossing the mouth"],
    why: "When the hands are low the forearm slides under the chin and the other hand locks behind the head; it is a fast, legal opportunist's choke.",
    risk: "The forearm across the mouth or a hand pressing the windpipe is a foul; a loose elbow lets them turn the chin down and strip it.",
    steps: ["Slide the near forearm under the chin, blade up, elbow tight to their collarbone", "Slip the free hand behind their head, palm on the back of the neck", "Wedge the elbow and close the wrists slowly", "Keep your head low so they cannot sit up into you"],
    p: ["position-first", "pressure", "isolate"],
  }, [
    ["sit.mount.top.tap-ezekiel-mount", 2, "success", "tries to pull the forearm down with both hands"],
    [SET, 2, "stuffed", "turns the chin down and traps the forearm"],
    [FR, 2, "countered", "gets both hands on your forearm and shoves it up"],
  ]);
  r.opt(SET, "take-the-back", "Follow the shoulder turn to the back", "back-take", {
    g: "t.mount-back-exposed", req: ["their near shoulder has started to turn away from the mat", "you can keep your hips behind their hips"],
    why: "A mounted opponent turns to escape the pressure; the turn presents the seatbelt, and the back is worth more than any single submission.",
    risk: "Chasing the back while they stay flat leaves you beside them with no pin; if you step too far you give up mount for half guard.",
    steps: ["Keep the head hand on the far side and let the near shoulder turn", "Slide your chest to their back as the shoulder clears", "Thread the seatbelt over the shoulder and under the armpit", "Insert the near hook before you settle your weight"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away and gives the seatbelt line"],
    [TE, 2, "partial", "stops half-turned; technical mount is the consolation"],
    [X.turtleTop, 2, "stuffed", "gets both knees under and you end riding turtle"],
    [X.backBottom, 1, "reversal", "turns through your chase and takes your back"],
  ]);
  r.opt(SET, "gift-wrap", "Thread the gift wrap", "transition", {
    g: "t.mount-back-exposed", req: ["their near elbow is loose or framing", "your head hand keeps their far shoulder down"],
    why: "The gift wrap pins their near wrist behind their own back and removes the last frame, making the armbar and the back take one grip away.",
    risk: "Threading the wrist takes a hand off the head; if their shoulder turns first you lose the pin.",
    steps: ["Keep the head hand on the far shoulder", "Cup their near wrist and pull it behind their back", "Thread the wrist to their far hip/neck and pin it with your chest", "Keep your hips low through the thread"],
    p: ["isolate", "chain", "back-line"],
  }, [
    [GW, 4, "success", "leaves the near arm bent behind them"],
    [FR, 2, "countered", "keeps the elbow tight and re-frames"],
    [BR, 1.5, "stuffed", "bridges during the thread"],
  ]);
  r.opt(SET, "tighten", "Tighten the mount: knees, hips, head", "retention", {
    req: [],
    why: "A heavy mount costs them energy and forces the frame or the bridge you want; it is the right move when no attack is open.",
    risk: "Stalling gives a patient opponent time to build frames, and a static mount is easier to upa than a moving one.",
    steps: ["Pinch the knees into their ribs and slide the heels back", "Drop the hips onto their lower ribs", "Keep one hand on the head, one on the wrist", "Stay tall through the spine, no belly space"],
    p: ["pressure", "weight-distribution"],
  }, [
    [SET, 5, "success", "wastes energy pushing at your hips"],
    [FR, 2, "partial", "builds frames as you settle"],
    [BR, 1.5, "countered", "loads a bridge while you tighten"],
  ]);
  r.blk(SET, "wrist-lock", "Crank the wrist from mount", "illegal", "Wrist locks are illegal for adult white belts at IBJJF (rules book 6.2.3 M, row 10); they are legal in ADCC and most sub-only rules but carry injury risk, especially on a flexible partner.", "Compete under rules where wrist locks are legal.", undefined, "XLL");
  r.blk(SET, "neck-crank", "Crank the head to make them turn", "illegal", "A neck crank without a choke is a spinal lock: illegal at IBJJF white belt (row 22) and in ADCC, and a real neck-injury risk.", "Use head position to pin, not to crank.", undefined, "XXX");
  r.blk(SET, "forearm-face", "Drive the forearm across the mouth and nose", "dangerous", "Forearm pressure on the face is a foul in most rules and can cut or injure; it also lifts your weight off their chest.", "Keep the cross-face on the jaw line, not the face.");
  r.blk(SET, "post-both-hands", "Post both hands on their chest and lean", "low-percentage", "Both arms forward means no base behind you: a bridge rolls you over the top and the posted arms become levers for armbars.", "Keep one hand back as a base.");
  r.thr(SET, "upa", "Trap an arm and foot and roll you", 2, X.closedBottomPostured, "they hug your near arm to their chest and plant the same-side foot high", ["tighten", "low-mount", "technical"]);
  r.thr(SET, "knee-in", "Shrimp a knee inside and recover half guard", 3, X.halfTop, "their near knee slides toward your hip line and their hip turns", ["low-mount", "tighten", "climb-high"]);
  r.thr(SET, "turtle", "Turn away to hands and knees", 2, X.turtleTop, "their far shoulder drops and both knees come under the hips", ["take-the-back", "tighten"]);

  // ================================================================ gift wrap
  r.sit(GW, "mount.top", "Mount: gift wrap",
    "Their near wrist is threaded behind their own back and pinned by your chest; your other hand controls the far shoulder or head, so their near shoulder cannot turn. The armbar and the back take are both open.",
    "Keep the wrist threaded and the head clamped; the armbar and the back take are the branches, not a crank.",
    { init: "contested", danger: 1, you: ["near wrist threaded behind their back", "head/far-shoulder control"], them: ["near arm trapped"], p: ["isolate", "chain", "back-line"] });
  r.opt(GW, "armbar", "Step over for the gift-wrap armbar", "submission", {
    g: "t.mount-armbar", req: ["the wrist stays threaded behind their back", "their head is controlled"],
    why: "The gift wrap pins the shoulder and hand behind them; stepping over the head takes the elbow without a grip fight.",
    risk: "Releasing the wrist to step lets them turn in; keep it threaded until your leg is over.",
    steps: ["Keep the wrist threaded and the head hand heavy", "Step the near leg over their head", "Pinch your knees and slide your hips to the shoulder", "Lift the hips into the elbow"],
    p: ["fulcrum", "isolate", "chain"],
  }, [
    ["sit.mount.top.tap-armbar-mount", 2.5, "success", "cannot free the wrapped arm"],
    [KG, 2, "partial", "the arm comes free but you keep the mount"],
    [GW, 2, "stuffed", "keeps the elbow bent and blocks the step"],
  ]);
  r.opt(GW, "back", "Take the back off the gift wrap", "back-take", {
    g: "t.mount-back-exposed", req: ["the wrapped shoulder turns away", "your hips can follow behind theirs"],
    why: "The gift wrap stops the near arm from framing; as they turn, the seatbelt is already half built.",
    risk: "If they stay flat, chasing the back gives up mount.",
    steps: ["Keep the wrist threaded and the head hand on the far shoulder", "Slide your chest to their back as the shoulder clears", "Thread the seatbelt with the free arm", "Insert the near hook before settling"],
    p: ["back-line", "chain", "position-first"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away under the wrapped arm"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under"],
  ]);
  r.opt(GW, "kimura", "Switch the gift wrap to a kimura", "submission", {
    g: "t.kimura-finish", req: ["the wrist can be re-threaded into a figure-four", "their elbow stays bent"],
    why: "If they keep the elbow bent and turn the wrist out of the wrap, the same control becomes a kimura; if they straighten it, switch to the armbar.",
    risk: "The grip change lets the arm slip; keep the head control.",
    steps: ["Keep the head hand heavy", "Cup the wrist and thread the figure-four under the elbow", "Pin the elbow to their ribs", "Rotate the wrist toward their back slowly"],
    p: ["chain", "isolate", "dilemma"],
  }, [
    ["sit.mount.top.tap-kimura-mount", 2, "success", "cannot straighten the arm"],
    [KG, 2, "partial", "the arm frees but you keep the grip"],
    [GW, 1.5, "stuffed", "clasps the hands"],
  ]);

  // ================================================================ they are framing
  r.sit(FR, "mount.top", "Mount: they are framing",
    "Both their hands are on your hips or your chest, elbows bent, pushing you upright. Their hips are still free and one elbow has come off their ribs to make the frame, so the arm is outside the knee line.",
    "A frame is an arm you can attack and a hip you can follow: pin the elbow, or take the space the frame leaves.",
    { init: "contested", danger: 1, you: ["head hand", "wrist hand"], them: ["both hands framing on hips/chest"], p: ["frames", "isolate", "angle"] });
  r.opt(FR, "pin-elbow-americana", "Pin the framing elbow and take the americana", "transition", {
    g: "t.mount-americana", req: ["one of their hands is flat on the mat", "the elbow is bent, not locked straight"],
    why: "The framing hand is already on the mat line; pin it and the americana is a short arc with no grip fight.",
    risk: "If the framing elbow is straight the wrist slips out and you have spent your base on a grip.",
    steps: ["Cover the flat hand with your palm, thumb side down", "Slide the other hand under their elbow", "Grip your own wrist and pin the elbow to the mat", "Drag the wrist toward their hip"],
    p: ["isolate", "pressure"],
  }, [
    [AM, 4, "success", "keeps the hand flat as you cover it"],
    [FR, 2, "stuffed", "tears the hand free and re-frames"],
    [X.halfTop, 1.5, "countered", "bridges as you commit your weight to the arm"],
  ]);
  r.opt(FR, "arm-triangle-through-frame", "Turn the frame into the head-and-arm choke", "transition", {
    g: "t.mount-arm-triangle", req: ["their near forearm is across their own jaw or neck", "your head can pass to the trapped-arm side"],
    why: "A hand on your chest is a hand across their own neck once your shoulder drives it there; the frame becomes the choke.",
    risk: "If they keep the elbow wide the choke is loose and they can sit up into you.",
    steps: ["Pin the framing forearm against their own neck with your shoulder", "Slide your head past the arm to the far side", "Thread your arm under their neck and lock hands", "Keep the hips low while the grip closes"],
    p: ["isolate", "pressure", "alignment"],
  }, [
    [AT, 4, "success", "keeps the arm across the neck as you press"],
    [FR, 2, "stuffed", "turns the elbow out and keeps the frame"],
    [X.halfTop, 1.5, "countered", "bridges before the grip locks"],
  ]);
  r.opt(FR, "smount-from-push", "Ride the push into S-mount", "transition", {
    g: "t.mount-to-smount", req: ["they push your hips or chest away", "their near arm is inside your knee line"],
    why: "Their push creates exactly the space the S-mount needs: the knee slides under the shoulder as the hips come up.",
    risk: "If you lift the knee before the arm is trapped they recover half guard underneath it.",
    steps: ["Let the push lift your hips a little", "Slide the near knee under the shoulder of the arm you are trapping", "Plant the other foot on the opposite hip, heel to hip", "Settle the hips low over their trapped arm"],
    p: ["fulcrum", "isolate", "dilemma"],
  }, [
    [SM, 4, "success", "pushes until the knee is under the shoulder"],
    [FR, 2, "stuffed", "stops pushing and keeps the frame"],
    [X.closedBottomPostured, 1.5, "countered", "uses the lifted hip to bridge and roll"],
  ]);
  r.opt(FR, "armbar-posted-arm", "Armbar the posted arm", "submission", {
    g: "t.mount-armbar", req: ["one hand is posted straight on the mat or on your chest", "you can trap the wrist without lifting your hips"],
    why: "A straight framing arm is one grip from an armbar; the posting arm cannot bend fast enough once the wrist is trapped.",
    risk: "If the elbow bends before your leg steps over, the armbar disappears and you may lose mount.",
    steps: ["Trap the wrist against your chest, thumb up", "Step the near leg over their head, heel to the far shoulder", "Pinch the knees and sit back", "Lift the hips against the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    [SAI, 3, "success", "keeps the arm straight as you step"],
    [SM, 2, "partial", "bends the elbow; you keep S-mount instead"],
    [FR, 2, "stuffed", "retracts the hand before the step"],
  ]);
  r.opt(FR, "sit-tall", "Sit tall, strip the frame and re-settle", "retention", {
    req: [],
    why: "Sometimes the right answer is posture: sitting tall makes the frames weak, and the hands fall away when the angle changes.",
    risk: "Sitting tall lifts your weight; if you do it with both hands busy they bridge.",
    steps: ["Post one hand behind you and sit the chest up", "Strip the highest frame with your forearm", "Re-pinch the knees as the frame falls", "Return the hand to the head"],
    p: ["posture-base", "frames"],
  }, [
    [SET, 4, "success", "lets the frames collapse"],
    [FR, 3, "partial", "re-frames as you settle"],
    [X.closedBottomPostured, 1.5, "countered", "bridges while your hand is behind you"],
  ]);
  r.blk(FR, "push-back", "Shove their hands off with straight arms", "low-percentage", "Straight arms against a frame have no leverage and hand them the wrist; you also give up your base to push.", "Move your hips and head instead.");
  r.thr(FR, "elbow-knee", "Turn a frame into the elbow-knee escape", 4, X.halfTop, "one hand leaves the frame and grabs their own knee", ["smount-from-push", "pin-elbow-americana", "sit-tall"]);
  r.thr(FR, "bridge", "Bridge under the frames", 2, BR, "both feet plant close and the hips load", ["sit-tall", "smount-from-push"]);

  // ================================================================ they are bridging
  r.sit(BR, "mount.top", "Mount: they are bridging",
    "Their feet are planted close to their hips and both arms are inside; they bridge straight up under your chest to unseat you or set up a trap-and-roll. Each bridge forces you to post a hand.",
    "Ride the bridge and keep the hips low: the bridge spends their energy and loads the arm they post.",
    { init: "them", danger: 2, you: ["head hand", "wrist hand"], them: ["both arms inside", "feet planted high"], p: ["weight-distribution", "kuzushi", "dilemma"] });
  r.opt(BR, "ride-base", "Ride the bridge and re-settle the base", "retention", {
    req: [],
    why: "A bridge moves you, not them; stay heavy through the hips and let them land back under you.",
    risk: "If you post both hands behind you the next bridge rolls you over them.",
    steps: ["Stay low and let the hips travel with the bridge", "Post one hand only, wide, never behind your shoulder line", "Re-pinch the knees as they land", "Keep the head hand heavy"],
    p: ["weight-distribution", "posture-base"],
  }, [
    [SET, 4, "success", "spends the bridge and lands flat"],
    [BR, 3, "partial", "bridges again immediately"],
    [X.halfTop, 1.5, "countered", "uses the rise to slide a knee inside"],
  ]);
  r.opt(BR, "low-mount", "Drop to low mount as they bridge", "transition", {
    g: "t.mount-to-low", req: ["their hips are lifting", "you can slide your hips down before they land"],
    why: "The bridge lifts their hips toward you; following them down to the thighs kills the upa and keeps the pin.",
    risk: "Landing too low lets them trap a leg and recover half guard.",
    steps: ["Let the bridge lift you, then sit the hips down on their thighs", "Keep the knees wide and the toes hooked", "Put both hands on their chest", "Posture up as they land"],
    p: ["weight-distribution", "position-first"],
  }, [
    [LO, 4, "success", "lands with their hips under your low weight"],
    [SET, 2, "partial", "stops the bridge and you stay high"],
    [X.halfTop, 2, "countered", "traps a leg as the hips come down"],
  ]);
  r.opt(BR, "technical-mount", "Switch to technical mount over the bridge", "transition", {
    g: "t.mount-to-technical", req: ["the bridge turns them slightly to one side"],
    why: "A bridge that turns them is the cue for technical mount: the posted foot stops the roll and the knee stays on the shoulder.",
    risk: "Posting the foot behind you gives the bridge a lever.",
    steps: ["Keep the head hand on the bridge-side shoulder", "Post the foot beside their near hip, not behind your hip", "Slide the other knee up beside their far shoulder/head", "Keep the hips low as they land"],
    p: ["position-first", "weight-distribution"],
  }, [
    [TE, 4, "success", "cannot roll through the posted base"],
    [SET, 2, "stuffed", "stops the turn and stays square"],
    [X.halfTop, 1.5, "countered", "uses the post to pull a knee inside"],
  ]);
  r.opt(BR, "posted-arm", "Attack the arm they post", "submission", {
    g: "t.mount-armbar", req: ["one arm reaches out to stop the roll", "the wrist is above your knee line"],
    why: "The arm that stops the roll is straight and posted; trap it and the bridge hands you the armbar.",
    risk: "Reaching for the posted arm can lift your hips and let the roll finish.",
    steps: ["Trap the posted wrist against your chest", "Step the near leg over their head", "Pinch the knees and sit back", "Lift the hips slowly into the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    [SAI, 3, "success", "posts the arm to stop the bridge"],
    [SM, 2, "partial", "bends the elbow and you settle into S-mount"],
    [BR, 2, "stuffed", "pulls the arm back and bridges again"],
  ]);
  r.opt(BR, "take-the-back", "Take the back as they turn into the bridge", "back-take", {
    g: "t.mount-back-exposed", req: ["their shoulder turns as the bridge dies", "your hips can stay behind their hips"],
    why: "A failed bridge often ends in a shoulder turn; the seatbelt is closer than re-settling mount.",
    risk: "If they stay square you end beside them with no pin.",
    steps: ["Let the shoulder turn, keep your chest on it", "Thread the seatbelt over and under", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away as the bridge fails"],
    [TE, 2, "partial", "stops half-turned; you take technical mount"],
    [SET, 2, "stuffed", "stays square and you return to mount"],
  ]);
  r.blk(BR, "post-hands-back", "Post both hands wide behind you", "dangerous", "Both hands behind the shoulder line give the bridge a lever and expose the arms; you can be rolled and armbarred in one motion.", "Post one hand at a time, inside the shoulder line.");
  r.thr(BR, "trap-roll", "Trap an arm and a foot and roll you", 3, X.closedBottomPostured, "one arm hugs yours to their chest and the same-side foot hooks high", ["ride-base", "low-mount", "technical-mount"]);
  r.thr(BR, "turtle", "Turn to hands and knees as the bridge falls", 2, X.turtleTop, "both knees come under and the far shoulder drops", ["take-the-back", "ride-base"]);

  // ================================================================ they are turning
  r.sit(TU, "mount.top", "Mount: they are turning away",
    "They turn onto one hip and slide a shoulder toward the mat, hunting turtle or a back exposure. Their near elbow is under them and the far arm reaches back for your leg.",
    "Do not chase the hips: take the back or the arm the turn offers, and keep your base behind their hips.",
    { init: "them", danger: 1, you: ["head hand"], them: ["near elbow under them", "far arm reaching back"], p: ["back-line", "chain", "angle"] });
  r.opt(TU, "technical", "Follow into technical mount", "transition", {
    g: "t.mount-to-technical", req: ["their shoulder is turning but the hips have not followed"],
    why: "Technical mount is the bridge between mount and the back; the posted leg keeps you on top while the turn develops.",
    risk: "If you post too far back they complete the turn under your leg.",
    steps: ["Keep chest on the turning shoulder", "Post the foot beside their near hip", "Slide the other knee up beside their far shoulder/head", "Keep the head hand on the far shoulder"],
    p: ["position-first", "back-line"],
  }, [
    [TE, 4, "success", "cannot complete the turn under the post"],
    [TT, 2, "partial", "keeps turning; you follow"],
    [X.turtleTop, 2, "stuffed", "gets both knees under and you ride"],
  ]);
  r.opt(TU, "back", "Take the back on the turn", "back-take", {
    g: "t.mount-back-exposed", req: ["their shoulder clears your chest", "your hips can slide behind theirs"],
    why: "A completed shoulder turn is the seatbelt; taking it now is worth more than forcing them flat.",
    risk: "If the hips stay square you end beside them, and a sloppy seatbelt can be shrugged off into turtle.",
    steps: ["Slide your chest onto their back as the shoulder clears", "Thread the over-arm above the shoulder and the under-arm below the armpit", "Lock the seatbelt and put your forehead on their far shoulder blade", "Insert the near hook before you settle"],
    p: ["back-line", "position-first"],
  }, [
    [X.seatbeltTop, 4, "success", "turns the shoulder through"],
    [X.turtleTop, 2, "partial", "gets to turtle; you ride with the seatbelt"],
    [X.neutral, 1.5, "countered", "comes up to their feet as you chase"],
  ]);
  r.opt(TU, "armbar", "Armbar the reaching arm", "submission", {
    g: "t.mount-armbar", req: ["their far arm reaches back for your leg", "you can trap the wrist without losing the head"],
    why: "The arm that reaches back to stop the turn is straight and away from the body, which is the armbar grip handed to you.",
    risk: "If you chase the arm and lose the shoulder the turn completes and you are under turtle.",
    steps: ["Trap the reaching wrist against your chest", "Step the near leg over their head as they turn", "Pinch the knees and sit back", "Lift the hips into the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    [SAI, 3, "success", "leaves the arm back as it turns"],
    [SM, 2, "partial", "bends the elbow; you take S-mount"],
    [X.turtleTop, 1.5, "stuffed", "pulls the arm in and completes the turtle"],
  ]);
  r.opt(TU, "remount", "Square them back up and re-mount", "transition", {
    req: ["their hips have not turned past 45 degrees"],
    why: "If the turn is early, driving the near shoulder back to the mat is cheaper than chasing the back.",
    risk: "Fighting the turn with your upper body leaves your hips high and your base narrow.",
    steps: ["Drop your chest onto the near shoulder", "Drive it back toward the mat with your hips behind it", "Re-pinch the knees as they flatten", "Return the hand to the head"],
    p: ["pressure", "position-first"],
  }, [
    [SET, 3, "success", "cannot turn through the shoulder pressure"],
    [TE, 2, "partial", "stops half-turned; you take technical mount"],
    [X.turtleTop, 2, "stuffed", "completes the turn as you drive"],
  ]);
  r.thr(TU, "turtle", "Complete the turn to turtle", 3, X.turtleTop, "both knees come under and the elbows tuck", ["technical", "back", "armbar"]);
  r.thr(TU, "come-up", "Grab your leg and come to their feet", 1.5, X.neutral, "one hand locks on your ankle and the hips rise", ["back", "remount"]);
  r.blk(TU, "head-crank-turn", "Pull their head back to stop the turn", "illegal", "Pulling the head backward is a neck crank (spinal lock), illegal at IBJJF white belt (row 22) and in ADCC; it also cannot stop a hip turn.", "Follow the turn instead of fighting the head.", undefined, "XXX");

  // ================================================================ high mount
  r.sit(HI, "mount.high.top", "High mount: settled",
    "Both knees are up in their armpits with the toes tucked, your hips high on their chest and your head low over their sternum. Their arms are pinned under your knees or trapped across their own body.",
    "Knees in the armpits and hips on the chest: the arms are yours, and the triangle or the armbar is one step away.",
    { you: ["both knees in the armpits", "head low over the chest"], them: ["arms pinned under the knees"], p: ["position-first", "pressure", "isolate"] });
  r.opt(HI, "mounted-triangle", "Step the leg over for the mounted triangle", "submission", {
    g: "t.high-mount-triangle", req: ["one of their arms is trapped between your legs and their neck", "their head is controlled and flat"],
    why: "High mount puts the trapped shoulder and the neck between your legs; the mounted triangle is the highest-percentage choke from here.",
    risk: "If the leg goes over without the arm inside, it is just a leg on the shoulder and they sit up into it.",
    steps: ["Keep the trapped arm across their own neck", "Lift the near leg over the trapped arm and the back of the neck", "Lock the ankle behind the opposite knee", "Fall to the trapped-arm side to angle the choke, pull the head down and squeeze"],
    p: ["isolate", "fulcrum", "position-first"],
  }, [
    ["sit.mount.high.top.tap-mounted-triangle", 3, "success", "keeps the arm inside the legs"],
    [HAI, 2, "partial", "pulls the head out; the arm stays isolated"],
    [HI, 2, "stuffed", "keeps the elbow in and blocks the leg"],
  ]);
  r.opt(HI, "armbar", "Step over for the armbar", "submission", {
    g: "t.mount-armbar", req: ["one wrist is loose above your knee line", "their head is flat and their shoulder pinned"],
    why: "From high mount the step-over is short and the arm is already below your hips; the mount armbar is the direct finish.",
    risk: "Stepping the leg over without the wrist lets them sit up and stack you.",
    steps: ["Trap the wrist against your chest, thumb up", "Step the near leg over their head, heel to the far shoulder", "Pinch the knees and slide the hips toward their shoulder", "Lift the hips into the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    [SAI, 3, "success", "leaves the wrist loose beside the head"],
    [SM, 2, "partial", "bends the elbow; you settle into S-mount"],
    [HI, 2, "stuffed", "hides the arm under your knee"],
  ]);
  r.opt(HI, "smount", "Shift to S-mount", "transition", {
    g: "t.mount-to-smount", req: ["one arm is isolated under a knee", "you can keep the hips low"],
    why: "S-mount is the stable platform for the armbar and the triangle; high mount is the entry, S-mount the workstation.",
    risk: "Lifting the hips to shift lets them bridge and roll.",
    steps: ["Keep the knee tight under the shoulder of the isolated arm", "Slide the hips toward the isolated arm", "Plant the other foot on the opposite hip", "Settle the heel to the hip and the hips low"],
    p: ["fulcrum", "position-first"],
  }, [
    [SM, 4, "success", "cannot lift the isolated arm"],
    [HI, 2, "partial", "blocks the shift and you stay high"],
    [X.halfTop, 1.5, "countered", "bridges as the hips move"],
  ]);
  r.opt(HI, "americana", "Americana from high mount", "submission", {
    g: "t.mount-americana", req: ["their far wrist is flat on the mat beside their head", "the elbow is bent and inside your knee"],
    why: "At high mount the elbow is already trapped by your knee, so the wrist pin is all the americana needs.",
    risk: "If the wrist is under your knee you cannot pin it, and reaching for it lifts your weight.",
    steps: ["Cover the flat wrist with your palm, thumb down", "Slide the other hand under the elbow", "Grip your own wrist and pin the elbow", "Drag the wrist toward their hip"],
    p: ["isolate", "pressure"],
  }, [
    [AM, 4, "success", "leaves the hand flat beside the head"],
    [HI, 2, "stuffed", "keeps the hand under the knee"],
    [FR, 1.5, "countered", "frees a hand and frames as you reach"],
  ]);
  r.opt(HI, "arm-triangle", "Head-and-arm choke from high mount", "submission", {
    g: "t.mount-arm-triangle", req: ["their near arm is across their own neck", "you can slide your head to the trapped-arm side"],
    why: "The trapped arm and the neck are already stacked; the head-and-arm choke finishes without giving up the mount.",
    risk: "If the arm is not across the neck the choke is a squeeze on the shoulder with no carotid pressure.",
    steps: ["Pin the near arm across their neck with your shoulder", "Slide your head to the trapped-arm side", "Lock your hands behind the neck", "Walk your hips toward the trapped arm and squeeze"],
    p: ["isolate", "pressure", "alignment"],
  }, [
    [AT, 4, "success", "keeps the arm across the neck"],
    [HI, 2, "stuffed", "keeps the elbow in front of the neck"],
    [FR, 1.5, "countered", "rips the arm out as the grip closes"],
  ]);
  r.opt(HI, "back", "Take the back if they turn", "back-take", {
    g: "t.mount-back-exposed", req: ["their near shoulder turns away", "your hips can follow behind theirs"],
    why: "High mount makes the turn inevitable for some opponents; the back is the better pin once they turn.",
    risk: "Stepping off high mount to chase can cost you the position entirely.",
    steps: ["Keep chest on the turning shoulder", "Thread the seatbelt as the shoulder clears", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away under the knees"],
    [TE, 2, "partial", "stops half-turned; you take technical mount"],
    [X.turtleTop, 2, "stuffed", "gets to turtle before the seatbelt locks"],
  ]);
  r.opt(HI, "tighten", "Tighten: knees deep, hips heavy", "retention", {
    req: [],
    why: "High mount is only as good as the knee depth: two inches of knee inside the armpit is the difference between a pin and a scramble.",
    risk: "Pushing the knees deeper with your hands lifts your weight.",
    steps: ["Walk the knees one at a time into the armpits", "Keep the toes tucked and the heels under you", "Drop the hips onto the chest", "Keep the head low over the sternum"],
    p: ["pressure", "weight-distribution"],
  }, [
    [HI, 4, "success", "wastes energy pushing at the knees"],
    [FR, 2, "partial", "frees an elbow as you adjust"],
    [X.halfTop, 1.5, "countered", "bridges while your weight shifts"],
  ]);
  r.blk(HI, "knee-on-face", "Plant a knee on their face or throat", "dangerous", "Weight through the knee on the face or throat injures and is usually penalised as unsporting; it is not a pin and gives them a frame.", "Keep the knees in the armpits, not on the head.");
  r.blk(HI, "can-opener", "Crank the head forward (can opener)", "illegal", "A can opener is a neck crank: illegal at IBJJF white belt (row 22) and a cervical-injury risk.", "Use the arm triangle instead.", undefined, "XLX");
  r.blk(HI, "cross-ankles", "Cross your ankles under their back and squeeze", "low-percentage", "Crossed ankles make a weak lock and expose you to a leg lock in rules where they are legal; the pin comes from the knees.", "Keep the feet free and the knees deep.");
  r.thr(HI, "elbow-in", "Get an elbow inside your knee line", 3, FR, "one elbow turns and slides up your inner thigh", ["tighten", "armbar", "smount"]);
  r.thr(HI, "bridge", "Bridge under the high hips", 2, BR, "both feet plant and the hips load", ["tighten", "smount", "armbar"]);

  // ================================================================ high mount, arm isolated
  r.sit(HAI, "mount.high.top", "High mount: the arm is isolated",
    "One of their arms is trapped between your knee and their head, the forearm across their own face; the other arm is under your other knee. Their shoulder is pinned and the neck is exposed.",
    "The arm is trapped and the neck is open: choose the choke if the arm is across the neck, the armbar if the elbow is free.",
    { init: "contested", danger: 1, you: ["knee pinning the near arm", "other knee on the far arm"], them: ["near arm across their own face", "far arm pinned"], p: ["isolate", "dilemma", "fulcrum"] });
  r.opt(HAI, "mounted-triangle", "Lock the mounted triangle", "submission", {
    g: "t.high-mount-triangle", req: ["the trapped arm is across their own neck", "the near leg can clear the trapped shoulder"],
    why: "With the arm already across the neck, the triangle finishes the choke the position has built.",
    risk: "If the arm slips out of the leg during the step-over, the choke becomes a loose leg across the face.",
    steps: ["Keep the trapped arm across the neck", "Step the near leg over the trapped arm and the back of the neck", "Lock the ankle behind the opposite knee", "Fall to the trapped-arm side, pull the head down and squeeze the knees"],
    p: ["isolate", "fulcrum"],
  }, [
    ["sit.mount.high.top.tap-mounted-triangle", 4, "success", "keeps the arm inside the legs"],
    [HI, 2, "partial", "frees the head; you stay in high mount"],
    [HAI, 1.5, "stuffed", "pulls the arm out as the leg passes"],
  ]);
  r.opt(HAI, "armbar", "Finish the armbar on the isolated arm", "submission", {
    g: "t.mount-armbar", req: ["the wrist is loose above your knee line", "their head is flat and their shoulder pinned"],
    why: "The isolated arm cannot hide; the step-over is short and the hips are already over the shoulder.",
    risk: "A loose wrist lets them bend the elbow and sit up; the armbar needs the wrist trapped first.",
    steps: ["Trap the wrist against your chest, thumb up", "Step the leg over the head, heel to the far shoulder", "Pinch the knees and slide the hips toward the shoulder", "Lift the hips slowly into the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    [SAI, 3, "success", "leaves the wrist above the knee line"],
    [SM, 2, "partial", "bends the elbow; you settle into S-mount"],
    [HAI, 2, "stuffed", "hides the wrist under your knee"],
  ]);
  r.opt(HAI, "arm-triangle", "Switch to the head-and-arm choke", "submission", {
    g: "t.mount-arm-triangle", req: ["the trapped forearm lies across their own neck", "you can bring your head to the trapped-arm side"],
    why: "If the arm is across the neck but the leg cannot clear the shoulder, the head-and-arm choke is the shorter path.",
    risk: "Lifting your head to switch lets them turn and recover half guard.",
    steps: ["Pin the arm across the neck with your shoulder", "Slide your head to the trapped-arm side", "Lock your hands behind the neck", "Walk the hips toward the trapped arm"],
    p: ["isolate", "alignment"],
  }, [
    [AT, 4, "success", "keeps the arm across the neck"],
    [HAI, 2, "stuffed", "keeps the elbow in front of the neck"],
    [X.halfTop, 1.5, "countered", "bridges as your head lifts"],
  ]);
  r.opt(HAI, "back", "Take the back as they turn", "back-take", {
    g: "t.mount-back-exposed", req: ["their far shoulder turns to relieve the pin", "your hips can follow behind theirs"],
    why: "An isolated arm under high mount makes the turn attractive; the seatbelt is there as soon as the shoulder clears.",
    risk: "Chasing the turn while keeping the arm can twist your own base.",
    steps: ["Keep the arm pinned with the knee", "Thread the seatbelt as the shoulder clears", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns the far shoulder away"],
    [TE, 2, "partial", "stops half-turned; you take technical mount"],
    [X.turtleTop, 2, "stuffed", "gets both knees under the turn"],
  ]);
  r.blk(HAI, "knee-the-arm", "Drop the knee onto the trapped arm", "dangerous", "Dropping body weight through the knee onto an elbow can hyperextend or break it before they can tap; it is also a foul in most rule sets.", "Apply pressure through the hip and chest, not the knee.");
  r.thr(HAI, "pull-arm", "Pull the trapped arm free", 3, HI, "the elbow turns and the forearm slides down your inner thigh", ["armbar", "mounted-triangle", "arm-triangle"]);

  // ================================================================ S-mount
  r.sit(SM, "mount.smount.top", "S-mount: settled",
    "One knee is tight under the shoulder of the trapped arm and the other foot is planted on the opposite hip, heel to hip. Your hips are low over the trapped arm, their wrist is at your sternum and their elbow sits on your hip line.",
    "Knee tight to the trapped shoulder, heel on the opposite hip, hips low: the S-mount is a pin first and an armbar second.",
    { you: ["knee under the trapped shoulder", "heel on the opposite hip", "wrist at my sternum"], them: ["arm trapped between my legs"], p: ["fulcrum", "isolate", "position-first"] });
  r.opt(SM, "armbar", "Sit back into the S-mount armbar", "submission", {
    g: "t.smount-armbar", req: ["their wrist is trapped at your sternum, thumb up", "their elbow is on or below your hip line"],
    why: "The S-mount exists to finish the armbar: the knee is under the shoulder, the heel controls the opposite hip and the hips do the extending.",
    risk: "Sitting back with a loose knee lets them sit up and stack; the armbar then becomes a guard pass for them.",
    steps: ["Pin the wrist at your sternum with both hands, thumb up", "Keep the knee tight under the shoulder and the heel on the opposite hip", "Lean back while the knees pinch", "Lift the hips into the elbow, slow and steady"],
    p: ["fulcrum", "isolate", "weight-distribution"],
  }, [
    [SAI, 4, "success", "keeps the elbow below the hip line"],
    [SM, 2, "stuffed", "bends the elbow and pulls it to the chest"],
    [X.closedBottomPostured, 1.5, "countered", "sits up as your weight goes back"],
  ]);
  r.opt(SM, "mounted-triangle", "Switch to the mounted triangle", "submission", {
    g: "s.mounted-triangle", req: ["their trapped arm is across their own neck", "you can bring the near leg over the trapped arm and neck"],
    why: "If they hide the arm to defend the armbar, the neck is open; the S-mount legs are already in triangle position.",
    risk: "Switching late lets them pull the arm out and recover half guard.",
    steps: ["Keep the trapped arm across the neck", "Bring the near leg over the trapped arm and the back of the neck", "Lock the ankle behind the opposite knee", "Fall to the trapped-arm side, pull the head down and squeeze"],
    p: ["isolate", "dilemma", "chain"],
  }, [
    ["sit.mount.high.top.tap-mounted-triangle", 2, "success", "keeps the arm inside the legs"],
    [SAI, 2, "stuffed", "keeps the elbow tight and blocks the leg"],
    [SM, 1.5, "partial", "frees the head; you return to S-mount"],
  ]);
  r.opt(SM, "americana", "Americana off the S-mount", "submission", {
    g: "t.mount-americana", req: ["their trapped wrist can be driven flat to the mat beside their head", "the elbow is bent under your knee"],
    why: "If they keep the arm bent to defend the armbar, the americana uses that bend instead of fighting it.",
    risk: "Reaching to pin the wrist shifts your weight forward and can let them sit up.",
    steps: ["Drive the trapped wrist to the mat beside their head", "Slide the free hand under the elbow", "Grip your own wrist", "Drag the wrist toward their hip"],
    p: ["isolate", "pressure", "dilemma"],
  }, [
    [AM, 3, "success", "keeps the arm bent under the knee"],
    [SM, 2, "stuffed", "keeps the hand off the mat"],
    [X.halfTop, 1.5, "countered", "bridges as your weight comes forward"],
  ]);
  r.opt(SM, "back", "Take the back when they turn", "back-take", {
    g: "t.mount-back-exposed", req: ["their shoulder turns away from the trapped arm", "your hips can slide behind theirs"],
    why: "Turning away from the trapped arm exposes the back; the S-mount hips are already beside theirs.",
    risk: "Following the turn with the arm still trapped can twist your own knee.",
    steps: ["Release the wrist as the shoulder clears", "Thread the seatbelt over and under", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away from the trapped arm"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [SM, 1.5, "stuffed", "stays square and you keep S-mount"],
  ]);
  r.opt(SM, "tighten", "Tighten the S-mount", "retention", {
    req: [],
    why: "A loose S-mount is a scramble; a tight one is a submission platform. The knee and heel are the whole position.",
    risk: "Stalling with the arm trapped gives them time to bridge.",
    steps: ["Drive the knee deeper under the shoulder", "Press the heel into the opposite hip", "Keep the hips low over the trapped arm", "Keep the wrist glued to your sternum"],
    p: ["pressure", "fulcrum"],
  }, [
    [SM, 4, "success", "cannot free the arm or the hip"],
    [SAI, 2, "partial", "the arm loosens toward the armbar"],
    [X.halfTop, 1.5, "countered", "bridges while you adjust"],
  ]);
  r.opt(SM, "return", "Return to mount", "transition", {
    req: [],
    why: "If the arm is not there, mount is a better pin than a loose S-mount.",
    risk: "Stepping back can let them insert a knee.",
    steps: ["Release the wrist and keep the head hand", "Step the heel off the hip and bring the leg back over", "Re-pinch the knees on the ribs", "Settle the hips"],
    p: ["position-first"],
  }, [
    [SET, 3, "success", "stays flat as you step back"],
    [SM, 2, "partial", "you keep the S-mount but no attack"],
    [X.halfTop, 1.5, "countered", "slides a knee in during the step"],
  ]);
  r.blk(SM, "sit-back-fast", "Sit back hard with the arm", "dangerous", "Jerking the arm while sitting back hyperextends the elbow before a training partner can tap; the armbar is a slow, controlled finish.", "Lean back gradually and stop at the tap.");
  r.blk(SM, "wrist-lock", "Twist the trapped wrist", "illegal", "Wrist locks are illegal at IBJJF white belt (row 10) and are a poor trade against the armbar that is already there.", "Use the armbar.", undefined, "XLL");
  r.thr(SM, "turn-in", "Turn into you to relieve the shoulder", 3, SET, "the near shoulder turns toward your knee and the elbow follows", ["armbar", "mounted-triangle", "back"]);
  r.thr(SM, "free-arm", "Free the trapped arm", 2, SET, "the elbow slides down your inner thigh and the wrist turns", ["armbar", "tighten", "back"]);

  // ================================================================ S-mount arm isolated (the finish)
  r.sit(SAI, "mount.smount.top", "S-mount: the arm is ready for the armbar",
    "Your knee is under the shoulder of the trapped arm and your heel is on the hip opposite it; their wrist is trapped at your sternum, thumb up, and their elbow sits on your hip line. The arm is straight enough that the hips can finish it.",
    "The armbar is a hip movement: keep the knee tight, the thumb up and the elbow on the hip line, then lift slowly.",
    { init: "contested", danger: 0, you: ["wrist trapped at my sternum", "knee under the trapped shoulder", "heel on the opposite hip"], them: ["elbow on my hip line"], p: ["fulcrum", "isolate", "alignment"] });
  r.opt(SAI, "finish", "Finish the armbar", "submission", {
    g: "t.smount-armbar", req: ["thumb up and wrist at your sternum", "their elbow on or below your hip line"],
    why: "The position is already the finish; the only task is to extend the hips without letting the knee drift off the shoulder.",
    risk: "Lifting the hips with the knee loose lets them sit up and stack; extending fast risks the elbow.",
    steps: ["Pin the wrist to your sternum and keep the thumb up", "Pinch the knees and press the heel into the opposite hip", "Lift the hips in a slow arc", "Stop the moment they tap; never bounce"],
    p: ["fulcrum", "isolate", "alignment"],
  }, [
    ["sit.mount.smount.top.tap-armbar-mount", 4, "success", "keeps the elbow below the hip line"],
    [SAI, 2, "stuffed", "clasps the hands and holds the arm bent"],
    [X.closedBottomPostured, 1, "countered", "sits up and stacks as the hips lift"],
  ]);
  r.opt(SAI, "switch-triangle", "Switch to the mounted triangle", "submission", {
    g: "s.mounted-triangle", req: ["they pull the trapped arm out to defend", "their head is still low and controlled"],
    why: "The armbar defense of pulling the elbow out leaves the head and the near shoulder between your legs.",
    risk: "If the head is high the triangle is loose and they can posture.",
    steps: ["Keep the head pulled down with both hands", "Bring the near leg over the trapped arm and the back of the neck", "Lock the ankle behind the opposite knee", "Fall to the trapped-arm side, squeeze the knees and lift the hips"],
    p: ["dilemma", "chain", "fulcrum"],
  }, [
    ["sit.mount.high.top.tap-mounted-triangle", 2, "success", "pulls the arm out and leaves the neck"],
    [SAI, 2, "stuffed", "keeps the arm inside and the head high"],
    [SM, 1.5, "partial", "frees the head; you return to S-mount"],
  ]);
  r.opt(SAI, "break-clasp", "Break the clasp and re-extend", "transition", {
    req: ["they have clasped their hands to stop the extension"],
    why: "A clasp is a temporary stall: change the angle, use your chest or your leg to split the hands, then re-extend.",
    risk: "Prying with the arms only wastes energy and gives them time to bridge.",
    steps: ["Keep the knee under the shoulder and the wrist trapped", "Drive your chest or free forearm between their hands", "Split the clasp toward the pinky side", "Re-pin the wrist and lift the hips"],
    p: ["grip-hierarchy", "isolate"],
  }, [
    [SAI, 3, "success", "cannot hold the clasp against the angle"],
    [SM, 2, "partial", "the grip holds but the arm stays trapped"],
    ["sit.mount.smount.top.tap-armbar-mount", 2.5, "success", "the grip slips and the arm extends as they hold"],
  ]);
  r.opt(SAI, "back", "Take the back as they turn", "back-take", {
    g: "t.kimura-back-take", req: ["their shoulder turns away from the trapped arm", "your hips can slide behind theirs"],
    why: "Rolling away from the armbar exposes the back; the hips are already beside theirs in S-mount.",
    risk: "A half-turn with the arm still trapped can twist your knee.",
    steps: ["Release the wrist as the shoulder clears", "Thread the seatbelt over and under", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away from the trapped arm"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [SAI, 1.5, "stuffed", "stays square and keeps defending"],
  ]);
  r.opt(SAI, "return", "Return to mount and reset the attack", "transition", {
    req: [],
    why: "When the arm is locked into a defensive clasp and the angle is wrong, resetting mount is better than fighting a losing grip.",
    risk: "The reset gives them a breath and a chance to frame.",
    steps: ["Release the wrist and keep the head hand", "Step the leg back over and re-pinch the knees", "Settle the hips on the ribs", "Look for the next arm"],
    p: ["position-first"],
  }, [
    [SET, 3, "success", "stays flat as you step back"],
    [SM, 2, "partial", "you keep S-mount but the arm is free"],
    [X.halfTop, 1.5, "countered", "inserts a knee during the step"],
  ]);
  r.blk(SAI, "arm-yank", "Yank the arm with your arms instead of your hips", "dangerous", "Arm strength against a locked elbow tears ligaments before the tap; the armbar is finished by the hips in a slow arc.", "Extend with the hips only.");
  r.thr(SAI, "clasp", "Clasp the hands and hold", 3, SAI, "their hands lock together and the elbow bends", ["break-clasp", "switch-triangle", "back"]);
  r.thr(SAI, "stack", "Sit up and stack you", 2, X.closedBottomPostured, "their free hand posts and their torso comes up", ["finish", "switch-triangle"]);

  // ================================================================ technical mount
  r.sit(TE, "mount.technical.top", "Technical mount: settled",
    "One knee is up beside their far shoulder/head and the other foot is posted flat beside their near hip. Your far hand controls the head or the near shoulder and your near arm is under their armpit; hips are low and the chest is on their shoulder.",
    "The posted foot is your anti-upa base; the knee by the shoulder is the back-take ramp. Keep the hips low or the base becomes a lever.",
    { you: ["far hand on head/shoulder", "near arm under the armpit", "one foot posted"], them: ["one shoulder turned slightly"], p: ["position-first", "back-line", "weight-distribution"] });
  r.opt(TE, "back", "Technical mount to the back", "back-take", {
    g: "t.technical-to-back", req: ["their near shoulder has turned away", "your hips can slide behind theirs"],
    why: "Technical mount is the standard back-take entry: the knee by the shoulder stops them flattening while the seatbelt goes in.",
    risk: "If you step the posted foot behind their hips they can turn into you and recover half guard.",
    steps: ["Keep the knee by the shoulder and the head hand on the far shoulder", "Thread the seatbelt over the shoulder and under the armpit", "Slide your hips behind their hips", "Insert the near hook before settling"],
    p: ["back-line", "position-first"],
  }, [
    [X.seatbeltTop, 4, "success", "turns the shoulder through"],
    [TT, 2, "partial", "keeps turning; you follow the turn"],
    [X.turtleTop, 2, "stuffed", "gets both knees under before the seatbelt locks"],
  ]);
  r.opt(TE, "armbar", "Armbar from technical mount", "submission", {
    g: "t.mount-armbar", req: ["their near wrist is loose above your knee", "their head is controlled on the far side"],
    why: "The posted leg and the knee by the shoulder make the step-over safer here than from square mount.",
    risk: "Stepping over without the wrist lets them turn and take the back you were hunting.",
    steps: ["Trap the wrist against your chest, thumb up", "Step the near leg over their head", "Keep the far hand on their head", "Pinch the knees and lift the hips"],
    p: ["fulcrum", "isolate", "position-first"],
  }, [
    [SAI, 3, "success", "leaves the wrist above the knee"],
    [SM, 2, "partial", "bends the elbow; you settle into S-mount"],
    [X.halfTop, 1.5, "countered", "turns into the step and recovers half"],
  ]);
  r.opt(TE, "mounted-triangle", "Mounted triangle from technical mount", "submission", {
    g: "s.mounted-triangle", req: ["one arm is trapped across their neck", "their head is low and controlled"],
    why: "If they keep the arm tight to defend the armbar, the neck is exposed; the technical knee keeps the shoulder pinned while the leg comes over.",
    risk: "Lifting the knee off the shoulder before the leg locks lets them turn into you.",
    steps: ["Keep the knee by the shoulder and the head hand heavy", "Step the far leg over the trapped arm and neck", "Lock the ankle behind the knee", "Fall to the trapped-arm side, pull the head down and squeeze"],
    p: ["isolate", "fulcrum", "chain"],
  }, [
    ["sit.mount.high.top.tap-mounted-triangle", 2, "success", "keeps the arm inside the leg"],
    [TE, 2, "stuffed", "keeps the elbow in and blocks the leg"],
    [X.halfTop, 1.5, "countered", "slips the head out and recovers half"],
  ]);
  r.opt(TE, "kimura", "Take the kimura grip from technical mount", "transition", {
    req: ["their near wrist is reachable without losing the head", "the elbow is bent and near the ribs"],
    why: "Technical mount keeps the hips behind theirs, so the kimura grip does not expose the base as much as from square mount.",
    risk: "Reaching for the wrist with the head hand frees the head, and they turn in.",
    steps: ["Keep the far hand on the head until the near wrist is cupped", "Thread the figure-four under the elbow", "Pin the elbow to the ribs", "Sit the hips back to load the shoulder"],
    p: ["isolate", "chain"],
  }, [
    [KG, 3, "success", "leaves the arm bent near the ribs"],
    [TT, 2, "partial", "turns away as you grip"],
    [X.halfTop, 1.5, "countered", "uses the free head to turn in and recover half"],
  ]);
  r.opt(TE, "tighten", "Re-set the technical mount base", "retention", {
    req: [],
    why: "The position is a balance between the knee by the shoulder and the posted foot; it needs constant small corrections.",
    risk: "Too much weight on the posted foot tells them which way to turn.",
    steps: ["Keep the knee pressed into the shoulder", "Post the foot flat beside their near hip", "Keep the hips low and the chest on the shoulder", "Keep the far hand on the head"],
    p: ["weight-distribution", "pressure"],
  }, [
    [TE, 4, "success", "cannot turn under the knee"],
    [TT, 2, "partial", "keeps turning; you follow"],
    [X.halfTop, 1.5, "countered", "loads a bridge while you adjust"],
  ]);
  r.opt(TE, "return", "Return to square mount", "transition", {
    req: [],
    why: "If the turn is not developing and the posted leg is tiring, square mount is the more stable pin.",
    risk: "Bringing the posted leg back opens the half-guard window briefly.",
    steps: ["Keep the head hand on", "Slide the posted foot back and bring the knee off the shoulder", "Re-pinch the knees on the ribs", "Settle the hips"],
    p: ["position-first"],
  }, [
    [SET, 3, "success", "stays flat as you square up"],
    [TE, 2, "partial", "you keep technical mount but no attack"],
    [X.halfTop, 1.5, "countered", "slides a knee in as the leg comes back"],
  ]);
  r.blk(TE, "sit-on-posted-foot", "Sit your weight back on the posted foot", "low-percentage", "Loading the posted foot lifts the knee off the shoulder and turns your base into a lever for their turn; technical mount is a light base, not a seat.", "Keep the weight through the knee and hips.");
  r.thr(TE, "turn-in", "Turn into you to recover half guard", 3, X.halfTop, "their near shoulder turns under your knee and a hand grabs your thigh", ["back", "kimura", "tighten"]);
  r.thr(TE, "bridge", "Bridge under the posted base", 2, BR, "their feet plant and the hips lift toward the posted foot", ["tighten", "return"]);

  // ================================================================ technical mount, they turn away
  r.sit(TT, "mount.technical.top", "Technical mount: they are turning away",
    "Their back is turning to you, the seatbelt line is open, and their near hand is reaching for your posted leg. The knee is still beside their shoulder.",
    "The turn is the invitation: seatbelt first, hook second, and only then think about the choke.",
    { init: "them", danger: 1, you: ["knee by the shoulder", "far hand on the shoulder"], them: ["back turning", "hand reaching for my leg"], p: ["back-line", "chain"] });
  r.opt(TT, "back", "Take the back", "back-take", {
    g: "t.technical-to-back", req: ["the shoulder has cleared your chest", "your hips can slide behind theirs"],
    why: "A turned back is the highest-value position in the sport; take it before hunting a submission.",
    risk: "Reaching the seatbelt too late lets them stand or turn back in.",
    steps: ["Thread the over-arm above the shoulder and the under-arm below the armpit", "Lock the seatbelt and put your forehead on the far shoulder blade", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "position-first"],
  }, [
    [X.seatbeltTop, 4, "success", "completes the turn"],
    [X.turtleTop, 2, "partial", "gets to turtle; you ride with the seatbelt"],
    [X.neutral, 1.5, "countered", "stands before the seatbelt locks"],
  ]);
  r.opt(TT, "ride", "Ride the turtle", "transition", {
    g: "t.mount-back-exposed", req: ["they get both knees under before the seatbelt locks"],
    why: "If they beat you to turtle, riding is still a dominant position and the back is one hook away.",
    risk: "A loose ride lets them stand or roll you over.",
    steps: ["Chest on their shoulder blades, hips behind their hips", "Seatbelt if available, otherwise a tight waist and far-side collar tie", "Hook the near leg with your near foot", "Keep your head on the far shoulder blade"],
    p: ["back-line", "pressure"],
  }, [
    [X.turtleTop, 3, "success", "stays on hands and knees"],
    [X.backBottom, 1.5, "countered", "rolls under you and takes your back"],
    [X.neutral, 1.5, "stuffed", "stands and clears your hooks"],
  ]);
  r.opt(TT, "remount", "Pull them back and re-mount", "transition", {
    req: ["their hips are not past your knee line"],
    why: "If the turn is shallow, a hip pull and a knee across is safer than chasing a turtle that is not there.",
    risk: "Pulling a turning opponent can land them on top if your base is behind you.",
    steps: ["Keep the head hand and the knee by the shoulder", "Pull their near hip back under you", "Step the posted leg back over", "Re-settle square mount"],
    p: ["position-first", "kuzushi"],
  }, [
    [SET, 3, "success", "cannot finish the turn against the pull"],
    [TE, 2, "partial", "stops half-turned; you keep technical mount"],
    [X.turtleTop, 2, "stuffed", "completes the turn as you pull"],
  ]);
  r.thr(TT, "stand", "Stand up out of the turtle", 3, X.neutral, "one foot plants and the hips rise", ["back", "ride"]);
  r.thr(TT, "grab-leg", "Grab your posted leg and turn back in", 2, TE, "their near hand locks on your ankle", ["remount", "back"]);

  // ================================================================ low mount
  r.sit(LO, "mount.low.top", "Low mount: settled",
    "Your hips sit low on their upper thighs, knees wide, feet hooked under their legs or posted wide. Your chest is up, hands on their chest and hips, and their hips cannot lift you.",
    "Low mount is hip control: it kills the upa and the elbow-knee, but the arms are farther away, so use the legs to set up the climb.",
    { you: ["hands on their chest/hips", "feet hooked or wide"], them: ["hips pinned by my weight"], p: ["weight-distribution", "pressure", "position-first"] });
  r.opt(LO, "climb-high", "Climb from low mount to high mount", "transition", {
    g: "t.mount-to-high", req: ["their elbows are not framing your knees", "their hips are pinned by your weight"],
    why: "Low mount pins the hips; once the hips are quiet, walking the knees up is safe and opens every arm attack.",
    risk: "Climbing with the hips too low drags your weight forward and gives them the roll.",
    steps: ["Walk one knee at a time up their ribs", "Keep the hips low and the toes tucked", "Pin the elbows under the knees as they arrive", "Sit tall only when both knees are high"],
    p: ["position-first", "pressure"],
  }, [
    [HI, 4, "success", "cannot free the hips under the low weight"],
    [LO, 2, "partial", "keeps the elbows in and blocks the climb"],
    [X.halfTop, 1.5, "countered", "traps a knee as it walks up"],
  ]);
  r.opt(LO, "technical", "Step to technical mount", "transition", {
    g: "t.mount-to-technical", req: ["their near shoulder is controlled", "their hips are pinned"],
    why: "Low mount already has the hips; technical mount adds the back-take ramp without giving up the base.",
    risk: "Posting the foot with the hips low can trap your own leg.",
    steps: ["Keep the hands on the chest and near shoulder", "Post one foot flat beside their near hip", "Slide the other knee up beside their far shoulder/head", "Keep the hips low"],
    p: ["position-first", "back-line"],
  }, [
    [TE, 4, "success", "stays flat as the foot posts"],
    [LO, 2, "stuffed", "blocks the post with an elbow"],
    [X.halfTop, 1.5, "countered", "bridges as the weight shifts"],
  ]);
  r.opt(LO, "americana", "Americana from low mount", "submission", {
    g: "t.mount-americana", req: ["their far hand is flat on the mat", "the elbow is bent inside your knee"],
    why: "Low mount keeps the hips safe while the hands work; the americana is the low-risk attack from here.",
    risk: "Reaching forward with the hips low can let them sit up into you.",
    steps: ["Cover the flat wrist, thumb down", "Slide the other hand under the elbow", "Grip your own wrist and pin the elbow", "Drag the wrist toward their hip"],
    p: ["isolate", "pressure"],
  }, [
    [AM, 3, "success", "keeps the hand flat"],
    [LO, 2, "stuffed", "keeps the hand moving"],
    [X.halfTop, 1.5, "countered", "bridges as you reach"],
  ]);
  r.opt(LO, "kimura-grip", "Kimura grip from low mount", "transition", {
    req: ["their near wrist is reachable", "their elbow is bent"],
    why: "Low mount's hip control makes the kimura grip safer: they cannot bridge you while you reach.",
    risk: "Reaching across your own centre can still open a half-guard window.",
    steps: ["Cup the near wrist", "Thread the figure-four under the elbow", "Pin the elbow to the ribs", "Sit the hips back to load the shoulder"],
    p: ["isolate", "chain"],
  }, [
    [KG, 3, "success", "leaves the arm bent"],
    [LO, 2, "stuffed", "keeps the elbow tight to the ribs"],
    [X.halfTop, 1.5, "countered", "uses the reach to slide a knee in"],
  ]);
  r.opt(LO, "back", "Take the back as they turn", "back-take", {
    g: "t.mount-back-exposed", req: ["their shoulder turns", "your hips can follow"],
    why: "From low mount the hips are already behind theirs, which is exactly the back-take geometry.",
    risk: "Chasing the turn with the hips low can leave you under them.",
    steps: ["Keep the chest on the turning shoulder", "Thread the seatbelt", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns the shoulder away"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under"],
  ]);
  r.opt(LO, "leg-ride", "Grapevine and flatten the hips", "retention", {
    req: ["your feet can hook inside their legs"],
    why: "Wrapping the legs kills the last of their hip movement and makes the climb safe; it is a pin, not a submission.",
    risk: "Grapevining with the ankles crossed low exposes your knees if they kick free and twist.",
    steps: ["Hook each foot inside their near leg", "Open the legs to spread theirs and flatten the hips", "Keep the hips heavy and the chest up", "Do not crank the knees; control, not pain"],
    p: ["weight-distribution", "pressure"],
  }, [
    [LO, 4, "success", "cannot lift the hips under the grapevine"],
    [X.halfTop, 2, "countered", "kicks a leg free and traps half"],
    [FR, 1.5, "partial", "frees a hand and frames"],
  ]);
  r.blk(LO, "grapevine-crank", "Spread their knees with the grapevine to hurt them", "dangerous", "Cranking the knees apart with a grapevine can injure the medial knee before a partner can tap; a grapevine controls, it does not torque.", "Control the legs, no lateral knee pressure.");
  r.blk(LO, "low-crossface", "Reach across for a crossface from low mount", "low-percentage", "Reaching across your own centre from a low base puts your weight forward and hands them the roll or a kimura grip.", "Climb high first, then cross-face.");
  r.thr(LO, "upa", "Bridge and roll the low mount", 3, X.closedBottomPostured, "one arm traps yours and the same-side foot plants high", ["leg-ride", "climb-high", "technical"]);
  r.thr(LO, "knee-in", "Slide a knee inside and recover half", 3, X.halfTop, "the near knee turns toward your hip line", ["climb-high", "leg-ride", "technical"]);
  r.thr(LO, "turtle", "Turn to hands and knees", 1.5, X.turtleTop, "the far shoulder drops and the knees come under", ["back", "leg-ride"]);
  r.thr(LO, "turn", "Turn onto their side under the low hips", 2.5, LO2, "their near shoulder turns and the near knee starts toward your thigh", ["climb-high", "technical", "leg-ride"]);

  r.sit(LO2, "mount.low.top", "Low mount: they turn under the hips",
    "Their hips have rolled onto one side and the near knee is hunting the inside of your thigh. Your weight is still low on their thighs, but the knee line is opening under you.",
    "The low hips stop the roll but not the turn: climb before the knee gets inside, or follow the turn to the back.",
    { init: "them", danger: 1, you: ["hands on their chest and hips"], them: ["near shoulder turning", "knee toward my thigh"], p: ["weight-distribution", "knee-line", "back-line"] });
  r.opt(LO2, "climb-high", "Climb high before the knee arrives", "transition", {
    g: "t.mount-to-high", req: ["the turning shoulder keeps their elbow out of your knee line", "you can walk the knees up with the hips low"],
    why: "Their turn away from the low mount leaves the armpits open; climbing now pins the arms before the half guard forms.",
    risk: "Climbing while their knee is already inside gives them the half guard under your hips.",
    steps: ["Keep one hand on the head and one on the near hip", "Walk the knees up their ribs toward the armpits", "Pin their elbows under the knees as you arrive", "Keep the hips low until both knees are high"],
    p: ["position-first", "knee-line"],
  }, [
    [HI, 3.5, "success", "turns away and leaves the armpits open"],
    [LO2, 2, "partial", "blocks one knee with the near elbow"],
    [X.halfTop, 2, "countered", "slides the near knee inside first"],
  ]);
  r.opt(LO2, "technical", "Step to technical mount over the turn", "transition", {
    g: "t.mount-to-technical", req: ["their shoulder turn is shallow", "you can post a foot beside their near hip"],
    why: "A turning opponent gives the technical-mount base; the posted foot stops the turn and the knee stays by the shoulder.",
    risk: "Posting behind their hip line gives them the roll.",
    steps: ["Keep the chest on the turning shoulder", "Post the foot beside their near hip", "Slide the other knee up beside their far shoulder/head", "Keep the hips low as they settle"],
    p: ["position-first", "back-line"],
  }, [
    [TE, 3.5, "success", "cannot roll through the posted base"],
    [LO2, 2, "partial", "keeps turning under the knee"],
    [X.halfTop, 1.5, "countered", "traps the posted leg and recovers half"],
  ]);
  r.opt(LO2, "back", "Follow the turn to the back", "back-take", {
    g: "t.mount-back-exposed", req: ["their shoulder clears your chest", "your hips can slide behind theirs"],
    why: "Their turn is the back exposure; the low hips are already behind theirs, which is the seatbelt geometry.",
    risk: "Chasing a half-turn leaves you beside them with neither mount nor back.",
    steps: ["Keep the chest on the turning shoulder", "Thread the seatbelt over and under", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 3, "success", "turns the shoulder through"],
    [TE, 2, "partial", "stops half-turned; you take technical mount"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under before the seatbelt locks"],
  ]);
  r.opt(LO2, "re-pin", "Square them back up and re-pin the low mount", "retention", {
    req: ["the turn has not passed 45 degrees", "you can drop the hips back onto the thighs"],
    why: "If the knee is not in yet, dropping the weight back to the thighs re-squares the hips and kills the turn.",
    risk: "Dropping late leaves the knee inside and you flattened.",
    steps: ["Drive the near shoulder back toward the mat with your chest", "Slide the hips back onto their thighs", "Re-hook the near leg with your foot", "Return the hands to the chest and hip"],
    p: ["pressure", "weight-distribution"],
  }, [
    [LO, 3, "success", "cannot complete the turn under the hip weight"],
    [X.halfTop, 2, "countered", "gets the knee inside as you drop"],
    [LO2, 1.5, "partial", "stops half-turned; you keep the low hips"],
  ]);
  r.blk(LO2, "sit-back", "Sit up to look at their hips", "low-percentage", "Sitting up from low mount lifts the hip weight that was stopping the turn; the half guard is yours to lose.", "Keep the hips low and move with the turn.");
  r.thr(LO2, "knee-in", "Complete the knee-in and recover half", 4, X.halfTop, "the near knee crosses your thigh and the hip turns under you", ["climb-high", "technical", "re-pin"]);
  r.thr(LO2, "roll", "Roll you over the low hips", 2, X.closedBottomPostured, "one arm traps yours and the same-side foot plants high", ["re-pin", "back"]);

  // ================================================================ americana set
  r.sit(AM, "mount.top", "Americana: wrist pinned, elbow loaded",
    "Their far wrist is pinned to the mat beside their head, palm down, and your other hand has their elbow in a figure-four. The elbow is bent about 90 degrees and your chest is low on their shoulder.",
    "Keep the wrist glued to the mat and drag it toward their hip while the elbow lifts: the shoulder rotates like a paintbrush. Do not drive the elbow toward their head.",
    { init: "contested", danger: 0, you: ["wrist pinned to the mat", "figure-four on the elbow"], them: ["elbow bent on the mat"], p: ["isolate", "pressure", "fulcrum"] });
  r.opt(AM, "finish", "Finish the americana", "submission", {
    g: "t.mount-americana", req: ["wrist pinned, thumb side down", "elbow lifting as the wrist travels, not pushed toward the head"],
    why: "The americana is a shoulder rotation along the mat: the wrist travels to the hip and the elbow lifts, so the humerus turns in the socket.",
    risk: "Driving the elbow toward the head removes the angle, and speed risks the shoulder.",
    steps: ["Keep the wrist pinned with your palm and chest", "Let the elbow lift as the wrist slides toward their hip", "Keep your head low so they cannot sit up", "Stop at the tap"],
    p: ["isolate", "fulcrum", "pressure"],
  }, [
    ["sit.mount.top.tap-americana-mount", 3, "success", "cannot straighten the arm against the pinned elbow"],
    [AM, 2, "stuffed", "grips their own body and stalls the rotation"],
    [X.halfTop, 1.5, "countered", "bridges before the elbow is pinned"],
  ]);
  r.opt(AM, "kimura", "Switch to the kimura", "submission", {
    g: "t.kimura-finish", req: ["their wrist is still trapped and the elbow is bent", "their hand is off the mat"],
    why: "If they lift the hand off the mat and keep the elbow bent, the same figure-four becomes a kimura; if they straighten it, switch to the armbar.",
    risk: "Switching grip lets the wrist slip; the arm must stay controlled during the change.",
    steps: ["Keep the wrist trapped and slide your other hand to the same wrist", "Thread the figure-four under the elbow", "Pull the wrist toward their back, elbow at the ribs", "Rotate the chest, slow"],
    p: ["chain", "isolate", "dilemma"],
  }, [
    ["sit.mount.top.tap-kimura-mount", 2, "success", "straightens the arm into the rotation"],
    [AM, 2, "stuffed", "keeps the grip and stalls"],
    [X.halfTop, 1.5, "countered", "bridges during the grip change"],
  ]);
  r.opt(AM, "armbar", "Switch to the armbar as the elbow lifts", "submission", {
    g: "t.mount-armbar", req: ["their elbow comes off the mat", "the wrist is still trapped"],
    why: "An elbow that leaves the mat is an elbow that can be extended; the same grip becomes an armbar with a leg step.",
    risk: "Stepping the leg over while holding the wrist can let them sit up.",
    steps: ["Keep the wrist trapped, thumb up", "Step the near leg over the head", "Pinch the knees and slide the hips", "Lift the hips into the elbow"],
    p: ["chain", "fulcrum"],
  }, [
    [SAI, 2, "success", "lifts the elbow to escape the shoulder lock"],
    [AM, 2, "stuffed", "keeps the elbow down"],
    [X.closedBottomPostured, 1.5, "countered", "sits up as the leg steps"],
  ]);
  r.opt(AM, "reset", "Release and re-settle mount", "transition", {
    req: [],
    why: "If the elbow is flat and the wrist is slipping, the grip is a losing fight; reset the pin and take the next arm.",
    risk: "Releasing gives them a frame and a breath.",
    steps: ["Release the wrist and return the hand to the head", "Re-pinch the knees on the ribs", "Settle the hips", "Look for the far hand"],
    p: ["position-first"],
  }, [
    [SET, 3, "success", "stays flat as you reset"],
    [AM, 2, "partial", "they keep the arm bent and you keep the grip"],
    [X.halfTop, 1.5, "countered", "bridges as the grip opens"],
  ]);
  r.blk(AM, "straight-arm", "Straight-arm the wrist to force the lock", "dangerous", "Pushing the wrist with straight arms puts your weight forward and can tear the shoulder; it also exposes your own arms.", "Keep the elbow pinned and rotate with the chest.");
  r.blk(AM, "wrist-lock", "Add a wrist lock to the americana", "illegal", "Wrist locks are illegal at IBJJF white belt (row 10) and stack two locks on a partner who cannot tap to both.", "Finish the americana alone.", undefined, "XLL");
  r.thr(AM, "free-wrist", "Pull the wrist free", 3, FR, "the hand turns and the wrist slides out of your palm", ["finish", "kimura", "reset"]);
  r.thr(AM, "bridge", "Bridge under the lock", 2, BR, "both feet plant and the hips lift", ["reset", "armbar"]);

  // ================================================================ arm triangle set
  r.sit(AT, "mount.top", "Head-and-arm choke: grip set",
    "Their near arm is trapped across their own neck under your shoulder, your head is on the trapped-arm side, and your hands are locked behind their neck. Their arm and neck form the two sides of the choke.",
    "Keep the arm across the neck and the head low; the finish is a hip walk toward the trapped arm, not a squeeze.",
    { init: "contested", danger: 0, you: ["near arm trapped across the neck", "hands locked behind the neck", "head on the trapped-arm side"], them: ["near shoulder against their own neck"], p: ["isolate", "pressure", "alignment"] });
  r.opt(AT, "finish", "Walk the hips and finish the choke", "submission", {
    g: "t.mount-arm-triangle", req: ["hands locked and the elbow tight", "the trapped arm still across the neck"],
    why: "The choke is finished by moving your body off the centreline, which closes the trapped shoulder against the far carotid.",
    risk: "Squeezing with the arms wastes energy and lets them posture; a loose grip lets the arm slide out.",
    steps: ["Keep the head low and the shoulder on the trapped arm", "Walk your hips toward the trapped-arm side", "Let your shoulder and their own arm close the neck", "Tighten slowly and stop at the tap"],
    p: ["alignment", "pressure", "isolate"],
  }, [
    ["sit.mount.top.tap-arm-triangle-mount", 3, "success", "cannot free the trapped arm"],
    [AT, 2, "stuffed", "keeps the arm from crossing the neck"],
    [X.halfTop, 1.5, "countered", "turns into the choke and recovers half"],
  ]);
  r.opt(AT, "armbar", "Switch to the armbar", "submission", {
    g: "t.mount-armbar", req: ["the trapped arm straightens to relieve the neck", "their elbow comes above your hip line"],
    why: "The escape from the choke is to straighten the trapped arm, which is the armbar; the two attacks share the same grip.",
    risk: "Chasing the armbar with the head still on the arm can let them turn in.",
    steps: ["Keep the wrist trapped as the arm straightens", "Step the near leg over the head", "Pinch the knees and slide the hips", "Lift the hips into the elbow"],
    p: ["chain", "dilemma", "fulcrum"],
  }, [
    [SAI, 2.5, "success", "straightens the trapped arm to escape the choke"],
    [AT, 2, "stuffed", "keeps the arm bent and the neck covered"],
    [X.halfTop, 1.5, "countered", "turns in and recovers half as you switch"],
  ]);
  r.opt(AT, "back", "Take the back if they turn away", "back-take", {
    g: "t.arm-triangle-to-back", req: ["their shoulder turns away from the choke", "your hips can follow"],
    why: "Turning away relieves the neck but gives the seatbelt; the arm triangle and the back take are a dilemma pair.",
    risk: "Releasing the choke to chase can let them recover guard.",
    steps: ["Release the grip as the shoulder clears", "Thread the seatbelt over and under", "Insert the near hook", "Settle the hips behind theirs"],
    p: ["back-line", "chain", "dilemma"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away from the choke"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [AT, 2, "stuffed", "turns back into the choke and you re-lock"],
  ]);
  r.opt(AT, "relock", "Re-lock the choke deeper", "retention", {
    req: [],
    why: "The most common failure is a shallow grip; re-walking the shoulder under the arm beats squeezing a loose choke.",
    risk: "Re-locking with the head high lets them frame and sit up.",
    steps: ["Keep the head low and the hips on the chest", "Walk the shoulder deeper under the trapped arm", "Re-lock the hands behind the neck", "Keep the elbow tight to their jaw"],
    p: ["alignment", "pressure"],
  }, [
    [AT, 4, "success", "cannot free the arm as you re-set"],
    [AT, 3, "partial", "the arm stays across but the grip is shallow"],
    [X.halfTop, 1.5, "countered", "bridges while the grip opens"],
  ]);
  r.opt(AT, "side-reset", "Dismount to side control with the arm", "transition", {
    g: "t.side-arm-triangle", req: ["the choke is not finishing and the arm is still trapped"],
    why: "If the neck is not closing, side control keeps the arm trapped and gives a fresh angle for the choke or the armbar.",
    risk: "Stepping off mount with a shallow grip can let them recover half guard.",
    steps: ["Keep the trapped arm across the neck", "Step the near leg off and slide to their trapped-arm side", "Settle chest on chest, head on the trapped-arm side", "Re-lock or take the arm"],
    p: ["position-first", "chain"],
  }, [
    ["sit.side.top.settled", 3, "success", "stays flat as you dismount"],
    [AT, 2, "partial", "you keep the grip but not the choke"],
    [X.halfTop, 1.5, "countered", "slides a knee in as you step off"],
  ]);
  r.blk(AT, "neck-crank", "Crank the head to finish", "illegal", "Turning the head to force a tap is a neck crank: illegal at IBJJF white belt (row 22) and in ADCC, and a cervical-injury risk.", "Finish with the shoulder line, not the head.", undefined, "XXX");
  r.blk(AT, "squeeze-arms", "Squeeze with the arms only", "low-percentage", "The arm triangle is a body-position choke; arm squeezing burns out the biceps and leaves the carotids open.", "Walk the hips instead.");
  r.thr(AT, "bridge", "Bridge and roll into the choke", 2, "sit.side.top.settled", "their feet plant and the hips turn toward the trapped arm", ["finish", "side-reset"]);
  r.thr(AT, "half", "Turn into you and recover half guard", 2, X.halfTop, "the near knee slides across your shin", ["relock", "side-reset"]);

  // ================================================================ kimura grip
  r.sit(KG, "mount.top", "Mount: kimura grip set",
    "You sit on their chest with their far wrist in a figure-four, their elbow pinned to their ribs and their shoulder beginning to rotate. Their arm is bent and their hand is off the mat.",
    "The kimura grip is a web, not one move: bent arm is the kimura, straight arm the armbar, a turn the back take. Keep the elbow pinned to the ribs.",
    { init: "contested", danger: 0, you: ["figure-four on the far wrist", "elbow pinned to the ribs"], them: ["arm bent, hand off the mat"], p: ["isolate", "chain", "dilemma"] });
  r.opt(KG, "finish", "Finish the kimura", "submission", {
    g: "t.kimura-finish", req: ["their elbow stays at their ribs", "their shoulder can rotate without lifting your base"],
    why: "With the elbow pinned, rotating the wrist behind their back turns the shoulder; it is the cleanest finish in the web.",
    risk: "Rotating fast or letting the elbow drift away from the ribs strains the shoulder before a tap.",
    steps: ["Pin their elbow to their ribs with your forearm", "Pull the wrist toward their back in a slow arc", "Rotate your chest, not your arms", "Stop the moment they tap"],
    p: ["isolate", "fulcrum", "chain"],
  }, [
    ["sit.mount.top.tap-kimura-mount", 3, "success", "cannot straighten the arm against the pinned elbow"],
    [KB, 2, "stuffed", "clasps their hands and stalls the rotation"],
    [X.halfTop, 1.5, "countered", "bridges as your weight shifts to the grip"],
  ]);
  r.opt(KG, "armbar", "Armbar as the arm straightens", "submission", {
    g: "t.kimura-armbar", req: ["their elbow lifts and the arm extends", "the wrist is still trapped"],
    why: "Straightening is the standard kimura defence and the armbar is the answer; the grip does not have to change much.",
    risk: "If the elbow stays bent the armbar is a stack waiting to happen.",
    steps: ["Keep the wrist trapped, thumb up", "Step the near leg over the head", "Pinch the knees and slide the hips to the shoulder", "Lift the hips into the elbow"],
    p: ["chain", "dilemma", "fulcrum"],
  }, [
    [SAI, 2.5, "success", "straightens the arm to escape the shoulder lock"],
    [KG, 2, "stuffed", "re-bends the arm and keeps it tight"],
    [X.closedBottomPostured, 1.5, "countered", "sits up as the leg steps"],
  ]);
  r.opt(KG, "americana", "Switch to the americana", "submission", {
    g: "t.kimura-americana", req: ["they turn the wrist to relieve the kimura", "the hand comes flat to the mat"],
    why: "If they rotate the wrist the other way to escape, the hand lands flat and the americana is the opposite arc on the same elbow.",
    risk: "The grip change can lose the wrist; keep the elbow pinned through it.",
    steps: ["Keep the elbow pinned and follow the wrist to the mat", "Cover the back of the hand with your palm", "Drag the wrist toward their hip", "Keep the chest low"],
    p: ["chain", "dilemma", "isolate"],
  }, [
    ["sit.mount.top.tap-americana-mount", 2, "success", "turns the wrist flat to escape"],
    [KG, 2, "stuffed", "keeps the wrist turned away from the mat"],
    [X.halfTop, 1.5, "countered", "bridges during the change"],
  ]);
  r.opt(KG, "back", "Take the back on the turn", "back-take", {
    g: "t.kimura-back-take", req: ["their shoulder turns away from the grip", "your hips can slide behind theirs"],
    why: "The kimura grip turns the shoulders; once the far shoulder clears, the seatbelt is the natural continuation.",
    risk: "Following the turn with the grip still tight can twist your own base.",
    steps: ["Keep the grip and let the shoulder turn", "Thread the seatbelt over the far shoulder with your free arm", "Insert the near hook", "Release the wrist only after the seatbelt is locked"],
    p: ["back-line", "chain", "dilemma"],
  }, [
    [X.seatbeltTop, 3, "success", "turns away to relieve the shoulder"],
    [TE, 2, "partial", "stops half-turned; technical mount keeps the grip"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under before the seatbelt"],
  ]);
  r.opt(KG, "reset", "Return to mount and reset", "transition", {
    req: [],
    why: "If the grip is dead and the elbow is free, mount is the better asset than a stalled kimura.",
    risk: "Resetting loosens the pin for a moment.",
    steps: ["Release the wrist and return the hand to the head", "Re-pinch the knees on the ribs", "Settle the hips", "Look for the next arm"],
    p: ["position-first"],
  }, [
    [SET, 3, "success", "stays flat as you reset"],
    [KG, 2, "partial", "you keep the grip but no finish"],
    [X.halfTop, 1.5, "countered", "bridges as the grip opens"],
  ]);
  r.blk(KG, "pry-fingers", "Bend their fingers to break the grip", "illegal", "Bending fingers backward is illegal at IBJJF white belt (row 24) and can injure a hand; use the angle instead.", "Split the hands at the pinky side or change the rotation.");
  r.blk(KG, "spin-fast", "Spin the wrist fast to finish", "dangerous", "Speed on a rotational shoulder lock tears the labrum before a partner can tap; the kimura is a slow, controlled rotation.", "Rotate slowly and stop at the tap.");
  r.thr(KG, "clasp", "Clasp their hands and hold", 3, KB, "their free hand grabs the trapped hand and locks the fingers", ["finish", "armbar", "back"]);
  r.thr(KG, "bridge", "Bridge under the grip", 2, BR, "both feet plant and the hips turn", ["reset", "back"]);

  // ================================================================ kimura, bent arm stalled
  r.sit(KB, "mount.top", "Mount: kimura grip, arm locked bent",
    "Their hand is clasped to their own body or gripping their belt, the elbow is bent and pinned, and the shoulder will not rotate. The grip is good but the arm is a closed loop.",
    "A clasp is a stall: change the angle, split the hands at the pinky side, or take the back the clasp exposes.",
    { init: "contested", danger: 0, you: ["figure-four on the wrist", "elbow pinned to the ribs"], them: ["hands clasped to their chest"], p: ["grip-hierarchy", "chain", "dilemma"] });
  r.opt(KB, "break-clasp", "Break the clasp and re-load the kimura", "transition", {
    req: ["their clasp is reachable and their elbows are not pinned under your knees"],
    why: "Changing the angle is the reliable clasp break: walk your hips to the far side and split the hands at the pinky side.",
    risk: "Prying with strength fails against a locked grip and wastes the position.",
    steps: ["Keep the figure-four and the elbow pinned", "Walk your hips toward their head to change the angle", "Insert your free hand at the pinky side of the clasp", "Split the hands and re-rotate the wrist"],
    p: ["grip-hierarchy", "angle", "isolate"],
  }, [
    [KG, 3, "success", "cannot hold the clasp against the new angle"],
    [KB, 2, "stuffed", "keeps the clasp and the elbow tight"],
    [X.halfTop, 1.5, "countered", "bridges as your hips walk"],
  ]);
  r.opt(KB, "americana", "Americana on the clasped hands", "submission", {
    g: "t.kimura-americana", req: ["the clasped hands are flat against their chest", "the elbow is below your knee line"],
    why: "Clasped hands still leave the elbow; pin it and the americana rotates the shoulder without needing the wrist free.",
    risk: "If the clasp is high near the neck the elbow cannot be pinned.",
    steps: ["Pin the clasp to their chest with your chest", "Slide your free hand under the elbow", "Pin the elbow to the ribs", "Drag the clasp toward their hip"],
    p: ["isolate", "pressure", "chain"],
  }, [
    ["sit.mount.top.tap-americana-mount", 2, "success", "cannot unpin the elbow"],
    [KB, 2, "stuffed", "keeps the elbows high and the clasp tight"],
    [X.halfTop, 1.5, "countered", "bridges as you press the clasp down"],
  ]);
  r.opt(KB, "armbar", "Armbar if the elbow lifts", "submission", {
    g: "t.mount-armbar", req: ["the elbow comes off the ribs", "the wrist is still in the figure-four"],
    why: "The clasp defence lifts the elbow; an elbow above your hip line is an armbar even with the hand locked.",
    risk: "The clasped hands make the arm shorter; the step-over must be tight.",
    steps: ["Keep the wrist trapped", "Step the near leg over the head", "Pinch the knees hard on the shoulder", "Lift the hips slowly"],
    p: ["chain", "fulcrum", "dilemma"],
  }, [
    [SAI, 2, "success", "lifts the elbow to relieve the shoulder"],
    [KB, 2, "stuffed", "keeps the elbow down"],
    [X.closedBottomPostured, 1.5, "countered", "sits up as the leg steps"],
  ]);
  r.opt(KB, "back", "Take the back on the clasp turn", "back-take", {
    g: "t.kimura-back-take", req: ["the clasped hands turn them to one side", "your hips can follow"],
    why: "A defender who clasps and turns is giving the back; the grip keeps the far arm trapped as you slide behind.",
    risk: "If they stay square the back is not there.",
    steps: ["Keep the grip and let the shoulder turn", "Thread the seatbelt with the free arm", "Insert the near hook", "Release the wrist after the seatbelt locks"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 2.5, "success", "turns the clasped hands to one side"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under before the seatbelt"],
  ]);
  r.blk(KB, "finger-pry", "Pry the clasped fingers apart", "illegal", "Finger manipulation is illegal at IBJJF white belt (row 24) and a hand injury is not worth a stalled grip.", "Split at the pinky side with the palm, not the fingers.");
  r.blk(KB, "yank-wrist", "Yank the wrist out of the clasp", "dangerous", "Yanking a locked wrist can strain the elbow or the shoulder and does not break a proper clasp.", "Change the angle first.");
  r.thr(KB, "straighten", "Straighten the arm to relieve the rotation", 3, KS, "the elbow slides away from the ribs and the forearm lifts", ["break-clasp", "armbar", "back"]);
  r.thr(KB, "turn", "Turn their shoulder away", 2, TU, "the near shoulder rotates and the chest begins to face the mat", ["back", "break-clasp"]);

  // ================================================================ kimura, arm straight
  r.sit(KS, "mount.top", "Mount: the trapped arm is straightening",
    "Their elbow has extended past your hip line while the wrist is still in the figure-four. The arm is now a straight lever, and the shoulder rotation is gone.",
    "A straight arm ends the kimura and starts the armbar: switch, do not force the rotation.",
    { init: "contested", danger: 0, you: ["figure-four on the wrist", "arm extending past the hip line"], them: ["elbow straightening"], p: ["dilemma", "chain", "fulcrum"] });
  r.opt(KS, "armbar", "Switch to the armbar", "submission", {
    g: "t.kimura-armbar", req: ["their elbow is above your hip line", "the wrist is still trapped, thumb up"],
    why: "The straight arm is the armbar: the step-over needs no new grip and the hips are already over the shoulder.",
    risk: "Rushing the step-over with a loose wrist lets them bend the elbow and sit up.",
    steps: ["Keep the wrist trapped and turn the thumb up", "Step the near leg over the head, heel to the far shoulder", "Pinch the knees and slide the hips", "Lift the hips in a slow arc"],
    p: ["fulcrum", "chain", "alignment"],
  }, [
    [SAI, 4, "success", "cannot re-bend the elbow against the grip"],
    [KS, 2, "stuffed", "re-bends the arm and pulls it to the chest"],
    [X.closedBottomPostured, 1.5, "countered", "sits up as the leg passes"],
  ]);
  r.opt(KS, "rebend", "Re-bend the arm and re-load the kimura", "transition", {
    req: ["their elbow is still below your shoulder line"],
    why: "If the arm is only half-straight, pulling the wrist back to the ribs restores the kimura before they can fully escape.",
    risk: "Pulling a straight arm toward the ribs can strain the elbow.",
    steps: ["Keep the figure-four and hug the wrist to your chest", "Walk the elbow back toward their ribs", "Sit your chest on the shoulder", "Re-rotate the wrist slowly"],
    p: ["chain", "isolate"],
  }, [
    [KB, 3, "success", "cannot keep the arm straight against the hug"],
    [KS, 2, "stuffed", "keeps the arm straight and the wrist free"],
    [X.halfTop, 1.5, "countered", "bridges as you pull"],
  ]);
  r.opt(KS, "back", "Take the back as they roll away", "back-take", {
    g: "t.kimura-back-take", req: ["they turn their shoulder to escape the straight arm", "your hips can slide behind"],
    why: "Rolling away from an armbar or kimura is a back exposure; the grip can be released once the seatbelt is in.",
    risk: "Chasing the roll with the wrist still gripped can twist your own shoulder.",
    steps: ["Keep the shoulder pinned with your chest as it turns", "Thread the seatbelt with the free arm", "Insert the near hook", "Release the wrist after the seatbelt locks"],
    p: ["back-line", "chain"],
  }, [
    [X.seatbeltTop, 2.5, "success", "rolls the shoulder away from the straight arm"],
    [TE, 2, "partial", "stops half-turned; technical mount"],
    [X.turtleTop, 1.5, "stuffed", "gets both knees under"],
  ]);
  r.blk(KS, "force-kimura", "Force the kimura on the straight arm", "dangerous", "Rotating a straight arm behind the back loads the elbow and shoulder at the same time and can injure before a tap; a straight arm is an armbar, not a kimura.", "Switch to the armbar.");
  r.thr(KS, "pull-out", "Pull the straight arm free", 3, SET, "the elbow bends and the wrist turns out of the grip", ["armbar", "rebend"]);
  r.thr(KS, "roll", "Roll away from the straight arm", 1.5, X.closedBottomPostured, "the shoulder turns and the hips come off the mat", ["back", "armbar"]);

  // ================================================================ terminals (you win, top)
  r.term("sit.mount.top.tap-armbar-mount", "mount.top", "Tap: armbar from the gift wrap",
    "The wrapped arm is extended over your hips with the shoulder pinned; they tap before the elbow pops.", "you-win", "Armbar from the gift wrap.", "s.armbar-mount");
  r.term("sit.mount.top.tap-arm-triangle-mount", "mount.top", "Tap: arm triangle from mount",
    "Their trapped shoulder and your shoulder close both carotids; they tap before the lights dim.", "you-win", "Arm triangle from mount.", "s.arm-triangle-mount");
  r.term("sit.mount.top.tap-americana-mount", "mount.top", "Tap: americana from mount",
    "The wrist is dragged toward their hip while the elbow is pinned; they tap to the shoulder rotation.", "you-win", "Americana from mount.", "s.americana");
  r.term("sit.mount.top.tap-kimura-mount", "mount.top", "Tap: kimura from mount",
    "The arm is rotated behind their back with the elbow pinned; they tap.", "you-win", "Kimura from mount.", "s.kimura");
  r.term("sit.mount.top.tap-ezekiel-mount", "mount.top", "Tap: Ezekiel choke from mount",
    "The forearm blade and the hand behind the head close both carotids; they tap.", "you-win", "Ezekiel choke, no-gi hand version.", "s.ezekiel");
  r.term("sit.mount.smount.top.tap-armbar-mount", "mount.smount.top", "Tap: S-mount armbar",
    "The elbow is extended across the hip line with the knee under the shoulder; they tap.", "you-win", "Armbar from S-mount.", "s.armbar-mount");
  r.term("sit.mount.high.top.tap-mounted-triangle", "mount.high.top", "Tap: mounted triangle",
    "The leg and the trapped shoulder close the neck while they are flat under high mount; they tap.", "you-win", "Mounted triangle from high mount.", "s.mounted-triangle");
}
