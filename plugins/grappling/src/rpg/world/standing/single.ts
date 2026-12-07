/** Single leg, high crotch and double leg: offence (head inside / outside), the stall, and defence (sprawl, whizzer, counters). */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const U = "sit.stand.underhook";
const SL = "sit.stand.single-leg";
const BL = "sit.stand.bodylock";

export function single(r: Region): void {
  // =====================================================================================================
  r.sit(`${SL}.head-inside`, "stand.single-leg", "Single leg, head inside", "you", 1,
    "You have their lead leg off the mat, clamped at the knee or thigh, your head on the inside of their hip against their ribs, hips under your shoulders. They are hopping on one leg and fighting for a whizzer or a cross-face. The next two seconds decide: finish, or be sprawled onto.",
    ["both hands locked on the knee or shin", "head tight to their ribs, inside"], ["hopping on one leg", "whizzer or cross-face forming"],
    "Make them take weight on the trapped leg's side: turn the corner while the head is inside.", "head-position kuzushi pressure", `${SL}.head-inside`)
    .o("run-the-pipe", "Run the pipe (walk them through)", "takedown", ["Head inside, ribs to ribs", "Their free foot is hopping within reach"],
      "Keep driving your head and shoulder into their ribs and walk forward through their hopping leg: they run out of base and fall across the line of drive.",
      "Stopping the drive lets them sprawl the free leg back and end up on top of your head.",
      ["Stand fully with the leg held on your thigh.", "Drive your head into their ribs and walk forward in small steps.", "As the free leg runs out, step it away and cut the angle toward the leg side.", "Follow them down into half guard or side control."],
      "kuzushi head-position pressure",
      [[I.HALF_TOP, 30, "success", "Runs out of room and falls with a leg between yours"],
       [I.SIDE_T, 15, "success", "Falls flat and you pass the leg immediately"],
       [`${SL}.hopping`, 25, "stuffed", "Whizzers and hops, stalling the drive"],
       [I.FH_SPRAWLED_UNDER, 15, "stuffed", "Sprawls the free leg back and flattens your hips"],
       [I.FH_CAUGHT, 15, "countered", "Cross-faces and wraps your head"]], { g: "t.single-leg-finish" })
    .o("trip-far-leg", "Trip the far leg", "takedown", ["Their free leg is the only support", "You can hook their ankle with your outside foot"],
      "Hook the support leg while you lift the held leg: they fall back onto the hip and you land on top.",
      "A trip when their hips are over their foot just stands you in a bad position on one leg.",
      ["Pull the held leg up toward your chest.", "Hook the inside of their support ankle with your outside foot or knee.", "Drive your head into their ribs and fall forward, staying on top."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 30, "success", "Is swept off the support leg"],
       [I.HALF_TOP, 15, "partial", "Falls and gets a leg between yours"],
       [`${SL}.head-inside`, 25, "stuffed", "Pulls the foot back"],
       [I.SIDE_B_FLAT, 15, "countered", "Falls on top of you as you are off balance"],
       [I.FH_CAUGHT, 15, "countered", "Wraps your head as you lean"]])
    .o("kata-guruma", "Kata-guruma (fireman's carry)", "throw", ["Their arm is over your shoulder or you can get under it", "Your head can pass under their armpit"],
      "Slide your head under the near arm and carry them across your shoulders: the judo version of the single works because you are already lower than them.",
      "At 145 lb a stalled carry crushes your back and leaves them on your neck.",
      ["Drop your shoulder under their near hip and take the far arm or leg.", "Lift with your legs so they drape across the back of your neck.", "Turn and throw to the side, landing beside them."],
      "kuzushi head-position posture-base",
      [[I.SIDE_T, 20, "success", "Is lifted off balance and thrown across your shoulders"],
       [`${SL}.hopping`, 20, "partial", "Drags the support foot and hops away"],
       [I.FH_CAUGHT, 30, "countered", "Wraps your head as you drop under the arm"],
       [I.SIDE_B_FLAT, 30, "countered", "Collapses on you as the lift stalls"]], { g: "t.kata-guruma" })
    .o("switch-double", "Change to a double leg", "takedown", ["Their free leg is under their hips", "You can release one hand to the second knee"],
      "When they whizzer, switch to a double: both knees together beat a one-leg hop.",
      "A half-switch loses the first leg and leaves your head under their sprawl.",
      ["Lower your hips and bring the free hand to the second knee.", "Pull the knees together and drive your head to the side.", "Turn the corner to side control."],
      "kuzushi pressure head-position",
      [[I.SIDE_T, 25, "success", "Cannot hop with both knees locked"],
       [I.HALF_TOP, 15, "partial", "Lands with a leg between yours"],
       [`${SL}.double-driving`, 30, "partial", "Backs up and you chase the double"],
       [I.FH_SPRAWLED_UNDER, 30, "stuffed", "Sprawls as you switch"]], { g: "t.double-leg" })
    .o("high-crotch", "Convert to a high single (leg high on the hip)", "takedown", ["Your head is tight to the ribs", "The leg is already near your hip"],
      "Slide the hand up the inside of the thigh and bring the knee to your chest: the held leg goes high and the single becomes a lift, with the head still inside.",
      "Releasing the knee grip early lets them kick the leg free; putting the head outside to chase the crotch turns it into the prohibited head-outside single.",
      ["Slide the knee-hand up the inside of the thigh to the hip.", "Keep the head tight in the ribs on the same side.", "Lift the leg and step to the free side."],
      "head-position kuzushi pressure",
      [[`${SL}.high-crotch`, 55, "success", "Cannot kick the leg out"],
       [`${SL}.hopping`, 25, "partial", "Hops and whizzers"],
       [I.FH_SPRAWLED_UNDER, 20, "stuffed", "Sprawls as the hand slides"]])
    .o("go-behind", "Step behind to the back", "back-take", ["Their hips turn away as they hop", "You can release the leg"],
      "When they hop away with their back to you, release the leg and take the seatbelt.",
      "Releasing too soon lets them square back and snap.",
      ["Let go of the leg and step behind their support heel.", "Slide the outside arm over the shoulder.", "Pull to the seatbelt."],
      "back-line angle position-first",
      [[I.SEATBELT, 25, "success", "Turns away from you"],
       [`${BL}.rear-standing`, 25, "partial", "Stays standing as you lock from behind"],
       [I.FH_CAUGHT, 25, "countered", "Faces you and snaps"],
       [`${N}.shot-incoming`, 25, "stuffed", "Escapes the grip and you are in range again"]])
    .b("ankle-pick-head-high", "Lift the leg above your waist and stand tall", "dangerous", "A tall posture with the leg high removes your head from their ribs: guillotine and sprawl land on your neck.", "Keep your head down and hips under you.")
    .b("high-crotch-head-outside", "Chase the high crotch with your head outside", "illegal", "A true high crotch puts the head outside the hip: that is the head-outside single, prohibited for IBJJF white belts (restart standing) and open to the guillotine.", "Keep the head inside and lift the leg as a high single.")
    .b("slam-leg", "Lift them and drive them down on the head", "illegal", "Driving a lifted opponent into the mat is a slam (IBJJF white row 21): illegal, and the beginner open-mat rules ban it.", "Walk them out and trip.", { legal: "XXX" })
    .b("heel-hook-single", "Switch to a heel hook or toe hold with the leg", "illegal", "Twisting leg locks are illegal for IBJJF white belts and in beginner open mats; the leg is not entangled.", "Finish the takedown.", { g: "s.inside-heel-hook", legal: "XLX" })
    .b("scissor-takedown", "Clamp the legs and fall (flying scissor)", "illegal", "Scissor takedowns are illegal for IBJJF white belts (row 23).", "Drive and finish.")
    .t("sprawl", "They sprawl their free leg back", 40, I.FH_SPRAWLED_UNDER, "Their free hip drops and their weight comes onto your upper back", ["run-the-pipe", "switch-double"])
    .t("whizzer", "They clamp a whizzer and hop", 30, `${SL}.hopping`, "Their near arm slides over your back", ["trip-far-leg", "high-crotch"]);

  // =====================================================================================================
  r.sit(`${SL}.head-outside`, "stand.single-leg", "Single leg, head outside", "you", 2,
    "You have their lead leg but your head is outside their hip, on the far side of their body, instead of against their ribs. It is a weaker finish and it is prohibited for IBJJF white belts: it is not penalised, but the referee restarts standing (art. 1.3.11 per seed sources). Your neck is exposed to a guillotine and a sprawl over you.",
    ["leg clamped at the knee", "head outside their hip"], ["cross-face or whizzer, possible guillotine"],
    "Fix the head position before anything else: get it inside or release.", "head-position posture-base inside-space", `${SL}.head-outside`)
    .o("clear-head-inside", "Re-pummel the head to the inside", "transition", ["Their hips are not driving into you"],
      "Walk your head across their hip line to the inside so you hold the leg on the legal and stronger side.",
      "Re-pummelling slowly gives them the guillotine grip.",
      ["Sit your hips under you and pull the leg tight to your chest.", "Slide your head across the front of their hip, chin down.", "Reset the clamp and drive."],
      "head-position inside-space posture-base",
      [[`${SL}.head-inside`, 45, "success", "Cannot stop the head crossing"],
       [`${SL}.head-outside`, 25, "stuffed", "Posts a hand on your head and blocks"],
       [I.FH_CAUGHT, 30, "countered", "Wraps your neck as the head crosses"]])
    .o("trip-support", "Trip the support leg and fall to your hip", "takedown", ["You can hook the support ankle", "Your chin is tucked"],
      "The outside-head single is finished by sweeping the support leg and turning to your hip.",
      "Your head hits the mat first if you fall forward.",
      ["Hook the support ankle with your outside foot.", "Pull the held leg up and across.", "Turn your hip, land on your side and follow."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 25, "success", "Falls over the sweep"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg between yours"],
       [`${SL}.head-outside`, 25, "stuffed", "Hops out"],
       [I.SIDE_B_FLAT, 20, "countered", "Falls on you"],
       [I.FH_CAUGHT, 15, "countered", "Wraps your neck as you fall"]])
    .o("release-reset", "Release the leg and back out", "reset", ["Their weight is not on your head"],
      "If you cannot fix the head it is safer to let go and reset than to finish a prohibited single or be guillotined.",
      "They may close the distance and snap you as you let go.",
      ["Open the clamp and push their hip.", "Step back with the hands up.", "Reset your stance."],
      "distance posture-base head-position",
      [[I.DISTANCE, 60, "success", "Lets you go"],
       [I.FH_CAUGHT, 25, "countered", "Snaps your head as you release"],
       [`${N}.shot-incoming`, 15, "countered", "Counters with their own shot"]])
    .b("finish-head-outside", "Finish the single with the head outside", "illegal", "Prohibited for IBJJF white belts (the seed's rule notes cite the single leg with head outside as prohibited, restart standing). It also leaves the guillotine open.", "Move the head to the inside first.")
    .b("knee-pry", "Twist the knee while the leg is held", "illegal", "Twisting the knee is illegal for IBJJF white belts (rows 18-19) and for beginner open mats; it also injures the partner.", "Finish the takedown instead.", { legal: "XLX" })
    .t("guillotine", "They wrap your head with a guillotine", 30, I.FH_CAUGHT, "Their arm drops over the back of your neck", ["clear-head-inside", "release-reset"]);

  // =====================================================================================================
  r.sit(`${SL}.high-crotch`, "stand.single-leg", "High single, leg on your hip", "you", 1,
    "Their leg is lifted high against your hip with your arm around the thigh, your head tight to their ribs on the inside. They are on one foot, whizzering and trying to hop back. You can finish in several ways: turn the corner, lift and dump, or sweep the support leg.",
    ["arm up the thigh", "head in the ribs"], ["hopping, whizzer"],
    "Finish with a direction, not a stall: turn the corner.", "head-position kuzushi pressure")
    .o("turn-corner", "Turn the corner and dump", "takedown", ["Their leg is above your hip", "Your head is in the ribs"],
      "Step to the free-leg side, rotate your hips and dump them across your thigh to their back: they land beside you.",
      "Stepping the wrong way pulls you into their whizzer.",
      ["Lift the thigh high.", "Step your outside foot away to turn your hips.", "Drive your head and fall into side control."],
      "kuzushi head-position pressure",
      [[I.SIDE_T, 35, "success", "Loses the corner"],
       [I.HALF_TOP, 20, "partial", "Lands with a leg trapped"],
       [`${SL}.hopping`, 20, "stuffed", "Hops and whizzers"],
       [I.FH_SPRAWLED_UNDER, 15, "stuffed", "Sprawls and flattens your hips"],
       [I.FH_CAUGHT, 10, "countered", "Guillotine grip over your head"]], { g: "t.single-leg-finish" })
    .o("sweep-support", "Sweep the support leg", "takedown", ["The held leg is high", "You can reach the support ankle"],
      "Hook the support leg while the other is lifted: they have no base left.",
      "A weak sweep leaves you under their weight.",
      ["Lift the leg.", "Hook the inside of the support ankle with your foot.", "Drive and fall forward."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 35, "success", "Loses the support"],
       [I.HALF_TOP, 20, "partial", "Falls with a leg trapped"],
       [`${SL}.hopping`, 20, "stuffed", "Skips away"],
       [I.SIDE_B_FLAT, 25, "countered", "Falls on top of you"]])
    .o("to-back", "Release and take the back as they turn", "back-take", ["Their hips are turning away"],
      "A hopper who turns away from the high crotch exposes their back.",
      "Letting go early gives them a free hand.",
      ["Release the thigh.", "Step behind and seatbelt.", "Pull them down."],
      "back-line angle position-first",
      [[I.SEATBELT, 30, "success", "Turns away from you"],
       [`${BL}.rear-standing`, 30, "partial", "Stays standing"],
       [`${SL}.high-crotch`, 20, "stuffed", "Squares up"],
       [I.FH_CAUGHT, 20, "countered", "Snaps your head"]])
    .b("pull-up-head", "Lift your head to see where you are going", "low-percentage", "Lifting the head removes the ribs contact: they cross-face you and sprawl.", "Eyes on their belt, head in the ribs.")
    .b("ankle-pick-hook", "Reap the knee of the trapped leg", "illegal", "Reaping is illegal for IBJJF white belts (row 19) but legal under ADCC and the sub-only beginner rules used here.", "Trip the support ankle.", { legal: "XLL" })
    .t("sprawl", "They drop weight onto your head", 35, I.FH_SPRAWLED_UNDER, "Their hips sink and their hand reaches your head", ["turn-corner", "to-back"]);

  // =====================================================================================================
  r.sit(`${SL}.hopping`, "stand.single-leg", "Stalled single: they hop and whizzer", "contested", 2,
    "You hold the leg with your head inside, but their whizzer clamps your head and shoulder and they hop on the free leg to keep their base. Neither of you can finish; the clock is on your arms and your neck. The player who changes the angle first wins.",
    ["leg clamped", "head inside, under a whizzer"], ["whizzer on your shoulder", "hopping"],
    "Do not stall: change the angle, change the shot, or let go.", "head-position kuzushi posture-base", `${SL}.hopping`)
    .o("angle-off", "Step out to an angle and run the pipe", "takedown", ["Your head is in the ribs", "You can step your outside foot behind theirs"],
      "A step to the side breaks the whizzer line and opens the far leg for a trip.",
      "Stepping away from the whizzer side pulls you out of the ribs.",
      ["Step your outside foot to the outside.", "Pull the leg toward your hip.", "Run into the hip."],
      "angle kuzushi pressure",
      [[I.HALF_TOP, 30, "success", "Runs out of hop room"],
       [I.SIDE_T, 15, "success", "Falls flat"],
       [`${SL}.hopping`, 25, "stuffed", "Stays on the whizzer"],
       [I.FH_SPRAWLED_UNDER, 20, "stuffed", "Sprawls"],
       [I.FH_CAUGHT, 10, "countered", "Cross-faces"]], { g: "t.single-leg-finish" })
    .o("trip-support", "Trip the hopping foot", "takedown", ["They are on the free leg alone"],
      "Time the trip to the hop: when the free foot leaves the mat, take it away.",
      "A mistimed trip lands you underneath.",
      ["Wait for the hop.", "Hook the ankle with the outside foot.", "Drive."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 30, "success", "Loses the support foot"],
       [I.HALF_TOP, 20, "partial", "Lands with a leg trapped"],
       [`${SL}.hopping`, 25, "stuffed", "Hops away from the trip"],
       [I.SIDE_B_FLAT, 25, "countered", "Falls on you"]])
    .o("drop-to-double", "Drop to the second knee", "takedown", ["Your head is still in the ribs"],
      "Drop to a double and take both legs: the whizzer cannot follow.",
      "Dropping the hips without hand control lets them sprawl.",
      ["Drop your hips.", "Wrap the second knee.", "Drive."],
      "kuzushi pressure head-position",
      [[I.SIDE_T, 25, "success", "Loses base"],
       [I.HALF_TOP, 15, "partial", "Lands with a leg trapped"],
       [I.FH_SPRAWLED_UNDER, 40, "stuffed", "Sprawls on your head"],
       [I.FH_CAUGHT, 20, "countered", "Wraps the head"]], { g: "t.double-leg" })
    .o("let-go-reset", "Release the leg and reset", "reset", ["Their whizzer is on but not locked"],
      "Letting go early is better than giving them the front headlock and your neck.",
      "They may get your head as you release.",
      ["Open your hands.", "Push back from the hip.", "Return to stance."],
      "distance posture-base head-position",
      [[I.DISTANCE, 55, "success", "Lets go"],
       [I.FH_CAUGHT, 30, "countered", "Snaps your head"],
       [`${N}.shot-incoming`, 15, "countered", "Counters with their shot"]])
    .b("pull-guard-leg", "Sit to guard with the leg in your arms", "low-percentage", "Sitting while you hold one leg gives you a single-leg guard but the whizzer arm pulls your head into a guillotine.", "Release, then sit.")
    .b("lift-and-drop", "Lift and drop them", "illegal", "Dropping a lifted opponent is a slam: illegal in IBJJF white belt, ADCC Opens and beginner open mats.", "Run the pipe and trip.", { legal: "XXX" })
    .t("cross-face", "They cross-face and sprawl", 40, I.FH_SPRAWLED_UNDER, "Their free hand drives your head across", ["angle-off", "let-go-reset"])
    .t("front-headlock", "They wrap your head", 35, I.FH_CAUGHT, "Their whizzer arm hooks your neck", ["let-go-reset"]);

  // =====================================================================================================
  r.sit(`${SL}.double-driving`, "stand.single-leg", "Double leg penetration, they back up", "you", 1,
    "You are on a penetration step with your head at their hip and both arms around their thighs or knees. They have not fallen: they are backing up, with their hips in the air or sprawling. You must drive, turn the corner or the exchange ends under their chest.",
    ["both arms around the knees", "head tight to the hip"], ["backing up, sprawling or hopping"],
    "Turn the corner now while your head is tight and your hips are under you.", "kuzushi head-position pressure")
    .o("turn-corner", "Turn the corner and drive", "takedown", ["Both arms on the thighs", "Your head is on the side you want to turn"],
      "Rotate to the side your head is on and drive your shoulder: the legs go away and they fall to their back.",
      "Turning against your head position loses the grip.",
      ["Pull the knees together.", "Rotate your shoulder through their hip.", "Follow to side control."],
      "kuzushi pressure head-position",
      [[I.SIDE_T, 40, "success", "Loses base"],
       [I.HALF_TOP, 20, "partial", "Lands with a leg between yours"],
       [I.FH_SPRAWLED_UNDER, 25, "stuffed", "Sprawls on your head"],
       [I.FH_CAUGHT, 15, "countered", "Cross-faces and wraps your head"]], { g: "t.double-leg" })
    .o("trip-back-leg", "Block and trip the far knee", "takedown", ["You can hook their far ankle"],
      "A trip with the outside foot as you drive takes away their sprawl base.",
      "A shallow hook leaves you on one leg.",
      ["Drive your head into their hip.", "Hook the far ankle with your outside foot.", "Fall into the pin."],
      "kuzushi pressure posture-base",
      [[I.SIDE_T, 35, "success", "Falls over the trip"],
       [I.HALF_TOP, 20, "partial", "Falls with a leg trapped"],
       [`${SL}.double-driving`, 20, "stuffed", "Hops back"],
       [I.SIDE_B_FLAT, 25, "countered", "Falls on you"]])
    .o("switch-single", "Switch to a single leg", "takedown", ["They sprawl or hop on one leg"],
      "If they pull one leg out, keep the other with your head inside: single-leg with a head-inside finish.",
      "Letting go of one leg gives them a free base.",
      ["Keep one leg and release the other.", "Head to the ribs.", "Stand and drive."],
      "head-position kuzushi pressure",
      [[`${SL}.head-inside`, 50, "success", "Pulls one leg out"],
       [I.FH_SPRAWLED_UNDER, 30, "stuffed", "Sprawls through"],
       [I.FH_CAUGHT, 20, "countered", "Wraps the head"]], { g: "t.level-change-single" })
    .b("drop-knees-lift", "Pull both knees to your chest and fall", "dangerous", "Falling backwards with a lifted opponent is a slam or a spine hazard; at 145 lb they land on you.", "Drive forward, keep your head in the hip.")
    .b("grab-ankles-pull", "Pull their ankles with your head up", "low-percentage", "A head-up ankle pull is an easy counter for a front headlock or sprawl.", "Tight knees and the head in the ribs.")
    .t("sprawl", "They sprawl through your hips", 40, I.FH_SPRAWLED_UNDER, "Their hips drop onto your back", ["turn-corner", "switch-single"]);

  // =====================================================================================================
  r.sit(`${SL}.they-shot`, "stand.single-leg", "They hold your leg (single leg on you)", "them", 3,
    "They have one of your legs wrapped at the knee with their head on the inside of your hip. You hop on the free leg, hips back. If you do nothing, they run the pipe, trip your support leg or turn the corner into a takedown.",
    ["whizzer or head control"], ["leg clamped, head inside"],
    "Control their head and drive your hips back: whizzer, hop, sprawl onto the head.", "posture-base head-position frames", `${SL}.they-shot`)
    .o("whizzer", "Whizzer and hop back", "frame", ["Your arm can go over their shoulder"],
      "A tight whizzer pulls their head up and blocks the lift: you hop back and win the angle.",
      "A loose whizzer with your head forward gets you chin-strapped.",
      ["Over-hook their arm on the leg side and clamp.", "Drive your hips back and hop the free leg.", "Press their head down."],
      "frames head-position posture-base",
      [[I.DISTANCE, 25, "success", "Loses the leg as you whizzer and hop"],
       [`${U}.whizzered`, 30, "partial", "Stays on the leg, whizzer battle"],
       [`${SL}.they-shot`, 25, "stuffed", "Holds on"],
       [I.SIDE_B_FLAT, 20, "countered", "Trips your free leg"]])
    .o("sprawl-on", "Sprawl onto their head and shoulders", "escape", ["Your free leg can go back"],
      "Drop your hips on their neck and shoulders and pull the leg out as you sprawl: they end on their face and you control the head.",
      "A slow sprawl lets them stand and finish.",
      ["Kick the free leg back and drop the hips onto their upper back.", "Pull the held leg out and free.", "Underhook the head and circle."],
      "posture-base weight-distribution head-position",
      [[I.FH_SPRAWLED, 40, "success", "Collapses under your weight"],
       [`${SL}.they-shot`, 25, "stuffed", "Holds the leg and stays up"],
       [I.SIDE_B_FLAT, 20, "countered", "Drives through the sprawl"],
       [I.FH_CAUGHT, 15, "partial", "Spins out and you end in their headlock"]], { g: "t.sprawl-snap" })
    .o("cross-face-drive", "Cross-face and drive their head away", "frame", ["Your free hand is near their head"],
      "A cross-face rotates the head away from your hip: they lose the inside position and the leg slips out.",
      "A cross-face with your hips forward falls into the pipe.",
      ["Slide your forearm across their jaw.", "Drive their head down and across.", "Step back."],
      "head-position frames pressure",
      [[`${SL}.hopping`, 25, "partial", "Hops with the head turned"],
       [I.FH_SPRAWLED, 20, "success", "Loses the leg"],
       [I.HALF_FLAT, 30, "countered", "Runs the pipe through your frame"],
       [`${SL}.they-shot`, 25, "stuffed", "Pulls the head back in"]])
    .o("snap-the-head", "Snap the head to a front headlock", "off-balance", ["Their head is low", "You can reach the back of the neck"],
      "A hard snap on a bent-over head turns their single into your front headlock.",
      "You stand on one leg: a hopping snap can fall into their finish.",
      ["Slap the back of the head and drive down.", "Hop back.", "Circle."],
      "head-position kuzushi posture-base",
      [[I.FH_SNAPPED, 30, "success", "Folds and loses the leg"],
       [`${SL}.they-shot`, 25, "stuffed", "Stays on the leg"],
       [I.SIDE_B_FLAT, 30, "countered", "Finishes the single"],
       [I.HALF_FLAT, 15, "countered", "Trips you to half"]])
    .b("pull-guard-held", "Sit to guard while your leg is held", "dangerous", "Sitting with your leg held gives them the pass to side control with your leg trapped.", "Whizzer or sprawl first.")
    .b("kick-knee", "Kick their knee or neck", "illegal", "Striking is not allowed in any ruleset here; knee reaping is separately illegal for IBJJF white belts.", "Frame the head.", { legal: "XXX" })
    .t("run-pipe", "They run the pipe to half guard", 40, I.HALF_FLAT, "Their head drives into your ribs and they walk forward", ["whizzer", "sprawl-on"])
    .t("trip", "They trip your support leg", 35, I.SIDE_B_FLAT, "Their outside foot hooks behind your ankle", ["whizzer", "sprawl-on"])
    .t("lift", "They lift and turn the corner", 25, I.SIDE_B_FLAT, "Their hips rise and they step to your free side", ["whizzer", "sprawl-on", "cross-face-drive"]);

  // =====================================================================================================
  r.sit(`${SL}.they-shot-head-outside`, "stand.single-leg", "They hold your leg, head outside", "them", 2,
    "They hold your lead leg but their head is outside your hip: on the far side of your body. This position is prohibited for IBJJF white belts and leaves their neck exposed to your guillotine or front headlock. Their free hand is on the mat.",
    ["your arm over their back"], ["leg clamped, head outside"],
    "Guillotine or snap the exposed neck before they fix the head.", "head-position isolate posture-base")
    .o("guillotine", "Wrap the guillotine", "submission", ["Their head is outside your hip", "Your arm can drop under their chin"],
      "Their head is outside, their neck is available: drop the arm under the chin and either sprawl or sit.",
      "A half-wrapped guillotine lets them lift you; a deep one needs the leg released.",
      ["Drop your arm around their neck, wrist under the chin.", "Clasp with your other hand.", "Sprawl hips back or pull guard and finish."],
      "head-position isolate chain",
      [[I.FH_GUILLOTINE, 40, "success", "Cannot pull the head out before the wrap"],
       [`${SL}.they-shot-head-outside`, 25, "stuffed", "Pulls their head back"],
       [I.SIDE_B_FLAT, 25, "countered", "Finishes the single as you wrap"],
       [I.HALF_FLAT, 10, "countered", "Trips you into half"]], { g: "t.fh-guillotine" })
    .o("sprawl-cross", "Sprawl and cross-face", "escape", ["Their head is outside"],
      "A sprawl pulls the leg free and puts your weight on the head.",
      "Late sprawls lose the leg.",
      ["Kick the free leg back.", "Pull the held leg out.", "Cross-face and circle."],
      "posture-base weight-distribution head-position",
      [[I.FH_SPRAWLED, 45, "success", "Loses the leg"],
       [`${SL}.they-shot-head-outside`, 20, "stuffed", "Holds the leg"],
       [I.SIDE_B_FLAT, 20, "countered", "Fixes the head and finishes"],
       [I.FH_CAUGHT, 15, "partial", "Spins out"]], { g: "t.sprawl-snap" })
    .o("underhook-hop", "Hop away and ask for a restart", "reset", ["The referee is watching (IBJJF)"],
      "Under IBJJF white-belt rules the head-outside single is prohibited and is restarted standing: keep your base and let it be called.",
      "Don't rely on the call: they can still finish.",
      ["Hop the free leg back.", "Keep hands on their head.", "Reset on the restart."],
      "posture-base distance head-position",
      [[I.DISTANCE, 40, "success", "Is restarted"],
       [`${SL}.they-shot-head-outside`, 30, "stuffed", "Continues"],
       [I.SIDE_B_FLAT, 30, "countered", "Fixes the head and takes you down"]])
    .b("knee-twist", "Pin the knee and twist while held", "illegal", "Knee twisting is illegal for IBJJF white belts (rows 18-19) and beginner open mats.", "Control the head.", { legal: "XLX" })
    .b("chin-strap", "Chin-strap crank", "illegal", "The chin strap crank is encoded illegal in every ruleset here (spinal lock without choke).", "Use the guillotine instead.", { g: "s.chin-strap-crank", legal: "XXX" })
    .t("fix-head", "They move the head inside and run the pipe", 45, I.HALF_FLAT, "Their head slides across your hip to the ribs", ["guillotine", "sprawl-cross"])
    .t("trip", "They trip the support leg", 30, I.SIDE_B_FLAT, "Their outside foot hooks your ankle", ["sprawl-cross"]);

  // =====================================================================================================
  r.sit(`${SL}.they-double-hips`, "stand.single-leg", "They have a double leg on you", "them", 3,
    "Both their arms are around your knees or thighs, their head at your hip. You are off balance with your hips in front of your feet. If you cannot sprawl the hips back now, they drive you to the mat.",
    ["hands on their head or shoulders"], ["double leg, head at your hip"],
    "Hips back and weight on their neck: sprawl before they straighten up.", "posture-base head-position weight-distribution")
    .o("late-sprawl", "Late sprawl and crossface", "escape", ["Your feet can still go back"],
      "Even late, kicking the legs back and dropping the weight on their neck saves the position.",
      "A late sprawl onto bent legs gets you rolled to a pass.",
      ["Kick the feet back as one.", "Drop your hips on their head.", "Cross-face and circle."],
      "posture-base weight-distribution head-position",
      [[I.FH_SPRAWLED, 30, "success", "Collapses"],
       [I.HALF_FLAT, 25, "countered", "Drives through the sprawl to half"],
       [I.SIDE_B_FLAT, 30, "countered", "Turns the corner"],
       [`${SL}.they-double-hips`, 15, "stuffed", "Holds the grip"]], { g: "t.sprawl-snap" })
    .o("guillotine-on-penetration", "Wrap a guillotine", "submission", ["Their head is under your chest", "Your arm can reach under their chin"],
      "On a deep double their neck is under your chest: wrap the guillotine and fall into guard or sprawl.",
      "A half-wrap lets them lift you.",
      ["Wrap the neck under the chin.", "Clasp, drop your hips.", "Pull guard or sprawl to finish."],
      "head-position isolate chain",
      [[I.FH_GUILLOTINE, 35, "success", "Is wrapped as they drive"],
       [I.SIDE_B_FLAT, 40, "countered", "Pulls the head out and finishes"],
       [I.HALF_FLAT, 25, "countered", "Drives you to the mat"]], { g: "t.fh-guillotine" })
    .o("sit-to-guard-double", "Sit to guard to stop the drive", "retention", ["Their legs are not yet driving"],
      "Sitting under their drive gives you a guard with their head in your frames.",
      "You land with them heavy on top.",
      ["Drop your hips.", "Frame on the head and hip.", "Feet on the hips."],
      "frames hip-mobility distance",
      [[I.OPEN_B, 20, "success", "Loses the drive"],
       [I.HALF_FLAT, 40, "countered", "Falls on you"],
       [I.SIDE_B_FLAT, 40, "countered", "Passes"]])
    .b("slam-resist", "Hold their head and fall backwards", "dangerous", "Falling backward while they hold your knees drives your back into the mat with their weight on you.", "Sprawl or sit.")
    .b("kick-free", "Kick your knees free", "low-percentage", "Straight kicks on a clamped double rarely work and let them step through.", "Sprawl.")
    .t("finish", "They finish the double leg", 60, I.SIDE_B_FLAT, "They stand with your knees and turn the corner", ["late-sprawl", "guillotine-on-penetration"])
    .t("half", "They drive you into half guard", 40, I.HALF_FLAT, "They trip the far leg", ["late-sprawl", "sit-to-guard-double"]);
}
