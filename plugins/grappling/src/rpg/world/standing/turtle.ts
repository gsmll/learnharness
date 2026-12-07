/** Turtle from both sides: the ride, hooks, short choke, and the defence (sit-out, granby, stand-up). Crucifix is deliberately only a blocked move. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const U = "sit.stand.underhook";
const TT = "sit.turtle.top";
const TB = "sit.turtle.bottom";
const BT = "sit.back.seatbelt.top";

export function turtle(r: Region): void {
  // =====================================================================================================
  r.sit(I.TURTLE_RIDING, "turtle.top", "Riding the turtle from the side", "you", 0,
    "They are on hands and knees with elbows tight; you are beside or just behind their hip, chest on their shoulder blades or ribs, one hand on their far hip or elbow and the other on the near hip or head. You have not got a seatbelt or hooks yet. Your weight stays forward so they cannot sit out.",
    ["chest on their back", "near hand on the hip, far hand on the elbow or head"], ["tight turtle, elbows in, chin tucked"],
    "Chest glued to their back first; hooks and chokes follow position.", "back-line position-first weight-distribution", I.TURTLE_RIDING)
    .o("seatbelt", "Walk to the back and lock the seatbelt", "back-take", ["Their near elbow is not clamped to the ribs", "Your chest is on their shoulder blades"],
      "Cut the angle behind the hips and slide the arm under the near armpit and over the far shoulder: the seatbelt is the platform for the hooks.",
      "Chasing the seatbelt with your hips high lets them sit out or granby.",
      ["Pin their hips with the far hand and bring your hips behind theirs.", "Slide the near arm under the near armpit and the other over the far shoulder.", "Lock your hands (hand-to-wrist) and put your head beside theirs.", "Keep chest glued to their back."],
      "back-line position-first head-position",
      [[I.SEATBELT, 45, "success", "Cannot shake the ride and falls to the side"],
       [`${TT}.behind`, 20, "partial", "Keeps the elbow tight so you sit behind the hips without the seatbelt"],
       [`${TT}.they-sitting-out`, 20, "stuffed", "Sits through the angle"],
       [I.TURTLE_RIDING, 15, "stuffed", "Stays tight turtle"]], { g: "t.turtle-seatbelt" })
    .o("near-hook", "Insert the near hook", "back-take", ["You are beside their hip", "Their hips are not driving back"],
      "Putting the near foot inside their thigh makes the sit-out impossible and sets up the second hook.",
      "A hook inserted without chest control lets them roll over it.",
      ["Step your near leg over their hips and hook inside the thigh.", "Keep the chest forward.", "Prepare the second hook."],
      "back-line position-first pressure",
      [[`${TT}.one-hook`, 45, "success", "Cannot dislodge the hook"],
       [`${TT}.they-sitting-out`, 25, "stuffed", "Sits through before the hook sets"],
       [I.TURTLE_RIDING, 20, "stuffed", "Squeezes the knees together"],
       [`${TB}.base-up`, 10, "reversal", "Kicks the hook off and stands"]])
    .o("short-choke", "Short choke from the ride", "submission", ["Their chin is lifted or their head is posting", "Your chest is on their back"],
      "Slide the choking arm under the chin from the side and clamp the other hand behind their head before they sit out or rebase.",
      "A choke attempt with loose hips lets them sit out and drop you underneath.",
      ["Slide the near arm under the chin and across the throat from the side.", "Clamp your other hand behind their head.", "Squeeze the elbows and expand the chest."],
      "head-position back-line chain",
      [[`${TT}.arm-under-chin`, 35, "success", "Posts the head and you thread the arm"],
       [I.TURTLE_RIDING, 30, "stuffed", "Keeps the chin tucked"],
       [`${TT}.they-sitting-out`, 25, "countered", "Sits out as the arm slides under"],
       [`${TB}.base-up`, 10, "countered", "Drives up to standing"]], { g: "t.turtle-short-choke" })
    .o("roll-side", "Crack the elbow and roll them to side control", "transition", ["Their near elbow is exposed"],
      "Collapse the near elbow and roll them to their side: a safe way to land on side control instead of chasing the back.",
      "A rushed roll leaves your hips on theirs and gives them the guard.",
      ["Drive your shoulder into their near elbow and pull their far hip.", "Roll them toward the far side.", "Settle in side control."],
      "kuzushi position-first pressure",
      [[I.SIDE_T, 35, "success", "Falls over to the side"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg trapped"],
       [I.TURTLE_RIDING, 30, "stuffed", "Holds the base"],
       [I.HQ, 20, "countered", "Rolls into you and recovers guard"]], { g: "t.turtle-roll" })
    .o("break-flat", "Break them flat with the far hip pull", "off-balance", ["You control the far hip", "Your weight is forward"],
      "Pulling the far hip toward you and pushing the shoulders away flattens the turtle; a flat opponent cannot sit out or stand.",
      "Dragging with your own base narrow rolls you over their back.",
      ["Hook the far hip with the near hand.", "Shift your weight forward onto the shoulders.", "Walk to the flat side."],
      "weight-distribution pressure position-first",
      [[`${TT}.flattened`, 45, "success", "Collapses to the stomach"],
       [I.TURTLE_RIDING, 30, "stuffed", "Holds up"],
       [`${TT}.they-sitting-out`, 25, "countered", "Sits out as you pull"]])
    .o("bulldog", "Bulldog choke from the side of the turtle", "submission", ["Their chin is lifted or their head is posted up", "Your chest is on their back and your near knee is at their hip"],
      "When the head comes up, thread the near arm under the chin from the side and clamp your head and shoulder on the near side of their neck: the bulldog is the side-on rear choke that does not need the seatbelt.",
      "If their chin is down and their elbows are tight, the arm cannot get under the chin; forcing it lets them sit out.",
      ["Thread the near arm under the chin from the side, elbow crook at the point of the chin", "Clamp your head and shoulder against the near side of their neck", "Keep your chest on their back and your knee at their hip", "Squeeze the elbow and expand the chest"],
      "head-position back-line isolate",
      [[`${TT}.tap-bulldog`, 3, "success", "posts the head up and cannot strip the arm"],
       [I.TURTLE_RIDING, 2.5, "stuffed", "keeps the chin tucked and the elbows in"],
       [`${TT}.they-sitting-out`, 2, "countered", "sits out as the arm slides under"],
       [`${TB}.base-up`, 1.5, "countered", "drives up to standing before the clamp sets"]], { g: "s.bulldog" })
    .b("clock-choke", "Clock choke (collar grips)", "missing-prerequisite", "The clock choke needs a gi collar; this is a no-gi syllabus. Gi-only.", "Use the short choke or bulldog.", { g: "s.clock" })
    .b("crucifix", "Crucifix and crank the neck", "illegal", "Crucifix neck cranks are encoded illegal in all three rulesets here (conservative reading of the neck-crank rule: ADCC may stop it, IBJJF white row 22). The crucifix position itself is legal.", "Use the seatbelt and a legal choke.", { g: "s.crucifix-crank", legal: "XXX" })
    .b("twister-from-ride", "Twister (spine crank) from the ride", "illegal", "Twisters are illegal for IBJJF white belts and beginner open mats; legal in ADCC.", "Take the back.", { g: "s.twister", legal: "XLX" })
    .b("lie-on-top", "Lie your whole weight flat on them", "low-percentage", "Flat on top you lose the hips: they can sit out or roll to guard.", "Keep your hips behind theirs and your chest forward.")
    .t("sit-out", "They sit out", 35, `${TT}.they-sitting-out`, "Their hips drop to one side and one foot steps through", ["seatbelt", "near-hook"])
    .t("stand", "They stand with you on their back", 25, `${TB}.base-up`, "One hand comes off the mat and a foot posts", ["short-choke", "seatbelt"])
    .t("granby", "They granby to face you", 20, I.HQ, "Their shoulder drops to the mat and their hips swing", ["seatbelt", "roll-side"]);

  // =====================================================================================================
  r.sit(`${TT}.behind`, "turtle.top", "Behind the hips, no seatbelt yet", "you", 0,
    "You sit behind their hips with your chest on their lower back; their elbow is clamped so you have no seatbelt arm yet. Your hands hold their hips or waist. They cannot stand with your weight on them but can roll.",
    ["hands on the hips or waist", "chest on their back"], ["elbows clamped, chin down"],
    "Free the seatbelt arm: control the elbow or the head to open the armpit.", "back-line position-first pressure")
    .o("seatbelt", "Seatbelt over the shoulder", "back-take", ["Your chest is on their back", "One arm can pass under their armpit"],
      "Slide the over arm to the far shoulder then dig the other arm under the armpit.",
      "Reaching without the chest glued lets them roll.",
      ["Pull the elbow away with the far hand.", "Slide the underarm through.", "Lock the seatbelt."],
      "back-line position-first head-position",
      [[I.SEATBELT, 50, "success", "Cannot hold the elbow"],
       [`${TT}.behind`, 30, "stuffed", "Keeps the elbow clamped"],
       [`${TT}.they-sitting-out`, 20, "countered", "Sits out"]], { g: "t.turtle-seatbelt" })
    .o("hook-near", "Insert the near hook", "back-take", ["Your hips are tight"],
      "A hook limits their movement while you work the seatbelt.",
      "Without the seatbelt the hook can be rolled over.",
      ["Step the near foot over and inside the thigh.", "Keep chest down.", "Keep working the arm."],
      "back-line position-first pressure",
      [[`${TT}.one-hook`, 45, "success", "Cannot kick it out"],
       [`${TT}.behind`, 30, "stuffed", "Squeezes the knees"],
       [`${TT}.they-sitting-out`, 25, "countered", "Rolls through the hook"]])
    .o("short-choke", "Short choke", "submission", ["Their chin lifts"],
      "If the head posts up, thread the arm under the chin.",
      "A failed choke gives them the roll.",
      ["Slide the arm under the chin.", "Clamp behind the head.", "Squeeze."],
      "head-position back-line chain",
      [[`${TT}.arm-under-chin`, 35, "success", "Posts the head"],
       [`${TT}.behind`, 40, "stuffed", "Keeps the chin down"],
       [`${TT}.they-sitting-out`, 25, "countered", "Sits out"]], { g: "t.turtle-short-choke" })
    .b("neck-twist", "Twist the head to the side", "illegal", "A neck crank (spinal lock without choke) is illegal for IBJJF white belts and open mats.", "Use the choke.", { legal: "XXX" })
    .b("ride-too-high", "Lift your hips onto their head", "low-percentage", "Sitting high on their shoulders lets them walk out and stand.", "Hips tight behind theirs.")
    .t("sit-out", "They sit out", 40, `${TT}.they-sitting-out`, "Their hips drop and they shift to a side", ["seatbelt", "hook-near"]);

  // =====================================================================================================
  r.sit(`${TT}.one-hook`, "turtle.top", "One hook in, riding", "you", 0,
    "Your near foot is hooked inside their thigh, your chest is on their back and you have an arm over their shoulder. The far leg is still free: the second hook or the seatbelt completes the back. They are trying to dislodge the hook by squeezing or turning.",
    ["near hook", "one arm over the shoulder"], ["squeezing the knees, turning to the hook side"],
    "Finish the position: seatbelt, then the second hook.", "back-line position-first pressure")
    .o("second-hook", "Insert the second hook", "back-take", ["Their weight is flat or leaning to one side", "Chest glued"],
      "Step the far foot in as they flatten: the two hooks complete back control.",
      "A hook inserted early gives them the leg to trap.",
      ["Pull their shoulder toward the mat.", "Step the far foot over and inside the thigh.", "Squeeze with both hooks."],
      "back-line position-first pressure",
      [[I.HOOKS, 40, "success", "Flattens and you land both hooks"],
       [I.SEATBELT, 20, "partial", "Rolls to the side with the seatbelt but one hook"],
       [`${TT}.one-hook`, 25, "stuffed", "Squeezes the knee"],
       [`${TT}.they-sitting-out`, 15, "countered", "Slips the hook"]], { g: "t.seatbelt-to-hooks" })
    .o("seatbelt", "Complete the seatbelt", "back-take", ["Your hook is stable"],
      "A seatbelt first makes the chest connection stronger than the hooks.",
      "None beyond a slower finish.",
      ["Slide the underarm through.", "Lock the grip.", "Head beside theirs."],
      "back-line head-position position-first",
      [[I.SEATBELT, 50, "success", "Cannot stop the arm"],
       [`${TT}.one-hook`, 30, "stuffed", "Clamps the elbow"],
       [`${TT}.they-sitting-out`, 20, "countered", "Rolls you off the hook"]], { g: "t.turtle-seatbelt" })
    .o("short-choke", "Short choke with the hook in", "submission", ["Their chin lifts"],
      "The hook keeps them from sitting out so the choke has time.",
      "A tight chin stops it.",
      ["Thread the arm under the chin.", "Clamp.", "Squeeze."],
      "head-position back-line chain",
      [[`${TT}.arm-under-chin`, 35, "success", "Posts the head"],
       [`${TT}.one-hook`, 40, "stuffed", "Keeps the chin down"],
       [`${TT}.they-sitting-out`, 25, "countered", "Turns into the hook"]], { g: "t.turtle-short-choke" })
    .b("twist-leg", "Peel the hook over their leg into a twister", "illegal", "The twister is illegal for IBJJF white belts and beginner open mats.", "Keep hooks inside the thighs.", { g: "s.twister", legal: "XLX" })
    .b("hook-shin", "Hook the shin instead of the thigh", "low-percentage", "A shin hook slides off and gives them the leg.", "Hook inside the thigh.")
    .t("roll", "They turn into the hook and roll", 35, I.HQ, "Their hips drop and they spin toward the hooked leg", ["second-hook", "seatbelt"])
    .t("sit-out", "They sit out on the free side", 35, `${TT}.they-sitting-out`, "Their free leg steps through", ["seatbelt", "second-hook"]);

  // =====================================================================================================
  r.sit(`${TT}.arm-under-chin`, "turtle.top", "Short choke, arm under the chin", "you", 0,
    "Your choking arm is under their chin from the side with the elbow crook at the point of the chin, your other hand clamps behind their head and your chest is glued to their back. The finish needs the head locked in the V; they are trying to sit out or strip the arm.",
    ["choking arm under the chin", "other hand behind the head"], ["hands on your wrist, chin pressed down"],
    "Lock the V: elbows together, chest forward, hips tight.", "head-position back-line isolate")
    .o("finish-short-choke", "Finish the short choke", "submission", ["Arm under the chin, not across the mouth", "Hand behind the head"],
      "Squeeze the elbows together and expand the chest: the biceps and forearm close both carotids.",
      "A loose arm only wrestles with the jaw and lets them roll out.",
      ["Bring your head beside theirs on the choking-arm side.", "Push their head into the V with the clamp hand.", "Squeeze the elbows and expand the chest."],
      "head-position isolate back-line",
      [[`${TT}.tap-short-choke`, 40, "success", "Cannot strip the arm and taps"],
       [`${TT}.arm-under-chin`, 25, "stuffed", "Gets a hand on the arm"],
       [`${TT}.they-sitting-out`, 20, "countered", "Sits out of the choke"],
       [I.HQ, 15, "reversal", "Rolls toward the arm and gets guard"]], { g: "s.short-choke" })
    .o("take-seatbelt-hook", "Take the back with the hooks as they defend", "back-take", ["They have two hands on the arm"],
      "If they fight the arm, convert to the seatbelt and hooks rather than strangling the wrist.",
      "Leaving the arm gives them time to turn.",
      ["Drop the shoulder back and pull them to the side.", "Insert both hooks.", "Seatbelt."],
      "back-line position-first chain",
      [[I.HOOKS, 35, "success", "Falls to the side"],
       [I.SEATBELT, 25, "partial", "Falls with one hook"],
       [`${TT}.arm-under-chin`, 25, "stuffed", "Holds"],
       [`${TT}.they-sitting-out`, 15, "countered", "Slips away"]], { g: "t.seatbelt-to-hooks" })
    .o("rnc-adjust", "Adjust to the RNC grip", "submission", ["You can lock the other hand behind the head"],
      "Re-lock the arm as a standard rear naked choke from the ride: the same structure with a better angle.",
      "Releasing the clamp lets them turn.",
      ["Slide the choking arm deeper.", "Lock behind the head.", "Squeeze."],
      "head-position isolate back-line",
      [[`${TT}.tap-short-choke`, 30, "success", "Cannot strip"],
       [`${TT}.arm-under-chin`, 40, "stuffed", "Holds"],
       [`${TT}.they-sitting-out`, 30, "countered", "Sits out"]], { g: "t.turtle-short-choke" })
    .b("across-face", "Press the forearm across the mouth", "low-percentage", "Choking the mouth and nose is not a blood choke and they can bite or turn; it also does not apply to the carotids.", "Arm under the chin.")
    .b("neck-crank-turtle", "Crank the head to the side", "illegal", "A neck crank is illegal for IBJJF white belts and open-mat beginners.", "Choke, don't crank.", { legal: "XXX" })
    .t("sit-out", "They sit out of the choke", 35, `${TT}.they-sitting-out`, "Their hips drop and the head turns into your elbow", ["finish-short-choke", "take-seatbelt-hook"]);

  // =====================================================================================================
  r.sit(`${TT}.flattened`, "turtle.top", "They are flat on their stomach", "you", 0,
    "They have collapsed to their stomach with your chest on their back; their hips are down and their arms are tucked or trapped under them. Your hooks can go in easily, but you must not be flattened on top of them where they can bridge or roll.",
    ["chest on their back", "head beside theirs"], ["flat, arms tucked or under the chest"],
    "Hooks and a seatbelt before anything: flat opponents roll out fast if you stop moving.", "back-line position-first pressure")
    .o("hooks", "Insert both hooks", "back-take", ["They are flat", "Your chest is on their back"],
      "Step the legs over the hips one at a time and hook inside the thighs: the flat belly makes the hooks easy.",
      "A single hook while they roll gives them the guard.",
      ["Step the near foot over the hips and inside the thigh.", "Step the far foot over.", "Squeeze and stay chest-to-back."],
      "back-line position-first pressure",
      [[I.HOOKS, 55, "success", "Cannot stop the hooks"],
       [I.SEATBELT, 15, "partial", "Rolls to the side with the seatbelt"],
       [`${TT}.flattened`, 15, "stuffed", "Squeezes the knees"],
       [I.HQ, 15, "countered", "Rolls under you to guard"]], { g: "t.seatbelt-to-hooks" })
    .o("seatbelt-flat", "Dig the seatbelt out of the flat position", "back-take", ["One arm is partly free"],
      "A seatbelt on a flat opponent keeps them from turning into you.",
      "Digging with your weight off lets them bridge.",
      ["Slide the arm under the armpit.", "Over the shoulder.", "Lock."],
      "back-line head-position position-first",
      [[I.SEATBELT, 50, "success", "Cannot protect the arm"],
       [`${TT}.flattened`, 30, "stuffed", "Hides the arm"],
       [I.HQ, 20, "countered", "Rolls toward you"]], { g: "t.turtle-seatbelt" })
    .o("short-choke-flat", "Short choke on the flat", "submission", ["Their chin is not tucked"],
      "A flat opponent cannot sit out: the short choke is high percentage if the chin lifts.",
      "A tight chin stops it.",
      ["Slide the arm under the chin.", "Clamp.", "Squeeze."],
      "head-position back-line chain",
      [[`${TT}.arm-under-chin`, 35, "success", "Lifts the chin"],
       [`${TT}.flattened`, 45, "stuffed", "Keeps the chin down"],
       [I.HQ, 20, "countered", "Rolls"]], { g: "t.turtle-short-choke" })
    .b("lie-flat-on-them", "Relax your hips on top", "low-percentage", "They can bridge you off; keep hooks or a seatbelt.", "Hooks in.")
    .b("neck-crank-flat", "Pull the head back with both hands", "illegal", "A neck crank without a choke is illegal for IBJJF white belts and beginners.", "Choke instead.", { legal: "XXX" })
    .t("roll", "They roll under you toward the hook side", 30, I.HQ, "Their shoulder drops and the hips swing", ["hooks", "seatbelt-flat"]);

  // =====================================================================================================
  r.sit(`${TT}.they-sitting-out`, "turtle.top", "They are sitting out from under you", "them", 1,
    "Their hips have dropped and one foot is stepping through under their body; they are turning to face you or to sit to a guard. Your chest is still on their back but their hips are escaping from under your weight.",
    ["chest on their back", "near hand on the hip"], ["foot through, hips dropping to the mat"],
    "Stay connected: follow their hips and take the seatbelt, or land on top in half guard.", "back-line hip-mobility position-first")
    .o("follow-seatbelt", "Follow and lock the seatbelt", "back-take", ["Your arm is on the hip or shoulder"],
      "Sit-outs open the shoulder: ride the turn and lock the seatbelt.",
      "Losing chest contact lets them face you.",
      ["Slide the arm under their armpit as they turn.", "Keep chest on their back.", "Lock the grip and hook."],
      "back-line position-first head-position",
      [[I.SEATBELT, 40, "success", "Turns away from you"],
       [I.HOOKS, 10, "success", "Flattens and you hook"],
       [I.HQ, 25, "countered", "Completes the turn and recovers guard"],
       [I.HALF_TOP, 25, "partial", "Faces you and you pin one leg"]], { g: "t.turtle-seatbelt" })
    .o("scoop-half", "Scoop the leg and take half guard top", "pass", ["Their leg is stepping through"],
      "Take the leg that is coming through and settle into top half guard with the crossface.",
      "Letting go of the back gives up the better position.",
      ["Scoop the near leg with your hand.", "Crossface the shoulders.", "Settle."],
      "pressure position-first knee-line",
      [[I.HALF_TOP, 40, "success", "Cannot free the leg"],
       [I.SIDE_T, 15, "success", "Rolls flat and you settle"],
       [I.HQ, 30, "countered", "Pulls the leg out"],
       [I.TURTLE_RIDING, 15, "stuffed", "Re-turtles"]])
    .o("drive-back-down", "Drive them back to turtle", "transition", ["Your weight is on their shoulders"],
      "Push the shoulders and hip down as the foot comes through: a fast reset keeps the ride.",
      "A weak drive lets them finish the sit-out.",
      ["Drive your chest down.", "Pin the hip.", "Walk to the back."],
      "weight-distribution pressure position-first",
      [[I.TURTLE_RIDING, 40, "success", "Re-turtles"],
       [I.HQ, 35, "countered", "Completes the sit-out"],
       [I.HALF_TOP, 25, "partial", "Falls into half guard"]])
    .b("chase-feet", "Chase their feet", "low-percentage", "Moving to their feet gives up the back: they scramble to guard.", "Stay chest-to-back.")
    .b("grab-leg-only", "Grab one leg and stand up", "low-percentage", "A standing leg grab leaves your neck and arms exposed.", "Seatbelt or half guard.")
    .t("guard", "They complete the sit-out", 45, I.HQ, "Their hip hits the mat and both feet come to your hips", ["follow-seatbelt", "scoop-half", "drive-back-down"])
    .t("stand", "They stand up out of it", 25, `${TB}.base-up`, "Their hand comes off the mat as the foot steps", ["follow-seatbelt"])
    .t("half", "They face you in half guard", 30, I.HALF_TOP, "They turn to face you with a leg trapped", ["scoop-half"]);

  // =====================================================================================================
  // TURTLE BOTTOM
  r.sit(I.TURTLE_TURTLED, "turtle.bottom", "Turtled: they ride from the side", "them", 2,
    "You are on hands and knees with elbows inside the knees, chin tucked; the opponent is beside your hip with one hand on your hip or head and is moving to settle chest-to-back. They want the seatbelt and the hooks; every second still builds their position.",
    ["elbows tight to the knees", "chin tucked"], ["hand on your hip, chest forward"],
    "Move now: sit out, granby or build a base to stand; never stay still.", "hip-mobility frames posture-base", I.TURTLE_TURTLED)
    .o("sit-out", "Sit out and turn to face them", "escape", ["Their chest is not yet on your back", "Your hips can step through"],
      "Sit through under your own body and turn: you end facing them in a guard instead of being ridden.",
      "A slow sit-out gives the seatbelt as your shoulder turns.",
      ["Post a hand and step the near foot across.", "Sit your hip through and turn the chest toward them.", "Frame with a forearm on the hip."],
      "hip-mobility frames posture-base",
      [[I.OPEN_B, 30, "success", "Cannot follow the sit-out"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins one leg as you finish"],
       [`${TB}.chest-on`, 25, "stuffed", "Keeps the chest on you"],
       [I.BACK_ON, 20, "countered", "Slides behind as you turn"],
       [I.SIDE_B_FLAT, 10, "countered", "Flattens you through the turn"]], { g: "t.turtle-sit-out" })
    .o("stand-up", "Build a base and stand", "escape", ["Their weight is not yet on your shoulders", "You can post one hand"],
      "Post a hand, step a foot up and come to your feet: this is the standard wrestling stand-up.",
      "Standing with your head up and arms out is short-choked or snapped down.",
      ["Post one hand and bring the near foot flat.", "Keep the chin tucked and the elbow in.", "Stand up and strip their hand."],
      "posture-base hip-mobility frames",
      [[`${TB}.base-up`, 40, "success", "Cannot flatten you"],
       [I.TURTLE_TURTLED, 15, "stuffed", "Sits you back"],
       [`${TB}.choke-danger`, 20, "countered", "Slides an arm under the chin as your head lifts"],
       [I.BACK_ON, 25, "countered", "Locks the seatbelt as you rise"]], { g: "t.turtle-stand" })
    .o("granby", "Granby roll", "escape", ["Your near elbow is inside", "You can get the shoulder to the mat"],
      "Roll the shoulder under and swing the legs to face them: a roll to open guard if the hips are free.",
      "A slow roll hands them the hook.",
      ["Tuck the chin and slide the near shoulder to the mat.", "Roll to your back and bring the knees to your chest.", "Frame the hips."],
      "hip-mobility frames inside-space",
      [[I.OPEN_B, 35, "success", "Cannot follow"],
       [I.HALF_UNDERHOOK, 10, "partial", "Pins one leg"],
       [I.BACK_ON, 30, "countered", "Follows the roll"],
       [I.SIDE_B_FLAT, 25, "countered", "Cuts the roll and settles"]], { g: "t.turtle-granby" })
    .o("hand-fight-hip", "Hand-fight the near hip and elbow", "frame", ["Your hands are free"],
      "Strip their hip control and keep the elbows connected to your knees so the seatbelt cannot pass.",
      "Doing only this lets them settle.",
      ["Strip the hand on the hip with the near hand.", "Keep the elbows tight.", "Move into a sit-out or stand up."],
      "elbow-knee frames posture-base",
      [[I.TURTLE_TURTLED, 40, "stuffed", "Resets the hand"],
       [`${TB}.chest-on`, 35, "countered", "Settles chest on your back"],
       [`${TB}.base-up`, 25, "success", "Loses the hip control"]])
    .b("stay-flat", "Flatten onto your stomach", "dangerous", "Flat means they take the hooks and you cannot defend the choke.", "Move: sit out or stand.")
    .b("reach-back-grab", "Reach back and grab their leg", "dangerous", "Reaching back exposes your arm to the seatbelt and a choke.", "Sit out and keep elbows tight.")
    .b("lift-head", "Look up with your head", "dangerous", "A lifted chin is a short choke.", "Chin to chest.")
    .t("settle", "They settle chest to your back", 40, `${TB}.chest-on`, "Their chest drops onto your shoulder blades", ["sit-out", "granby", "stand-up"])
    .t("seatbelt", "They lock the seatbelt", 30, I.BACK_ON, "Their arm slides under your armpit", ["sit-out", "granby"])
    .t("hook", "They insert a hook", 30, `${TB}.one-hook`, "Their near foot steps over your hips", ["sit-out", "stand-up", "granby"]);

  // =====================================================================================================
  r.sit(`${TB}.chest-on`, "turtle.bottom", "Chest on your back", "them", 3,
    "Their chest is on your shoulder blades and both of their hands are on your hips or elbow. Your elbows are still tight; one more step and they have a seatbelt and hooks. Your hips are being driven forward and flat.",
    ["elbows tight"], ["chest on your back", "hands on the hips"],
    "Do not wait for the hooks: scramble before their legs land.", "hip-mobility frames posture-base", `${TB}.chest-on`)
    .o("granby-chest", "Granby roll before the hook", "escape", ["The hook is not in yet"],
      "A fast granby shoulder-roll slips out from under the chest.",
      "A late roll gives the seatbelt.",
      ["Drop the shoulder and roll.", "Swing the legs out.", "Frame."],
      "hip-mobility frames inside-space",
      [[I.OPEN_B, 30, "success", "Cannot follow"],
       [I.BACK_ON, 35, "countered", "Follows the roll"],
       [I.SIDE_B_FLAT, 20, "countered", "Flattens you"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins one leg"]], { g: "t.turtle-granby" })
    .o("sit-out-chest", "Explosive sit-out", "escape", ["Your hips can move"],
      "A strong sit-out turns your shoulder under theirs and gives you a guard.",
      "A half sit-out leaves them behind you.",
      ["Sit the hip through.", "Turn the chest.", "Frame."],
      "hip-mobility frames posture-base",
      [[I.OPEN_B, 25, "success", "Loses control"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins a leg"],
       [I.BACK_ON, 40, "countered", "Rides the sit-out"],
       [`${TB}.chest-on`, 20, "stuffed", "Stays on top"]], { g: "t.turtle-sit-out" })
    .o("walk-hands-stand", "Walk the hands back and stand", "escape", ["Their weight is not completely on your shoulders"],
      "Stand up by shifting your weight back onto your feet and driving the hips up.",
      "A heavy rider simply flattens you.",
      ["Walk your hands back toward your knees.", "Drive the hips up.", "Strip their hands."],
      "posture-base hip-mobility frames",
      [[`${TB}.base-up`, 25, "success", "Loses the chest"],
       [`${TB}.chest-on`, 35, "stuffed", "Holds"],
       [I.BACK_ON, 25, "countered", "Locks the seatbelt as you rise"],
       [`${TB}.choke-danger`, 15, "countered", "Slides the arm under the chin"]], { g: "t.turtle-stand" })
    .b("flatten-out", "Spread flat and cover", "dangerous", "Flat and spread you cannot sit out or stand: they take the hooks.", "Granby or sit out.")
    .b("spin-to-back", "Turn onto your back in front of their hips", "dangerous", "Turning belly-up without a frame gives them the mount or the back.", "Frame the hip and granby.")
    .t("seatbelt", "They lock the seatbelt", 45, I.BACK_ON, "Their arm slides under your armpit", ["granby-chest", "sit-out-chest"])
    .t("hook", "They insert a hook", 35, `${TB}.one-hook`, "Their near leg steps over your hips", ["granby-chest", "sit-out-chest"])
    .t("choke", "They slide an arm under the chin", 20, `${TB}.choke-danger`, "Your head is pushed forward and their arm slides to the neck", ["granby-chest"]);

  // =====================================================================================================
  r.sit(`${TB}.one-hook`, "turtle.bottom", "One hook in on you", "them", 3,
    "A hook is inside your thigh; their chest is on your back and they have an arm over your shoulder. The second hook or the seatbelt is next. Your hips are pinned on one side but the free side can still move.",
    ["hand on their hooking leg"], ["near hook", "arm over your shoulder"],
    "Kill the hook before the second lands: turn into the hooked side or strip the foot.", "hip-mobility frames back-line", `${TB}.one-hook`)
    .o("strip-hook", "Strip the hook and sit out", "escape", ["You can reach the hooking foot"],
      "Peeling the hooking foot off your thigh lets you sit through on that side.",
      "Reaching back with your head down exposes the neck.",
      ["Reach back and strip the foot.", "Sit out on the free side.", "Turn to face."],
      "frames hip-mobility back-line",
      [[I.OPEN_B, 25, "success", "Loses the hook"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins one leg"],
       [`${TB}.one-hook`, 25, "stuffed", "Keeps the hook"],
       [I.BACK_ON, 35, "countered", "Completes the back"]])
    .o("roll-into-hook", "Roll into the hooked side", "escape", ["Your shoulder can reach the mat"],
      "Rolling over the hook side crushes the hooking leg and takes the back from them.",
      "Rolling to the wrong side exposes the choke.",
      ["Drop the shoulder on the hooked side.", "Roll belly-up.", "Frame."],
      "hip-mobility angle frames",
      [[I.OPEN_B, 25, "success", "Hook falls out"],
       [I.HALF_UNDERHOOK, 10, "partial", "Pins a leg"],
       [I.BACK_ON, 40, "countered", "Rides the roll"],
       [I.SIDE_B_FLAT, 25, "countered", "Flattens you"]])
    .o("stand-with-hook", "Stand up with the hook in", "escape", ["You can post a hand"],
      "A strong stand-up forces the hook out and lets you free the hips.",
      "Standing with your head high is a short choke.",
      ["Post a hand.", "Drive the hips up.", "Strip the hook."],
      "posture-base hip-mobility frames",
      [[`${TB}.base-up`, 25, "success", "Loses the hook"],
       [`${TB}.one-hook`, 30, "stuffed", "Holds"],
       [I.BACK_ON, 30, "countered", "Locks the seatbelt as you stand"],
       [`${TB}.choke-danger`, 15, "countered", "Slides the arm under the chin"]], { g: "t.turtle-stand" })
    .b("ignore-hook", "Ignore the hook and defend the neck only", "low-percentage", "Defending only the neck lets them take the second hook; the back comes next.", "Kill the hook.")
    .b("crawl-away", "Crawl away", "low-percentage", "Crawling gives them the second hook as you extend.", "Sit out or roll.")
    .t("second-hook", "They insert the second hook", 40, I.BACK_ON, "Their far foot steps over your hips", ["strip-hook", "roll-into-hook"])
    .t("seatbelt", "They lock the seatbelt", 30, I.BACK_ON, "Their arm slides under your armpit", ["strip-hook", "roll-into-hook"])
    .t("choke", "They go for the short choke", 30, `${TB}.choke-danger`, "Your chin is lifted and an arm slides to the neck", ["strip-hook"]);

  // =====================================================================================================
  r.sit(`${TB}.choke-danger`, "turtle.bottom", "Their arm is sliding under your chin", "them", 3,
    "Their arm has reached the side of your neck and is threading under the chin, their other hand is clamping behind your head. Your head is posted up or your chin is lifted; the short choke is a second from finishing.",
    ["hands on their choking arm"], ["arm under the chin", "other hand behind your head"],
    "Chin to chest and two hands on the arm, then roll or sit out toward the arm.", "head-position frames isolate", `${TB}.choke-danger`)
    .o("chin-tuck-strip", "Tuck the chin and strip the choking arm", "frame", ["Both hands are on the arm"],
      "Dropping the chin into the crook of the elbow and prying the forearm down breaks the choke.",
      "A late strip while the clamp hand is set only delays the finish.",
      ["Tuck the chin to the chest.", "Pull the choking forearm down with both hands.", "Turn the chin toward the elbow."],
      "head-position frames isolate",
      [[I.TURTLE_TURTLED, 30, "success", "Loses the choke and you are ridden again"],
       [`${TB}.choke-danger`, 25, "stuffed", "Holds the clamp"],
       [`${TB}.tapped-short-choke`, 30, "countered", "Squeezes through the strip"],
       [I.OPEN_B, 15, "success", "Loses the choke as you roll out"]])
    .o("roll-toward-arm", "Roll toward the choking arm", "escape", ["Your shoulder can reach the mat"],
      "Rolling toward the choking arm releases the pressure and lets you sit to guard.",
      "Rolling away from the arm tightens the choke.",
      ["Drop the shoulder on the choking-arm side.", "Roll to your back.", "Sit to guard."],
      "hip-mobility angle head-position",
      [[I.OPEN_B, 25, "success", "Loses the choke as the arm slides off"],
       [I.BACK_ON, 25, "partial", "Follows to the back, choke still near"],
       [`${TB}.tapped-short-choke`, 35, "countered", "Squeezes as you roll"],
       [I.SIDE_B_FLAT, 15, "countered", "Settles as you roll"]])
    .o("tap", "Tap early", "reset", ["The choke is tight"],
      "A short choke is a blood choke: consciousness can go in seconds.",
      "None.",
      ["Tap clearly.", "Say tap.", "Reset."],
      "posture-base",
      [[`${TB}.tapped-short-choke`, 100, "success", "Releases at the tap"]])
    .b("stand-up-choke", "Stand up with the choke on", "dangerous", "Standing with your head high into the arm tightens the choke.", "Tuck the chin and roll.")
    .b("push-face", "Push their face away", "low-percentage", "A face push does not remove the forearm from your throat.", "Strip the choking arm.")
    .t("finish", "They finish the short choke", 60, `${TB}.tapped-short-choke`, "Their elbows squeeze together", ["chin-tuck-strip", "roll-toward-arm", "tap"])
    .t("hooks", "They convert to the back with hooks", 40, I.BACK_ON, "Their hooks drop in while you fight the arm", ["chin-tuck-strip"]);

  // =====================================================================================================
  r.sit(`${TB}.base-up`, "turtle.bottom", "Base built, coming up", "you", 1,
    "One hand is posted and a foot is flat under you; your elbows are inside and your chin is tucked. They have a hand on your hip or shoulder and are chasing a seatbelt, but you are mid-rise and your hips are higher than theirs.",
    ["one hand posted, foot flat", "chin tucked"], ["hand on your hip or shoulder, chasing"],
    "Strip their hand and finish the stand before they tie the seatbelt.", "posture-base hip-mobility frames")
    .o("finish-stand", "Strip the hand and stand fully", "escape", ["Your base foot is under your hips"],
      "Strip the controlling hand, step the other foot up and stand tall with your chin tucked.",
      "A stand with your back to them leaves a bodylock from behind.",
      ["Strip the hand with your free arm.", "Step the other foot up.", "Turn to face them as you rise."],
      "posture-base hip-mobility frames",
      [[I.DISTANCE, 35, "success", "Cannot hold you down"],
       [`${U}.over-under`, 20, "partial", "Stays tied up as you turn into the clinch"],
       ["sit.stand.bodylock.they-rear-standing", 30, "countered", "Locks behind your hips as you stand"],
       [I.TURTLE_TURTLED, 15, "stuffed", "Pushes you back down"]], { g: "t.turtle-stand" })
    .o("turn-in", "Turn in and pummel an underhook", "grip", ["You can face them as you rise"],
      "Turning into them with an underhook turns the stand-up into a clinch.",
      "A slow turn lets the seatbelt in.",
      ["Strip the hip hand.", "Turn the chest.", "Underhook."],
      "underhook inside-space posture-base",
      [[`${U}.over-under`, 40, "success", "Cannot stop the turn"],
       [`${U}.they-underhook`, 15, "countered", "Wins the underhook"],
       [I.BACK_ON, 25, "countered", "Locks the seatbelt as you turn"],
       [I.TURTLE_TURTLED, 20, "stuffed", "Flattens you"]], { g: "t.pummel-underhook" })
    .o("sit-out-from-base", "Sit out to guard from the base", "escape", ["Your hips can slide"],
      "From the base the sit-out is faster and turns you into their guard.",
      "Sitting out with a hook in is a failure.",
      ["Sit the hip through.", "Frame.", "Guard."],
      "hip-mobility frames posture-base",
      [[I.OPEN_B, 35, "success", "Cannot follow"],
       [I.HALF_UNDERHOOK, 15, "partial", "Pins a leg"],
       [I.BACK_ON, 30, "countered", "Rides the turn"],
       [I.SIDE_B_FLAT, 20, "countered", "Flattens you"]], { g: "t.turtle-sit-out" })
    .b("jump-up", "Jump up from the turtle", "dangerous", "A jump exposes the back and the neck.", "Strip the hand first.")
    .b("lift-head-high", "Look up as you stand", "dangerous", "A lifted head is a short choke.", "Chin tucked.")
    .t("seatbelt", "They get the seatbelt", 40, I.BACK_ON, "Their arm slides under the armpit", ["finish-stand", "turn-in"])
    .t("flatten", "They flatten you", 35, I.TURTLE_TURTLED, "Their weight drops on your shoulders", ["finish-stand", "sit-out-from-base"])
    .t("hook", "They insert a hook", 25, `${TB}.one-hook`, "Their near leg steps over your hips", ["sit-out-from-base"]);

  // ---------------- terminals --------------------------------------------------------------------------
  r.end(`${TT}.tap-short-choke`, "turtle.top", "Tap: short choke", "you-win", "s.short-choke",
    "The choking arm is under the chin, your clamp hand is behind their head and your chest is on their back: they tap. Release the choke at once.", "Short choke finish.")
    .end(`${TB}.tapped-short-choke`, "turtle.bottom", "Tapped: short choke", "you-lose", "s.short-choke",
      "The arm slid under your chin and closed: you tapped. Review the tell: your chin lifted when you tried to stand.", "Lost to a short choke from the turtle.")
    .end(`${TT}.tap-bulldog`, "turtle.top", "Tap: bulldog choke", "you-win", "s.bulldog",
      "The choking arm is under the chin from the side and your head and shoulder close the other side of the neck: they tap. Release the clamp at once.", "Bulldog choke from the turtle ride.");

  void N;
  void BT;
}
