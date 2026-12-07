import { B, LEG, O, S, T, TERM, X } from "./dsl.ts";

// ======================================================================================================
// HALF GUARD, bottom
// ======================================================================================================
S("halfg.bottom.underhook", "halfg.bottom", "Half guard: you have the underhook", "you", 0,
  "You are on your side facing them, your underhook on their far arm and your head tight under their chin or against their armpit. Your legs hold one of theirs between your knees, the inside knee line is yours. Their crossface is not there yet.",
  "Hold the underhook and head position, then come up, sweep, or take the back before the crossface lands.",
  "underhook head-position inside-space knee-line", ["underhook on the far arm | head tight to their chest | legs trapping one leg", "weight on your chest | hand searching for a crossface or your hip"]);
S("halfg.bottom.flattened", "halfg.bottom", "Half guard: you are flattened", "them", 2,
  "They crossfaced you and drove their shoulder into your jaw. You are on your back, with no underhook and your hips pinned, the trapped leg halfway to being freed. Their knee is closing the gap to a knee slice.",
  "Stop the flattening: turn your hips on your side and recover the underhook or a knee shield.",
  "frames hip-mobility underhook pressure", ["knees pinching their leg | one hand on their hip", "crossface | head heavy on your chest | far hand on your hip"]);
S("halfg.bottom.dogfight", "halfg.bottom", "Half guard: dogfight", "contested", 1,
  "You are both rising: your underhook is on, you are on one knee with your head tight under their chin, and they have a whizzer clamped over your back. Their weight sits on your shoulder blades; your trapped-leg side is exposed to a front headlock.",
  "Win the scramble: come up past their hips with your head inside, or take the leg.",
  "underhook head-position hip-mobility chain", ["underhook | one knee up | head tight to their ribs", "whizzer over your underhook | weight on your shoulders"]);
S("halfg.bottom.kimura-grip", "halfg.bottom", "Half guard: kimura trap", "you", 0,
  "Their arm is wrapped by your figure-four on the far side, their wrist is drawn to your hip, your head is under their chin and your legs still trap one leg. The trapped arm is bent at the elbow.",
  "Use the kimura as a threat: finish, sweep through the arm or take the back.",
  "isolate fulcrum angle head-position", ["figure-four on their arm | head tight | legs holding leg", "arm trapped | free arm posting on the mat"]);

T("halfg.bottom.flattened", "pass-side", "Free the leg and pass to side control", 4, X.sideFlat, "Their shoulder pressure rises and the knee steps over your thigh.", "frame-crossface hip-escape-underhook knee-shield-frame");
T("halfg.bottom.flattened", "kesa-turn", "Pivot to scarf hold", 1, X.kesaBottom, "They clamp the crossface arm and walk the hips to your side.", "frame-crossface hip-escape-underhook roll-to-turtle");
T("halfg.bottom.flattened", "knee-slice", "Knee slice through", 2, X.sideFlat, "Their hips turn toward your toes and a knee presses on your shin.", "knee-shield-frame hip-escape-underhook recover-closed");

O("halfg.bottom.underhook", "underhook-sweep", "Underhook sweep (dogfight up)", "sweep",
  "From the underhook, come up to your knee and take them over their near leg; the trapped leg is your lever.",
  "Pummel the underhook deep, head on their ribs | Come up onto the elbow, then the knee | Drive your head forward and to their far hip | Take them to the mat and settle on top",
  "They sprawl and crossface, leaving you flat; they hook your head into a front headlock.",
  "underhook deep | head under their armpit | space for the hips", "head-position underhook kuzushi hip-mobility",
  [["halfg.top.flattened-out", 3, "s", "Is driven over the trapped leg"], ["halfg.bottom.dogfight", 3, "p", "Fights to the knees with an underhook"], ["halfg.bottom.flattened", 2, "x", "Sprawls and takes the crossface"], [X.fhBottom, 1, "c", "Snaps your head down as you come up"]],
  { g: "t.halfg-underhook" });
O("halfg.bottom.underhook", "back-take", "Back take from half guard", "back-take",
  "If they sprawl to flatten you, use the underhook to climb behind them.",
  "Hip out so your back is toward their hip | Pull your underhook arm to their far shoulder (a seatbelt) | Slide your legs to their back | Insert the hooks or ride",
  "Turning away without the underhook deep leaves you in turtle with their weight on you.",
  "deep underhook | their weight forward", "angle underhook chain",
  [[X.backSeatbelt, 3, "s", "Cannot follow your hips"], [X.backHooks, 1, "s", "Is pulled to hooks"], [X.turtleBottom, 3, "p", "You are turtled, hips on top"], ["halfg.bottom.flattened", 2, "x", "Presses you flat before you turn"]],
  { g: "t.halfg-back-take" });
O("halfg.bottom.underhook", "darce", "D'arce from half guard", "submission",
  "When they push your head down to defend the underhook, their arm may come across your neck; thread the arm and finish.",
  "Hold the underhook, feed their near arm over your head | Reach under the armpit and clasp hands | Walk your hips toward the arm side | Squeeze the elbows together, hips off the mat",
  "Without space the head gets trapped under their chest; also a lost grip drops you to a flat back.",
  "their head low | their arm within reach", "isolate head-position fulcrum",
  [["halfg.bottom.tap-darce", 3, "s", "Is choked before sprawling"], ["halfg.bottom.flattened", 3, "x", "Sprawls and flattens the hips"], ["halfg.bottom.dogfight", 1, "p", "Pulls the head out"]],
  { g: "t.halfg-darce" });
O("halfg.bottom.underhook", "kimura-trap", "Figure-four the far arm", "submission",
  "Their arm posted on your back during the underhook battle is a kimura grip target.",
  "Control the wrist with the free hand | Underhook arm goes over their wrist, grab your own wrist | Sit toward them, chest turned | Hold and move on from the kimura position",
  "Letting go of the underhook to chase the wrist drops you flat.",
  "their arm on your back or chest", "isolate fulcrum angle",
  [["halfg.bottom.kimura-grip", 3, "s", "Cannot pull the arm out in time"], ["halfg.bottom.flattened", 3, "x", "Pulls the arm and crossfaces"]],
  { g: "t.halfg-kimura" });
O("halfg.bottom.underhook", "knee-shield", "Establish the knee shield", "retention",
  "When the crossface comes, convert the knee line to a shield frame so they cannot flatten you.",
  "Slide the top knee between your chest and theirs | Place the shin across their hip or stomach | Hold the underhook | Keep your hips turned onto your side",
  "A weak shield gets pushed through, leaving you flat.",
  "a gap between you", "frames inside-space",
  [["halfg.kneeshield.bottom.framed", 4, "s", "Cannot cross your shin"], ["halfg.bottom.flattened", 2, "x", "Crosses the shield with their chest"]],
  { g: "t.halfg-knee-shield" });
O("halfg.bottom.underhook", "dive-deep", "Dive to deep half", "transition",
  "If they flatten their hips and you're getting crushed, dive under for deep half.",
  "Release your head from their chest and drop it to the mat under their trapped thigh | Hug the leg you are trapping | Slide your hips under their hips | Keep your arm around the thigh",
  "A bad dive leaves your head pinned by their hips and your neck exposed.",
  "their leg trapped | they are upright", "inside-space hip-mobility",
  [["halfg.deep.bottom.entered", 3, "s", "Cannot stop your hips from going under"], ["halfg.deep.bottom.pinned", 3, "x", "Sprawls with their weight on your head"]],
  { g: "t.halfg-deep" });
O("halfg.bottom.underhook", "recover-closed", "Recover closed guard", "retention",
  "A safe exit: bring the legs back around the waist.",
  "Push on their hip and hip out | Free the trapped leg's knee | Re-lock the ankles",
  "They kick into the pass during the leg recovery.",
  "their knee not past your knee line", "hip-mobility frames",
  [["closed.bottom.they-postured", 3, "s", "Postures as you recover"], ["halfg.bottom.flattened", 3, "x", "Takes the crossface as you turn"]],
  { g: "t.halfg-recover" });
B("halfg.bottom.underhook", "head-outside", "Underhook with your head on the outside", "dang",
  "Head outside their armpit exposes the neck to a guillotine or front headlock and an easy crossface.",
  "Keep your head tight under their armpit or chin.");
B("halfg.bottom.underhook", "heel-hook-half", "Heel hook from half guard", "ill",
  "Heel hooks are banned in IBJJF white-belt rules (graph: illegal IBJJF white and submission-only; legal ADCC) and the entry from half guard gives you no control of the leg.",
  "Compete under ADCC rules and learn entanglements first.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });
B("halfg.bottom.underhook", "kimura-no-head", "Chase the kimura while losing the underhook", "low",
  "If you let go to chase the wrist you give up the structure that keeps you from being flattened.",
  "Keep the head position and the underhook until the wrist is under your control.");

O("halfg.bottom.flattened", "frame-crossface", "Frame under the crossface", "frame",
  "Take the pressure off your neck and make space.",
  "Place the near forearm across their jaw/shoulder, not the face | Hold the other hand on their hip | Turn your chin to your shoulder | Turn the hips toward them on the shrimp",
  "Pushing on the face is a gouge risk; and a weak frame gets crushed.",
  "their crossface arm not yet locked", "frames pressure hip-mobility",
  [["halfg.bottom.flattened", 3, "p", "Keeps pushing; you hold the frame"], ["halfg.bottom.underhook", 2, "s", "Allows the underhook as the weight shifts"], [X.sideFlat, 3, "x", "Pins your frame and passes"]]);
O("halfg.bottom.flattened", "hip-escape-underhook", "Shrimp to your side and re-underhook", "escape",
  "Get your hips on their side to retake the underhook and the inside knee line.",
  "Bridge slightly and turn onto your side | Shrimp your hips out | Pummel the underhook under their armpit | Bring the head tight to their chest",
  "A slow shrimp gives them the knee slice.",
  "a gap between your hip and theirs", "hip-mobility underhook frames",
  [["halfg.bottom.underhook", 3, "s", "Loses the crossface"], ["halfg.bottom.dogfight", 1, "p", "Allows you to come up"], [X.sideFlat, 3, "x", "Passes during your turn"]]);
O("halfg.bottom.flattened", "knee-shield-frame", "Insert the knee shield", "retention",
  "A shield frame stops the pass while you work the underhook.",
  "Turn to your side and bring the top knee between you | Place the shin across their body | Underhook or frame on the neck | Keep your hips off the mat",
  "If the knee is pinned flat they smash through to the pass.",
  "a slight gap at the hip", "frames inside-space",
  [["halfg.kneeshield.bottom.framed", 3, "s", "Cannot cross your shin"], ["halfg.kneeshield.bottom.crushed", 3, "x", "Smashes the knee flat"]],
  { g: "t.halfg-knee-shield" });
O("halfg.bottom.flattened", "roll-to-turtle", "Turn away to turtle", "escape",
  "Sometimes a bad half guard is better abandoned: give up the position but not the pass.",
  "Bridge toward the crossface side | Turn onto your knees and tuck the elbows | Pull your trapped leg out | Come up on the hands and knees",
  "Their hooks come in during the turn.",
  "your leg free", "hip-mobility posture-base",
  [[X.turtleBottom, 3, "s", "Cannot hold the turn"], [X.backBottom, 2, "c", "Follows to the back"], [X.sideFlat, 2, "x", "Flattens you again"]]);
O("halfg.bottom.flattened", "recover-closed", "Recover closed guard", "retention",
  "Re-close the guard to save the position when they are not yet past your knee line.",
  "Frame on the hip and shrimp away | Draw the knee through | Lock the ankles high",
  "They pass past the knee line as you move.",
  "their knee still inside", "frames hip-mobility",
  [["closed.bottom.they-postured", 2, "s", "Is pulled into the guard"], [X.sideFlat, 3, "x", "Passes in the gap"]],
  { g: "t.halfg-recover" });
B("halfg.bottom.flattened", "bridge-hard", "Bridge into them with straight legs", "low",
  "A bridge with the trapped leg stuck just lifts them; they have the angle and pressure stays on your neck.",
  "Turn on your side before you bridge.");
B("halfg.bottom.flattened", "triangle-flat", "Triangle from flat half guard", "miss",
  "Your legs are trapped on one side; there is no free leg to cross the neck.",
  "Recover the underhook or a shield.");
O("halfg.bottom.flattened", "buggy", "Throw the legs over: buggy choke", "submission",
  "From a flattened half guard their head and near arm are often low; instead of only fighting the crossface, turn onto your side and wrap the head and arm with your legs. It is the learner's own half-guard attack.",
  "Turn onto your side and free the trapped leg enough to bring the near knee to your chest | Shoot that arm under your knee in an uppercut | Wrap the top leg over their head and near arm | Clasp under your knee and crunch onto your outside hip",
  "If their head is high or the trapped leg is still pinned, the legs close on nothing and you give up the half guard.",
  "their head low and near arm across your chest | the trapped leg can come free",
  "isolate angle chain",
  [[X.sideBuggy, 3, "s", "keeps their head low into your legs"], ["halfg.bottom.flattened", 3, "x", "postures and pulls the head and arm out"], [X.sideFlat, 2, "c", "steps over your legs as they open"]],
  { g: "s.buggy" });
B("halfg.bottom.flattened", "heel-hook-flat", "Heel hook on the passer's trapped leg", "ill",
  "Illegal at IBJJF white-belt level (graph), and you have no entanglement; you only risk your own knee.",
  "Compete under ADCC rules and learn entanglement first.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

// dogfight
O("halfg.bottom.dogfight", "come-up-to-feet", "Come up to your feet with the underhook", "escape",
  "The dogfight is a wrestling scramble: the person who stands first with the head inside and the underhook wins.",
  "Hold the underhook and head position | Step up on the inside foot | Drive the shoulder into their ribs | Stand and clear the hips",
  "Standing with your head down gives them a guillotine.",
  "underhook deep | head not in their grasp", "underhook head-position chain",
  [[X.stand, 3, "s", "Is cleared from your hips"], [X.fhBottom, 2, "c", "Gets your head and arm"], ["halfg.bottom.flattened", 2, "x", "Sprawls on your back"]]);
O("halfg.bottom.dogfight", "take-the-back", "Circle behind to the back", "back-take",
  "If they sprawl, step behind and seatbelt.",
  "Pull the underhook arm up to their armpit | Slide your head to their back | Hook an inside leg | Finish with a seatbelt",
  "They wheel to face you and underhook again.",
  "your head outside", "angle chain",
  [[X.backSeatbelt, 3, "s", "Is led away from your hips"], [X.turtleTop, 2, "p", "Turtles and you ride"], ["halfg.bottom.flattened", 2, "x", "Slides back and crossfaces"]]);
O("halfg.bottom.dogfight", "sweep-over", "Sweep over the trapped leg", "sweep",
  "Finish the underhook sweep by driving across their base.",
  "Underhook arm deep, chest to the mat | Push their near leg back with your head | Take their trapped knee away | Settle in top half",
  "They may base on the free leg and you get crossfaced.",
  "their base narrow", "kuzushi underhook",
  [["halfg.top.flattened-out", 3, "s", "Is taken to the mat"], ["halfg.bottom.flattened", 2, "x", "Bases wide and flattens you"]],
  { g: "t.halfg-underhook" });
B("halfg.bottom.dogfight", "head-down-stand", "Stand up with your head down", "dang",
  "Standing with your head below their chest gives them a guillotine or a front headlock.",
  "Keep your head tight to their ribs and eyes up.");
B("halfg.bottom.dogfight", "give-up-underhook", "Let go of the underhook to push", "low",
  "Without the underhook you lose the dogfight and they take the crossface.",
  "Keep the underhook.");

// kimura grip
O("halfg.bottom.kimura-grip", "finish-kimura", "Finish the kimura", "submission",
  "The figure-four is the finish: turn the shoulder and hip toward the chest.",
  "Hold the wrist behind their back | Sit up toward them, using your hip | Turn your shoulders in the direction of the arm | Lift the hand toward their head",
  "A late finish lets them roll out and pass.",
  "their elbow bent | your head tight", "fulcrum isolate angle",
  [["halfg.bottom.tap-kimura", 3, "s", "Cannot straighten out"], ["halfg.bottom.underhook", 2, "p", "Rolls and pulls the arm out"], ["halfg.bottom.flattened", 2, "x", "Pulls the arm free and crossfaces"]],
  { g: "s.kimura" });
O("halfg.bottom.kimura-grip", "kimura-sweep", "Sweep with the kimura grip", "sweep",
  "Roll them over the arm; if they resist the submission, sweep.",
  "Pull the arm to your chest | Drive your hips into them | Step your outside leg over | Come on top",
  "They post and sprawl; you end up flat.",
  "kimura grip secure", "kuzushi fulcrum",
  [["halfg.top.flattened-out", 3, "s", "Posts a hand but rolls over"], ["halfg.bottom.flattened", 2, "x", "Sprawls out of it"]]);
O("halfg.bottom.kimura-grip", "kimura-back", "Back take off the kimura", "back-take",
  "Use the trapped arm to climb behind.",
  "Hold the kimura grip, hip out | Lift the arm and slide behind | Change to a seatbelt | Insert hooks",
  "Slip off the arm and be pinned.",
  "kimura grip secure", "angle chain",
  [[X.backSeatbelt, 3, "s", "Is turned to their back"], [X.turtleBottom, 2, "x", "Slips out to turtle on top of you"]],
  { g: "t.halfg-back-take" });
B("halfg.bottom.kimura-grip", "crank-shoulder", "Crank the shoulder with a jerk", "dang",
  "A fast shoulder crank can dislocate; the kimura should be applied smoothly with control.",
  "Apply slowly and release at the tap.");

TERM("halfg.bottom.tap-kimura", "halfg.bottom", "you-win", "Kimura from half guard: they tap", "Their arm is locked behind their back and the shoulder is under load: they tap.", "s.kimura");
TERM("halfg.bottom.tap-darce", "halfg.bottom", "you-win", "D'arce from half guard: they tap", "Their arm is threaded and your hands clasped; the choke finishes.", "s.darce");

// ======================================================================================================
// KNEE SHIELD HALF
// ======================================================================================================
S("halfg.kneeshield.bottom.framed", "halfg.kneeshield.bottom", "Knee shield: framed", "you", 0,
  "You are on your side, your top knee shield across their hip or belt, the other leg hooking their trapped leg. Your near arm is framing at their neck or biceps and your far arm is looking for an underhook.",
  "Keep the shield between your hips; use the frame to get the underhook or stand up.",
  "frames inside-space distance underhook", ["knee shield across their hip | frame on neck or bicep | one leg trapped", "hands pushing your shield | head high"]);
S("halfg.kneeshield.bottom.crushed", "halfg.kneeshield.bottom", "Knee shield: crushed", "them", 2,
  "They have flattened the shield: your knee is bent against your chest and their chest is on top of your shin. They hold a crossface or have your far arm.",
  "Un-pin the knee by turning your hips; do not push on a heavy chest with your arms.",
  "frames hip-mobility pressure underhook", ["shield pinned | arms collapsed", "chest on shield | crossface | hips low"]);
S("halfg.kneeshield.bottom.underhook-shield", "halfg.kneeshield.bottom", "Knee shield with an underhook", "you", 0,
  "You have a deep underhook, your shield is across their hip and your head is tight to their chest. You can come up or take their back.",
  "Convert the structure to a stand-up or a sweep before they flatten you.",
  "underhook frames head-position chain", ["underhook | shield | head tight", "weight forward | one hand posting"]);
T("halfg.kneeshield.bottom.crushed", "pass", "Pass to side control", 3, X.sideFlat, "They push through the knee and swing the hips toward your legs.", "turn-hips-recover underhook-fight roll-turtle-ks");
T("halfg.kneeshield.bottom.crushed", "kesa", "Scarf hold", 1, X.kesaBottom, "They hug the head and arm and slide toward the shoulder.", "turn-hips-recover roll-turtle-ks");

O("halfg.kneeshield.bottom.framed", "get-underhook", "Fight for the underhook", "grip",
  "The shield gives space to pummel an underhook.",
  "Frame on the neck with the near hand | Slide the far arm under their arm | Hip out and bring your head close | Hold the underhook",
  "Pushing on the neck without hip movement leaves you in the same place.",
  "a gap at the shoulders", "underhook frames inside-space",
  [["halfg.kneeshield.bottom.underhook-shield", 3, "s", "Cannot stop the underhook"], ["halfg.kneeshield.bottom.crushed", 2, "x", "Crushes the shield as you reach"], ["halfg.kneeshield.bottom.framed", 2, "p", "Defends the arm"]]);
O("halfg.kneeshield.bottom.framed", "to-open-guard", "Knee shield to open guard", "transition",
  "When they are heavy on your trapped leg, release it and move to open guard.",
  "Free the bottom leg with a shrimp | Place both feet on their hips | Sit up | Re-engage with grips",
  "They step through during the leg exchange.",
  "their weight not past your knee", "distance frames",
  [["open.bottom.seated", 3, "s", "Cannot pass in time"], [X.sideFlat, 2, "c", "Passes through the leg transition"], ["halfg.kneeshield.bottom.crushed", 1, "x", "Smashes the shield"]],
  { g: "t.kneeshield-to-dlr" });
O("halfg.kneeshield.bottom.framed", "old-school", "Old school sweep", "sweep",
  "From the shield you can reach their far ankle and off-balance them over the trapped leg (details vary by instructor).",
  "Hold the underhook, hip out | Reach with the free hand to the far ankle | Drive your head forward | Extend your hips and come up",
  "They sprawl and crossface you.",
  "their weight forward | far foot light", "kuzushi underhook angle",
  [["halfg.top.flattened-out", 2, "s", "Is swept over the leg"], ["halfg.bottom.flattened", 3, "x", "Sprawls and flattens you"]]);
O("halfg.kneeshield.bottom.framed", "technical-stand-up", "Technical stand-up", "sweep",
  "Using the shield to get your hips up, stand and disengage.",
  "Frame on the hip and posture hand | Free the leg and post the foot | Stand with the other foot | Face them in a stance",
  "They grab your leg or head as you rise.",
  "space on one side", "hip-mobility distance",
  [[X.stand, 3, "s", "Cannot hold you down"], [X.fhBottom, 2, "c", "Snaps your head"], ["halfg.bottom.flattened", 1, "x", "Presses you back down"]]);
B("halfg.kneeshield.bottom.framed", "push-with-arms", "Push their chest with straight arms", "low",
  "Straight arms collapse under their weight and there's no structure.",
  "Use the shield and the hips, not the arms.");
B("halfg.kneeshield.bottom.framed", "shield-on-face", "Put the shin across their face", "dang",
  "A shin on the face or throat is a foul risk and an injury risk, and it gives them an easy grip on the leg.",
  "Place the shin on the hip or belly.");

O("halfg.kneeshield.bottom.crushed", "turn-hips-recover", "Turn your hips and re-insert the shield", "escape",
  "The key is hip movement, not strength.",
  "Bridge on the shoulder side | Turn your hips out | Re-insert the knee on the hip | Frame again",
  "They follow with the crossface.",
  "your hips off the mat", "hip-mobility frames",
  [["halfg.kneeshield.bottom.framed", 3, "s", "Cannot hold the shield flat"], [X.sideFlat, 3, "x", "Passes over the knee"]]);
O("halfg.kneeshield.bottom.crushed", "underhook-fight", "Dig for an underhook", "escape",
  "A tight underhook lifts their weight off your chest.",
  "Turn to your side and slide the arm under their armpit | Hip out | Bring your head to their chest",
  "Burying your arm without hips lets them pin it.",
  "an arm free", "underhook hip-mobility",
  [["halfg.bottom.underhook", 3, "s", "Cannot stop the underhook"], [X.sideFlat, 3, "x", "Controls the arm and passes"]]);
O("halfg.kneeshield.bottom.crushed", "roll-turtle-ks", "Turn away to turtle", "escape",
  "A last resort to avoid the side control.",
  "Turn to the side of your leg | Move onto the knees | Tuck elbows",
  "They get your back.",
  "space on one side", "hip-mobility posture-base",
  [[X.turtleBottom, 3, "s", "Cannot stop the turn"], [X.backBottom, 2, "c", "Follows to the back"]]);
B("halfg.kneeshield.bottom.crushed", "push-straight-arm", "Push on their chest with straight arms", "low",
  "A straight arm cannot move body weight.",
  "Turn your hips first.");
B("halfg.kneeshield.bottom.crushed", "grab-ankle-lock", "Reach for their foot to attack the ankle", "ill",
  "Straight ankle locks are illegal in IBJJF white and you have no control.",
  "Compete under ADCC or open mat rules after learning entanglements.", { g: "s.straight-ankle", leg: LEG.ankle });

O("halfg.kneeshield.bottom.underhook-shield", "tsu", "Technical stand-up to wrestle up", "sweep",
  "The underhook and the shield let you stand.",
  "Post the free hand | Bring the foot to the mat | Stand while pushing the shield off | Face them",
  "A late head position gives them the front headlock.",
  "underhook | shield", "underhook hip-mobility",
  [[X.stand, 3, "s", "Cannot hold the hips"], [X.fhBottom, 2, "c", "Snaps down your head"], ["halfg.kneeshield.bottom.crushed", 1, "x", "Crushes you down"]]);
O("halfg.kneeshield.bottom.underhook-shield", "dogfight-up", "Come up to the dogfight", "transition",
  "Use the underhook to start the scramble.",
  "Drive your head into their ribs | Come up to the elbow then the knee | Keep the underhook",
  "They sprawl and crossface you.",
  "underhook", "underhook head-position",
  [["halfg.bottom.dogfight", 3, "s", "Cannot stop the rise"], ["halfg.bottom.flattened", 2, "x", "Sprawls and flattens you"]]);
O("halfg.kneeshield.bottom.underhook-shield", "shield-back", "Back take from the shield", "back-take",
  "Climb behind the trapped leg.",
  "Hip out with the underhook | Pull the arm to their far shoulder | Slide behind",
  "They fall onto your back and pin you.",
  "underhook | their weight forward", "angle chain",
  [[X.backSeatbelt, 2, "s", "Cannot turn"], [X.turtleBottom, 3, "p", "Is turtled while you hold the underhook"], ["halfg.bottom.flattened", 2, "x", "Flattens you"]],
  { g: "t.halfg-back-take" });
B("halfg.kneeshield.bottom.underhook-shield", "head-outside", "Keep your head on the outside", "dang",
  "Head outside exposes your neck to a guillotine.",
  "Keep your head tight under their chin.");

// ======================================================================================================
// DEEP HALF
// ======================================================================================================
S("halfg.deep.bottom.entered", "halfg.deep.bottom", "Deep half: you are under", "you", 1,
  "You are under their hips with your head beside their trapped thigh, arm hugging the knee and your legs still locked around it. Their weight leans forward on the free leg.",
  "Take away their post: lift the trapped leg and take their base.",
  "inside-space kuzushi fulcrum hip-mobility", ["arm hugging their thigh | legs around the leg | head under hips", "free leg posted | hands on the mat"]);
S("halfg.deep.bottom.pinned", "halfg.deep.bottom", "Deep half: you are pinned under", "them", 2,
  "They sprawled with their hips on your head and a hand on your hip. You are pinned with the neck bent. Your head is stuck and your arm is trapped.",
  "Do not stay: free the head and recover with a hip escape.",
  "hip-mobility frames pressure", ["head pinned | arm hugging thigh", "sprawled hips | hand on your hip"]);
T("halfg.deep.bottom.pinned", "pull-out", "Pull the leg out and settle", 3, X.sideFlat, "They step the trapped leg back and walk toward your head.", "escape-out-the-front roll-out-back");
T("halfg.deep.bottom.pinned", "kesa", "Hug the head to scarf hold", 1, X.kesaBottom, "They hug your head and shift to your side.", "escape-out-the-front roll-out-back");

O("halfg.deep.bottom.entered", "deep-sweep", "Deep half sweep (waiter)", "sweep",
  "Lift the trapped thigh and drive forward so their base collapses.",
  "Hug the thigh and shift your head to the far side | Lift with the hips and shoulder | Come up to your knees outside the leg | Settle in top half",
  "They post wide and sit on you; your head is pinned.",
  "their post leg narrow | your arm tight on the thigh", "kuzushi fulcrum hip-mobility",
  [["halfg.top.flattened-out", 3, "s", "Is lifted off the base"], ["halfg.deep.bottom.pinned", 3, "x", "Sprawls and pins your head"]],
  { g: "t.deep-sweep" });
O("halfg.deep.bottom.entered", "backdoor", "Exit the back door to their back", "back-take",
  "Slide out behind them while they are bent forward.",
  "Hold the thigh and hip out | Slide your head behind their hips | Release the leg and grab a seatbelt or hip | Take the back",
  "They turn into you and flatten you.",
  "their hips forward | your head free", "angle chain",
  [[X.backSeatbelt, 2, "s", "Cannot turn"], [X.turtleBottom, 3, "p", "Is in turtle under"], ["halfg.deep.bottom.pinned", 2, "x", "Sits back on your head"]]);
O("halfg.deep.bottom.entered", "out-to-closed", "Come back out to guard", "retention",
  "If the sweep is not there, exit the leg to recover guard.",
  "Release the thigh | Shrimp out | Frame on the hip | Bring the legs around",
  "They pass during the exit.",
  "space", "hip-mobility frames",
  [["halfg.bottom.flattened", 3, "p", "Presses you flat in half guard"], ["open.bottom.seated", 1, "s", "Cannot pass in the gap"], [X.sideFlat, 2, "x", "Steps through"]]);
B("halfg.deep.bottom.entered", "dive-no-leg", "Dive to deep half without trapping the leg", "miss",
  "Without the leg trapped there is nothing to hold; you end up under them with your head exposed.",
  "Trap the leg with the underhook first.");
B("halfg.deep.bottom.entered", "head-outside", "Keep your head outside the leg", "dang",
  "A head outside the thigh gets your neck in guillotine and front headlock range.",
  "Keep the head tight to the thigh.");
B("halfg.deep.bottom.entered", "heel-hook-deep", "Heel hook from deep half", "ill",
  "Heel hooks are banned in IBJJF white and the entry is only an entanglement from ashi or saddle.",
  "Compete under ADCC rules and learn entanglement first.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

O("halfg.deep.bottom.pinned", "escape-out-the-front", "Shrimp out and recover half guard", "escape",
  "A pinned head needs hips first: shrimp to take weight off your neck.",
  "Release the thigh | Frame on the hip | Shrimp your hips out | Pull the head out",
  "They follow with the crossface.",
  "a gap", "hip-mobility frames",
  [["halfg.bottom.flattened", 3, "p", "Presses you flat again"], ["halfg.bottom.underhook", 1, "s", "Cannot stop the recovery"], [X.sideFlat, 2, "x", "Passes"]]);
O("halfg.deep.bottom.pinned", "roll-out-back", "Roll out the back", "escape",
  "Keep your arm on the thigh, roll under the hips.",
  "Hug the thigh | Roll under the hips | Come up to the knees | Face them or turtle",
  "They sit on your back.",
  "space under the hips", "hip-mobility chain",
  [[X.turtleBottom, 2, "p", "Rides over your back"], [X.backSeatbelt, 2, "c", "Takes the back"], ["halfg.deep.bottom.entered", 2, "s", "Cannot stop the roll"]]);
B("halfg.deep.bottom.pinned", "stay-and-push", "Push on their legs from under them", "low",
  "Straight arms from under a sprawl cannot move them and your neck takes the pressure.",
  "Shrimp the hips first.");
B("halfg.deep.bottom.pinned", "kick-and-pull", "Pull their leg with your arms", "dang",
  "A hard pull on the trapped knee may hurt your partner's knee.",
  "Control the hip and not the leg.");

// ======================================================================================================
// HALF GUARD, top
// ======================================================================================================
S("halfg.top.crossface-underhook", "halfg.top", "Top half: crossface and underhook", "you", 0,
  "You have a crossface across their jaw and an underhook on the far arm, your chest heavy and your head beside theirs. Your hips are low and one of your legs is trapped between theirs.",
  "Keep the head and underhook control, free the trapped leg and go to a pin.",
  "head-position pressure underhook knee-line", ["crossface | far-side underhook | chest heavy", "knees pinching your leg | arm framing"]);
S("halfg.top.flattened-out", "halfg.top", "Top half: they are flattened out", "you", 0,
  "Their shoulders are flat on the mat with no underhook and no shield, your chest on theirs. Their hips are straightened and you have a clear path to cut your knee through.",
  "Convert flat to a pin: free the leg, or slice.",
  "pressure knee-line head-position alignment", ["crossface | chest heavy | knee line pressing", "knees on your leg | hands pushing your hip"]);
S("halfg.top.underhooked", "halfg.top", "Top half: they have the underhook", "them", 2,
  "They are on their side with the underhook on your far arm, head tight in your chest and about to come up. Your weight is on their back and they are working for the dogfight, a back take or a sweep.",
  "Flatten them before they come up: whizzer, sprawl, crossface.",
  "underhook head-position pressure alignment", ["whizzer on their underhook | hips low", "underhook | head under your chin | legs holding yours"]);
S("halfg.top.vs-knee-shield", "halfg.top", "Top half: against the knee shield", "contested", 1,
  "They are on their side with the shield across your hip and a frame at your neck. Your hips are away and the pass needs the shield smashed.",
  "Beat the shield with your hips and the crossface, not by pushing on it.",
  "frames pressure knee-line distance", ["head control | hands on the mat", "knee shield | frame on your neck | underhook seeking"]);
S("halfg.top.vs-deep-half", "halfg.top", "Top half: they dive deep", "them", 2,
  "They have dropped under your hips with their head near your thigh, hugging your trapped leg. Your hips are over their head; you are about to be lifted or backed into.",
  "Sprawl your hips back and pull the leg out before you are swept.",
  "weight-distribution hip-mobility pressure", ["hips low | free leg posted", "head under your thigh | arm on the leg"]);
T("halfg.top.crossface-underhook", "deep-half", "They dive to deep half", 3, "halfg.top.vs-deep-half", "Their head drops under your hip and their arm wraps your thigh", "free-the-leg knee-slice darce-top");
T("halfg.top.underhooked", "come-up", "Come up to the dogfight", 3, "halfg.top.underhooked", "Their head drives into your ribs and they pull their hips toward you.", "whizzer-sprawl crossface-flatten step-to-back");
T("halfg.top.underhooked", "back-take", "Take your back", 2, X.backBottom, "They pull their underhook up to your shoulder and start to turn behind.", "whizzer-sprawl crossface-flatten");
T("halfg.top.underhooked", "darce", "D'arce your arm", 1, "halfg.top.tapped-darce", "Their free arm threads under your armpit and your head is pushed down.", "whizzer-sprawl crossface-flatten");
T("halfg.top.vs-deep-half", "sweep", "Waiter sweep", 3, "halfg.bottom.flattened", "They lift your thigh and drive their head toward your far hip.", "sprawl-and-pull-leg crossface-the-hip");
T("halfg.top.vs-deep-half", "back", "Back door", 2, X.backBottom, "They slide their head out behind your hips and look for a seatbelt.", "sprawl-and-pull-leg crossface-the-hip");

O("halfg.top.crossface-underhook", "free-the-leg", "Free the leg and pass to side control", "pass",
  "With head and underhook control, the trapped leg is the only barrier.",
  "Pin their far hip with the underhook arm | Turn your knee out and slide the trapped leg out | Land your knee over the thigh | Settle in side control",
  "They recapture the leg or hook the shield.",
  "head control | underhook | weight forward", "pressure head-position knee-line",
  [[X.sideTop, 4, "s", "Cannot hold the leg"], ["halfg.top.vs-knee-shield", 2, "x", "Inserts the shield"], ["halfg.top.underhooked", 2, "c", "Takes the underhook as you move"]],
  { g: "t.halfg-top-crossface" });
O("halfg.top.crossface-underhook", "knee-slice", "Knee slice position", "transition",
  "A knee slice with head control is the standard passing line.",
  "Pin the far hip with your underhook | Pull the trapped leg's knee line over | Slide the knee across their thigh | Move to the slice position",
  "A slow slice lets them catch your knee in a shield.",
  "crossface | their hips low", "knee-line pressure",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot stop the cut"], ["halfg.top.vs-knee-shield", 2, "x", "Catches the knee"], ["halfg.top.underhooked", 1, "c", "Underhooks as the knee goes"]],
  { g: "t.halfg-top-slice" });
O("halfg.top.crossface-underhook", "darce-top", "D'arce from top half", "submission",
  "When they try to bridge or push your head, thread the arm and choke.",
  "Pass your underhook arm under their neck | Clasp your hands | Sprawl your hips | Squeeze the elbows",
  "Losing the head control gives them the dogfight.",
  "their head turned toward you | their arm out", "head-position isolate fulcrum",
  [["halfg.top.tap-darce", 2, "s", "Is choked"], ["halfg.top.underhooked", 3, "x", "Pulls the arm free"]],
  { g: "t.halfg-top-darce" });
O("halfg.top.crossface-underhook", "kob-step", "Step to knee on belly", "transition",
  "If they turn into you, step a knee to their belly.",
  "Pin the hip, lift the trapped leg out | Slide your knee to their belly | Hold the far hip | Post your other foot",
  "They catch the knee and recover guard.",
  "their torso turned up", "pressure alignment",
  [[X.kobTop, 2, "s", "Is pinned"], ["halfg.top.vs-knee-shield", 3, "x", "Catches the knee with a shield"]]);
B("halfg.top.crossface-underhook", "crank-face", "Crank their face and neck with the crossface", "ill",
  "A crossface is a pressure on the shoulder/jaw; yanking the head to crank the neck is not a legal submission and risks injury (graph: chin strap crank illegal in all rulesets).",
  "Use the crossface to turn the head only.", { g: "s.chin-strap-crank", leg: LEG.never });
B("halfg.top.crossface-underhook", "pass-without-crossface", "Pass with your head up and no crossface", "miss",
  "Without head control they re-guard or get a shield.",
  "Win the head first.");
B("halfg.top.crossface-underhook", "heel-hook-top", "Heel hook from top half", "ill",
  "Heel hooks are banned in IBJJF white-belt rules; top half has no entanglement anyway.",
  "Learn entanglement positions first.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

O("halfg.top.flattened-out", "slice-through", "Knee slice", "pass",
  "With them flat, the knee slice clears the leg.",
  "Pin the far hip with the underhook | Pull the knee over their thigh | Slide your hips | Land in the slice position",
  "A late slice lets them shield.",
  "their shoulders flat", "knee-line pressure",
  [["pass.kneeslice.top.cutting", 4, "s", "Cannot catch the knee"], ["halfg.top.vs-knee-shield", 2, "x", "Catches the shield"]],
  { g: "t.halfg-top-slice" });
O("halfg.top.flattened-out", "free-and-pass", "Free the leg to side control", "pass",
  "With the crossface and underhook already on, the trapped leg is the only barrier: freeing it settles a pin instead of a scramble.",
  "Crossface and underhook | Pin their far hip | Turn your knee out and slide the trapped leg free | Step to the side and settle",
  "If their knee comes inside yours, they recover half guard or the shield.",
  "their hips flat", "pressure knee-line",
  [[X.sideTop, 4, "s", "Cannot hold the leg"], ["halfg.top.vs-knee-shield", 2, "x", "Shields"]],
  { g: "t.halfg-top-crossface" });
O("halfg.top.flattened-out", "to-mount", "Free the leg and step to mount", "pass",
  "If they are flat and slow, skip the side control and take mount.",
  "Free the leg and push their knee | Slide the knee across the belly | Step the far leg over | Settle in mount",
  "They hug the leg and turn.",
  "their hips flat", "pressure alignment",
  [[X.mountTop, 2, "s", "Cannot stop the step"], [X.sideTop, 3, "p", "Settles to side"], ["halfg.top.vs-knee-shield", 2, "x", "Shields"]]);
O("halfg.top.flattened-out", "scarf-pivot", "Pivot to scarf hold", "pass",
  "Hug the head and arm and walk to their side.",
  "Hold the head and arm | Free the leg | Sit your hip to their ribs | Settle",
  "They bridge into you.",
  "head control", "pressure head-position",
  [[X.kesaTop, 3, "s", "Cannot escape the hug"], [X.sideTop, 2, "p", "Settles to side"], ["halfg.top.underhooked", 1, "c", "Underhooks and rolls"]]);
B("halfg.top.flattened-out", "rush", "Rush the pass with your weight forward on the hands", "dang",
  "Rushing with hands on the mat gives them a sweep or the back.",
  "Keep your chest heavy and hips low.");
B("halfg.top.flattened-out", "straight-ankle", "Attack the ankle", "ill",
  "Ankle locks are illegal for IBJJF white and you do not have a leg entanglement.",
  "Learn entanglement.", { g: "s.straight-ankle", leg: LEG.ankle });

O("halfg.top.underhooked", "whizzer-sprawl", "Whizzer and sprawl", "posture",
  "Take away their rise: whizzer over the underhook, hips back.",
  "Whizzer the underhook arm | Sprawl your hips back and down | Put your head on their shoulder | Settle weight",
  "They push the head and come up anyway.",
  "your arm over their arm", "pressure underhook alignment",
  [["halfg.top.flattened-out", 3, "s", "Is flattened"], ["halfg.top.underhooked", 3, "x", "Keeps the underhook"], ["halfg.bottom.dogfight", 1, "c", "Gets up despite the whizzer"]]);
O("halfg.top.underhooked", "crossface-flatten", "Crossface to flatten", "posture",
  "A crossface turns their face and takes their shoulders back.",
  "Slide the arm across their jaw | Drive your shoulder into their chin | Sprawl | Flatten",
  "They bridge away and come up.",
  "your arm free", "head-position pressure",
  [["halfg.top.crossface-underhook", 3, "s", "Is flattened"], ["halfg.top.underhooked", 3, "x", "Spins out"], ["halfg.bottom.dogfight", 1, "c", "Wins the underhook"]]);
O("halfg.top.underhooked", "step-to-back", "Step around to their back", "back-take",
  "If they come up, step over to their back.",
  "Whizzer and pull your trapped leg out | Step beside them | Seatbelt | Hook",
  "They turn in and grab your leg.",
  "their hips rotating", "angle chain",
  [[X.backHooks, 1, "s", "Is led away"], [X.backSeatbelt, 2, "s", "Turns to turtle"], ["halfg.bottom.dogfight", 2, "x", "Faces you"]]);
B("halfg.top.underhooked", "post-head", "Post your hand on their head and push", "low",
  "Pushing on the head gives them the underhook space and leaves your arm exposed to a darce.",
  "Use your shoulder.");
B("halfg.top.underhooked", "hook-ankle", "Reach for their ankle", "ill",
  "An ankle lock is illegal at IBJJF white level and you have no entanglement.",
  "Win the head first.", { g: "s.straight-ankle", leg: LEG.ankle });

O("halfg.top.vs-knee-shield", "smash-shield", "Smash the knee shield", "pass",
  "Beat the frame with your chest and hips.",
  "Crossface or head control | Walk your hips around the knee | Press your chest over the shield | Clear the leg",
  "They take the underhook.",
  "head control", "pressure knee-line frames",
  [["halfg.top.crossface-underhook", 3, "s", "Is pressed flat"], ["halfg.top.vs-knee-shield", 3, "x", "Holds the frame"], ["halfg.top.underhooked", 2, "c", "Takes the underhook"]]);
O("halfg.top.vs-knee-shield", "step-around-kesa", "Step over the shield to scarf hold", "pass",
  "Go around the shield's end.",
  "Hold the head | Step around | Clamp the arm | Settle to scarf",
  "They recover guard.",
  "their hips turned", "pressure alignment",
  [[X.kesaTop, 2, "s", "Is passed"], ["halfg.top.vs-knee-shield", 3, "x", "Recovers"], ["halfg.top.underhooked", 1, "c", "Underhooks"]]);
O("halfg.top.vs-knee-shield", "knee-cut", "Knee cut across", "pass",
  "Cut your knee across the shield.",
  "Pin the far hip | Pull the knee line over | Slide across | Settle",
  "They catch the knee.",
  "your head control", "knee-line pressure",
  [["pass.kneeslice.top.cutting", 3, "s", "Is cut"], ["halfg.top.vs-knee-shield", 3, "x", "Frames"]],
  { g: "t.halfg-top-slice" });
B("halfg.top.vs-knee-shield", "push-the-knee", "Push the knee shield with your hands", "low",
  "Pushing a frame with your hands is slow and leaves your head exposed.",
  "Use the crossface.");
B("halfg.top.vs-knee-shield", "stand-up", "Stand up out of half guard", "low",
  "With the leg trapped you cannot stand; you fall into the shield.",
  "Free the leg first.");

O("halfg.top.vs-deep-half", "sprawl-and-pull-leg", "Sprawl and pull the leg out", "escape",
  "Take the weight off the trapped leg.",
  "Sprawl your hips back and down | Hold their head with one hand | Pull the trapped leg out | Step to side",
  "They hold the leg.",
  "hips back", "weight-distribution pressure hip-mobility",
  [[X.sideTop, 2, "s", "Is passed"], ["halfg.top.flattened-out", 2, "p", "Settles to half"], ["halfg.bottom.flattened", 3, "c", "Sweeps you"]]);
O("halfg.top.vs-deep-half", "crossface-the-hip", "Crossface and hip control", "posture",
  "Take their far hip and your weight onto the shoulder.",
  "Crossface and bring your hips to their head | Hold the far hip | Push your hips down | Slide the leg",
  "Their head exits and takes the back.",
  "hips low", "pressure head-position",
  [["halfg.top.flattened-out", 2, "s", "Is flattened"], [X.backBottom, 2, "c", "Takes the back"], ["halfg.bottom.flattened", 2, "x", "Sweeps you"]]);
B("halfg.top.vs-deep-half", "pull-head", "Pull their head up by the hair or neck", "ill",
  "Pulling on the neck is dangerous and not a recognised technique.",
  "Use the hips and crossface.");
B("halfg.top.vs-deep-half", "sit-down", "Sit back on their head", "dang",
  "Sitting hard onto a head under your hips risks injuring their neck.",
  "Control hips and sprawl.");

TERM("halfg.top.tap-darce", "halfg.top", "you-win", "D'arce from top half: they tap", "Your arm is under their neck with hands clasped; the choke finishes.", "s.darce");
TERM("halfg.top.tapped-darce", "halfg.top", "you-lose", "D'arce: you tap", "Their arm is threaded under your neck; the choke finishes.", "s.darce");
