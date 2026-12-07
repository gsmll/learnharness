import { B, LEG, O, S, T, TERM, X } from "./dsl.ts";

// ======================================================================================================
// SINGLE LEG X (SLX), entangler
// ======================================================================================================
S("slx.bottom.entered", "slx.bottom", "Single leg X: threaded", "you", 0,
  "You are on your side under their standing leg: your outside foot hooks behind their knee with the shin against the calf, your inside foot is on their hip, and your hands hold their ankle with the knee line pointed at your chest. Their weight is on the trapped leg; the other foot is light.",
  "Keep the knee line pinned to your hips; lift or sweep before they sit their hips back and free the foot.",
  "heel-line knee-line kuzushi inside-space", ["outside hook behind the knee | inside foot on hip | ankle grip | knee line at your chest", "standing on the trapped leg | hands reaching for your cuff or head"]);
O("slx.bottom.entered", "slx-sweep", "SLX sweep to the top", "sweep",
  "The hook lifts their knee while the ankle pull takes the trapped leg's base; the inside foot on the hip stops them stepping over.",
  "Pull the ankle to your chest | Lift their knee with the outside hook and drive the inside foot into the hip | Kick your inside leg through and turn your chest over the top | Come up on top, keeping the trapped ankle",
  "If they sit their hips down before the lift, you are flat and they walk around the legs.",
  "ankle grip | knee line inside your hips | their weight on the trapped leg",
  "kuzushi knee-line fulcrum hip-mobility",
  [["open.top.standing", 3, "s", "Cannot free the foot before the lift"], [X.sideTop, 1, "s", "Falls and you follow beside the leg"], ["slx.bottom.entered", 3, "x", "Sits back and pulls the foot free"], ["open.bottom.passer-engaged", 1, "c", "Steps over your hook and drives your knees down"]],
  { g: "t.slx-sweep" });
O("slx.bottom.entered", "ankle-lock", "Straight ankle lock", "submission",
  "With the knee line pinned, a forearm blade behind the Achilles and a hip extension is the classic SLX finish; it is banned for IBJJF white belts and legal under ADCC and most sub-only rules.",
  "Pin their ankle high against your chest with the forearm blade on the Achilles | Clasp your hands or grip your own forearm | Squeeze your knees and extend the hips | Arch back while keeping their toes pointed at your sternum",
  "A loose grip lets them boot and strip the foot; leaning back without the knee line lets them roll and take top.",
  "ankle above the hip | knee line pinned | heel free of their other foot",
  "heel-line fulcrum isolate",
  [["slx.bottom.tap-straight-ankle", 3, "s", "Cannot free the foot before the hips extend"], ["slx.bottom.entered", 2, "p", "Boots the foot but you keep the hooks"], ["slx.bottom.entered", 2, "x", "Strips the grip and pulls the foot out"], ["slx.bottom.standing-tall", 1, "c", "Stands and turns the knee out, starting the escape"]],
  { g: "t.slx-ankle", leg: LEG.ankle });
O("slx.bottom.entered", "kneebar", "Kneebar from SLX", "submission",
  "The SLX hook already controls the knee line; if their leg straightens, rotate the heel to your hip and bridge over the thigh.",
  "Keep their knee pinned between your knees | Place their heel on your hip and trap the ankle under your arm | Bridge your hips and pull the ankle toward your shoulder | Extend until the knee locks",
  "A bent knee has no kneebar; forcing it rolls your hips off the line and gives them top.",
  "their knee straight | hook behind the knee | ankle controlled",
  "heel-line fulcrum isolate",
  [["slx.bottom.tap-kneebar", 3, "s", "Cannot bend the knee back before the bridge"], ["slx.bottom.entered", 3, "p", "Bends the knee; you keep the leg controlled"], ["slx.bottom.entered", 2, "x", "Kicks the leg free"], ["slx.bottom.entered", 1, "c", "Sits down and strips the ankle"]],
  { g: "t.slx-kneebar", leg: LEG.adccOnly });
O("slx.bottom.entered", "to-ashi", "Re-thread to outside ashi", "transition",
  "When the foot on the hip is unnecessary, moving to ashi puts the heel in your control and opens every leg lock.",
  "Keep the ankle grip and the hook | Slide your outside leg over their thigh and behind the knee | Put the inside foot on the hip as a frame | Pinch the knee line and sit up",
  "If they turn the knee out during the switch, the heel is gone and you are under a standing passer.",
  "ankle grip | hook still behind the knee",
  "knee-line heel-line angle",
  [["ashi.bottom.entangled", 3, "s", "Cannot clear the leg during the switch"], ["slx.bottom.entered", 2, "x", "Pulls the foot free"], ["open.bottom.passer-engaged", 1, "c", "Steps over and flattens your hips"]],
  { g: "t.slx-to-ashi" });
O("slx.bottom.entered", "technical-stand-up", "Technical stand-up with the leg", "sweep",
  "If the sweep is not there and they are heavy, stand up while holding the ankle to wrestle from a single-leg position.",
  "Pull the ankle to your chest and post the free hand behind you | Lift the hips and bring the free foot under you | Stand while keeping the knee line between you | Re-set your stance with the ankle still controlled",
  "Standing without clearing the hook lets them switch to the other leg or snap you into a front headlock.",
  "ankle grip | space to post the hand",
  "hip-mobility distance posture-base",
  [[X.stand, 3, "s", "Cannot free the leg before you face them"], [X.fhBottom, 2, "c", "Snaps your head as you rise"], ["slx.bottom.entered", 2, "x", "Sits back and takes your base"]],
  { g: "t.slx-defense-pass" });
B("slx.bottom.entered", "crank-the-knee", "Crank the knee with the hook to force a tap", "dang",
  "The hook is a lever on the knee; twisting it before the ankle and heel are controlled can tear the meniscus or MCL and is not a recognised submission.",
  "Control the ankle and pin the knee line, then attack the knee only with a kneebar.");
B("slx.bottom.entered", "no-knee-line", "Hold the foot with the knee line outside your hips", "low",
  "Without the knee line pointed at you, the ankle lock has no fulcrum and they simply stand and shake the grip off.",
  "Pull the ankle high and point their knee at your chest first.");
B("slx.bottom.entered", "heel-from-slx", "Heel hook straight from SLX", "miss",
  "SLX leaves the heel on the wrong side of your forearm; the rotation is uncontrolled and the finish is a crank, not a lock.",
  "Re-thread to outside ashi or the saddle, where the heel sits under your armpit.");
T("slx.bottom.entered", "stand-tall", "They stand tall and strip the foot", 3, "slx.bottom.standing-tall", "Their back straightens and their free hand pries your ankle", "ankle-lock to-ashi technical-stand-up");

// ------------------------------------------------------------------------------------------------------
S("slx.bottom.standing-tall", "slx.bottom", "SLX: they stand tall and strip the foot", "them", 2,
  "They have straightened their back, turned the trapped toes up and pulled the foot toward their hip while their free hand pries your ankle grip. Your hook is half off and their other foot is stepping across your inside leg.",
  "Change the angle now: re-pin the foot, switch to ashi, or stand up; a held half-hook gets passed.",
  "heel-line distance hip-mobility knee-line", ["hook half off | hand on the ankle | inside foot slipping off the hip", "tall posture | toes turned up | free hand on your wrist"]);
T("slx.bottom.standing-tall", "strip-and-back-out", "Strip the foot and back out", 3, "open.bottom.passer-engaged", "They pull their ankle to their hip and step their free foot back.", "to-ashi-now re-pin stand-up");
T("slx.bottom.standing-tall", "knee-cut", "Knee-cut through the half-hook", 2, "halfg.bottom.flattened", "Their free knee drops toward your thigh as your hook slips.", "re-pin to-ashi-now");
T("slx.bottom.standing-tall", "ankle-turn", "Turn the knee out and spin free", 1, "open.bottom.passer-engaged", "Their toes rotate inward and their heel slides off your forearm.", "re-pin finish-ankle-now");
O("slx.bottom.standing-tall", "re-pin", "Re-pin the knee line", "grip",
  "The knee line is the position: pull the ankle high and turn their knee back toward your chest before anything else.",
  "Pull the ankle to your sternum with both hands | Kick your inside foot back onto the hip | Curl the hook behind the knee | Turn your hips under their base",
  "Yanking a tall opponent without moving your hips leaves you hanging from their leg.",
  "ankle still in your hands",
  "knee-line heel-line kuzushi",
  [["slx.bottom.entered", 3, "s", "Cannot straighten the foot again"], ["slx.bottom.standing-tall", 2, "x", "Keeps the posture and strips the grip"], ["open.bottom.passer-engaged", 2, "c", "Steps over your inside leg"]],
  { g: "t.slx-defense" });
O("slx.bottom.standing-tall", "to-ashi-now", "Switch to outside ashi", "transition",
  "When they stand tall, the ashi hook is deeper and keeps the heel from leaving your ribs.",
  "Keep the ankle grip and sit up slightly | Swing the outside leg over their thigh | Put the inside foot on their hip | Pinch your knees and pull the heel to your ribs",
  "A slow switch lets them step the trapped leg free and circle.",
  "ankle grip | their weight still on the trapped leg",
  "knee-line heel-line angle",
  [["ashi.bottom.entangled", 3, "s", "Cannot clear the thigh before the switch closes"], ["slx.bottom.standing-tall", 2, "x", "Steps the leg free"], ["slx.top.caught", 2, "c", "Backs out and you are left sitting"]],
  { g: "t.slx-to-ashi" });
O("slx.bottom.standing-tall", "finish-ankle-now", "Finish the ankle before the grip goes", "submission",
  "A tall posture exposes the Achilles: take the finish while the ankle is still above your hip.",
  "Pin the ankle against your chest | Clasp your hands behind the Achilles | Point their toes at your sternum | Bridge your hips and arch back",
  "Pulling with the arms instead of the hips lets them curl the foot out.",
  "ankle above the hip | grip not yet stripped",
  "heel-line fulcrum isolate",
  [["slx.bottom.tap-straight-ankle", 2, "s", "Cannot free the foot before the hips extend"], ["slx.bottom.standing-tall", 3, "x", "Strips the grip and stands"], ["slx.bottom.entered", 1, "c", "Sits down on your leg"]],
  { g: "t.slx-ankle", leg: LEG.ankle });
O("slx.bottom.standing-tall", "stand-up", "Stand up and wrestle", "sweep",
  "If the leg is nearly free, standing converts a losing entanglement into a single-leg clinch.",
  "Release the hook and post the free hand | Keep the ankle grip and bring the foot under you | Stand, knee line between you and their hip | Drive into the single-leg finish or disengage",
  "Standing with your head low hands them a front headlock.",
  "their base high | ankle grip",
  "hip-mobility distance posture-base",
  [[X.stand, 2, "s", "Cannot hold the leg down"], [X.fhBottom, 2, "c", "Snaps your head as you stand"], ["slx.bottom.standing-tall", 3, "x", "Sits back on your hips"]],
  { g: "t.slx-defense-pass" });
O("slx.bottom.standing-tall", "switch-x", "Switch to X-guard", "transition",
  "A tall stance with the leg still trapped is the X-guard entry: both hooks under the leg and the hips underneath their base.",
  "Keep the ankle grip and slide your inside foot deeper under their thigh | Drive your outside hook behind their knee | Put your hips under theirs | Lift and sweep from the X",
  "If they step back before your hips are under them, the hooks are empty and you are flat.",
  "their weight on the trapped leg | ankle grip",
  "angle inside-space kuzushi",
  [["xguard.bottom.set", 3, "s", "Cannot step back over the hooks"], ["slx.bottom.standing-tall", 2, "x", "Steps back and strips"], ["open.bottom.passer-engaged", 1, "c", "Flattens your hips"]],
  { g: "t.open-to-xguard" });
B("slx.bottom.standing-tall", "hang-on", "Hold the dead hook and wait", "low",
  "A half-off hook against a tall base is a tired arm and a free pass; the weight of their leg is now on your neck and ribs.",
  "Change the angle or stand up.");

// ------------------------------------------------------------------------------------------------------
S("slx.top.caught", "slx.top", "SLX: your leg is caught", "them", 2,
  "Their outside hook sits behind your knee, their inside foot is on your hip and their hands hold your ankle against their chest. Your weight is on that leg and your knee is turned inward; their knee line is pointed at your hips.",
  "Free the knee line before they lift: turn the toes out, pull the ankle to your hip, then step back or back-step.",
  "knee-line posture-base weight-distribution heel-line", ["hands on their head or shoulders | weight on the trapped leg", "hook behind your knee | foot on your hip | ankle grip"]);
T("slx.top.caught", "sweep", "Sweep you to mount", 3, X.mountFlat, "They pull the ankle in and lift your knee with the hook while their hips turn under you.", "free-foot backstep-pass squat-strip");
T("slx.top.caught", "ankle", "Straight ankle lock", 2, "slx.top.tapped-straight-ankle", "Their forearm slides behind your Achilles and they pull the foot to their chest.", "free-foot squat-strip");
T("slx.top.caught", "knee", "Kneebar", 1, "slx.top.tapped-kneebar", "They put your heel on their hip and bridge as your leg straightens.", "free-foot backstep-pass");
O("slx.top.caught", "free-foot", "Free the foot and stand", "escape",
  "The ankle is the anchor; peeling it off your hip turns the hook into an empty leg.",
  "Sit your hips back and take weight off the trapped leg | Turn your toes out and turn the knee away from their hips | Peel their grip off your ankle with both hands | Step back and stand",
  "Pulling straight up lets them re-pin the ankle and lift you.",
  "base behind the trapped leg | their foot not yet behind your heel",
  "knee-line posture-base weight-distribution",
  [[X.stand, 3, "s", "Cannot hold your ankle"], ["slx.top.caught", 2, "x", "Re-pins the foot and hook"], ["slx.top.caught", 2, "p", "You free the foot but stay in range"]],
  { g: "t.slx-defense" });
O("slx.top.caught", "backstep-pass", "Back-step over the hook", "pass",
  "Once the knee line is free, stepping the trapped leg behind their hook turns the escape into a pass.",
  "Turn the trapped knee out and pull the ankle to your hip | Post your free foot beside their head | Back-step the trapped leg over their hook | Circle to their side and settle",
  "A back-step before the ankle is free twists your own knee; their hook follows you.",
  "knee turned out | their hook shallow",
  "knee-line angle posture-base",
  [[X.sideTop, 3, "s", "Cannot follow the back-step"], ["slx.top.caught", 2, "x", "Re-hooks as you step"], [X.mountFlat, 1, "c", "Sweeps you during the step"]],
  { g: "t.slx-defense-pass" });
O("slx.top.caught", "squat-strip", "Squat and strip the ankle", "posture",
  "A low squat sits your hips onto their hook and removes the lift before you peel the foot.",
  "Squat your hips down and back, chest over your knees | Pin their hooking shin with your free hand | Peel the ankle grip | Stand and step back",
  "Staying upright keeps their hook loaded and they lift you.",
  "leg strength to squat | their hips not yet under you",
  "weight-distribution posture-base",
  [["open.top.standing", 3, "s", "Cannot lift you from the squat"], ["slx.top.caught", 3, "x", "Re-pins the ankle"], ["slx.top.caught", 1, "p", "You stand but the hook stays"]],
  { g: "t.slx-defense" });
O("slx.top.caught", "stand-tall-circle", "Stand tall and circle out", "escape",
  "If the ankle grip is shallow, standing tall and stepping the free leg around their hook takes the angle away without a fight on the mat.",
  "Stand tall and keep your trapped knee turned out | Step your free foot toward their head | Circle your hips away from the hook | Peel the ankle and step out",
  "Circling into the hook loads it; a deep ankle grip will lift you mid-step.",
  "their grip shallow | your base tall",
  "posture-base angle knee-line",
  [[X.stand, 3, "s", "Cannot follow your circle"], ["slx.top.caught", 3, "x", "Re-grips the ankle and lifts"], [X.mountFlat, 1, "c", "Sweeps you as you step"]],
  { g: "t.slx-defense" });
O("slx.top.caught", "tap-reset", "Tap and restart", "reset",
  "If the kneebar or ankle lock is already locked, tapping is the correct technique: the round restarts standing and nothing is injured.",
  "Tap their leg or the mat clearly | Stop moving the trapped leg | Stand up and reset",
  "Fighting a locked leg lock to save a round is how knees and ankles are damaged.",
  "the lock is set",
  "position-first",
  [[X.stand, 1, "s", "Releases immediately on the tap"]]);
B("slx.top.caught", "pull-straight-up", "Pull the leg straight up out of the hooks", "dang",
  "A straight pull against a knee-line hook loads your knee against their hips and hands the kneebar and heel hook.",
  "Turn the knee out and peel the ankle first.");
B("slx.top.caught", "kick-the-face", "Kick or stomp with the free leg", "ill",
  "Kicks and stomps to the head are illegal and dangerous; the free leg should post, not strike.",
  "Post the free foot and back-step.");

// ======================================================================================================
// OUTSIDE ASHI GARAMI, entangler
// ======================================================================================================
S("ashi.bottom.entangled", "ashi.bottom", "Outside ashi: heel in hand", "you", 0,
  "Their leg is trapped between yours: your outside leg crosses over their thigh and hooks behind the knee, your inside foot is on their hip. The heel sits against your ribs under your forearm and your knee line points at your own chest.",
  "Keep the heel pinned to your ribs and the knee line hip-to-hip; finish or move to the saddle before they turn the knee out.",
  "heel-line knee-line isolate fulcrum", ["outside leg over the thigh | inside foot on hip | heel under forearm at your ribs", "standing on the trapped leg | free hand reaching for your heel"]);
O("ashi.bottom.entangled", "outside-heel-hook", "Outside heel hook", "submission",
  "The outside heel hook is the primary ashi finish: the heel is under your forearm and the knee line is pinned so their rotation is controlled. Illegal for IBJJF white belts; legal under ADCC.",
  "Trap the heel against your ribs with the forearm, thumb down | Clasp your hands and pull the heel to your chest | Pinch the knee line with your legs | Rotate your torso and the heel together, slowly",
  "Rotating before the knee line is pinched tears the knee; a loose heel lets them kick free and stand.",
  "heel under the forearm | knee line hip-to-hip | their toes pointed away from their free foot",
  "heel-line knee-line isolate",
  [["ashi.bottom.tap-outside-heel-hook", 3, "s", "Cannot turn the knee out before the rotation"], ["ashi.bottom.entangled", 2, "p", "Hides the heel but you keep the leg"], ["ashi.bottom.they-knee-line", 2, "x", "Turns the knee out and strips the heel"], ["open.bottom.passer-engaged", 1, "c", "Steps free and you are left under them"]],
  { g: "t.ashi-ohh", leg: LEG.adccOnly });
O("ashi.bottom.entangled", "straight-ankle", "Straight ankle lock", "submission",
  "The ankle lock is legal in more rulesets than the heel hook and uses the same control: forearm blade on the Achilles, hips extending.",
  "Slide the forearm blade behind the Achilles | Clasp the hands and pull the foot to your chest | Squeeze the knees and point the toes at your sternum | Bridge your hips",
  "With the heel already exposed, a slow switch lets them boot the foot and stand.",
  "forearm behind the Achilles | knee line pinned",
  "heel-line fulcrum isolate",
  [["ashi.bottom.tap-straight-ankle", 3, "s", "Cannot free the foot before the hips extend"], ["ashi.bottom.entangled", 2, "p", "Boots the foot but you keep the leg"], ["ashi.bottom.they-knee-line", 2, "x", "Turns the knee out and strips the grip"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
O("ashi.bottom.entangled", "kneebar", "Kneebar from ashi", "submission",
  "If the leg straightens, the ashi hook is already on the knee; putting the heel on your hip and bridging finishes the kneebar.",
  "Keep the knee clamped between your knees | Put their heel on your hip and trap the ankle under your arm | Pull the ankle to your shoulder and bridge the hips | Extend the knee slowly",
  "A bent knee makes the kneebar a crank; forcing it lets them sit up and take top.",
  "their knee straight | ankle controlled | heel on the hip",
  "heel-line fulcrum isolate",
  [["ashi.bottom.tap-kneebar", 3, "s", "Cannot bend the knee before the bridge"], ["ashi.bottom.entangled", 2, "p", "Bends the knee; you keep the leg"], ["ashi.bottom.they-knee-line", 2, "x", "Pulls the leg out and stands"]],
  { g: "t.ashi-kneebar", leg: LEG.adccOnly });
O("ashi.bottom.entangled", "toe-hold", "Toe hold", "submission",
  "When they curl the toes and hide the heel, the toe hold is the alternate rotational finish on the same foot.",
  "Take their foot with the little toe in the crook of your elbow | Figure-four your hands around the foot | Pin their heel to your chest | Twist the foot toward the little toe while you keep the knee line",
  "Toe holds turn the knee as well; applying them fast against a straight leg risks the knee.",
  "their toes curled and reachable | knee line still pinned",
  "heel-line isolate fulcrum",
  [["ashi.bottom.tap-toe-hold", 2, "s", "Cannot straighten the foot out of the grip"], ["ashi.bottom.entangled", 2, "p", "Hides the foot but keeps the entanglement"], ["ashi.bottom.they-knee-line", 2, "x", "Kicks the foot free"], [X.sideFlat, 1, "c", "Sits up and passes your legs"]],
  { g: "t.ashi-toehold", leg: LEG.adccOnly });
O("ashi.bottom.entangled", "to-saddle", "Climb to the saddle", "transition",
  "Ashi is the doorway: crossing the top leg over their hip and sitting up clamps the knee line for the inside heel hook.",
  "Keep the heel and ankle grip | Cross your top leg over their hip and clamp their thigh | Slide your hips under their hip and sit up | Triangle your legs and take the heel under your armpit",
  "If they turn their knee down during the climb, you end up under their hips with no heel.",
  "heel controlled | inside foot on hip | their weight on the trapped leg",
  "knee-line heel-line chain",
  [["saddle.bottom.locked", 3, "s", "Cannot free the thigh before the clamp closes"], ["ashi.bottom.entangled", 2, "x", "Turns the knee down and stalls the climb"], [X.mountFlat, 1, "c", "Stands and sweeps you"]],
  { g: "t.ashi-to-saddle", leg: LEG.reap });
O("ashi.bottom.entangled", "come-on-top", "Come up over the trapped leg", "sweep",
  "When they sit back and take their weight off the trapped leg, riding the ashi hook up turns a leg-lock position into top position.",
  "Keep the ankle grip and sit up | Drive your outside hook into their far hip | Turn your chest over their trapped leg | Come up to your knees and settle beside the leg",
  "If their hips stay heavy, you stall halfway up with your weight over them and get swept.",
  "their weight back | ankle controlled",
  "kuzushi hip-mobility angle",
  [[X.sideTop, 3, "s", "Cannot turn their hips back under you"], ["open.top.standing", 2, "s", "Cannot hold the leg down"], ["ashi.bottom.entangled", 3, "x", "Sits back and re-sets the ashi"]],
  { g: "t.slx-sweep" });
O("ashi.bottom.entangled", "stand-ashi", "Technical stand-up with the leg", "sweep",
  "If the finishes are not there and they are heavy, standing with the ankle keeps the leg controlled and turns the tangle into a single-leg clinch.",
  "Keep the ankle grip and post the free hand | Lift the hips and bring the free foot under you | Stand with the knee line between you and their hip | Drive into the single or disengage",
  "Standing with your head low hands them a front headlock.",
  "ankle grip | space to post | their weight not over your chest",
  "hip-mobility distance posture-base",
  [[X.stand, 3, "s", "Cannot hold the leg down"], [X.fhBottom, 2, "c", "Snaps your head as you rise"], ["ashi.bottom.entangled", 2, "x", "Sits back and takes your base"]],
  { g: "t.ashi-defense" });
B("ashi.bottom.entangled", "no-knee-line-heel", "Crank the heel with the knee line outside", "dang",
  "A heel hook without the knee line pinned rotates the whole leg and attacks the knee ligaments; this is how training partners get hurt.",
  "Pinch the knee line and take the heel to your ribs first.");
B("ashi.bottom.entangled", "straighten-and-pull", "Straighten their leg and pull it to your chest", "low",
  "A straight leg with no knee clamp slides out of the ashi triangle; keep the knee bent and clamped.",
  "Keep the knee line pinched and the heel close.");

// ------------------------------------------------------------------------------------------------------
S("ashi.bottom.they-knee-line", "ashi.bottom", "Ashi: they turn the knee out", "them", 2,
  "They have rotated their trapped knee down and away from your hips, stepped their free foot close and begun to pull the heel out of your forearm. Your outside hook is sliding toward their ankle.",
  "Follow the rotation: re-pin the knee, climb to the saddle, or finish the straight ankle before the foot clears.",
  "knee-line heel-line hip-mobility distance", ["heel half out | hook sliding down the thigh | inside foot still on hip", "knee turned out | free foot stepped in | hand on your wrist"]);
T("ashi.bottom.they-knee-line", "stand-up", "Stand and pull the leg free", 3, "slx.bottom.standing-tall", "They posture up and turn the knee out while their free hand strips your foot.", "re-pin-knee saddle-now finish-ankle-fast");
T("ashi.bottom.they-knee-line", "backstep", "Back-step over your hook", 2, X.sideFlat, "They free the knee and step the trapped leg behind your hook.", "saddle-now bailed-seated");
T("ashi.bottom.they-knee-line", "strip-heel", "Strip the heel and sit on you", 1, "open.bottom.passer-engaged", "They pull the heel to their hip and drop their weight onto your legs.", "finish-ankle-fast re-pin-knee");
O("ashi.bottom.they-knee-line", "re-pin-knee", "Re-pin the knee line", "grip",
  "The rotation is the escape; turning their knee back toward your chest restores every finish.",
  "Pull the heel back to your ribs with both hands | Squeeze your knees and lift your hips | Kick the outside hook higher behind the knee | Turn your own hips under theirs",
  "Chasing the heel with your arms while your hips stay flat lets them stand.",
  "heel still within reach",
  "knee-line heel-line hip-mobility",
  [["ashi.bottom.entangled", 3, "s", "Cannot keep the knee turned out"], ["ashi.bottom.they-knee-line", 3, "x", "Keeps turning and strips the heel"], ["slx.bottom.standing-tall", 1, "c", "Stands and you hold a low hook"]],
  { g: "t.ashi-defense" });
O("ashi.bottom.they-knee-line", "saddle-now", "Follow the turn into the saddle", "transition",
  "Their knee turning down is the saddle entry: step your top leg over the hip and sit up under them.",
  "Keep the heel grip and let their knee rotate | Step your top leg over their hip | Clamp their thigh with your knees | Sit up and take the heel under your armpit",
  "If you are late, their knee clears your legs and you are under a standing passer.",
  "heel still gripped | their knee bending down",
  "knee-line angle chain",
  [["saddle.bottom.locked", 3, "s", "Cannot straighten the leg out of the clamp"], ["ashi.bottom.they-knee-line", 2, "x", "Frees the knee before the clamp"], [X.sideFlat, 2, "c", "Steps over your hips and passes"]],
  { g: "t.ashi-to-saddle" });
O("ashi.bottom.they-knee-line", "finish-ankle-fast", "Take the straight ankle now", "submission",
  "When the heel leaves, the Achilles is still in front of your forearm: finish the legal-in-ADCC ankle before the foot clears.",
  "Slide the forearm blade behind the Achilles | Pull the foot to your chest and point the toes at your sternum | Squeeze your knees together | Bridge the hips",
  "Rushing the grip lets them kick the foot out and stand.",
  "forearm still behind the Achilles",
  "heel-line fulcrum isolate",
  [["ashi.bottom.tap-straight-ankle", 2, "s", "Cannot free the foot before the bridge"], ["ashi.bottom.they-knee-line", 3, "x", "Kicks free and stands"], [X.sideFlat, 1, "c", "Sits down and passes"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
O("ashi.bottom.they-knee-line", "bailed-seated", "Bail to seated guard", "reset",
  "If the entanglement is gone, do not hold a dead leg; recover a seated guard with frames.",
  "Release the heel and the hook | Shrimp your hips back | Plant both feet on their hips | Hands on their wrists",
  "A slow release lets them step through your open legs.",
  "space to shrimp",
  "distance frames hip-mobility",
  [["open.bottom.seated", 3, "s", "Cannot step through your frames"], ["open.bottom.passer-engaged", 2, "x", "Steps in before you seat"], [X.sideFlat, 2, "c", "Cuts through your legs"]],
  { g: "t.ashi-defense" });
B("ashi.bottom.they-knee-line", "hold-dead-heel", "Squeeze the heel harder as it leaves", "low",
  "A heel that has rotated out of your forearm cannot be re-gripped by squeezing; you only burn the grip and stall under them.",
  "Re-pin the knee or bail to guard.");

// ------------------------------------------------------------------------------------------------------
S("ashi.top.caught", "ashi.top", "Outside ashi: you are caught", "them", 2,
  "Your trapped leg is between their legs with your knee turned in and your heel held against their ribs. Their outside leg crosses your thigh and their inside foot is on your hip. You are standing on one leg or sitting with the other knee off the mat.",
  "Free the knee line first, then the heel: turn the knee out, pull the heel to your hip and step free before they finish.",
  "knee-line heel-line posture-base hip-mobility", ["free hand on their foot or ankle | weight on the free leg", "heel under their forearm | hook behind your knee | foot on your hip"]);
T("ashi.top.caught", "outside-heel", "Outside heel hook", 3, "ashi.top.tapped-outside-heel-hook", "They pull your heel to their ribs and begin to rotate their torso.", "knee-out-escape strip-heel-escape backstep-pass");
T("ashi.top.caught", "kneebar", "Kneebar", 2, "ashi.top.tapped-kneebar", "They put your heel on their hip and bridge as your knee straightens.", "knee-out-escape boot-and-stack");
T("ashi.top.caught", "ankle", "Straight ankle lock", 1, "ashi.top.tapped-straight-ankle", "Their forearm blade slides behind your Achilles and they pull the foot in.", "strip-heel-escape boot-and-stack");
T("ashi.top.caught", "sweep", "Sweep you to the top", 2, X.mountFlat, "They lift your trapped knee and drive their hips under you.", "backstep-pass boot-and-stack");
T("ashi.top.caught", "toe-hold", "Toe hold", 1, "ashi.top.tapped-toe-hold", "Their little toe turns into the crook of their elbow and the foot is figure-foured", "strip-heel-escape boot-and-stack");
T("ashi.top.caught", "saddle", "They climb to the saddle", 2, "saddle.top.caught", "They cross their top leg over your hip and sit up under your knee", "knee-out-escape strip-heel-escape");
O("ashi.top.caught", "knee-out-escape", "Turn the knee out and step free", "escape",
  "Their control is the inward knee; rotating the knee down and out removes the heel line and the kneebar at the same time.",
  "Sit your hips back and take weight off the trapped leg | Turn your toes out and drive the knee down toward the mat | Peel their foot off your hip | Pull your heel to your own hip and step back",
  "Twisting the knee while the foot is pinned loads your own ligaments; free the foot first.",
  "base on the free leg | heel not yet fully under their forearm",
  "knee-line heel-line posture-base",
  [[X.stand, 3, "s", "Cannot keep the knee turned in"], ["open.top.standing", 2, "s", "Steps out to a standing base"], ["ashi.top.caught", 2, "x", "Re-pins the knee and heel"], ["ashi.top.caught", 1, "c", "Follows your turn and keeps the leg"]],
  { g: "t.ashi-defense" });
O("ashi.top.caught", "backstep-pass", "Back-step over the ashi hook", "pass",
  "If the knee comes free, a back-step turns the escape into top position instead of a reset.",
  "Turn the trapped knee out and pull the ankle to your hip | Post the free foot beside their head | Back-step the trapped leg over their hook | Circle to their side and settle",
  "A back-step with the heel still trapped twists your knee and hands them the finish.",
  "knee turned out | heel free of their forearm",
  "knee-line angle posture-base",
  [[X.sideTop, 3, "s", "Cannot follow the step"], ["ashi.top.caught", 2, "x", "Re-hooks and re-grips the heel"], [X.mountFlat, 1, "c", "Sweeps you mid-step"]],
  { g: "t.ashi-defense" });
O("ashi.top.caught", "boot-and-stack", "Boot the foot and stack", "posture",
  "A straight boot through their grip plus forward weight removes the space the heel needs.",
  "Point your toes and drive the foot through their hands | Step your free foot forward and stack their hips | Keep your knee outside their knee line | Peel the heel free and settle on top",
  "Booting without turning the knee can straighten your leg into a kneebar.",
  "their hips not yet under you | grip shallow",
  "weight-distribution posture-base heel-line",
  [["open.top.standing", 3, "s", "Cannot hold the foot"], ["ashi.top.caught", 3, "x", "Re-grips the heel and pulls it back"], ["ashi.top.tapped-kneebar", 1, "c", "Bridges into the straight leg"]],
  { g: "t.ashi-defense" });
O("ashi.top.caught", "strip-heel-escape", "Strip the heel to your hip", "escape",
  "The heel is the finish; pulling it to your own hip with both hands breaks the lever before you move the leg.",
  "Reach to your own heel and grip their wrist | Pull the heel to your hip and turn the toes down | Keep your knee turned out | Stand and step back",
  "Reaching across your body can expose the arm to a kimura if you post it.",
  "their grip not yet locked | free hand mobile",
  "heel-line isolate posture-base",
  [[X.stand, 3, "s", "Cannot hold the heel"], ["ashi.top.caught", 3, "x", "Re-grips and rotates"], ["slx.top.caught", 1, "p", "You free the heel but stay in SLX"]],
  { g: "t.ashi-defense" });
O("ashi.top.caught", "sit-back-reset", "Sit your hips back and reset", "retention",
  "When the heel is not yet under their forearm, sitting back and stripping the foot clears the entanglement without a scramble.",
  "Sit your hips back over your heels | Turn the trapped knee out | Peel their foot off your hip | Pull your heel free and stand",
  "Sitting back with the heel loaded lets them follow and finish.",
  "heel not yet under the forearm",
  "posture-base heel-line distance",
  [[X.stand, 3, "s", "Cannot hold the leg"], ["ashi.top.caught", 3, "x", "Follows you back and re-grips"], ["slx.top.caught", 1, "p", "You clear the ashi but stay in SLX"]],
  { g: "t.ashi-defense" });
O("ashi.top.caught", "tap-reset", "Tap and restart", "reset",
  "A locked heel hook or kneebar is not a position to fight: tap early, restart standing, and keep the knee for the next round.",
  "Tap clearly on their leg or the mat | Stop rotating or extending | Stand up and reset",
  "Defending a locked leg lock by turning or pulling is how training injuries happen.",
  "the lock is set",
  "position-first",
  [[X.stand, 1, "s", "Releases immediately on the tap"]]);
B("ashi.top.caught", "kick-out-straight", "Kick the leg straight out of the entanglement", "dang",
  "A straight kick against a knee-line clamp is the classic way to tear your own knee and hand them the kneebar.",
  "Turn the knee out and peel the foot free before you move the leg.");
B("ashi.top.caught", "ignore-the-heel", "Stand up and ignore the heel", "dang",
  "Standing with the heel still trapped lets them hang on your leg and finish while you carry their weight.",
  "Strip the heel or turn the knee out first.");

// ======================================================================================================
// SADDLE / INSIDE SANKAKU, entangler
// ======================================================================================================
S("saddle.bottom.locked", "saddle.bottom", "Saddle: leg clamped, heel under the armpit", "you", 1,
  "Their trapped leg crosses your hips with your legs in a figure-four clamp, your hips under theirs and the heel tucked under your same-side armpit. The knee line is pinched between your knees and their toes point away from their free foot.",
  "Keep the clamp and the heel; the inside heel hook is the finish, the kneebar the answer when they straighten.",
  "heel-line knee-line isolate fulcrum", ["figure-four clamp on the thigh | heel under armpit | hips under theirs", "free hand on your hip or knee | trying to turn the knee out"]);
O("saddle.bottom.locked", "inside-heel-hook", "Inside heel hook", "submission",
  "The inside heel hook is the saddle's primary finish: the heel under the armpit and the knee line pinched make the rotation a lock, not a crank. Illegal for IBJJF white belts, legal under ADCC.",
  "Tuck the heel under your armpit with the toes pointing away from their free leg | Clasp your hands around the heel | Pinch the knee line and keep your hips under theirs | Rotate your torso and the heel together, slowly",
  "Rotating before the knee line is pinched attacks the knee; a loose heel lets them clear the leg.",
  "heel under the armpit | knee line pinched | hips under their hips",
  "heel-line knee-line isolate",
  [["saddle.bottom.tap-inside-heel-hook", 3, "s", "Cannot turn the knee out before the rotation"], ["saddle.bottom.they-hide-heel", 2, "p", "Hides the heel but stays clamped"], ["saddle.bottom.they-hide-heel", 2, "x", "Clears the heel and begins to escape"], [X.mountFlat, 1, "c", "Stands and sweeps you"]],
  { g: "t.saddle-ihh", leg: LEG.adccOnly });
O("saddle.bottom.locked", "kneebar", "Kneebar from the saddle", "submission",
  "If they straighten the leg to hide the heel, the knee line is still clamped: put the heel on your hip and bridge.",
  "Keep the clamp and let the knee straighten | Put their heel on your hip and trap the ankle under your arm | Pull the ankle to your shoulder | Bridge and extend slowly",
  "A bent knee turns the kneebar into a crank; forcing it lets them sit up.",
  "their knee straightening | clamp still on the thigh",
  "heel-line fulcrum isolate",
  [["saddle.bottom.tap-kneebar", 3, "s", "Cannot bend the knee before the bridge"], ["saddle.bottom.locked", 2, "p", "Bends the knee again; you keep the clamp"], ["saddle.bottom.they-hide-heel", 2, "x", "Pulls the leg out of the clamp"]],
  { g: "t.saddle-kneebar", leg: LEG.adccOnly });
O("saddle.bottom.locked", "calf-slicer", "Calf slicer", "submission",
  "With the knee bent, a shin behind the calf and the foot trapped turns the compression into a slicer; legal under ADCC, banned at IBJJF white and in sub-only.",
  "Keep the knee bent and the thigh clamped | Slide your shin behind their calf | Trap the foot against your chest | Squeeze the knee and pull the foot toward you",
  "The slicer crushes the calf and knee; applying it fast or on a straight leg is how partners get hurt.",
  "their knee bent | calf within reach | clamp secure",
  "isolate fulcrum knee-line",
  [["saddle.bottom.tap-calf-slicer", 2, "s", "Cannot straighten the leg out of the compression"], ["saddle.bottom.locked", 2, "p", "Straightens the leg but you keep the saddle"], ["saddle.bottom.they-hide-heel", 2, "x", "Clears the calf and turns the knee"]],
  { g: "t.saddle-calf-slicer", leg: LEG.adccOnly });
O("saddle.bottom.locked", "estima-lock", "Estima lock on the exposed foot", "submission",
  "The saddle holds the knee and the clamp controls the hip; if the foot is exposed, trapping it against your ribs or armpit and rotating the ankle is a second, lower-commitment finish on the same leg.",
  "Keep the clamp and the knee line | Pull their foot against your ribs or armpit with the toes up | Wrap your arm around the Achilles in a rear-naked-choke-style grip | Rotate your torso and the ankle together, slowly",
  "If the knee takes the rotation instead of the ankle, stop: this is an ankle lock and the knee is the vulnerable bystander.",
  "foot exposed and clamp secure | knee line pinched",
  "heel-line isolate fulcrum",
  [["saddle.bottom.tap-estima-lock", 2, "s", "Cannot pull the foot out of the armpit"], ["saddle.bottom.locked", 2, "p", "Hides the foot but keeps the clamp"], ["saddle.bottom.they-hide-heel", 2, "x", "Curves the foot away and turns the knee"]],
  { g: "t.saddle-estima", leg: LEG.adccOnly });
O("saddle.bottom.locked", "knee-slicer", "Knee slicer from the saddle", "submission",
  "With the knee already bent and the thigh clamped, sliding the shin behind the knee and folding the leg is a compression finish; legal under ADCC, banned at IBJJF white and in sub-only.",
  "Keep the clamp and the knee bent | Slide your shin behind the knee, into the crease | Trap their foot against your chest | Squeeze the knees and pull the foot toward their buttock",
  "If the leg straightens the slicer becomes a kneebar; do not chase the compression through a straight leg.",
  "knee bent and thigh clamped | shin can pass behind the knee",
  "knee-line isolate fulcrum",
  [["saddle.bottom.tap-knee-slicer", 2, "s", "Cannot straighten the leg out of the compression"], ["saddle.bottom.locked", 2, "p", "Straightens the leg but you keep the saddle"], ["saddle.bottom.they-hide-heel", 2, "x", "Clears the shin and turns the knee"]],
  { g: "t.saddle-knee-slicer", leg: LEG.adccOnly });
O("saddle.bottom.locked", "back-take-saddle", "Ride the turn to the back", "back-take",
  "When they turn their shoulders away to hide the heel, the same rotation presents their back; keep the leg and climb.",
  "Keep the clamp and the leg grip | Sit up as they turn away | Slide your chest to their back | Release the leg and lock a seatbelt",
  "Letting go of the leg before the seatbelt is locked leaves you in a scramble under them.",
  "they turn their shoulders away | clamp secure",
  "angle chain back-line",
  [[X.backSeatbelt, 2, "s", "Cannot square back up"], [X.turtleTop, 2, "p", "Turtles and you ride"], ["saddle.bottom.locked", 2, "x", "Turns back into the leg"]],
  { g: "t.legdrag-finish" });
O("saddle.bottom.locked", "to-ashi", "Bail to outside ashi", "transition",
  "If the clamp is losing the knee, ashi is the lower-risk control that keeps the leg.",
  "Keep the heel grip | Uncross the figure-four | Put your outside leg over their thigh | Foot on the hip and re-pinch",
  "A sloppy uncross lets them straighten the leg and stand.",
  "heel still gripped | their knee bent",
  "knee-line heel-line",
  [["ashi.bottom.entangled", 3, "s", "Cannot straighten out of the re-thread"], ["saddle.bottom.they-hide-heel", 2, "x", "Frees the knee during the switch"]],
  { g: "t.ashi-to-saddle" });
O("saddle.bottom.locked", "bail-fifty", "Bail to the 50/50", "transition",
  "If their knee turns and the clamp cannot hold the thigh, releasing into the 50/50 keeps a leg entanglement instead of losing the position.",
  "Keep the heel grip and uncross the figure-four | Let their leg rotate through the middle | Re-cross your legs around the same leg | Sit up and fight for the heel",
  "A loose transition lets them straighten the leg and stand.",
  "heel still gripped | clamp failing",
  "knee-line heel-line chain",
  [["fifty.neutral.heel-control", 2, "s", "Cannot clear the leg during the switch"], ["saddle.bottom.they-hide-heel", 3, "x", "Pulls the leg out during the switch"], [X.sideFlat, 1, "c", "Steps over your hips"]],
  { g: "t.fifty-pass" });
B("saddle.bottom.locked", "heel-no-knee-line", "Rotate the heel before the knee line is pinched", "dang",
  "This is the highest-risk error in leg locks: rotation without knee-line control attacks the knee ligaments with no safe stopping point.",
  "Pinch the knee line, take the heel to the armpit, then rotate slowly.");
B("saddle.bottom.locked", "stomp-the-leg", "Stomp or kick the trapped leg free", "dang",
  "Kicking against the figure-four loads your partner's knee and can tear it; the entanglement must be unwound, not kicked.",
  "Uncross your legs and slide the leg out.");

// ------------------------------------------------------------------------------------------------------
S("saddle.bottom.they-hide-heel", "saddle.bottom", "Saddle: they hide the heel", "them", 2,
  "They have curled the toes and turned the knee so the heel is out of your armpit; your clamp is still on the thigh but the foot is sliding toward their hip. Their free hand is on your knee, trying to straighten the leg.",
  "Re-expose the heel or switch to the kneebar; do not chase a heel that is gone.",
  "heel-line knee-line isolate hip-mobility", ["heel out of the armpit | clamp on the thigh | hand on their foot", "knee turning | toes curled | free hand on your knee"]);
T("saddle.bottom.they-hide-heel", "clear-and-stand", "Clear the clamp and stand", 3, "open.bottom.passer-engaged", "They straighten the leg and turn the knee out while stripping your foot.", "re-expose-heel kneebar-now bail-ashi");
T("saddle.bottom.they-hide-heel", "backstep", "Back-step out of the saddle", 1, X.sideFlat, "They free the knee and step the trapped leg over your clamp.", "re-expose-heel bail-ashi");
T("saddle.bottom.they-hide-heel", "counter-kneebar", "Counter with a kneebar", 1, "saddle.bottom.tapped-kneebar", "They straighten the leg and put your heel on their hip.", "kneebar-now re-expose-heel");
O("saddle.bottom.they-hide-heel", "re-expose-heel", "Re-expose the heel", "grip",
  "The heel is behind their hip because the knee is turned; turn the knee back and the heel returns.",
  "Keep the clamp and hip into their thigh | Pull their toes toward your chest with both hands | Turn their knee back toward your armpit | Re-tuck the heel",
  "Pulling the toes without the knee turn just slides the foot out of your hands.",
  "clamp still on the thigh",
  "heel-line knee-line isolate",
  [["saddle.bottom.locked", 3, "s", "Cannot keep the knee turned in"], ["saddle.bottom.they-hide-heel", 3, "x", "Keeps the heel hidden"], ["ashi.top.caught", 1, "c", "Stands and you lose the clamp"]],
  { g: "t.saddle-ihh", leg: LEG.adccOnly });
O("saddle.bottom.they-hide-heel", "kneebar-now", "Switch to the kneebar", "submission",
  "A hidden heel often comes with a straightening leg; the kneebar is there without the heel.",
  "Keep the clamp and let the knee straighten | Put their heel on your hip and trap the ankle | Pull the ankle to your shoulder and bridge | Extend the knee slowly",
  "If the knee stays bent you have no kneebar, only a crank.",
  "their knee straightening | clamp on the thigh",
  "heel-line fulcrum isolate",
  [["saddle.bottom.tap-kneebar", 3, "s", "Cannot bend the knee before the bridge"], ["saddle.bottom.they-hide-heel", 3, "x", "Bends the knee and pulls the foot out"], [X.sideFlat, 1, "c", "Clears the leg and passes"]],
  { g: "t.saddle-kneebar", leg: LEG.adccOnly });
O("saddle.bottom.they-hide-heel", "bail-ashi", "Bail to ashi and keep the leg", "transition",
  "If the saddle clamp is losing the thigh, ashi keeps the leg without giving up top position.",
  "Keep the foot grip | Uncross the figure-four | Put your outside leg over their thigh | Foot on the hip and re-pinch the knee line",
  "An unhurried switch lets them stand and strip the foot.",
  "foot still gripped",
  "knee-line heel-line",
  [["ashi.bottom.entangled", 3, "s", "Cannot clear the thigh"], ["saddle.bottom.they-hide-heel", 2, "x", "Frees the leg during the switch"], [X.sideFlat, 2, "c", "Steps over your hips"]],
  { g: "t.ashi-to-saddle" });
B("saddle.bottom.they-hide-heel", "chase-the-foot", "Chase the foot with your hands as it leaves", "low",
  "A foot that has cleared the armpit cannot be re-caught by hand; you only open your own clamp and get passed.",
  "Re-turn the knee or bail to ashi.");
B("saddle.bottom.they-hide-heel", "estima-illegal", "Estima lock on the hidden foot", "ill",
  "The Estima is a twisting foot-and-ankle lock: illegal at IBJJF white (rows 15 and 18) and in EBI-style sub-only; legal in ADCC. At white belt, re-expose the heel or take the kneebar instead.",
  "Compete under ADCC rules, where the same entry is offered from the locked saddle.", { g: "s.estima-lock", leg: LEG.adccOnly });
B("saddle.bottom.they-hide-heel", "knee-slicer-illegal", "Knee slicer on the bent leg", "ill",
  "The knee slicer is a compression lock: illegal at IBJJF white (row 13 family; the table is not exhaustive) and in EBI-style sub-only; legal in ADCC.",
  "Compete under ADCC rules, where the same entry is offered from the locked saddle.", { g: "s.knee-slicer", leg: LEG.adccOnly });

// ------------------------------------------------------------------------------------------------------
S("saddle.top.caught", "saddle.top", "Saddle: your leg is trapped", "them", 3,
  "Your leg is clamped across their hips in a figure-four, your knee is turned inward and your heel is being drawn under their armpit. Your hips are higher than theirs and your free leg is posted wide, but the knee line is already theirs.",
  "This is the most dangerous entanglement: turn the knee out immediately, free the foot, and never let the heel settle under the armpit.",
  "knee-line heel-line hip-mobility posture-base", ["free hand on their ankle | free leg posted wide", "figure-four clamp | heel under armpit | hips under yours"]);
T("saddle.top.caught", "inside-heel", "Inside heel hook", 4, "saddle.top.tapped-inside-heel-hook", "They draw the heel under the armpit and rotate their torso while the knees pinch.", "early-knee-turn boot-and-turn strip-and-stand");
T("saddle.top.caught", "kneebar", "Kneebar", 2, "saddle.top.tapped-kneebar", "They put your heel on their hip and bridge as your knee straightens.", "early-knee-turn boot-and-turn");
O("saddle.top.caught", "early-knee-turn", "Turn the knee out before the hips lock", "escape",
  "The saddle is won or lost at the knee line: rotating the knee out and down before their hips settle is the only high-percentage escape.",
  "Turn your toes out and drive the knee down toward the mat | Post your free hand on their hip | Pull your heel toward your own hip | Step your free foot back and stand",
  "Turning the knee while the foot is pinned twists your own knee; turn the foot and the knee together.",
  "their hips not yet under yours | heel not yet under the armpit",
  "knee-line heel-line hip-mobility",
  [[X.stand, 2, "s", "Cannot keep the knee turned in"], ["ashi.top.caught", 3, "p", "You clear the saddle but stay in ashi"], ["saddle.top.caught", 3, "x", "Re-sets the clamp and heel"], ["saddle.top.tapped-inside-heel-hook", 1, "c", "Follows the turn and finishes"]],
  { g: "t.saddle-defense" });
O("saddle.top.caught", "boot-and-turn", "Boot and turn the knee line", "posture",
  "Straightening the trapped leg while turning the knee out removes both the heel and the kneebar line.",
  "Point your toes and drive the foot through their grip | Turn your knee down and out | Step your free foot forward | Strip the heel to your hip and stand",
  "Booting straight without the knee turn feeds the kneebar.",
  "their grip shallow | free foot able to step in",
  "knee-line heel-line posture-base",
  [["open.top.standing", 2, "s", "Cannot hold the booted foot"], ["saddle.top.caught", 3, "x", "Re-grips the heel"], ["saddle.top.tapped-kneebar", 1, "c", "Bridges into the straight leg"]],
  { g: "t.saddle-defense" });
O("saddle.top.caught", "strip-and-stand", "Strip the heel and stand", "escape",
  "Taking the heel to your own hip with both hands breaks the lever, then a technical stand-up clears the clamp.",
  "Grip their wrist and pull your heel to your hip | Turn the toes down and keep the knee turned out | Post the free foot and stand | Step back out of the clamp",
  "Standing with the heel still in their armpit carries their weight and finishes the lock.",
  "free leg has a base | their grip not locked",
  "heel-line isolate posture-base",
  [[X.stand, 2, "s", "Cannot hold the heel"], ["saddle.top.caught", 3, "x", "Re-grips and pulls you back"], ["ashi.top.caught", 1, "p", "You free the saddle but stay in ashi"]],
  { g: "t.saddle-defense" });
O("saddle.top.caught", "tap-reset", "Tap and restart", "reset",
  "The inside heel hook in the saddle is the single most dangerous leg lock in the sport; if the heel is under the armpit and the knee line pinched, tap now.",
  "Tap clearly on their leg or the mat | Keep your hips still so the rotation stops | Stand up and reset",
  "Waiting to see if the lock is tight is how the knee ligaments rupture; there is no safe late escape.",
  "the heel is under the armpit and the knee line pinched",
  "position-first",
  [[X.stand, 1, "s", "Releases immediately on the tap"]]);
B("saddle.top.caught", "kick-straight", "Kick the trapped leg straight out", "dang",
  "A straight kick against a figure-four clamp is exactly how the knee ligaments tear; the clamp must be unwound, not kicked.",
  "Turn the knee out and strip the heel first.");
B("saddle.top.caught", "roll-away", "Roll away from the clamp", "dang",
  "Rolling with the heel trapped rotates your knee under their body weight and gives them the inside heel hook.",
  "Keep your shoulders square and turn the knee line.");
B("saddle.top.caught", "stand-up-fast", "Stand up fast and ignore the heel", "low",
  "A fast stand with the heel still under the armpit simply carries them; the lock gets tighter.",
  "Strip the heel before standing.");

// ======================================================================================================
// 50/50
// ======================================================================================================
S("fifty.neutral.heel-control", "fifty.neutral", "50/50: you have the heel", "you", 0,
  "Both of you sit facing each other's trapped leg, your outside legs crossing over each thigh. Their heel is in your forearm against your ribs, their knee line points at your chest and you are sitting up on your hip.",
  "Sit up, keep the heel and the knee line, and choose between the heel hook, the ankle lock and the sweep before they sit up for your heel.",
  "heel-line knee-line isolate chain", ["heel under forearm | knee line at your chest | sitting on one hip", "mirror entanglement | free hand reaching for your heel"]);
O("fifty.neutral.heel-control", "outside-heel-hook", "Outside heel hook from 50/50", "submission",
  "With the heel pinned, the outside heel hook is the finish; the 50/50 makes the knee line fight symmetric, so the first clean grip wins. Illegal for IBJJF white belts.",
  "Pull the heel to your ribs with the forearm, thumb down | Clasp your hands and sit up | Pinch the knee line with both legs | Rotate your torso and heel together, slowly",
  "If they sit up first and take your heel, you are in a race you can lose; rotating early without the knee line hurts the knee.",
  "heel under the forearm | knee line at your chest",
  "heel-line knee-line isolate",
  [["fifty.neutral.tap-outside-heel-hook", 3, "s", "Cannot sit up before the rotation"], ["fifty.neutral.heel-control", 2, "p", "Hides the heel but you keep the position"], ["fifty.neutral.they-heel-control", 2, "x", "Sits up first and takes your heel"]],
  { g: "t.fifty-heel-hook", leg: LEG.adccOnly });
O("fifty.neutral.heel-control", "straight-ankle", "Straight ankle lock", "submission",
  "The ankle lock is the legal-in-ADCC alternative that does not require the heel; the forearm blade behind the Achilles works from the same grip.",
  "Slide the forearm blade behind the Achilles | Pull the foot to your chest and point the toes at your sternum | Squeeze your knees and keep the knee line | Bridge the hips",
  "If they hide the foot behind their other leg, the grip is gone.",
  "forearm behind the Achilles | knee line at your chest",
  "heel-line fulcrum isolate",
  [["fifty.neutral.tap-straight-ankle", 3, "s", "Cannot free the foot before the bridge"], ["fifty.neutral.heel-control", 2, "x", "Boots the foot and strips the grip"], ["fifty.neutral.they-heel-control", 1, "c", "Takes your heel as you extend"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
O("fifty.neutral.heel-control", "fifty-sweep", "50/50 sweep to the top", "sweep",
  "Sitting up and elevating the trapped leg takes their base and turns the entanglement into top position.",
  "Keep the heel grip and sit up | Lift their knee with your outside leg | Turn your hips over the trapped leg | Come up on top while keeping the leg",
  "If they keep their hips heavy and sit up first, you fall back into the mirror.",
  "heel grip | their weight back",
  "kuzushi knee-line hip-mobility",
  [["open.top.standing", 2, "s", "Cannot hold the leg down"], [X.sideTop, 2, "s", "Follows to side control"], ["fifty.neutral.heel-control", 3, "x", "Sits back and re-sets the 50/50"]],
  { g: "t.fifty-sweep" });
O("fifty.neutral.heel-control", "backstep-pass", "Back-step out and pass", "pass",
  "If you do not want the leg lock, free your heel and back-step over the entanglement.",
  "Pull your own heel to your hip and turn the knee out | Post the free foot | Back-step the trapped leg over their hook | Circle to their side",
  "A back-step before the heel is free twists your knee.",
  "your heel clear | their knee line not yet pinched",
  "knee-line angle posture-base",
  [[X.sideTop, 2, "s", "Cannot follow the step"], ["fifty.neutral.they-heel-control", 3, "x", "Takes your heel as you turn"]],
  { g: "t.fifty-pass" });
O("fifty.neutral.heel-control", "to-saddle", "Turn the 50/50 into the saddle", "transition",
  "When they turn their knee down to hide the heel, following the rotation puts you inside their leg with the heel under your armpit.",
  "Keep the heel grip and let their knee turn down | Step your top leg over their hip | Clamp their thigh with your knees | Sit up and take the heel under your armpit",
  "A slow climb lets them straighten the leg and strip the heel.",
  "heel gripped | their knee bending down",
  "knee-line heel-line chain",
  [["saddle.bottom.locked", 3, "s", "Cannot straighten the leg out of the clamp"], ["fifty.neutral.heel-control", 2, "x", "Re-turns the knee and keeps the 50/50"], [X.sideFlat, 1, "c", "Steps over your hips"]],
  { g: "t.ashi-to-saddle", leg: LEG.reap });
T("fifty.neutral.heel-control", "they-stand", "They stand up in the entanglement", 2, "fifty.neutral.they-standing", "Their hips rise and their base widens while your leg stays trapped", "fifty-sweep backstep-pass");
B("fifty.neutral.heel-control", "crank-heel-straight-arm", "Crank the heel with straight arms", "dang",
  "Straight arms cannot control the rotation and the crank attacks the knee; the heel must be pinned to the ribs with a bent arm.",
  "Pull the heel to your ribs and rotate with the torso.");
B("fifty.neutral.heel-control", "banana-split-now", "Banana split without controlling the far leg", "low",
  "The banana split is legal in most rulesets but a low-percentage, high-injury-risk stretch from 50/50; you give up the heel control to chase it.",
  "Keep the heel and take the ankle or the sweep.");

// ------------------------------------------------------------------------------------------------------
S("fifty.neutral.they-heel-control", "fifty.neutral", "50/50: they have your heel", "them", 2,
  "Their forearm is behind your heel, your knee line is turned toward them and they are sitting up. Your own heel grip is late; their free hand is on your far knee to stop you turning out.",
  "Strip the heel or take their ankle first: in the 50/50 the second clean grip usually wins.",
  "heel-line knee-line isolate chain", ["heel under their forearm | knee line turned toward them", "mirror entanglement | free hand on your far knee"]);
T("fifty.neutral.they-heel-control", "heel-hook", "Outside heel hook", 3, "fifty.neutral.tapped-outside-heel-hook", "They pull your heel to their ribs and rotate their torso.", "strip-heel-first counter-ankle stand-up-5050");
T("fifty.neutral.they-heel-control", "sweep", "Sweep you to mount", 2, X.mountFlat, "They elevate your knee and turn their hips over the leg.", "stand-up-5050 strip-heel-first");
O("fifty.neutral.they-heel-control", "strip-heel-first", "Strip your heel to your hip", "escape",
  "The heel is the finish; taking it back to your own hip turns the race around.",
  "Grip their wrist with both hands | Pull your heel to your hip and turn the toes down | Turn your knee out and sit up | Re-take their ankle or stand",
  "Pulling straight back against their forearm loads your own knee.",
  "their grip not locked | free hand able to reach",
  "heel-line isolate knee-line",
  [["fifty.neutral.neutral", 3, "s", "Cannot keep the heel"], ["fifty.neutral.they-heel-control", 3, "x", "Re-grips and rotates"], ["fifty.neutral.heel-control", 1, "p", "You free the heel and take theirs"]],
  { g: "t.fifty-heel-hook", leg: LEG.adccOnly });
O("fifty.neutral.they-heel-control", "counter-ankle", "Counter with the ankle lock", "submission",
  "Their heel attack leaves their own foot in front of you: the ankle lock is the legal-in-ADCC counter and the reason the 50/50 is a dilemma.",
  "Keep your heel turned down and away | Slide your forearm behind their Achilles | Pull the foot to your chest and bridge | Extend the hips before they rotate",
  "Racing a heel hook with an ankle lock is a losing race if their grip is already set; tap early if the heel goes.",
  "their foot reachable | your heel not yet loaded",
  "heel-line fulcrum isolate",
  [["fifty.neutral.tap-straight-ankle", 2, "s", "Cannot free the foot before the bridge"], ["fifty.neutral.they-heel-control", 3, "x", "Rotates first and you must tap"], ["fifty.neutral.neutral", 1, "p", "Both let go and re-set"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
O("fifty.neutral.they-heel-control", "stand-up-5050", "Stand up and clear the leg", "sweep",
  "Standing takes the leverage out of their heel grip and turns the position into a passing problem.",
  "Turn the trapped knee out and pull your heel to your hip | Post the free foot and stand | Step the trapped leg back over their hook | Settle in a standing base",
  "Standing with the heel still in their forearm carries their weight and tightens the lock.",
  "your heel clear | free leg has a base",
  "posture-base knee-line distance",
  [[X.stand, 2, "s", "Cannot hold the heel"], ["fifty.neutral.they-heel-control", 3, "x", "Re-grips and pulls you down"], [X.mountFlat, 1, "c", "Sweeps you as you stand"]],
  { g: "t.fifty-pass" });
B("fifty.neutral.they-heel-control", "ignore-heel", "Ignore the heel and fight for top", "dang",
  "A locked heel can finish before you pass; ignoring it is how knees get hurt in the 50/50.",
  "Strip the heel or counter the ankle first.");
B("fifty.neutral.they-heel-control", "roll-away", "Roll away from the grip", "dang",
  "Rolling with the heel trapped rotates your knee under their weight and gives them a cleaner lock.",
  "Turn the knee out and strip the heel.");

// ------------------------------------------------------------------------------------------------------
S("fifty.neutral.neutral", "fifty.neutral", "50/50: nobody has the heel", "contested", 1,
  "Both legs are entangled symmetrically and neither heel is controlled. You are both sitting on one hip, hands fighting for the same forearm position behind the other's heel.",
  "Win the grip race: sit up first and pin the heel before they do; the first clean heel grip decides the exchange.",
  "heel-line knee-line isolate chain", ["mirror 50/50 | hands on their wrist | knee lines turned in", "mirror 50/50 | hands fighting for your heel"]);
T("fifty.neutral.neutral", "they-sit-up", "Sit up and take your heel", 3, "fifty.neutral.they-heel-control", "They post a hand and sit up, pulling their forearm behind your heel.", "sit-up-first");
T("fifty.neutral.neutral", "backstep", "Back-step over your leg", 2, X.sideTop, "They turn their knee out and step the trapped leg over your hook.", "sit-up-first stand-up-early");
O("fifty.neutral.neutral", "sit-up-first", "Sit up and take the heel", "grip",
  "The 50/50 is a race to the first heel grip; sitting up gives your forearm the angle behind the heel.",
  "Post your free hand behind you and sit up | Pull their heel to your ribs with the forearm | Turn your knee line toward their chest | Clasp your hands before they do",
  "Sitting up without the heel lets them take yours first.",
  "their heel within reach | their hips not yet loaded",
  "heel-line knee-line grip-hierarchy",
  [["fifty.neutral.heel-control", 3, "s", "Cannot grip your heel first"], ["fifty.neutral.neutral", 2, "p", "Both get a grip and stall"], ["fifty.neutral.they-heel-control", 2, "x", "Sits up faster and takes yours"]],
  { g: "t.fifty-heel-hook", leg: LEG.adccOnly });
O("fifty.neutral.neutral", "stand-up-early", "Stand up before the grips lock", "sweep",
  "Standing early avoids the leg-lock race entirely and turns the 50/50 into a passing position.",
  "Turn the trapped knee out and pull your heel to your hip | Post the free foot and lift the hips | Stand and step the trapped leg free | Settle in a standing base",
  "Standing with the knee turned in loads your own knee.",
  "free leg has a base | their grip not yet locked",
  "posture-base knee-line distance",
  [[X.stand, 3, "s", "Cannot hold you down"], ["fifty.neutral.they-heel-control", 2, "x", "Takes the heel as you rise"], [X.sideTop, 1, "p", "You stand and settle on top"]],
  { g: "t.fifty-pass" });
O("fifty.neutral.neutral", "backstep-now", "Back-step pass before they sit up", "pass",
  "If they are slow to sit up, the back-step converts the entanglement into side control.",
  "Turn the trapped knee out and pull your heel to your hip | Post the free foot beside their head | Back-step the trapped leg over their hook | Circle and settle",
  "A slow back-step lets them take the heel as you turn.",
  "their grip not set | knee line free",
  "knee-line angle posture-base",
  [[X.sideTop, 3, "s", "Cannot follow the step"], ["fifty.neutral.they-heel-control", 2, "x", "Takes the heel during the turn"]],
  { g: "t.fifty-pass" });
O("fifty.neutral.neutral", "ankle-race", "Take the ankle as they sit up", "submission",
  "Their sit-up for your heel leaves their own foot in front of you: the straight ankle is the legal-in-ADCC answer to the heel race.",
  "Slide your forearm behind their Achilles | Pull the foot to your chest and point the toes at your sternum | Squeeze your knees and keep your knee line | Bridge the hips before they rotate",
  "Racing an ankle against a heel that is already loaded loses; tap early if their grip sets first.",
  "their foot reachable | their heel not yet locked",
  "heel-line fulcrum isolate",
  [["fifty.neutral.tap-straight-ankle", 2, "s", "Cannot free the foot before the bridge"], ["fifty.neutral.they-heel-control", 3, "x", "Rotates first and you must tap"], ["fifty.neutral.neutral", 1, "p", "Both let go and re-set"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
B("fifty.neutral.neutral", "wait-in-5050", "Wait and let them set the grips", "low",
  "The 50/50 rewards the first clean grip; waiting gives them the heel and the initiative.",
  "Sit up or stand up immediately.");
B("fifty.neutral.neutral", "pull-guard-from-5050", "Pull them into your closed guard", "miss",
  "Your legs are entangled; there is no path to close the guard without first clearing the hooks.",
  "Stand up or back-step first.");

// ------------------------------------------------------------------------------------------------------
S("fifty.neutral.they-standing", "fifty.neutral", "50/50: they stand in your entanglement", "them", 2,
  "They have stood up with their leg still trapped between yours, their base wide. Your hips are on the mat and their weight pulls their leg straight; their heel is above your reach.",
  "Use their height: take the ankle or switch the entanglement before they step the leg out and pass.",
  "knee-line heel-line weight-distribution distance", ["their leg extended | hands on their ankle", "standing wide | leg trapped | hands stripping your grip"]);
T("fifty.neutral.they-standing", "step-out", "Step the leg out and pass", 3, X.sideFlat, "They turn the knee out and step the trapped leg back over your hook.", "sit-up-take-ankle switch-to-ashi stand-up");
T("fifty.neutral.they-standing", "kick-through", "Kick through to mount", 2, X.mountFlat, "They drive the trapped leg through your hooks and step over your hips.", "switch-to-ashi stand-up");
O("fifty.neutral.they-standing", "sit-up-take-ankle", "Sit up and take the ankle", "submission",
  "A standing opponent gives you the Achilles: sit up, grip the foot and extend the hips before they step free.",
  "Sit up and pull the foot to your chest | Slide the forearm blade behind the Achilles | Point the toes at your sternum | Bridge the hips",
  "If their heel is above your hands, the grip is a reach and they step out.",
  "their foot within reach | knee line still inside your legs",
  "heel-line fulcrum isolate",
  [["fifty.neutral.tap-straight-ankle", 2, "s", "Cannot free the foot before the bridge"], ["fifty.neutral.they-standing", 3, "x", "Steps the leg free and circles"], [X.sideFlat, 1, "c", "Steps over your hips and passes"]],
  { g: "t.ashi-ankle", leg: LEG.ankle });
O("fifty.neutral.they-standing", "banana-split", "Banana split when the free leg is exposed", "submission",
  "When they stand and their free leg is extended, the trapped leg can be locked with your legs while you take the far thigh above the knee: the split is legal at IBJJF white (row 1 restricts only ages 4-12) and is a groin/hip lock, not a knee lock. It is a low-percentage branch from the 50/50; the truck and lockdown are its natural homes.",
  "Keep their trapped leg hooked with your legs | Catch the far leg above the knee with your arm or your legs | Pull your elbows to your ribs and push the thighs apart with your hips | Extend slowly and release on the tap",
  "A fast split tears the groin; and if you let the trapped leg straighten you lose the position and get passed. Do not chase it when the far leg is tucked.",
  "trapped leg still hooked | far thigh reachable above the knee | their base broken",
  "fulcrum isolate hip-mobility",
  [["fifty.neutral.tap-banana-split", 1.5, "s", "Cannot close the far leg before the split"], ["fifty.neutral.they-standing", 3, "p", "Tucks the far leg and keeps standing"], ["fifty.neutral.they-standing", 2, "x", "Steps the trapped leg free as you reach"], [X.sideFlat, 2, "c", "Steps over your hips and passes"]],
  { g: "t.fifty-banana" });
O("fifty.neutral.they-standing", "switch-to-ashi", "Switch to outside ashi", "transition",
  "Standing straightens their leg; re-threading to ashi puts the heel back in your control.",
  "Keep the ankle grip and sit up | Swing your outside leg over their thigh | Put the inside foot on their hip | Pinch the knee line and pull the heel to your ribs",
  "A slow switch lets them step the trapped leg free.",
  "ankle grip | their weight on the trapped leg",
  "knee-line heel-line angle",
  [["ashi.bottom.entangled", 3, "s", "Cannot clear the thigh"], ["fifty.neutral.they-standing", 2, "x", "Steps the leg out"], [X.sideFlat, 2, "c", "Passes during the switch"]],
  { g: "t.slx-to-ashi" });
O("fifty.neutral.they-standing", "stand-up", "Stand up with them", "sweep",
  "If their leg is nearly free, standing with the ankle grip turns the 50/50 into a single-leg wrestle instead of a lost entanglement.",
  "Keep the ankle grip and turn their knee out | Post the free hand and foot | Stand while keeping the ankle grip | Drive into the single-leg or disengage",
  "Standing with your head low hands them a front headlock.",
  "ankle grip | space to post",
  "hip-mobility posture-base distance",
  [[X.stand, 3, "s", "Cannot hold the leg down"], [X.fhBottom, 2, "c", "Snaps your head as you rise"], ["fifty.neutral.they-standing", 2, "x", "Steps back and circles"]],
  { g: "t.fifty-pass" });
B("fifty.neutral.they-standing", "hold-the-hooks", "Hold the hooks while they stand", "low",
  "A standing opponent with your hooks at ankle height can step out at will; holding on loads your own knee.",
  "Take the ankle or stand up.");

// ======================================================================================================
// TERMINALS: leg locks
// ======================================================================================================
TERM("slx.bottom.tap-straight-ankle", "slx.bottom", "you-win", "Straight ankle lock from SLX: they tap", "Their foot is pinned to your chest and your hips have extended; the Achilles lock finishes and they tap.", "s.straight-ankle");
TERM("slx.bottom.tap-kneebar", "slx.bottom", "you-win", "Kneebar from SLX: they tap", "Their heel is on your hip, the knee is pinned and your bridge extends it; they tap.", "s.kneebar");
TERM("slx.top.tapped-straight-ankle", "slx.top", "you-lose", "Straight ankle lock: you tap", "Your foot is pinned to their chest and their hips extend; you tap before the Achilles or ankle is damaged.", "s.straight-ankle");
TERM("slx.top.tapped-kneebar", "slx.top", "you-lose", "Kneebar: you tap", "Your knee is pinned and their hips extend the joint; you tap early.", "s.kneebar");

TERM("ashi.bottom.tap-outside-heel-hook", "ashi.bottom", "you-win", "Outside heel hook: they tap", "The heel is pinned to your ribs and the knee line is clamped; you rotate slowly and they tap.", "s.outside-heel-hook");
TERM("ashi.bottom.tap-straight-ankle", "ashi.bottom", "you-win", "Straight ankle lock from ashi: they tap", "Their foot is pinned and your hips extend; they tap to the Achilles lock.", "s.straight-ankle");
TERM("ashi.bottom.tap-kneebar", "ashi.bottom", "you-win", "Kneebar from ashi: they tap", "Their knee is clamped and your bridge extends it; they tap.", "s.kneebar");
TERM("ashi.bottom.tap-toe-hold", "ashi.bottom", "you-win", "Toe hold from ashi: they tap", "Their foot is figure-foured and twisted; the knee and ankle load and they tap.", "s.toe-hold");
TERM("ashi.top.tapped-outside-heel-hook", "ashi.top", "you-lose", "Outside heel hook: you tap", "Your heel is under their forearm and the knee line is theirs; you tap before the knee is hurt.", "s.outside-heel-hook");
TERM("ashi.top.tapped-kneebar", "ashi.top", "you-lose", "Kneebar: you tap", "Your knee is pinned and they bridge; you tap early.", "s.kneebar");
TERM("ashi.top.tapped-straight-ankle", "ashi.top", "you-lose", "Straight ankle lock: you tap", "Their forearm is behind your Achilles and their hips extend; you tap.", "s.straight-ankle");
TERM("ashi.top.tapped-toe-hold", "ashi.top", "you-lose", "Toe hold: you tap", "Your foot is figure-foured and twisted; you tap before the knee turns.", "s.toe-hold");

TERM("saddle.bottom.tap-inside-heel-hook", "saddle.bottom", "you-win", "Inside heel hook: they tap", "The heel is under your armpit and the knee line is pinched; you rotate slowly and they tap.", "s.inside-heel-hook");
TERM("saddle.bottom.tap-kneebar", "saddle.bottom", "you-win", "Kneebar from the saddle: they tap", "Their knee is clamped and your bridge extends it; they tap.", "s.kneebar");
TERM("saddle.bottom.tapped-kneebar", "saddle.bottom", "you-lose", "Kneebar: you tap", "They straighten the leg, put your heel on their hip and bridge; you tap before the knee is hurt.", "s.kneebar");
TERM("saddle.bottom.tap-calf-slicer", "saddle.bottom", "you-win", "Calf slicer: they tap", "Their calf is compressed between your shin and their foot; they tap.", "s.calf-slicer");
TERM("saddle.bottom.tap-estima-lock", "saddle.bottom", "you-win", "Estima lock: they tap", "Their foot is clamped in your armpit and the ankle is rotated and compressed; they tap.", "s.estima-lock");
TERM("saddle.bottom.tap-knee-slicer", "saddle.bottom", "you-win", "Knee slicer: they tap", "Their bent knee is compressed around your shin and their own shin; the joint loads and they tap.", "s.knee-slicer");
TERM("fifty.neutral.tap-banana-split", "fifty.neutral", "you-win", "Banana split: they tap", "Their trapped leg is held while the far thigh is split across; the groin and hip stretch and they tap.", "s.banana-split");
TERM("saddle.top.tapped-inside-heel-hook", "saddle.top", "you-lose", "Inside heel hook: you tap", "Your heel is under their armpit and the knee line is pinched; you tap immediately, before the knee is loaded.", "s.inside-heel-hook");
TERM("saddle.top.tapped-kneebar", "saddle.top", "you-lose", "Kneebar: you tap", "Your knee is pinned and they bridge; you tap early.", "s.kneebar");

TERM("fifty.neutral.tap-outside-heel-hook", "fifty.neutral", "you-win", "Outside heel hook from 50/50: they tap", "The heel is pinned and the knee line is yours; you rotate slowly and they tap.", "s.outside-heel-hook");
TERM("fifty.neutral.tap-straight-ankle", "fifty.neutral", "you-win", "Straight ankle lock from 50/50: they tap", "Their foot is pinned and your hips extend; they tap.", "s.straight-ankle");
TERM("fifty.neutral.tapped-outside-heel-hook", "fifty.neutral", "you-lose", "Outside heel hook: you tap", "They sit up first, pin your heel and rotate; you tap before the knee is loaded.", "s.outside-heel-hook");
