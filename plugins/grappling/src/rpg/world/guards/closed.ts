import { B, LEG, O, S, T, TERM, X } from "./dsl.ts";

// ======================================================================================================
// CLOSED GUARD, bottom
// ======================================================================================================
S("closed.bottom.posture-broken", "closed.bottom", "Closed guard: their posture is broken", "you", 0,
  "Your ankles are crossed high on their back and your hands pull their head (or head and one wrist) to your chest. Their elbows are bent, forearms on your torso, hips close. This is the window: it closes the moment you stop pulling or they straighten their spine.",
  "Keep the posture broken with your legs and shoulders, then attack before they rebuild it.",
  "posture-base isolate angle head-position", ["head control (two hands behind head or head-and-wrist) | ankles crossed high | knees pinching their ribs", "forearms on your chest | hands trying to post near your hips"]);
S("closed.bottom.they-postured", "closed.bottom", "Closed guard: they posture up", "them", 1,
  "They are on their knees with a tall spine, hands on your hips, biceps or thighs, elbows tight to their ribs. Your guard is open to a hip push, a stand-up or a stack, and you cannot reach their head.",
  "Do not just hang on: break the posture again or attack the posted arms.",
  "posture-base frames isolate distance", ["ankles crossed (low on their back) | hands on their biceps or wrists", "both hands on your hips or biceps | knees under their glutes | upright"]);
S("closed.bottom.wrist-control", "closed.bottom", "Closed guard: wrist control on a posted arm", "you", 0,
  "One of their hands is posted on your hip or chest and you have both hands on that wrist, your hips shifted slightly toward the controlled arm. Their other hand is free and their spine is only half upright.",
  "Isolate the arm: control the wrist, then choose kimura, armbar, omoplata or arm-drag back.",
  "isolate elbow-knee angle grip-hierarchy", ["two hands on one wrist | legs closed | hips angled", "one posted wrist | one free hand on your hip or thigh"]);
S("closed.bottom.overhook-angle", "closed.bottom", "Closed guard: overhook and angle", "you", 0,
  "You have sat up onto one elbow/hand with an overhook on their near arm, hips shifted about 45 degrees off their centreline and your head tight to their ribs. Their arm is pinned against your chest and their weight is on that side.",
  "The angle is the position: attack the trapped arm (omoplata, armbar) or take the back before they square up.",
  "angle isolate alignment fulcrum", ["overhook on near arm | head against their ribs | hips turned about 45 degrees | closed legs", "trapped near arm | free far hand posting or reaching for your hip"]);
S("closed.bottom.head-low", "closed.bottom", "Closed guard: their head is low", "you", 1,
  "They dropped their head forward (trying to stack, or reacting to your pull) so their chin is near your chest line. You can reach the back of their neck and wrap their head with one arm; their posting arm may be inside.",
  "Wrap the neck with the elbow high before they pull their head back out.",
  "head-position isolate inside-space", ["one arm around their neck (chin strap or elbow high) | closed legs", "head forward | one arm trapped or posted"]);
S("closed.bottom.stacked", "closed.bottom", "Closed guard: stacked", "them", 2,
  "They drove forward and lifted your hips toward your shoulders, their weight on your upper back and their knees sliding to the mat beside your hips. Your guard is closed but your frames are gone and the pass is only a few seconds away.",
  "Release the stack: turn your hips toward a shoulder, open the legs on your terms or attack with the triangle before they clear the legs.",
  "frames hip-mobility pressure alignment", ["ankles crossed | hands on their hips or biceps", "hands on mat or hips | hips over your chest | weight driving forward"]);
T("closed.bottom.they-postured", "stand-open", "Stand and pry the guard open", 3, "closed.bottom.they-opening", "They plant a foot, lift one knee and push your thigh down with an elbow in your leg.", "break-posture-climb wrist-control-grips open-guard-retain");
T("closed.bottom.they-postured", "stack-it", "Stack you with a hip drive", 2, "closed.bottom.stacked", "They walk their knees tight to your hips and push their hips forward, hands pinning your hips or thighs.", "break-posture-climb wrist-control-grips");
T("closed.bottom.they-postured", "hip-push-open", "Push the knees apart and pass to half or side", 2, X.sideFlat, "Elbows drive into your inner thighs while their head is in the middle.", "open-guard-retain break-posture-climb");
T("closed.bottom.stacked", "walk-over", "Walk around to pass", 3, X.sideFlat, "They clear your legs by sliding a knee off your hip and walking toward your head.", "unstack-hip-turn kick-through spin-to-turtle triangle-from-stack");
T("closed.bottom.stacked", "smash-pass-ns", "Smash the legs and move to north-south", 1, X.nsBottom, "They hold your knees together, lower their chest and shuffle toward your head.", "unstack-hip-turn kick-through spin-to-turtle");


S("closed.bottom.they-opening", "closed.bottom", "Closed guard: they are standing up to open you", "them", 2,
  "They are up on one foot (or both) inside your closed legs, hands on your thighs or knees, trying to break your ankles apart and step out. Your hips are on the mat, your legs still wrap them but your frames are weak.",
  "Open on your terms before they do: feet on the hips, hips mobile, or scramble up while they are balanced on one foot.",
  "frames distance hip-mobility kuzushi", ["ankles crossed (about to be pried) | hands on their wrists", "hands on your knees | one foot up | back straight"]);
T("closed.bottom.they-opening", "step-through", "Open the legs and pass the knees", 3, X.sideFlat, "Their elbow drives down on your thigh while their hips turn away from your knee.", "feet-on-hips technical-stand-up reclose-guard");
T("closed.bottom.they-opening", "knee-slide-half", "Slide a knee through to half guard", 2, "halfg.bottom.flattened", "Their knee wedges at the hip and their weight shifts onto your thigh.", "feet-on-hips reclose-guard slx-from-opening");
O("closed.bottom.they-opening", "feet-on-hips", "Put your feet on the hips and sit up", "retention",
  "Opening first lets your feet and hands frame the hips, so the pass has to beat a guard.",
  "Release the ankles, plant both feet on their hips | Sit up and grab wrists or knees | Keep your knees in front of you | Push the hips away to make space",
  "A slow feet placement leaves your knees pinned together.",
  "their hips within reach", "frames distance",
  [["open.bottom.feet-on-hips", 4, "s", "Cannot step through your feet"], ["open.bottom.passer-engaged", 3, "p", "Gets a grip on your knees while you sit up"], [X.sideFlat, 1, "c", "Steps through your open knees"]]);
O("closed.bottom.they-opening", "reclose-guard", "Squeeze and re-close the guard", "posture",
  "If the ankles are not yet apart, recover the lock and pull them back to you.",
  "Squeeze the knees and drag your hips back to their waist | Recross the ankles high | Pull their head down",
  "They step out while you chase the lock and you pass the half-way.",
  "ankles not yet broken", "posture-base pressure",
  [["closed.bottom.posture-broken", 2, "s", "Is pulled down as the legs close"], ["closed.bottom.they-postured", 3, "x", "Pushes the knees apart and stays upright"], [X.sideFlat, 1, "c", "Steps out and passes"]]);
O("closed.bottom.they-opening", "technical-stand-up", "Technical stand-up while they stand", "sweep",
  "As they stand and commit weight to your thighs, you can sit up, post a hand and stand with them, a self-sweep.",
  "Open the guard and place a hand behind your hip | Lift the hips and bring the far foot under you | Stand up while keeping an eye on their hands | Re-engage hand fighting",
  "They grab a leg or your head while you stand.",
  "their hands not on your head | space to sit up", "kuzushi hip-mobility",
  [[X.stand, 3, "s", "Cannot catch your leg"], [X.fhBottom, 2, "c", "Snaps down your head while you stand"], [X.sideFlat, 1, "c", "Throws a leg across your hips"]]);
O("closed.bottom.they-opening", "slx-from-opening", "Hook the standing leg: single leg X", "transition",
  "A standing opponent offers a free leg: grab the ankle, put the foot on the hip and enter SLX.",
  "Open the legs, catch the near ankle with both hands | Put the other foot on the hip | Slide the hips out and sit up under the knee | Thread the leg to SLX",
  "If they step across or back, you end up without a hook.",
  "their weight on the near foot", "distance angle",
  [["slx.bottom.entered", 3, "s", "Cannot clear the leg"], ["open.bottom.ankle-grip", 3, "p", "Pulls the leg back but you hold the ankle"], [X.sideFlat, 1, "c", "Steps around your feet"]]);
B("closed.bottom.they-opening", "hold-ankles-locked", "Squeeze hard with locked ankles", "low",
  "They have leverage with their elbows at your knees; a squeeze only delays the open and tires you for your next move.",
  "Open on your terms.");
B("closed.bottom.they-opening", "triangle-standing", "Throw the triangle while they stand", "low",
  "Their head is too far away and the base is too wide; reaching puts your legs in their hands.",
  "Wait until they are low or off balance.");

// Options: posture-broken
O("closed.bottom.posture-broken", "triangle", "Triangle choke", "submission",
  "Their arm is already across your hips if you pull the posture and trap one arm in/out; the triangle works best against a flexible white belt's strong legs and is the main finish from broken posture.",
  "Pull head down and push one of their wrists across your centreline | Open the closed ankles, shoot the leg over the shoulder on the arm that is inside | Hook that foot under the back of the other knee, squeeze knees, pull head down | Angle the hips to 45 degrees and finish by squeezing knees with the head pulled to your hip",
  "Misjudging the angle exposes you to a stack or to posture-out; triangle with both arms in is a slow squeeze.",
  "their head pulled down | one arm in, one arm out | hips mobile", "isolate angle alignment",
  [["closed.bottom.tap-triangle", 4, "s", "Cannot posture out; one arm trapped across the neck"], ["closed.bottom.stacked", 3, "c", "Stacks you, lifting your hips over your shoulders", "Pull the head down and angle sooner."], ["closed.bottom.they-postured", 3, "x", "Postures straight up and strips the leg over the shoulder"], ["closed.bottom.overhook-angle", 1, "p", "Pulls the trapped arm out; you convert to an angle"]],
  { g: "t.closed-triangle" });
O("closed.bottom.posture-broken", "armbar", "Armbar from closed guard", "submission",
  "When their near arm is across your body and their head is pinned down, the armbar is the natural pairing with the triangle: whichever way they defend (arm out vs arm in) feeds the other.",
  "Control the wrist with both hands and pull the head down | Open the legs, pivot on the hip toward the controlled arm, put the far leg across the face | Squeeze your knees together on the arm, thumb up, pinch your thighs | Raise your hips against their elbow to finish",
  "Dropping the head control early lets them stack or pull the arm out; pushing the legs apart loses the armbar.",
  "their wrist controlled | head pinned down | hips off the mat to pivot", "elbow-knee fulcrum angle isolate",
  [["closed.bottom.tap-armbar-guard", 4, "s", "Cannot pull the arm out through the thighs"], ["closed.bottom.stacked", 2, "c", "Stacks, clasping hands and lifting the hips"], ["closed.bottom.they-postured", 3, "x", "Pulls the arm out and postures straight"], ["closed.bottom.overhook-angle", 2, "p", "Defends with a hug of the arm; you take the angle instead"]],
  { g: "t.closed-armbar" });
O("closed.bottom.posture-broken", "arm-drag-back", "Arm drag to the back", "back-take",
  "A tight head pull gives you an arm-drag to the back: it's the follow-up when they defend the triangle and armbar by posting hard.",
  "Pull their wrist across your body with one hand, other hand gripping the triceps | Open the guard and slide your hips to the side, outside the dragged arm | Come up onto your near elbow, tie a seatbelt and take the back | Insert the hooks when you can pull them down to your hip",
  "Slow hip exit lets them square their shoulders back; opening the guard too early gives them the pass.",
  "their arm across your centreline | hips mobile", "angle isolate chain",
  [[X.backSeatbelt, 3, "s", "Gets pulled across and cannot turn in"], [X.backHooks, 1, "s", "Turns away, giving both hooks"], ["closed.bottom.they-postured", 3, "x", "Pulls their arm back and postures"], [X.sideFlat, 1, "c", "Counters the open guard by passing around your hips"]],
  { g: "t.closed-armdrag-back" });
O("closed.bottom.posture-broken", "sit-to-overhook", "Sit up to the overhook angle", "transition",
  "Without a finish, make the angle: sitting up turns a symmetrical posture fight into an arm trap.",
  "Hold the head with one arm and feed the other arm over their near arm | Plant the far elbow/hand and sit up on it | Shift hips to the overhook side and close your head against their ribs | Re-lock closed legs",
  "Sitting up with their head free exposes you to a guillotine-style neck wrap or a quick stack.",
  "head control | one overhook available", "angle isolate head-position",
  [["closed.bottom.overhook-angle", 4, "s", "Cannot get the near arm out in time"], ["closed.bottom.they-postured", 3, "x", "Postures and drags the arm out as you sit"], ["closed.bottom.stacked", 1, "c", "Drives their weight onto you as you sit"]]);
O("closed.bottom.posture-broken", "grip-wrist", "Strip to a wrist control", "grip",
  "A stalling posture break loses value fast. A wrist control gives you a two-on-one on an arm.",
  "Slide one hand from the head to their wrist | Pin the wrist to your hip or chest with the other hand | Bring hips toward that arm | Keep legs closed",
  "Giving up the head tie lets them come up half way; the free hand may post on your hip.",
  "their forearm within reach", "grip-hierarchy isolate",
  [["closed.bottom.wrist-control", 4, "s", "Cannot retract the wrist"], ["closed.bottom.they-postured", 4, "x", "Pulls the wrist away as soon as your hand leaves the head"]]);
O("closed.bottom.posture-broken", "hold-and-tire", "Hold their head down and wait", "wait",
  "A cheap way to hold posture while you breathe and check the situation, but not a plan; you must go somewhere within a few breaths.",
  "Keep both hands behind their head or neck | Squeeze with the legs to hold the hips close | Keep your elbows tight, think about your next grip",
  "They will work their hips back and break your legs open.",
  "head control", "posture-base pressure",
  [["closed.bottom.posture-broken", 2, "p", "Settles and rests but stays inside"], ["closed.bottom.they-postured", 4, "x", "Cycles their hips back and builds posture"]]);
B("closed.bottom.posture-broken", "triangle-two-arms-in", "Triangle with both of their arms inside your legs", "low",
  "With both forearms inside there is no gap for the triangle: you cannot get your leg over the shoulder and only squeeze their wrists on your thigh.",
  "Push one arm across your body first (a one-in-one-out entry).");
B("closed.bottom.posture-broken", "chin-crank", "Pull down on the chin or crank with hands behind the head", "ill",
  "Cranking the neck with the hands interlocked behind the head loads the cervical spine, and neck cranks are banned under IBJJF white-belt rules and not taught as a finish in any of the rulesets in this app.",
  "Use the head control only to break posture; finish with a triangle or armbar.", { g: "s.chin-strap-crank", leg: LEG.never });
B("closed.bottom.posture-broken", "armbar-elbow-tight", "Armbar with their elbow tight to the ribs", "miss",
  "Their arm bent and pinned at the ribs gives nothing to extend: you drop your hips and lose the angle.",
  "Pull their wrist across your body to straighten the elbow, or drag their elbow across the centreline first.");
T("closed.bottom.posture-broken", "drop-head", "They drop their head to stack", 2, "closed.bottom.head-low", "Their chin drops toward your chest as they drive forward", "triangle armbar sit-to-overhook");

// they-postured
O("closed.bottom.they-postured", "break-posture-climb", "Climb the legs up and break posture", "posture",
  "Hip and leg pressure move your hips up their back so their head is forced forward; this is the first fix whenever they are upright.",
  "Squeeze your legs and pull your hips up (slide your butt toward them) | Climb the crossed ankles up toward the shoulder blades | Grab the wrists or biceps and pull the elbows toward your hips | Drop back with head control",
  "Climbing too high lets the ankles slip, giving them a free hip.",
  "legs closed | their hands on your hips", "posture-base pressure isolate",
  [["closed.bottom.posture-broken", 4, "s", "Cannot hold their spine upright against your hips"], ["closed.bottom.they-postured", 3, "x", "Keeps their back straight and wriggles the hips back"], ["closed.bottom.they-opening", 2, "c", "Starts standing up while you climb"]]);
O("closed.bottom.they-postured", "hip-bump", "Hip-bump sweep", "sweep",
  "If their hands are posted on your hips or the mat with a tall posture, the sit-up and bump takes their base away.",
  "Post the left hand on the mat and sit up, turn the shoulders | Reach across their back with the other arm, a tight underhook | Bring hips over, outside the shoulder | Bump the hips with a hard push, finish to the mount",
  "Only works if they cannot post their far hand; if they do you may give up your back.",
  "their weight forward | one arm trapped or posted | closed legs", "kuzushi angle fulcrum",
  [[X.mountTop, 3, "s", "Is swept when their base arm is trapped"], ["closed.bottom.wrist-control", 2, "p", "Posts a hand; you catch the wrist"], ["closed.bottom.they-postured", 3, "x", "Sprawls back and keeps their base"], ["closed.bottom.stacked", 1, "c", "Drives forward and stacks you"]],
  { g: "t.closed-hip-bump" });
O("closed.bottom.they-postured", "scissor", "Scissor sweep", "sweep",
  "Your hips at 90 degrees give a knee-and-shin lever. Good when they are upright and posted on one side.",
  "Hold the wrist/underhook, hips angled to the side | Open the guard, bottom shin across their belly, top leg out | Pull the arm, drive the top leg down, kick the bottom leg back | Sit up to the mount as they roll over",
  "If they sprawl back, you get your leg trapped and passed.",
  "their weight forward | arm controlled or underhook", "kuzushi angle fulcrum",
  [[X.mountTop, 3, "s", "Is swept when their weight is forward"], ["closed.bottom.they-opening", 3, "x", "Steps back, leaving you in an open guard"], [X.sideFlat, 1, "c", "Passes around the shin"]],
  { g: "t.closed-scissor" });
O("closed.bottom.they-postured", "flower-sweep", "Flower (pendulum) sweep", "sweep",
  "A same-side arm trap and a leg pendulum roll them over the trapped side; it is the highest-percentage closed-guard sweep when they post one hand.",
  "Trap their near wrist against your chest and keep the elbow high | Open the guard, put the same-side foot on their hip and shrimp to the angle | Hook your other arm under their far knee | Swing the same-side leg wide and chop the far knee across as you pull the trapped arm | Roll over the trapped side and settle in mount",
  "Releasing the trapped arm lets them post; a weak pendulum just opens your guard.",
  "one arm trapped | same-side foot on the hip | far knee within reach", "kuzushi angle fulcrum",
  [[X.mountTop, 4, "s", "Cannot post on the trapped arm as the leg swings"], [X.sideTop, 2, "p", "Rolls to the hip and you settle beside"], ["closed.bottom.they-opening", 3, "x", "Steps back and pulls the arm free"], [X.sideFlat, 2, "c", "Posts the free hand and passes around the swing"]],
  { g: "t.closed-scissor" });
O("closed.bottom.they-postured", "wrist-control-grips", "Take the wrist and control the posted arm", "grip",
  "Their hands on your hips are the targets: grab the wrist, then the other attacks follow.",
  "Cup the wrist with both hands, pull toward your chest | Turn hips toward that arm | Keep ankles crossed | Look for kimura, armbar, hip bump",
  "Chasing the wrist wastes energy; if they pull away you drop your own posture.",
  "their hand on you", "grip-hierarchy isolate",
  [["closed.bottom.wrist-control", 4, "s", "Cannot clear the wrist"], ["closed.bottom.they-postured", 3, "x", "Rips the wrist free"], ["closed.bottom.stacked", 1, "c", "Drives hips forward as you reach"]]);
O("closed.bottom.they-postured", "open-guard-retain", "Open and retain with feet on the hips", "retention",
  "When they stand to open you, open first on your terms: feet on hips, hands on wrists, so they have to pass an active guard.",
  "Unlock and put both feet on their hips | Push the hips away and set up wrist control | Sit up to a seated guard | Keep your knees between you",
  "A late reaction means they step through your knees to a pass.",
  "their hips within foot reach", "frames distance",
  [["open.bottom.seated", 4, "s", "Cannot step through your feet and knees"], ["closed.bottom.they-opening", 2, "x", "Presses your knees wide as you open"], [X.sideFlat, 1, "c", "Steps through"]],
  { g: "t.closed-to-open" });
B("closed.bottom.they-postured", "guillotine-upright", "Guillotine when they are upright with their head up", "low",
  "With a straight neck and tall posture you cannot reach under the chin, and reaching leaves you open to being stacked.",
  "Wait until their head dips toward your chest, e.g. when they stack.");
B("closed.bottom.they-postured", "triangle-from-posture", "Triangle with their posture upright", "miss",
  "Their head is too far away to angle the legs over the shoulder and your reaching legs just open the guard.",
  "Break posture first with the leg climb and head control.");
B("closed.bottom.they-postured", "hold-closed-passive", "Hold the guard and just squeeze", "low",
  "A passive closed guard against a posted opponent lets them choose when to open the legs; the time you wait is time they spend on a stack.",
  "Combine the squeeze with a break-posture attempt.");
B("closed.bottom.they-postured", "pull-head-on-ankles", "Pull on their head after crossing your ankles over their shoulders", "dang",
  "Attacking while their hands clamp your thighs (a spine bend) risks a back strain for you, and a flexible white belt is not protected from a stacked neck.",
  "Reset posture; use the leg climb.");

// wrist-control
O("closed.bottom.wrist-control", "kimura", "Kimura from guard (figure-four)", "submission",
  "Their hand posted on your hip (or chest) is a kimura target. Sit up and trap the wrist, get the figure-four, then use your hips.",
  "Sit up on the elbow, control the wrist with the far hand | Pass the near arm over their arm and grab your own wrist (figure-four) | Hip out and sit up toward their back | Rotate the arm behind their back to finish",
  "If they straighten the arm and post their spine they may drop their weight and pass your guard, or you may be swept from the overhook.",
  "their wrist pinned | their elbow bent | hips mobile", "isolate fulcrum angle",
  [["closed.bottom.tap-kimura", 3, "s", "Cannot unbend the shoulder in time"], ["closed.bottom.overhook-angle", 2, "p", "Pulls the hand out but you stay at the angle"], ["closed.bottom.they-postured", 3, "x", "Straightens the arm and posts back"], ["closed.bottom.stacked", 1, "c", "Drives their hips into your legs and stacks"]],
  { g: "t.closed-kimura" });
O("closed.bottom.wrist-control", "armbar", "Armbar off the wrist control", "submission",
  "When the arm straightens in defense of the kimura, pivot into the armbar.",
  "Pull the wrist into your chest and bring the head down | Put a foot on the hip, cut the other leg across the face | Pinch the knees, thumbs up | Lift the hips to finish",
  "Their posture can break out if you open the legs without the head down.",
  "their elbow within reach | hips mobile", "elbow-knee fulcrum angle",
  [["closed.bottom.tap-armbar-guard", 3, "s", "Fails to retract the elbow"], ["closed.bottom.they-postured", 3, "x", "Postures and pulls the arm out"], ["closed.bottom.stacked", 2, "c", "Stacks you as the legs open"]],
  { g: "t.closed-armbar" });
O("closed.bottom.wrist-control", "omoplata", "Omoplata", "submission",
  "When they pull the arm back, their shoulder is trapped by your leg: the omoplata stays as an option.",
  "Pin their wrist, open the guard on that side | Swing the leg across the back and over the shoulder | Sit up, pushing the hips toward the head | Pull the arm with your hand and push your hips forward to finish",
  "Passing as they roll forward; the roll-out puts you on your back or on your side.",
  "wrist controlled | head pinned or forward", "angle fulcrum isolate",
  [["closed.bottom.tap-omoplata", 3, "s", "Cannot roll out of the shoulder lock"], ["closed.bottom.overhook-angle", 2, "p", "Posts and pulls the arm free"], ["closed.bottom.stacked", 2, "c", "Rolls forward and stacks you"], [X.sideFlat, 1, "c", "Goes through your open hips to pass"]],
  { g: "t.closed-omoplata" });
O("closed.bottom.wrist-control", "arm-drag-back", "Arm drag to the back", "back-take",
  "A wrist control gives the arm drag: they posted on you.",
  "Drag the wrist across your chest | Bring the other hand to the triceps | Slide hips out to the side and come up behind their arm | Seatbelt and climb to the back",
  "Opening the guard gives them half-guard like passes.",
  "arm pinned | hips mobile", "angle isolate chain",
  [[X.backSeatbelt, 3, "s", "Drags across and loses the angle"], ["closed.bottom.they-postured", 3, "x", "Pulls the arm back"], [X.turtleTop, 1, "p", "Turns away to turtle; you ride"]],
  { g: "t.closed-armdrag-back" });
B("closed.bottom.wrist-control", "bicep-slicer", "Bicep slicer", "ill",
  "The bicep slicer is a compression lock and is banned under IBJJF white-belt rules (graph: illegal IBJJF white and submission-only; legal ADCC).",
  "Compete under ADCC rules or in an open-mat no-restriction setting.", { g: "s.bicep-slicer", leg: LEG.adccOnly });
B("closed.bottom.wrist-control", "cross-collar", "Cross-collar choke", "miss",
  "It needs a gi collar to grip; this is a no-gi syllabus, so there is nothing to hold. Gi-only.",
  "Gi training only.", { g: "s.cross-collar" });
B("closed.bottom.wrist-control", "loop-choke", "Loop choke", "miss",
  "It needs a deep gi collar grip to roll the forearm across the neck; no-gi has no collar. Gi-only.",
  "Gi training only.", { g: "s.loop" });
B("closed.bottom.wrist-control", "wrist-lock", "Crank the wrist", "ill",
  "Attacking the wrist as a joint is illegal in IBJJF; it also lets them retain the arm and strip your grip.",
  "Use the wrist as a handle for kimura/armbar.", { g: "s.wrist-lock", leg: LEG.ankle });

// overhook-angle
O("closed.bottom.overhook-angle", "omoplata", "Omoplata from the angle", "submission",
  "With the near arm overhooked and hips turned, the shoulder is exposed to your leg.",
  "Pull the trapped arm to your hip, swing the near leg over the shoulder | Sit up and bring your hips forward over their back | Control the far hip with your hand | Finish with a pull on the arm and your hips forward",
  "A forward roll from them removes the shoulder and you can end up flat.",
  "overhook | their hands not clamped on your shin", "angle fulcrum isolate",
  [["closed.bottom.tap-omoplata", 3, "s", "Has no outlet from the shoulder lock"], ["closed.bottom.stacked", 2, "c", "Stacks or posts hard to relieve the shoulder"], ["closed.bottom.they-postured", 3, "x", "Pulls the arm out"]],
  { g: "t.closed-omoplata" });
O("closed.bottom.overhook-angle", "gogoplata", "Climb the leg for the gogoplata", "submission",
  "With the near arm overhooked and the hips already off the centreline, the high leg is available: slide the shin across the throat, not the jaw, and pull the head into it. It is legal but needs hip mobility; treat it as a chain option, not a force.",
  "Keep the overhook on the near arm | Bring the near leg high over the shoulder and slide the shin or instep across the front of the throat | Clasp your hands behind their head or on your shin | Pull the head down into the shin and, if needed, bring the other leg over the back of the head",
  "If the shin lands on the jaw or the hip mobility fails, cranking the neck is a foul and they can stack; switch to the triangle, omoplata or armbar.",
  "overhook on the near arm | hips off the centreline | shin can cross the throat",
  "angle isolate head-position",
  [["closed.bottom.tap-gogoplata", 2, "s", "Cannot strip the shin before the head is pulled in"], ["closed.bottom.overhook-angle", 3, "p", "the shin lands on the jaw and you keep the angle"], ["closed.bottom.stacked", 2, "c", "stacks you as the leg climbs"], ["closed.bottom.they-postured", 2, "x", "postures back and clears the shin"]],
  { g: "s.gogoplata" });
O("closed.bottom.overhook-angle", "back-take", "Crab ride to the back", "back-take",
  "Exit the angle toward their back: scoot to the side and tie the seatbelt.",
  "Open the guard, put the outside foot on the mat | Hip up and follow with the shoulder behind their near arm | Tie the seatbelt and bring your hips behind them | Pull in the hooks",
  "They roll to the guard side and you lose the angle.",
  "angle established | hips mobile", "angle chain",
  [[X.backSeatbelt, 3, "s", "Cannot turn in fast enough"], [X.backHooks, 1, "s", "Gives both hooks as they turn away"], [X.turtleTop, 2, "p", "Turns to turtle and you ride"], ["closed.bottom.they-postured", 2, "x", "Steps around and postures"]],
  { g: "t.closed-armdrag-back" });
O("closed.bottom.overhook-angle", "armbar", "Armbar from the angle", "submission",
  "When they defend the omoplata, the arm is straight over your torso: take the armbar.",
  "Hold the wrist, open the legs and pivot | Put one leg over the face | Squeeze the knees, thumb up | Lift the hips",
  "Their roll-out can reverse you into the stack.",
  "wrist | head pinned", "elbow-knee fulcrum angle",
  [["closed.bottom.tap-armbar-guard", 3, "s", "Cannot extract the elbow"], ["closed.bottom.stacked", 2, "c", "Stacks"], ["closed.bottom.they-postured", 2, "x", "Pulls the arm out"]],
  { g: "t.closed-armbar" });
O("closed.bottom.overhook-angle", "reclose-flat", "Recentre to closed guard", "reset",
  "If the angle is lost, return to a safe base.",
  "Turn the hips square | Lock the ankles high | Recover head control",
  "Passive reset gives them a posture.",
  "none", "posture-base",
  [["closed.bottom.posture-broken", 2, "s", "Stays low"], ["closed.bottom.they-postured", 3, "p", "Postures as you reset"]]);
B("closed.bottom.overhook-angle", "sit-up-no-head", "Sit up without a head tie", "dang",
  "If their head is free their arm can wrap your neck for a guillotine or front headlock as you sit up.",
  "Keep the forehead on their ribs and the overhook tight.");
B("closed.bottom.overhook-angle", "omoplata-no-hip-angle", "Omoplata with the hips still square", "miss",
  "Without a 45-degree hip angle the leg cannot swing over the shoulder; you only open the guard.",
  "Shift the hips first.");

// head-low
O("closed.bottom.head-low", "guillotine", "Guillotine from closed guard", "submission",
  "Their head forward gives the neck wrap: head in, chin strap or high elbow.",
  "Wrap the arm around the neck, forearm under the chin | Clasp your hands, elbow high | Close the guard and lock ankles high | Lean back, lift your hips and pull the elbow into your chest",
  "Poor arm position wastes the grip and they stack or pop their head out.",
  "their head forward | neck wrapped | legs closed", "head-position inside-space fulcrum",
  [["closed.bottom.tap-guillotine", 3, "s", "Cannot pull the head out"], ["closed.bottom.they-postured", 4, "x", "Pulls the head out and posts"], ["closed.bottom.stacked", 2, "c", "Stacks to relieve the neck"]],
  { g: "t.closed-guillotine" });
O("closed.bottom.head-low", "guillotine-sweep", "Hip-bump off the failed guillotine", "sweep",
  "When they posture to escape, their weight goes onto the free arm; change to the bump sweep.",
  "Drop the neck grip to an overhook on the far arm | Sit up and plant a hand | Bump through the trapped side | Finish on mount",
  "Dropping the grip lets them pop their head out and posture.",
  "head control loosening | their weight to one side", "kuzushi angle fulcrum",
  [[X.mountTop, 2, "s", "Cannot base out as the overhook pins them"], ["closed.bottom.they-postured", 4, "x", "Gets their posture back"]],
  { g: "t.closed-hip-bump" });
O("closed.bottom.head-low", "break-down", "Hold their head and re-break posture", "posture",
  "If the neck is not wrapped, use head control to settle back to the broken posture.",
  "Cup the back of the head | Pull to your chest with the legs | Recheck their arms",
  "Letting the head escape back to posture.",
  "head within reach", "posture-base head-position",
  [["closed.bottom.posture-broken", 4, "s", "Cannot lift their head"], ["closed.bottom.they-postured", 3, "x", "Pulls the head out"]]);
B("closed.bottom.head-low", "guillotine-open-legs", "Guillotine with the guard open", "low",
  "If your legs are not closed they just walk the knees around the hips and pass, and the neck pressure is only your arms.",
  "Close the guard first and use the legs and hips for power.");
B("closed.bottom.head-low", "gogoplata", "Gogoplata from a low head", "low",
  "The gogoplata needs a trapped arm, high hips and flexibility; from a low head with the hips flat it is mostly a way to lose position when the shin does not go across the throat.",
  "Learn the guillotine and triangle first, or climb to the high guard in the overhook angle.", { g: "s.gogoplata" });

// stacked
O("closed.bottom.stacked", "unstack-hip-turn", "Turn the hips to unstack", "escape",
  "A stack is escaped by pointing your hips at a shoulder, not by pushing against the weight.",
  "Frame a hand on their hip, other hand on their shoulder | Turn your chest toward one knee and drive the hip off the mat | Slide your hips out to the side | Recover your guard (open or half)",
  "A late turn gets you flattened into a side control pass.",
  "legs still bound or open | a gap on one hip", "hip-mobility frames alignment",
  [["open.bottom.seated", 3, "s", "Cannot hold the stack as you slip your hips"], ["halfg.bottom.underhook", 2, "p", "Catches a knee and drives to half"], [X.sideFlat, 3, "x", "Keeps pressure and walks around"]]);
O("closed.bottom.stacked", "triangle-from-stack", "Triangle from the stack", "submission",
  "Flexibility is an asset: from the stack, slide the shin across the neck and angle.",
  "Open the guard and place the shin on their shoulder | Hook the foot behind your knee | Walk the hips out to the side | Squeeze with the knees",
  "Their weight on your hips ends the angle; you flatten.",
  "one of their arms across your centreline", "angle isolate",
  [["closed.bottom.tap-triangle", 2, "s", "Is caught in the gap"], [X.sideFlat, 3, "c", "Clears the leg and passes"], ["closed.bottom.they-postured", 1, "x", "Pulls the head out and rocks back"]],
  { g: "t.closed-triangle" });
O("closed.bottom.stacked", "kick-through", "Kick through to the far side", "escape",
  "Open one leg at a time and drive it to the mat to escape the stack.",
  "Unlock the ankles, post the far foot | Drive the near hip toward the mat | Kick the legs through the gap | Turn to the knees or to guard",
  "If they keep the weight on you, you roll over to your back.",
  "a gap at the hip", "hip-mobility frames",
  [[X.turtleBottom, 2, "s", "Cannot follow your hip"], ["open.bottom.seated", 2, "p", "Lets you recover"], [X.sideFlat, 3, "x", "Smashes the legs"]]);
O("closed.bottom.stacked", "spin-to-turtle", "Spin out to turtle", "escape",
  "From a deep stack, rolling to your knees is safer than waiting for the pass.",
  "Unlock the ankles, tuck chin | Turn to the shoulder and post both hands | Land on knees with elbows tight | Come up to turtle",
  "You give up the back or the front headlock if they follow.",
  "legs free", "hip-mobility posture-base",
  [[X.turtleBottom, 3, "s", "Cannot stay on the hips as you turn"], [X.fhBottom, 2, "c", "Snaps your head as you turn"], [X.backBottom, 1, "c", "Takes the back from the exposed side"]]);
B("closed.bottom.stacked", "push-head", "Push their head with both hands while stacked", "low",
  "Pushing on the head with straight arms against body weight collapses your elbows and gives them the stack.",
  "Frame on the hip and shoulder, not the head.");
B("closed.bottom.stacked", "squeeze-and-wait", "Keep squeezing the guard closed", "dang",
  "Locked ankles under a stack compress your spine and neck; waiting leads to a flat pass.",
  "Release on your terms: turn hips or triangle.");

TERM("closed.bottom.tap-triangle", "closed.bottom", "you-win", "Triangle: they tap", "Their head and one arm are inside your legs, the knees squeeze and the choke finishes with a tap.", "s.triangle");
TERM("closed.bottom.tap-armbar-guard", "closed.bottom", "you-win", "Armbar from guard: they tap", "Elbow over your hip, thumb up, hips lifted: the arm straightens and they tap.", "s.armbar-guard");
TERM("closed.bottom.tap-kimura", "closed.bottom", "you-win", "Kimura from guard: they tap", "Figure-four on their wrist, arm bent behind their back, shoulder locked: they tap.", "s.kimura");
TERM("closed.bottom.tap-omoplata", "closed.bottom", "you-win", "Omoplata: they tap", "Your leg traps the shoulder, hips forward; the shoulder lock finishes slowly and they tap.", "s.omoplata");
TERM("closed.bottom.tap-gogoplata", "closed.bottom", "you-win", "Gogoplata: they tap", "The shin or instep is across the front of the throat and your hands pull the head into it; they tap to the air choke.", "s.gogoplata");
TERM("closed.bottom.tap-guillotine", "closed.bottom", "you-win", "Guillotine: they tap", "Neck wrapped, hips lifted, elbow to your chest: choke finishes and they tap.", "s.guillotine");

// ======================================================================================================
// CLOSED GUARD, top
// ======================================================================================================
S("closed.top.postured", "closed.top", "Inside closed guard: posture up", "you", 0,
  "You are on your knees with a tall spine, hips under you, elbows tight to your ribs and your hands on their hips or thighs. Their head control is not there; their legs are closed around your waist.",
  "Keep posture and deny arm and head control; decide between opening, stacking or holding.",
  "posture-base inside-space head-position frames", ["hands on their hips | elbows inside", "ankles crossed behind your back | no head control"]);
S("closed.top.posture-broken-by-them", "closed.top", "Inside closed guard: your posture is broken", "them", 2,
  "They have two hands behind your head or neck and your chest is bent toward theirs. Your hands may be on the mat or on their chest, elbows loose. Triangle, armbar and sweeps are one step away.",
  "Posture up now or manage the arms; do not post flat hands.",
  "posture-base head-position frames isolate", ["hands loose on their chest or belt", "head control | ankles crossed high"]);
S("closed.top.arm-trapped", "closed.top", "Inside closed guard: one arm is trapped across", "them", 3,
  "Your head is low and one of your arms is across their centreline, pinned by their grip on the wrist. Their hips are rising and the legs are opening to the shoulder.",
  "Pull the arm back to your own side before the legs get over the shoulder.",
  "elbow-knee alignment isolate posture-base", ["free hand posting on their hip | head low", "wrist control | one leg ready to come over"]);
S("closed.top.standing-base", "closed.top", "Standing in closed guard", "you", 0,
  "You are on one foot with the other knee up, your hands on their knees or hips and back straight. Their legs are locked behind you and their hands are on your arms, trying to pull you down.",
  "Keep the base and break the legs without letting them grip.",
  "posture-base distance weight-distribution frames", ["hands on their thighs or hips | staggered feet", "ankles locked | hands pulling your elbows"]);
T("closed.top.posture-broken-by-them", "triangle", "Triangle", 3, "closed.top.tapped-triangle", "They pull your head down and push one of your wrists across their hip while the hips come up.", "posture-up-hands hand-fight-wrists stack-out");
T("closed.top.posture-broken-by-them", "armbar", "Armbar", 2, "closed.top.tapped-armbar-guard", "They break your posture, grab a wrist and pivot their hips toward the arm.", "posture-up-hands hand-fight-wrists stack-out");
T("closed.top.posture-broken-by-them", "hip-bump", "Hip-bump sweep", 2, X.mountFlat, "They post a hand and sit up toward you with an overhook.", "posture-up-hands hand-fight-wrists");
T("closed.top.posture-broken-by-them", "guillotine", "Guillotine", 1, "closed.top.tapped-guillotine", "A free arm slides across your neck when your head is low.", "posture-up-hands stack-out");
T("closed.top.arm-trapped", "armbar", "Armbar", 3, "closed.top.tapped-armbar-guard", "They hold your wrist to their chest and cut a leg across your face.", "elbow-tight-pull stack-defense posture-with-knee");
T("closed.top.arm-trapped", "triangle", "Triangle", 3, "closed.top.tapped-triangle", "Their shin slides over your shoulder and the hips angle.", "elbow-tight-pull stack-defense posture-with-knee");
T("closed.top.arm-trapped", "omoplata", "Omoplata", 2, "closed.top.tapped-omoplata", "They sit up, overhook your arm and swing a leg over the back.", "elbow-tight-pull stack-defense posture-with-knee");

O("closed.top.postured", "stand-open", "Stand up and open the guard", "pass",
  "Standing gives you a mechanical advantage against the closed legs.",
  "Post one foot, then the other, hands on their hips | Keep the back straight, hips forward | Push down on an inner thigh with the elbow while stepping back | Break the ankles apart and step out",
  "Stand with the hands trapped and they pull you down; a tilted spine feeds a triangle.",
  "tall posture | feet staggered", "posture-base distance weight-distribution",
  [["closed.top.standing-base", 4, "s", "Cannot stop you from standing"], ["closed.top.posture-broken-by-them", 3, "c", "Pulls you down while a foot is up"], ["closed.top.postured", 2, "x", "Holds the guard shut"]],
  { g: "t.closed-top-open" });
O("closed.top.postured", "stack", "Stack their hips", "pass",
  "A flexible opponent makes the stack hard; stack to pass when they have no frames or one leg is out.",
  "Walk your knees in tight against their hips | Lift their hips with a hug under the thighs | Keep your weight over your shoulders | Settle your hips high on their chest",
  "A stack you can't finish gets you triangled or armbarred.",
  "their frames weak | your hands on their hips", "pressure posture-base alignment",
  [["pass.stack.top.stacked", 3, "s", "Gets lifted and cannot unstack"], ["closed.top.posture-broken-by-them", 3, "c", "Pulls the head down and angles for the triangle"], ["closed.top.postured", 2, "x", "Slides the hips away"]],
  { g: "t.closed-stack" });
O("closed.top.postured", "knee-slide-open", "Knee-slide through a leg", "pass",
  "Open one of the legs by sliding a knee through the gap at the hip, to a half-guard pass.",
  "Elbow the inside of one thigh | Slide your near knee between their legs | Step the other foot out and wedge your knee | Drive your head to their ribs",
  "They trap your leg and take the underhook.",
  "tall posture | a gap at one hip", "inside-space knee-line pressure",
  [["halfg.top.crossface-underhook", 3, "s", "Cannot hold the leg locked"], ["halfg.top.underhooked", 3, "c", "Catches the underhook as the leg enters"], ["closed.top.postured", 2, "x", "Keeps their legs tight"]]);
O("closed.top.postured", "strip-grips", "Strip head and arm control", "grip",
  "Winning the hand fight reduces every attack from below.",
  "Slide your hands to their wrists | Peel their hands off your elbows | Keep your elbows inside",
  "A tilted posture while stripping loses the base.",
  "their hand on your elbow or head", "posture-base frames grip-hierarchy",
  [["closed.top.postured", 4, "s", "Cannot hold the grip"], ["closed.top.posture-broken-by-them", 3, "c", "Pulls your head down as you reach"]]);
O("closed.top.postured", "wait-and-base", "Hold the posture and wait for an opening", "wait",
  "Staying tall is sometimes the correct move; rest and watch their hips.",
  "Hold tall posture, elbows in | Hands on hips | Watch their legs and wrist control",
  "They break your posture with a ratchet and pull.",
  "none", "posture-base",
  [["closed.top.postured", 3, "p", "Rests and waits"], ["closed.top.posture-broken-by-them", 2, "c", "Breaks your posture with a pull and a kick"]]);
B("closed.top.postured", "slam", "Lift them and slam", "ill",
  "Slamming a guard puller to the mat is illegal everywhere; the graph flags it as banned in all three rulesets and it injures the training partner.",
  "Use a step-back or stack.", { g: "t.closed-slam", leg: LEG.never });
B("closed.top.postured", "can-opener", "Can opener (pull both arms behind their head)", "ill",
  "The can opener cranks the neck (graph: illegal IBJJF white and sub-only, legal in ADCC); it is a neck risk even when legal.",
  "Compete ADCC rules or use a posture and step open.", { g: "s.can-opener", leg: LEG.adccOnly });
B("closed.top.postured", "post-hands-flat", "Post both hands on the mat next to their ribs", "dang",
  "Flat hands outside their hips give them the pull-down, triangle and armbar.",
  "Keep your hands on their hips and elbows inside.");
B("closed.top.postured", "pick-the-legs-open", "Pry their ankles apart with your hands", "low",
  "A grip on the ankles with the head down gives up your posture; use the hips and elbows instead.",
  "Stand up and use the thigh push.");

O("closed.top.posture-broken-by-them", "posture-up-hands", "Posture up with hands on the hips", "posture",
  "The fundamental defence: straighten the spine against the legs.",
  "Place your hands on their hips or belt | Elbows in, chest up | Drive the hips forward and sit back on the heels | Keep your head above your hips",
  "Late posture lets them add an overhook.",
  "their arms not yet locked", "posture-base frames head-position",
  [["closed.top.postured", 4, "s", "Cannot hold the head down"], ["closed.top.arm-trapped", 2, "c", "Traps an arm as you lift"], ["closed.top.posture-broken-by-them", 3, "x", "Holds the head and pulls you back down"]]);
O("closed.top.posture-broken-by-them", "hand-fight-wrists", "Strip the wrist control", "grip",
  "Their triangle and armbar rely on the wrist grip; strip it first.",
  "Turn the palm and draw the elbow back | Grab their wrist with the other hand | Slide the arm out toward your hip | Posture up",
  "Pulling straight back gives them the armbar.",
  "your arm near but not trapped", "isolate elbow-knee posture-base",
  [["closed.top.postured", 3, "s", "Cannot hold the wrist"], ["closed.top.arm-trapped", 3, "c", "Locks the wrist and pivots"]]);
O("closed.top.posture-broken-by-them", "stack-out", "Stack and pass", "pass",
  "If they commit to the triangle, drive forward to stack and pass.",
  "Pull your trapped elbow to your chest | Drive your hips forward | Walk toward their head | Pass around the legs",
  "Stacking in a triangle just tightens the choke if the arm is trapped.",
  "triangle not yet locked", "pressure posture-base",
  [["pass.stack.top.stacked", 3, "s", "Gets stacked"], ["closed.top.tapped-triangle", 2, "c", "Locks the triangle as you stack"], ["closed.top.postured", 2, "x", "Slides the hips out and rebuilds"]]);
B("closed.top.posture-broken-by-them", "post-hand-mat", "Post your hand on the mat to stand", "dang",
  "A planted hand beside their hip straightens the elbow and sets up armbar and triangle.",
  "Keep the hands on the hips or belt.");
B("closed.top.posture-broken-by-them", "pull-head-back", "Pull your head back with your neck muscles", "low",
  "Neck strength is not enough against two hands and the legs; you waste energy and tilt forward.",
  "Posture with the spine and hips.");

O("closed.top.arm-trapped", "elbow-tight-pull", "Pull the elbow back to your ribs", "escape",
  "Taking the trapped arm back to your own centre is the priority.",
  "Make a fist and rotate the palm toward your hip | Pull the elbow back to your ribs | Drive your chest forward and up | Keep your head high",
  "Pulling slowly lets them finish the angle.",
  "no leg over the shoulder yet", "elbow-knee alignment isolate",
  [["closed.top.postured", 3, "s", "Cannot hold the wrist"], ["closed.top.tapped-armbar-guard", 3, "c", "Pivots into the armbar"], ["closed.top.arm-trapped", 2, "x", "Keeps the grip"]]);
O("closed.top.arm-trapped", "stack-defense", "Stack to relieve the triangle", "escape",
  "Drive your weight forward over their hips so the angle is gone.",
  "Walk your knees in, lift your hips | Drive their legs toward their head | Pull the arm back | Look at the ceiling to avoid the choke",
  "A late stack leaves the choke tight.",
  "their legs not yet crossed", "pressure posture-base",
  [["pass.stack.top.stacked", 3, "s", "Gets stacked"], ["closed.top.tapped-triangle", 3, "c", "Finishes the triangle"], ["closed.top.postured", 2, "p", "Gives up the arm and lets you posture"]]);
O("closed.top.arm-trapped", "posture-with-knee", "Posture and step a knee out", "posture",
  "Change the line of the angle by changing your base; step a knee beside their hip.",
  "Sit back on the heels, keep elbow in | Step the near knee to the side | Pull your arm back | Turn your hips toward the trapped side",
  "Lifting your head without pulling the arm gets you armbarred.",
  "wrist not locked", "posture-base alignment",
  [["closed.top.postured", 2, "s", "Cannot follow the posture"], ["closed.top.tapped-omoplata", 2, "c", "Swings the leg over the shoulder"], ["closed.top.tapped-triangle", 2, "c", "Closes the triangle"]]);
B("closed.top.arm-trapped", "pull-straight-back", "Yank the arm straight back with a straight elbow", "dang",
  "A straight arm in the guard feeds the armbar and triangle.",
  "Rotate the thumb up and pull the bent elbow to the ribs.");
B("closed.top.arm-trapped", "pass-now", "Try to pass around the legs", "low",
  "Their legs are still closed over your shoulder or back; there is no pass to take.",
  "Free the arm first.");

O("closed.top.standing-base", "break-guard", "Pry the knees and step out", "pass",
  "From the standing base you can break the legs with a hip drive and escape the grip.",
  "Hands on their knees, push them toward the mat | Walk your back foot out and pivot | Pull your hips back | Step out of the legs",
  "They hug your leg as you step out.",
  "staggered feet | straight back", "distance frames weight-distribution",
  [["open.top.standing", 4, "s", "Cannot hold the legs closed"], ["closed.top.posture-broken-by-them", 2, "c", "Pulls you in as one foot leaves the mat"], ["closed.top.standing-base", 2, "x", "Locks the ankles again"]],
  { g: "t.closed-top-open" });
O("closed.top.standing-base", "sit-to-knees", "Return to the knees and reset", "reset",
  "If you lose the base, drop back to a posture on your knees.",
  "Step back down to the knee | Hands on hips | Posture up",
  "They break your posture on the way down.",
  "none", "posture-base",
  [["closed.top.postured", 3, "s", "Lets you settle"], ["closed.top.posture-broken-by-them", 2, "p", "Pulls your head as you kneel"]]);
O("closed.top.standing-base", "stack-from-stand", "Lift and stack from standing", "pass",
  "From the standing base you can sit back down with a lift: stack their hips.",
  "Grip under their thighs | Lift their hips as you lower your base | Walk the knees in | Drive forward",
  "They triangle as you stack.",
  "base wide | their hips off the mat", "pressure posture-base",
  [["pass.stack.top.stacked", 3, "s", "Gets lifted"], ["closed.top.posture-broken-by-them", 2, "c", "Pulls the head down as you bend"], ["closed.top.standing-base", 2, "x", "Slides the hips out"]],
  { g: "t.closed-stack" });
B("closed.top.standing-base", "stand-hands-on-chest", "Stand with your head forward and arms straight on their chest", "dang",
  "A forward-leaning posture while their feet hook inside gives easy off-balancing for a triangle or sweep.",
  "Stand with the back straight and hands on the hips.");
B("closed.top.standing-base", "jump-pass", "Jump back to break the ankles", "low",
  "A hop back with your hands trapped lets them follow you to the ground and take your back or triangle.",
  "Use the knee-push first.");

TERM("closed.top.tapped-triangle", "closed.top", "you-lose", "Triangle: you tap", "Their legs lock around your neck and an arm; the choke is on and you tap.", "s.triangle");
TERM("closed.top.tapped-armbar-guard", "closed.top", "you-lose", "Armbar from guard: you tap", "Your elbow is over their hips with the thumb up; the arm is straight and you tap.", "s.armbar-guard");
TERM("closed.top.tapped-omoplata", "closed.top", "you-lose", "Omoplata: you tap", "Their leg is over your shoulder; the shoulder lock tightens and you tap.", "s.omoplata");
TERM("closed.top.tapped-guillotine", "closed.top", "you-lose", "Guillotine: you tap", "Their arm is under your chin; hips lift and the choke finishes.", "s.guillotine");
