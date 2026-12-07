import { B, LEG, O, S, T, TERM, X } from "./dsl.ts";

// ======================================================================================================
// BUTTERFLY, bottom
// ======================================================================================================
S("butterfly.bottom.seated", "butterfly.bottom", "Butterfly guard: seated, hooks in", "you", 0,
  "You sit upright with both feet hooked inside their thighs, knees wide, and your hands on their biceps or a collar-less double underhook reach. Their hips are close and their weight is forward on their knees.",
  "Stay upright and close: win the underhooks, then elevate with the hooks while you lean away.",
  "underhook kuzushi inside-space head-position", ["both hooks inside thighs | hands on biceps/wrists or underhook reach", "hands on your shoulders | knees wide | weight forward"]);
S("butterfly.bottom.double-underhooks", "butterfly.bottom", "Butterfly: double underhooks", "you", 0,
  "You have both underhooks, your head is tight to their chest or on the side of their neck, and your hooks are in. Their back is rounded and their elbows are pulled together by the underhooks.",
  "Lift with the hooks as you lean back and to the side: sweep, take the back or come up.",
  "underhook kuzushi head-position chain", ["double underhooks | hooks in | head tight to their chest", "hands on your head or shoulders | trying to sprawl"]);
S("butterfly.bottom.head-low", "butterfly.bottom", "Butterfly: their head is low", "you", 1,
  "They have lowered their head to your chest line to stop the underhooks, giving you a free arm around their neck. Your hooks are in and your chin sits above their shoulder.",
  "Wrap the neck while the head is low; lean back as you lift.",
  "head-position inside-space fulcrum", ["one arm wrapped around the neck | hooks in", "head down | arms trapped or posted"]);
S("butterfly.bottom.hooks-stuffed", "butterfly.bottom", "Butterfly: your hooks are stuffed", "them", 2,
  "They sprawled and pinned your feet under their thighs, driving their hips low with a hand on your shoulder. You are leaning back with no elevating leverage and their weight starts to pass your knees.",
  "Release the hooks sideways: hip out to an open guard or half guard before the pass lands.",
  "hip-mobility frames distance underhook", ["hooks pinned | hands on shoulders", "hips low | hooks pinned | hands on your shoulders"]);
T("butterfly.bottom.hooks-stuffed", "pass-side", "Walk the hips to side control", 3, X.sideFlat, "Their hips slide away from the hook and their hands pin your shoulders.", "reguard-open hip-to-half roll-turtle");
T("butterfly.bottom.hooks-stuffed", "knee-cut-half", "Cut a knee to half guard", 2, "halfg.bottom.flattened", "Their knee lifts and moves across your thigh.", "reguard-open hip-to-half");
T("butterfly.bottom.hooks-stuffed", "back-step", "Take your back as you turn", 1, X.backBottom, "Their hand slides over your shoulder to an armpit as you turn.", "reguard-open hip-to-half");

O("butterfly.bottom.seated", "butterfly-sweep", "Butterfly (hook) sweep", "sweep",
  "The core sweep: your hook elevates them while your upper body pulls them off-balance toward the hooking side.",
  "Get the underhook on one side, head tight to their chest | Lean away and pull them over that shoulder | Lift the hook on the same side | Follow them over and come on top",
  "If they post a hand or sprawl the hook, you are flat on your back and passed.",
  "underhook | close hips | hooks in", "kuzushi underhook fulcrum",
  [[X.sideTop, 3, "s", "Is lifted and rolled over the hook"], ["halfg.top.flattened-out", 2, "p", "Lands in your half guard as you come up"], ["butterfly.bottom.hooks-stuffed", 3, "x", "Sprawls and pins the hooks"]],
  { g: "t.butterfly-sweep-top" });
O("butterfly.bottom.seated", "underhooks", "Win double underhooks", "grip",
  "Underhooks stop them from posturing and open the sweeps.",
  "Slide both hands inside their arms | Hip back and shoot under the armpits | Bring your head tight to their chest | Keep hooks in",
  "Reaching without a hip move lets them cross your face.",
  "their elbows loose", "underhook head-position inside-space",
  [["butterfly.bottom.double-underhooks", 3, "s", "Cannot stop both hooks"], ["butterfly.bottom.hooks-stuffed", 2, "x", "Sprawls as you reach"], ["butterfly.bottom.seated", 3, "p", "Keeps one underhook"]]);
O("butterfly.bottom.seated", "guillotine-snap", "Snap down to a guillotine", "submission",
  "When they dive their head, wrap the neck from the butterfly.",
  "Pull the head down with one hand | Wrap the neck, forearm under the chin | Clasp and sit back | Lift with the hooks and squeeze",
  "A loose wrap turns into a front headlock for them or a sprawl.",
  "their head forward | neck within reach", "head-position fulcrum inside-space",
  [["butterfly.bottom.tap-guillotine", 2, "s", "Is choked"], ["butterfly.bottom.head-low", 2, "p", "Pulls the head back; you keep the wrap"], ["butterfly.bottom.hooks-stuffed", 3, "x", "Sprawls out of it"]],
  { g: "t.butterfly-guillotine" });
O("butterfly.bottom.seated", "arm-drag-back", "Arm drag to the back", "back-take",
  "Use the open hips to drag an arm and step behind.",
  "Grab the wrist and tricep | Drag across your body | Slide behind with your hips | Seatbelt and hook",
  "They post a hand or turn into you.",
  "their weight forward | one hand posted", "angle isolate chain",
  [[X.backSeatbelt, 3, "s", "Is led past your hips"], [X.turtleTop, 2, "p", "Turns to turtle"], ["butterfly.bottom.hooks-stuffed", 2, "x", "Sprawls on your drag"]]);
O("butterfly.bottom.seated", "to-slx", "Enter single leg X", "transition",
  "If the hook on one leg is deep, elevate with the other foot and enter SLX.",
  "Put the outside foot on the hip | Grab the ankle | Slide the hips under their leg | Thread to SLX",
  "They step over and pass.",
  "their weight on one leg", "distance angle",
  [["slx.bottom.entered", 3, "s", "Cannot clear the leg"], ["butterfly.bottom.hooks-stuffed", 2, "x", "Pins the hooks"], [X.sideFlat, 1, "c", "Steps through"]]);
O("butterfly.bottom.seated", "tsu", "Technical stand-up", "sweep",
  "When they stuff the hooks, come up to your feet.",
  "Post a hand behind you | Lift the hips | Step the foot out | Stand and re-engage",
  "They catch your leg.",
  "space", "hip-mobility distance",
  [[X.stand, 3, "s", "Cannot stop the stand-up"], [X.fhBottom, 2, "c", "Snaps down your head"]]);
B("butterfly.bottom.seated", "lie-flat", "Lie flat with the hooks in", "low",
  "Lying back removes your kuzushi: there is no pull on their upper body, so the hooks only lift a dead weight.",
  "Stay upright with hips close.");
B("butterfly.bottom.seated", "legs-wide-no-grip", "Kick the hooks without upper-body control", "low",
  "Without an underhook they just sprawl the hooks and pass.",
  "Get underhooks first.");
B("butterfly.bottom.seated", "heel-hook", "Reach for a heel hook with the hook leg", "ill",
  "Heel hooks are banned at IBJJF white level (graph), and the butterfly leg is not an entanglement.",
  "Learn entanglements and ADCC rules first.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

O("butterfly.bottom.double-underhooks", "elevate-sweep", "Elevate and sweep to the side", "sweep",
  "Both underhooks with an elevating hook is the highest-percentage butterfly sweep.",
  "Pull the chest in and lean back toward one hip | Lift with the hook on the far side | Turn and follow | Settle on top",
  "A wide base and a sprawl stop the lift.",
  "both hooks | head tight", "kuzushi underhook fulcrum",
  [[X.sideTop, 3, "s", "Is lifted and falls to the side"], [X.mountTop, 1, "s", "Rolls to your back and you follow into mount"], ["butterfly.bottom.hooks-stuffed", 3, "x", "Sprawls"]],
  { g: "t.butterfly-sweep" });
O("butterfly.bottom.double-underhooks", "climb-to-back", "Climb to the back", "back-take",
  "If they sprawl, use the underhooks to climb.",
  "Lift one underhook to their armpit | Slide out to the side | Seatbelt | Hook",
  "They roll to face you and flatten you.",
  "their weight to the side", "angle chain",
  [[X.backSeatbelt, 3, "s", "Cannot turn"], [X.turtleTop, 2, "p", "Turtles"], ["butterfly.bottom.hooks-stuffed", 2, "x", "Sprawls"]]);
O("butterfly.bottom.double-underhooks", "come-up-to-feet", "Come up with the underhooks", "escape",
  "Use the underhooks to rise to a single-leg or bodylock stance.",
  "Pull yourself up with the underhooks | Plant a foot | Stand | Clinch",
  "They sprawl and you drop.",
  "head tight", "underhook chain",
  [[X.stand, 3, "s", "Cannot stop the stand"], ["butterfly.bottom.hooks-stuffed", 2, "x", "Sprawls"]]);
O("butterfly.bottom.double-underhooks", "close-guard", "Pull to closed guard", "reset",
  "If the sweep isn't there, pull them in and close.",
  "Pull the head to your chest | Cross the ankles behind their back | Squeeze",
  "They posture as you close.",
  "hooks | underhooks", "posture-base",
  [["closed.bottom.posture-broken", 2, "s", "Is pulled down"], ["closed.bottom.they-postured", 3, "p", "Postures as you close"]]);
B("butterfly.bottom.double-underhooks", "lean-forward", "Lean forward into them", "dang",
  "Leaning forward puts your head into their guillotine and removes kuzushi.",
  "Lean away as you lift.");

O("butterfly.bottom.head-low", "guillotine", "Guillotine (high elbow)", "submission",
  "A head dropped to your chest is the opening for the guillotine with a high elbow.",
  "Wrap the neck and clasp | Sit back and turn your chest | Raise the elbow and squeeze | Lift the hips",
  "A weak wrap lets them slip out and sprawl.",
  "neck wrapped | hooks in", "head-position fulcrum inside-space",
  [["butterfly.bottom.tap-guillotine", 3, "s", "Is choked"], ["butterfly.bottom.hooks-stuffed", 3, "x", "Pulls the head out and sprawls"]],
  { g: "s.guillotine-high-elbow" });
O("butterfly.bottom.head-low", "snap-and-sweep", "Roll through into a sweep", "sweep",
  "Use the head wrap to roll them over the shoulder.",
  "Keep the wrap and lean back | Lift with the near hook | Roll them over | Release the neck and settle",
  "They post the arm.",
  "neck wrapped", "kuzushi fulcrum",
  [[X.sideTop, 2, "s", "Is rolled"], ["butterfly.bottom.hooks-stuffed", 3, "x", "Sprawls"]],
  { g: "t.butterfly-sweep-top" });
B("butterfly.bottom.head-low", "choke-no-hips", "Squeeze the neck with your arms only", "low",
  "Without the hip lift the guillotine is just an arm squeeze and it is easy to defend.",
  "Lean back and lift the hips.");

O("butterfly.bottom.hooks-stuffed", "reguard-open", "Hip out to open guard", "retention",
  "Take your feet out and frame before they settle.",
  "Release the hooks | Hip out and plant a foot | Frame on their hips or shoulders | Sit up",
  "They cut through the opening.",
  "a gap", "frames hip-mobility distance",
  [["open.bottom.seated", 3, "s", "Cannot get past your frames"], [X.sideFlat, 3, "x", "Passes through the gap"]]);
O("butterfly.bottom.hooks-stuffed", "hip-to-half", "Hip out to half guard", "retention",
  "If the pass is arriving, accept half guard with the underhook.",
  "Slide the hips and trap a leg | Underhook the arm | Turn to your side",
  "They crossface you.",
  "their knee not past yours", "underhook hip-mobility",
  [["halfg.bottom.underhook", 2, "s", "Cannot stop it"], ["halfg.bottom.flattened", 3, "x", "Crossfaces you"]]);
O("butterfly.bottom.hooks-stuffed", "roll-turtle", "Turn to turtle", "escape",
  "A last resort to avoid the pin.",
  "Turn away | Come up on knees | Tuck elbows",
  "They take your back.",
  "space", "hip-mobility posture-base",
  [[X.turtleBottom, 3, "s", "Cannot catch you"], [X.backBottom, 2, "c", "Follows to the back"]]);
B("butterfly.bottom.hooks-stuffed", "kick-harder", "Kick the hooks harder", "low",
  "Their hips are on your feet; more kicking just tires you.",
  "Change the angle by turning your hips.");

TERM("butterfly.bottom.tap-guillotine", "butterfly.bottom", "you-win", "Guillotine from butterfly: they tap", "Their head is wrapped and your hips lift: they tap.", "s.guillotine");

// ======================================================================================================
// BUTTERFLY, top
// ======================================================================================================
S("butterfly.top.inside-hooks", "butterfly.top", "Inside butterfly: hooks in", "contested", 1,
  "You are on your knees between their open knees with their hooks inside your thighs. Their hands are reaching for underhooks and your hands are on their biceps or hips.",
  "Stay heavy through the hips and deny underhooks; then sprawl the hooks and step around.",
  "inside-space weight-distribution posture-base knee-line", ["hands on biceps | knees wide | hips heavy", "hooks in | reaching for underhooks"]);
S("butterfly.top.they-underhooked", "butterfly.top", "Inside butterfly: they have underhooks", "them", 2,
  "They have both underhooks, their head is tight to your chest and their hooks lift your hips. You are bent forward over their shoulders, close to being elevated.",
  "Sprawl your hips back and whizzer before they lift.",
  "weight-distribution underhook posture-base kuzushi", ["hands on their shoulders", "double underhooks | head tight | hooks in"]);
T("butterfly.top.they-underhooked", "sweep", "Elevate and sweep", 3, "halfg.bottom.flattened", "They lean back and lift one hook while pulling your torso.", "sprawl-whizzer posture-break-underhooks");
T("butterfly.top.they-underhooked", "back", "Climb to your back", 2, X.backBottom, "Their underhook slides up to your armpit and they step out.", "sprawl-whizzer posture-break-underhooks");

O("butterfly.top.inside-hooks", "sprawl-pass", "Sprawl the hooks and pass to side", "pass",
  "Sprawling the hips takes the hooks' lift away and moves the pass outside the legs.",
  "Underhook or control the far hip | Sprawl your hips back | Step the near leg around their hooks | Settle in side control",
  "A slow sprawl leaves your head in their arms.",
  "hooks not lifting", "weight-distribution pressure",
  [[X.sideTop, 3, "s", "Cannot hold the hooks"], ["butterfly.top.they-underhooked", 2, "x", "Gets the underhooks"], ["open.top.standing", 2, "p", "Recovers the open guard"]],
  { g: "t.butterfly-top-pass" });
O("butterfly.top.inside-hooks", "knee-slice", "Step over to knee slice", "pass",
  "From the inside, cut a knee across to half guard.",
  "Control their hip and head | Bring the knee line across | Pin the thigh | Slide to the slice",
  "They catch the leg in half guard.",
  "head control", "knee-line pressure",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot hold the leg"], ["butterfly.top.they-underhooked", 2, "x", "Gets the underhook"]]);
O("butterfly.top.inside-hooks", "snap-down", "Snap down to a front headlock", "transition",
  "When they dive for underhooks, their head is yours: snap it down.",
  "Slide your hands behind their head | Snap down and sprawl | Underhook the arm | Move to front headlock control",
  "They pull the head out and underhook.",
  "their head forward", "head-position chain",
  [[X.fhTop, 3, "s", "Is snapped down"], ["butterfly.top.they-underhooked", 2, "x", "Gets the underhooks"]]);
O("butterfly.top.inside-hooks", "stand-out", "Stand up and open", "pass",
  "Stand and take the open guard.",
  "Post a foot and stand | Hands on knees | Step out of the hooks",
  "They follow with hooks.",
  "weight back", "distance posture-base",
  [["open.top.standing", 3, "s", "Is disengaged"], ["butterfly.top.they-underhooked", 2, "c", "Takes the underhooks as you stand"]],
  { g: "t.open-pass-hq" });
B("butterfly.top.inside-hooks", "lean-forward", "Lean forward with your weight on their shoulders", "dang",
  "A forward lean gives them the underhooks and the elevation.",
  "Keep your hips heavy and your head up.");
B("butterfly.top.inside-hooks", "post-inside-hooks", "Post your hands inside their hooks", "low",
  "Hands on the mat between their legs get your arms trapped and your head down.",
  "Use biceps and hips control.");
B("butterfly.top.inside-hooks", "ankle-lock", "Grab an ankle and straight ankle lock", "ill",
  "Straight ankle locks are illegal at IBJJF white (graph); you also have no control.",
  "Learn entanglement and ADCC rules.", { g: "s.straight-ankle", leg: LEG.ankle });

O("butterfly.top.they-underhooked", "sprawl-whizzer", "Sprawl and whizzer", "posture",
  "Hips back, whizzer the underhook: the lift disappears.",
  "Whizzer over the underhook | Sprawl your hips | Head up and shoulder on their face | Settle",
  "They keep the hooks and lift.",
  "before the lift", "weight-distribution underhook pressure",
  [["butterfly.top.inside-hooks", 3, "s", "Loses the lift"], ["butterfly.top.they-underhooked", 2, "x", "Keeps the underhooks"], ["halfg.bottom.flattened", 2, "c", "Sweeps you anyway"]]);
O("butterfly.top.they-underhooked", "posture-break-underhooks", "Posture up and break the underhooks", "posture",
  "Stand tall to remove their leverage.",
  "Pull your elbows back | Straighten your spine | Shuffle hips away | Reset the hands",
  "They follow the posture.",
  "underhooks loose", "posture-base frames",
  [["butterfly.top.inside-hooks", 2, "s", "Loses the underhooks"], ["butterfly.top.they-underhooked", 2, "x", "Holds on"], [X.backBottom, 1, "c", "Takes your back"]]);
B("butterfly.top.they-underhooked", "fight-with-arms", "Push their head down with both hands", "low",
  "Pushing the head down collapses your elbows and leaves you hanging forward.",
  "Sprawl your hips and whizzer instead.");
B("butterfly.top.they-underhooked", "turn-away", "Turn your back to them", "dang",
  "Turning away presents the back to the climb.",
  "Face them and sprawl.");

// ======================================================================================================
// OPEN / SEATED GUARD, bottom
// ======================================================================================================
S("open.bottom.seated", "open.bottom", "Seated open guard", "you", 0,
  "You sit with your hands behind you or on their wrists/knees, feet in front on their hips, biceps or thighs. They stand or kneel at distance and look for grips.",
  "Control the distance with your feet and hands; choose between sweep, a hook entry and a reset.",
  "distance frames hip-mobility angle", ["feet on hips or thighs | hands on wrists/knees", "standing or kneeling | hands pushing your knees"]);
S("open.bottom.feet-on-hips", "open.bottom", "Open guard: feet on the hips", "you", 0,
  "Both feet are on their hips with your arms straight on their biceps. You can push away and put them off-balance. Their knees are bent and their grips are on your shins.",
  "Keep your feet active on the hips; do not let them grab your ankles and fold the knees.",
  "frames distance kuzushi hip-mobility", ["feet on hips | hands on biceps or wrists", "bent knees | hands on your shins"]);
S("open.bottom.passer-engaged", "open.bottom", "Open guard: the passer is engaged", "them", 2,
  "They have gripped your shins or knees and are driving your knees together, one hip already angled to the side. Your feet are slipping off their hips.",
  "Re-establish frames and hooks, or re-seat the guard before they clear the legs.",
  "frames distance hip-mobility inside-space", ["feet slipping | hands on their hips", "hands on your knees or shins | circling | hips angling"]);
S("open.bottom.ankle-grip", "open.bottom", "Open guard: you hold their ankle", "you", 0,
  "You are seated with one hand on their near ankle, the other on a wrist or behind their knee, and one foot on their hip or biceps. Their weight is on that leg.",
  "Take the leg: SLX, off-balance or the pick, before they strip the grip.",
  "kuzushi angle distance isolate", ["near ankle grip | foot on hip | other hand on wrist", "weight on near leg | hands reaching for you"]);
T("open.bottom.passer-engaged", "pass", "Clear the legs and pass to side control", 3, X.sideFlat, "Both hands pin your knees and their hips swing toward your hip.", "re-frame-feet shin-shield-half hip-escape-reset");
T("open.bottom.passer-engaged", "knee-cut", "Knee slice to half", 2, "halfg.bottom.flattened", "Their trail leg steps back and the knee slices into your thigh.", "re-frame-feet shin-shield-half hip-escape-reset");
T("open.bottom.passer-engaged", "stack", "Stack and smash", 1, X.kobBottom, "They slide forward on your hips with a hand under your thigh.", "re-frame-feet hip-escape-reset");

O("open.bottom.seated", "open-sweep", "Hook (sickle) sweep", "sweep",
  "Hook behind their near ankle with one foot while the other foot pushes the opposite hip or biceps: takes their base to mount.",
  "Control a wrist or the ankle | Hook the near heel behind with your foot | Push the other foot on the opposite hip | Sweep and follow to mount",
  "They post wide and your feet get trapped; your guard collapses.",
  "their weight forward | one leg light", "kuzushi angle fulcrum",
  [[X.mountTop, 2, "s", "Is swept"], [X.sideTop, 2, "s", "Is swept and you come up beside"], ["open.bottom.passer-engaged", 3, "x", "Steps out of the hook and engages"]],
  { g: "t.open-sweep" });
O("open.bottom.seated", "tripod-sweep", "Tripod sweep", "sweep",
  "A foot on the hip, a grip on the near ankle and a hook behind that ankle make a tripod: push the hip and pull the foot and their base goes.",
  "Grip their near ankle with your same-side hand and their far knee with the other | Put your same-side foot on their hip and hook your other foot behind their near ankle | Push the hip and pull the ankle as you sit up | Come on top in side control",
  "A wide base or a quick step back pulls the ankle out of your hand and leaves you flat.",
  "near ankle within reach | their weight on that leg", "kuzushi angle fulcrum",
  [[X.sideTop, 4, "s", "Cannot step out of the ankle hook"], [X.mountTop, 1, "s", "Falls across and you step to mount"], ["open.bottom.passer-engaged", 3, "x", "Steps the ankle free and pins your knees"], [X.sideFlat, 2, "c", "Kicks the hook off and passes around"]],
  { g: "t.open-sweep" });
O("open.bottom.seated", "to-dlr", "Insert the De La Riva hook", "transition",
  "A hook behind the knee of their near leg adds control and opens back takes and sweeps.",
  "Grab the ankle or wrist on the same side | Hook your outside foot behind the knee | Foot on the hip | Hip out to an angle",
  "They step back and the hook slips.",
  "near leg planted", "angle distance",
  [["dlr.bottom.hooked", 3, "s", "Cannot clear the hook"], ["dlr.bottom.passer-stripping", 3, "x", "Strips the hook"]],
  { g: "t.open-to-dlr" });
O("open.bottom.seated", "to-slx", "Enter single leg X", "transition",
  "Their weight on one leg allows SLX.",
  "Grab the ankle, foot on hip | Hip out | Slide under the leg | Thread the other leg",
  "They sit on your hips.",
  "weight on near leg", "angle distance",
  [["slx.bottom.entered", 3, "s", "Cannot clear the leg"], ["open.bottom.passer-engaged", 3, "x", "Steps out"]],
  { g: "t.open-to-slx" });
O("open.bottom.seated", "to-xguard", "Enter X-guard", "transition",
  "Their stance is wide and light: dive under to the X-guard hooks.",
  "Shift under them and hook the leg | Outside foot behind the knee | Inside leg across the thigh | Hold the ankle",
  "They sit and flatten you.",
  "their feet staggered", "angle distance",
  [["xguard.bottom.set", 2, "s", "Is taken into the hook"], ["open.bottom.passer-engaged", 3, "x", "Steps back"]],
  { g: "t.open-to-xguard" });
O("open.bottom.seated", "to-kguard", "Enter K-guard", "transition",
  "When the DLR is stripped, put the shin across their thigh to K-guard.",
  "Grab the ankle | Swing the shin across the thigh | Knee out | Foot on the hip",
  "They step out and your leg is stuck.",
  "their leg planted", "angle inside-space",
  [["kguard.bottom.entered", 3, "s", "Cannot clear the leg"], ["open.bottom.passer-engaged", 3, "x", "Steps back"]],
  { g: "t.open-to-kguard" });
O("open.bottom.seated", "grab-ankle", "Grab the near ankle", "grip",
  "Take control of an ankle to bring up SLX, picks and sweeps.",
  "Reach with the near hand | Grab the ankle with both hands | Bring your foot to their hip",
  "Reaching and losing balance leaves you open.",
  "their weight shifting", "isolate distance",
  [["open.bottom.ankle-grip", 3, "s", "Cannot clear the ankle"], ["open.bottom.passer-engaged", 3, "x", "Steps back and pins your knees"]]);
O("open.bottom.seated", "to-butterfly", "Sit up into butterfly", "transition",
  "When they kneel, hook inside the thighs.",
  "Place the feet inside their thighs | Sit upright | Get an underhook",
  "They sprawl.",
  "they are close on their knees", "inside-space underhook",
  [["butterfly.bottom.seated", 3, "s", "Is hooked"], ["open.bottom.passer-engaged", 2, "x", "Gets a grip first"]]);
O("open.bottom.seated", "reclose", "Re-close the guard", "retention",
  "If they come close, close the guard.",
  "Hook the ankles behind their back | Pull the head | Close",
  "Slow closing gets passed.",
  "they are low and close", "posture-base",
  [["closed.bottom.posture-broken", 2, "s", "Is pulled in"], ["closed.bottom.they-postured", 3, "p", "Postures"]],
  { g: "t.open-to-closed" });
O("open.bottom.seated", "tsu", "Technical stand-up", "sweep",
  "Come to your feet to wrestle.",
  "Post a hand | Lift the hips | Stand | Face them",
  "They grab a leg.",
  "space", "hip-mobility distance",
  [[X.stand, 3, "s", "Cannot stop the stand"], [X.fhBottom, 2, "c", "Snaps your head"]]);
B("open.bottom.seated", "lie-flat-kick", "Lie flat and kick at their legs", "low",
  "Flat on your back with only kicking you have no hip mobility or frames and they just walk around.",
  "Stay seated with your hands on them.");
B("open.bottom.seated", "grab-both-feet", "Wrap both of their ankles with your arms", "low",
  "Both arms wrapped on both ankles pins you flat and gives them a free pass around.",
  "Control one ankle at a time.");
B("open.bottom.seated", "heel-hook", "Heel hook off the ankle grip", "ill",
  "Heel hooks are banned in IBJJF white-belt rules; and an ankle grip is not an entanglement.",
  "Learn ashi and saddle and ADCC rules.", { g: "s.outside-heel-hook", leg: LEG.adccOnly });

O("open.bottom.feet-on-hips", "push-and-stand", "Push away and stand up", "sweep",
  "Use your feet to create space and stand.",
  "Push on the hips and sit back | Plant a foot | Stand | Reset in a stance",
  "They follow and take the single.",
  "space", "distance hip-mobility",
  [[X.stand, 3, "s", "Cannot follow"], ["open.bottom.passer-engaged", 2, "x", "Collapses your feet"]]);
O("open.bottom.feet-on-hips", "hook-sweep", "Hook sweep from the hips", "sweep",
  "Pull their sleeve/wrist and hook behind their ankle.",
  "Control the wrist | Hook the heel | Push on the hip | Roll them over",
  "They post and sit on you.",
  "weight forward", "kuzushi angle fulcrum",
  [[X.mountTop, 2, "s", "Is swept"], [X.sideTop, 1, "s", "Is swept to side"], ["open.bottom.passer-engaged", 3, "x", "Stuffs the hook"]],
  { g: "t.open-sweep" });
O("open.bottom.feet-on-hips", "to-dlr", "Insert the DLR hook when they step", "transition",
  "Their step creates the hook.",
  "Foot on the hip | Hook the leg | Hip out | Grip the ankle",
  "They pull the leg back.",
  "their leg stepping", "angle distance",
  [["dlr.bottom.hooked", 3, "s", "Cannot clear the hook"], ["dlr.bottom.passer-stripping", 2, "x", "Strips"]],
  { g: "t.open-to-dlr" });
O("open.bottom.feet-on-hips", "ankle-pick-grab", "Grab the ankle", "grip",
  "Take their ankle when they bend.",
  "Reach with the near hand | Grip the ankle | Foot on the hip",
  "They sit back.",
  "weight on near leg", "isolate distance",
  [["open.bottom.ankle-grip", 3, "s", "Cannot stop the grip"], ["open.bottom.passer-engaged", 2, "x", "Cuts your feet"]]);
B("open.bottom.feet-on-hips", "push-with-bent-knees", "Push with bent knees so they can step in", "low",
  "Bent knees cannot hold distance; they just walk in.",
  "Extend and frame.");
B("open.bottom.feet-on-hips", "push-the-face", "Put a foot on their face", "dang",
  "A foot on the face or throat is a foul-risk, injury-risk frame; it also gives them a clean grip on your leg.",
  "Use the hips or biceps.");

O("open.bottom.passer-engaged", "re-frame-feet", "Re-frame with feet on the hips", "frame",
  "Re-establish distance with the feet.",
  "Shrimp your hips out | Place feet back on their hips | Push away | Reset hands",
  "They have your knees pinned.",
  "a gap", "frames distance",
  [["open.bottom.feet-on-hips", 3, "s", "Cannot pin the knees"], [X.sideFlat, 3, "x", "Passes"]]);
O("open.bottom.passer-engaged", "shin-shield-half", "Shin shield (half guard)", "retention",
  "Trap a leg and become half guard rather than flat.",
  "Slide a knee between you and them | Trap their leg | Underhook",
  "They crossface you.",
  "their knee not past yours", "frames inside-space",
  [["halfg.kneeshield.bottom.framed", 3, "s", "Cannot cut the knee"], ["halfg.bottom.flattened", 3, "x", "Crossfaces"]],
  { g: "t.halfg-knee-shield" });
O("open.bottom.passer-engaged", "hip-escape-reset", "Hip escape and reset to seated", "retention",
  "Seated distance is built from the hips: shrimping and sitting up restores the frames before their grips close on your knees.",
  "Hip out | Sit up | Hands on their wrists | Feet on hips",
  "A slow shrimp lets them follow and pin your knees.",
  "space", "hip-mobility frames",
  [["open.bottom.seated", 3, "s", "Cannot follow"], [X.sideFlat, 2, "x", "Passes"]]);
O("open.bottom.passer-engaged", "roll-turtle", "Turn to turtle", "escape",
  "When the guard is gone and the pass is landing, turtle keeps the shoulders off the mat and buys a beat to stand.",
  "Turn to the knees | Tuck your elbows inside your knees | Keep your chin down and hips moving | Stand when their weight shifts",
  "The back is exposed; a seatbelt and hook follow immediately.",
  "space", "hip-mobility posture-base",
  [[X.turtleBottom, 3, "s", "Is turtled"], [X.backBottom, 2, "c", "Takes the back"]]);
B("open.bottom.passer-engaged", "push-their-head-hands", "Push their head with both hands", "low",
  "Pushing the head with straight arms gets your arms stuck.",
  "Frame on hips and shoulders.");
B("open.bottom.passer-engaged", "give-up-feet", "Let the legs be thrown to one side", "dang",
  "Legs collapsed to one side lets them pin your hips and take your back.",
  "Keep knees between you.");

O("open.bottom.ankle-grip", "to-slx", "Single leg X", "transition",
  "Use the ankle grip to hook SLX.",
  "Foot on hip | Hip out | Slide under | Thread",
  "They sit.",
  "your hands on ankle", "angle distance",
  [["slx.bottom.entered", 4, "s", "Cannot clear"], ["open.bottom.passer-engaged", 2, "x", "Pulls free"]],
  { g: "t.open-to-slx" });
O("open.bottom.ankle-grip", "pick-sweep", "Ankle pick and kick", "sweep",
  "Pull the ankle toward you as the other foot kicks the hip.",
  "Pull the ankle and push the hip | Follow | Come up on top",
  "They post wide.",
  "weight on near leg", "kuzushi fulcrum",
  [["open.top.standing", 3, "s", "Is swept"], [X.sideTop, 1, "s", "Is swept"], ["open.bottom.passer-engaged", 2, "x", "Steps free"]]);
O("open.bottom.ankle-grip", "to-xguard", "Enter X-guard", "transition",
  "If they are wide, go under to X-guard.",
  "Slide under | Hook | Ankle grip",
  "They step back.",
  "stance wide", "angle distance",
  [["xguard.bottom.set", 2, "s", "Cannot stop"], ["open.bottom.passer-engaged", 2, "x", "Steps back"]],
  { g: "t.open-to-xguard" });
O("open.bottom.ankle-grip", "release-reset", "Release and reset seated", "reset",
  "If they strip it, return to seated.",
  "Release | Sit up | Feet on hips",
  "Passer engages.",
  "none", "distance",
  [["open.bottom.seated", 3, "s", "Rests"], ["open.bottom.passer-engaged", 2, "x", "Steps in"]]);
B("open.bottom.ankle-grip", "heel-hook", "Heel hook", "ill",
  "Heel hooks are banned in IBJJF white; an ankle grip is not a leg entanglement.",
  "Learn entanglement.", { g: "s.outside-heel-hook", leg: LEG.adccOnly });
B("open.bottom.ankle-grip", "hold-ankle-lie-back", "Hold the ankle while lying flat", "low",
  "Lying flat with just an ankle grip gets you passed around the leg.",
  "Stay on your hip with a foot on theirs.");

// ======================================================================================================
// OPEN GUARD, top
// ======================================================================================================
S("open.top.standing", "open.top", "Standing against open guard", "you", 0,
  "You are on your feet at about arm's reach, staggered stance, hands on their knees or shins and weight balanced. They are seated with feet on your hips, or hooks inside your thighs.",
  "Manage the feet first, then choose the pass by their leg position.",
  "distance posture-base weight-distribution frames", ["hands on knees or shins | staggered stance", "feet on your hips | hands on your wrists"]);
S("open.top.ankles-grabbed", "open.top", "Standing: they grab your ankles", "them", 2,
  "They hold your ankles with their feet on your hips and your weight on your toes. Your upper body is leaning forward and the next step is a sweep or leg entanglement entry.",
  "Strip the grips and back out of range, or sit your hips back.",
  "weight-distribution distance posture-base", ["hands on their knees | weight on toes", "ankle grips | feet on hips"]);
S("open.top.bodylock", "open.top", "Body lock against open guard", "you", 0,
  "You are on your knees or crouched with your arms locked around their hips and your head beside their ribs. Their legs are bent between you and framing on your shoulders.",
  "Use the lock to lift and drive their hips; walk the pass around the legs.",
  "pressure head-position inside-space alignment", ["arms locked around their hips | head at ribs", "feet on shoulders or hips | hands framing"]);
S("open.top.legs-pinned", "open.top", "Their legs are pinned to one side", "you", 0,
  "You hold their shins or pants (no-gi: shins and thighs) pinned against your hip, shoulder pressure at their thighs. Their hips are rotated away and they cannot frame.",
  "Keep the legs pinned as you circle to their side.",
  "pressure knee-line alignment distance", ["shins pinned to your hip | shoulder pressure", "legs trapped | hands pushing your head"]);
T("open.top.ankles-grabbed", "sweep", "Sweep you to your back", 3, X.mountFlat, "They pull your ankles and push your hips off the line.", "strip-and-back-out sit-back-hq");
T("open.top.ankles-grabbed", "slx", "Enter single leg X", 2, "slx.top.caught", "They hook one ankle and slide their hips under your leg.", "strip-and-back-out sit-back-hq");
T("open.top.ankles-grabbed", "xguard", "Enter X-guard", 1, "xguard.top.caught", "They drop under with an inside hook on your thigh.", "strip-and-back-out sit-back-hq");

O("open.top.standing", "hq-entry", "Step into the headquarters position", "pass",
  "Step one leg back with the other knee pressing in so they cannot square up.",
  "Grab their ankle or shin with one hand | Step the near leg back | Knee line pinned | Hold the head height",
  "They shoot a hook inside and recover.",
  "their leg in reach", "knee-line distance",
  [["pass.hq.top.entered", 3, "s", "Cannot turn square"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles"], ["open.top.standing", 2, "p", "Keeps feet in front"]],
  { g: "t.open-pass-hq" });
O("open.top.standing", "knee-slice-half", "Knee slice to half guard", "pass",
  "Cut the knee across to half guard when their legs are flat.",
  "Hold the far knee | Step the near knee over | Hips low | Settle in half",
  "They catch the knee.",
  "their legs flat", "knee-line pressure",
  [["halfg.top.flattened-out", 2, "s", "Is cut"], ["halfg.top.vs-knee-shield", 3, "p", "Gets a shield"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles"]],
  { g: "t.open-to-halfg" });
O("open.top.standing", "to-legs-pinned", "Pin the legs to one side (toreando style)", "transition",
  "Pin the shins to your hip and circle.",
  "Grab both shins or pants | Push both legs to one side and keep them together | Keep your hips low and circle around the legs to the free side | Settle your chest past their hip line",
  "They recover the guard.",
  "feet not on your hips", "pressure alignment",
  [["open.top.legs-pinned", 3, "s", "Cannot recover"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles"], ["open.top.standing", 2, "p", "Returns"]]);
O("open.top.standing", "level-change-bodylock", "Level change to the body lock", "transition",
  "Close the distance by dropping low and locking the hips.",
  "Lower your hips | Lock your arms around their hips | Head beside ribs | Drive",
  "Your head is in guillotine range.",
  "feet not framing", "pressure inside-space",
  [["open.top.bodylock", 2, "s", "Is trapped"], ["open.top.ankles-grabbed", 2, "x", "Feet on hips"], ["open.top.standing", 2, "p", "Keeps distance"]]);
O("open.top.standing", "over-under", "Over-under entry", "pass",
  "Drive one arm under a leg and one over to wrap.",
  "Hold the near leg | Drive your shoulder in | Pass underneath | Settle",
  "They roll.",
  "legs together", "pressure inside-space",
  [["pass.overunder.top.locked", 2, "s", "Is wrapped"], ["open.top.ankles-grabbed", 2, "x", "Feet on hips"]]);
O("open.top.standing", "leg-drag", "Leg drag entry", "pass",
  "Drag a leg across your hip.",
  "Hold the ankle | Drag across | Pin | Hips low",
  "They turn in.",
  "legs together", "pressure alignment",
  [["pass.legdrag.top.dragging", 2, "s", "Is dragged"], ["open.top.ankles-grabbed", 2, "x", "Feet on hips"]]);
B("open.top.standing", "walk-into-feet", "Walk into their feet with arms straight", "low",
  "Walking into their feet with extended arms gives them the grips.",
  "Stay at range and manage the feet.");
B("open.top.standing", "jump-guard", "Jump onto their guard", "dang",
  "Jumping into a closed guard or giving up the back is a risk.",
  "Pass with control.");
B("open.top.standing", "slam", "Pick them up and slam", "ill",
  "Slams are banned in all rulesets (graph).",
  "Stack on the mat.", { g: "t.closed-slam", leg: LEG.never });
B("open.top.standing", "ankle-lock-standing", "Grab an ankle and finish a straight ankle lock", "ill",
  "Straight ankle locks are illegal for IBJJF white (graph).",
  "Learn entanglement and use legal rules.", { g: "s.straight-ankle", leg: LEG.ankle });

O("open.top.ankles-grabbed", "strip-and-back-out", "Strip the ankle grips and back out", "escape",
  "Peel the hands and move out of range.",
  "Sit your hips back | Peel the hands off | Step back | Reset",
  "They hold on and follow.",
  "grips not yet locked", "distance weight-distribution",
  [["open.top.standing", 3, "s", "Is stripped"], ["open.top.ankles-grabbed", 2, "x", "Keeps the grips"], [X.mountFlat, 1, "c", "Sweeps you"]]);
O("open.top.ankles-grabbed", "sit-back-hq", "Sit your hips back into HQ", "pass",
  "Move to HQ to take the legs away.",
  "Step back with the leg | Hold the ankle | Press the knee",
  "They slide in.",
  "grips not locked", "knee-line distance",
  [["pass.hq.top.entered", 2, "s", "Is cleared"], ["slx.top.caught", 2, "c", "Enters SLX"], ["open.top.ankles-grabbed", 2, "x", "Keeps the grip"]]);
B("open.top.ankles-grabbed", "stand-tall", "Stand upright and pull away", "low",
  "Standing straight pulls into their grips and sweeps you.",
  "Sit back.");
B("open.top.ankles-grabbed", "kick-hands-off", "Kick at their hands", "dang",
  "Kicks risk injury and lose balance.",
  "Strip with hands.");

O("open.top.bodylock", "walk-to-side", "Walk the lock around to side control", "pass",
  "Keep the body lock and walk to their side.",
  "Lock the hips | Walk around | Drop your weight | Side control",
  "They frame and spin.",
  "arms locked", "pressure alignment",
  [[X.sideTop, 3, "s", "Is passed"], ["open.top.standing", 2, "x", "Frames out"], ["butterfly.top.they-underhooked", 1, "c", "Gets underhooks"]]);
O("open.top.bodylock", "stack-from-lock", "Lift into a stack", "pass",
  "Lift the hips and stack.",
  "Lift | Drive forward | Stack",
  "They triangle.",
  "arms locked", "pressure posture-base",
  [["pass.stack.top.stacked", 3, "s", "Is stacked"], ["open.top.standing", 2, "x", "Slips out"]],
  { g: "t.closed-stack" });
O("open.top.bodylock", "knee-slice-from-lock", "Slice to half", "pass",
  "Cut the knee from the body lock.",
  "Drive your head | Cut the knee | Settle",
  "They shield.",
  "arms locked", "knee-line pressure",
  [["halfg.top.flattened-out", 2, "s", "Is cut"], ["halfg.top.vs-knee-shield", 2, "p", "Shields"]]);
O("open.top.bodylock", "step-back", "Step back and reset", "reset",
  "If it fails, back out.",
  "Release | Step back | Stance",
  "They follow.",
  "none", "distance",
  [["open.top.standing", 3, "s", "Rests"], ["open.top.ankles-grabbed", 2, "x", "Grabs ankles"]]);
B("open.top.bodylock", "head-in-front", "Lock the hips with your head in front", "dang",
  "Your head in front of their chest gives them a guillotine.",
  "Keep your head on their side.");
B("open.top.bodylock", "lift-slam", "Lift and slam", "ill",
  "Slamming is banned (graph).",
  "Stack and pass.", { g: "t.closed-slam", leg: LEG.never });

O("open.top.legs-pinned", "slide-to-side", "Slide to side control", "pass",
  "Keep legs pinned, walk around.",
  "Pin the shins | Circle | Drop your weight | Settle",
  "They hip out.",
  "legs pinned", "pressure alignment",
  [[X.sideTop, 3, "s", "Is passed"], ["open.top.standing", 2, "x", "Recovers"]]);
O("open.top.legs-pinned", "to-kesa", "Collapse to scarf hold", "pass",
  "With the legs pinned, stepping over one leg and dropping the hip turns the pass into a scarf hold without freeing the legs first.",
  "Keep the shins pinned | Step over the near leg | Drop your hip to their ribs and hug the head | Settle the arm and head",
  "They bridge into the open side before your head and arm are trapped.",
  "legs pinned", "pressure alignment",
  [[X.kesaTop, 2, "s", "Is held"], [X.sideTop, 1, "p", "Gets side"], ["open.top.standing", 2, "x", "Escapes"]]);
O("open.top.legs-pinned", "finish-leg-drag", "Convert to the leg drag", "pass",
  "Pinning the shins is half a leg drag: switching the grip to the ankle and turning the hips finishes the same pass.",
  "Keep the shins pinned | Switch both hands to the near ankle and thigh | Drag the leg across your hip | Circle to their side",
  "If you release both shins at once, they recover their feet.",
  "legs pinned", "pressure alignment",
  [["pass.legdrag.top.dragging", 3, "s", "Is dragged"], ["open.top.standing", 2, "x", "Turns in"]],
  { g: "t.hq-legdrag" });
O("open.top.legs-pinned", "release-reset", "Release and reset", "reset",
  "If they recover, step out.",
  "Release | Step back",
  "They re-guard.",
  "none", "distance",
  [["open.top.standing", 3, "s", "Rests"], ["open.top.ankles-grabbed", 2, "x", "Takes ankles"]]);
B("open.top.legs-pinned", "sit-on-legs", "Sit on their legs", "low",
  "Sitting on legs leaves you open to leg entanglements or scrambles.",
  "Stay on your feet.");
B("open.top.legs-pinned", "heel-hook", "Heel hook while the legs are pinned", "ill",
  "Heel hooks are banned in IBJJF white (graph).",
  "Learn entanglement and ADCC rules.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

// ======================================================================================================
// DLR
// ======================================================================================================
S("dlr.bottom.hooked", "dlr.bottom", "De La Riva: hook set", "you", 0,
  "Your outside hook is behind their near knee, the other foot is on their hip or biceps, and your hands hold the ankle and a wrist. You are angled on your hip with your head away from their reach.",
  "Pull the ankle and use the hook to take their base, then choose sweep, back take or SLX.",
  "angle kuzushi distance isolate", ["DLR hook behind knee | ankle grip | foot on hip", "standing | weight on near leg | hands on your knees"]);
S("dlr.bottom.passer-stripping", "dlr.bottom", "De La Riva: your hook is being stripped", "them", 2,
  "They are turning the knee out, stepping back and pushing your hook knee down. Your foot is sliding out and your hips are turning flat.",
  "Switch to another hook or re-seat the guard before you are passed.",
  "distance frames hip-mobility angle", ["hook half in | hand on ankle", "knee turning | hands pushing your knee"]);
T("dlr.bottom.passer-stripping", "pass", "Strip the hook and pass", 3, X.sideFlat, "They pin the hook knee and step through.", "re-hook-or-slx reset-seated tsu-dlr");
T("dlr.bottom.passer-stripping", "leg-drag", "Leg drag to their side", 2, X.sideFlat, "They drag the hook leg across their hip.", "reset-seated re-hook-or-slx");
T("dlr.bottom.passer-stripping", "knee-slice", "Slice to half", 2, "halfg.bottom.flattened", "They step their free foot back and bend to the knee.", "reset-seated re-hook-or-slx");

O("dlr.bottom.hooked", "dlr-sweep", "De La Riva sweep", "sweep",
  "Pull the ankle in while the hook lifts their knee and the other foot pushes the hip.",
  "Pull the ankle toward your chest | Hook lifts and pushes behind the knee | Foot pushes the hip | Come up to your feet",
  "They step back and your hook is stripped.",
  "ankle in hand | their weight on the near leg", "kuzushi fulcrum angle",
  [["open.top.standing", 3, "s", "Is swept"], [X.sideTop, 1, "s", "Is swept and you land beside"], ["dlr.bottom.passer-stripping", 3, "x", "Steps back"]],
  { g: "t.dlr-sweep" });
O("dlr.bottom.hooked", "dlr-back-take", "Back take from DLR", "back-take",
  "Turn the DLR hook over to take the back while they stand.",
  "Pull the ankle and hip toward their back | Rotate your hips | Grip their waist | Hook",
  "They turn and flatten you.",
  "their leg trapped", "angle chain",
  [[X.backSeatbelt, 2, "s", "Cannot turn"], [X.turtleTop, 2, "p", "Turns to turtle"], ["dlr.bottom.passer-stripping", 3, "x", "Steps back"]],
  { g: "t.dlr-back-take" });
O("dlr.bottom.hooked", "to-slx", "DLR to single leg X", "transition",
  "Replace the DLR hook by sliding under their leg.",
  "Hold the ankle | Slide under | Thread the other leg | SLX",
  "They sit.",
  "ankle grip", "angle distance",
  [["slx.bottom.entered", 3, "s", "Cannot clear"], ["dlr.bottom.passer-stripping", 3, "x", "Strips"]],
  { g: "t.dlr-to-slx" });
O("dlr.bottom.hooked", "pull-seated", "Release and seat", "reset",
  "If the hook is weak, reset.",
  "Release | Sit up | Feet on hips",
  "They engage.",
  "none", "distance",
  [["open.bottom.seated", 3, "s", "Rests"], ["open.bottom.passer-engaged", 2, "x", "Engages"]]);
O("dlr.bottom.hooked", "to-kguard", "Transition to K-guard", "transition",
  "Swing the shin across their thigh.",
  "Hold the ankle | Swing the shin | Knee out",
  "They step back.",
  "ankle grip", "angle inside-space",
  [["kguard.bottom.entered", 3, "s", "Is trapped"], ["dlr.bottom.passer-stripping", 3, "x", "Strips"]],
  { g: "t.open-to-kguard" });
B("dlr.bottom.hooked", "berimbolo-head-close", "Invert with their head close to your knees", "dang",
  "Inverting while they lean on you places their weight on your neck and knee.",
  "Wait until their hips are away.");
B("dlr.bottom.hooked", "hook-no-grip", "Hold the DLR hook with no ankle grip", "low",
  "Without the ankle grip they just step out.",
  "Hold the ankle or wrist.");
B("dlr.bottom.hooked", "heel-hook", "Heel hook from the DLR", "ill",
  "Heel hooks are banned in IBJJF white and DLR is not an entanglement.",
  "Learn ashi and saddle.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });

O("dlr.bottom.passer-stripping", "re-hook-or-slx", "Re-hook or convert to SLX", "transition",
  "Slide the hook to a deeper position.",
  "Hold the ankle | Re-set the hook | Slide under | Thread",
  "They pass.",
  "ankle grip", "angle distance",
  [["slx.bottom.entered", 2, "s", "Is taken in"], ["dlr.bottom.hooked", 2, "p", "Allows the hook back"], [X.sideFlat, 3, "x", "Passes"]],
  { g: "t.dlr-to-slx" });
O("dlr.bottom.passer-stripping", "reset-seated", "Hip out and reset", "retention",
  "When the hook is being stripped, releasing it early and re-seating the seated guard beats fighting for a dead hook.",
  "Hip out | Seat up | Feet on hips",
  "They step through the gap as you sit up.",
  "gap", "frames hip-mobility",
  [["open.bottom.seated", 3, "s", "Cannot cut"], [X.sideFlat, 3, "x", "Passes"]]);
O("dlr.bottom.passer-stripping", "tsu-dlr", "Technical stand-up", "sweep",
  "If the hook is gone and they are standing, a technical stand-up turns the guard into a wrestling stance instead of a scramble underneath.",
  "Post the hand behind you | Lift the hips and bring the far foot under you | Stand facing them with hands up",
  "They grab the rising leg or snap your head down.",
  "space", "hip-mobility distance",
  [[X.stand, 3, "s", "Cannot stop"], [X.fhBottom, 2, "c", "Snaps your head"]]);
B("dlr.bottom.passer-stripping", "hold-the-hook", "Squeeze the same hook harder", "low",
  "A stripped hook needs a new angle, not more squeeze.",
  "Re-hook or reset.");

// ======================================================================================================
// K-GUARD
// ======================================================================================================
S("kguard.bottom.entered", "kguard.bottom", "K-guard: shin across their thigh", "you", 0,
  "Your shin sits across the front of their thigh, knee pointing out, the other foot is on their hip, and your hands grab the ankle and heel line. You are on your side under their near leg.",
  "Choose between the saddle, ashi, back take or sweep before they step out.",
  "angle inside-space distance chain", ["K shin across the thigh | foot on hip | ankle grip", "standing | weight on near leg"]);
S("kguard.bottom.stalled", "kguard.bottom", "K-guard: they step out", "them", 2,
  "They hip back and turn the knee out, pushing on your shin, sliding the leg away. Your hips are flat and your hook is losing contact.",
  "Re-shape the hook or reset to seated.",
  "distance angle frames hip-mobility", ["shin on thigh slipping | ankle grip", "hips back | pushing your shin"]);
T("kguard.bottom.stalled", "pass", "Strip the shin and pass", 3, X.sideFlat, "They pin your shin and step across.", "reshape-ashi reset-seated");
T("kguard.bottom.stalled", "turn-back", "Take your back as you turn", 1, X.backBottom, "They slide a hand to your armpit as you turn away.", "reshape-ashi reset-seated");

O("kguard.bottom.entered", "to-saddle", "K-guard to saddle", "transition",
  "Clamp the thigh and enter the saddle (inside sankaku).",
  "Hold the ankle | Slide the hips under | Cross the legs | Triangle the leg",
  "They step out.",
  "leg trapped", "angle inside-space",
  [["saddle.bottom.locked", 2, "s", "Cannot clear"], ["kguard.bottom.stalled", 3, "x", "Steps out"]],
  { g: "t.kguard-to-saddle", leg: LEG.reap });
O("kguard.bottom.entered", "to-ashi", "K-guard to outside ashi", "transition",
  "Enter the ashi garami by putting the outside leg behind their knee.",
  "Hold the ankle | Swing the leg | Foot on hip",
  "They step out.",
  "leg trapped", "angle inside-space",
  [["ashi.bottom.entangled", 3, "s", "Cannot clear"], ["kguard.bottom.stalled", 3, "x", "Steps out"]],
  { g: "t.kguard-to-ashi" });
O("kguard.bottom.entered", "matrix-back", "Spin to their back", "back-take",
  "Use the K-guard hook to spin behind them.",
  "Pull the ankle | Rotate under | Grip the waist | Hook",
  "They sit on you.",
  "weight on near leg", "angle chain",
  [[X.backSeatbelt, 2, "s", "Is spun"], [X.turtleTop, 2, "p", "Turns to turtle"], ["kguard.bottom.stalled", 3, "x", "Steps out"]]);
O("kguard.bottom.entered", "reset", "Release and seat", "reset",
  "If it fails, return to seated.",
  "Release | Sit up",
  "They engage.",
  "none", "distance",
  [["open.bottom.seated", 3, "s", "Rests"], ["open.bottom.passer-engaged", 2, "x", "Engages"]]);
B("kguard.bottom.entered", "heel-hook", "Heel hook directly from K-guard", "ill",
  "Heel hooks are banned in IBJJF white and K-guard has no heel control.",
  "Enter ashi or saddle and use ADCC rules.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });
B("kguard.bottom.entered", "knee-torque", "Twist the knee with the K shin", "dang",
  "Twisting the knee with the shin risks injury.",
  "Use the hook for control only.");

O("kguard.bottom.stalled", "reshape-ashi", "Re-shape to ashi", "transition",
  "Move to the ashi hook.",
  "Hold the ankle | Re-hook | Foot on hip",
  "They pass.",
  "ankle grip", "angle",
  [["ashi.bottom.entangled", 2, "s", "Is trapped"], [X.sideFlat, 3, "x", "Passes"]],
  { g: "t.kguard-to-ashi" });
O("kguard.bottom.stalled", "reset-seated", "Hip out and reset", "retention",
  "A K-guard that is being stepped out of has no entries left; hip out and re-seat before the passer circles.",
  "Hip out | Sit | Feet on hips",
  "They cut through the gap while you sit.",
  "gap", "frames hip-mobility",
  [["open.bottom.seated", 3, "s", "Cannot cut"], [X.sideFlat, 3, "x", "Passes"]]);
B("kguard.bottom.stalled", "hang-on", "Hang onto the leg with your arms", "low",
  "Hanging onto a leg without hooks gets you dragged.",
  "Re-hook or reset.");

// ======================================================================================================
// X-GUARD
// ======================================================================================================
S("xguard.bottom.set", "xguard.bottom", "X-guard: hooks set", "you", 0,
  "You are under their hips with your outside foot behind their knee, inside leg hooked on the thigh, one hand on the ankle and one on the far thigh. They are standing.",
  "Lift with the hooks and pull the ankle: sweep before they sit back.",
  "kuzushi angle fulcrum distance", ["outside hook behind knee | inside hook | ankle grip", "standing | weight on one leg"]);
S("xguard.bottom.they-stepping", "xguard.bottom", "X-guard: they step back and sit", "them", 2,
  "They sit their hips back and turn their foot out to strip the hook, with a hand on your shin. Your hook is half off and your hips are being turned flat.",
  "Switch to SLX or a stand-up; do not hold the dead hook.",
  "distance frames hip-mobility angle", ["hook half off | ankle grip", "sitting hips back | foot turned out"]);
S("xguard.top.caught", "xguard.top", "Standing in X-guard", "them", 2,
  "They are under your hips with hooks on your leg and an ankle grip. Your weight is on one leg and your arms are free but your hips are near their head.",
  "Free the leg before the lift: sit your hips back and strip the ankle.",
  "weight-distribution distance posture-base", ["hands on their head or shoulders", "X hooks | ankle grip"]);
T("xguard.bottom.they-stepping", "pass", "Strip the hook and pass", 3, X.sideFlat, "They push your knee and step across.", "to-slx-from-x tsu-x");
T("xguard.top.caught", "sweep", "Sweep you", 3, X.mountFlat, "They lift your leg and pull your ankle.", "free-the-leg sit-back-sprawl");
T("xguard.top.caught", "slx", "Convert to SLX", 2, "slx.top.caught", "They slide an arm under your knee and switch the hook.", "free-the-leg sit-back-sprawl");

O("xguard.bottom.set", "x-sweep", "X-guard sweep", "sweep",
  "Lift with the hooks and pull the ankle to knock them over.",
  "Pull the ankle toward you | Lift with the outside hook | Kick the inside leg | Come up on top",
  "They sit back and strip.",
  "ankle in hand | their weight on the near leg", "kuzushi fulcrum angle",
  [["open.top.standing", 3, "s", "Is swept"], [X.sideTop, 1, "s", "Is swept and you come beside"], ["xguard.bottom.they-stepping", 3, "x", "Steps back"]],
  { g: "t.xguard-sweep" });
O("xguard.bottom.set", "to-slx-from-x", "X-guard to SLX", "transition",
  "Switch the hooks to SLX.",
  "Hold the ankle | Slide the hips | Thread",
  "They step out.",
  "ankle grip", "angle distance",
  [["slx.bottom.entered", 3, "s", "Is trapped"], ["xguard.bottom.they-stepping", 3, "x", "Strips"]],
  { g: "t.xguard-to-slx" });
O("xguard.bottom.set", "tsu-x", "Technical stand-up from X", "sweep",
  "Stand up while holding their leg.",
  "Hold the ankle | Post | Stand | Face them",
  "They sit on you.",
  "space", "hip-mobility distance",
  [[X.stand, 2, "s", "Cannot stop"], ["xguard.bottom.they-stepping", 3, "x", "Sits on your hips"]]);
O("xguard.bottom.set", "reset-x", "Release and reseat", "reset",
  "Releasing a stripped X-guard and sitting up avoids being flattened under a standing passer with no hooks.",
  "Release the ankle and hook | Post a hand and sit up | Put your feet back on their hips | Re-set your grips",
  "They follow you down and pin your knees.",
  "none", "distance",
  [["open.bottom.seated", 3, "s", "Rests"], ["open.bottom.passer-engaged", 2, "x", "Engages"]]);
B("xguard.bottom.set", "heel-hook", "Heel hook from X-guard", "ill",
  "Heel hooks are banned in IBJJF white and X-guard has no heel control.",
  "Learn entanglement and ADCC rules.", { g: "s.inside-heel-hook", leg: LEG.adccOnly });
B("xguard.bottom.set", "lift-with-arms", "Lift with your arms only", "low",
  "Without the hooks leading the lift you are just pulling a heavy leg.",
  "Lift with the hooks.");

O("xguard.bottom.they-stepping", "to-slx-from-x", "Switch to SLX", "transition",
  "When the X hooks are being stripped, sliding the outside leg behind the knee keeps the leg controlled on the other side.",
  "Keep the ankle grip | Slide your outside leg behind the knee | Thread the inside foot to the hip | Re-pinch the knee line",
  "A slow switch lets them step the leg free.",
  "ankle grip", "angle",
  [["slx.bottom.entered", 2, "s", "Is trapped"], [X.sideFlat, 3, "x", "Passes"]],
  { g: "t.xguard-to-slx" });
O("xguard.bottom.they-stepping", "tsu-x", "Stand up", "sweep",
  "Standing with the ankle grip converts the X-guard into a single-leg clinch when the sweep is not there.",
  "Keep the ankle grip and post the free hand | Lift the hips and bring the free foot under you | Stand and face them with the knee line between you",
  "They sit on your hips or snap your head as you rise.",
  "space", "hip-mobility distance",
  [[X.stand, 3, "s", "Cannot stop"], [X.fhBottom, 2, "c", "Snaps your head"]]);
B("xguard.bottom.they-stepping", "hold-dead-hook", "Hold the dead hook", "low",
  "A stripped hook is just a leg pulling; they pass around it.",
  "Switch or stand.");

O("xguard.top.caught", "free-the-leg", "Free the leg from X-guard", "escape",
  "Strip the ankle and step out.",
  "Peel the ankle grip | Sit your hips back | Free the knee | Step out",
  "They hold on.",
  "grips not locked", "distance weight-distribution",
  [[X.stand, 3, "s", "Is stripped"], ["xguard.top.caught", 2, "x", "Keeps the hooks"], [X.mountFlat, 1, "c", "Sweeps you"]],
  { g: "t.xguard-defense" });
O("xguard.top.caught", "sit-back-sprawl", "Sprawl onto them", "posture",
  "Sit your hips back to take the weight off.",
  "Sprawl your hips | Post hands | Pin their head",
  "They take the hips.",
  "hooks not locked", "weight-distribution pressure",
  [["open.top.standing", 2, "s", "Is flattened"], ["xguard.top.caught", 2, "x", "Keeps hooks"], ["slx.top.caught", 2, "c", "Changes to SLX"]]);
O("xguard.top.caught", "step-over-pass", "Step the trapped leg over and pass", "pass",
  "X-guard needs the trapped leg in front of their hooks; back-stepping it over their bottom leg takes the lift away and turns the escape into a pass.",
  "Turn the trapped knee out and pull the ankle to your hip | Post your free foot beside their head | Back-step the trapped leg over their bottom hook | Circle to their side and settle",
  "A back-step before the ankle is free twists your knee and re-loads the X.",
  "knee turned out | their hooks shallow",
  "knee-line angle posture-base",
  [[X.sideTop, 3, "s", "Cannot follow the back-step"], ["xguard.top.caught", 3, "x", "Re-hooks as you step"], [X.mountFlat, 1, "c", "Sweeps you during the step"]],
  { g: "t.xguard-defense" });
O("xguard.top.caught", "tap-reset", "Tap and restart", "reset",
  "If the X-guard has already lifted you and their sweep is landing, tapping the reset is unnecessary; this is for a locked ankle or knee under the hooks.",
  "Tap clearly if a lock is set | Keep the trapped knee still | Stand and reset",
  "Do not fight a set leg lock to avoid being swept.",
  "a lock is set",
  "position-first",
  [[X.stand, 1, "s", "Releases immediately on the tap"]]);
B("xguard.top.caught", "pull-straight-back", "Pull the leg straight back", "low",
  "Pulling straight back without freeing the hook just tows them along and gets you swept.",
  "Strip the grip first.");
B("xguard.top.caught", "kick-down", "Kick down on their face", "ill",
  "Kicking or stomping is illegal.",
  "Strip the grip.");
