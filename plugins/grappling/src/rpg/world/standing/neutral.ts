/** Neutral stance and hand-fighting, collar tie, underhook / over-under. No-gi: "collar tie" means a hand behind the neck, "wrist/biceps tie" replaces sleeve grips. */
import type { Region } from "./dsl.ts";
import * as I from "./ids.ts";

const N = "sit.stand.neutral";
const C = "sit.stand.collar-tie";
const U = "sit.stand.underhook";
const SL = "sit.stand.single-leg";
const BL = "sit.stand.bodylock";

export function neutral(r: Region): void {
  // =====================================================================================================
  r.sit(I.DISTANCE, "stand.neutral", "Neutral: out of range", "contested", 0,
    "You and the opponent stand about an arm and a half apart, knees bent, no ties. Both of you are looking for the first wrist, head or biceps tie before anyone changes levels. You are 145 lb: a pure strength exchange favours a heavier partner, so you win by timing, angles and set-ups.",
    [], [], "Win the first tie, or force them to move: a cold shot from here is a gift to a sprawl.", "distance grip-hierarchy posture-base", I.DISTANCE)
    .o("collar-tie", "Hand-fight to a collar tie", "grip", ["Their lead hand is not on your wrist", "You can step in without crossing your feet"],
      "The collar tie (hand behind the neck, other hand on a wrist or biceps) is the base of snap-downs, foot sweeps and most no-gi throws, and it bends them below your head.",
      "Reaching long without moving your feet lets them knock the hand down and tie your wrist instead.",
      ["Show the lead hand low, then clear their near wrist with a swat or a push-pull.", "Step the lead foot to the outside of theirs as the hand goes to the back of the neck.", "Keep the tying elbow tight to your ribs so the arm is a lever, not a reach.", "Add the second hand on their wrist or triceps to make it 2-on-1."],
      "grip-hierarchy distance inside-space",
      [[`${C}.you-tie`, 40, "success", "Steps back a half-pace, their hand is cleared and you reach the neck"],
       [`${C}.mutual`, 30, "partial", "Matches with their own neck tie, a clinch fight starts"],
       [`${N}.wrist-controlled`, 20, "countered", "Knocks your reach down and ties your wrist with two hands", "You reached with the arm only. Step first, tie second."],
       [I.DISTANCE, 10, "stuffed", "Circles away before you land the tie"]], { g: "t.hand-fight-to-collar-tie" })
    .o("wrist-control", "Take wrist control (2-on-1)", "grip", ["Their lead arm is extended"],
      "Two hands on one wrist control their lead arm and make the arm drag, snap-down, duck-under and short offence available, all at once.",
      "Both of your hands are busy: their free hand can snap your head or shoot a level change over your arms.",
      ["Time it when their lead hand reaches for you; trap that wrist with your same-side hand.", "Add the second hand just below the wrist or on the biceps and pull the arm across your centre.", "Keep your head up and hips back so their free hand has nothing to grab."],
      "grip-hierarchy angle distance",
      [[`${N}.wrist-control`, 45, "success", "Their lead arm is trapped before it retracts"],
       [I.DISTANCE, 30, "stuffed", "Snaps the hand back out of reach"],
       [`${N}.wrist-controlled`, 15, "countered", "Reverses it: their other hand ties your wrist as you reach"],
       [`${N}.shot-incoming`, 10, "countered", "Drops under your reaching arms and shoots"]])
    .o("single-leg-cold", "Level change into a single leg from range", "takedown", ["Their lead leg is forward and light", "They are not already hand-fighting your head"],
      "Occasionally works as a counter when they reach and plant their hips forward; otherwise it is the lowest-percentage thing you can do from here.",
      "A shot without a set-up meets a sprawl: you end with your head under their armpit in a front headlock.",
      ["Fake a reach or a snap to lift their eyes and hands.", "Drop your back knee to a step and drive your head to the inside of their lead hip.", "Wrap the leg at the knee or below with both arms and bring your hips under your shoulders."],
      "head-position kuzushi posture-base", 
      [[`${SL}.head-inside`, 20, "success", "Does not react in time, your head lands inside their lead leg"],
       [I.FH_SPRAWLED_UNDER, 35, "stuffed", "Sprawls hard and drives your head down"],
       [I.FH_CAUGHT, 25, "countered", "Snaps your head down and keeps their feet back"],
       [I.DISTANCE, 20, "stuffed", "Steps back out of range and you recover to your feet"]], { g: "t.level-change-single" })
    .o("double-leg", "Double leg from distance", "takedown", ["You have drawn a reaction or have an inside tie", "Their feet are square or close to square"],
      "A clean penetration step into a double leg is the highest-reward entry; from distance it only works after a feint or a low-level reaction.",
      "A guillotine or sprawl catches your head if the head is on the wrong side or your chin is up.",
      ["Fake high, then drop the level with a long step between their feet.", "Head to the side of the leg you want to turn the corner on, chest to their thighs.", "Wrap both knees and drive up and through, turning the corner to pin them in side control."],
      "kuzushi head-position pressure",
      [[I.SIDE_T, 18, "success", "Is lifted off balance and lands on their back in side control"],
       [I.HALF_TOP, 17, "partial", "Lands but gets one leg between yours: you finish on top in half guard"],
       [`${SL}.double-driving`, 25, "partial", "Stays on their feet by backing up, you chase with your head on their hip"],
       [I.FH_SPRAWLED_UNDER, 25, "stuffed", "Sprawls on top of your head and chin-straps you"],
       [I.FH_CAUGHT, 15, "countered", "Wraps your head with a guillotine grip as you drop"]], { g: "t.double-leg" })
    .o("pull-seated", "Sit to open guard", "retention", ["You decide not to wrestle", "Their stance is not already stepping into you"],
      "A deliberate sit to the hip with feet up is a legitimate, legal way to start the match on the mat if wrestling is not your game.",
      "Pulled without grips, a fast opponent steps past your feet and starts the pass from the top.",
      ["Pick your sitting side and plant the hand on the mat first.", "Sit to the hip with the knee bent and both feet raised towards their hips or biceps.", "Look at them the whole time and frame: feet before hands."],
      "distance frames posture-base",
      [[I.OPEN_B, 55, "success", "Stays standing outside your feet, you start with distance"],
       [I.HALF_FLAT, 15, "partial", "Dives in on your legs before they are set and flattens you"],
       [I.SIDE_B_FLAT, 15, "countered", "Steps past your knees as you sit and settles across your chest"],
       [I.CLOSED_THEY_POSTURED, 15, "partial", "Steps into range with a good base, you wrap the legs around the waist"]], { g: "t.pull-open-guard" })
    .o("pull-butterfly", "Sit to butterfly guard", "retention", ["They step in to you or cannot stay at range"],
      "Butterfly lets you sit on both hooks and underhook, a position where a small player can elevate heavier ones.",
      "Hooks without underhooks leave you folded: they sprawl and block them.",
      ["Sit to the glute and bring both feet inside their thighs as they close.", "Reach for both underhooks the instant you land; do not wait.", "Sit upright, never lean back."],
      "underhook inside-space distance",
      [[I.BFLY, 45, "success", "Walks forward into your hooks"],
       [I.OPEN_B, 30, "partial", "Stays back at range, you end in a seated open guard"],
       [I.HALF_FLAT, 15, "countered", "Sprawls through one hook and flattens you"],
       [I.SIDE_B_FLAT, 10, "countered", "Cuts to the side and passes before the hooks are in"]])
    .o("circle", "Circle and feint, keep your feet", "wait", ["Nobody has initiated"],
      "Time and movement cost you nothing and often make the opponent reach for you, which is exactly what you want.",
      "The longer you circle without a plan the more likely they win the first tie.",
      ["Change your stance angle a few degrees with each step.", "Fake the grip and watch what their hands do.", "Choose the entry that answers their reaction."],
      "distance posture-base grip-hierarchy",
      [[I.DISTANCE, 60, "success", "Mirrors your movement"],
       [`${N}.wrist-controlled`, 20, "countered", "Takes the wrist when you reach with the fake"],
       [`${N}.shot-incoming`, 20, "countered", "Reads the gap and shoots"]])
    .b("flying-scissor", "Flying scissor takedown", "illegal", "Jumping onto the opponent and scissoring their legs is an illegal takedown for IBJJF white belts (rulebook 6.2.3 M row 23, per the seed's sources) and gets you disqualified or penalised; open-mat rules usually ban flying moves.", "Use a real throw or a shot.")
    .b("jump-guard", "Jump to guard", "illegal", "From 2027-01-01 jumping guard is a severe foul for IBJJF white belts (see subs.ts source notes). It also lands you on top of your own knee at 145 lb.", "Sit to guard: hand on the mat, hip down, feet up.")
    .b("heel-hook-dive", "Dive into an ankle pick or heel hook entry", "illegal", "Heel hooks and reaping entries are illegal for IBJJF white belts and in submission-only beginner open mats, and you cannot finish a hook without the leg entanglement first.", "Learn the legal route first: ashi positions are in the guards region; heel hooks are ADCC-legal only.", { g: "s.inside-heel-hook", legal: "XLX" })
    .b("shoot-cold", "Shoot a double leg with your head up and no set-up", "low-percentage", "Without a fake or a tie they sprawl, post your head down and own the front headlock; this is the most common first-week mistake.", "Win a wrist or collar tie first, then drop the level when their hands are busy.")
    .t("shoot", "They shoot a level-change", 25, `${N}.shot-incoming`, "Their eyes drop to your hips and their back foot comes up to the ball of the foot", ["circle", "pull-seated"])
    .t("pull", "They pull guard", 15, I.CLOSED_TOP, "They grip your wrists and sit, their feet coming up to your hips", ["circle", "single-leg-cold"])
    .t("tie", "They win the collar tie", 35, `${C}.they-tie`, "Their lead hand goes high and behind your neck", ["collar-tie", "wrist-control"])
    .t("snap", "They snap your head", 20, I.FH_CAUGHT, "A hand drives down on the back of your head while you are standing tall", ["collar-tie"]);

  // =====================================================================================================
  r.sit(`${N}.wrist-control`, "stand.neutral", "You own their wrist (2-on-1)", "you", 0,
    "Both your hands control their lead wrist or forearm, pulled across your centre line. Their other hand is free and their head is still over their feet; you have not yet taken a collar tie. Keep your head up and your own free elbow tight.",
    ["two hands on their lead wrist", "feet staggered, hips back"], ["lead wrist trapped", "free hand loose"],
    "Pick the attack that matches their reaction: pulling back is an arm drag; pulling forward is a snap-down or duck-under.", "grip-hierarchy angle kuzushi")
    .o("arm-drag", "Arm drag to the back", "back-take", ["Their arm is pulled across your centre", "Your same-side foot can step to the outside"],
      "Drag the trapped arm past your hip and step to the outside of their lead leg: you end at their side or behind them before they square up.",
      "Dragging with only the arm and not the feet leaves you square in front of their free hand.",
      ["Pull the wrist across your body with the near hand and bring the far hand to the triceps.", "Step the outside foot past their lead foot as the arm crosses.", "Turn your chest to their back and lock the seatbelt: one arm over the shoulder, one under the arm."],
      "angle back-line grip-hierarchy",
      [[I.SEATBELT, 25, "success", "Does not turn, you spin behind and tie the seatbelt"],
       [`${N}.beside-them`, 40, "partial", "Turns with the drag, you end at their side and they keep the hips square"],
       [`${N}.wrist-controlled`, 15, "countered", "Pulls the arm back before it crosses and takes your wrist"],
       [I.FH_CAUGHT, 20, "countered", "Drops their level and snaps your head as you step across"]], { g: "t.collar-armdrag-back" })
    .o("snap-down", "Snap-down to front headlock", "off-balance", ["They stand tall with the head above the hips", "Your free hand can reach the back of the neck"],
      "Pull the wrist and snap the head down in the same motion: the arm is trapped away from the neck, so you are protected from the guillotine and they are bent over.",
      "If you do not step back as you snap they post a hand on your thigh and drive back into you.",
      ["Pull the trapped wrist across and down.", "Slap the free hand on the back of their head and drive down.", "Step back to the side with the hips as they fold."],
      "head-position kuzushi posture-base",
      [[I.FH_SNAPPED, 40, "success", "Folds forward with the head under your arm"],
       [`${N}.beside-them`, 25, "partial", "Fights up, you stay on the side with the head trapped for a second"],
       [I.DISTANCE, 20, "stuffed", "Posts and breaks away, the exchange resets"],
       [`${U}.they-underhook`, 15, "countered", "Ducks inside and swims an underhook under your arm"]])
    .o("duck-under", "Duck under to their back", "back-take", ["Their lead arm is lifted or extended", "You can pass your head under the lifted arm"],
      "When they push forward the arm lifts: the duck-under takes you behind without needing to turn their hips.",
      "Ducking with your head low and square can walk straight into a guillotine.",
      ["Lift their wrist and step the near foot in to their centre.", "Pass your head under their raised arm to the outside, chin tucked.", "Come up behind them, lock a bodylock or seatbelt."],
      "angle back-line head-position",
      [[I.SEATBELT, 25, "success", "Keeps the arm raised and spins as you pass"],
       [`${BL}.rear-standing`, 25, "partial", "Spins half way, you control the waist from behind, still standing"],
       [`${N}.beside-them`, 20, "partial", "Steps away, you are at their side"],
       [I.FH_CAUGHT, 30, "countered", "Drops their arm over your head and wraps a guillotine grip"]])
    .o("okuri-ashi-harai", "Okuri-ashi-harai (side foot sweep)", "throw", ["They step sideways or shuffle to an angle", "Your pulling hand is on their wrist"],
      "Sweep both feet in the direction they are travelling as the weight shifts onto the stepping foot: it needs timing, not strength.",
      "A mistimed sweep leaves your base narrow and gives them a counter-step.",
      ["Pull the wrist in the direction they are moving as their feet pass each other.", "Place the sole of your foot on their stepping ankle and sweep along the line of travel.", "Keep pulling the wrist so they fall onto their back and follow to side control."],
      "kuzushi distance angle",
      [[I.SIDE_T, 22, "success", "Shifts weight sideways and falls across the sweep line"],
       [`${N}.beside-them`, 28, "partial", "Hops the feet, you stay connected at their side"],
       [I.DISTANCE, 30, "stuffed", "Steps out of the way"],
       [`${U}.they-underhook`, 20, "countered", "Steps in and gets inside your arm as your base is narrow"]], { g: "t.okuri-ashi-harai" })
    .o("take-collar", "Add the collar tie", "grip", ["Your free hand can reach the back of the neck"],
      "Upgrade the 2-on-1 into a collar tie plus wrist tie: it holds the head down and makes snap-downs, foot sweeps and uchi-mata available.",
      "Letting go of one wrist to reach frees their hand for a counter tie.",
      ["Keep the near hand on the wrist while the far hand slides to the neck.", "Collar tie with the elbow tight, thumb pointing down the back.", "Pull the head to your chest height."],
      "grip-hierarchy head-position inside-space",
      [[`${C}.you-tie`, 55, "success", "Cannot stop the second tie"],
       [`${C}.mutual`, 25, "partial", "Matches with their own neck tie"],
       [`${N}.wrist-controlled`, 20, "countered", "Slips the wrist and ties yours"]])
    .b("pull-arm-off", "Rip the arm off with a long reach for the neck", "low-percentage", "Reaching for the neck with the arm straight and the hips forward invites an arm drag or a snap on you. A long reach also drops your own head into their guillotine range.", "Keep the elbow tight and take the neck only after the head is below yours.")
    .b("pull-guard-trapped", "Pull guard while holding their wrist", "dangerous", "Sitting down while their free hand is free hands them a guillotine grip on your head as you fall back.", "Release the wrist and sit with your hands protecting your neck, or finish the standing entry first.")
    .t("pull-back", "They pull the arm back hard", 30, `${N}.wrist-controlled`, "Their elbow snaps back to the ribs and the free hand reaches for your wrist", ["arm-drag", "take-collar"])
    .t("shoot-over", "They drop and shoot underneath your arms", 20, `${N}.shot-incoming`, "Their level drops with your hands on one wrist only", ["snap-down", "duck-under"]);

  // =====================================================================================================
  r.sit(`${N}.wrist-controlled`, "stand.neutral", "They own your wrist", "them", 1,
    "Their two hands are on your lead wrist and they are pulling it across their body. Your head is still over your base but you are about to be dragged or snapped; your free hand is the only tool you have.",
    ["lead wrist trapped"], ["two hands on your wrist"],
    "Clear the wrist before they pick the attack; do not let the arm cross their centre line.", "grip-hierarchy angle posture-base")
    .o("strip-wrist", "Strip the wrist with a post and circle", "frame", ["Your free hand is available"],
      "Break their grip with the free hand on the thumb side, then circle away: it costs them the tie and brings you back to neutral.",
      "Ripping the wrist straight out against their pull makes you stumble forward.",
      ["Snap the trapped hand toward your own thumb side while pushing their forearm with the free hand.", "Step away on the same line.", "Retie on the other wrist or head."],
      "grip-hierarchy frames distance",
      [[I.DISTANCE, 55, "success", "Cannot hold the wrist against the thumb break"],
       [`${N}.wrist-controlled`, 20, "stuffed", "Re-grips the wrist before you step away"],
       [`${N}.arm-dragged`, 25, "countered", "Drags while you strip and you stumble forward"]])
    .o("counter-collar", "Counter with your own collar tie", "grip", ["Your free hand can reach the neck", "Your head is above theirs"],
      "Take the neck tie while they are busy with the wrist: you turn the wrist fight into a mutual collar tie that you control.",
      "Lets go of the defence of the trapped arm: if they drag, the free hand is already committed.",
      ["Slide the free hand to the back of their neck.", "Elbow tight, pull their head toward yours.", "Keep the trapped wrist tight to your ribs so they cannot drag it."],
      "grip-hierarchy head-position inside-space",
      [[`${C}.mutual`, 45, "success", "Has to let go of the wrist to defend the neck"],
       [`${N}.arm-dragged`, 30, "countered", "Drags the arm across before your hand arrives"],
       [I.FH_CAUGHT, 25, "countered", "Snaps your head down and cuts your arm off"]])
    .o("post-and-step", "Step to the outside of the drag", "transition", ["You can move your lead foot to the outside"],
      "Meeting the drag by stepping with it keeps your hips pointed at theirs, so they have nothing to turn behind.",
      "Stepping too late places you in the middle of the drag.",
      ["Feel the pull start.", "Step your lead foot forward and outside as the arm crosses.", "Rotate your chest back to face them."],
      "angle posture-base distance",
      [[`${N}.beside-them`, 40, "success", "Pulls into an angle and you face them from the side"],
       [I.DISTANCE, 30, "success", "Releases and re-squares"],
       [`${N}.arm-dragged`, 30, "countered", "Pulls harder than you stepped"]])
    .b("pull-guard", "Pull guard right now", "low-percentage", "A seated pull without clearing the wrist means they can still pummel the arm into a bad position as you sit.", "Strip the wrist then sit.")
    .b("lean-back", "Lean away from the drag with straight arms", "dangerous", "Leaning back over your hips pre-loads the arm drag: they turn your own momentum into a spin behind you.", "Keep your weight on the lead foot and shorten your stance.")
    .t("arm-drag", "They arm-drag and spin behind", 45, I.BACK_ON, "Their trapped-wrist pull comes with a step to the outside of your lead foot", ["strip-wrist", "post-and-step"])
    .t("snap", "They snap your head down", 30, I.FH_CAUGHT, "The wrist pull gets hard and their free hand rises to your head", ["strip-wrist", "counter-collar"])
    .t("shoot", "They drop for a shot under your arm", 25, `${N}.shot-incoming`, "Their head dips below your elbow", ["post-and-step"]);

  // =====================================================================================================
  r.sit(`${N}.shot-incoming`, "stand.neutral", "They shoot a level change", "them", 2,
    "Their hips have dropped and the back knee is on its way down: a single or double leg is coming. You are still on your feet with the hips under you; your hands are the only thing that decides whether they get an inside position.",
    ["hands up at head height"], ["level change, hands reaching for the knees"],
    "Hips back and hands on the head or shoulders before their head gets inside.", "posture-base head-position distance")
    .o("sprawl", "Sprawl and drive their head down", "escape", ["Their hands have not yet wrapped your knees", "Your hips can go back"],
      "Throwing the legs back and the chest on their shoulders kills the shot. If you keep the pressure on the head you can step behind.",
      "A late sprawl with your hips high leaves a leg in their hands and turns the exchange into a single-leg finish for them.",
      ["Throw both legs back as one and drop the hips onto their upper back.", "Press down on the back of the head and shoulders with both hands.", "Walk the hips around to get beside them."],
      "posture-base head-position weight-distribution",
      [[I.FH_SPRAWLED, 55, "success", "Cannot finish and drops to their knees under your chest"],
       [`${SL}.they-shot`, 20, "countered", "Catches a leg before the sprawl lands and continues to a single leg"],
       [I.DISTANCE, 25, "partial", "Backs out of the shot and resets"]], { g: "t.sprawl-snap" })
    .o("whizzer-hop", "Whizzer and hop away", "escape", ["They have grabbed a leg but are still high"],
      "Overhooking their arm and hopping the grabbed leg back keeps your weight on the hip and breaks their leg lift.",
      "If your head is lower than theirs the whizzer fails and your hop becomes a turn into a trip.",
      ["Hook the arm on the leg side over their shoulder (a whizzer) and clamp it.", "Hop the free leg back away from the pull.", "Drive their head to the outside."],
      "frames posture-base head-position",
      [[`${SL}.they-shot`, 15, "stuffed", "Pulls the leg through and keeps the single"],
       [I.DISTANCE, 35, "success", "Loses grip on the leg and resets"],
       [`${U}.whizzered`, 25, "partial", "Stays tight, you end in an underhook battle"],
       [I.SIDE_B_FLAT, 25, "countered", "Trips you backwards and settles across your chest"]])
    .o("front-headlock-snap", "Underhook-and-snap the head", "off-balance", ["Their head is below your chest", "You are still on your feet"],
      "If they penetrate high, a hard snap on the neck turns the shot into a front headlock for you.",
      "A snap without hips back lets them tighten the grip around the knees and lift.",
      ["Slap one hand on the back of the head and drive down.", "Throw the hips back, keep the other hand on the shoulder.", "Circle to the side of the head."],
      "head-position kuzushi posture-base",
      [[I.FH_SNAPPED, 45, "success", "Is pressed down and the shot dies"],
       [`${SL}.they-shot`, 30, "countered", "Lifts through the snap and finishes the single"],
       [I.DISTANCE, 25, "partial", "Backs out of the shot"]])
    .o("step-back-circle", "Step back and circle out", "wait", ["You can retreat at least one step"],
      "Giving a step back removes the distance they need and often lets you stand on top of the failed shot.",
      "If you only retreat in a line they follow and shoot again; circle.",
      ["Take a small hopping step back with both feet.", "Square the stance again and keep hands high.", "Look for a snap if they lunge past."],
      "distance posture-base angle",
      [[I.DISTANCE, 60, "success", "Misses the shot and returns to the neutral stance"],
       [`${SL}.they-shot`, 25, "countered", "Follows and gets the leg anyway"],
       [I.FH_CAUGHT, 15, "countered", "Gets your head down with the chase"]])
    .b("pull-guard-late", "Pull guard as the shot lands", "dangerous", "A late sit into a shot hands them the leg dive and the pass, plus a front headlock if your head is down.", "Sprawl first; pull guard from stand-up only before the shot.")
    .b("knee-reap", "Fall into a reap or leg entanglement", "illegal", "Reaping the knee to counter a shot is a foul for IBJJF white belts (row 19) and wrecks the knee of a partner who is shooting.", "Sprawl or whizzer.", { legal: "XLL" })
    .t("single", "They finish the single leg", 40, `${SL}.they-shot`, "One arm wraps the knee and the head lands inside your hip", ["sprawl", "whizzer-hop"])
    .t("double", "They finish the double leg", 35, I.SIDE_B_FLAT, "Both arms slide behind your knees, their head on the outside of your hip", ["sprawl", "front-headlock-snap"])
    .t("high-crotch", "They switch to a high single", 25, `${SL}.they-shot`, "Their head stays inside your hip and their hand slides up the inside of your thigh", ["sprawl", "whizzer-hop"]);

  // =====================================================================================================
  r.sit(`${N}.arm-dragged`, "stand.neutral", "You are being arm-dragged", "them", 2,
    "Your lead arm has crossed your own body and their foot is stepping to the outside of yours. Your hips are still square to where they were, they are not: you are about to be spun behind if you keep walking.",
    ["lead arm dragged across"], ["two-hand drag, outside foot stepping"],
    "Square your hips to them again before the second foot lands.", "angle posture-base hip-mobility")
    .o("spin-and-face", "Spin back to face them", "escape", ["Your lead foot is not crossed over the back foot"],
      "Pivoting on the lead foot and swinging the trailing leg around squares you back up before they get behind.",
      "If your feet cross you fall into the body-lock.",
      ["Plant the lead toes.", "Swing the back leg around to the new angle.", "Hip into them and replace the underhook."],
      "angle hip-mobility inside-space",
      [[`${U}.over-under`, 30, "success", "Turns with you and you each take a tie"],
       [I.DISTANCE, 30, "success", "Releases the arm"],
       [I.BACK_ON, 25, "countered", "Reaches your waist before you finish the pivot"],
       [`${BL}.they-rear-standing`, 15, "countered", "Stays connected and locks hands behind your hips"]])
    .o("pummel-through", "Pull the arm out and pummel an underhook", "grip", ["Their grip is on your wrist, not your forearm"],
      "Strip the grip and slide the freed arm under theirs: you own the inside position again.",
      "Pulling the arm up without hips lets them lock the body and you are dragged anyway.",
      ["Rotate the trapped hand thumb-up and break the grip.", "Slide the arm under their near armpit.", "Step in so your head is on the underhook side."],
      "underhook inside-space grip-hierarchy",
      [[`${U}.over-under`, 35, "success", "Loses the grip and ties up chest to chest"],
       [`${N}.wrist-controlled`, 25, "stuffed", "Re-grips the wrist"],
       [I.BACK_ON, 25, "countered", "Already behind you, completes the seatbelt"],
       [I.FH_CAUGHT, 15, "countered", "Snaps the head as you rotate"]])
    .o("sit-pull", "Sit to guard to stop the back take", "retention", ["You are not yet behind-locked", "Their hips are not driving into you"],
      "If you cannot square up, sitting to an open guard (feet up) is better than being taken from behind.",
      "They may already be at your hip, so the sit becomes a fast pass.",
      ["Drop your hips to the mat on the side facing them.", "Bring both feet up to their hips.", "Keep hands in front of the neck."],
      "frames distance hip-mobility",
      [[I.OPEN_B, 40, "success", "Cannot follow and ends up standing at your feet"],
       [I.HALF_FLAT, 20, "partial", "Falls onto you and flattens you"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps through the guard immediately"],
       [I.BACK_ON, 20, "countered", "Reaches your back as you drop"]])
    .b("turn-away", "Turn your back and walk away", "dangerous", "Turning from an arm drag gives your back to a seatbelt: that is exactly the position they want.", "Pivot toward them, never away.")
    .b("grab-leg", "Dive on their leg as they pass", "low-percentage", "They are on the outside with a free hand: you hand them the front headlock or a clean back take.", "Square up first and then shoot.")
    .t("back", "They spin to the back and lock a seatbelt", 45, I.BACK_ON, "Their hips cut past your lead hip and the outside hand slides to your far ribs", ["spin-and-face", "sit-pull"])
    .t("bodylock", "They lock behind your hips standing", 30, `${BL}.they-rear-standing`, "Their arms circle your waist from behind", ["spin-and-face", "pummel-through"])
    .t("snap", "They snap you into a front headlock", 25, I.FH_CAUGHT, "Their free hand moves to the back of your head", ["pummel-through"]);

  // =====================================================================================================
  r.sit(`${N}.beside-them`, "stand.neutral", "At their side, they are still square", "contested", 1,
    "You are at their hip, outside their lead leg, with one hand controlling the arm or head. They have not turned their hips yet; both of you are looking to attach first. A bodylock from the side or a go-behind is available, but so is their spin into you.",
    ["arm or head control", "outside foot forward"], ["still square, will turn"],
    "Attach to their hips before they square up: bodylock, seatbelt or snap.", "angle back-line inside-space")
    .o("go-behind", "Step behind and lock a seatbelt", "back-take", ["Your outside foot is past their lead foot", "Their hips have not turned"],
      "Taking the back standing gives you the first and best position: pull them down into the seatbelt and then the hooks.",
      "If your hips are not tight you can be spun into and snapped.",
      ["Step the inside foot behind their near heel.", "Sink the outside arm over their shoulder and the inside arm under their armpit.", "Pull your chest to their back."],
      "back-line angle position-first",
      [[`${BL}.rear-standing`, 40, "success", "Turns away from you and you lock around the waist from behind"],
       [I.SEATBELT, 15, "success", "Falls to the mat in the seatbelt as you pull"],
       [`${N}.beside-them`, 25, "stuffed", "Pivots in so they are still square"],
       [`${U}.they-underhook`, 20, "countered", "Steps into your arm and swims an underhook"]], { g: "t.fh-go-behind" })
    .o("bodylock-side", "Close a bodylock from the side", "grip", ["Your hips are adjacent to theirs", "Your head is on their ribs"],
      "A bodylock from the side kills their ability to square and sets up a trip or a rear-standing control.",
      "Locking the hands loosely with the head up allows their elbow to your jaw and a whizzer.",
      ["Slide the inside arm around their waist and lock the hands low behind the ribs.", "Press the head to their ribs.", "Hips tight to the hip."],
      "pressure inside-space posture-base",
      [[`${BL}.front-locked`, 35, "success", "Is turned square into your lock"],
       [`${BL}.rear-standing`, 20, "success", "Turns away from the lock"],
       [`${U}.whizzered`, 25, "partial", "Whizzers and fights the lock"],
       [I.DISTANCE, 20, "stuffed", "Steps out before the hands lock"]], { g: "t.underhook-to-bodylock" })
    .o("snap-from-side", "Snap the head down from the side", "off-balance", ["You still control a wrist or the head"],
      "The snap is easier from the side: you can sit your hips back and the front headlock is on the side you want.",
      "Letting go of the arm control lets them post a hand and fight upright.",
      ["Pull the arm and slap the head down.", "Step back, hips away.", "Circle to the head side."],
      "head-position kuzushi angle",
      [[I.FH_SNAPPED, 45, "success", "Folds under the pull"],
       [I.DISTANCE, 30, "stuffed", "Posts and resets"],
       [`${U}.they-underhook`, 25, "countered", "Ducks into an underhook"]])
    .b("pull-over", "Reach over the far shoulder and pull straight back", "low-percentage", "Pulling back without hips behind theirs lets them walk their feet and counter, ending in a mutual clinch you lose.", "Control the hips first.")
    .t("spin", "They spin and tie you up", 40, `${U}.over-under`, "Their back foot swings to square and the inside arm reaches your armpit", ["go-behind", "bodylock-side"])
    .t("shoot", "They shoot at your outside leg", 25, `${N}.shot-incoming`, "Their level drops while you are focused on their hips", ["snap-from-side", "bodylock-side"]);

  // =====================================================================================================
  // COLLAR TIE
  r.sit(`${C}.you-tie`, "stand.collar-tie", "You hold the collar tie + wrist tie", "you", 0,
    "Your hand is behind their neck, elbow tight, other hand on their wrist or biceps. Their head is level with yours or slightly lower; their free hand is probably pushing on your biceps or hip. This is the strongest standing launch point for a small player.",
    ["right-hand collar tie (neck)", "left-hand wrist or biceps tie"], ["their posture is up, free hand on your arm"],
    "Choose by their reaction: head comes down, snap or pull guard; they push, step or reap.", "head-position grip-hierarchy kuzushi")
    .o("snap-down", "Snap-down to front headlock", "off-balance", ["Their head is at or below your chin height", "Your tie is behind the neck, not on top"],
      "A snap-down bends the spine without needing leverage: it is the main route from a tie to a front headlock, where you have the guillotine, the go-behind and the turtle.",
      "If they step their feet forward with the snap you can be underhooked and put in an over-under.",
      ["Pull the wrist across and slap the collar tie straight down.", "Step your hips back and off to the side.", "Lock the arm around the head as it comes down."],
      "head-position kuzushi posture-base",
      [[I.FH_SNAPPED, 45, "success", "Cannot hold posture against the pull"],
       [`${C}.they-posture`, 25, "partial", "Stiffens the neck and pushes back into you"],
       [`${U}.they-underhook`, 15, "countered", "Ducks under the tie and takes the underhook"],
       [I.DISTANCE, 15, "stuffed", "Pulls out of the tie and escapes the angle"]], { g: "t.collar-tie-snapdown" })
    .o("ko-uchi", "Ko-uchi-gari (small inner reap)", "throw", ["Their weight is on the heel of the reaped leg", "You have the wrist plus the collar tie"],
      "A fast inside reap while you drive the chest back through the tie; works when they are stiff-legged and pushing forward.",
      "Fails if their weight is on the front of the foot; you end under them with your balance gone.",
      ["Push the collar tie back and pull the wrist across to load their heel.", "Hook the inside of their heel with your toes and sweep.", "Keep driving the chest through to the mat and follow to side control."],
      "kuzushi angle posture-base",
      [[I.SIDE_T, 25, "success", "Falls to the rear corner over the reap"],
       [`${C}.you-tie`, 30, "stuffed", "Stays on their foot, the reap bounces off"],
       [`${U}.they-underhook`, 20, "countered", "Steps through and takes the underhook"],
       [I.SIDE_B_FLAT, 25, "countered", "Counters by stepping over and taking you down"]], { g: "t.ko-uchi-gari" })
    .o("o-soto", "O-soto-gari (large outer reap)", "throw", ["Their weight is on the heel of the near leg you are about to reap", "You can step beside their near foot"],
      "Drive the head and collar tie back while pulling the wrist across to put their weight on the heel, then reap the whole leg: the body falls flat, usually into kesa gatame.",
      "A reaped leg that does not come off the floor leaves you standing on one leg with your back to them.",
      ["Step your inside foot beside their near foot and point your toes in the throw direction.", "Push the neck tie back and pull the wrist across.", "Swing the far leg through their calf and chop the leg backwards."],
      "kuzushi angle posture-base",
      [[I.KESA_T, 22, "success", "Falls backwards over the reap and you land in scarf hold"],
       [I.SIDE_T, 8, "success", "Falls flat and rolls into side control"],
       [`${C}.you-tie`, 25, "stuffed", "Steps the leg out of the way"],
       [I.SIDE_B_FLAT, 20, "countered", "Slides the leg back and counter-takes you"],
       [`${U}.they-underhook`, 25, "countered", "Steps in under the reap and ties the underhook"]], { g: "t.o-soto-gari" })
    .o("uchi-mata", "Uchi-mata (inner thigh)", "throw", ["Their weight is on their toes after a pull", "Your hips can get in front of theirs"],
      "Pull them forward onto their toes, step your hips in and sweep the inside thigh: the best high-reward throw for a flexible, smaller player.",
      "A half-entry leaves you bent over with their weight on your back and a front headlock on you.",
      ["Pull the collar tie down and the wrist across so their weight comes forward.", "Step in with your hips below theirs.", "Lift the inside of the thigh with the back of your leg while turning your chest."],
      "kuzushi angle posture-base",
      [[I.SIDE_T, 18, "success", "Is thrown across your hip and lands on their back"],
       [`${C}.you-tie`, 22, "stuffed", "Keeps their hips back so the throw stalls"],
       [I.FH_CAUGHT, 25, "countered", "Snaps your head while you bend over mid-entry"],
       [I.SIDE_B_FLAT, 20, "countered", "Counters by hopping or landing on top of you"],
       [`${BL}.they-rear-standing`, 15, "countered", "Reads the hip entry and locks behind your hips"]], { g: "t.uchi-mata" })
    .o("de-ashi", "De-ashi-harai (forward foot sweep)", "throw", ["They are stepping forward or sideways", "Your tie pulls in their stepping direction"],
      "A sweep to the foot just before it takes weight: it is timing, so it is a safe attack even against heavier players.",
      "If you sweep too late you hit a planted foot and lose balance.",
      ["Wait for the step: the heel is rising and the weight is about to land.", "Pull the tie in the direction the foot travels.", "Sweep the ankle with the sole of your foot."],
      "kuzushi distance angle",
      [[I.SIDE_T, 20, "success", "Is swept at the moment the weight lands"],
       [`${C}.stepping`, 25, "partial", "Hops the foot, off balance but upright"],
       [`${C}.you-tie`, 35, "stuffed", "Plants the foot before the sweep lands"],
       [`${U}.they-underhook`, 20, "countered", "Steps in under the tie"]], { g: "t.de-ashi-harai" })
    .o("pull-closed", "Pull closed guard", "retention", ["Their head is below your chest or their posture is broken", "You can sit without them stepping back"],
      "With the collar tie already on the head, pulling closed guard bends them over and gives you posture control from the start.",
      "If they stay upright with a stiff arm you land in closed guard but cannot break posture.",
      ["Hold the neck tie and the wrist; step your back foot across.", "Sit to your hip on the near side and pull the head with you.", "Cross the ankles as they fall into range."],
      "head-position distance posture-base",
      [[I.CLOSED_BROKEN, 40, "success", "Is pulled forward as you sit"],
       [I.CLOSED_THEY_POSTURED, 35, "partial", "Stays tall with a stiff arm"],
       [I.OPEN_B, 15, "stuffed", "Steps back out of reach before you cross the ankles"],
       [I.SIDE_B_FLAT, 10, "countered", "Steps through before the legs lock"]], { g: "t.pull-closed-guard" })
    .o("pummel", "Pummel to the underhook", "transition", ["Your head is on the inside of their shoulder"],
      "Swimming the wrist-tie arm under theirs wins the underhook and with it the inside position.",
      "If your head is outside you will not get the underhook but a headlock on yourself.",
      ["Pull the wrist down and swim the same arm under their armpit.", "Head on the underhook side, hips close.", "Drive up into their chest."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 45, "success", "Tries to defend and ties the overhook"],
       [`${U}.double`, 10, "success", "Cannot hold both sides"],
       [`${C}.mutual`, 25, "stuffed", "Re-establishes a collar tie of their own"],
       [`${U}.they-underhook`, 20, "countered", "Wins the pummel and takes the underhook first"]], { g: "t.pummel-underhook" })
    .b("slam", "Pick them up and slam", "illegal", "A slam is illegal in IBJJF, ADCC Opens and sub-only beginner rules; at 145 lb you cannot do it safely anyway.", "Throw with kuzushi, land beside them.", { legal: "XXX" })
    .b("push-pull-both", "Pull the head down with both arms and release your hips", "dangerous", "Hanging on the neck with your weight over their shoulders invites a bodylock or a guillotine and breaks your own base.", "Keep your hips back and your elbows tight.")
    .b("heel-hook-from-tie", "Fall into a leg entanglement from the tie", "illegal", "Falling into a reap, kneebar or heel hook out of a standing tie is illegal for IBJJF white belts and open-mat beginner rules (see rules tables).", "Use throws or pull to a legal guard.", { legal: "XLX" })
    .t("posture", "They stand up and strip the tie", 25, `${C}.mutual`, "Their back straightens and their forearm slides under your elbow", ["snap-down", "pummel"])
    .t("underhook", "They duck under the tie", 15, `${U}.they-underhook`, "Their level drops and their hand reaches for your armpit", ["pummel", "snap-down"]);

  // =====================================================================================================
  r.sit(`${C}.they-posture`, "stand.collar-tie", "You tie, they hold posture", "contested", 1,
    "You still hold the neck tie but they have stiffened the neck, are pushing a straight arm on your biceps or chest, and are walking their feet back. A snap now is pulling against their whole body.",
    ["collar tie on stiff neck", "wrist tie"], ["straight arm on your biceps"],
    "Use their push: turn it into a foot sweep, arm drag or underhook, not a harder pull.", "kuzushi distance angle")
    .o("push-pull", "Release the pull, go with the push (de-ashi / o-soto)", "throw", ["Their push is forward into you", "Your tie is still attached"],
      "Pulling a stiff opponent fails; reversing the pull when they push uses their momentum.",
      "If you release the tie they can snap you.",
      ["Give a half-step back to invite the push.", "As the weight shifts onto the foot you want, sweep it.", "Keep the tie and pull the head down as they fall."],
      "kuzushi distance angle",
      [[I.SIDE_T, 20, "success", "Steps into the push and is swept"],
       [`${C}.stepping`, 30, "partial", "Hops and rebalances"],
       [`${C}.you-tie`, 30, "stuffed", "Keeps their base and steps back"],
       [I.FH_CAUGHT, 20, "countered", "Snaps your head as you give ground"]], { g: "t.de-ashi-harai" })
    .o("arm-drag-from-tie", "Arm drag from the tie", "back-take", ["Their pushing arm is stiff and straight"],
      "A stiff arm is the best arm to drag: the harder they push, the faster it crosses.",
      "A drag without the step leaves you in front of their free hand.",
      ["Switch the wrist tie to a two-hand grip on their pushing arm.", "Pull it across your body and step outside.", "Pivot to their back."],
      "angle back-line grip-hierarchy",
      [[I.SEATBELT, 25, "success", "Cannot react, you are behind"],
       [`${N}.beside-them`, 35, "partial", "Turns with it and you stand at their hip"],
       [`${N}.wrist-controlled`, 20, "countered", "Pulls the arm out and ties yours"],
       [I.FH_CAUGHT, 20, "countered", "Slaps down on your head as you step"]], { g: "t.collar-armdrag-back" })
    .o("pull-guard-from-stiff", "Pull closed guard", "retention", ["Your tie hand can stay on the neck"],
      "Against a stiff-arm defender, guard pull is a clean exit; you can break the posture from guard.",
      "They get to keep their posture and you start from a defensive guard.",
      ["Release the push-pull and sit to the side of the stiff arm.", "Get the legs around their waist.", "Cross the ankles."],
      "distance posture-base frames",
      [[I.CLOSED_THEY_POSTURED, 55, "partial", "Stays tall as you sit"],
       [I.CLOSED_BROKEN, 10, "success", "Gets dragged forward"],
       [I.OPEN_B, 20, "stuffed", "Steps out before the wrap"],
       [I.SIDE_B_FLAT, 15, "countered", "Steps through as you sit"]], { g: "t.pull-closed-guard" })
    .o("underhook-swim", "Swim the underhook under the stiff arm", "transition", ["Their elbow is straight, not bent"],
      "A locked arm cannot defend the armpit: slide under it and you take the inside tie.",
      "A half-swim leaves your arm trapped inside theirs.",
      ["Reach under the stiff arm with the wrist-tie hand.", "Step in, head to the underhook side.", "Hip into them."],
      "underhook inside-space angle",
      [[`${U}.over-under`, 45, "success", "Cannot stop the swim"],
       [`${U}.they-underhook`, 25, "countered", "Lowers and takes the underhook first"],
       [`${C}.mutual`, 30, "stuffed", "Resets the tie"]], { g: "t.pummel-underhook" })
    .b("harder-snap", "Yank harder on the neck", "low-percentage", "Pulling a braced neck with arms alone loses to their greater mass and exposes you to their counter-snap.", "Change direction: take the push or drag the arm.")
    .t("push", "They shove you off the tie", 40, I.DISTANCE, "Their straight arm shoots out against your chest", ["push-pull", "pull-guard-from-stiff"]);

  // =====================================================================================================
  r.sit(`${C}.they-tie`, "stand.collar-tie", "They hold the collar tie on you", "them", 2,
    "Their hand is behind your neck with elbow tight, the other hand on your wrist or biceps, and your head is being pulled below theirs. You are leaning forward and your hips are drifting back: a snap-down, a throw or a guard pull on you can come next.",
    ["your hands on their forearms"], ["collar tie behind your neck", "wrist or biceps tie"],
    "Get your head level or break the tie before the snap lands: posture up and pummel under.", "head-position posture-base grip-hierarchy")
    .o("posture-up", "Posture up and strip the tie", "frame", ["Your free hand can cup their elbow"],
      "Pressing up through your legs and driving your free hand into their elbow bends their arm and lifts your head back to level.",
      "Posture too slow leaves your chin above your chest and the snap-down finishes.",
      ["Stand tall through the legs, chest forward.", "Cup their elbow with your free hand and push it across their face.", "Bring your head up and out of the tie."],
      "head-position posture-base frames",
      [[I.DISTANCE, 35, "success", "Loses the tie and resets"],
       [`${C}.mutual`, 35, "partial", "Matches with your own collar tie"],
       [I.FH_CAUGHT, 30, "countered", "Pulls harder and snaps"]])
    .o("pummel-under", "Pummel to the underhook", "transition", ["Your head is above their shoulder line", "Your arm is not trapped"],
      "The underhook turns their pulling arm into a liability: you win the inside position and the clinch.",
      "If you are slow they trap your arm and snap.",
      ["Swim the near arm under their tying arm.", "Head to the underhook side, chest to chest.", "Hips back under yourself."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 40, "success", "Tries to reset and you win the underhook"],
       [`${U}.they-underhook`, 15, "stuffed", "Ties you with both hands"],
       [`${C}.they-tie`, 25, "stuffed", "Tightens the tie"],
       [I.FH_CAUGHT, 20, "countered", "Snaps as your arm swims"]], { g: "t.pummel-underhook" })
    .o("counter-collar", "Counter with your own collar tie", "grip", ["Your free hand reaches their neck", "Their head is within reach"],
      "A mutual collar tie makes the snap impossible; it turns into a clinch fight you can win with feet and hips.",
      "Your head is still lower, so they win the fight if you do nothing else.",
      ["Reach to the back of the neck with the hand on the same side.", "Elbow tight, pull your own head up.", "Turn your hips off their centre."],
      "grip-hierarchy head-position inside-space",
      [[`${C}.mutual`, 50, "success", "Cannot stop your tie"],
       [`${C}.they-tie`, 25, "stuffed", "Slaps your hand away"],
       [I.FH_CAUGHT, 25, "countered", "Snaps through your reach"]])
    .o("sit-through", "Sit to guard through the tie", "retention", ["Their snap is imminent", "Your hands are free to frame"],
      "If you cannot posture, sitting out of the tie to open guard avoids the front headlock.",
      "Sitting with your head still held gives a guillotine or a headlock as you fall.",
      ["Plant a hand and sit to the hip.", "Feet on their hips.", "Clear the head with your free hand."],
      "frames distance hip-mobility",
      [[I.OPEN_B, 35, "success", "Lets go as you sit"],
       [I.FH_CAUGHT, 30, "countered", "Keeps the neck wrap as you sit"],
       [I.SIDE_B_FLAT, 20, "countered", "Steps through quickly"],
       [I.HALF_FLAT, 15, "countered", "Falls on you before the guard is built"]])
    .b("strong-pull", "Pull your head out straight back", "low-percentage", "Straight-back resistance against a two-point tie pulls you further forward and into the snap.", "Cup the elbow or sit.")
    .b("throw-while-held", "Attempt a hip throw with your head tied down", "dangerous", "With your head below theirs you cannot turn in under their hips: you end bent over, and a guillotine or snap finish is likely.", "Posture up first.")
    .t("snap", "They snap you into a front headlock", 40, I.FH_CAUGHT, "The pull on your neck becomes a sharp downward jerk", ["posture-up", "counter-collar"])
    .t("throw", "They throw you with a hip or reap", 30, I.SIDE_B_FLAT, "Their feet cross the line and their hips turn in", ["posture-up", "pummel-under"])
    .t("guard-pull", "They pull guard on you", 10, I.CLOSED_TOP, "Their weight sags and one foot steps across", ["posture-up"]);

  // =====================================================================================================
  r.sit(`${C}.mutual`, "stand.collar-tie", "Mutual collar ties", "contested", 1,
    "You and the opponent each hold the other's neck with a wrist or biceps tie. Heads are close and elbows high; whoever drops the head or steps first loses. Footwork and elbow position decide this.",
    ["collar tie on their neck", "wrist or biceps tie"], ["collar tie on your neck", "wrist tie"],
    "Break the symmetry with footwork: change the angle, not the strength.", "head-position angle posture-base")
    .o("elbow-clear", "Clear their tie with the elbow and snap", "off-balance", ["Your elbow is inside theirs"],
      "A quick elbow clear and snap exploits the half second where their tie is open.",
      "A slow clear leaves both heads tied again.",
      ["Push their elbow across their face with your free hand.", "Snap the head as the tie releases.", "Step back and to the side."],
      "head-position frames kuzushi",
      [[I.FH_SNAPPED, 35, "success", "Loses the tie and folds"],
       [`${C}.mutual`, 35, "stuffed", "Holds the clinch"],
       [I.FH_CAUGHT, 30, "countered", "Snaps you first"]])
    .o("step-around", "Step around and change the angle", "transition", ["You can move your lead foot outside"],
      "Circling to the outside of their lead foot gives you the hip angle for a foot sweep, drag or go-behind.",
      "Stepping without keeping your head up lets them snap you.",
      ["Step the lead foot outside theirs.", "Pull their head slightly past your hip.", "Sweep, drag or turn behind."],
      "angle distance back-line",
      [[`${N}.beside-them`, 40, "success", "Cannot match the step"],
       [`${C}.mutual`, 30, "stuffed", "Mirrors the step"],
       [I.FH_CAUGHT, 15, "countered", "Snaps as you step"],
       [`${U}.they-underhook`, 15, "countered", "Ducks under the tie"]])
    .o("pummel-win", "Pummel to the underhook", "transition", ["Your head is not outside their shoulder"],
      "A fast pummel when they pull gives you the inside position and the first bodylock.",
      "Slow and shallow gives them the underhook.",
      ["Swim the elbow under theirs.", "Head tight to the shoulder.", "Hips in."],
      "underhook inside-space head-position",
      [[`${U}.over-under`, 40, "success", "Matches with the overhook"],
       [`${U}.they-underhook`, 25, "countered", "Wins the pummel"],
       [`${C}.mutual`, 35, "stuffed", "Keeps the clinch"]], { g: "t.pummel-underhook" })
    .o("pull-guard-mutual", "Pull closed guard", "retention", ["You cannot win the clinch"],
      "Pulling from a mutual tie is a clean exit that lands you in a position you know.",
      "Their collar tie follows you down and attacks the guillotine as you pull.",
      ["Release the tie hand to the biceps.", "Sit to the hip, cross the ankles.", "Break posture."],
      "distance frames posture-base",
      [[I.CLOSED_THEY_POSTURED, 45, "partial", "Follows with posture up"],
       [I.CLOSED_BROKEN, 20, "success", "Follows with the head low"],
       [I.FH_CAUGHT, 20, "countered", "Snaps your head as you sit"],
       [I.SIDE_B_FLAT, 15, "countered", "Steps through"]], { g: "t.pull-closed-guard" })
    .b("lock-hands", "Lock your hands behind the head with the weight forward", "dangerous", "Leaning on a locked clinch offers them a duck-under or a trip, and a neck crank is both illegal and not a defence.", "Keep the elbow tight and your hips back.")
    .t("snap", "They snap you", 30, I.FH_CAUGHT, "A short arm jerk on your neck", ["elbow-clear", "step-around"])
    .t("throw", "They hit a reap or hip throw", 25, I.SIDE_B_FLAT, "Their back foot steps in across yours", ["step-around", "pummel-win"]);

  // =====================================================================================================
  r.sit(`${C}.stepping`, "stand.collar-tie", "They are stepping: sweep window", "you", 0,
    "You keep a collar tie and wrist tie while they walk or shuffle. Each step has an instant where the heel lifts and the weight has not landed: that is the only moment to sweep. Their stance is wide enough to stay upright but not wide enough to stop a foot sweep.",
    ["collar tie", "wrist tie"], ["stepping, hands on your tie"],
    "Pick the foot at the moment before it lands: pull in the direction of the step.", "kuzushi distance angle")
    .o("de-ashi", "De-ashi-harai on the stepping foot", "throw", ["The front foot is in the air or just landing", "Your pull follows the step"],
      "Time the sweep to the foot just before it takes weight: tiny force, big effect.",
      "A step late and the foot is planted: you lose balance.",
      ["Watch the foot, not the head.", "Pull the tie and wrist the way the step goes.", "Sweep with the sole of the foot at the ankle."],
      "kuzushi distance angle",
      [[I.SIDE_T, 30, "success", "Is swept as the weight lands on the foot"],
       [`${C}.you-tie`, 35, "stuffed", "Steps out of the sweep"],
       [I.SIDE_B_FLAT, 20, "countered", "Reads it and hip-tosses you"],
       [`${U}.they-underhook`, 15, "countered", "Steps in with the underhook"]], { g: "t.de-ashi-harai" })
    .o("okuri", "Okuri-ashi-harai", "throw", ["They are moving laterally"],
      "Sweep both feet as they shuffle sideways: the foot sweep works both ways, so it keeps them guessing.",
      "A slow sweep stops them.",
      ["Pull toward the step direction.", "Sweep the ankles with the foot.", "Stay on top as they fall."],
      "kuzushi distance angle",
      [[I.SIDE_T, 25, "success", "Cannot keep both feet under"],
       [`${C}.you-tie`, 40, "stuffed", "Steps wide"],
       [I.FH_CAUGHT, 20, "countered", "Snaps you as you stop pulling"],
       [`${C}.mutual`, 15, "partial", "Matches with a neck tie"]], { g: "t.okuri-ashi-harai" })
    .o("uchi-mata-step", "Uchi-mata on the open stance", "throw", ["Their stance is wide, weight on the toes"],
      "A wide step puts the thigh in range; step in and sweep as they land.",
      "A shallow entry gets you snapped.",
      ["Pull the head down and in.", "Step your hip under theirs.", "Sweep the inside thigh."],
      "kuzushi angle posture-base",
      [[I.SIDE_T, 20, "success", "Is lifted over the thigh"],
       [`${C}.you-tie`, 25, "stuffed", "Hops out"],
       [I.SIDE_B_FLAT, 30, "countered", "Counters by stepping over and falling on you"],
       [I.FH_CAUGHT, 25, "countered", "Snaps the head as you bend"]], { g: "t.uchi-mata" })
    .b("sweep-planted", "Sweep a planted foot with your arms pulling backwards", "low-percentage", "Without the lift on the step the sweep hits a firmly weighted foot and you fall forward into their snap.", "Wait for the next step.")
    .b("reap-knee-inside", "Reap the knee from the inside", "illegal", "Knee reaping is illegal for IBJJF white belts (row 19) and injures knees.", "Use foot sweeps at the ankle.", { legal: "XLL" });
}
