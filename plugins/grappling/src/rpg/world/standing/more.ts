/** Second pass over the standing region: extra options on existing situations, links that make every situation reachable, and the late back-control situations. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const C = "sit.stand.collar-tie";
const U = "sit.stand.underhook";
const SL = "sit.stand.single-leg";
const BL = "sit.stand.bodylock";
const FT = "sit.fh.top";
const FB = "sit.fh.bottom";
const TT = "sit.turtle.top";
const TB = "sit.turtle.bottom";
const BT = "sit.back.seatbelt.top";
const BH = "sit.back.hooks.top";
const BB = "sit.back.bodytri.top";
const BK = "sit.back.bottom";

export function more(r: Region): void {
  // ---- neutral / ties ---------------------------------------------------------------------------------
  r.at(I.DISTANCE)
    .o("feint-shot", "Fake a shot to open the collar tie", "off-balance", ["They react to level changes", "You can recover your stance quickly"],
      "A half-level-change makes the opponent drop their hands: the collar tie or wrist control you could not take at range is now available.",
      "A feint with your head low and your hips forward becomes a real shot that they sprawl on.",
      ["Drop your level two inches and take a short step in, hips back.", "Watch their hands: when they drop, tie the wrist or neck.", "Come back up with the tie, not the shot."],
      "grip-hierarchy distance head-position",
      [[`${C}.you-tie`, 35, "success", "Drops their hands to defend the legs"],
       [`${N}.wrist-control`, 25, "success", "Reaches down and you trap the wrist"],
       [I.DISTANCE, 25, "stuffed", "Ignores the fake"],
       [I.FH_CAUGHT, 15, "countered", "Snaps your lowered head"]])
    .o("ankle-pick-fake", "Collar-tie probe and step to the outside", "transition", ["You can reach their lead wrist with a quick jab-style slap"],
      "Slapping the lead hand and stepping outside the lead foot is the cleanest way to reach the beside-them angle without a grip fight.",
      "Stepping across your own feet leaves you off balance for their shot.",
      ["Slap their lead hand across their body with your near hand.", "Step the lead foot outside theirs.", "Turn your chest to their ribs."],
      "angle distance inside-space",
      [[`${N}.beside-them`, 35, "success", "Hand is knocked down and they stay square"],
       [`${C}.mutual`, 25, "partial", "Counters with a neck tie"],
       [I.DISTANCE, 30, "stuffed", "Steps back"],
       [`${N}.shot-incoming`, 10, "countered", "Shoots as you step"]])
    .b("grab-ankle-dive", "Dive for an ankle from distance", "low-percentage", "A pure ankle grab from range is a sprawl and a front headlock on you; there is no leg entanglement to follow it.", "Build the shot from a tie.");

  r.at(`${N}.beside-them`)
    .o("side-single", "Shoot the outside leg from the side", "takedown", ["You are at their hip", "Their weight is on the near leg"],
      "From the side the single has a short path: the head is already near their hip, so it lands head inside if you cut it right.",
      "Dropping with your head outside leaves a prohibited head-outside single and a guillotine.",
      ["Pin the near arm and drop your hips.", "Slide your head across to the inside of their hip.", "Wrap the leg at the knee and come up."],
      "head-position kuzushi angle",
      [[`${SL}.head-inside`, 30, "success", "Is slow to turn"],
       [`${SL}.head-outside`, 25, "partial", "Pivots so your head ends outside their hip"],
       [I.FH_SPRAWLED_UNDER, 25, "stuffed", "Sprawls over your back"],
       [I.FH_CAUGHT, 20, "countered", "Wraps your head as you drop"]], { g: "t.level-change-single" });

  r.at(`${C}.you-tie`)
    .o("arm-drag", "Arm drag to the back from the tie", "back-take", ["Your wrist-tie hand is on their wrist", "You can step outside their lead foot"],
      "Release the neck tie, drag the tied arm across and step to the outside: their head position gave you the angle.",
      "Letting go of the neck gives them a free hand to snap.",
      ["Pull their tied wrist across your belly.", "Slide the neck hand to their triceps.", "Step the outside foot past theirs and pivot behind."],
      "angle back-line grip-hierarchy",
      [[I.SEATBELT, 25, "success", "Is dragged past you"],
       [`${N}.beside-them`, 35, "partial", "Turns with the drag"],
       [`${N}.wrist-controlled`, 20, "countered", "Pulls the arm back"],
       [I.FH_CAUGHT, 20, "countered", "Snaps as your neck hand lets go"]], { g: "t.collar-armdrag-back" });

  r.at(`${C}.they-tie`)
    .o("duck-under", "Duck under their tying arm", "back-take", ["Their tying elbow is lifted", "You can pass your head under it"],
      "Their collar-tie arm is raised: slip your head under it and step behind them.",
      "A duck with your head forward is a guillotine.",
      ["Push their elbow up and across.", "Drop your level and pass your head under the arm.", "Step behind and lock a waist."],
      "angle back-line head-position",
      [[`${BL}.rear-standing`, 30, "success", "Turns too slowly"],
       [`${N}.beside-them`, 25, "partial", "Spins out"],
       [I.FH_CAUGHT, 30, "countered", "Locks a guillotine over your head"],
       [`${C}.they-tie`, 15, "stuffed", "Holds the tie"]]);

  r.at(`${U}.over-under`)
    .o("knee-tap", "Knee-tap and drive", "takedown", ["Your underhook is deep", "Their weight is on the near leg"],
      "Tap the back of their near knee with your free hand while the underhook lifts the shoulder: the leg buckles.",
      "Letting your head drop outside brings a guillotine.",
      ["Drive the underhook shoulder into their chest.", "Hook behind the knee with the free hand and pull.", "Step forward over the buckled leg."],
      "kuzushi underhook pressure",
      [[I.SIDE_T, 25, "success", "Buckles and falls"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg between yours"],
       [`${U}.over-under`, 30, "stuffed", "Steps the leg back"],
       [I.FH_CAUGHT, 30, "countered", "Wraps your head as it drops"]]);

  r.at(`${U}.they-underhook`)
    .o("hip-toss-counter", "Counter with a hip throw over their underhook", "throw", ["Their underhook weight is forward", "You can step your hip in"],
      "Their underhook pulls them onto their toes: step your hips under them and throw.",
      "A half hip entry is a bodylock for them.",
      ["Clamp the overhook and pull them tight.", "Step in with the inside foot and turn your hip across.", "Lift and turn your shoulders to drop them to the side."],
      "kuzushi angle posture-base",
      [[I.SIDE_T, 15, "success", "Is thrown over the hip"],
       [`${U}.they-underhook`, 25, "stuffed", "Sinks their hips back"],
       [`${BL}.they-rear-standing`, 30, "countered", "Locks behind your hips as you turn"],
       [I.SIDE_B_FLAT, 30, "countered", "Counters you to the mat"]], { g: "t.harai-goshi" });

  r.at(`${BL}.front-locked`)
    .o("sit-sumi", "Sacrifice with the lock: sumi-gaeshi", "throw", ["Their hips are forward onto you"],
      "From the bodylock your hips are already under theirs: fall back, hook the thigh and roll them over.",
      "A half fall lands you flat with them on top.",
      ["Pull their hips onto yours.", "Drop to your butt and hook the thigh with the instep.", "Roll them over your head and come up on top."],
      "kuzushi hip-mobility pressure",
      [[I.BFLY, 25, "success", "Is rolled over your hook"],
       [I.HALF_FLAT, 30, "countered", "Sprawls and lands on you"],
       [I.CLOSED_THEY_POSTURED, 25, "partial", "Falls into your guard"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps around the hook"]], { g: "t.sumi-gaeshi" });

  r.at(`${SL}.they-shot`)
    .o("hop-underhook", "Hop to the far side and swim an underhook", "grip", ["Their grip is at the knee, not the ankle"],
      "Turning the hop into a circle takes their head out of your hip and lets you underhook.",
      "Hopping away from the lock tightens their lift.",
      ["Whizzer the arm and hop the free leg around their head side.", "Slip the other arm under their armpit.", "Turn to face them and drive."],
      "underhook head-position posture-base",
      [[`${U}.over-under`, 30, "success", "Loses the leg as you turn"],
       [`${SL}.they-shot`, 25, "stuffed", "Holds"],
       [I.SIDE_B_FLAT, 25, "countered", "Trips you"],
       [`${U}.whizzered`, 20, "partial", "Stalls in a whizzer"]]);

  // ---- front headlock -------------------------------------------------------------------------------------
  r.at(I.FH_SNAPPED)
    .o("tighten-and-walk", "Tighten the head control and walk them around", "off-balance", ["Their head is below your armpit"],
      "If they start to rise, pull the head tighter to your hip and walk in a circle: they cannot post and stand with you steering.",
      "Walking without hips back gives their free hand a leg.",
      ["Pull the head to your ribs, elbow to elbow with the other arm.", "Step in small circles toward their head side.", "Re-snap if they rise."],
      "head-position posture-base angle",
      [[`${FT}.hands-clearing`, 40, "partial", "Starts clearing your wrist"],
       [I.FH_SPRAWLED, 25, "success", "Falls to a crouch"],
       [I.FH_SNAPPED, 20, "stuffed", "Holds the posture"],
       [`${U}.they-underhook`, 15, "countered", "Ducks into an underhook"]])
    .o("to-bodylock", "Release the head and lock the waist", "grip", ["Their head is on your hip", "You can slide your arm to their waist"],
      "Convert the snap into a bodylock from the front: lock the hands around the waist while their head is down.",
      "Freeing the head gives them a free guillotine grip.",
      ["Slide the head arm down to the waist and lock hands.", "Drop your hips and lift.", "Trip or lift to land on top."],
      "pressure inside-space posture-base",
      [[`${BL}.front-locked`, 40, "success", "Cannot recover posture"],
       [I.FH_SNAPPED, 25, "stuffed", "Pops the head out"],
       [I.FH_CAUGHT, 20, "countered", "Wraps your head as you release"],
       [`${U}.whizzered`, 15, "partial", "Whizzers as the lock closes"]], { g: "t.underhook-to-bodylock" });

  r.at(I.FH_SPRAWLED)
    .o("roll-side", "Roll them to side control", "transition", ["Their near elbow is exposed"],
      "Collapse the near elbow and roll them over: a safe land in side control when the back is guarded.",
      "A rushed roll gives them the guard.",
      ["Drive your shoulder into the near elbow.", "Pull the far hip to roll them onto their back.", "Settle in side control."],
      "kuzushi position-first pressure",
      [[I.SIDE_T, 35, "success", "Falls over"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg trapped"],
       [I.FH_SPRAWLED, 30, "stuffed", "Holds the base"],
       [I.OPEN_B, 20, "countered", "Rolls into you and recovers guard"]], { g: "t.turtle-roll" })
    .o("reset-release", "Release and stand back up", "reset", ["Their weight is not heavy on your hips"],
      "If the attack is not there, step back and re-engage rather than collapse on a good position.",
      "They may chase your legs as you release.",
      ["Push off their back.", "Step back to your stance.", "Hands up."],
      "distance posture-base",
      [[I.DISTANCE, 65, "success", "Resets"],
       [`${N}.shot-incoming`, 35, "countered", "Shoots as you stand"]]);

  r.at(`${FT}.guillotine-wrapped`)
    .o("reset-blade", "Release the blade and reset the snap", "reset", ["The blade is not under the chin"],
      "A guillotine with the blade on the jaw is a headlock only: release and re-snap rather than burning your arm.",
      "They shoot as you let go.",
      ["Open the clasp.", "Step back and re-snap the head down.", "Re-wrap deeper."],
      "head-position posture-base chain",
      [[I.FH_SNAPPED, 40, "success", "Folds back down"],
       [I.DISTANCE, 30, "partial", "Escapes the head"],
       [`${SL}.they-double-hips`, 30, "countered", "Shoots as you release"]]);

  r.at(`${FT}.arm-in`)
    .o("go-behind", "Release and go behind to the back", "back-take", ["Their trapped arm is pulling out"],
      "When the arm-in lock stalls, release the neck and take the back as they pull the head out.",
      "A slow release gives them the shot.",
      ["Let the head slide out while keeping the trapped arm.", "Step behind.", "Seatbelt."],
      "back-line chain angle",
      [[I.SEATBELT, 30, "success", "Turns away"],
       [I.TURTLE_RIDING, 25, "partial", "Drops to the knees"],
       [`${FT}.arm-in`, 20, "stuffed", "Holds"],
       [I.FH_CAUGHT, 25, "countered", "Escapes and snaps"]], { g: "t.guillotine-to-back" });

  r.at(`${FT}.arm-threaded`)
    .o("switch-anaconda", "Switch between d'arce and anaconda as the arm moves", "submission", ["Their near arm is slipping out"],
      "If the d'arce arm pulls out, the anaconda thread through the far armpit is open: keep the neck and change the thread.",
      "A lost grip while you re-thread gives them their head back.",
      ["Keep the head pinned with the near arm.", "Slide the choking arm through the far armpit.", "Lock the gable grip and roll."],
      "isolate head-position chain",
      [[`${FT}.tap-anaconda`, 30, "success", "Cannot save both arms"],
       [`${FT}.arm-threaded`, 30, "stuffed", "Holds the new thread"],
       [I.FH_SPRAWLED, 25, "partial", "Escapes the thread"],
       [I.SIDE_B_FLAT, 15, "countered", "Rolls you over"]], { g: "t.anaconda-roll" });

  r.at(`${FT}.hands-clearing`)
    .o("pummel-in", "Pummel to the underhook", "grip", ["Your near arm is free"],
      "If the head control is leaking, take the underhook and fight in the clinch you are winning.",
      "Slow pummelling gives them the snap.",
      ["Swim under their near arm.", "Head to the underhook side.", "Hips in."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 50, "success", "Loses the head tie"],
       [`${U}.they-underhook`, 15, "countered", "Wins the underhook first"],
       [I.FH_CAUGHT, 20, "countered", "Snaps"],
       [I.DISTANCE, 15, "partial", "Releases"]], { g: "t.pummel-underhook" });

  r.at(I.FH_CAUGHT)
    .o("duck-out-back", "Duck out the back door", "escape", ["Their grip is on the head, not the neck", "You can step to the side"],
      "Step away from their head side and slide your head out the back: you finish at their side instead of under their arm.",
      "A slow duck is a guillotine.",
      ["Step your inside foot to the outside.", "Pull your head out the back of their arm.", "Come up at their hip."],
      "angle head-position hip-mobility",
      [[`${N}.beside-them`, 35, "success", "Loses the head as you turn"],
       [I.FH_CAUGHT, 30, "stuffed", "Holds"],
       [`${FB}.guillotine-wrapped`, 20, "countered", "Wraps as you duck"],
       [I.BACK_ON, 15, "countered", "Follows you to the back"]]);

  r.at(`${FB}.guillotine-wrapped`)
    .o("pop-head", "Posture back, hips back, pop the head", "escape", ["Your head is not yet deep"],
      "Early in the wrap, driving your hips back and pulling your head straight out can beat a shallow blade.",
      "A deep wrap tightens the choke if you posture straight.",
      ["Drive your hips back.", "Pull your head out along the arm.", "Strip the wrist."],
      "posture-base head-position frames",
      [[`${FB}.hands-clear`, 30, "success", "Loses the blade"],
       [`${FB}.guillotine-wrapped`, 25, "stuffed", "Holds"],
       [`${FB}.tapped-guillotine`, 30, "countered", "Squeezes as you posture"],
       [I.CLOSED_THEY_POSTURED, 15, "partial", "Pulls guard"]]);

  // ---- turtle -------------------------------------------------------------------------------------------------
  r.at(I.TURTLE_RIDING)
    .o("front-headlock", "Circle to the head and take the front headlock", "transition", ["They are looking down", "Your hips can come around to their head side"],
      "If the back is not available, circle to the head: front headlock gives you the guillotine and d'arce.",
      "Leaving the back lets them stand.",
      ["Walk your hips around their head.", "Pin the head with your arm.", "Sprawl."],
      "head-position position-first angle",
      [[I.FH_SPRAWLED, 45, "success", "Cannot track you"],
       [I.TURTLE_RIDING, 30, "stuffed", "Turns with you"],
       [`${TB}.base-up`, 25, "countered", "Stands as you circle"]]);

  r.at(`${TT}.behind`)
    .o("gut-wrench-roll", "Break the elbow and roll them to side", "transition", ["Their near elbow is exposed"],
      "Collapse the near elbow with your shoulder and roll them over: a reliable way to land on side control from behind the hips.",
      "A rushed roll gives them the guard.",
      ["Drive your shoulder into their near elbow.", "Pull the far hip toward you.", "Settle chest to chest."],
      "kuzushi pressure position-first",
      [[I.SIDE_T, 40, "success", "Rolls over"],
       [I.HALF_TOP, 15, "partial", "Falls with a leg trapped"],
       [`${TT}.behind`, 25, "stuffed", "Holds"],
       [I.OPEN_B, 20, "countered", "Rolls into you and recovers guard"]], { g: "t.turtle-roll" });

  // ---- back control -----------------------------------------------------------------------------------------------
  r.at(`${BH}.armbar-isolated`)
    .o("re-choke", "Release the arm and re-establish the RNC", "submission", ["They are clasping the trapped arm"],
      "If they clasp and stack, release and re-enter the choke from the hooks.",
      "Releasing hands them the turn.",
      ["Let go and roll back to the hooks.", "Re-set the seatbelt.", "Re-slide the arm under the chin."],
      "chain isolate back-line",
      [[I.HOOKS, 55, "success", "Holds position as you return"],
       [`${BH}.choke-hand-fight`, 25, "partial", "Grabs the choking arm"],
       [I.OPEN_B, 20, "countered", "Escapes during the return"]]);

  r.at(`${BB}.locked`)
    .o("armbar-from-triangle", "Armbar from the body triangle", "submission", ["They grab your choking arm"],
      "When the neck is guarded by their hands, unlock the triangle on one side and fall to the armbar.",
      "Opening the triangle lets them slide.",
      ["Control the grabbing wrist.", "Unlock one leg, keep the other hooked.", "Fall to the side and extend."],
      "fulcrum isolate chain",
      [[`${BH}.armbar-isolated`, 30, "success", "Keeps the hands on your arm"],
       [`${BB}.locked`, 25, "stuffed", "Releases the grip"],
       [I.HOOKS, 25, "partial", "Escapes the fall but you keep hooks"],
       [I.OPEN_B, 20, "countered", "Slides out as the triangle opens"]], { g: "t.back-armbar" });

  r.at(`${BK}.hook-cleared`)
    .o("neck-first", "Defend the neck first, then turn", "frame", ["Their arm is near your chin"],
      "A cleared hook means nothing if the arm gets under the chin: protect the neck, then turn.",
      "Defending only gives them time to re-hook.",
      ["Chin down.", "Two hands on the arm.", "Then turn in."],
      "frames head-position back-line",
      [[`${BK}.hook-cleared`, 40, "stuffed", "Re-grips"],
       [`${BK}.hooks-in`, 30, "countered", "Re-hooks"],
       [I.OPEN_B, 30, "success", "Gives up as you protect"]]);

  // ---- new late back situations ---------------------------------------------------------------------------------------
  r.sit(`${BT}.they-turning-in`, "back.seatbelt.top", "They are turning in to escape", "them", 1,
    "Their near shoulder is dropping to the mat and their hips are swinging to face you; your seatbelt is intact but your hooks are not in or just one is. If they finish the turn they are in your guard or on top.",
    ["seatbelt", "chest on their back, fading"], ["turning in, shoulder to the mat"],
    "Follow the turn: keep the chest on their side and the seatbelt, then retake the hooks or the top.", "back-line hip-mobility position-first")
    .o("follow-hooks", "Follow the turn and re-hook", "back-take", ["Your seatbelt is intact"],
      "Staying glued while they turn lets you slide the hooks back inside as they flatten.",
      "Letting go of the seatbelt gives them guard.",
      ["Keep the chest on their side.", "Slide the near hook back in.", "Insert the far hook as they flatten."],
      "back-line position-first pressure",
      [[I.HOOKS, 40, "success", "Flattens out"],
       [I.SEATBELT, 20, "partial", "Stays half turned"],
       [I.OPEN_B, 40, "countered", "Completes the turn into guard"]], { g: "t.seatbelt-to-hooks" })
    .o("take-top", "Take top position as they turn", "pass", ["They are turning into your chest"],
      "Rather than losing a guard, use the turn to settle on top in half guard.",
      "Giving up the back for half guard is a trade.",
      ["Release the seatbelt on the underarm side.", "Crossface their shoulder.", "Pin the near leg."],
      "pressure position-first knee-line",
      [[I.HALF_TOP, 40, "success", "Turns into your crossface"],
       [I.SIDE_T, 15, "success", "Lies flat and you settle"],
       [I.OPEN_B, 30, "countered", "Pulls out of the pin"],
       [I.TURTLE_RIDING, 15, "partial", "Goes to the knees"]])
    .o("short-choke-turn", "Short choke as the head turns", "submission", ["Their chin is lifted from the turn"],
      "A turning neck is momentarily exposed: slide under the chin from the side.",
      "A failed choke gives the turn.",
      ["Slide the arm under the chin.", "Clamp.", "Squeeze."],
      "head-position back-line chain",
      [[`${TT}.tap-short-choke`, 20, "success", "Cannot protect the neck"],
       [`${BT}.they-turning-in`, 30, "stuffed", "Tucks the chin"],
       [I.OPEN_B, 50, "countered", "Completes the turn"]], { g: "t.seatbelt-short-choke" })
    .b("chase-feet", "Let go of the seatbelt to chase the legs", "low-percentage", "Chasing the legs surrenders the chest connection that defines back control.", "Stay glued.")
    .t("guard", "They complete the turn", 50, I.OPEN_B, "Their hips pass under your hook and their feet reach your hips", ["follow-hooks", "take-top"])
    .t("stand", "They stand and shake you off", 20, I.DISTANCE, "Their hands push your arm and their legs drive up", ["follow-hooks"]);

  r.at(I.SEATBELT)
    .t("turn", "They turn in as you hook", 20, `${BT}.they-turning-in`, "Their shoulder drops as your foot comes over", ["hooks", "short-choke"]);

  r.sit(`${BH}.they-standing`, "back.hooks.top", "They stand with you on their back", "contested", 2,
    "They are on their feet with you hanging on their back, hooks in and seatbelt locked; their hands are prying your feet and they are trying to shake you or fall on you. A fall onto their back with you underneath is possible.",
    ["seatbelt", "hooks (or body triangle)"], ["standing, prying your hooks, may fall back"],
    "Stay glued and choke while they are busy: do not let them fall onto your spine.", "back-line weight-distribution chain")
    .o("rnc-while-standing", "Go for the RNC while they carry you", "submission", ["Your chest is glued", "Your hooks are inside the thighs"],
      "A standing defender has two hands on your feet or none on your arm: the choke is exposed.",
      "A failed choke gives them a fall onto you.",
      ["Slide the arm under the chin.", "Lock behind the head.", "Pull yourself in, squeeze."],
      "isolate head-position back-line",
      [[`${BH}.tap-rnc`, 25, "success", "Panics and cannot protect the neck"],
       [`${BH}.they-standing`, 35, "stuffed", "Keeps walking with the chin down"],
       [`${BH}.choke-hand-fight`, 20, "partial", "Grabs the arm"],
       [I.OPEN_B, 20, "countered", "Falls and you lose the position"]], { g: "t.back-rnc" })
    .o("pull-down-hooks", "Pull them down to the mat", "transition", ["Their hands are on your feet"],
      "Fall to your side with them, keeping hooks: you land with a better angle than they do.",
      "Falling onto your spine hurts you.",
      ["Sit your hips to one side.", "Pull their shoulder with you.", "Land side-on with the hooks in."],
      "back-line position-first weight-distribution",
      [[I.HOOKS, 45, "success", "Falls with you"],
       [I.SEATBELT, 20, "partial", "Falls half free"],
       [I.OPEN_B, 35, "countered", "Escapes the fall"]])
    .b("hang-and-squeeze", "Hang from the neck with your arms", "dangerous", "Hanging your weight on the choke arm lets them shake you off and risks your elbow.", "Keep hooks and chest glued.")
    .b("kick-from-back", "Strike with the heels", "illegal", "Striking is not allowed in any ruleset here.", "Choke.")
    .t("fall-back", "They fall backward onto you", 35, I.OPEN_B, "Their hips drop and they sit toward your hips", ["pull-down-hooks"])
    .t("shake-off", "They peel the hooks and spin out", 30, I.DISTANCE, "Their hands strip your heels", ["rnc-while-standing"]);

  r.at(I.HOOKS)
    .t("stand", "They stand with you on their back", 20, `${BH}.they-standing`, "Their hips drive up and hands go to your feet", ["rnc", "body-triangle"]);

  r.sit(`${BK}.bodytri`, "back.bottom", "They have a body triangle on you", "them", 3,
    "Their legs are locked around your waist in a triangle above the hips; your hips are tied and their chest is on your back. Sliding is harder; the neck defence matters most.",
    ["two hands on the top arm"], ["body triangle", "seatbelt"],
    "Neck first, then break the triangle: stand with your hips under theirs or squeeze the legs open.", "frames head-position back-line", `${BK}.bodytri`)
    .o("stand-break", "Stand and drive the hips to break the triangle", "escape", ["Your chin is down and hands are on the arm"],
      "A strong stand-up can open a weak triangle: their lock is on the hips, not the feet.",
      "Standing with your neck exposed is dangerous.",
      ["Chin down.", "Plant the feet and drive the hips up.", "Strip a knee of the triangle."],
      "posture-base hip-mobility frames",
      [[I.OPEN_B, 15, "success", "Triangle opens"],
       [`${BK}.hooks-in`, 25, "partial", "Falls back to hooks"],
       [`${BK}.bodytri`, 35, "stuffed", "Holds"],
       [`${BK}.tapped-rnc`, 25, "countered", "Chokes as you stand"]])
    .o("neck-defence", "Defend the neck and wait", "frame", ["Your hands are on the arm"],
      "Time is on the defender's side when the neck is shut: the triangle tires their legs.",
      "Passive defence can lose to a patient attacker.",
      ["Chin to chest.", "Two hands on the arm.", "Look for the slip."],
      "frames head-position back-line",
      [[`${BK}.bodytri`, 45, "stuffed", "Waits"],
       [`${BK}.choke-hand-fight`, 30, "partial", "Fights for the arm"],
       [`${BK}.tapped-armbar-back`, 25, "countered", "Takes the wrist as you grab"]])
    .o("tap", "Tap early", "reset", ["The choke is tight"],
      "No reason to risk your neck.",
      "None.",
      ["Tap clearly.", "Say tap.", "Reset."],
      "posture-base",
      [[`${BK}.tapped-rnc`, 100, "success", "Releases at the tap"]])
    .b("bridge-over", "Bridge and roll over the top", "low-percentage", "With the triangle locked a bridge only pins you under their weight.", "Strip the arm, then stand.")
    .t("rnc", "They finish the RNC", 50, `${BK}.tapped-rnc`, "Their hand locks behind your head", ["neck-defence", "tap"])
    .t("armbar", "They fall to the armbar", 25, `${BK}.tapped-armbar-back`, "Your hand grabs their wrist", ["neck-defence"]);

  r.at(`${BK}.hooks-in`)
    .t("triangle", "They lock a body triangle", 25, `${BK}.bodytri`, "Their feet cross above your hips", ["slide-trap-hook", "hand-fight-neck"]);

  r.at(`${N}.shot-incoming`)
    .t("head-outside", "They shoot a single with the head outside", 15, `${SL}.they-shot-head-outside`, "Their head ends outside your hip as they grab the leg", ["sprawl", "front-headlock-snap"]);

  r.at(`${BH}.they-standing`)
    .o("short-choke-carry", "Slide to the short choke while they walk", "submission", ["Their chin lifts as they pry your feet"],
      "A standing defender must lift the head to see: the short-choke arm slides under the chin from the side.",
      "A failed slide leaves you hanging on their back.",
      ["Slide the arm under the chin from the side.", "Clamp behind the head.", "Pull yourself in and squeeze."],
      "head-position back-line chain",
      [[`${BH}.tap-rnc`, 20, "success", "Cannot protect the neck"],
       [`${BH}.they-standing`, 40, "stuffed", "Keeps the chin down"],
       [I.HOOKS, 20, "partial", "Drops to the mat"],
       [I.OPEN_B, 20, "countered", "Falls on you"]], { g: "t.seatbelt-short-choke" });
}
