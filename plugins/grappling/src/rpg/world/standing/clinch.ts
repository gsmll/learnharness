/** Underhook / over-under clinch and bodylock clinch, including the standing back clinch (rear-standing) from both sides. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const C = "sit.stand.collar-tie";
const U = "sit.stand.underhook";
const SL = "sit.stand.single-leg";
const BL = "sit.stand.bodylock";

export function clinch(r: Region): void {
  // =====================================================================================================
  r.sit(`${U}.over-under`, "stand.underhook", "Over-under clinch (your underhook)", "contested", 1,
    "You hold one underhook with your head tight on that side; they hold the other-side underhook or an overhook on your arm. Chests are close and hips almost touch. Pummelling, hip position and who gets their head inside decide the next exchange.",
    ["right underhook", "head inside on the underhook side"], ["overhook on your underhooked arm", "their own underhook on the other side"],
    "Win the second underhook or lock the bodylock before they whizzer-and-turn.", "underhook inside-space pressure", `${U}.over-under`)
    .o("bodylock", "Close the bodylock", "grip", ["Your underhook arm can reach around their back", "Your head is inside their shoulder"],
      "Slide the underhook around their back, lock the hands low and bring the hips tight: from the bodylock the trip, the suplex and the rear clinch are all available.",
      "Locking above the belt line lets them pry the hands and hip out; locking low with your head up invites the guillotine.",
      ["Slide the underhook around the back and bring the free hand around the other side.", "Lock the hands below the ribs; palm over wrist or gable.", "Pull your hips to theirs, forehead to their chest.", "Step the inside foot between theirs for a trip base."],
      "pressure inside-space posture-base",
      [[`${BL}.front-locked`, 45, "success", "Cannot stop the lock, hips tight"],
       [`${U}.whizzered`, 25, "partial", "Whizzers the arm and fights for the head"],
       [`${U}.they-underhook`, 15, "countered", "Pummels the second arm inside and reverses the control"],
       [I.DISTANCE, 15, "stuffed", "Pushes off and resets"]], { g: "t.underhook-to-bodylock" })
    .o("ko-uchi", "Ko-uchi-gari from the underhook", "throw", ["Their weight is on the heel of the near foot", "You can drive your chest through the underhook"],
      "Drive the chest and underhook back while the foot reaps the inside heel; it works against someone pushing forward through the clinch.",
      "A failed reap leaves you with one leg raised against their overhook, easy to trip.",
      ["Drive your underhook up and back so the weight sits on the heel.", "Hook the heel from the inside with your instep.", "Follow them to the mat to land in side control."],
      "kuzushi underhook posture-base",
      [[I.SIDE_T, 28, "success", "Falls over the reap to the rear"],
       [`${U}.over-under`, 32, "stuffed", "Steps the leg out and sets the base"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps through and takes you down"],
       [`${U}.they-underhook`, 20, "countered", "Wins the underhook while you stand on one leg"]], { g: "t.ko-uchi-gari" })
    .o("harai-goshi", "Harai-goshi (sweeping hip)", "throw", ["Your underhook is deep behind their shoulder", "Their weight comes forward onto the toes"],
      "Use the underhook to pull them onto your hip, pivot in and sweep the leg: a big-reward throw with a flexible hip and good timing.",
      "Spinning too far without a lift leaves your back to them and a rear standing control on you.",
      ["Pull the underhook arm up and in, wrist or collar tie pulling across.", "Pivot with the inside foot to put your hip across their belt.", "Sweep their near leg with yours while turning the chest down and follow."],
      "kuzushi angle posture-base",
      [[I.SIDE_T, 18, "success", "Is lifted onto your hip and falls to their back"],
       [`${U}.over-under`, 25, "stuffed", "Sinks their hips back before your pivot"],
       [`${BL}.they-rear-standing`, 30, "countered", "Locks behind your hips as you turn your back"],
       [I.SIDE_B_FLAT, 27, "countered", "Steps behind your hip and counters you to the mat"]], { g: "t.harai-goshi" })
    .o("sumi-gaeshi", "Sumi-gaeshi (corner sacrifice)", "throw", ["Both feet can close the gap", "Their hips are driving forward onto your chest"],
      "Fall back and catch the thigh with your instep: it throws over your hips and lands you in a butterfly-hook position where you can sweep to the top.",
      "A half-completed fall leaves you on your back with them in half guard and your underhook trapped.",
      ["Pull the underhook down so the weight comes forward onto the toes.", "Drop your butt to the mat directly under their centre.", "Hook the inside of their far thigh with your instep and lift as you roll."],
      "kuzushi underhook hip-mobility",
      [[I.BFLY, 25, "success", "Is thrown over your lifting foot and you land in butterfly guard"],
       [I.HALF_FLAT, 25, "countered", "Sprawls forward over your hook and lands in half guard"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps around the hook and passes while you are on your back"],
       [I.CLOSED_THEY_POSTURED, 30, "partial", "Lands but keeps posture; you scoop the legs around the waist"]], { g: "t.sumi-gaeshi" })
    .o("double-underhooks", "Swim the second underhook", "transition", ["Their overhook is on the other side", "You can step the inside foot forward"],
      "Double underhooks give you the bodylock and the strongest chest-to-chest control; use it to lift them or drive them out of bounds.",
      "Swimming slowly lets them seat their overhook and trap your arm.",
      ["Strip the overhook with the elbow and bring that arm under.", "Hips in, head under their chin.", "Pull the chest to yours."],
      "underhook inside-space pressure",
      [[`${U}.double`, 40, "success", "Loses the overhook as you swim"],
       [`${U}.over-under`, 30, "stuffed", "Re-hooks the arm"],
       [`${U}.whizzered`, 15, "partial", "Whizzers both"],
       [I.FH_CAUGHT, 15, "countered", "Drops their level and ties your head"]], { g: "t.pummel-underhook" })
    .o("pull-guard-under", "Pull closed guard from the clinch", "retention", ["Your underhook and head are tight"],
      "A weak clinch can be exited with a pull: the underhook becomes a head control as you sit.",
      "The pull from an over-under leaves them standing over you with their weight forward.",
      ["Drop your hips and pull the head down with the underhook.", "Cross the ankles around the waist.", "Break posture."],
      "distance posture-base underhook",
      [[I.CLOSED_BROKEN, 35, "success", "Falls forward over you"],
       [I.CLOSED_THEY_POSTURED, 35, "partial", "Stays tall"],
       [I.OPEN_B, 15, "stuffed", "Steps back"],
       [I.SIDE_B_FLAT, 15, "countered", "Steps past the legs"]], { g: "t.pull-closed-guard" })
    .b("suplex-head", "Lift and drive them onto their head or neck", "illegal", "A suplex that lands on the head or neck is illegal for IBJJF white belts (row 26) and risks a spinal injury; lift-and-drop is a slam.", "Land beside them with the head clear, only with a cooperative partner.", { g: "t.bodylock-suplex", legal: "XXX" })
    .b("neck-crank", "Crank the neck with a locked double underhook", "illegal", "Compressing the neck with both arms behind it is a spinal lock without a choke: illegal for IBJJF white belts and in beginner open mats (can opener, full nelson).", "Use the hold for position only.", { legal: "XXX" })
    .t("whizzer-turn", "They whizzer and turn you", 30, `${U}.whizzered`, "Their overhook clamps down and their hips start to rotate", ["double-underhooks", "bodylock"])
    .t("snap", "They break the clinch and snap your head", 15, I.FH_CAUGHT, "Their level drops and they chop your elbow off their ribs", ["bodylock"]);

  // =====================================================================================================
  r.sit(`${U}.double`, "stand.underhook", "Double underhooks, head inside", "you", 0,
    "Both your arms are under theirs, hands behind their back or around the hips, head under their chin. They can only overhook your arms or pummel; you control their posture and their hips. Your weight is forward but your feet are wide.",
    ["double underhooks", "head under their chin"], ["overhooks on your arms, or pinned elbows"],
    "Convert immediately: lock the bodylock before they pummel back.", "underhook pressure inside-space")
    .o("bodylock", "Lock the bodylock", "grip", ["Your hands can meet behind them"],
      "From double underhooks lock your hands behind their hips: this holds the clinch on your terms.",
      "Hands locked high or loose let them pry them with the elbows.",
      ["Walk your hands down their back and lock the grip below the ribs.", "Chin on the chest, hips tight.", "Wide stance for the trip."],
      "pressure inside-space posture-base",
      [[`${BL}.front-locked`, 60, "success", "Cannot break the lock"],
       [`${U}.double`, 20, "stuffed", "Scoots the hips back so the grip is only half"],
       [`${U}.whizzered`, 20, "partial", "Pries one hand off and whizzers"]], { g: "t.underhook-to-bodylock" })
    .o("sumi-gaeshi", "Sumi-gaeshi", "throw", ["They are pushing forward onto you"],
      "Double underhooks are ideal for the corner sacrifice: you control both sides while you drop under.",
      "A late drop turns into a failed guard pull.",
      ["Pull both arms tight to your chest.", "Drop your hips and slide the instep under the thigh.", "Lift the leg and roll them over your head."],
      "kuzushi underhook hip-mobility",
      [[I.BFLY, 30, "success", "Is thrown to the side as you lift"],
       [I.HALF_FLAT, 25, "countered", "Sprawls and falls on you"],
       [I.CLOSED_THEY_POSTURED, 25, "partial", "Falls into your guard"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps around"]], { g: "t.sumi-gaeshi" })
    .o("tani-otoshi", "Tani-otoshi (valley drop)", "throw", ["Their weight is on their heels", "You can step a foot behind both of theirs"],
      "Slide your leg behind both of their feet and drop with your chest on theirs: the valley drop lands them flat in your half guard.",
      "If their hips are forward you land underneath them with no leg behind it.",
      ["Lift and push them back onto the heels.", "Step the inside leg behind both feet.", "Fall to the side, keep your arms tight and land in half guard on top."],
      "kuzushi pressure posture-base",
      [[I.HALF_TOP, 28, "success", "Falls over the leg onto their back"],
       [`${U}.double`, 30, "stuffed", "Steps out and keeps balance"],
       [I.HALF_FLAT, 25, "countered", "Falls with you, you land flattened underneath"],
       [I.SIDE_B_FLAT, 17, "countered", "Turns the fall and settles on top"]], { g: "t.tani-otoshi" })
    .o("trip-drive", "Outside trip and drive", "takedown", ["Your hips are tight", "One of your feet can hook their far ankle"],
      "Hook the back of their ankle with your foot and drive chest through so they trip over your leg.",
      "A crossed foot stalls the trip and you lose posture.",
      ["Step your outside foot behind their heel.", "Drive your chest into theirs, head up under the chin.", "Keep pushing as they fall and follow."],
      "pressure kuzushi posture-base",
      [[I.SIDE_T, 28, "success", "Falls over the trip"],
       [I.HALF_TOP, 12, "partial", "Falls but traps your leg"],
       [`${U}.double`, 30, "stuffed", "Posts a foot and stays up"],
       [I.SIDE_B_FLAT, 15, "countered", "Pulls you down onto the mat with the trip"],
       [`${U}.whizzered`, 15, "countered", "Switches to a whizzer and turns"]], { g: "t.bodylock-trip" })
    .b("armbar-standing", "Jump to an armbar from the clinch", "dangerous", "Jumping or falling for an armbar from double underhooks leaves you on your back with a standing opponent and no arm isolated.", "Take the position first.")
    .b("lock-high", "Lock the hands around the shoulders", "low-percentage", "Locking above their shoulder blades gives them room to drop their level and counter with a duck-under.", "Lock low, below the ribs.")
    .t("pummel", "They pummel one underhook free", 30, `${U}.over-under`, "Their elbow drives up and in on your arm", ["bodylock", "trip-drive"]);

  // =====================================================================================================
  r.sit(`${U}.they-underhook`, "stand.underhook", "They own the underhook", "them", 2,
    "Their arm is under your armpit with their head tight to your shoulder; you have an overhook or nothing. They can lock a bodylock, step in for a throw or pummel the second underhook, and your hips are being pushed back.",
    ["overhook on their arm"], ["underhook on your side", "head tight to your shoulder"],
    "Deny the second underhook and move your hips: whizzer, hip out, circle away.", "underhook inside-space posture-base")
    .o("whizzer", "Whizzer and head control", "frame", ["Your arm is over theirs, not under"],
      "A clamped overhook kills their underhook leverage and lets you push their head down for a snap or a spin.",
      "A weak whizzer with your head low gets you chin-strapped.",
      ["Clamp the overhook tight with the elbow against their ribs.", "Drive your forehead into their cheek on the whizzer side.", "Step the hips out to the outside."],
      "frames head-position posture-base",
      [[`${U}.whizzered`, 45, "success", "Cannot trap the second arm"],
       [`${BL}.they-front-locked`, 20, "countered", "Locks the bodylock in spite of the whizzer"],
       [`${U}.they-underhook`, 20, "stuffed", "Digs deeper"],
       [I.SIDE_B_FLAT, 15, "countered", "Trips you backwards"]])
    .o("pummel-back", "Pummel your arm under theirs", "grip", ["Your arm is not trapped by their elbow"],
      "Swim under their arm: if you can replace the underhook you turn the clinch.",
      "Pummelling slowly gives them the bodylock.",
      ["Open the elbow and slide it under.", "Head inside, hips in.", "Drive up."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 40, "success", "Lose the underhook battle"],
       [`${U}.they-double`, 25, "countered", "Win the second hook"],
       [`${U}.they-underhook`, 35, "stuffed", "Keep the underhook"]], { g: "t.pummel-underhook" })
    .o("circle-out", "Hip out and circle away", "escape", ["Their arm is not locked around your waist"],
      "Pivot away from the underhook side to take their hips out of line and break the clinch.",
      "Turning your back gives them the bodylock from behind.",
      ["Push their head with your overhook hand and turn the hips away.", "Take a big step on the outside.", "Square back to them."],
      "angle posture-base distance",
      [[I.DISTANCE, 40, "success", "Releases as you turn"],
       [`${N}.beside-them`, 20, "success", "Loses the angle, you end at their side"],
       [`${BL}.they-rear-standing`, 25, "countered", "Locks behind your hips"],
       [`${U}.they-underhook`, 15, "stuffed", "Follows with the underhook"]])
    .o("pull-guard-defend", "Sit to open guard", "retention", ["Their hands are not locked", "You can sit without your legs being trapped"],
      "Sitting out can escape the clinch before the bodylock and trip land.",
      "Falling into their underhook gives them the pass.",
      ["Drop the hips and post a hand.", "Feet in their hips.", "Frame the head."],
      "frames distance hip-mobility",
      [[I.OPEN_B, 35, "success", "Lets go as you sit"],
       [I.SIDE_B_FLAT, 25, "countered", "Steps past"],
       [I.HALF_FLAT, 25, "countered", "Falls on you"],
       [I.CLOSED_THEY_POSTURED, 15, "partial", "Steps in and you close the guard"]])
    .b("pull-head-up", "Lift their head with your overhook arm", "low-percentage", "Their head is tight to your shoulder and their neck is strong: pulling it up only gives them a stronger underhook position.", "Frame the chin or hip out.")
    .b("sprawl-into", "Sprawl as if it were a shot", "missing-prerequisite", "There is no shot to sprawl: dropping your hips into the clinch lets them lift you to a bodylock.", "Use hip-out or whizzer instead.")
    .t("bodylock", "They lock the bodylock", 40, `${BL}.they-front-locked`, "Their underhook hand starts to slide around your back", ["whizzer", "circle-out"])
    .t("trip", "They hit a throw or trip", 30, I.SIDE_B_FLAT, "Their inside leg steps behind your heel or hip", ["whizzer", "circle-out"])
    .t("second", "They get the second underhook", 30, `${U}.they-double`, "Their other hand swims inside your elbow", ["whizzer", "pummel-back"]);

  // =====================================================================================================
  r.sit(`${U}.they-double`, "stand.underhook", "They have double underhooks", "them", 3,
    "Both of their arms are under yours with their head under your chin. You cannot pummel and your back is exposed to a bodylock; a throw or trip is about to happen. Your hips and head are the only tools left.",
    ["overhooks pinned"], ["double underhooks", "head under chin"],
    "Break the lock before the bodylock closes: head, hips, then feet.", "head-position posture-base hip-mobility")
    .o("head-post", "Post the forehead and hips back", "frame", ["Their head is under your chin"],
      "Posting your forehead on theirs and pushing your hips back keeps the lock from closing and lets you sprawl a trip.",
      "Overpushing leaves you with a straight arm fall.",
      ["Drive your forehead into their shoulder or head.", "Throw the hips back, wide base.", "Strip a hand as they stall."],
      "head-position frames posture-base",
      [[`${U}.they-underhook`, 35, "partial", "Loses one hook"],
       [`${BL}.they-front-locked`, 35, "countered", "Closes the lock anyway"],
       [I.SIDE_B_FLAT, 30, "countered", "Trips you backward"]])
    .o("sit-guard", "Sit to guard", "retention", ["Their hands are not yet locked"],
      "Sitting out before the lock avoids the trip and gets you a defended guard.",
      "They may fall on you into a half-guard.",
      ["Drop your hips and post a hand.", "Feet inside their hips.", "Hands on their head."],
      "frames distance hip-mobility",
      [[I.OPEN_B, 30, "success", "Gives space and lets you sit"],
       [I.HALF_FLAT, 40, "countered", "Falls with you into half"],
       [I.SIDE_B_FLAT, 30, "countered", "Steps past"]])
    .o("fall-sumi", "Counter with a sumi-gaeshi", "throw", ["Their weight is forward", "You can drop under their hips"],
      "A sacrifice drops you under their hips before they can lift: if timed, they roll over your head.",
      "A late drop is simply a flat back with a heavy opponent on you.",
      ["Drop your hips and hook the thigh with the instep.", "Roll back, lift.", "Follow."],
      "kuzushi hip-mobility underhook",
      [[I.BFLY, 20, "success", "Rolls over"],
       [I.HALF_FLAT, 35, "countered", "Sprawls on you"],
       [I.SIDE_B_FLAT, 30, "countered", "Passes on the way"],
       [I.CLOSED_THEY_POSTURED, 15, "partial", "Stays heavy and you scoop them in"]], { g: "t.sumi-gaeshi" })
    .b("tug-of-war", "Pull your arms out straight", "low-percentage", "Their lock holds the arms: pulling straight back moves you into the bodylock and exposes your hips.", "Use head post and hip movement.")
    .b("lift-them", "Pick them up", "dangerous", "At 145 lb lifting a double-underhooked heavier opponent breaks your back.", "Drop the base and go to guard.")
    .t("lift", "They lift you into a trip or suplex", 40, I.SIDE_B_FLAT, "Their hips drop under yours and their grips tighten", ["head-post", "sit-guard"])
    .t("lock", "They lock the bodylock", 40, `${BL}.they-front-locked`, "The hands meet behind your back", ["head-post"])
    .t("hips-out", "They drive you out of position", 20, I.SIDE_B_FLAT, "Their hips drive forward and you walk backward", ["sit-guard"]);

  // =====================================================================================================
  r.sit(`${U}.whizzered`, "stand.underhook", "Whizzer battle", "contested", 1,
    "One of you has an underhook while the other clamps it with a whizzer (overhook) and drives the head down. Tight heads, hips pushing, nobody is square. The player whose head is inside and whose hips are lower decides.",
    ["whizzer or underhook"], ["whizzer or underhook"],
    "Hips under hips, head on the right side: then turn the corner or spin out.", "underhook head-position posture-base")
    .o("spin-out", "Spin out behind", "back-take", ["Their whizzer arm is clamped on yours but their hips are forward"],
      "Turn the hip out under the whizzer and step to their back: the whizzer's pressure becomes your leverage.",
      "A half-spin hands them a bodylock from behind.",
      ["Block their head with your forearm.", "Step the near foot behind their near foot.", "Turn your chest to their back and lock the seatbelt."],
      "angle back-line hip-mobility",
      [[I.SEATBELT, 20, "success", "Whizzer is torn off and you are behind"],
       [`${BL}.rear-standing`, 30, "partial", "Turns away and you lock from behind standing"],
       [`${U}.whizzered`, 30, "stuffed", "Holds the whizzer"],
       [`${BL}.they-rear-standing`, 20, "countered", "Spins faster and gets behind you"]])
    .o("turn-corner", "Turn the corner on a single leg", "takedown", ["Your underhook side leg can be picked up", "Your head is on the inside"],
      "Drop the level with the underhook and pick the near leg: a single leg out of a clinch is a safer entry than from distance.",
      "Dropping with your head on the outside is a guillotine or illegal single with the head outside.",
      ["Underhook, then lower your hips.", "Slide your head to the inside of their near thigh and wrap the leg.", "Stand up and drive the leg back."],
      "head-position kuzushi underhook",
      [[`${SL}.head-inside`, 35, "success", "Whizzer collapses as you drop"],
       [`${SL}.hopping`, 20, "partial", "Hops and keeps the whizzer"],
       [I.FH_CAUGHT, 25, "countered", "Wraps your head as you drop"],
       [`${U}.whizzered`, 20, "stuffed", "Sprawls out of the shot"]], { g: "t.level-change-single" })
    .o("bodylock-from-whizzer", "Break the whizzer and lock the body", "grip", ["Your underhook is deep"],
      "Peeling the whizzer off with your free hand lets you reach the lock.",
      "Peeling slowly lets them turn behind you.",
      ["Strip the whizzer with your free hand pushing the elbow.", "Close the lock around the waist.", "Hips tight."],
      "underhook pressure inside-space",
      [[`${BL}.front-locked`, 40, "success", "Loses the whizzer grip"],
       [`${U}.whizzered`, 30, "stuffed", "Holds the grip"],
       [`${U}.they-underhook`, 30, "countered", "Pummels the underhook inside"]], { g: "t.underhook-to-bodylock" })
    .o("break-clinch", "Break the clinch and circle", "reset", ["Your head is not trapped"],
      "Stepping out of the whizzer resets without taking damage.",
      "A rushed break gives them the snap.",
      ["Push the head away and step back.", "Square your stance.", "Re-engage on your terms."],
      "distance angle posture-base",
      [[I.DISTANCE, 60, "success", "Lets go"],
       [I.FH_CAUGHT, 20, "countered", "Snaps as you step"],
       [`${U}.they-underhook`, 20, "countered", "Keeps the underhook"]])
    .b("turtle-up", "Drop to your knees to escape", "low-percentage", "Dropping to the knees gives up the stand-up fight and you start in the weakest position.", "Circle out or pull guard.")
    .b("neck-press", "Press the neck with the whizzer arm", "illegal", "A neck crank without a choke is illegal for IBJJF white belts.", "Use the whizzer for head control only.", { legal: "XXX" })
    .t("pummel", "They pummel the second underhook", 30, `${U}.they-underhook`, "Their free arm swims inside your elbow", ["bodylock-from-whizzer", "break-clinch"]);

  // =====================================================================================================
  // BODYLOCK
  r.sit(`${BL}.front-locked`, "stand.bodylock", "Front bodylock, you lock", "you", 0,
    "Your hands are locked low around their waist, your head is on their chest or ribs and your hips are tight. They are bent at the waist, trying to whizzer and push your head. You are inside their stance; nothing is wasted.",
    ["bodylock below the ribs", "head on their chest"], ["whizzer or pushing your head"],
    "Pick a finish before they pummel: trip, suplex without head-drive, or go behind.", "pressure inside-space posture-base")
    .o("outside-trip", "Outside trip", "takedown", ["Your hips are tight", "You can put a foot behind their heel"],
      "Step behind the heel and drive: this is the safest bodylock finish for a small player.",
      "If they hop they step back and you are on one leg with a head in your face.",
      ["Pull your hips in and lift them slightly onto the toes.", "Step the outside foot behind their near heel.", "Drive your chest through them to the mat and follow."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 35, "success", "Is driven back over the trip"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg between yours"],
       [`${BL}.front-locked`, 25, "stuffed", "Posts a foot and keeps their base"],
       [I.SIDE_B_FLAT, 15, "countered", "Pulls you down with the fall"],
       [`${U}.whizzered`, 10, "countered", "Breaks the lock with a whizzer"]], { g: "t.bodylock-trip" })
    .o("lift-and-turn", "Lift and turn to the back", "back-take", ["Their weight is on your chest", "Their feet are off or light"],
      "A short lift that turns them away takes you behind them standing.",
      "A lift without hips tight is a back strain.",
      ["Lift with your legs, keep the hips under.", "Turn your hips and shoulders to rotate them.", "Land behind them and lock the seatbelt."],
      "back-line pressure posture-base",
      [[`${BL}.rear-standing`, 40, "success", "Is turned in the air"],
       [`${BL}.front-locked`, 30, "stuffed", "Sits hips back"],
       [`${BL}.they-front-locked`, 30, "countered", "Locks you back"]])
    .o("bodylock-suplex", "Bodylock suplex (controlled)", "throw", ["Your weight is under theirs", "They are not heavier than you by a lot", "You can land beside them, never on their head"],
      "A real throw in judo and wrestling: the lift-and-arch lands them on their back beside you. It is legal if the head and neck are not driven into the mat and it is not a slam.",
      "A slam is illegal in IBJJF white belt, ADCC Opens and beginner submission-only; a suplex on the head risks a serious injury, and at 145 lb you can be crushed on the landing.",
      ["Lock tight, thighs under their hips.", "Lift with your legs and arch back with your chest, turning your shoulder slightly.", "Land to the side, keep their head away from the mat, follow to side control."],
      "kuzushi posture-base pressure",
      [[I.SIDE_T, 15, "success", "Is lifted and falls beside you"],
       [I.HALF_FLAT, 25, "countered", "Sprawls their hips back and lands on you"],
       [`${BL}.front-locked`, 35, "stuffed", "Stays heavy; you cannot lift"],
       [I.SIDE_B_FLAT, 25, "countered", "Lands on top as the lift fails"]], { g: "t.bodylock-suplex" })
    .o("tani-otoshi", "Tani-otoshi", "throw", ["Weight on the heels", "You can step behind both feet"],
      "Slide your leg behind both their feet and fall to the side keeping the bodylock: they drop into your half guard.",
      "Falling without the lock leaves you flat and bent.",
      ["Drive them back onto the heels.", "Step the inside leg behind their feet.", "Fall together, you on top."],
      "kuzushi pressure posture-base",
      [[I.HALF_TOP, 28, "success", "Falls with the leg trapped"],
       [`${BL}.front-locked`, 30, "stuffed", "Steps out"],
       [I.HALF_FLAT, 25, "countered", "Spins on top"],
       [I.SIDE_B_FLAT, 17, "countered", "Lands you flat and passes"]], { g: "t.tani-otoshi" })
    .o("kata-guruma", "Switch to a kata-guruma (fireman's carry)", "throw", ["Their arm is over your shoulder", "Your head can go under their armpit"],
      "When they whizzer, drop under the arm and lift across the shoulders: a standard judo reply that works with a lower centre of gravity.",
      "The lift at 145 lb is heavy; a stalled lift is a pinned back.",
      ["Drop your head under their whizzer arm and wrap the near leg.", "Lift onto your upper back and shoulders, not your neck.", "Throw them to the side and follow."],
      "kuzushi head-position posture-base",
      [[I.SIDE_T, 20, "success", "Is lifted off balance"],
       [`${SL}.hopping`, 25, "partial", "Hops away and drags you"],
       [I.FH_CAUGHT, 30, "countered", "Wraps your head as you drop"],
       [I.SIDE_B_FLAT, 25, "countered", "Collapses on top"]], { g: "t.kata-guruma" })
    .o("go-behind", "Slide behind and lock the seatbelt", "back-take", ["Their hips are turning away", "Your hands can slide from lock to seatbelt"],
      "Release the lock on one side, slide to the hip and take the seatbelt.",
      "Releasing the lock gives them a free hand.",
      ["Step to the side.", "Slide the outside arm over the shoulder.", "Pull the chest to the back."],
      "back-line angle position-first",
      [[I.SEATBELT, 30, "success", "Cannot recover the angle"],
       [`${BL}.rear-standing`, 30, "partial", "Spins away"],
       [`${BL}.front-locked`, 25, "stuffed", "Squares up"],
       [I.FH_CAUGHT, 15, "countered", "Snaps your head as the lock opens"]], { g: "t.fh-go-behind" })
    .b("heel-hook-trip", "Trip into a reaping entanglement", "illegal", "Reaping the knee while falling is illegal for IBJJF white belts (row 19) and tears knees.", "Trip with the leg behind the heel instead.", { legal: "XLL" })
    .b("head-in-hip", "Lock with your head on their hip and outside", "dangerous", "Bodylocks with the head outside leave your neck to a guillotine and a front headlock.", "Head on the chest or ribs, hips tight.")
    .t("whizzer", "They break the lock with a whizzer", 25, `${U}.whizzered`, "Their elbow slides over your arm", ["go-behind", "kata-guruma"]);

  // =====================================================================================================
  r.sit(`${BL}.they-front-locked`, "stand.bodylock", "They have a front bodylock on you", "them", 2,
    "Their hands are locked around your waist, their head is on your chest and their hips are tight to yours. They are one step from a trip, a lift or a go-behind. You are bent at the waist with your elbows inside.",
    ["hands on their shoulders or head"], ["bodylock around your waist", "head on your chest"],
    "Break the lock with hips back and a whizzer before the trip: post the head, spread the base.", "posture-base head-position hip-mobility")
    .o("sprawl-hips", "Push the hips back and spread the base", "frame", ["Their lock is not yet tight"],
      "Dropping your hips and widening the base makes you heavy and breaks their lift.",
      "Overleaning gives them a front headlock.",
      ["Push their head and shoulders with straight arms.", "Walk your feet wide and drop the hips.", "Strip the lock with your elbows."],
      "posture-base frames weight-distribution",
      [[`${U}.whizzered`, 35, "success", "Loses the lock"],
       [`${BL}.they-front-locked`, 30, "stuffed", "Holds the grip"],
       [I.SIDE_B_FLAT, 20, "countered", "Trips you anyway"],
       [I.DISTANCE, 15, "success", "Releases"]])
    .o("whizzer", "Whizzer and underhook", "grip", ["Your arm can get over theirs"],
      "A whizzer on one side and the head control lets you turn their hips and escape.",
      "A whizzer without head control leaves you with only one arm.",
      ["Slide the overhook over their arm and clamp.", "Drive your head into their cheek.", "Step the outside leg away."],
      "underhook head-position frames",
      [[`${U}.whizzered`, 45, "success", "Lock broken on that side"],
       [`${BL}.they-front-locked`, 25, "stuffed", "Holds"],
       [I.SIDE_B_FLAT, 30, "countered", "Trips"]])
    .o("pull-guard-locked", "Sit to guard with the lock on", "retention", ["Their hands are not locked around your thighs"],
      "A controlled sit gives up the standing fight but stops the throw.",
      "They fall on you and open the pass.",
      ["Drop your hips and hook the legs around their waist.", "Pull the head down.", "Lock the ankles."],
      "distance posture-base frames",
      [[I.CLOSED_THEY_POSTURED, 30, "success", "Falls into your guard"],
       [I.CLOSED_BROKEN, 10, "success", "Falls forward"],
       [I.HALF_FLAT, 30, "countered", "Falls on you"],
       [I.SIDE_B_FLAT, 30, "countered", "Steps past"]])
    .o("kata-guruma-counter", "Counter with a kata-guruma or cross-wrap", "throw", ["Their arm is over your shoulder"],
      "Their bodylock leaves an arm over your shoulder: drop under it and lift.",
      "Dropping into a lock invites a trip.",
      ["Duck under the arm.", "Wrap the near leg.", "Lift and throw."],
      "kuzushi head-position posture-base",
      [[I.SIDE_T, 15, "success", "Is lifted"],
       [`${SL}.hopping`, 30, "partial", "Hops"],
       [I.SIDE_B_FLAT, 35, "countered", "Counters and lands on top"],
       [I.FH_CAUGHT, 20, "countered", "Wraps your head"]], { g: "t.kata-guruma" })
    .b("spiral-neck", "Push their head with your forearm across the throat", "illegal", "A forearm on the throat or a neck crank is illegal for IBJJF white belts and open mats.", "Press the shoulder or forehead instead.", { legal: "XXX" })
    .b("turn-back", "Turn your back", "dangerous", "Turning from a front bodylock gives them the back.", "Whizzer and hip out instead.")
    .t("trip", "They trip or lift you", 40, I.SIDE_B_FLAT, "Their hips drive in and one foot steps behind your heel", ["sprawl-hips", "whizzer"])
    .t("back", "They slip behind", 30, `${BL}.they-rear-standing`, "Their lock moves to your hip and their feet step around", ["whizzer"])
    .t("suplex", "They lift and suplex", 30, I.HALF_FLAT, "Their legs bend and their back arches", ["sprawl-hips"]);

  // =====================================================================================================
  r.sit(`${BL}.rear-standing`, "stand.bodylock", "You are behind them, standing", "you", 0,
    "You stand chest to their back with your arms locked around their waist or in a seatbelt; they are bent forward trying to turn or peel your hands. You control their hips; their weight is on their toes.",
    ["bodylock or seatbelt behind them"], ["peeling your hands, hips back"],
    "Take them down to the back: trip or pull to the hooks before they turn in.", "back-line pressure position-first")
    .o("pull-to-hooks", "Sit and pull them into the hooks", "back-take", ["Your arms are locked tight", "Their weight is on your chest"],
      "Pull them back as you sit so you land in a seatbelt with at least one hook.",
      "If they turn as you fall they end on top of you.",
      ["Lift their hips slightly.", "Sit to your hip and roll them onto your side with the seatbelt.", "Insert the near hook as they fall and then the far."],
      "back-line position-first pressure",
      [[I.SEATBELT, 40, "success", "Falls with you"],
       [I.HOOKS, 10, "success", "Drops flat and both hooks go in"],
       [`${BL}.they-rear-standing`, 20, "reversal", "Turns in the air and ends on top"],
       [`${N}.beside-them`, 30, "stuffed", "Breaks the lock and escapes to the side"]], { g: "t.seatbelt-to-hooks" })
    .o("trip-to-turtle", "Trip them to turtle", "takedown", ["Your hips are tight", "You can step across their heel"],
      "A trip from behind puts them on their hands and knees with you on top riding.",
      "Falling forward onto your own hands loses the lock.",
      ["Step your outside foot behind their heel.", "Pull them back and drive their hips.", "Fall into the ride."],
      "pressure back-line position-first",
      [[I.TURTLE_RIDING, 45, "success", "Falls to the hands and knees"],
       [`${BL}.rear-standing`, 30, "stuffed", "Steps out"],
       [`${N}.beside-them`, 25, "countered", "Spins and breaks free"]])
    .o("lift-and-drop", "Lift and drop on their knees", "takedown", ["Both feet are on the mat", "Their weight is on your arms"],
      "A short lift that drops them on their knees at your feet is a legal way to bring them down if it is a controlled drop and not a slam.",
      "Dropping them forcefully on the head is a slam: illegal in IBJJF white belt, ADCC Opens and beginner open mats.",
      ["Lock tight.", "Lift only inches.", "Release and step as they land on the knees."],
      "pressure back-line weight-distribution",
      [[I.TURTLE_RIDING, 35, "success", "Falls to the knees"],
       [`${BL}.rear-standing`, 40, "stuffed", "Holds their posture"],
       [`${BL}.they-rear-standing`, 25, "reversal", "Turns the drop"]])
    .o("seatbelt-pull-down", "Pull them down in the seatbelt", "back-take", ["You can pull them off their feet"],
      "Standing back control is held by pulling them off balance; go to the mat with the seatbelt.",
      "A half-pull lets them step out.",
      ["Shoulder tight.", "Pull them off.", "Fall to your side."],
      "back-line pressure position-first",
      [[I.SEATBELT, 40, "success", "Pulled to the mat"],
       [`${N}.beside-them`, 30, "stuffed", "Breaks free"],
       [I.TURTLE_RIDING, 30, "partial", "Falls forward to their knees"]])
    .b("choke-standing", "Choke from behind while standing without the hooks", "low-percentage", "Their hips and weight can still turn; the choke from standing seldom finishes and the arm is exposed to a counter throw.", "Take them to the mat with the seatbelt first.")
    .b("jump-on-back", "Jump on their back with both hooks", "dangerous", "A jump places your legs outside theirs and exposes your hips to a roll that puts you on the bottom; it is also prohibited as a flying move in beginner open mats.", "Sit and pull into the hooks.")
    .t("turn-in", "They turn into you and pummel", 35, `${N}.beside-them`, "Their hand strips your wrist and their hips rotate", ["pull-to-hooks"])
    .t("peel", "They peel your hands and step out", 30, I.DISTANCE, "Their fingers work on your hand grip", ["pull-to-hooks"]);

  // =====================================================================================================
  r.sit(`${BL}.they-rear-standing`, "stand.bodylock", "They are behind you, standing", "them", 3,
    "They stand chest to your back with a bodylock or seatbelt; you are bent forward with your hips back. They can take you to the mat with a trip or pull you into hooks. Your base and your hands are your only tools.",
    ["peeling their hands"], ["bodylock or seatbelt from behind"],
    "Break the grip and turn in: strip the hands, hip out and face them before they get down.", "back-line hip-mobility posture-base")
    .o("strip-hands", "Strip the locked hands", "frame", ["Their hands are not tight around the waist"],
      "Peel the top wrist or hand; never bend back the fingers.",
      "Pulling with straight arms leaves your head exposed.",
      ["Grab the top wrist with both hands.", "Peel and drive your elbow back.", "Turn the hips."],
      "frames hip-mobility grip-hierarchy",
      [[`${N}.beside-them`, 35, "success", "Loses the lock"],
       [`${BL}.they-rear-standing`, 30, "stuffed", "Re-locks"],
       [I.BACK_ON, 25, "countered", "Pulls you to the mat"],
       [I.TURTLE_TURTLED, 10, "countered", "Drives you to your knees"]])
    .o("turn-in", "Turn in and underhook", "escape", ["Their hips are not fully behind yours"],
      "Rotating to face them with an underhook turns the clinch back to a front clinch.",
      "A slow turn gives them the seatbelt.",
      ["Post a forearm on their hip.", "Pivot the near foot and swing the hips.", "Underhook as you face them."],
      "hip-mobility underhook posture-base",
      [[`${U}.over-under`, 40, "success", "Cannot stop the turn"],
       [`${BL}.they-rear-standing`, 25, "stuffed", "Follows"],
       [I.BACK_ON, 25, "countered", "Locks as you turn"],
       [I.TURTLE_TURTLED, 10, "countered", "Drives you down"]])
    .o("sit-to-guard-back", "Sit to the side and recover guard", "escape", ["You are not already fully on their hooks"],
      "Sitting before the hooks go in puts you on the mat on your terms.",
      "They can still follow into the seatbelt.",
      ["Drop your hips.", "Roll to your side.", "Face them."],
      "hip-mobility distance frames",
      [[I.OPEN_B, 25, "success", "Cannot follow"],
       [I.BACK_ON, 45, "countered", "Follows into the seatbelt"],
       [I.TURTLE_TURTLED, 30, "partial", "You end on your knees"]])
    .o("hand-fight-chin", "Tuck the chin and protect the neck", "frame", ["Your chin is not yet under their arm"],
      "While standing they cannot choke you but a seatbelt is one step from it.",
      "A passive defence lets them go to the mat.",
      ["Chin to the chest.", "Hands on their top wrist.", "Elbows tight."],
      "frames head-position posture-base",
      [[`${BL}.they-rear-standing`, 50, "stuffed", "Waits"],
       [I.BACK_ON, 30, "countered", "Pulls you to the mat"],
       [`${N}.beside-them`, 20, "success", "Lets go"]])
    .b("lean-forward", "Drop your head and hips forward", "dangerous", "Bending forward at the waist invites a trip to the knees and a seatbelt from behind.", "Stay upright and turn.")
    .b("jump-guard-back", "Jump to guard backwards", "illegal", "A jump to guard is a severe foul for white belts from 2027, and you land on your head.", "Sit.")
    .t("take-down", "They pull you to the mat in the seatbelt", 45, I.BACK_ON, "Their arms squeeze and their hips drop", ["strip-hands", "turn-in"])
    .t("trip", "They trip you to turtle", 30, I.TURTLE_TURTLED, "Their foot steps behind your heel", ["turn-in"])
    .t("throw", "They lift and throw you", 25, I.SIDE_B_FLAT, "Their legs bend under you", ["turn-in"]);
}
