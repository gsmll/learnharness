import { Region, X } from "./dsl.ts";

/** The kesa-gatame family: scarf hold, reverse scarf hold, broken scarf hold; judo pins to submissions, and the escapes. */
export function kesa(r: Region) {
  const SET = "sit.kesa.top.settled";
  const AT = "sit.kesa.top.arm-trapped";
  const BR = "sit.kesa.top.they-bridging";
  const NF = "sit.kesa.top.they-framing-neck";
  const TI = "sit.kesa.top.they-turning-in";
  const TA = "sit.kesa.top.they-turning-away";
  const US = "sit.ushiro-kesa.top.settled";
  const UR = "sit.ushiro-kesa.top.reverse-triangle-set";
  const KS = "sit.kuzure-kesa.top.settled";
  const KA = "sit.kuzure-kesa.top.arm-isolated";
  const KH = "sit.kuzure-kesa.top.head-pushed";
  const SIDE = "sit.side.top.settled";
  const MNT = "sit.mount.top.settled";
  const NS = "sit.ns.top.settled";

  // ================================================================ kesa top
  r.sit(SET, "kesa.top", "Kesa gatame: settled",
    "You sit beside their near shoulder facing their head, the arm on their head side around their head and their near arm trapped against your ribs. Your hips are close to their armpit, legs wide, near leg out as a base and the far leg pinching their ribs. Head low, chest heavy on their shoulder.",
    "Keep the arm and head together; attack only when the arm is isolated. If they turn, choose the branch the turn offers.",
    { you: ["head control around the neck", "their near arm clamped under my armpit"], them: ["far hand free", "near arm trapped"], p: ["pressure", "head-position", "isolate", "weight-distribution"] });
  r.opt(SET, "kimura", "Ude-garami (kimura) on the trapped arm", "submission", {
    g: "t.kesa-kimura", req: ["their near wrist reachable", "your chest keeps their shoulder flat"],
    why: "The near arm is already trapped; rotate it behind their back while your chest keeps their shoulder flat. Accept a looser head control during the grip change; do not sit up to get it.",
    risk: "Reaching too far and sitting up lets them bridge and turn into you.",
    steps: ["Cup the near wrist with your far hand", "Keep your chest on their shoulder and thread your near forearm under their elbow into a figure-four", "Pull the wrist toward their back while the elbow stays at their ribs", "Rotate your chest, slow, stop at the tap"],
    p: ["isolate", "chain"],
  }, [
    ["sit.kesa.top.tap-kimura", 3, "success", "cannot straighten the arm against the pinned elbow"],
    [TA, 2.5, "partial", "turns away to relieve the shoulder"],
    [BR, 2, "stuffed", "bridges hard as the head control loosens"],
    [AT, 1.5, "partial", "keeps the arm bent on their chest and stalls"],
  ]);
  r.opt(SET, "armbar", "Step over the head for the armbar", "submission", {
    g: "t.kesa-armbar", req: ["near arm straightening or lying on your thigh", "your hips close to their shoulder"],
    why: "When the arm lies across you, the step-over takes the head control with it and keeps the arm between your thighs.",
    risk: "Mid step-over the head is free and they can roll into you and stack.",
    steps: ["Trap the wrist on your chest, thumb up", "Step the near leg over their face, heel to the far shoulder", "Squeeze your knees and sit back", "Lift your hips against the elbow"],
    p: ["fulcrum", "isolate"],
  }, [
    ["sit.kesa.top.tap-armbar-kesa", 3, "success", "has no angle to hide the elbow"],
    [TI, 2.5, "stuffed", "turns into you and pulls the arm back"],
    [SET, 2, "partial", "bends the elbow and clamps the arm; you reset"],
  ]);
  r.opt(SET, "kata-gatame", "Head-and-arm choke (kata-gatame)", "submission", {
    g: "t.kesa-kata-gatame", req: ["their near arm beside their own neck", "hands can lock behind their head"],
    why: "The arm is already against the head; a squeeze from the shoulder makes it a choke if they push your head or bridge.",
    risk: "If you lock hands but lose head height their arm slides out and they get an underhook.",
    steps: ["Drive your shoulder into their jaw so the arm sits against their neck", "Lock the hands behind the neck, gable or S-grip", "Walk your hips to their head and square up", "Squeeze with the shoulders"],
    p: ["pressure", "isolate"],
  }, [
    ["sit.kesa.top.tap-arm-triangle-side", 3, "success", "pushes your head and the arm lands on the neck"],
    [AT, 3, "partial", "bridges and the arm stays trapped; stall"],
    [SIDE, 2, "countered", "gets the arm out and frames; you return to side control"],
  ]);
  r.opt(SET, "waki", "Waki-gatame: straighten the arm and drop weight", "submission", {
    g: "t.waki-entry", legal: "LLL", req: ["their near wrist controlled", "their arm already half-straight", "your chest above their upper arm"],
    why: "A clean armlock that needs no leg step; the chest rolls over the arm when the elbow is seated in your armpit.",
    risk: "Dropping weight forward without the elbow seated can hyperextend; apply slowly.",
    steps: ["Straighten the arm with both hands on the wrist, palm and thumb up", "Seat the elbow in your armpit, chest over the upper arm", "Rotate your torso over the arm, slow", "Stop at the tap"],
    p: ["fulcrum", "isolate"],
  }, [
    ["sit.kesa.top.tap-waki-gatame", 2.5, "success", "cannot bend the arm while pinned"],
    [SET, 3, "stuffed", "bends the elbow and clamps the arm"],
    [BR, 2, "countered", "bridges into you as the arm straightens"],
  ]);
  r.opt(SET, "to-ushiro", "Spin to ushiro kesa gatame", "transition", {
    g: "t.kesa-to-ushiro", req: ["they are turning away or their hips are pinned"],
    why: "Facing their feet gives you the reverse triangle and an armbar entry if they turn away.",
    risk: "You lose the head control while facing away.",
    steps: ["Keep their arm clamped", "Slide your hips to their shoulder and face their feet", "Post your far hand, trap the arm with your near leg"],
    p: ["position-first", "chain"],
  }, [
    [US, 4, "success", "stays flat as you pivot"],
    [SET, 2, "partial", "bridges and you re-settle"],
    [TI, 2, "countered", "turns into you as your back is exposed"],
  ]);
  r.opt(SET, "to-kuzure", "Break to kuzure kesa gatame (far armpit underhook)", "transition", {
    g: "t.kesa-to-kuzure", req: ["their hips blocked by your knee"],
    why: "Kuzure kesa threads your near arm under their far armpit instead of clamping their near arm; the far underhook and free near hand make the americana and kimura easier.",
    risk: "The clamp on their near arm loosens; if the far underhook is shallow they can turn in.",
    steps: ["Thread your near arm under their far armpit and grip their far lat or belt", "Keep your chest across their chest and your near knee tight to their hip", "Use your free hand to control their near wrist", "Keep your head low and follow their hips"],
    p: ["isolate", "position-first"],
  }, [
    [KS, 4, "success", "has no time to react"],
    [BR, 2, "countered", "bridges as the clamp releases"],
  ]);
  r.opt(SET, "to-mount", "Swing the near leg over to mount", "transition", {
    g: "t.kesa-to-mount", req: ["their hips turning away or their legs not trapping you"],
    why: "Mount is a better position; use their turn from the pin to step across.",
    risk: "While you step, the trapped arm and foot can be caught for an upa.",
    steps: ["Pin their arm", "Lift your near leg over their hip as they turn", "Settle low on their belt line"],
    p: ["position-first", "pressure"],
  }, [
    [MNT, 3, "success", "is flat when you step through"],
    [X.halfTop, 2, "countered", "traps the leg with knees"],
    [SET, 2, "stuffed", "bridges and keeps you in scarf hold"],
  ]);
  r.opt(SET, "to-side", "Release to side control", "transition", {
    why: "If the scarf hold is not working, standard side control keeps the pin and restores two-hand control.",
    risk: "None big; this is a reset.",
    steps: ["Slide your hips up toward their head", "Chest across their chest", "Cross-face and underhook"],
    p: ["position-first"],
  }, [
    [SIDE, 4, "success", "stays flat as you shift"],
    [X.halfTop, 2, "stuffed", "inserts a knee during the change"],
  ]);
  r.blk(SET, "head-crank", "Torque the head with your head-side arm", "illegal", "A neck crank without a choke is illegal at IBJJF white belt (row 22) and in ADCC, and dangerous.", "Use the head control as a pin.", undefined, "XXX");
  r.blk(SET, "lapel-choke", "Collar or lapel choke from scarf hold", "missing-prerequisite", "Most scarf-hold chokes grip a gi collar; no-gi there is nothing to grab.", "Use arm-based finishes: kimura, kata-gatame, armbar.");
  r.blk(SET, "sit-on-face", "Sit your hips on their face", "dangerous", "Sitting on the face blocks breathing and risks panic; it is not a pin.", "Keep weight on the shoulder and head side.");
  r.thr(SET, "bridge", "Bridge hard to turn you off", 4, BR, "their hips lift and the free hand grips your belt", ["kata-gatame", "to-mount", "to-side"]);
  r.thr(SET, "turn-in", "Turn into you to take half guard", 3, TI, "shoulders rotating toward you and a knee rising", ["to-mount", "armbar", "to-side"]);
  r.thr(SET, "neck-frame", "Frame on your neck with the free hand", 2, NF, "far forearm pressing your jaw or neck", ["armbar", "kimura"]);

  // arm trapped
  r.sit(AT, "kesa.top", "Kesa gatame: their near arm clamped beside their head",
    "Their near arm is folded against their own head and trapped by your armpit and shoulder, your hips close and head low. The arm cannot frame, but a bridge is coming.",
    "Choose between the choke and the armlock; both come from the same trap.",
    { you: ["arm clamped", "head control"], them: ["bridging", "far hand free"], p: ["isolate", "pressure", "chain"] });
  r.opt(AT, "kata-gatame", "Lock the head-and-arm choke", "submission", {
    g: "t.kesa-kata-gatame", req: ["hands can connect behind the neck"],
    why: "The arm is against the neck; compress with the shoulder while walking square.",
    risk: "Losing head height frees the arm.",
    steps: ["Slide the arm under their neck", "Lock a gable grip", "Walk the hips to square", "Squeeze with the chest"],
    p: ["pressure", "isolate"],
  }, [
    ["sit.kesa.top.tap-arm-triangle-side", 4, "success", "has no angle to free the arm"],
    [BR, 2, "stuffed", "bridges into you and relieves the neck"],
    [SIDE, 2, "countered", "gets the elbow out; you return to side control"],
  ]);
  r.opt(AT, "ude-garami", "Kimura out of the clamp", "submission", {
    g: "t.kesa-kimura", why: "A bent arm in the clamp is the kimura; the grip is already half set.",
    risk: "Freeing a hand costs head control.", steps: ["Cup the wrist", "Thread the figure-four", "Rotate slowly with the elbow pinned"], p: ["isolate"], req: ["near wrist accessible"],
  }, [
    ["sit.kesa.top.tap-kimura", 3, "success", "cannot straighten"],
    [TA, 2, "partial", "rolls away"],
    [BR, 2, "stuffed", "bridges as the grip changes"],
  ]);
  r.opt(AT, "drop-armbar", "Step over for the armbar", "submission", {
    g: "t.kesa-armbar", why: "When the arm straightens in response to the choke, the armbar is there.",
    risk: "Loses the choke control.", steps: ["Pin the wrist on your chest", "Step over the face", "Sit and lift the hips"], p: ["fulcrum"], req: ["arm straightening"],
  }, [
    ["sit.kesa.top.tap-armbar-kesa", 3, "success", "extends to escape the neck"],
    [TI, 2, "stuffed", "rolls into you"],
  ]);
  r.thr(AT, "bridge", "Bridge to shake the clamp", 4, BR, "their hips lift under you", ["kata-gatame", "drop-armbar"]);

  // they bridging
  r.sit(BR, "kesa.top", "Kesa gatame: they are bridging",
    "Their hips are lifting and the free hand is shoving at your hip or belt, trying to bump you over their head and free the arm.",
    "Stay heavy and base wide; switch to the attack that uses the bridge.",
    { init: "them", danger: 1, them: ["bridge", "hand on my hip"], p: ["weight-distribution", "frames"] });
  r.opt(BR, "ride-and-base", "Widen your base and ride the bridge", "retention", {
    why: "A bridge needs your weight light; stay low and wide and it dies.",
    risk: "Reacting only; they can repeat.",
    steps: ["Spread the legs wide", "Drop your hips and head", "Keep the trapped arm clamped"],
    p: ["weight-distribution", "pressure"], req: ["near leg out as a base"],
  }, [
    [SET, 5, "success", "tires"],
    [TI, 2, "countered", "turns into you at the top of the bridge"],
  ]);
  r.opt(BR, "kata-from-bridge", "Lock the head-and-arm choke as the head drives into your shoulder", "submission", {
    g: "t.kesa-kata-gatame", req: ["their arm pushed against their own head"],
    why: "A bridge that pushes your head turns the arm into a choke.",
    risk: "If you lose the head the arm is gone.",
    steps: ["Slide your arm under the neck", "Lock the hands", "Squeeze while walking"],
    p: ["isolate", "pressure"],
  }, [
    ["sit.kesa.top.tap-arm-triangle-side", 3, "success", "cannot free the arm in time"],
    [SET, 3, "partial", "stalls and resets"],
    [TI, 1.5, "countered", "turns into you"],
  ]);
  r.opt(BR, "to-mount-on-bridge", "Step to mount as they come off the mat", "transition", {
    g: "t.kesa-to-mount", req: ["their hips are in the air"],
    why: "At the top of a bridge the hips have no base; step across.",
    risk: "Stepping into a trapped leg.",
    steps: ["Pin the arm", "Swing the leg over", "Land low"],
    p: ["position-first"],
  }, [
    [MNT, 3, "success", "is airborne"],
    [X.halfTop, 2, "countered", "lands knees tight"],
  ]);
  r.thr(BR, "roll", "Roll you over their head", 2, X.openBottom, "hips high, your head lifting", ["ride-and-base", "kata-from-bridge"]);

  // neck frame
  r.sit(NF, "kesa.top", "Kesa gatame: free hand framing your neck",
    "Their far hand is pressing your jaw or neck, elbow extended, trying to open space to free the head. The near arm is still clamped.",
    "A framing arm is an armlock if it straightens past your shoulder line.",
    { init: "contested", danger: 1, them: ["frame on my jaw"], p: ["frames", "isolate", "fulcrum"] });
  r.opt(NF, "armbar", "Trap the framing arm and armbar", "submission", {
    g: "t.kesa-armbar", req: ["the framing elbow straight"],
    why: "The framing arm is straight by design; trap the wrist and sit.",
    risk: "If you lose the near clamp they escape.",
    steps: ["Pin the wrist", "Step over", "Sit and extend"],
    p: ["fulcrum"],
  }, [
    ["sit.kesa.top.tap-armbar-kesa", 3, "success", "has locked the arm"],
    [SET, 2, "stuffed", "pulls the arm back"],
    [TI, 1.5, "countered", "turns into you"],
  ]);
  r.opt(NF, "drop-head", "Drop the head below the frame and re-settle", "retention", {
    why: "Lowering the head removes the frame's leverage.",
    risk: "None big.",
    steps: ["Tuck your chin", "Slide the head under the wrist", "Re-settle weight"],
    p: ["head-position", "frames"], req: [],
  }, [
    [SET, 4, "success", "loses the frame"],
    [NF, 2, "partial", "replaces the frame"],
  ]);
  r.opt(NF, "kata", "Trap the framing arm for the head-and-arm choke", "submission", {
    g: "t.kesa-kata-gatame", req: ["the framing elbow straightens across their own neck", "you can slide your arm under the neck"],
    why: "A framing arm that crosses the neck is the near side of the head-and-arm choke; the near clamp keeps the other shoulder pinned.",
    risk: "If the frame stays outside the neck line the choke is loose and they escape.",
    steps: ["Drive your shoulder into the framing arm so it crosses their neck", "Slide your arm under their neck and lock a gable grip", "Walk your hips toward their head until square", "Squeeze with the shoulder and chest"],
    p: ["isolate", "pressure"],
  }, [
    ["sit.kesa.top.tap-arm-triangle-side", 2.5, "success", "cannot free the framing arm"],
    [NF, 2, "stuffed", "pulls the elbow outside the neck line"],
    [SET, 1.5, "partial", "the frame drops; you re-settle"],
  ]);
  r.thr(NF, "escape", "Free the head and shrimp out", 3, X.halfTop, "frame straightens and hips move", ["armbar", "drop-head"]);

  // turning in
  r.sit(TI, "kesa.top", "Kesa gatame: they turn into you",
    "Their chest is turning toward you and a knee is rising between your bodies, going for half guard. Your head control is slipping.",
    "Do not chase the pin: go to mount or side control before the legs close.",
    { init: "them", danger: 1, them: ["knee between us", "hand on my chest"], p: ["position-first", "pressure"] });
  r.opt(TI, "mount", "Climb to mount", "transition", {
    g: "t.kesa-to-mount", req: ["their knee not yet across your hip"],
    why: "A turn-in leaves the hips square to you; it is the open door to mount.",
    risk: "A trapped leg.",
    steps: ["Pin the near arm", "Swing the leg over", "Settle"],
    p: ["position-first"],
  }, [
    [MNT, 3, "success", "is slow to bring the knee"],
    [X.halfTop, 3, "countered", "traps the leg"],
  ]);
  r.opt(TI, "to-side", "Re-settle into side control", "transition", {
    why: "Side control keeps you on top without giving them time.",
    risk: "None.",
    steps: ["Slide your hips up", "Chest on chest", "Cross-face"],
    p: ["position-first"], req: [],
  }, [
    [SIDE, 4, "success", "is heavy"],
    [X.halfTop, 2, "stuffed", "has already got the knee between"],
  ]);
  r.opt(TI, "armbar-turn", "Armbar as they turn in", "submission", {
    g: "t.kesa-armbar", req: ["their near arm extended across you"],
    why: "A turn-in extends the near arm; step over.",
    risk: "Escapes to half guard.",
    steps: ["Pin the wrist", "Step over the head", "Sit and lift"],
    p: ["fulcrum"],
  }, [
    ["sit.kesa.top.tap-armbar-kesa", 2.5, "success", "extends the arm"],
    [X.halfTop, 3, "stuffed", "pulls the arm and closes the legs"],
  ]);
  r.thr(TI, "half", "Win the knee and recover half guard", 5, X.halfTop, "knee crosses your hip", ["mount", "to-side"]);

  // turning away
  r.sit(TA, "kesa.top", "Kesa gatame: they turn their back to you",
    "Their shoulders are turning away from you toward their belly, hips following. The trapped arm is still under your armpit.",
    "A turn away is a back take or an ushiro kesa; do not let them reach the knees.",
    { init: "contested", danger: 1, them: ["turning away"], p: ["back-line", "chain"] });
  r.opt(TA, "ushiro", "Spin to ushiro kesa", "transition", {
    g: "t.kesa-to-ushiro", req: ["arm clamped as they turn"],
    why: "Facing their feet keeps the arm clamped while they turn toward you into the reverse triangle.",
    risk: "Loses head control.",
    steps: ["Clamp the arm", "Pivot to face their feet", "Post the far hand"],
    p: ["position-first"],
  }, [
    [US, 4, "success", "is mid-turn"],
    [X.turtleTop, 2, "partial", "reaches elbows and knees; you follow"],
  ]);
  r.opt(TA, "take-back", "Follow the turn to the back", "back-take", {
    g: "t.mount-back-exposed", req: ["their near shoulder rotating to the mat"],
    why: "A defender who turns his back to a pin gives you hooks.",
    risk: "Mis-timed: they reach their knees.",
    steps: ["Slide your chest to their back", "Seatbelt over their shoulder", "Hook the near leg"],
    p: ["back-line"],
  }, [
    [X.seatbeltTop, 3, "success", "turns fully"],
    [X.turtleTop, 3, "partial", "ends on knees"],
    [X.neutral, 1.5, "countered", "stands up and clears you"],
  ]);
  r.opt(TA, "kimura-turn", "Finish the kimura on the rolled arm", "submission", {
    g: "t.kesa-kimura", req: ["near wrist behind the back"],
    why: "A turning defender often bends the arm.",
    risk: "None big.",
    steps: ["Cup the wrist", "Figure-four", "Rotate"],
    p: ["isolate"],
  }, [
    ["sit.kesa.top.tap-kimura", 3, "success", "turns with the arm trapped"],
    [X.turtleTop, 2, "partial", "reaches knees and clears"],
  ]);
  r.thr(TA, "knees", "Come to the knees", 4, X.turtleTop, "knees tucking under hips", ["take-back", "ushiro"]);

  // ---- terminals (you win)
  r.term("sit.kesa.top.tap-kimura", "kesa.top", "Tap: ude-garami (kimura) from kesa gatame", "The arm is rotated behind them; they tap.", "you-win", "Kimura from scarf hold.", "s.kimura");
  r.term("sit.kesa.top.tap-armbar-kesa", "kesa.top", "Tap: armbar from kesa gatame", "The extended arm is held between your knees; they tap.", "you-win", "Armbar from scarf hold.", "s.armbar-kesa");
  r.term("sit.kesa.top.tap-arm-triangle-side", "kesa.top", "Tap: kata-gatame from kesa gatame", "The arm and shoulder compress both carotids; they tap.", "you-win", "Head-and-arm choke from scarf hold.", "s.arm-triangle-side");
  r.term("sit.kesa.top.tap-waki-gatame", "kesa.top", "Tap: waki-gatame from kesa gatame", "The arm is straight against your chest and armpit; they tap.", "you-win", "Waki-gatame armlock.", "s.waki-gatame");

  // ================================================================ ushiro kesa top
  r.sit(US, "ushiro-kesa.top", "Ushiro kesa gatame (reverse scarf hold): settled",
    "You face their feet, hips beside their head and near arm hooked around their near arm; your far hand posts on the mat. Your chest is heavy on their shoulder and head.",
    "Reverse scarf is a bridge between pins: look for the reverse triangle, the armbar or a return to mount.",
    { you: ["near arm under theirs", "far hand posting"], them: ["far hand free", "near arm trapped"], p: ["pressure", "angle", "chain"] });
  r.opt(US, "reverse-triangle", "Swing a leg over the head and arm: reverse triangle", "submission", {
    g: "t.ushiro-reverse-triangle", req: ["their near arm beside their head", "your far leg free to swing"],
    why: "Facing their feet you can swing the leg over their head and arm and lock a triangle. It exploits the trapped arm.",
    risk: "If the leg does not pass their head, you are stuck in a bad angle.",
    steps: ["Pin their near arm", "Swing your far leg over their head and arm", "Lock the triangle behind the knee", "Squeeze, hips lifted"],
    p: ["isolate", "angle"],
  }, [
    ["sit.ushiro-kesa.top.tap-reverse-triangle", 2.5, "success", "cannot free the arm"],
    [UR, 3, "partial", "has the leg across the head; the lock is incomplete"],
    [SET, 2, "stuffed", "turns toward you and you re-settle"],
  ]);
  r.opt(US, "armbar", "Spin to the far arm and armbar", "submission", {
    g: "t.ushiro-kesa-armbar", req: ["far arm extended toward you or their hand off the mat"],
    why: "The reverse position lets you seat the armbar on the far arm.",
    risk: "Mid-spin you are off their shoulder; they roll.",
    steps: ["Pin the far wrist", "Step over their head", "Sit and extend"],
    p: ["fulcrum", "isolate"],
  }, [
    ["sit.ushiro-kesa.top.tap-armbar-side", 2.5, "success", "extends the arm"],
    [US, 3, "stuffed", "pulls the arm in"],
    [X.halfTop, 2, "countered", "recovers half guard during the spin"],
  ]);
  r.opt(US, "to-technical", "Spin back to technical mount", "transition", {
    g: "t.ushiro-to-mount", req: ["their shoulders flat"],
    why: "Technical mount is a stable position from which to take the back.",
    risk: "Spin gap.",
    steps: ["Spin to face their head", "Step the far leg over", "Heel by their ribs"],
    p: ["position-first"],
  }, [
    ["sit.mount.technical.top.settled", 4, "success", "is flat"],
    [X.halfTop, 2, "countered", "traps the stepping leg"],
  ]);
  r.opt(US, "back-to-kesa", "Re-turn to kesa gatame", "transition", {
    why: "If the reverse position stalls, return to head control.",
    risk: "None.",
    steps: ["Slide hips toward the head", "Turn to face their head", "Clamp the arm"],
    p: ["position-first"], req: [],
  }, [
    [SET, 4, "success", "stays flat"],
    [X.halfTop, 2, "stuffed", "slips a knee in"],
  ]);
  r.blk(US, "sit-back", "Sit back onto their face", "dangerous", "Sitting on the head risks suffocation and a foul; the pin comes from your chest.", "Keep the chest on the shoulder and head.");
  r.thr(US, "bridge-roll", "Bridge and roll you", 3, X.openBottom, "hips lift and far hand grabs your belt", ["to-technical", "back-to-kesa"]);
  r.thr(US, "turn-away", "Turn to the knees", 3, X.turtleTop, "knees tucking", ["to-technical"]);

  r.sit(UR, "ushiro-kesa.top", "Reverse triangle: leg over the head",
    "Your far leg has crossed over their head and arm; the knee is behind their neck but the lock is not closed. Your hips sit high over their shoulder.",
    "Lock behind the knee and lift the hips.",
    { you: ["leg over head and arm"], them: ["arm trapped"], p: ["isolate", "angle"] });
  r.opt(UR, "lock", "Lock the triangle and squeeze", "submission", {
    g: "s.reverse-triangle", req: ["ankle behind the opposite knee"],
    why: "A reverse triangle chokes using their own shoulder across the neck.",
    risk: "If the leg is not tight to the neck the head slips out.",
    steps: ["Lock the ankle behind the knee", "Pull their head down", "Lift hips and squeeze"],
    p: ["isolate", "angle"],
  }, [
    ["sit.ushiro-kesa.top.tap-reverse-triangle", 3, "success", "cannot free the arm"],
    [US, 2, "stuffed", "escapes by turning out"],
    [X.halfTop, 2, "countered", "crunches and recovers guard"],
  ]);
  r.opt(UR, "to-armbar", "Convert to the armbar", "submission", {
    g: "t.ushiro-kesa-armbar", why: "If the triangle is not closing, the arm is exposed.",
    risk: "Gives up the neck.", steps: ["Pin the arm", "Rotate hips", "Sit back"], p: ["fulcrum"], req: ["arm isolated"],
  }, [
    ["sit.ushiro-kesa.top.tap-armbar-side", 2.5, "success", "extends the arm"],
    [US, 2, "stuffed", "pulls the arm out"],
  ]);
  r.opt(UR, "reset", "Unlock the leg and return to ushiro kesa", "transition", {
    req: ["the triangle is not closing", "their head is still controlled"],
    why: "A loose reverse triangle is a bad angle; returning to ushiro kesa keeps the pin and re-sets the leg entry.",
    risk: "Unlocking the leg lets them turn out; keep the chest on the shoulder.",
    steps: ["Unlock the ankle from behind the knee", "Swing the leg back over their head", "Settle the chest on the shoulder", "Resume the near-arm clamp"],
    p: ["position-first", "chain"],
  }, [
    [US, 3, "success", "stays flat as the leg comes off"],
    [UR, 2, "partial", "keeps the leg across but no lock"],
    [X.turtleTop, 1.5, "countered", "turns out and reaches turtle"],
  ]);
  r.thr(UR, "slip", "Turn out and slip the head", 3, US, "chin tucking and shoulder turning out", ["lock", "to-armbar"]);

  r.term("sit.ushiro-kesa.top.tap-reverse-triangle", "ushiro-kesa.top", "Tap: reverse triangle from reverse scarf hold", "The leg and shoulder compress the neck; they tap.", "you-win", "Reverse triangle.", "s.reverse-triangle");
  r.term("sit.ushiro-kesa.top.tap-armbar-side", "ushiro-kesa.top", "Tap: armbar from reverse scarf hold", "The extended arm is locked between your knees; they tap.", "you-win", "Armbar from ushiro kesa.", "s.armbar-side");

  // ================================================================ kuzure kesa top
  r.sit(KS, "kuzure-kesa.top", "Kuzure kesa gatame (broken scarf hold): settled",
    "Your chest is across their chest at an angle, your near arm threaded under their far armpit to grip their far lat or belt, and your near knee is tight to their hip. Your free hand controls their near wrist and your head is low beside their head.",
    "The far underhook and the knee block the hips; the free hand attacks the near arm. Do not sit up.",
    { you: ["far armpit underhook", "free hand on the near wrist"], them: ["near arm free", "far hand free"], p: ["isolate", "pressure", "position-first"] });
  r.opt(KS, "pin-arm", "Isolate the arm for the americana or kimura", "transition", {
    req: ["their near hand within reach"],
    why: "The freed hands can isolate the wrist while the knee blocks the hips.",
    risk: "If the arm is not pinned it becomes their underhook.",
    steps: ["Pin the wrist to the mat", "Thread the lower hand under the elbow", "Keep chest weight on their shoulder"],
    p: ["isolate", "grip-hierarchy"],
  }, [
    [KA, 4, "success", "leaves the hand on the mat"],
    [BR, 2, "countered", "bridges and frees the arm"],
    [SET, 2, "partial", "rolls the arm back and you reclamp"],
  ]);
  r.opt(KS, "kata-gatame", "Head-and-arm choke from kuzure", "submission", {
    g: "t.kuzure-kata-gatame", req: ["their near arm against their head"],
    why: "With the hands free you can lock behind the neck as they push your head.",
    risk: "Lose head height and the arm slides.",
    steps: ["Drive the shoulder into the arm", "Lock the hands", "Walk to square", "Squeeze"],
    p: ["pressure", "isolate"],
  }, [
    ["sit.kuzure-kesa.top.tap-arm-triangle-side", 3, "success", "pushes the head and the arm lands on the neck"],
    [KH, 2.5, "partial", "pushes against the choke but is stuck"],
    [SIDE, 2, "countered", "frees the arm"],
  ]);
  r.opt(KS, "walk-ns", "Walk to north-south with the arm", "transition", {
    g: "t.kuzure-to-ns", req: ["their hips blocked"],
    why: "North-south keeps the arm trapped and removes the hip escape.",
    risk: "Losing head control.",
    steps: ["Keep the arm", "Circle around their head", "Drop the chest"],
    p: ["pressure", "weight-distribution"],
  }, [
    [NS, 4, "success", "is flat"],
    [X.turtleTop, 2, "partial", "turns to knees"],
    [X.halfTop, 1.5, "countered", "shrimps in the gap"],
  ]);
  r.opt(KS, "re-clamp", "Re-clamp to kesa gatame", "transition", {
    g: "t.side-to-kesa", why: "If they free the arm, the clamp is the safest way to continue.",
    risk: "None.", steps: ["Slide hips under the shoulder", "Clamp the arm", "Head low"], p: ["pressure"], req: [],
  }, [
    [SET, 4, "success", "stays flat"],
    [BR, 2, "stuffed", "bridges as you re-clamp"],
  ]);
  r.blk(KS, "release-knee", "Take the knee off their hip to reach farther", "low-percentage", "The knee is what blocks the hips; releasing it lets them turn in and recover half guard.", "Keep the knee blocking.");
  r.thr(KS, "underhook", "Slide the freed arm into an underhook", 3, X.halfTop, "near hand sliding under your armpit", ["re-clamp", "walk-ns"]);

  r.sit(KA, "kuzure-kesa.top", "Kuzure kesa: arm isolated",
    "Their near wrist is pinned to the mat and your other hand is under the elbow; the figure-four is half built. Your chest keeps their shoulder flat.",
    "Finish the americana or switch to the kimura depending on how they pull the wrist.",
    { you: ["wrist pinned", "figure-four forming"], them: ["bridge", "pull the hand"], p: ["isolate", "fulcrum"] });
  r.opt(KA, "americana", "Americana", "submission", {
    g: "t.kuzure-americana", req: ["wrist flat on the mat", "elbow bent about 90 degrees"],
    why: "The wrist is pinned; drag it along the mat toward their hip while the elbow lifts, so the shoulder rotates like a paintbrush.",
    risk: "Wrist off the mat shifts the stress to the elbow; pushing the elbow toward the head removes the angle.",
    steps: ["Pin the wrist", "Lock the figure-four", "Drag the wrist along the mat toward their hip while the elbow lifts", "Stop at the tap"],
    p: ["isolate", "fulcrum"],
  }, [
    ["sit.kuzure-kesa.top.tap-americana", 3, "success", "cannot lift the wrist"],
    [KS, 2, "stuffed", "pulls the hand out and resets"],
    [BR, 2, "countered", "bridges as the grip locks"],
  ]);
  r.opt(KA, "kimura", "Switch to the kimura", "submission", {
    g: "t.kuzure-kimura", req: ["their wrist lifted off the mat"],
    why: "If they pull the hand up, the same grip becomes a kimura.",
    risk: "Time.",
    steps: ["Cup the wrist", "Thread the arm to figure-four", "Rotate the arm behind the back"],
    p: ["isolate", "chain"],
  }, [
    ["sit.kuzure-kesa.top.tap-kimura", 3, "success", "keeps the arm bent"],
    [KS, 2, "stuffed", "clasps the hands"],
  ]);
  r.opt(KA, "armbar", "Step over for the armbar as the elbow lifts", "submission", {
    g: "t.kesa-armbar", req: ["the wrist is still controlled", "their elbow lifts off the mat"],
    why: "An elbow that lifts to escape the americana is the armbar; the wrist control is already there.",
    risk: "Stepping over with a loose wrist lets them re-bend the elbow and sit up.",
    steps: ["Keep the wrist pinned to your chest, thumb up", "Step the near leg over their head", "Pinch your knees and sit back", "Lift your hips into the elbow"],
    p: ["fulcrum", "chain"],
  }, [
    ["sit.kuzure-kesa.top.tap-armbar", 2.5, "success", "cannot lower the elbow against the step"],
    [KA, 2, "stuffed", "keeps the elbow down on the mat"],
    [KS, 1.5, "countered", "pulls the arm free as you step"],
  ]);
  r.thr(KA, "pull", "Pull the hand out", 3, KS, "hand sliding toward their chest", ["americana", "kimura"]);

  r.sit(KH, "kuzure-kesa.top", "Kuzure kesa: they are pushing your head",
    "Their near hand is on your face or head, pushing to create space, with the arm angled across their own neck.",
    "Pushing against the head lets you trap the arm against the neck.",
    { init: "contested", danger: 0, them: ["hand on my head"], p: ["isolate", "head-position"] });
  r.opt(KH, "finish", "Trap the arm and finish kata-gatame", "submission", {
    g: "t.kuzure-kata-gatame", req: ["their elbow near their ear"],
    why: "A pushing arm that crosses the neck is the arm triangle.",
    risk: "If your head slips back the arm retreats.",
    steps: ["Drive the shoulder into the arm", "Lock the hands", "Walk to square", "Squeeze"],
    p: ["pressure", "isolate"],
  }, [
    ["sit.kuzure-kesa.top.tap-arm-triangle-side", 3, "success", "cannot withdraw the arm"],
    [KS, 2, "stuffed", "relaxes the push and resets"],
    [SIDE, 1.5, "countered", "slides the arm out"],
  ]);
  r.opt(KH, "americana", "Pin the pushing hand: americana", "submission", {
    g: "t.kuzure-americana", req: ["their hand on your face and the elbow bent"],
    why: "The pushing wrist can be pinned to the mat.",
    risk: "Hands slide out.",
    steps: ["Pin the hand", "Lock the figure-four", "Drag toward the hip"],
    p: ["isolate"],
  }, [
    ["sit.kuzure-kesa.top.tap-americana", 2.5, "success", "leaves the hand"],
    [KS, 3, "stuffed", "pulls the hand off"],
  ]);
  r.opt(KH, "kimura", "Catch the pushing arm for a kimura", "submission", {
    g: "t.kuzure-kimura", req: ["their pushing elbow is bent", "their wrist is within reach"],
    why: "A hand on your head is a bent arm beside your chest; cup the wrist and thread the figure-four before they retract it.",
    risk: "Reaching with both hands lets them sit up; keep your chest on their shoulder.",
    steps: ["Cup the pushing wrist with your far hand", "Thread your near forearm under their elbow into a figure-four", "Pin their elbow to their ribs", "Rotate the wrist toward their back, slowly"],
    p: ["isolate", "chain"],
  }, [
    ["sit.kuzure-kesa.top.tap-kimura", 2.5, "success", "cannot straighten the arm"],
    [KH, 2, "stuffed", "retracts the hand and re-frames"],
    [KS, 1.5, "countered", "rolls the arm free as you grip"],
  ]);
  r.thr(KH, "elbow-through", "Slip the arm under your neck", 2, X.halfTop, "hand slides down your neck and the elbow turns", ["finish", "americana"]);

  r.term("sit.kuzure-kesa.top.tap-arm-triangle-side", "kuzure-kesa.top", "Tap: kata-gatame from kuzure kesa", "The arm and shoulder compress both carotids; they tap.", "you-win", "Head-and-arm choke.", "s.arm-triangle-side");
  r.term("sit.kuzure-kesa.top.tap-americana", "kuzure-kesa.top", "Tap: americana from kuzure kesa", "The wrist is pinned and the elbow lifted; they tap.", "you-win", "Americana.", "s.americana");
  r.term("sit.kuzure-kesa.top.tap-kimura", "kuzure-kesa.top", "Tap: kimura from kuzure kesa", "The arm is rotated behind their back; they tap.", "you-win", "Kimura.", "s.kimura");
  r.term("sit.kuzure-kesa.top.tap-armbar", "kuzure-kesa.top", "Tap: armbar from kuzure kesa", "The elbow is extended over your hips with the wrist controlled; they tap.", "you-win", "Armbar from modified scarf hold.", "s.armbar-kesa");

  // ================================================================ bottoms
  const BT = "sit.kesa.bottom.trapped";
  const BF = "sit.kesa.bottom.far-arm-free";
  const BC = "sit.kesa.bottom.head-arm-clamped";
  r.sit(BT, "kesa.bottom", "Scarf hold bottom: head and near arm trapped",
    "They sit beside your shoulder facing your head, their arm around your head and your near arm clamped under their armpit. Their hips are tight against your ribs and their legs spread wide, blocking your hips.",
    "Free the head or the arm, then create an angle; never just push their hips.",
    { init: "them", danger: 2, you: [], them: ["arm around my head", "my near arm clamped"], p: ["frames", "hip-mobility", "head-position"] });
  r.opt(BT, "free-head", "Tuck the chin, turn the head toward them and back it out", "escape", {
    req: ["their grip on the head is not locked"],
    why: "The head control is the key to the pin; a freed head allows the hips to move.",
    risk: "Turning the head away tightens the choke if the arm is also trapped.",
    steps: ["Tuck your chin and roll the head toward their chest", "Back your head out through the gap", "Frame on their shoulder with the free hand"],
    p: ["head-position", "frames"],
  }, [
    [BF, 3, "success", "relaxes the head grip to reposition"],
    [BT, 3, "stuffed", "tightens the head grip"],
    [BC, 1.5, "countered", "clamps your head against your arm"],
  ]);
  r.opt(BT, "bridge-turn", "Bridge into them and turn to your belly", "escape", {
    g: "t.kesa-bridge-escape", req: ["head free enough to turn", "feet flat and hips close"],
    why: "A bridge unweights their hips so you can turn onto your elbows and knees.",
    risk: "If you turn away without freeing the head, you eat the neck crank or choke; if they follow, they take the back.",
    steps: ["Plant your feet, hips explode up", "As the weight lightens, turn onto your elbows and knees", "Tuck the arm and head and come to turtle"],
    p: ["hip-mobility", "kuzushi"],
  }, [
    [X.turtleBottom, 3, "success", "loses the base on the bridge"],
    [BT, 3, "stuffed", "bases wide and rides it out"],
    [X.backBottom, 2, "countered", "follows the turn to the back"],
  ]);
  r.opt(BT, "hip-frame", "Frame the near hip and shrimp toward their back", "escape", {
    g: "t.kesa-shrimp-escape", req: ["your far hand free"],
    why: "A hip frame and a shrimp move the hips away from the pin to recover guard.",
    risk: "If they follow, you lose the frame.",
    steps: ["Frame with the free forearm on their hip", "Shrimp the hips away", "Bring the near knee between you"],
    p: ["frames", "hip-mobility"],
  }, [
    [X.closedBottomPostured, 2, "success", "relaxes the pin"],
    [BF, 2.5, "partial", "lets the far arm come free but keeps the head"],
    [BT, 3, "stuffed", "follows the hips"],
    [BC, 1.5, "countered", "clamps head and arm as you reach"],
  ]);
  r.opt(BT, "protect-arm", "Pull the trapped elbow in and protect against kimura", "retention", {
    why: "Their first attack is the kimura on the trapped arm; deny the wrist.",
    risk: "Passive.",
    steps: ["Pull the elbow tight to your ribs", "Clasp the trapped hand under their armpit", "Wait for the weight to shift"],
    p: ["elbow-knee", "isolate"],
  }, [
    [BT, 4, "success", "moves on to another attack"],
    ["sit.kesa.bottom.tapped-kimura", 1.5, "countered", "peels the wrist and finishes"],
    [BF, 1.5, "partial", "relaxes the clamp"],
  ]);
  r.blk(BT, "push-hips-straight", "Push their hips with straight arms", "low-percentage", "A straight arm pushed against a seated pin leaks and exposes the elbow for the armbar.", "Frame with bent arms and shrimp.");
  r.blk(BT, "turn-away-head-trapped", "Roll away with the head still trapped", "dangerous", "Rolling while the head is clamped tightens the neck and arm; it feeds a choke or neck crank.", "Free the head first.");
  r.thr(BT, "kimura", "Kimura on the trapped arm", 4, BC, "their hand cups your wrist", ["protect-arm", "free-head"]);
  r.thr(BT, "armbar", "Step over for the armbar", 2, "sit.kesa.bottom.tapped-armbar-kesa", "near leg lifting over your face", ["free-head", "protect-arm"]);
  r.thr(BT, "kata", "Squeeze the head-and-arm choke", 3, BC, "arm sliding under your neck", ["free-head", "bridge-turn"]);
  r.thr(BT, "to-ushiro", "Spin to ushiro kesa", 2, "sit.ushiro-kesa.bottom.trapped", "their hips swing toward your head and their chest turns to your feet", ["free-head", "bridge-turn"]);

  r.sit(BF, "kesa.bottom", "Scarf hold bottom: your arm is free",
    "You have freed your near arm and put it on their hip or shoulder as a frame; their arm is still around your head. Your hips can start moving.",
    "Convert the frame into a hip escape before the pin readjusts.",
    { init: "contested", danger: 1, you: ["frame on their hip"], them: ["arm around head"], p: ["frames", "hip-mobility"] });
  r.opt(BF, "shrimp-guard", "Shrimp away and close guard", "escape", {
    g: "t.kesa-shrimp-escape", req: ["frame in place", "head tight enough"],
    why: "With a frame on the hip, the shrimp opens the hips and the knee slides in.",
    risk: "Half guard flattened if they follow.",
    steps: ["Push their hip", "Hip escape away", "Slide the knee across", "Lock the closed guard"],
    p: ["frames", "hip-mobility"],
  }, [
    [X.closedBottomPostured, 3, "success", "is late"],
    [X.halfBottomFlat, 2, "partial", "traps a leg and cross-faces"],
    [BT, 2, "stuffed", "follows and re-seats"],
  ]);
  r.opt(BF, "bridge-to-knees", "Bridge and turn to your knees", "escape", {
    g: "t.kesa-bridge-escape", req: ["head freed or the head control is loose"],
    why: "With a free arm to post, the bridge turns to knees.",
    risk: "Back exposure.",
    steps: ["Post the free hand", "Bridge and turn", "Elbows under you"],
    p: ["hip-mobility", "posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "loses the base"],
    [X.backBottom, 2, "countered", "hooks as you turn"],
    [BT, 2, "stuffed", "clamps the head again"],
  ]);
  r.opt(BF, "butterfly", "Sit up with a hook to butterfly", "escape", {
    req: ["their arm not locked around your head"],
    why: "Seated guard lets you hook inside the thigh.",
    risk: "Pushed flat.",
    steps: ["Sit on an elbow", "Hook a foot", "Underhook"],
    p: ["underhook", "hip-mobility"],
  }, [
    [X.butterflyBottom, 2, "success", "loses the head control"],
    [BT, 3, "stuffed", "pushes you flat"],
  ]);
  r.thr(BF, "re-clamp", "Re-clamp your arm and head", 4, BT, "arm tightening and hips resetting", ["shrimp-guard", "bridge-to-knees"]);
  r.thr(BF, "to-kuzure", "Re-clamp into kuzure kesa", 2, "sit.kuzure-kesa.bottom.trapped", "they thread an underhook on your near arm and their free hand leaves your hip", ["shrimp-guard", "bridge-to-knees"]);

  r.sit(BC, "kesa.bottom", "Scarf hold bottom: head and arm clamped (choke or kimura coming)",
    "Your near arm is bent against your neck and their arm is wrapping to lock the choke, or their hands are cupping your wrist for a kimura. You feel pressure on the neck.",
    "Break the connection now: elbow out and bridge, or tap.",
    { init: "them", danger: 3, them: ["arm under my neck", "hand on my wrist"], p: ["isolate", "frames", "elbow-knee"] });
  r.opt(BC, "elbow-out-bridge", "Pull the elbow out and bridge toward them", "escape", {
    req: ["their hands not locked"],
    why: "Remove the arm from the neck line while the bridge breaks their weight.",
    risk: "If hands lock the choke finishes.",
    steps: ["Shrug the shoulder to your ear", "Pull the elbow out", "Bridge and turn"],
    p: ["frames", "hip-mobility"],
  }, [
    [BT, 2, "partial", "relaxes pressure"],
    [X.turtleBottom, 2, "success", "loses the base"],
    ["sit.kesa.bottom.tapped-arm-triangle-side", 3, "countered", "tightens the lock"],
  ]);
  r.opt(BC, "grip-and-turn-in", "Clasp and turn onto your side into them", "escape", {
    why: "Turning toward them reduces the compression and the rotation.",
    risk: "Exposes the arm.",
    steps: ["Clasp your hands", "Turn on your side", "Frame on their hip"],
    p: ["frames", "isolate"], req: [],
  }, [
    [BF, 2, "success", "lets go to re-grip"],
    [BC, 3, "stuffed", "keeps the pressure"],
    ["sit.kesa.bottom.tapped-kimura", 2, "countered", "keeps the rotation"],
  ]);
  r.opt(BC, "peel-wrist", "Two-on-one the choking wrist and peel it down", "escape", {
    req: ["the choking hands are not fully locked", "you can reach the wrist with the free hand"],
    why: "The choke needs the forearm against the neck; peeling the wrist down and turning the elbow out breaks the seal before the lock closes.",
    risk: "Pulling the wrist while the elbow stays on the neck can tighten the choke; move the elbow first.",
    steps: ["Grab the choking wrist with the free hand", "Pull it down toward your chest while turning your chin into the crook", "Shrug the trapped shoulder to your ear and pull the elbow out", "Bridge and turn onto your side"],
    p: ["isolate", "frames"],
  }, [
    [BF, 2.5, "success", "loses the wrist seal"],
    [BC, 2, "stuffed", "re-locks the hands"],
    ["sit.kesa.bottom.tapped-arm-triangle-side", 2, "countered", "locks the choke as you pull"],
  ]);
  r.blk(BC, "wait-it-out", "Wait to see if they finish", "dangerous", "Choke and kimura both end in a few seconds; waiting costs consciousness or a shoulder.", "Defend early; tap when locked.");
  r.thr(BC, "finish", "Finish the choke", 5, "sit.kesa.bottom.tapped-arm-triangle-side", "hands lock, hips walk to your head", ["elbow-out-bridge", "grip-and-turn-in"]);

  r.term("sit.kesa.bottom.tapped-kimura", "kesa.bottom", "Tapped: kimura from scarf hold", "Your trapped arm is rotated behind your back; you tap before the shoulder tears.", "you-lose", "Kimura from kesa gatame.", "s.kimura");
  r.term("sit.kesa.bottom.tapped-armbar-kesa", "kesa.bottom", "Tapped: armbar from scarf hold", "Your arm is extended between their knees over their hips; you tap before the elbow pops.", "you-lose", "Armbar from kesa gatame.", "s.armbar-kesa");
  r.term("sit.kesa.bottom.tapped-arm-triangle-side", "kesa.bottom", "Tapped: head-and-arm choke from scarf hold", "Their shoulder and your own trapped arm close both carotids; you tap as the lights narrow.", "you-lose", "Kata-gatame.", "s.arm-triangle-side");

  // reverse scarf and broken scarf, bottom
  const UB = "sit.ushiro-kesa.bottom.trapped";
  r.sit(UB, "ushiro-kesa.bottom", "Reverse scarf hold bottom: they face your feet",
    "They sit beside your head facing your feet, their near arm around your near arm and their chest on your shoulder; their far hand posts. Their hips are by your head.",
    "Their back is toward you: shrimp to face them or bridge to turtle before the reverse triangle or armbar.",
    { init: "them", danger: 2, them: ["arm hooked around my arm"], p: ["frames", "hip-mobility", "angle"] });
  r.opt(UB, "bridge-turtle", "Bridge and turn to turtle", "escape", {
    g: "t.ushiro-kesa-escape", req: ["feet flat and hips free"],
    why: "A bridge unseats them; you turn out toward your belly.",
    risk: "Your back is exposed to a seatbelt as you turn.",
    steps: ["Bridge up", "Turn to elbows and knees", "Tuck the arm"],
    p: ["hip-mobility", "posture-base"],
  }, [
    [X.turtleBottom, 3, "success", "loses the base"],
    [UB, 3, "stuffed", "keeps the hold"],
    [X.backBottom, 2, "countered", "follows to the back"],
  ]);
  r.opt(UB, "shrimp-open", "Frame their hip and shrimp toward their back to open guard", "escape", {
    req: ["your free hand on their hip"],
    why: "Moving the hips toward the far side with a frame recovers open guard.",
    risk: "Reverse triangle if the leg swings over.",
    steps: ["Frame their hip", "Shrimp and bring the knees up", "Get your feet on their hips"],
    p: ["frames", "hip-mobility"],
  }, [
    [X.openBottom, 3, "success", "loses the pin"],
    [UB, 2, "stuffed", "follows the hips"],
    ["sit.ushiro-kesa.bottom.tapped-armbar-side", 1.5, "countered", "spins to the arm"],
  ]);
  r.opt(UB, "protect-arms", "Guard both arms against the armbar", "retention", {
    why: "Deny the reverse triangle and armbar by keeping elbows tight.",
    risk: "Passive.",
    steps: ["Elbows tight to the ribs", "Clasp the hands", "Prepare the bridge"],
    p: ["elbow-knee"], req: [],
  }, [
    [UB, 4, "success", "keeps the pin"],
    ["sit.ushiro-kesa.bottom.tapped-armbar-side", 1.5, "countered", "spins to the far arm"],
  ]);
  r.thr(UB, "armbar", "Spin to the far arm", 3, "sit.ushiro-kesa.bottom.tapped-armbar-side", "hips swinging toward your far arm", ["protect-arms", "bridge-turtle"]);
  r.term("sit.ushiro-kesa.bottom.tapped-armbar-side", "ushiro-kesa.bottom", "Tapped: armbar from reverse scarf hold", "Your far arm is extended between their knees; you tap before the elbow hyperextends.", "you-lose", "Armbar.", "s.armbar-side");

  const KB = "sit.kuzure-kesa.bottom.trapped";
  r.sit(KB, "kuzure-kesa.bottom", "Broken scarf hold bottom: head held, their hands free",
    "Their head-side arm underhooks your near arm; their other hand is free and their knee blocks your hips. They are looking for your wrist or the neck.",
    "The clamp is looser: slide your hips out before the free hand finds the arm.",
    { init: "them", danger: 2, them: ["underhook on my near arm", "free hand"], p: ["frames", "hip-mobility", "isolate"] });
  r.opt(KB, "slide-out", "Slide the hips out and bring the knee in", "escape", {
    g: "t.kuzure-kesa-escape", req: ["their knee not pinning your hip"],
    why: "The broken clamp lets the hips slide; knee in and recover guard.",
    risk: "They follow to half guard flattened.",
    steps: ["Frame the hip", "Shrimp away", "Knee across", "Lock guard"],
    p: ["frames", "hip-mobility"],
  }, [
    [X.closedBottomPostured, 3, "success", "loses the knee block"],
    [X.halfBottomFlat, 2, "partial", "recovers the leg trap"],
    [KB, 2, "stuffed", "follows the hip"],
  ]);
  r.opt(KB, "pull-arm-in", "Tuck the near arm tight and hip-escape toward them", "retention", {
    why: "Prevents the free hand from finding the wrist.",
    risk: "Passive.",
    steps: ["Pull the elbow in", "Frame the knee", "Hip escape"],
    p: ["elbow-knee"], req: [],
  }, [
    [KB, 3, "success", "is stalled"],
    ["sit.kesa.bottom.tapped-kimura", 1.5, "countered", "peels the arm out"],
    [X.openBottom, 2, "partial", "relaxes and lets you out"],
  ]);
  r.opt(KB, "bridge-underhook", "Bridge and drive the near underhook to your knees", "escape", {
    g: "t.side-underhook-to-knees", req: ["head freed"],
    why: "A free underhook gives you the standard route out.",
    risk: "Back exposure.",
    steps: ["Bridge", "Underhook", "Come to knees"],
    p: ["underhook"],
  }, [
    [X.turtleBottom, 3, "success", "loses the base"],
    [KB, 2, "stuffed", "keeps pressure"],
    [X.backBottom, 1.5, "countered", "slides behind"],
  ]);
  r.thr(KB, "attack-arm", "Isolate the arm for the americana or kimura", 4, "sit.kesa.bottom.tapped-kimura", "free hand pins your wrist", ["pull-arm-in", "slide-out"]);
}
