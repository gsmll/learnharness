/** Back control from both sides: seatbelt, hooks, RNC, armbar from the back, body triangle; and the defender's escape sequence. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const TT = "sit.turtle.top";
const TB = "sit.turtle.bottom";
const BT = "sit.back.seatbelt.top";
const BH = "sit.back.hooks.top";
const BB = "sit.back.bodytri.top";
const BK = "sit.back.bottom";

export function back(r: Region): void {
  // =====================================================================================================
  r.sit(I.SEATBELT, "back.seatbelt.top", "Seatbelt secured, no hooks yet", "you", 0,
    "Your chest is glued to their back, one arm over their shoulder and one under the armpit with your hands locked, your head beside theirs. Your legs are not hooked yet; they are trying to turn into you or slide down.",
    ["seatbelt: over-the-shoulder arm and under-armpit arm", "head beside theirs"], ["hands on your wrists, hips squirming"],
    "Chest to back first: add the hooks before anything else.", "back-line position-first head-position", I.SEATBELT)
    .o("hooks", "Insert the hooks", "transition", ["Chest glued to their back", "Their hips are not turning into you"],
      "Hooks inside the thighs stop them from sliding or turning and set up every finish.",
      "Inserting hooks while your chest peels away lets them turn in and escape to guard.",
      ["Pull their shoulder toward the mat on the underarm side.", "Step the near foot over the hip and inside the thigh.", "Insert the far hook, heels inside the thighs, not the shins.", "Squeeze and keep your head beside theirs."],
      "back-line position-first pressure",
      [[I.HOOKS, 55, "success", "Cannot stop the hooks"],
       [`${BT}.chin-tucked`, 20, "partial", "Tucks the chin and traps your arm while you hook"],
       [`${BK}.hook-cleared`, 15, "stuffed", "Strips a hook as it lands"],
       ["sit.closed.top.postured", 10, "countered", "Turns in and recovers a guard"]], { g: "t.seatbelt-to-hooks" })
    .o("short-choke", "Short choke without hooks", "submission", ["Their chin lifts or their top arm traps your hand"],
      "When the chin is tucked and the arm trapped, slide the choking hand under the chin from the side and clamp behind the head before the hooks.",
      "Without hooks a failed choke lets them roll out.",
      ["Slide the choking hand under the chin from the side.", "Clamp the other hand behind their head.", "Squeeze the elbows and expand the chest."],
      "head-position back-line chain",
      [[`${TT}.tap-short-choke`, 25, "success", "Cannot defend the arm in time"],
       [`${BT}.chin-tucked`, 40, "stuffed", "Keeps the chin down"],
       ["sit.closed.top.postured", 20, "countered", "Rolls toward you and gets a guard"],
       [I.SEATBELT, 15, "stuffed", "Slides down and resets"]], { g: "t.seatbelt-short-choke" })
    .o("turtle-drive", "Drive them to the mat and ride", "transition", ["They are standing or bent over"],
      "If you cannot hook, drive them forward to turtle and keep the chest on their back.",
      "Losing chest contact gives up the back.",
      ["Pull the hips tight.", "Walk them forward and down.", "Settle chest on back."],
      "position-first pressure back-line",
      [[I.TURTLE_RIDING, 50, "success", "Falls to the knees"],
       [I.SEATBELT, 30, "stuffed", "Holds up"],
       [I.DISTANCE, 20, "countered", "Escapes the seatbelt"]])
    .b("crucifix-crank", "Crucifix the arms and crank the neck", "illegal", "Crucifix neck cranks are encoded illegal in all three rulesets here (conservative neck-crank reading).", "Choke from hooks instead.", { g: "t.back-crucifix", legal: "XXX" })
    .b("chicken-wing-first", "Chicken wing without hooks or control", "low-percentage", "Without hooks they simply roll out of the wing; take the hooks first.", "Hooks, then arm attacks.")
    .b("choke-before-hooks", "Crank the choke straight away", "low-percentage", "Cutting the arm across the neck without the chin lifted is wasted energy and drops your chest off their back.", "Hooks first.")
    .t("turn-in", "They turn in to you", 35, "sit.closed.top.postured", "Their near shoulder drops to the mat and the hips swing", ["hooks"])
    .t("slide", "They slide down and strip the seatbelt", 30, `${TT}.behind`, "Their shoulders drop below your armpit", ["hooks", "turtle-drive"]);

  // =====================================================================================================
  r.sit(`${BT}.chin-tucked`, "back.seatbelt.top", "Seatbelt: chin tucked, arm trapped", "contested", 1,
    "They have the chin down and both hands on your choking arm or your top arm pinned. You hold the seatbelt but the neck is closed. Your legs may still be loose.",
    ["seatbelt", "head beside theirs"], ["chin tucked, two hands on your arm"],
    "Do not fight the chin: take the hooks, then wait for the hand fight to open the neck.", "back-line position-first chain")
    .o("hooks", "Hooks and body glue", "transition", ["Chest still glued"],
      "Hooks keep control while they spend energy on the neck.",
      "Impatience: chasing the neck lets them slide away.",
      ["Insert the near hook.", "Insert the far hook.", "Squeeze."],
      "back-line position-first pressure",
      [[I.HOOKS, 55, "success", "Cannot stop them"],
       [`${BT}.chin-tucked`, 25, "stuffed", "Squirms but stays"],
       ["sit.closed.top.postured", 20, "countered", "Turns in"]], { g: "t.seatbelt-to-hooks" })
    .o("short-choke", "Short choke", "submission", ["Their top arm is trapped across the throat"],
      "The tucked chin and trapped hand create a short-choke window if you slide under from the side.",
      "A failed slide gives them the roll.",
      ["Slide the hand under the chin from the side.", "Clamp behind the head.", "Squeeze."],
      "head-position back-line chain",
      [[`${TT}.tap-short-choke`, 25, "success", "Cannot stop it"],
       [`${BT}.chin-tucked`, 45, "stuffed", "Holds the chin"],
       ["sit.closed.top.postured", 30, "countered", "Rolls out"]], { g: "t.seatbelt-short-choke" })
    .o("hand-fight", "Hand-fight the wrist for a clean arm", "grip", ["Your other hand is free"],
      "Peeling a hand off your arm creates the gap for the choke.",
      "Wasting energy against a stronger grip.",
      ["Peel the pinky side.", "Re-slide the arm.", "Reset the seatbelt."],
      "grip-hierarchy back-line chain",
      [[I.SEATBELT, 50, "success", "Loses a hand"],
       [`${BT}.chin-tucked`, 35, "stuffed", "Re-grips"],
       ["sit.closed.top.postured", 15, "countered", "Turns in"]])
    .o("chicken-wing", "Chicken wing the trapped arm", "submission", ["Their under-arm is tight to the ribs and the wrist is reachable", "Your hips are behind theirs and the seatbelt is locked"],
      "The arm they are keeping tight to the ribs is the chicken-wing target: pin the wrist behind their back, thread your forearm under the elbow and rotate the shoulder. It also breaks the hand-fight for the choke.",
      "If the wrist is not pinned, they pull the elbow back in front and the wing fails; if you lift the elbow before the wrist is fixed you only crank.",
      ["Keep the seatbelt and the chest on their back", "Pin the trapped wrist behind their back or against their own chest", "Thread your forearm under the elbow", "Rotate the shoulder and lift the elbow slowly"],
      "back-line isolate",
      [[`${BT}.tap-chicken-wing`, 2.5, "success", "cannot free the wrist behind their back"],
       [`${BT}.chin-tucked`, 2, "stuffed", "keeps the elbow in front and the wrist free"],
       [I.HOOKS, 1.5, "partial", "the wing opens the neck but they recover the hand"],
       ["sit.closed.top.postured", 2, "countered", "turns in and frees the arm"]])
    .b("pull-head-back", "Pull the head back by the chin", "illegal", "A chin-strap crank is encoded illegal in every ruleset here.", "Choke with the elbow crook.", { g: "s.chin-strap-crank", legal: "XXX" })
    .b("force-choke", "Force the choke across the mouth", "low-percentage", "Across the mouth or face is not a blood choke and they bite or turn out.", "Get the arm under the chin.");

  // =====================================================================================================
  r.sit(I.HOOKS, "back.hooks.top", "Back control: both hooks in", "you", 0,
    "Seatbelt plus both heels inside their thighs, chest glued to their back, head beside theirs. They defend with chin tucked and hands on your choking arm, or try to slide down and turn in. The best position in the game: the job is to keep it and choose the finish.",
    ["seatbelt", "both hooks inside the thighs"], ["chin tucked, hands on your arm"],
    "Keep the chest glued; threaten the neck so the arm defence opens the armbar, and the reverse.", "back-line chain dilemma", I.HOOKS)
    .o("rnc", "Rear naked choke", "submission", ["Their chin is not tucked deep", "Your choking arm can reach under the chin"],
      "Arm under the chin with the hand behind their head: biceps and forearm close both carotids.",
      "Choking before the head is lined up lets them clamp the arm and slide out.",
      ["Slide the choking arm under the chin until the elbow crook is at the point of the chin.", "Lock the hand on your opposite biceps and place the other hand behind their head.", "Squeeze the elbows together and expand the chest, head beside theirs.", "Hold until the tap."],
      "isolate head-position back-line",
      [[`${BH}.tap-rnc`, 30, "success", "Cannot defend the chin in time"],
       [`${BH}.choke-hand-fight`, 40, "partial", "Grabs the arm with two hands"],
       [I.HOOKS, 15, "stuffed", "Keeps the chin down"],
       ["sit.closed.top.postured", 15, "countered", "Slides the hooks off and turns in"]], { g: "t.back-rnc" })
    .o("body-triangle", "Replace the hooks with a body triangle", "transition", ["Both hooks in", "Their hips are tight"],
      "A body triangle ties their hips so they cannot slide or turn: tighter control with less effort.",
      "Locking the triangle too low or against longer legs lets them squeeze it open.",
      ["Open one hook and bring that foot across their belly to the far hip, then lock it behind the other knee.", "Squeeze the knees and keep the chest glued."],
      "back-line pressure position-first",
      [[`${BB}.locked`, 50, "success", "Cannot escape the lock"],
       [I.HOOKS, 35, "stuffed", "Squeezes the triangle open"],
       ["sit.closed.top.postured", 15, "countered", "Slips out"]], { g: "t.hooks-to-body-triangle" })
    .o("armbar-setup", "Isolate the arm for the armbar", "submission", ["They have a hand on your choking arm", "Your hips are tight"],
      "When they grab the choking arm with both hands, fall to the side and take the top arm.",
      "A sloppy fall loses the hooks.",
      ["Control the wrist of the grabbing arm.", "Fall to the side with your hooks still on.", "Cross the leg over their face and sit."],
      "isolate fulcrum chain",
      [[`${BH}.armbar-isolated`, 30, "success", "Gives you the arm"],
       [I.HOOKS, 35, "stuffed", "Drops the hands"],
       ["sit.closed.top.postured", 35, "countered", "Slides out of the fall"]], { g: "t.back-armbar" })
    .o("back-triangle", "Back triangle when they trap the arm", "submission", ["Both of their hands are on your choking arm", "One of their arms is trapped across their own neck"],
      "When both hands grab the choking arm and the chin is buried, their own trapped shoulder is the second side of the triangle: bring the leg over the shoulder, lock the ankle behind the knee and pull the head across.",
      "If their arms are free they frame the leg away, and if the ankle is not locked the choke is only a leg across the neck.",
      ["Keep the seatbelt and the trapped arm", "Swing the near leg over their shoulder and lock the ankle behind the other knee", "Pull their head across your hip", "Squeeze the knees and pull the head until the tap"],
      "back-line chain isolate",
      [[`${BH}.tap-back-triangle`, 3, "success", "keeps both hands on the arm and cannot strip the leg"],
       [`${BH}.choke-hand-fight`, 2, "stuffed", "releases one hand and frames the leg away"],
       [I.HOOKS, 1.5, "partial", "the leg comes off the shoulder but you keep the back"],
       ["sit.closed.top.postured", 1.5, "countered", "turns into you before the ankle locks"]], { g: "s.back-triangle" })
    .b("back-triangle-free", "Back triangle with both of their arms free", "missing-prerequisite", "The triangle needs one of their arms trapped across their own neck; with both hands free they frame the leg off the shoulder and you lose the back position chasing it.", "Wait until both hands are on your choking arm.")
    .o("take-mount", "Back to mount when they turn in", "transition", ["They are turning to face you"],
      "If they escape the back by turning in, slide into mount.",
      "Losing the hips lets them guard.",
      ["Release a hook.", "Slide the hips over.", "Settle."],
      "position-first pressure back-line",
      [[I.MOUNT_T, 35, "success", "Turns onto the back"],
       ["sit.closed.top.postured", 40, "countered", "Completes the turn into guard"],
       [I.HOOKS, 25, "stuffed", "Stays in your hooks"]], { g: "t.mount-from-back" })
    .b("bow-and-arrow", "Bow and arrow choke", "missing-prerequisite", "Needs a gi collar; this is a no-gi syllabus.", "RNC or armbar.", { g: "s.bow-and-arrow" })
    .b("twister-hook", "Twister from back control", "illegal", "Illegal for IBJJF white belts and beginner open mats; legal in ADCC only.", "Use the RNC.", { g: "s.twister", legal: "XLX" })
    .b("cross-feet", "Cross your ankles in a figure-4 around the belly", "illegal", "Squeezing the ribs with crossed ankles is a compression the rulesets treat as illegal for white belts and it hurts your own knees.", "Triangle with the knees wide instead.", { legal: "XXX" })
    .b("lose-chest", "Lean back for the choke", "low-percentage", "Leaning back breaks chest contact and lets them slide out.", "Keep the chest on their back.")
    .t("slide", "They slide down and turn in", 35, "sit.closed.top.postured", "Their shoulders drop below your armpit and the hips swing", ["rnc", "take-mount"])
    .t("hand-fight", "They fight the choking hand", 40, `${BH}.choke-hand-fight`, "Their hands clamp your wrist and the chin goes down", ["rnc", "armbar-setup"]);

  // =====================================================================================================
  r.sit(`${BH}.choke-hand-fight`, "back.hooks.top", "RNC arm trapped by two hands", "contested", 1,
    "Your choking arm is at their neck but they hold it with both hands and press the chin down; your hooks are in. The choke is stalled; either their grips break or the arm opens for the armbar.",
    ["choking arm under the chin", "both hooks"], ["two hands pulling your arm down", "chin tucked"],
    "Do not strain: the grabbing hands open the armbar; strip one hand and the choke finishes.", "chain dilemma isolate")
    .o("strip-and-choke", "Strip one hand and finish the RNC", "submission", ["You can peel the pinky side"],
      "A free hand behind the head and a peeled hand give the V back.",
      "Straining against two hands burns you out.",
      ["Peel one hand off with your free hand.", "Slide the arm deeper.", "Finish."],
      "isolate head-position back-line",
      [[`${BH}.tap-rnc`, 35, "success", "Loses a grip"],
       [`${BH}.choke-hand-fight`, 40, "stuffed", "Holds on"],
       [I.HOOKS, 25, "partial", "Slides your arm out"]], { g: "s.rnc" })
    .o("armbar", "Fall to the armbar (RNC to armbar)", "submission", ["Their grabbing arm is exposed", "Your hooks stay on"],
      "When they grab the choking arm with both hands, isolate it and fall to the armbar.",
      "Releasing the hooks lets them out.",
      ["Control the top wrist.", "Fall to your side keeping the hooks.", "Cross the leg over their face and extend the hips."],
      "fulcrum isolate chain",
      [[`${BH}.armbar-isolated`, 35, "success", "Keeps the grip so the arm goes"],
       [I.HOOKS, 30, "stuffed", "Releases and covers"],
       ["sit.closed.top.postured", 35, "countered", "Escapes the fall"]], { g: "t.rnc-to-armbar" })
    .o("back-triangle", "Throw the leg over for the back triangle", "submission", ["Both hands are still on your choking arm", "The chin is tucked and the RNC is stalled"],
      "The two-handed defence supplies the trapped shoulder: keep the seatbelt, swing the leg over the shoulder and lock the ankle behind the knee, then pull the head across.",
      "If they let go of the arm to frame the leg, the triangle is not there; keep the RNC threat alive instead.",
      ["Keep the seatbelt and the trapped arm", "Swing the near leg over their shoulder", "Lock the ankle behind the other knee", "Pull their head across your hip and squeeze"],
      "back-line chain isolate",
      [[`${BH}.tap-back-triangle`, 3, "success", "cannot free the arm or the shoulder"],
       [I.HOOKS, 2, "partial", "the leg comes off the shoulder but you keep the back"],
       [`${BH}.choke-hand-fight`, 2, "stuffed", "lets go of the arm and frames the leg"],
       ["sit.closed.top.postured", 1.5, "countered", "turns in before the ankle locks"]], { g: "s.back-triangle" })
    .o("reset-hooks", "Release the arm and re-establish the seatbelt", "transition", ["Their hands are still on your arm"],
      "A clean reset keeps the position; nothing is lost.",
      "Giving them time to wriggle.",
      ["Release the arm.", "Re-lock the seatbelt.", "Re-hook."],
      "back-line position-first chain",
      [[I.HOOKS, 55, "success", "Cannot escape"],
       ["sit.closed.top.postured", 25, "countered", "Turns in as you reset"],
       [I.SEATBELT, 20, "partial", "Loses a hook"]])
    .b("pull-neck-up", "Haul the head back with your free hand", "illegal", "A neck crank without a choke is illegal for IBJJF white belts and open mats.", "Strip the hand.", { legal: "XXX" })
    .b("both-hands-choke", "Squeeze with the arm across the windpipe", "low-percentage", "A windpipe choke is not a blood choke and they tuck the chin; it is also painful and unreliable.", "Elbow crook at the chin.");

  // =====================================================================================================
  r.sit(`${BH}.armbar-isolated`, "back.hooks.top", "Armbar from the back: arm isolated", "you", 0,
    "You have fallen to your side with the hooks still on and one of their arms across your chest, your legs about to cross their face. Their elbow is over your hips; they are trying to stack, bridge and pull the arm out.",
    ["trapped arm", "leg over the face"], ["hands clasped, trying to pull the arm out"],
    "Hips under the elbow, thumb up, knees together before you extend.", "fulcrum isolate chain")
    .o("finish-armbar", "Extend the hips and finish the armbar", "submission", ["Elbow over your hips", "Your knees are squeezed", "Thumb up"],
      "Your hips lift against the elbow while you hold the wrist: a straight armbar from the back.",
      "A leg that is not over the face lets them roll out and take the top.",
      ["Pinch your knees and sit up on the hip.", "Pull the wrist to your chest with the thumb up.", "Lift your hips slowly until the tap."],
      "fulcrum isolate pressure",
      [[`${BH}.tap-armbar-back`, 40, "success", "Cannot pull the arm free"],
       [`${BH}.armbar-isolated`, 20, "stuffed", "Clasps hands and holds"],
       [I.HOOKS, 15, "partial", "Rolls out and you regain the back"],
       [I.SIDE_B_FLAT, 25, "countered", "Stacks and rolls through to the top"]], { g: "s.armbar-back" })
    .o("return-to-back", "Return to the back if the arm escapes", "back-take", ["The arm is slipping"],
      "Roll back to the hooks rather than chase the arm.",
      "Late returns leave you on your side.",
      ["Release the leg.", "Roll to the hooks.", "Seatbelt."],
      "back-line chain position-first",
      [[I.HOOKS, 50, "success", "Frees the arm and turns"],
       [I.SEATBELT, 20, "partial", "Turns half in"],
       ["sit.closed.top.postured", 30, "countered", "Escapes"]], { g: "t.back-armbar" })
    .b("wrench-wrist", "Twist the wrist or crank the elbow", "illegal", "Wrist locks are illegal for IBJJF white belts; keep the armbar straight.", "Extend the hips only.", { g: "s.wrist-lock", legal: "XLL" })
    .b("jerk-arm", "Jerk the arm to finish", "dangerous", "Fast jerking damages the elbow: lift slowly and release at the tap.", "Control the speed.")
    .t("stack", "They stack and roll through", 40, I.SIDE_B_FLAT, "Their knees come up and their shoulders drive over you", ["finish-armbar", "return-to-back"]);

  // =====================================================================================================
  r.sit(`${BB}.locked`, "back.bodytri.top", "Body triangle locked", "you", 0,
    "Your legs are locked in a triangle above their hip bones, your chest is on their back, your head is beside theirs. They cannot slide down or turn easily; they defend the neck and may try to stand.",
    ["body triangle", "seatbelt"], ["chin tucked, hands on your arm"],
    "The triangle is your base: attack the neck with patience.", "back-line pressure chain")
    .o("rnc", "Rear naked choke", "submission", ["Chin not buried"],
      "Their hips are tied so the RNC can be set with time.",
      "Choking with a loose triangle lets them slide out.",
      ["Slide the arm under the chin.", "Lock behind the head.", "Squeeze."],
      "isolate head-position back-line",
      [[`${BH}.tap-rnc`, 35, "success", "Cannot defend"],
       [`${BH}.choke-hand-fight`, 35, "partial", "Grabs the arm"],
       [`${BB}.locked`, 20, "stuffed", "Holds the chin"],
       [I.HOOKS, 10, "countered", "Squeezes the triangle open"]], { g: "t.back-rnc" })
    .o("back-to-hooks", "Re-open to hooks", "transition", ["Triangle is slipping"],
      "Return to hooks when the triangle is not holding.",
      "Delays.",
      ["Uncross the feet.", "Hook inside the thighs.", "Chest glued."],
      "back-line position-first",
      [[I.HOOKS, 70, "success", "Stays"],
       ["sit.closed.top.postured", 30, "countered", "Slides out"]])
    .b("squeeze-ribs", "Crank the triangle to crush the ribs", "illegal", "Rib compression is not on the white-belt legal list; it also hurts both of you.", "Pinch above the hips for control only.", { legal: "XXX" })
    .b("cross-ankles-low", "Lock the triangle below the hips", "low-percentage", "A low triangle slides off the hips and gives them the escape.", "Lock above the hip bones.")
    .t("stand", "They stand with you on their back", 30, I.HOOKS, "Their legs drive and their hands pry your feet", ["rnc", "back-to-hooks"]);

  // =====================================================================================================
  // DEFENDER
  r.sit(I.BACK_ON, "back.bottom", "They have your back: seatbelt on", "them", 2,
    "They are behind you chest-to-back with a seatbelt (over-shoulder arm and under-armpit arm); hooks are not yet in or only one is. Your chin must stay down and your hands on their wrists.",
    ["hands on their seatbelt wrists"], ["seatbelt", "chest glued, hooks coming"],
    "Protect the neck first, then deny the hooks: slide to the underhook side and turn in.", "back-line frames hip-mobility", I.BACK_ON)
    .o("chin-and-hands", "Chin down, two hands on the top arm", "frame", ["Your hands can reach the top wrist"],
      "Gives you time: the choke is shut while you work the hooks.",
      "A purely static defence loses to a patient hook-in.",
      ["Tuck the chin.", "Two hands on the choking arm.", "Keep elbows tight."],
      "frames head-position back-line",
      [[I.BACK_ON, 40, "stuffed", "Waits and keeps the seatbelt"],
       [`${BK}.hooks-in`, 40, "countered", "Inserts hooks while you defend the neck"],
       [`${BK}.choke-hand-fight`, 20, "partial", "Slides the arm toward the neck"]])
    .o("slide-and-turn", "Slide your shoulders to the mat toward the underhook side", "escape", ["The far hook is not in"],
      "Slide toward the underarm side until your shoulders are on the mat, trap a hook and turn to face them.",
      "Sliding toward the over-the-shoulder arm exposes the choke.",
      ["Slide toward the underhook side.", "Get both shoulders to the mat.", "Trap a hook and turn in."],
      "hip-mobility frames back-line",
      [[I.OPEN_B, 20, "success", "Cannot stop the turn"],
       [I.TURTLE_TURTLED, 30, "partial", "You end on your knees"],
       [I.BACK_ON, 30, "stuffed", "Re-establishes the seatbelt"],
       [`${BK}.choke-hand-fight`, 20, "countered", "Slides the arm to the neck as you slide"]], { g: "t.back-escape-slide" })
    .o("strip-hook-turn", "Strip the hook and turn to your knees", "escape", ["Only one hook is in"],
      "Peeling the first hook before the second lands gets you to your knees.",
      "Reaching for the hook exposes the neck.",
      ["Strip the hooking foot.", "Turn to your knees.", "Tuck the elbows."],
      "frames hip-mobility back-line",
      [[I.TURTLE_TURTLED, 40, "success", "Loses the hook"],
       [I.BACK_ON, 30, "stuffed", "Re-hooks"],
       [`${BK}.hooks-in`, 30, "countered", "Inserts the second hook"]], { g: "t.back-escape-hand-fight" })
    .b("turn-without-frames", "Turn into them without protecting the neck", "dangerous", "Turning with your chin up is the fastest way to be choked.", "Chin down first.")
    .b("push-off", "Push their head back", "low-percentage", "Pushing the head back does not break the seatbelt.", "Control the wrists.")
    .t("hooks", "They insert the hooks", 45, `${BK}.hooks-in`, "Their heels step over your hips", ["slide-and-turn", "strip-hook-turn"])
    .t("choke", "They go for the RNC", 35, `${BK}.choke-hand-fight`, "Their top arm slides to your chin", ["chin-and-hands"]);

  // =====================================================================================================
  r.sit(`${BK}.hooks-in`, "back.bottom", "Both hooks in on you", "them", 3,
    "They have the seatbelt and both hooks inside your thighs; the RNC is next. Your chin is down and hands on their wrists, but your hips are trapped. The goal is time and the neck.",
    ["two hands on the top wrist"], ["both hooks", "seatbelt"],
    "Neck first, then the underhook-side slide: strip the far hook before it holds.", "frames head-position back-line", `${BK}.hooks-in`)
    .o("slide-trap-hook", "Slide to the underhook side, trap a hook and turn in", "escape", ["Your chin is down", "You can clear the choking arm"],
      "Shoulders to the mat toward the underhook side, trap the hooking leg and turn to face them.",
      "Sliding the wrong way tightens the RNC.",
      ["Slide your shoulders toward the underhook arm.", "Trap the near hook with your leg.", "Turn to your hips facing them."],
      "hip-mobility frames back-line",
      [[I.OPEN_B, 20, "success", "Loses the position"],
       [I.TURTLE_TURTLED, 20, "partial", "You end on your knees"],
       [`${BK}.hooks-in`, 30, "stuffed", "Holds the hooks"],
       [`${BK}.choke-hand-fight`, 30, "countered", "Slides the arm to the neck"]], { g: "t.back-escape-slide" })
    .o("hand-fight-neck", "Defend the neck with two hands and chin", "frame", ["Your hands can reach the wrist"],
      "Buys time against the RNC and forces the arm attack.",
      "Passive defence loses to patience.",
      ["Chin to chest.", "Two hands on the choking arm.", "Look for the slide."],
      "frames head-position back-line",
      [[`${BK}.hooks-in`, 35, "stuffed", "Waits"],
       [`${BK}.choke-hand-fight`, 35, "partial", "Fights for the arm"],
       [`${BK}.tapped-rnc`, 30, "countered", "Slips the arm under the chin"]])
    .o("tap-back", "Tap early", "reset", ["The choke is tight"],
      "A tight RNC goes out in seconds.",
      "None.",
      ["Tap clearly.", "Say tap.", "Reset."],
      "posture-base",
      [[`${BK}.tapped-rnc`, 100, "success", "Releases at the tap"]])
    .b("stand-with-hooks", "Stand up with them on your back", "low-percentage", "With both hooks in you cannot drive up without exposing the neck; use it only to break a body triangle.", "Slide to the mat.")
    .b("bridge-turn", "Bridge and spin over the top", "low-percentage", "Bridging with the hooks in just loads their chest on you.", "Slide toward the underhook.")
    .t("rnc", "They finish the RNC", 50, `${BK}.tapped-rnc`, "Their hand locks behind your head", ["hand-fight-neck", "slide-trap-hook", "tap-back"])
    .t("armbar", "They fall to the armbar", 25, `${BK}.tapped-armbar-back`, "They take your wrist as you defend", ["slide-trap-hook"]);

  // =====================================================================================================
  r.sit(`${BK}.choke-hand-fight`, "back.bottom", "RNC arm at your neck", "them", 3,
    "Their arm is under your chin and your hands pull the forearm down; the hooks are in. The next second decides: either you clear the arm or they find the lock or the armbar.",
    ["two hands on the choking arm"], ["choking arm under the chin", "hand behind your head"],
    "Chin into the crook, pull the forearm down, turn the chin toward the elbow.", "head-position frames isolate", `${BK}.choke-hand-fight`)
    .o("clear-arm", "Pull the forearm down and turn the chin to the elbow", "frame", ["Both your hands are on the arm"],
      "Dropping the chin into the crook of the elbow and pulling the forearm down breaks the seal before the lock closes.",
      "A late clear while their hand is already behind your head only delays the finish.",
      ["Chin into the crook of the elbow.", "Pull the forearm down with both hands.", "Turn the chin toward the elbow and slide your shoulders to the mat."],
      "head-position frames isolate",
      [[`${BK}.hooks-in`, 35, "success", "The seal breaks and they settle back to hooks and seatbelt"],
       [`${BK}.choke-hand-fight`, 25, "stuffed", "Squeezes and holds the arm in place"],
       [`${BK}.tapped-rnc`, 25, "countered", "Locks the hand behind your head and closes the V"],
       [I.OPEN_B, 15, "success", "Loses the arm as you slide and turn"]], { g: "s.rnc" })
    .o("trap-hook-turn", "Trap a hook and turn to face them", "escape", ["The choking arm is cleared for a second", "You can trap a hooking leg"],
      "Once the arm is cleared, trap the near hook with your leg and turn in: this is the actual escape, the arm clear only buys the moment.",
      "Turning with the arm still on your neck feeds the choke.",
      ["Keep the forearm pulled down.", "Trap the near hooking leg between your legs.", "Turn your chest to them and recover guard."],
      "hip-mobility frames back-line",
      [[I.OPEN_B, 25, "success", "Loses the hooks as you turn"],
       [I.TURTLE_TURTLED, 20, "partial", "You end on your knees"],
       [`${BK}.choke-hand-fight`, 30, "stuffed", "Keeps the arm and hooks"],
       [`${BK}.tapped-rnc`, 25, "countered", "Finishes while you turn"]], { g: "t.back-escape-slide" })
    .o("tap", "Tap early", "reset", ["The choke is tight"],
      "A tight RNC goes out in seconds; a tap costs nothing.",
      "None.",
      ["Tap clearly on their body or the mat.", "Say tap.", "Reset."],
      "posture-base",
      [[`${BK}.tapped-rnc`, 100, "success", "Releases at the tap"]])
    .b("explode-forward", "Explode forward out of the seatbelt", "dangerous", "Driving forward with the arm on your neck pulls your chin into the crook.", "Slide to the mat toward the underhook side.")
    .b("bite-or-gouge", "Bite, gouge or pull hair", "illegal", "Fouls in every ruleset here; you will be disqualified.", "Strip the arm with two hands.")
    .t("finish", "They finish the RNC", 55, `${BK}.tapped-rnc`, "Their hand locks behind your head and the elbows close", ["clear-arm", "trap-hook-turn", "tap"])
    .t("armbar", "They fall to the armbar as you grab the arm", 25, `${BK}.tapped-armbar-back`, "They take the wrist of your grabbing arm and fall to the side", ["trap-hook-turn"]);

  // =====================================================================================================
  r.sit(`${BK}.hook-cleared`, "back.bottom", "One hook cleared", "contested", 1,
    "You stripped one hooking foot; they still have the seatbelt and chest contact with the other hook in. The race is on: they re-hook, you turn in.",
    ["trapping a hooking leg"], ["seatbelt, one hook"],
    "Turn into the cleared side before they re-insert the hook.", "hip-mobility frames back-line")
    .o("turn-in-trap", "Trap the remaining hook and turn in", "escape", ["One hook is gone", "Your chin is down"],
      "Trap the last hook with your legs and rotate to face them: the position is yours.",
      "A slow turn lets the hook return.",
      ["Trap the near foot with your legs.", "Slide the shoulders to the mat.", "Turn chest to chest."],
      "hip-mobility frames back-line",
      [[I.OPEN_B, 35, "success", "Cannot re-hook"],
       [I.TURTLE_TURTLED, 25, "partial", "You end on your knees"],
       [`${BK}.hook-cleared`, 15, "stuffed", "Holds on"],
       [`${BK}.hooks-in`, 25, "countered", "Re-hooks as you turn"]], { g: "t.back-escape-slide" })
    .o("to-knees", "Strip the other hook and come to your knees", "escape", ["Your hands are free"],
      "Clearing the second hook gets you to a turtle where you can sit out or stand.",
      "You give up the guard for a worse position.",
      ["Strip the second foot.", "Turn to your knees.", "Elbows tight."],
      "frames hip-mobility back-line",
      [[I.TURTLE_TURTLED, 50, "success", "Loses the hooks"],
       [`${BK}.hooks-in`, 30, "countered", "Re-hooks"],
       [I.BACK_ON, 20, "stuffed", "Resets the seatbelt"]], { g: "t.back-escape-hand-fight" })
    .b("relax", "Relax after clearing one hook", "dangerous", "One cleared hook is not an escape: they re-hook in a second.", "Keep turning.")
    .t("rehook", "They re-insert the hook", 55, `${BK}.hooks-in`, "Their heel steps back over your hip", ["turn-in-trap", "to-knees"]);

  // ---------------- terminals --------------------------------------------------------------------------
  r.end(`${BH}.tap-rnc`, "back.hooks.top", "Tap: rear naked choke", "you-win", "s.rnc",
    "The elbow crook is under the chin and the hand is locked behind the head: they tap. Release the choke immediately.", "Rear naked choke finish.")
    .end(`${BH}.tap-armbar-back`, "back.hooks.top", "Tap: armbar from the back", "you-win", "s.armbar-back",
      "Their arm is straight across your hips with the thumb up and your knees pinched: they tap. Release slowly.", "Armbar from the back finish.")
    .end(`${BK}.tapped-rnc`, "back.bottom", "Tapped: rear naked choke", "you-lose", "s.rnc",
      "The choke closed on both carotids: you tapped. Review the tell: how early did they get the arm under your chin, and where was your chin?", "Lost to an RNC.")
    .end(`${BK}.tapped-armbar-back`, "back.bottom", "Tapped: armbar from the back", "you-lose", "s.armbar-back",
      "You defended the choke with both hands on their arm and they fell to an armbar: you tapped. Review the tell: your hand grabbed their wrist.", "Lost to an armbar from the back.")
    .end(`${BH}.tap-back-triangle`, "back.hooks.top", "Tap: back triangle", "you-win", "s.back-triangle",
      "Their own trapped shoulder and your leg close both carotids while the seatbelt keeps them from posturing: they tap. Release the legs at once.", "Back triangle finish.")
    .end(`${BT}.tap-chicken-wing`, "back.seatbelt.top", "Tap: chicken wing", "you-win", "s.chicken-wing",
      "Their wrist is pinned behind their back and the elbow is lifted; the shoulder capsule loads and they tap. Release the arm slowly.", "Chicken wing from back control.");
  void TB;
  void BT;
}
