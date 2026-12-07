/** Front headlock from both sides: snap-down, sprawl, guillotine (arm-in, high elbow), anaconda, d'arce, go-behind; defence, granby, Von Flue. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const U = "sit.stand.underhook";
const SL = "sit.stand.single-leg";
const BL = "sit.stand.bodylock";
const FT = "sit.fh.top";
const FB = "sit.fh.bottom";

export function fronthead(r: Region): void {
  // =====================================================================================================
  r.sit(I.FH_SNAPPED, "fh.top", "Snapped down, they are bent over standing", "you", 0,
    "You just snapped their head down: your collar tie became a hand on the back of the head or a wrap around the neck, your other hand holds a wrist or the triceps, and your hips are back and to the side. They are bent at the waist, hands reaching for your legs or posting on your thighs.",
    ["hand on the back of the head or arm around the neck", "other hand on their wrist or triceps"], ["bent over, posting or reaching for a leg"],
    "Control the head and hips before attacking: keep the angle, chin away, hips back.", "head-position posture-base angle", I.FH_SNAPPED)
    .o("go-behind", "Go behind to the seatbelt", "back-take", ["Their near arm is pinned or posted away", "You can step your outside foot past their hip"],
      "Pull the head to the mat side while you spin around the hip to their back: the hardest choice for them to defend.",
      "A slow spin lets them roll under you or underhook your thigh.",
      ["Pin their near wrist or elbow to your hip with the near hand.", "Step the outside foot behind their near leg and rotate your hips.", "Slide the choking arm under the armpit and the other over the shoulder: seatbelt.", "Drive your chest on their back as they fall."],
      "back-line angle head-position",
      [[I.SEATBELT, 40, "success", "Cannot turn and drops to the knees"],
       [I.TURTLE_RIDING, 15, "partial", "Drops to the knees before the seatbelt is locked"],
       [`${BL}.rear-standing`, 15, "partial", "Stays standing, you lock around the waist"],
       [I.FH_SNAPPED, 15, "stuffed", "Squares back and keeps its head in your arm"],
       [I.FH_CAUGHT, 15, "countered", "Spins under your arm and snaps your head in turn"]], { g: "t.fh-go-behind" })
    .o("guillotine", "Wrap the guillotine", "submission", ["Their head is below your armpit", "Your arm can go under their chin"],
      "The head is already trapped: drop the arm under the chin and clasp. A standing guillotine can finish by sprawling, or pull guard with it.",
      "A shallow wrap lets them pull the head out and shoot; an arm-in wrap risks you being lifted.",
      ["Drop the arm around their neck, wrist or forearm blade against the throat.", "Clasp your hands (palm to palm or gable grip).", "Set your hips to the side and lift your elbow."],
      "head-position isolate chain",
      [[`${FT}.guillotine-wrapped`, 45, "success", "Cannot extract the head before the wrap"],
       [I.FH_SNAPPED, 25, "stuffed", "Posts and pulls the head out"],
       [`${SL}.they-double-hips`, 15, "countered", "Drops under the wrap and shoots on you"],
       [`${FT}.arm-in`, 15, "partial", "Slips an arm inside the wrap"]], { g: "t.fh-guillotine" })
    .o("circle-to-ride", "Drive them to their knees and ride", "transition", ["Their weight is already forward"],
      "Pull the head to the mat and circle behind the hips: you control the turtle without needing the finish.",
      "Giving the head back lets them stand up into a clinch.",
      ["Keep the head tight to your hip and push it down.", "Walk your feet around to the back of the hips.", "Chest to their back, hand on the far hip."],
      "position-first head-position weight-distribution",
      [[I.TURTLE_RIDING, 50, "success", "Falls to the knees"],
       [I.FH_SNAPPED, 20, "stuffed", "Stays standing, bent"],
       [`${U}.they-underhook`, 15, "countered", "Pops the head up with an underhook"],
       [I.DISTANCE, 15, "countered", "Escapes the angle"]], { g: "t.fh-to-turtle" })
    .o("thread-arm", "Thread under the near arm (d'arce or anaconda)", "submission", ["Their near arm is posted or hanging", "Your head is tight on their back"],
      "When the near arm posts on your thigh, slide the choking arm under it and across the neck: arm-triangle structure from the front.",
      "A shallow thread leaves your arm trapped and your neck open to a counter snap.",
      ["Pin the head with the near hand.", "Slide the other arm under their near armpit and across the front of the neck.", "Lock the hand to your biceps or grasp the wrist."],
      "isolate head-position chain",
      [[`${FT}.arm-threaded`, 40, "success", "Posts the arm and you thread"],
       [I.FH_SNAPPED, 25, "stuffed", "Pulls the arm back"],
       [I.FH_CAUGHT, 20, "countered", "Pops up and snaps you in turn"],
       [I.TURTLE_RIDING, 15, "partial", "Falls to the knees as you thread"]], { g: "t.fh-darce" })
    .o("guard-pull-gilly", "Pull closed guard with the guillotine grip", "retention", ["Your arm is already around the neck", "You can sit without their weight falling on your legs"],
      "Pull to guard with the head wrapped: the guard gives you the hips and the legs to finish, and it is a legal, safe way to end the exchange.",
      "A shallow wrap leaves them to pass, or to lift their head and posture inside your guard.",
      ["Keep the wrap and sit to the hip.", "Pull the head down and wrap the legs around the waist.", "Cross the ankles and finish the guillotine or work from guard."],
      "head-position distance posture-base",
      [[I.CLOSED_BROKEN, 40, "success", "Falls forward over your legs"],
       [I.CLOSED_THEY_POSTURED, 25, "partial", "Pulls the head out and postures"],
       [I.OPEN_B, 15, "stuffed", "Backs out and you end seated"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps past before your legs close"]], { g: "t.closed-guillotine" })
    .o("front-snap-ankle", "Release and reset to neutral", "reset", ["You do not have a good angle"],
      "A bad snap is better released than hung on to: step back and re-engage.",
      "Holding a poor snap hands them a counter.",
      ["Step back and off.", "Raise your hands.", "Reset your stance."],
      "distance posture-base angle",
      [[I.DISTANCE, 70, "success", "Resets"],
       [`${N}.shot-incoming`, 30, "countered", "Shoots as you let go"]])
    .b("chin-strap-crank", "Crank the chin up with the strap", "illegal", "The chin strap crank is a neck crank (spinal lock without choke): encoded illegal in every ruleset here.", "Use the guillotine, a choke with the blade under the chin.", { g: "s.chin-strap-crank", legal: "XXX" })
    .b("throw-head", "Pick up their head and throw them over", "illegal", "A throw that lands on the head or neck is illegal for IBJJF white belts (suplex row 26); slams are illegal in all three rulesets.", "Take them down with the head toward your hip.", { legal: "XXX" })
    .b("sit-with-head", "Sit down without the arm wrapped", "dangerous", "Falling backward with a loose hold gives them a free shot at your legs and a headlock.", "Wrap first, then pull.")
    .t("posture", "They pop their head up", 35, I.FH_SNAPPED, "Their hips lift and their hands push your thighs", ["guillotine", "go-behind"])
    .t("shoot", "They shoot under your arm", 20, `${SL}.they-double-hips`, "Their near foot steps toward your hip", ["go-behind", "circle-to-ride"]);

  // =====================================================================================================
  r.sit(I.FH_SPRAWLED, "fh.top", "Sprawled on top of their shoulders", "you", 0,
    "You sprawled a shot or finished a snap and your hips are low behind their head; they are on their knees or in a crouch with your chest on their shoulder blades. Your near hand controls the head and the far hand controls an elbow or ribs. They are looking for a way back to their feet.",
    ["hand on the head or chin strap", "far hand on their elbow"], ["on their knees, near hand posting"],
    "Make them pay for staying down: take the angle, then the back.", "position-first head-position back-line", I.FH_SPRAWLED)
    .o("go-behind", "Spin behind to the back", "back-take", ["Their near arm is pinned to your hip", "You can step your outside foot behind them"],
      "From the sprawl you are already behind their shoulders; spin to the hips and seatbelt.",
      "A slow spin lets them sit through to guard.",
      ["Press the head and trap the near elbow.", "Step the outside foot to their far hip.", "Seatbelt as you land."],
      "back-line angle position-first",
      [[I.SEATBELT, 45, "success", "Drops to the stomach"],
       [I.TURTLE_RIDING, 20, "partial", "Stays on the knees with your chest on their back"],
       [I.FH_SPRAWLED, 20, "stuffed", "Squares and stays tight"],
       [`${FB}.hands-clear`, 15, "countered", "Spins out and clears your arms"]], { g: "t.fh-go-behind" })
    .o("ride", "Settle into the turtle ride", "transition", ["Their hips are low"],
      "Cut the angle behind the hips and sit chest to their back; the ride is the stepping stone to the seatbelt and hooks.",
      "Weight too far forward and they roll or sit out.",
      ["Move your hips around the near side.", "Chest to their shoulder blades.", "Far hand on their hip."],
      "position-first weight-distribution back-line",
      [[I.TURTLE_RIDING, 55, "success", "Cannot get out"],
       [I.FH_SPRAWLED, 20, "stuffed", "Holds position"],
       [`${FB}.hands-clear`, 25, "countered", "Spins and faces you"]], { g: "t.fh-to-turtle" })
    .o("darce-anaconda", "Thread the d'arce or anaconda", "submission", ["Their near arm is posted or exposed", "Your head is tight to their back"],
      "From the sprawl the arm triangle family is available: thread and lock, then roll or circle.",
      "A failed thread gives them the free arm and a roll.",
      ["Drive the head down with your near hand.", "Slide the far arm under the neck and the near armpit.", "Lock to the biceps and sprawl or roll."],
      "isolate head-position chain",
      [[`${FT}.arm-threaded`, 40, "success", "Posts the arm"],
       [I.FH_SPRAWLED, 25, "stuffed", "Hugs the arm in"],
       [`${FB}.hands-clear`, 20, "countered", "Rolls out and clears the arm"],
       [I.TURTLE_RIDING, 15, "partial", "Flattens to the stomach"]], { g: "t.fh-darce" })
    .o("guillotine-from-sprawl", "Wrap the guillotine", "submission", ["Their head is trapped beneath your chest", "Arm can reach the chin"],
      "A sprawl-and-guillotine is a high-percentage finish when they shot and kept the head down.",
      "A shallow guillotine is easy to roll out of; a deep one can only be finished with the hips low.",
      ["Reach the arm under the chin.", "Grab the wrist with the other hand.", "Keep your hips low and lift."],
      "head-position isolate chain",
      [[`${FT}.guillotine-wrapped`, 45, "success", "Cannot extract the head"],
       [I.FH_SPRAWLED, 25, "stuffed", "Posts the head"],
       [`${FB}.hands-clear`, 30, "countered", "Spins out"]], { g: "t.fh-guillotine" })
    .b("chin-strap", "Chin-strap crank", "illegal", "A neck crank without a choke, illegal in all three rulesets here.", "Use the guillotine blade under the chin.", { g: "s.chin-strap-crank", legal: "XXX" })
    .b("sit-back-no-wrap", "Sit back with the head loose", "dangerous", "Falling away without the arm wrapped hands the position back and exposes your legs.", "Wrap first or go behind.")
    .t("sit-through", "They sit through and turn to face you", 30, `${FB}.hands-clear`, "Their hip drops to one side and their inside foot posts", ["go-behind", "ride"])
    .t("stand", "They stand with your weight on their back", 25, I.FH_SNAPPED, "Their hands come off the mat", ["go-behind"]);

  // =====================================================================================================
  r.sit(`${FT}.guillotine-wrapped`, "fh.top", "Guillotine wrapped, deep", "you", 0,
    "Your arm is around the neck with the wrist or forearm blade under the chin and your hands connected. Their head is held against your ribs or chest; they are trying to posture, lift their head or roll out. Your hips decide whether the choke finishes.",
    ["arm around the neck, blade under the chin", "hands clasped (palm-to-palm or gable)"], ["fighting to pull the head out, hand on your wrist"],
    "Close the space: elbow up, hips under them, lift as one motion.", "head-position isolate angle", `${FT}.guillotine-wrapped`)
    .o("finish-standing", "Finish: elbow up, hips forward", "submission", ["Your wrist blade is under the chin", "Your hips are under or in front of them"],
      "Lift the choking elbow while extending your hips: the blade closes on the throat and the carotids.",
      "A loose blade only compresses the jaw: the head pops out and you get shot on.",
      ["Keep the wrist deep under the chin, both hands connected.", "Lift the choking elbow high above the shoulder line (high-elbow variation).", "Extend the hips forward and arch slightly.", "Tap is the end: release on the first tap."],
      "isolate head-position fulcrum",
      [[`${FT}.tap-guillotine`, 35, "success", "Cannot posture out and taps"],
       [`${FT}.guillotine-wrapped`, 25, "stuffed", "Keeps the chin down, you reset the grip"],
       [`${FT}.arm-in`, 15, "partial", "Gets an arm in the wrap"],
       [I.SIDE_B_FLAT, 25, "countered", "Pulls the head out and finishes a takedown on you"]], { g: "s.guillotine-high-elbow" })
    .o("pull-guard-finish", "Pull guard and finish from closed guard", "submission", ["Your hands are connected", "They cannot lift out immediately"],
      "Sitting down puts their body weight into the choke and your legs on their hips: the classic guillotine finish.",
      "A shallow guillotine with a pulled guard gives up position if they pull the head out.",
      ["Keep the elbow up and sit to your hip.", "Close the legs around their waist.", "Lift and extend."],
      "isolate head-position chain",
      [[I.CLOSED_BROKEN, 35, "success", "Falls forward into your guard with the choke on"],
       [I.CLOSED_THEY_POSTURED, 30, "partial", "Pulls the head out and postures"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps past the half-formed guard"],
       [I.OPEN_B, 15, "stuffed", "Backs away"]], { g: "t.closed-guillotine" })
    .o("release-go-behind", "Release and take the back", "back-take", ["They are turning to escape the head", "You can step behind them"],
      "When they yank the head out, release and ride the momentum behind them.",
      "Releasing too late gives them the front headlock back.",
      ["Let the head slip and step behind.", "Seatbelt.", "Ride."],
      "back-line chain angle",
      [[I.SEATBELT, 35, "success", "Turns away as you release"],
       [I.TURTLE_RIDING, 25, "partial", "Drops to the knees"],
       [I.FH_SNAPPED, 25, "stuffed", "Holds the head"],
       [I.DISTANCE, 15, "countered", "Escapes the grip"]], { g: "t.guillotine-to-back" })
    .o("guillotine-sprawl", "Sprawl and finish", "submission", ["Their hips are lifted", "Your hips can sink behind them"],
      "Sprawling with the wrap on the head drives the neck onto the blade: finish with the hips.",
      "A late sprawl lets them stand and carry you.",
      ["Throw the legs back and sink the hips.", "Lift the elbow.", "Pressure forward."],
      "pressure isolate head-position",
      [[`${FT}.tap-guillotine`, 30, "success", "Cannot clear the head"],
       [`${FT}.guillotine-wrapped`, 25, "stuffed", "Holds out"],
       [I.FH_SPRAWLED, 25, "partial", "Falls forward out of the wrap"],
       [I.SIDE_B_FLAT, 20, "countered", "Drives through your hips"]], { g: "s.guillotine" })
    .b("crossface-twist", "Twist the chin across (crossface guillotine)", "illegal", "ADCC bans a crossface guillotine that twists the chin; it is also a neck crank elsewhere.", "Keep the blade straight under the chin.", { legal: "XXX" })
    .b("jump-guard-wrap", "Jump to closed guard while wrapped", "illegal", "A jumping guard is a severe foul for IBJJF white belts from 2027-01-01 and can injure your neck and theirs.", "Sit down, do not jump.")
    .t("escape-head", "They pull the head out", 30, I.FH_SNAPPED, "Their chin lifts and they pull their head back", ["finish-standing", "release-go-behind"]);

  // =====================================================================================================
  r.sit(`${FT}.arm-in`, "fh.top", "Arm-in guillotine", "you", 0,
    "Your wrap includes their head and one of their arms: the trapped arm's shoulder presses one side of the neck while your arm closes the other. Their trapped arm cannot post; they are trying to roll toward the trapped side or drive forward.",
    ["arm around head and one arm", "gable grip"], ["trapped arm inside, driving forward"],
    "Do not let them drive forward into you: keep your hips under or to the side.", "isolate head-position angle")
    .o("finish-arm-in", "Finish the arm-in guillotine", "submission", ["Their arm is trapped inside the wrap", "Hands locked"],
      "Pull the elbow high and extend the hips; the trapped shoulder does half the choke.",
      "A trapped arm lets them roll over their shoulder and land on top.",
      ["Keep your hands locked tight to your chest.", "Lift the elbow, turn your body toward the trapped arm.", "Extend the hips."],
      "isolate head-position angle",
      [[`${FT}.tap-guillotine`, 40, "success", "Cannot roll out"],
       [`${FT}.arm-in`, 20, "stuffed", "Drives forward and resets"],
       [I.SIDE_B_FLAT, 25, "countered", "Rolls over the shoulder and lands on top"],
       [I.FH_SNAPPED, 15, "partial", "Pulls the arm out"]], { g: "s.guillotine-arm-in" })
    .o("pull-guard-arm-in", "Pull guard with the arm-in guillotine", "submission", ["They cannot slam you"],
      "Sitting down locks them over your hips, the arm-in guillotine tightens when they drive forward.",
      "A lifted opponent can slam you; do not pull when they are standing tall.",
      ["Keep the arm-in wrap.", "Sit to the hip and close the guard.", "Finish."],
      "isolate head-position chain",
      [[I.CLOSED_BROKEN, 40, "success", "Falls forward over the legs with the choke on"],
       [I.CLOSED_THEY_POSTURED, 20, "partial", "Pulls the head out and postures"],
       [I.SIDE_B_FLAT, 25, "countered", "Steps past"],
       [I.OPEN_B, 15, "stuffed", "Backs away"]], { g: "t.closed-guillotine" })
    .o("switch-to-high-elbow", "Release the arm-in and go high-elbow", "submission", ["Their arm is wriggling out"],
      "If the trapped arm starts to escape, re-set into a standard high-elbow wrap.",
      "A loose re-set gives them the head.",
      ["Slide the arm deeper.", "Lift the elbow high.", "Extend."],
      "isolate head-position angle",
      [[`${FT}.tap-guillotine`, 30, "success", "Cannot stop the high elbow"],
       [`${FT}.guillotine-wrapped`, 35, "partial", "Pulls the arm out"],
       [I.FH_SNAPPED, 35, "stuffed", "Escapes the head"]], { g: "s.guillotine-high-elbow" })
    .b("drive-forward", "Drive forward into a locked arm-in", "dangerous", "Driving into a locked arm-in tightens the choke on yourself if the grip slips and lets them roll on top.", "Pull the elbow and hips back.")
    .b("lift-slam", "Lift them and drop them", "illegal", "Slamming is illegal in all three rulesets here.", "Pull guard or sprawl.", { legal: "XXX" })
    .t("roll", "They roll over the trapped shoulder", 40, I.SIDE_B_FLAT, "Their trapped shoulder drops and the head turns", ["finish-arm-in", "switch-to-high-elbow"]);

  // =====================================================================================================
  r.sit(`${FT}.arm-threaded`, "fh.top", "Arm threaded (d'arce / anaconda)", "you", 0,
    "Your choking arm is threaded under their neck and through their near armpit (d'arce) or through the far armpit (anaconda). Your head is tight to their back; their trapped arm is close to their neck. You decide the finish by circling or rolling.",
    ["arm under the neck and armpit", "hand to biceps or gable"], ["trapped arm and neck"],
    "Lock the grip and walk toward the choke side: do not rush the roll.", "isolate head-position chain")
    .o("darce-finish", "Finish the d'arce", "submission", ["Choke arm through the near armpit", "Hand on your own biceps"],
      "Circle toward the choking side with your head tight and your hips low: their shoulder closes one carotid and your forearm the other.",
      "Letting your head slip off their back loses the squeeze.",
      ["Lock the choking hand on the opposite biceps and drive the other hand behind their head.", "Walk your hips perpendicular to theirs.", "Sprawl and squeeze, elbows toward each other."],
      "isolate head-position fulcrum",
      [[`${FT}.tap-darce`, 40, "success", "Cannot turn out"],
       [`${FT}.arm-threaded`, 25, "stuffed", "Shrimps the head toward the thread"],
       [I.FH_SPRAWLED, 20, "partial", "Pulls the near arm out of the thread"],
       [I.SIDE_B_FLAT, 15, "countered", "Rolls through the choke and lands on top"]], { g: "s.darce" })
    .o("anaconda-finish", "Finish the anaconda (gator roll)", "submission", ["Arm through the far armpit", "Gable grip"],
      "Roll them over the trapped shoulder while squeezing: the roll finishes the arm-triangle choke.",
      "A weak roll leaves you underneath.",
      ["Lock the gable grip and pinch the elbows.", "Roll over the shoulder you have trapped.", "Land on top and squeeze."],
      "isolate head-position chain",
      [[`${FT}.tap-anaconda`, 35, "success", "Is rolled and taps"],
       [I.SIDE_T, 15, "partial", "Rolls with you and you land on top in side control"],
       [`${FT}.arm-threaded`, 25, "stuffed", "Holds the posture"],
       [I.SIDE_B_FLAT, 25, "countered", "Rolls you the other way and lands on top"]], { g: "s.anaconda" })
    .o("darce-back", "Release the thread and take the back", "back-take", ["They are turning to escape"],
      "When they turn their hips out of the choke, release and slide behind them.",
      "Releasing early loses the control.",
      ["Release the grip and slide your hips behind.", "Seatbelt.", "Chest to back."],
      "back-line chain angle",
      [[I.SEATBELT, 35, "success", "Turns away"],
       [I.TURTLE_RIDING, 25, "partial", "Drops to the knees"],
       [`${FT}.arm-threaded`, 20, "stuffed", "Holds the posture"],
       [I.FH_SPRAWLED, 20, "partial", "Escapes the thread and spins"]], { g: "t.darce-to-back" })
    .o("necktie", "Switch to the necktie grip", "submission", ["Their near arm is trapped and their head is below your chest"],
      "The d'arce thread becomes a necktie when you keep the head-and-arm grip and drop the shoulder or step the leg over instead of circling.",
      "A loose gable grip lets them flatten and pull the head out.",
      ["Keep the arm under the neck and the other under the near armpit.", "Lock a gable grip against the side of the neck.", "Choose the Japanese shoulder drop or the Peruvian leg-over finish."],
      "isolate head-position chain",
      [[`${FT}.necktie`, 3, "success", "Cannot straighten out of the gable grip"],
       [`${FT}.arm-threaded`, 2, "stuffed", "Pulls the near arm back through the thread"],
       [I.FH_SPRAWLED, 1.5, "countered", "Flattens and turns the hips out"]], { g: "s.japanese-necktie" })
    .b("neck-crank-thread", "Crank the head back with the thread", "illegal", "Cranking the neck instead of choking is a neck crank: illegal here.", "Squeeze the elbows for a choke.", { legal: "XXX" })
    .b("roll-wrong-way", "Roll away from the trapped shoulder", "low-percentage", "Rolling against the trapped shoulder frees the arm and puts you on the bottom.", "Roll over the trapped shoulder.")
    .t("pull-arm", "They pull the trapped arm out", 35, I.FH_SPRAWLED, "Their elbow drives back and the head turns", ["darce-finish", "darce-back"]);

  // =====================================================================================================
  r.sit(`${FT}.necktie`, "fh.top", "Necktie: head and near arm threaded", "you", 0,
    "Your choking arm is under their neck and your other arm is under their near armpit; your hands are locked in a gable grip against the side of their neck and their head is below your chest. Their near arm is trapped and their hips are still under them: you can drop the shoulder for the Japanese necktie or step the leg over for the Peruvian.",
    ["arm under the neck", "arm under the near armpit", "gable grip at the neck"], ["head and near arm trapped", "hands on the mat or your hips"],
    "The necktie finishes with the body, not the arms: drop the shoulder or step the leg over, and keep the gable grip tight to the neck.", "isolate head-position chain")
    .o("japanese", "Japanese necktie: drop onto the shoulder", "submission", ["the gable grip is locked against the side of their neck", "their near leg is reachable to step over"],
      "The Japanese finish is a shoulder drop: step over their near leg, fall onto the choking shoulder and let your torso rotate the neck into the grip. It is a choke, not an arm squeeze.",
      "If you pull with the arms instead of dropping the shoulder, the finish becomes a neck crank and gets stopped; if you release the gable grip the head comes out.",
      ["Keep the gable grip tight against the side of the neck", "Step your near leg over their near leg or back", "Fall onto the choking shoulder and cross your legs", "Extend your back and pull their head into the grip"],
      "isolate head-position fulcrum",
      [[`${FT}.tap-japanese-necktie`, 2.5, "success", "cannot turn the head out of the gable grip"],
       [`${FT}.necktie`, 2, "stuffed", "keeps their base and you cannot step over the leg"],
       [I.SIDE_B_FLAT, 1.5, "countered", "turns their hips and rolls you onto your back"],
       [I.FH_SPRAWLED, 1, "partial", "flattens and you keep the head control"]], { g: "s.japanese-necktie" })
    .o("peruvian", "Peruvian necktie: leg over the back", "submission", ["the gable grip is locked", "one leg can come over their back or beside their head"],
      "The Peruvian finish uses the leg: drape the thigh or shin over their back or head, sit through and extend, and the forearm drives into the neck. It saves the necktie when you cannot step over their leg.",
      "A leg that lands beside the neck instead of on the back or head turns the finish into a crank; if the grip is loose they sit up through it.",
      ["Keep the gable grip and pull their head toward your ribs", "Step one leg over their back or beside their head", "Sit through to your hip and extend the leg", "Pull the grip into your chest as the leg extends"],
      "isolate head-position chain",
      [[`${FT}.tap-peruvian-necktie`, 2.5, "success", "cannot clear the leg or the grip"],
       [`${FT}.necktie`, 2, "stuffed", "keeps their hips under them and blocks the leg"],
       [I.SIDE_B_FLAT, 1.5, "countered", "sits up through the grip and lands on top"]], { g: "s.peruvian-necktie" })
    .o("bail-darce", "Reset to the d'arce", "submission", ["the near arm is still inside the thread"],
      "If they flatten and the leg cannot come over, circling to the d'arce is the same grip with a different finish.",
      "Releasing the necktie angle gives them a moment to pull the arm.",
      ["Keep the arm under the near armpit", "Walk your hips perpendicular to theirs", "Lock the hand to your biceps and squeeze"],
      "isolate chain",
      [[`${FT}.tap-darce`, 2, "success", "cannot turn out of the circle"],
       [`${FT}.arm-threaded`, 2, "partial", "pulls the arm but you keep the head"],
       [I.FH_SPRAWLED, 1.5, "countered", "flattens and clears the thread"]], { g: "s.darce" })
    .b("crank", "Finish the necktie as a neck crank", "illegal", "Pulling the head across instead of dropping the shoulder or extending the leg is a spinal lock without a choke: illegal at IBJJF white (row 22), in sub-only and in ADCC. The finish must be a choke.", "Drop the shoulder or extend the leg so the forearm closes the neck.")
    .b("no-arm", "Necktie without the near arm trapped", "missing-prerequisite", "With the near arm free they post, turn the head out and sit up; the gable grip needs the head and the near arm inside the same clamp.", "Thread the near arm first, or use the guillotine.")
    .t("flatten", "They flatten and turn their hips out", 4, I.FH_SPRAWLED, "their hips drop to the mat and their near shoulder turns away from the grip", ["japanese", "bail-darce"])
    .t("pull-arm", "They pull the near arm out of the thread", 3, `${FT}.arm-threaded`, "their elbow drives back and their head turns toward the opening", ["peruvian", "japanese"]);

  // =====================================================================================================
  r.sit(`${FT}.hands-clearing`, "fh.top", "They are clearing your head control", "contested", 1,
    "Your front headlock is half-formed: they have a hand or forearm across your chin strap or on your wrist and are posturing up. Your head control is leaking; their hips are under them again.",
    ["partial head control"], ["hand clearing your wrist or arm, posturing"],
    "Decide now: re-snap harder, go behind, or release to neutral.", "head-position posture-base angle")
    .o("re-snap", "Re-snap the head lower", "off-balance", ["Their head is below your shoulder", "Your near hand is still on the neck"],
      "Pull the head down with the hip drop and take the position back.",
      "A second weak snap lets them shoot.",
      ["Drop your hips and snap down.", "Step back to the side.", "Re-wrap."],
      "head-position kuzushi posture-base",
      [[I.FH_SNAPPED, 40, "success", "Folds back down"],
       [`${FT}.hands-clearing`, 25, "stuffed", "Holds the posture"],
       [I.DISTANCE, 20, "stuffed", "Pulls free"],
       [I.FH_CAUGHT, 15, "countered", "Reverses your wrap and snaps you"]])
    .o("go-behind-quick", "Go behind now", "back-take", ["Their arms are busy with the wrist"],
      "A half-cleared head still lets you go behind if the arm you are clearing is blocked.",
      "If they turn with you the move fails.",
      ["Pin the near arm and step behind.", "Seatbelt.", "Chest to back."],
      "back-line angle head-position",
      [[I.SEATBELT, 30, "success", "Cannot turn"],
       [`${BL}.rear-standing`, 25, "partial", "Stays on its feet"],
       [`${FT}.hands-clearing`, 25, "stuffed", "Turns out"],
       [I.FH_CAUGHT, 20, "countered", "Escapes and snaps"]], { g: "t.fh-go-behind" })
    .o("reset", "Release and re-engage", "reset", ["Their posture is coming up"],
      "Let go cleanly and keep your stance: your hips are still ahead.",
      "A slow release gives them a snap.",
      ["Step back.", "Raise your hands.", "Square."],
      "distance posture-base",
      [[I.DISTANCE, 70, "success", "Resets"],
       [I.FH_CAUGHT, 15, "countered", "Snaps as you let go"],
       [`${N}.shot-incoming`, 15, "countered", "Shoots"]])
    .b("hold-on", "Hold on with a weak wrist grip", "low-percentage", "A weak grip is stripped and you lose the angle.", "Re-snap or release.")
    .t("pop", "They pop up and shoot", 30, `${N}.shot-incoming`, "Their hands push your thighs and their hips rise", ["re-snap", "go-behind-quick"]);

  // =====================================================================================================
  // FRONT HEADLOCK: DEFENDER
  r.sit(I.FH_CAUGHT, "fh.bottom", "Caught in a front headlock, standing", "them", 2,
    "Your head is under their armpit or trapped by an arm around the neck; you are bent at the waist, hips back, hands on their thighs or hips. They control the head and are looking to snap you to the mat, wrap a guillotine or spin behind.",
    ["hands on their hips or the arm at your neck"], ["head under their arm", "hand on the back of your head or around your neck"],
    "Posture and clear the strap first: strip the chin and get your head to the same side as theirs, near arm inside.", "posture-base head-position hip-mobility", I.FH_CAUGHT)
    .o("posture-clear", "Posture up and clear the chin strap", "frame", ["Your near arm is inside, not trapped", "Your hips are back under you"],
      "Stand tall, strip the wrist with both hands and bring the head up: this is the core of the defence.",
      "Pulling the head straight back against a locked wrap tightens the choke.",
      ["Strip the chin strap wrist with both hands, pulling it away from the throat.", "Drive your hips under you and stand tall.", "Pop the head out toward the shoulder side."],
      "posture-base head-position frames",
      [[`${FB}.hands-clear`, 35, "success", "Loses the strap"],
       [I.DISTANCE, 15, "success", "Releases and steps away"],
       [I.FH_CAUGHT, 30, "stuffed", "Re-establishes the head control"],
       [`${FB}.guillotine-wrapped`, 20, "countered", "Wraps the neck as you stand"]], { g: "t.fh-escape-posture" })
    .o("pummel-underhook", "Pummel an underhook and come up", "grip", ["Your near arm is free"],
      "An underhook under their wrapping arm turns the front headlock into an over-under clinch.",
      "Slow pummelling gives them the snap.",
      ["Slide your near arm under their armpit.", "Drive the head up and to the underhook side.", "Step in."],
      "underhook head-position inside-space",
      [[`${U}.over-under`, 40, "success", "Loses the head control"],
       [I.FH_CAUGHT, 25, "stuffed", "Tightens the head"],
       [`${FB}.sprawled-under`, 20, "countered", "Snaps you down"],
       [`${FB}.arm-threaded`, 15, "countered", "Threads your exposed arm"]])
    .o("turn-in-bodylock", "Turn in and lock around their waist", "transition", ["You can bring your hips in"],
      "Hug their waist and drive your head to the armpit: a bodylock takes the front headlock apart.",
      "Without tight hips they drop their weight and flatten you.",
      ["Wrap both arms around their waist, hands locked.", "Pull your head out under the arm.", "Pull hips tight."],
      "pressure inside-space head-position",
      [[`${BL}.front-locked`, 35, "success", "Loses the head"],
       [I.FH_CAUGHT, 30, "stuffed", "Holds"],
       [`${FB}.sprawled-under`, 25, "countered", "Sprawls"],
       [`${FB}.guillotine-wrapped`, 10, "countered", "Wraps"]], { g: "t.underhook-to-bodylock" })
    .o("pull-guard-hl", "Sit through and pull closed guard", "retention", ["Their weight is not on your back", "The arm is not locked on your neck"],
      "Sitting through with your near arm out of the wrap gives you a guard instead of a front headlock.",
      "If their grip is deep a sit becomes a guillotine finish for them.",
      ["Clear your near arm outside.", "Sit through to the hip.", "Lock your legs around their waist."],
      "hip-mobility distance frames",
      [[I.CLOSED_THEY_POSTURED, 30, "success", "Falls into your guard"],
       [I.OPEN_B, 20, "partial", "Steps away"],
       [`${FB}.guillotine-sat`, 25, "countered", "Follows the sit with a guillotine"],
       [I.SIDE_B_FLAT, 25, "countered", "Steps past"]], { g: "t.fh-guard-pull" })
    .b("push-straight", "Push their hips with both hands", "low-percentage", "Straight arms only keep the head down and give them the snap or the spin.", "Strip the wrist.")
    .b("grab-leg", "Grab a leg while head is trapped", "dangerous", "Reaching for a leg with your head trapped gives them a free guillotine.", "Clear the head first.")
    .t("snap", "They snap you to your knees", 35, `${FB}.sprawled-under`, "A hard downward jerk on your head", ["posture-clear", "turn-in-bodylock"])
    .t("guillotine", "They wrap the guillotine", 25, `${FB}.guillotine-wrapped`, "Their arm slides around your neck", ["posture-clear", "pummel-underhook"])
    .t("go-behind", "They spin behind you", 25, I.BACK_ON, "Their outside foot steps behind your hip", ["pummel-underhook", "turn-in-bodylock"])
    .t("thread", "They thread under your arm", 15, `${FB}.arm-threaded`, "Their free arm slides under your near arm", ["posture-clear", "pummel-underhook"]);

  // =====================================================================================================
  r.sit(`${FB}.sprawled-under`, "fh.bottom", "Sprawled on, you on your knees", "them", 3,
    "You are on your knees or hips with your head under their chest and their hips sprawled back; their chest is on your shoulder blades and they control your head. Your near arm is exposed. Choke threats and the back take are next.",
    ["hands on the mat"], ["chest on your shoulders", "head control"],
    "Do not stay flat: protect the near arm and make a defence move now.", "hip-mobility head-position frames", `${FB}.sprawled-under`)
    .o("granby", "Granby roll to guard", "escape", ["Your near arm is inside", "You can get a shoulder to the mat"],
      "Roll over the shoulder toward your back and replace the guard: it is the main way out of a flat front headlock.",
      "A weak roll gives them the back as you turn.",
      ["Tuck the chin and drive the shoulder to the mat.", "Roll over to your back and bring the knees in.", "Frame their hip and head."],
      "hip-mobility inside-space frames",
      [[I.OPEN_B, 35, "success", "Cannot follow the roll"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins one leg"],
       [I.BACK_ON, 25, "countered", "Follows the roll and takes the back"],
       [`${FB}.guillotine-wrapped`, 25, "countered", "Wraps as you roll"]], { g: "t.fh-granby" })
    .o("clear-and-come-up", "Clear the head and come to a knee", "escape", ["Your hips are free"],
      "Strip the arm around your neck and get to one knee: a base from which to stand.",
      "A slow rise gets the head pushed back down.",
      ["Strip the head control.", "Post and step the outside foot up.", "Come to a tall knee."],
      "posture-base head-position hip-mobility",
      [[`${FB}.hands-clear`, 35, "success", "Loses control"],
       [I.DISTANCE, 15, "success", "Releases"],
       [`${FB}.sprawled-under`, 25, "stuffed", "Pushes you back down"],
       [`${FB}.arm-threaded`, 25, "countered", "Threads the arm"]])
    .o("sit-through", "Sit through to guard", "retention", ["Your hips can slide to the side"],
      "Slide your hips out and sit: your guard is open, their head control is cut.",
      "A sit through to a locked guillotine is a finish.",
      ["Slide the hips toward the free side.", "Sit through and clear the arm.", "Feet on their hips."],
      "hip-mobility frames inside-space",
      [[I.OPEN_B, 30, "success", "Loses their position"],
       [I.CLOSED_THEY_POSTURED, 10, "success", "Falls into your legs"],
       [`${FB}.guillotine-sat`, 25, "countered", "Holds the guillotine as you sit"],
       [I.BACK_ON, 20, "countered", "Follows you to the back"],
       [I.SIDE_B_FLAT, 15, "countered", "Falls into side control"]], { g: "t.fh-guard-pull" })
    .o("turn-to-turtle", "Turn to your knees and tuck the elbows", "escape", ["You cannot clear the head"],
      "If nothing works, turn to a tight turtle: elbows in, chin tucked, ready to roll or stand.",
      "You give them the ride and the hooks.",
      ["Turn to your knees, elbows inside.", "Chin tucked.", "Plan the next move."],
      "frames posture-base hip-mobility",
      [[I.TURTLE_TURTLED, 60, "success", "Takes the ride"],
       [I.BACK_ON, 25, "countered", "Takes the back"],
       [`${FB}.guillotine-wrapped`, 15, "countered", "Wraps"]])
    .b("grab-ankle", "Grab their ankle and pull", "low-percentage", "Reaching back for the ankle exposes the neck and the arm for a choke.", "Strip the head first.")
    .b("stay-flat", "Lie flat on your stomach", "dangerous", "Flat on the belly you give up the back and every choke.", "Move: granby or turn.")
    .t("thread", "They thread the darce or anaconda", 30, `${FB}.arm-threaded`, "Their free arm slides under your near armpit", ["granby", "clear-and-come-up"])
    .t("gilly", "They wrap the guillotine", 25, `${FB}.guillotine-wrapped`, "Their arm goes around your neck", ["granby", "clear-and-come-up"])
    .t("back", "They go behind and take the back", 45, I.BACK_ON, "Their hips cut to your side and a hand slides under your armpit", ["granby", "turn-to-turtle"]);

  // =====================================================================================================
  r.sit(`${FB}.guillotine-wrapped`, "fh.bottom", "Guillotine on you (standing / kneeling)", "them", 3,
    "Their arm is around your neck with the blade under your chin and their hands clasped. You are bent forward and running out of space. The finish is a matter of seconds.",
    ["near hand on their wrist"], ["arm around the neck, hands clasped"],
    "Hands on the wrist and elbow first; do not fight the squeeze with the neck alone: tap before the lights dim.", "head-position frames posture-base", `${FB}.guillotine-wrapped`)
    .o("two-on-one", "Two-on-one the choking wrist and pop the chin out", "frame", ["Both your hands are free"],
      "Stripping the wrist takes the blade off the throat and gives you room to pull the head out.",
      "If the elbow is high you are late; do not wait.",
      ["Grab the choking wrist with both hands and pull it away from the throat.", "Tuck your chin against the blade side and turn your face toward the elbow.", "Pull the head out of the wrap."],
      "frames head-position posture-base",
      [[`${FB}.hands-clear`, 35, "success", "Loses the wrist"],
       [`${FB}.guillotine-wrapped`, 25, "stuffed", "Keeps the grip tight"],
       [`${FB}.tapped-guillotine`, 25, "countered", "Squeezes through the strip: you tap or go out"],
       [I.CLOSED_THEY_POSTURED, 15, "partial", "Pulls guard"]])
    .o("turn-toward-elbow", "Turn toward the choking elbow and walk around", "escape", ["Their hips are not locked around you"],
      "Walking toward the choking arm relieves the blade and positions you to pass.",
      "Walking away from the arm tightens the choke.",
      ["Turn your chest toward the choking elbow.", "Walk your hips around.", "Drive the shoulder through to side."],
      "pressure alignment hip-mobility",
      [[I.SIDE_T, 15, "success", "Loses the grip as you pass"],
       [`${FB}.hands-clear`, 20, "partial", "Pulls the head out"],
       [`${FB}.tapped-guillotine`, 35, "countered", "Squeezes as you walk"],
       [I.SIDE_B_FLAT, 30, "countered", "Rolls you to side"]], { g: "t.fh-von-flue-pass" })
    .o("tap", "Tap early", "reset", ["The choke is fully on"],
      "Tapping saves your neck and ends the round with your joints intact.",
      "Nothing: waiting is the risk.",
      ["Tap their body or the mat clearly.", "Say tap.", "Reset."],
      "posture-base",
      [[`${FB}.tapped-guillotine`, 100, "success", "Releases on the tap"]])
    .b("explode-up", "Explode up and lift your head", "dangerous", "Lifting your head into a locked guillotine tightens the blade on your throat.", "Strip the wrist and turn.")
    .b("punch-body", "Strike to the ribs", "illegal", "Striking is not allowed in any ruleset here.", "Use the two-on-one.")
    .t("finish", "They finish the guillotine", 50, `${FB}.tapped-guillotine`, "Their elbow rises and the hips extend", ["two-on-one", "turn-toward-elbow", "tap"])
    .t("guard", "They pull guard to finish", 40, `${FB}.guillotine-sat`, "They sit to the hip with the wrap on", ["two-on-one", "turn-toward-elbow"]);

  // =====================================================================================================
  r.sit(`${FB}.arm-threaded`, "fh.bottom", "Arm threaded on you (d'arce / anaconda)", "them", 3,
    "Their arm has threaded under your neck and armpit and they are locking the hand to the biceps or the gable grip. Your trapped shoulder is already pressing one side of your neck.",
    ["near elbow trapped"], ["arm through your armpit", "head tight to your back"],
    "Get your near arm back and the head out before the lock closes: turn the head toward the forearm.", "isolate head-position alignment", `${FB}.arm-threaded`)
    .o("pull-arm-out", "Pull the near arm out and hug the ribs", "frame", ["The grip is not yet locked"],
      "Pulling the trapped arm back through the thread gives you your arm back and shuts off the choke.",
      "A half-pull still leaves the head trapped.",
      ["Pull the arm back toward your hip.", "Keep the elbow tight.", "Drive the head up."],
      "frames isolate head-position",
      [[`${FB}.sprawled-under`, 30, "partial", "Loses the thread but keeps the head"],
       [`${FB}.hands-clear`, 15, "success", "Loses the thread"],
       [`${FB}.arm-threaded`, 25, "stuffed", "Holds the thread"],
       [`${FB}.tapped-darce`, 30, "countered", "Locks the choke as you pull"]])
    .o("come-to-knee", "Drive the shoulder back and come to a knee", "escape", ["You are not flat"],
      "Posture the trapped shoulder back into them and come up to a knee to reduce the squeeze.",
      "Standing without clearing the arm lets them roll you.",
      ["Turn the head toward the forearm.", "Drive the trapped shoulder back.", "Come up to a tall knee."],
      "posture-base head-position alignment",
      [[`${FB}.hands-clear`, 25, "success", "Loses the grip"],
       [I.FH_CAUGHT, 25, "partial", "Stays on the head but you are back up"],
       [`${FB}.tapped-anaconda`, 25, "countered", "Rolls you and finishes"],
       [`${FB}.arm-threaded`, 25, "stuffed", "Holds"]])
    .o("roll-with", "Roll toward the choke side", "escape", ["The roll is not already underway"],
      "Rolling with the gator roll leaves you on the right side of the arm and sometimes on top.",
      "Rolling the wrong way finishes the choke.",
      ["Roll over the trapped shoulder.", "Free the near arm.", "Land on your side and hip-escape."],
      "hip-mobility angle posture-base",
      [[I.SIDE_T, 10, "reversal", "Loses the grip as you roll"],
       [I.OPEN_B, 25, "partial", "Pulls you to the back and you recover guard"],
       [`${FB}.tapped-anaconda`, 35, "countered", "Rolls you into the squeeze"],
       [I.SIDE_B_FLAT, 30, "countered", "Settles on top"]])
    .o("tap", "Tap early", "reset", ["The choke is tight"],
      "A tapped d'arce or anaconda is better than an unconscious one: blood chokes work in seconds.",
      "None.",
      ["Tap clearly.", "Say tap.", "Reset."],
      "posture-base",
      [[`${FB}.tapped-darce`, 100, "success", "Releases on the tap"]])
    .b("lift-head-up", "Raise your head and pull away", "dangerous", "Pulling the head up into the thread tightens the arm triangle.", "Turn the head toward the forearm.")
    .b("post-trapped", "Post the trapped arm on the mat", "dangerous", "Posting the trapped arm drives the shoulder into the carotid.", "Pull the arm back inside.")
    .t("finish-darce", "They finish the d'arce", 45, `${FB}.tapped-darce`, "They circle toward the choke side", ["pull-arm-out", "come-to-knee", "tap"])
    .t("finish-anaconda", "They gator-roll to the anaconda", 40, `${FB}.tapped-anaconda`, "They roll over their own trapped shoulder", ["roll-with", "come-to-knee", "tap"])
    .t("go-behind", "They release and take the back", 15, I.BACK_ON, "Their hips slide behind", ["come-to-knee"]);

  // =====================================================================================================
  r.sit(`${FB}.guillotine-sat`, "fh.bottom", "Guillotine as they pull guard (you in their closed guard)", "them", 3,
    "They sat to guard with a guillotine already wrapped: you are bent forward over their hips with their legs closing around your waist. If you posture straight up you strengthen their choke; the Von Flue and the pass are open if you commit.",
    ["hands on their hips"], ["guillotine wrap", "legs closing or closed around you"],
    "Do not posture up: drive the chest toward the choking arm side and pass or Von Flue.", "pressure position-first dilemma", `${FB}.guillotine-sat`)
    .o("von-flue", "Von Flue: step over and shoulder-choke", "submission", ["Their legs are not yet locked", "Their choking arm is on the side you can turn into"],
      "Turn your chest toward the choking arm, step your far leg over to side control and drive your shoulder into their neck while their arm lies across your back: their guillotine becomes their own neck choke.",
      "If their legs are locked tight you cannot step and you stay in the choke.",
      ["Turn your chest toward the guillotine arm and keep your head low.", "Step the far foot over their legs to side control.", "Drive your shoulder into their neck and sit your hips down.", "Hold until they tap."],
      "position-first pressure dilemma",
      [[`${FB}.tap-von-flue`, 25, "success", "Cannot release the arm in time and taps"],
       [I.SIDE_T, 25, "partial", "Releases the guillotine and you settle on top"],
       [`${FB}.tapped-guillotine`, 25, "countered", "Locks the legs and finishes before you pass"],
       [I.CLOSED_TOP, 25, "stuffed", "Finishes the guard and keeps you in it"]], { g: "t.fh-von-flue-pass" })
    .o("pass-drive", "Drive through to side control", "pass", ["Legs open or loose"],
      "Same drive without the choke: turn the head toward the arm and walk to side control.",
      "A locked guard stops it.",
      ["Turn your chest toward the arm.", "Walk your feet around.", "Settle your shoulder on the chest."],
      "pressure position-first angle",
      [[I.SIDE_T, 40, "success", "Releases the wrap as you pass"],
       [`${FB}.tapped-guillotine`, 25, "countered", "Squeezes as you drive"],
       [I.CLOSED_TOP, 35, "stuffed", "Stays locked"]], { g: "t.fh-von-flue-pass" })
    .o("hand-fight-posture", "Hand-fight the wrist and posture slightly", "frame", ["Your hands can reach their wrist"],
      "Strip the choke wrist and wiggle the head out of the wrap sideways.",
      "Posturing straight tightens the choke.",
      ["Two-on-one the choking wrist.", "Turn the face to the elbow.", "Slip the head to the side."],
      "frames head-position posture-base",
      [[I.CLOSED_TOP, 45, "success", "Loses the wrap"],
       [`${FB}.guillotine-sat`, 20, "stuffed", "Re-sets"],
       [`${FB}.tapped-guillotine`, 35, "countered", "Squeezes"]])
    .b("stand-up", "Stand and lift them", "dangerous", "Lifting a guard player who holds a guillotine is a slam risk (illegal) and a classic way to get choked.", "Von Flue or pass instead.", { g: "t.closed-slam", legal: "XXX" })
    .b("posture-straight", "Posture straight up", "dangerous", "Straight posture is exactly what the guillotine needs: it draws the neck onto the blade.", "Turn toward the arm.")
    .t("finish", "They squeeze the guillotine and arch", 55, `${FB}.tapped-guillotine`, "Their hips lift and their elbow rises", ["von-flue", "pass-drive", "hand-fight-posture"])
    .t("lock", "They lock the legs", 45, I.CLOSED_TOP, "Their ankles cross behind your back", ["von-flue", "hand-fight-posture"]);

  // =====================================================================================================
  r.sit(`${FB}.hands-clear`, "fh.bottom", "You cleared the strap", "contested", 1,
    "You got both hands on the wrist and removed the chin strap, your head is level with theirs and your hips are under you; they still have a hand on your neck or head. Both of you are about to re-engage.",
    ["hands on their wrist"], ["loose collar tie or hand on your head"],
    "Use the window: pummel the underhook or reset before they snap again.", "head-position posture-base underhook")
    .o("pummel", "Pummel to an underhook", "grip", ["Your near arm is free"],
      "Take the underhook now: you are in the clinch with the better position.",
      "A slow pummel is a snap.",
      ["Swim the near arm under theirs.", "Head to the underhook side.", "Hips in."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 45, "success", "Loses the head control"],
       [`${U}.they-underhook`, 15, "countered", "Wins the underhook"],
       [I.FH_CAUGHT, 25, "countered", "Re-snaps"],
       [I.DISTANCE, 15, "success", "Releases"]], { g: "t.pummel-underhook" })
    .o("counter-single", "Shoot a single leg on their lead leg", "takedown", ["Their lead leg is forward", "Their hands are on your head"],
      "A counter-shot when they hold your head is dangerous: only with the head inside and the hand on their wrist.",
      "Your head is exposed to a guillotine.",
      ["Strip the hand off your head.", "Step in with your head inside.", "Wrap the leg."],
      "head-position kuzushi posture-base",
      [[`${SL}.head-inside`, 25, "success", "Cannot stop the shot"],
       [I.FH_SPRAWLED_UNDER, 40, "stuffed", "Sprawls"],
       [I.FH_CAUGHT, 35, "countered", "Wraps your head"]], { g: "t.level-change-single" })
    .o("step-away", "Step out and reset", "reset", ["You are not tied up"],
      "A clean reset after the scare is a win.",
      "They may chase.",
      ["Step back.", "Hands up.", "Re-square."],
      "distance posture-base",
      [[I.DISTANCE, 70, "success", "Resets"],
       [`${N}.shot-incoming`, 30, "countered", "Shoots"]])
    .b("celebrate", "Relax your hands after the strip", "dangerous", "The position is not yet yours: they can snap again immediately.", "Move your feet.")
    .t("re-snap", "They re-snap your head", 40, I.FH_CAUGHT, "Their hand slaps on the back of your head", ["pummel", "step-away"]);

  // ---------------- terminals --------------------------------------------------------------------------
  r.end(`${FT}.tap-guillotine`, "fh.top", "Tap: guillotine", "you-win", "s.guillotine",
    "The blade is under the chin, your hips are extended and your elbow is up: the opponent taps. Release the pressure and the grip at once.", "Guillotine finish (frontal guillotine is legal for adult white belts in the seed's rule table).")
    .end(`${FT}.tap-anaconda`, "fh.top", "Tap: anaconda", "you-win", "s.anaconda",
      "The gator roll has put their trapped shoulder against one carotid and your forearm on the other: they tap. Release the grip.", "Anaconda finish.")
    .end(`${FT}.tap-darce`, "fh.top", "Tap: d'arce", "you-win", "s.darce",
      "Circling toward the choking side with your head tight, the arm-triangle compression closes both carotids: they tap. Release the grip at once.", "D'arce finish.")
    .end(`${FB}.tap-von-flue`, "fh.bottom", "Tap: Von Flue", "you-win", "s.von-flue",
      "You stepped over to side control with their guillotine arm across your back and your shoulder on their neck: they tap. Release the shoulder.", "Von Flue counter finish.")
    .end(`${FB}.tapped-guillotine`, "fh.bottom", "Tapped: guillotine", "you-lose", "s.guillotine",
      "The guillotine closed on your neck: you tapped or were put out. Reset and note the tell: where was the hand on your head before the wrap?", "Lost to a guillotine.")
    .end(`${FB}.tapped-anaconda`, "fh.bottom", "Tapped: anaconda", "you-lose", "s.anaconda",
      "The anaconda closed around your neck and trapped shoulder as they rolled over you: you tapped.", "Lost to an anaconda.")
    .end(`${FB}.tapped-darce`, "fh.bottom", "Tapped: d'arce", "you-lose", "s.darce",
      "The d'arce threaded under your armpit and closed as they circled: you tapped.", "Lost to a d'arce.")
    .end(`${FT}.tap-japanese-necktie`, "fh.top", "Tap: Japanese necktie", "you-win", "s.japanese-necktie",
      "The gable grip is at the neck and your shoulder dropped over their head: they tap. Release the grip and the shoulder pressure at once.", "Japanese necktie finish.")
    .end(`${FT}.tap-peruvian-necktie`, "fh.top", "Tap: Peruvian necktie", "you-win", "s.peruvian-necktie",
      "The leg came over the back and extended while the gable grip held the neck: they tap. Release the leg and the grip immediately.", "Peruvian necktie finish.");
}
