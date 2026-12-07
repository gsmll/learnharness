import { B, LEG, O, S, T, TERM, X } from "./dsl.ts";

// ======================================================================================================
// HEADQUARTERS
// ======================================================================================================
S("pass.hq.top.entered", "pass.hq.top", "Headquarters: knee between the legs", "you", 0,
  "You are on your knees with one knee inside their legs and the other foot posted wide behind you. Your near hand holds their ankle or shin, your head is above their hip line and their feet are on your hips or thighs. Their knees are still between you and side control.",
  "Control the knee line and choose the pass by where their legs are light: knee slice, leg drag, over-under, or toreando.",
  "knee-line posture-base distance inside-space", ["knee inside their legs | back foot posted | ankle or shin grip", "feet on your hips | knees framing | hands on your wrists"]);
O("pass.hq.top.entered", "knee-slice", "Knee slice through", "pass",
  "HQ is the launch point for the knee slice: your knee is already inside their knee line, so cut it across the near thigh.",
  "Grip their far hip or underhook the far arm | Pin their near knee with your shin | Cut the knee across their thigh and drop your hip | Crossface and settle",
  "If they get an underhook or turn their hips, the slice stalls in half guard.",
  "their near leg flat | your knee inside | head above their hip",
  "knee-line pressure posture-base",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot turn their knee back in"], ["halfg.top.crossface-underhook", 2, "p", "They catch half guard but you keep the crossface"], ["halfg.top.underhooked", 2, "x", "Underhooks as the knee comes across"]],
  { g: "t.hq-kneeslice" });
O("pass.hq.top.entered", "leg-drag", "Leg drag", "pass",
  "When their near leg is light, dragging the ankle across your hip turns their hips away and removes the frames.",
  "Grip the ankle and the knee or hip | Pull the ankle across your body toward the far hip | Pin the thigh to your hip | Circle to their side",
  "If the drag is slow they turn their hips back in and recover the guard.",
  "their near leg light | ankle within reach",
  "knee-line angle pressure",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot turn their hips back square"], ["open.top.standing", 2, "x", "Turns in and re-frames"], [X.sideTop, 1, "s", "Dragged and settled immediately"]],
  { g: "t.hq-legdrag" });
O("pass.hq.top.entered", "over-under", "Over-under entry", "pass",
  "When their knees are close together, driving one arm under a leg and one over the other wraps the legs and kills the frames.",
  "Drive your near arm under their near thigh | Wrap the far arm over their other leg or waist | Lock your hands and lower your chest | Walk your hips to the side",
  "A loose lock lets them pummel their leg out and recover half guard.",
  "their knees close | head above their hips",
  "pressure inside-space weight-distribution",
  [["pass.overunder.top.locked", 3, "s", "Cannot pummel the leg free"], ["open.top.standing", 2, "x", "Pummels an inside position"], [X.sideTop, 1, "s", "Wrapped and walked over"]],
  { g: "t.hq-overunder" });
O("pass.hq.top.entered", "toreando", "Toreando (bullfighter) legs to one side", "pass",
  "Pin both shins to one side and run around them: the no-gi toreando is a grip-and-circle pass, not a strength move.",
  "Grip both shins or the ankles | Push both legs to one hip and keep them together | Step your lead foot past their hip line on the open side | Run around the legs and settle",
  "If they separate the legs or insert a hook while you circle, you run into a guard.",
  "both feet within reach | their hips square",
  "knee-line distance angle",
  [["pass.toreando.top.running", 3, "s", "Cannot separate the legs in time"], ["open.top.standing", 2, "x", "Inserts a hook as you circle"], ["open.top.legs-pinned", 2, "p", "You pin the legs but stop short"]]);
O("pass.hq.top.entered", "stack-entry", "Stack the hips", "pass",
  "If they keep both feet on your hips, walking in and lifting their hips removes the frames and the sweep.",
  "Grip under their thighs or around the hips | Walk your knees in tight | Lift their hips toward their head | Keep your chest over their hips and cut through",
  "A stack without control of the arms lets them triangle or armbar you.",
  "their hips within reach | their feet not under your hips",
  "pressure weight-distribution posture-base",
  [["pass.stack.top.stacked", 3, "s", "Cannot bring the knees to their chest"], ["closed.top.tapped-triangle", 1, "c", "Throws the legs over your shoulder"], ["open.top.standing", 2, "x", "Slides the hips out"]],
  { g: "t.closed-stack" });
O("pass.hq.top.entered", "disengage", "Back out and reset", "reset",
  "If the grips are bad, standing back out is a valid pass reset; do not force a pass from a broken HQ.",
  "Release the ankle and post the back foot | Stand and step back out of their feet | Re-set at range with hands on their knees",
  "They follow you up with a single leg or a DLR hook.",
  "their grips not on your ankles",
  "distance posture-base",
  [["open.top.standing", 3, "s", "Cannot follow your feet"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles as you stand"]],
  { g: "t.open-pass-hq" });
O("pass.hq.top.entered", "bodylock-entry", "Level change into the body lock", "pass",
  "When their feet are light on your hips, dropping below them and locking the waist removes the frames the HQ pass needs to beat.",
  "Drop your level and shoot both arms around their waist | Lock your hands at the small of their back | Put your head on their ribs, not in front | Lift their hips and walk them onto a hip",
  "A head in front of their chest is a guillotine; a loose lock lets them frame out.",
  "their feet light | their hands not on your head",
  "inside-space pressure head-position",
  [["pass.bodylock.top.locked", 3, "s", "Cannot frame the lock off"], ["open.top.standing", 2, "x", "Frames on your shoulders and re-seats"], [X.sideTop, 1, "s", "Locked and walked over"]],
  { g: "t.underhook-to-bodylock" });
B("pass.hq.top.entered", "knee-in-no-grip", "Put the knee in with no grips and no base", "low",
  "A HQ with no ankle or hip control lets them put a foot on your hip and sweep or enter SLX before you move.",
  "Take the ankle or shin grip and post the back foot first.");
T("pass.hq.top.entered", "dlr", "They thread the DLR hook", 3, "pass.hq.top.they-dlr", "Their outside foot slips behind your near knee and their hand takes your ankle", "knee-slice leg-drag");
T("pass.hq.top.entered", "sit-up", "They sit up and grip your ankle", 2, "pass.hq.top.they-sit-up", "Their shoulders come off the mat and both hands take your near ankle", "disengage bodylock-entry toreando");
B("pass.hq.top.entered", "dive-over", "Dive over the legs headfirst", "dang",
  "Diving over a seated guard with your head low hands them a guillotine, triangle or the back; there is no base to recover to.",
  "Pass with your head above their hips.");

// ------------------------------------------------------------------------------------------------------
S("pass.hq.top.they-dlr", "pass.hq.top", "HQ: they thread the DLR hook", "them", 2,
  "Their outside foot has slipped behind your near knee and their hand holds your ankle. Your knee is being pulled out from under you and your base is on the inside leg.",
  "Kill the hook before it lifts you: back-step, strip the ankle, or switch the pass to the other side.",
  "knee-line distance posture-base", ["knee inside their legs | ankle held | weight on the posted foot", "DLR hook behind your knee | ankle grip | hips angled"]);
T("pass.hq.top.they-dlr", "dlr-sweep", "DLR sweep you over", 3, X.sideFlat, "They pull the ankle and lift your knee with the hook while their hips turn under you.", "backstep-out strip-the-hook knee-slice-now");
T("pass.hq.top.they-dlr", "back-take", "Take your back as you turn", 2, X.backBottom, "They follow your hip turn and climb behind the knee.", "backstep-out disengage");
O("pass.hq.top.they-dlr", "backstep-out", "Back-step out of the hook", "escape",
  "The hook needs your knee in front of it; stepping the leg back takes the hook out of the equation.",
  "Sit your hips back and take weight off the hooked leg | Turn the knee out and step the leg back | Keep the ankle grip with your hand | Re-set in a standing base",
  "Back-stepping with the ankle still gripped pulls you into their sweep.",
  "base on the free leg | their hook shallow",
  "knee-line posture-base distance",
  [["open.top.standing", 3, "s", "Cannot keep the hook"], ["pass.hq.top.they-dlr", 2, "x", "Re-threads the hook as you step"], [X.sideTop, 1, "p", "You step clear and circle to side"]],
  { g: "t.dlr-sweep" });
O("pass.hq.top.they-dlr", "strip-the-hook", "Strip the hook and re-set HQ", "grip",
  "Removing the foot behind your knee restores the pass without giving up the inside position.",
  "Pin their hooking foot to the mat with your near hand | Step your knee forward over their shin | Keep the ankle grip | Re-post and re-enter HQ",
  "Reaching for the foot with your head low puts you in guillotine range.",
  "their hook not yet deep | free hand able to reach",
  "knee-line frames grip-hierarchy",
  [["pass.hq.top.entered", 3, "s", "Cannot re-thread the hook"], ["pass.hq.top.they-dlr", 2, "x", "Keeps the hook and pulls the ankle"], ["pass.hq.top.entered", 1, "p", "You strip it but end in a scramble"]],
  { g: "t.dlr-to-slx" });
O("pass.hq.top.they-dlr", "knee-slice-now", "Knee slice before the hook sets", "pass",
  "A DLR hook with the knee still in front of the hip is vulnerable: cut the knee across and take the hook's leverage away.",
  "Pin their hooking foot with your shin | Drive your knee across their thigh | Crossface and drop your hip | Settle in the slice",
  "A late slice lets them extend the hook and sweep you.",
  "their hook shallow | your knee still inside",
  "knee-line pressure angle",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot pull the hook out from under you"], ["pass.hq.top.they-dlr", 2, "x", "Extends the hook and lifts"], ["halfg.top.crossface-underhook", 1, "p", "You slice into half guard"]],
  { g: "t.hq-kneeslice" });
O("pass.hq.top.they-dlr", "disengage", "Stand and disengage", "reset",
  "If both the hook and the ankle grip are set, standing and re-setting beats fighting from a broken base.",
  "Release the ankle and post the back foot | Stand while keeping the hooked knee turned out | Step back out of range | Re-set hands on their knees",
  "They follow to SLX or a single leg as you stand.",
  "their grips not locking your ankle",
  "distance posture-base",
  [["open.top.standing", 2, "s", "Cannot follow"], ["slx.top.caught", 2, "x", "Enters SLX as you step"], ["pass.hq.top.they-dlr", 2, "p", "Keeps the hook but you stand"]],
  { g: "t.open-pass-hq" });
O("pass.hq.top.they-dlr", "single-leg-counter", "Sprawl and take the front headlock", "transition",
  "A DLR entry pulls their shoulders off the mat; if they commit to the sweep, sprawling your hips back puts their head in front of you.",
  "Sit your hips back and post the free foot | Sprawl the hooked leg free | Snap their head down as it rises | Circle to front headlock control",
  "If their hook is deep, sprawling drives your knee into their lift and you fall over the top.",
  "their shoulders lifting off the mat | hook shallow",
  "weight-distribution head-position chain",
  [[X.fhTop, 3, "s", "Cannot pull the head out of the snap"], ["pass.hq.top.they-dlr", 2, "x", "Keeps the hook and lifts"], [X.sideTop, 1, "p", "You clear the hook and circle"]]);
B("pass.hq.top.they-dlr", "lean-into-hook", "Lean forward into the DLR hook", "dang",
  "Leaning into the hook loads it: they lift your knee and you fall over the top.",
  "Sit your hips back and strip the hook first.");

// ------------------------------------------------------------------------------------------------------
S("pass.hq.top.they-sit-up", "pass.hq.top", "HQ: they sit up and grip your ankle", "them", 2,
  "They have sat up and taken your near ankle with both hands while their feet come to your hips. Your knee is still between their legs but your base is being pulled forward.",
  "Do not let them load the ankle: take the head and hips, or stand and re-set the distance.",
  "distance posture-base head-position knee-line", ["knee inside their legs | ankle gripped | weight forward", "sitting up | ankle grip | feet on your hips"]);
T("pass.hq.top.they-sit-up", "ankle-pull", "Pull your ankle and sweep", 3, "open.top.ankles-grabbed", "They pull the ankle to their chest and put both feet on your hips.", "bodylock-now toreando-now stand-and-strip");
T("pass.hq.top.they-sit-up", "slx-entry", "Enter single leg X", 2, "slx.top.caught", "They thread the outside hook behind your knee while holding the ankle.", "stand-and-strip bodylock-now");
O("pass.hq.top.they-sit-up", "bodylock-now", "Level change to the body lock", "pass",
  "Sitting up puts their head at your chest: dropping your hips and locking the waist takes their posture and their feet away.",
  "Drop your level and shoot your arms around their waist | Lock your hands at the small of their back | Put your head on their ribs, not in front | Lift and walk the lock to the side",
  "Your head in front of their chest is a guillotine; a loose lock lets them frame out.",
  "their hands on your ankle, not on your head",
  "inside-space pressure head-position",
  [["pass.bodylock.top.locked", 3, "s", "Cannot frame the lock off"], ["open.top.standing", 2, "x", "Frames on your shoulders and re-seats"], [X.sideTop, 1, "s", "Locked and walked over"]],
  { g: "t.underhook-to-bodylock" });
O("pass.hq.top.they-sit-up", "toreando-now", "Toreando as they sit", "pass",
  "Their feet leaving the mat is the toreando window: pin the shins and run around before they re-set.",
  "Grip both shins and pin them to one hip | Push their legs together | Step across their hip line | Run around to side control",
  "A half-second late lets them put a foot on your hip and stop the circle.",
  "both shins gripped | their hips still square",
  "knee-line distance angle",
  [["pass.toreando.top.running", 3, "s", "Cannot re-open the legs in time"], ["open.top.standing", 2, "x", "Plants a foot on your hip"], [X.sideTop, 1, "s", "Circled and settled"]]);
O("pass.hq.top.they-sit-up", "stand-and-strip", "Stand and strip the ankle", "escape",
  "Standing removes the leverage of their pull; peeling the grip resets the pass at range.",
  "Sit your hips back and stand | Peel their hands off your ankle | Step back out of their feet | Re-set with hands on their knees",
  "Standing with the ankle still gripped lets them pull you into SLX.",
  "your base behind the gripped foot",
  "posture-base distance",
  [["open.top.standing", 3, "s", "Cannot hold the ankle"], ["slx.top.caught", 2, "x", "Threads SLX as you stand"], ["open.top.ankles-grabbed", 2, "p", "Keeps one grip but you stand"]],
  { g: "t.open-pass-hq" });
B("pass.hq.top.they-sit-up", "push-the-head", "Push their head away with a straight arm", "low",
  "A straight arm on the head cannot stop the sit-up and it exposes the arm to a kimura or an arm drag.",
  "Take the body lock or stand up.");
B("pass.hq.top.they-sit-up", "let-them-stand", "Let them stand up under you", "dang",
  "Standing inside your HQ gives them a body lock, a single leg or a back take before you can re-set.",
  "Stand and re-set the distance first.");

// ======================================================================================================
// KNEE SLICE
// ======================================================================================================
S("pass.kneeslice.top.cutting", "pass.kneeslice.top", "Knee slice: knee across the thigh", "you", 0,
  "Your knee is cutting across their near thigh, your crossface is on their jaw and your underhook controls the far arm. Your hip is low and your other leg trails behind as a base. Their trapped leg is between your knee and their other leg.",
  "Pin the knee line, keep the crossface and hip low; finish to side control before they turn into you.",
  "knee-line pressure head-position underhook", ["knee across their thigh | crossface | underhook on the far arm", "trapped leg | near hand framing your hip | head turned away"]);
O("pass.kneeslice.top.cutting", "finish-side", "Finish to side control", "pass",
  "The slice ends by clearing the trapped leg and dropping the hip; the crossface keeps their shoulders flat.",
  "Keep the crossface and underhook | Slide your knee through until your shin clears their thigh | Drop your hip to the mat beside them | Spread your base and settle",
  "If the knee stops at the thigh, they can turn in and recover half guard.",
  "knee past their thigh | crossface set",
  "pressure knee-line head-position",
  [[X.sideTop, 4, "s", "Cannot turn their shoulders back in"], ["halfg.top.crossface-underhook", 2, "p", "The leg stays trapped but you keep the crossface"], ["halfg.top.underhooked", 2, "x", "Turns in and takes the underhook"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.cutting", "to-mount", "Step over to mount", "pass",
  "If their hips stay flat and the far arm is controlled, stepping over the trapped leg skips side control.",
  "Keep the crossface and underhook | Pull your trailing leg clear | Step the far leg over their thigh | Settle your knees into their ribs",
  "A loose crossface lets them turn into you as the leg comes over.",
  "their shoulders flat | far arm controlled",
  "pressure alignment position-first",
  [[X.mountTop, 3, "s", "Cannot turn into the step"], [X.sideTop, 2, "p", "You settle to side instead"], ["halfg.top.crossface-underhook", 2, "x", "Catches the leg before it clears"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.cutting", "backstep", "Back-step when they turn away", "pass",
  "When they turn their shoulders away to stop the crossface, the back-step keeps the pass alive and opens the back.",
  "Keep the underhook and let them turn | Post your free foot beside their hip | Back-step your slicing leg over their thigh | Circle to their back or side",
  "A back-step with the knee still trapped can twist your own knee; free the shin first.",
  "their shoulders turning away | trapped shin clearing",
  "angle knee-line chain",
  [[X.sideTop, 3, "s", "Cannot square back up"], [X.backSeatbelt, 2, "s", "Follows the turn to the back"], ["halfg.top.underhooked", 2, "x", "Turns in and underhooks"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.cutting", "kob-transition", "Rise to knee on belly", "transition",
  "A crossface and a cleared knee let you step the shin onto the belly instead of settling to side.",
  "Keep the crossface and far hip control | Clear the knee from their thigh | Step your shin onto their belly | Post the far foot and keep your weight on the knee",
  "If their hips turn, the knee slides off the belly.",
  "their torso flat | knee line cleared",
  "pressure alignment",
  [[X.kobTop, 3, "s", "Cannot bridge the knee off"], [X.sideTop, 2, "p", "You settle to side instead"], ["halfg.top.underhooked", 2, "x", "Turns in before the knee lands"]],
  { g: "t.kob-from-side" });
O("pass.kneeslice.top.cutting", "switch-leg-drag", "Switch to the leg drag", "transition",
  "If the trapped leg is too strong to slice through, dragging the ankle across the hip changes the angle without losing the pass.",
  "Keep the crossface and underhook | Release the knee line and take the ankle | Drag it across your hip | Circle to their side",
  "Letting the knee go without the ankle lets them recover the guard.",
  "ankle within reach | their shoulders still flat",
  "angle knee-line",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot turn their hips back"], ["halfg.top.underhooked", 2, "x", "Recovers the underhook as you switch"]],
  { g: "t.hq-legdrag" });
O("pass.kneeslice.top.cutting", "to-kesa", "Collapse to scarf hold", "pass",
  "If their far arm stays tight and the crossface is winning, dropping the hip over the far shoulder turns the slice into a scarf hold.",
  "Keep the crossface and underhook | Clear your knee past their thigh | Slide your hip over their far shoulder | Hug the head and arm and settle",
  "If their arm is not trapped, they frame your hip and recover half guard.",
  "crossface set | far arm controlled",
  "pressure head-position alignment",
  [[X.kesaTop, 3, "s", "Cannot free the trapped arm"], [X.sideTop, 2, "p", "You settle to side instead"], ["halfg.top.underhooked", 2, "x", "Turns in and underhooks"]],
  { g: "t.side-to-kesa" });
B("pass.kneeslice.top.cutting", "knee-through-no-crossface", "Slice the knee with your head up and no crossface", "miss",
  "Without the crossface their shoulders stay free and they turn in to the underhook or the back.",
  "Win the head and the far arm before the knee crosses.");
B("pass.kneeslice.top.cutting", "drive-the-knee-on-the-bone", "Drive the knee into the thigh bone", "dang",
  "Digging the knee into the muscle or bone is a pressure injury risk and does not clear the leg any faster.",
  "Pin the knee line with the shin, not the point of the knee.");
T("pass.kneeslice.top.cutting", "stall", "They insert the knee shield", 3, "pass.kneeslice.top.stalled", "Their bottom knee comes through between you and their far arm reaches for your underhook", "finish-side switch-leg-drag");
T("pass.kneeslice.top.cutting", "turn-away", "They turn away to stop the crossface", 2, "pass.kneeslice.top.they-turn", "Their chin turns toward the mat and their shoulders follow", "backstep finish-side kob-transition");

// ------------------------------------------------------------------------------------------------------
S("pass.kneeslice.top.stalled", "pass.kneeslice.top", "Knee slice: stalled on the shield", "them", 1,
  "Your knee is across the thigh but their bottom knee has come through as a shield and their underhook is on your far arm. Your crossface is slipping and your hip is higher than you want.",
  "Change the line: beat the shield with your hip, or switch to the other side of the leg.",
  "frames knee-line underhook pressure", ["knee across the thigh | crossface half-lost | hip high", "knee shield | underhook | hips turned in"]);
T("pass.kneeslice.top.stalled", "recover-half", "Recover half guard and underhook", 3, "halfg.top.underhooked", "They turn in under the shield and take the underhook on your far arm.", "smash-shield switch-leg-drag backstep-out");
T("pass.kneeslice.top.stalled", "sweep", "Sweep you over the shield", 2, X.mountFlat, "They extend the shield and turn their hips under you.", "smash-shield backstep-out");
O("pass.kneeslice.top.stalled", "smash-shield", "Smash the shield with the hip", "pass",
  "The shield is a frame, not a wall: turn your hip into it and walk the knee line back over their thigh.",
  "Drop your hip and drive it into the shield | Keep the crossface on the jaw | Walk your knee back over their thigh | Settle your weight and finish",
  "Pushing the shield with your hands lets them re-frame and recover.",
  "crossface still on | hip lower than their knee",
  "pressure frames knee-line",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot keep the shield bent"], ["halfg.top.vs-knee-shield", 2, "x", "Re-inserts the shield"], ["halfg.top.underhooked", 2, "c", "Turns in and underhooks"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.stalled", "switch-leg-drag", "Switch to the leg drag", "pass",
  "The shield defends the knee line; the ankle is still free and the drag attacks the other side of the hip.",
  "Keep the crossface and release the knee | Take the ankle and drag it across your hip | Pin the thigh and circle | Settle to side",
  "If they free the ankle during the switch, you lose the pass angle.",
  "ankle reachable | their shoulders controlled",
  "angle knee-line",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot turn their hips back square"], ["halfg.top.underhooked", 2, "x", "Recovers the underhook as you switch"]],
  { g: "t.hq-legdrag" });
O("pass.kneeslice.top.stalled", "backstep-out", "Back-step out and re-set", "escape",
  "If the shield and the underhook are both set, disengaging beats fighting a losing half guard.",
  "Keep the crossface and post your free foot | Back-step the slicing leg over their thigh | Step back to range | Re-set HQ",
  "A slow back-step lets them follow you up.",
  "your shin clearing their thigh",
  "distance knee-line posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["halfg.top.underhooked", 2, "x", "Follows and underhooks"], [X.sideTop, 1, "p", "You clear and circle"]],
  { g: "t.hq-kneeslice" });
B("pass.kneeslice.top.stalled", "push-the-shield", "Push the knee shield with both hands", "low",
  "Two hands on the shield means no crossface and no base; they turn in under the arm you extended.",
  "Drive the hip into the shield and keep the crossface.");

// ------------------------------------------------------------------------------------------------------
S("pass.kneeslice.top.they-turn", "pass.kneeslice.top", "Knee slice: they turn away", "them", 2,
  "They have turned their chest toward the mat to stop the crossface, their hips following. Your knee is still across their thigh and their near arm is tucked; the back is beginning to show.",
  "Follow the turn: take the back or step over to mount; do not chase the crossface into a turtle.",
  "angle back-line knee-line pressure", ["knee across the thigh | underhook on the far arm | chest following", "chest down | hips turning away | elbows tucked"]);
T("pass.kneeslice.top.they-turn", "turtle", "Turtle and recover", 3, X.turtleTop, "They pull the trapped leg out and come to their knees.", "back-take mount-step turn-to-side");
T("pass.kneeslice.top.they-turn", "stand-up", "Stand up out of the slice", 2, "open.top.standing", "They free the leg and sit through to a seated guard.", "turn-to-side mount-step");
O("pass.kneeslice.top.they-turn", "back-take", "Take the back", "back-take",
  "A turning shoulder presents the back: keep the underhook and follow the rotation with your chest.",
  "Keep the underhook and let them turn | Slide your chest to their back | Lock a seatbelt over the shoulder and under the arm | Insert the hooks or ride",
  "Following too fast without the seatbelt lets them turn back into you.",
  "their chest turning down | your underhook still on the far arm",
  "back-line angle chain",
  [[X.backSeatbelt, 3, "s", "Cannot square back up"], [X.turtleTop, 2, "p", "Turtles and you ride"], ["halfg.top.underhooked", 2, "x", "Turns back in and underhooks"]],
  { g: "t.legdrag-finish" });
O("pass.kneeslice.top.they-turn", "mount-step", "Step over to mount", "pass",
  "When they turn face down, the far leg is free: step over the back and settle into mount.",
  "Keep your chest on their back | Clear your trailing leg | Step the far leg over their hips | Settle your knees into their ribs and lift their elbows",
  "If they keep their knees under them, you land in turtle, not mount.",
  "their back exposed | hips flat",
  "pressure alignment position-first",
  [[X.mountTop, 3, "s", "Cannot roll you off before the knees settle"], [X.sideTop, 2, "p", "You settle to side instead"], [X.turtleTop, 2, "x", "Keeps the knees under and turtles"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.they-turn", "turn-to-side", "Turn them back and settle side", "pass",
  "If the back take is not there, the crossface can still turn their shoulders flat for side control.",
  "Re-set the crossface on the jaw | Drive your chest into their shoulder | Sprawl the hips and turn them flat | Settle side control",
  "Chasing the jaw as they tuck the chin wastes the pass.",
  "their hips still on the mat",
  "head-position pressure",
  [[X.sideTop, 3, "s", "Cannot keep the chin tucked"], [X.turtleTop, 2, "x", "Comes to the knees"], ["halfg.top.crossface-underhook", 1, "p", "You keep half but flatten them"]],
  { g: "t.kneeslice-finish" });
O("pass.kneeslice.top.they-turn", "to-kesa", "Settle to scarf hold", "pass",
  "If the back take is blocked by their elbows, the turned shoulder is already a scarf-hold shape: drop the hip and hug the head and arm.",
  "Keep your chest on their shoulder | Slide your hip over their far shoulder | Trap the near arm against your ribs | Hug the head and settle",
  "A loose head-and-arm lets them bridge and turn back into you.",
  "their shoulder turned down | near arm within reach",
  "pressure head-position",
  [[X.kesaTop, 3, "s", "Cannot free the trapped arm"], [X.sideTop, 2, "p", "You settle to side instead"], ["halfg.top.underhooked", 2, "x", "Turns back in and underhooks"]],
  { g: "t.side-to-kesa" });
B("pass.kneeslice.top.they-turn", "chase-the-chin", "Chase the chin as they turn", "low",
  "Chasing the jaw into a turtle leaves your weight forward and your base behind you; the back is free.",
  "Follow the turn with your chest and take the back.");

// ======================================================================================================
// OVER-UNDER
// ======================================================================================================
S("pass.overunder.top.locked", "pass.overunder.top", "Over-under: legs wrapped", "you", 0,
  "One arm is under their near thigh and the other wraps over their far leg or waist, your hands locked. Your chest is heavy on their hips, your head is beside their ribs and their legs are folded between your arms.",
  "Keep the lock and walk your hips around the legs; the pass is a pressure walk, not a lift.",
  "pressure inside-space weight-distribution alignment", ["underhook on the near thigh | overhook on the far leg | hands locked | chest on hips", "legs folded | hands on your head or shoulders | hips trying to turn in"]);
O("pass.overunder.top.locked", "walk-to-side", "Walk the lock to side control", "pass",
  "The over-under removes the frames; walking your hips toward their head turns the folded legs into a pin.",
  "Keep the lock and chest pressure | Walk your hips toward their head | Turn your chest over their far shoulder | Release the underhook and settle side control",
  "If you release the lock early, they pummel a leg out and recover half guard.",
  "lock secure | chest on their hips",
  "pressure alignment knee-line",
  [[X.sideTop, 4, "s", "Cannot pummel a leg free"], ["halfg.top.crossface-underhook", 2, "p", "The leg stays caught but you settle"], ["halfg.top.underhooked", 2, "x", "Pummels the underhook as you release"]],
  { g: "t.overunder-finish" });
O("pass.overunder.top.locked", "to-mount", "Walk over to mount", "pass",
  "If their hips stay flat, stepping over the folded legs takes mount without releasing the lock.",
  "Keep the lock and walk your hips up | Step the free leg over their folded thigh | Settle your knees into their ribs | Release the lock and control the arms",
  "Stepping over too early lets them turn into you and take half guard.",
  "their hips flat | lock secure",
  "pressure position-first",
  [[X.mountTop, 3, "s", "Cannot turn under the lock"], [X.sideTop, 2, "p", "You settle to side"], ["halfg.top.crossface-underhook", 2, "x", "Catches your leg as you step"]],
  { g: "t.overunder-finish" });
O("pass.overunder.top.locked", "stack-finish", "Stack and cut through", "pass",
  "The over-under is a stack in disguise: lifting the hips and walking forward takes the legs past your hips.",
  "Keep the lock and drive your chest forward | Lift their hips toward their head | Walk your knees through the gap | Settle side control",
  "A stack without arm control lets them triangle or armbar.",
  "their hips light | lock secure",
  "pressure weight-distribution posture-base",
  [[X.sideTop, 3, "s", "Cannot bring the legs back down"], [X.nsTop, 1, "s", "Their hips go past and you take north-south"], ["closed.top.tapped-triangle", 1, "c", "Throws a leg over your shoulder"]],
  { g: "t.stack-finish" });
O("pass.overunder.top.locked", "leg-drag-switch", "Switch to the leg drag", "transition",
  "If their hips turn in, the over-under lock can slide to the ankle for a leg drag.",
  "Keep the overhook on the far leg | Release the near thigh and take the ankle | Drag it across your hip | Circle and settle",
  "Releasing the near thigh lets them turn in and re-guard.",
  "their hips turning in | ankle reachable",
  "angle knee-line",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot turn the hips back"], ["halfg.top.underhooked", 2, "x", "Turns in as you release"]],
  { g: "t.hq-legdrag" });
O("pass.overunder.top.locked", "disengage", "Release and re-set", "reset",
  "If the lock is losing pressure, re-setting HQ is better than lying on a folded leg.",
  "Release the lock and post both hands | Step back to HQ | Re-take the ankle grip | Re-set your base",
  "They follow you up and take an underhook.",
  "space to step back",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your base"], ["halfg.top.underhooked", 2, "x", "Follows and underhooks"]],
  { g: "t.hq-overunder" });
O("pass.overunder.top.locked", "to-north-south", "Walk to north-south", "pass",
  "If their head is clear and the lock keeps their hips folded, walking around the head keeps the pressure and changes the pin.",
  "Keep the lock and chest pressure | Walk your hips around their head | Take their far arm or head | Settle north-south",
  "A slow walk lets them turn their hips and bring a knee inside.",
  "lock secure | their head clear",
  "pressure weight-distribution",
  [[X.nsTop, 3, "s", "Cannot turn the hips back"], [X.sideTop, 2, "p", "You settle to side"], ["halfg.top.underhooked", 2, "x", "Turns in as the lock loosens"]]);
B("pass.overunder.top.locked", "lift-with-the-arms", "Lift their hips with the arms", "low",
  "The over-under is a chest-and-hip pass; lifting with the arms breaks your own posture and tires you out.",
  "Drive with the chest and walk the hips.");
B("pass.overunder.top.locked", "head-down", "Put your head down between their legs", "dang",
  "A head between their legs is a triangle and a guillotine waiting to happen.",
  "Keep your head beside their ribs, above their hip line.");
T("pass.overunder.top.locked", "turn-in", "They base and turn in", 3, "pass.overunder.top.stalled", "Their near hand posts and their hips turn toward you, knee inside your arm", "walk-to-side to-mount disengage");

// ------------------------------------------------------------------------------------------------------
S("pass.overunder.top.stalled", "pass.overunder.top", "Over-under: they base and turn in", "them", 2,
  "They have posted a hand and turned their hips toward you, breaking the lock's angle. Your chest is still on their hips but their near knee is coming inside your arm.",
  "Re-lock the leg or switch: the over-under dies when the near knee gets inside.",
  "inside-space pressure knee-line frames", ["lock loosening | chest on their hips | near knee coming in", "posted hand | hips turning in | knee inside your arm"]);
T("pass.overunder.top.stalled", "recover-half", "Recover half guard", 3, "halfg.top.underhooked", "Their knee comes inside your arm and they turn to their side.", "re-lock walk-through disengage");
T("pass.overunder.top.stalled", "back-take", "Take your back", 2, X.backBottom, "They hip out and climb behind as your lock breaks.", "re-lock disengage");
O("pass.overunder.top.stalled", "re-lock", "Re-lock the near thigh", "grip",
  "The near thigh is the lock's anchor; pulling it back under your armpit restores the pass.",
  "Drop your chest and pin their near hip | Swim your arm back under the thigh | Lock your hands again | Walk your hips to the side",
  "Swimming the arm while your chest is high lets them turn in fully.",
  "their near knee not yet past your elbow",
  "inside-space pressure alignment",
  [["pass.overunder.top.locked", 3, "s", "Cannot free the thigh from your armpit"], ["halfg.top.underhooked", 2, "x", "Turns in and underhooks"], [X.sideTop, 1, "s", "You re-lock and walk over"]],
  { g: "t.hq-overunder" });
O("pass.overunder.top.stalled", "walk-through", "Drive through to side control", "pass",
  "If the lock holds, forward pressure beats the turn: walk your hips through and let the leg come along.",
  "Keep the lock and drive your chest forward | Walk your hips toward their head | Keep your head beside their ribs | Settle side control",
  "Driving with your head down invites the triangle.",
  "lock still holding | their hips on the mat",
  "pressure weight-distribution",
  [[X.sideTop, 3, "s", "Cannot turn back in"], ["halfg.top.crossface-underhook", 2, "p", "The leg stays trapped but you settle"], ["closed.top.tapped-triangle", 1, "c", "Throws the legs over your shoulder"]],
  { g: "t.overunder-finish" });
O("pass.overunder.top.stalled", "disengage", "Back out and re-set", "escape",
  "If the near knee is inside your arm and their underhook is coming, stepping back is the safe reset.",
  "Release the lock and post your hands | Sit your hips back | Step the knees out of their legs | Re-set HQ at range",
  "A slow release lets them follow to a single leg.",
  "your base behind you",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your hips"], ["halfg.top.underhooked", 2, "x", "Follows and underhooks"], [X.sideTop, 1, "p", "You clear and circle"]],
  { g: "t.open-pass-hq" });
B("pass.overunder.top.stalled", "squeeze-harder", "Squeeze the lock harder as they turn", "low",
  "Squeezing a lock that has lost the angle burns your arms and does not stop the hip turn.",
  "Re-lock the thigh or disengage.");

// ======================================================================================================
// LEG DRAG
// ======================================================================================================
S("pass.legdrag.top.dragging", "pass.legdrag.top", "Leg drag: legs across the hip", "you", 0,
  "You have their near ankle dragged across your hip and their thigh pinned with your far hand. Their hips are turned away from you and their shoulders are beginning to follow; their near arm is on the mat.",
  "Keep the hip pinned and circle; the back or side control is one step away.",
  "knee-line angle pressure weight-distribution", ["ankle across your hip | thigh pinned | hips turned away", "near hand on the mat | shoulders following the hips"]);
O("pass.legdrag.top.dragging", "finish-side", "Finish to side control", "pass",
  "With the hips turned away, dropping your chest behind their shoulder turns the drag into a pin.",
  "Keep the ankle pinned across your hip | Turn your chest over their far shoulder | Drop your hip behind their back | Spread your base and settle",
  "If you release the ankle before the chest lands, they turn back in.",
  "hips turned away | ankle pinned",
  "pressure angle alignment",
  [[X.sideTop, 4, "s", "Cannot turn their shoulders back"], ["open.top.standing", 2, "x", "Turns in and re-guards"], [X.backSeatbelt, 1, "p", "They turn further and you take the back instead"]],
  { g: "t.legdrag-side" });
O("pass.legdrag.top.dragging", "take-the-back", "Take the back off the drag", "back-take",
  "When they turn their shoulders away to escape the pin, the back is already half-taken.",
  "Keep the ankle pinned and follow their turn | Slide your chest to their back | Lock a seatbelt over the shoulder and under the arm | Insert the hooks or ride",
  "Following without the seatbelt lets them turn back into you.",
  "their shoulders turning away | ankle still pinned",
  "back-line angle chain",
  [[X.backSeatbelt, 4, "s", "Cannot square up"], [X.turtleTop, 2, "p", "Turtles and you ride"], ["open.top.standing", 2, "x", "Turns back in and re-guards"]],
  { g: "t.legdrag-finish" });
O("pass.legdrag.top.dragging", "to-kob", "Step to knee on belly", "transition",
  "A turned hip exposes the belly: step the shin across before they can square up.",
  "Keep the ankle pinned with one hand | Step your shin across their belly | Take the far hip or head | Post your other foot and ride the knee",
  "If their hips are still turned, the knee slides off the belly.",
  "their torso turning up | ankle pinned",
  "pressure alignment",
  [[X.kobTop, 3, "s", "Cannot bridge the knee off"], [X.sideTop, 2, "p", "You settle to side"], ["open.top.standing", 2, "x", "Squares up before the knee lands"]],
  { g: "t.kob-from-side" });
O("pass.legdrag.top.dragging", "mount-step", "Step over to mount", "pass",
  "If they stay flat and turned, stepping over the pinned leg lands mount.",
  "Keep the ankle pinned | Step your far leg over their thigh | Settle your knees into their ribs | Release the ankle and control the arms",
  "A loose pin lets them turn into you as the leg comes over.",
  "their hips flat | ankle pinned",
  "pressure position-first",
  [[X.mountTop, 3, "s", "Cannot turn under the step"], [X.sideTop, 2, "p", "You settle to side"], ["open.top.standing", 2, "x", "Turns in and recovers"]],
  { g: "t.legdrag-side" });
O("pass.legdrag.top.dragging", "reset-range", "Release and re-set", "reset",
  "If the drag has stalled with no hip control, re-setting at range beats holding a leg in space.",
  "Release the ankle and post your hands | Step back out of their legs | Re-set with hands on their knees | Re-enter HQ",
  "They follow you up to a single leg.",
  "their grips not on your ankles",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["open.top.ankles-grabbed", 2, "x", "Takes your ankles as you step"]],
  { g: "t.open-pass-hq" });
O("pass.legdrag.top.dragging", "to-north-south", "Walk to north-south", "pass",
  "A turned hip and a pinned ankle let you walk around the head instead of settling beside it, keeping the same control with a different pin.",
  "Keep the ankle pinned across your hip | Walk your hips around their head | Take their far arm or head | Settle north-south",
  "If the ankle slips during the walk, they turn back into you.",
  "hips turned away | ankle pinned",
  "pressure angle",
  [[X.nsTop, 3, "s", "Cannot turn the hips back"], [X.sideTop, 2, "p", "You settle to side"], ["open.top.standing", 2, "x", "Turns in and re-guards"]]);
B("pass.legdrag.top.dragging", "drag-by-the-foot-only", "Drag the foot without pinning the thigh", "low",
  "An ankle alone lets them turn their hips back and kick the leg free; the thigh pin is the pass.",
  "Pin the thigh to your hip before you circle.");
B("pass.legdrag.top.dragging", "sit-on-the-leg", "Sit on the dragged leg", "dang",
  "Sitting on the leg risks the knee and gives them a free leg to hook your back.",
  "Keep the ankle across the hip and circle.");
T("pass.legdrag.top.dragging", "turn-in", "They turn back in", 3, "pass.legdrag.top.they-turn", "Their near shoulder squares to you and the knee comes inside your pin", "finish-side take-the-back reset-range");

// ------------------------------------------------------------------------------------------------------
S("pass.legdrag.top.they-turn", "pass.legdrag.top", "Leg drag: they turn back in", "them", 2,
  "They have turned their shoulders back toward you and their near knee is coming inside your pin. The ankle is still in your hand but the hip is no longer turned away.",
  "Re-turn the hip or switch the pass before the knee gets inside.",
  "angle knee-line frames pressure", ["ankle held | thigh pin slipping | their shoulders squaring", "shoulders turning in | near knee inside | hand on your wrist"]);
T("pass.legdrag.top.they-turn", "recover-guard", "Recover the guard", 3, "open.top.standing", "They square their hips and re-seat their feet on your hips.", "re-turn-hip switch-to-stack disengage");
T("pass.legdrag.top.they-turn", "back-take", "Take your back as you circle", 2, X.backBottom, "They hip out and follow your circle behind you.", "re-turn-hip disengage");
O("pass.legdrag.top.they-turn", "re-turn-hip", "Re-turn the hip", "grip",
  "The drag needs the hip turned away; pulling the ankle higher and driving the knee across restores it.",
  "Pull the ankle higher across your hip | Drive their near knee across with your far hand | Turn your chest over their shoulder | Circle and settle",
  "Pulling the ankle without the thigh pin lets the leg kick free.",
  "ankle still gripped | their knee inside your reach",
  "angle knee-line pressure",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot square the hips back up"], ["open.top.standing", 2, "x", "Squares and re-seats"], [X.sideTop, 1, "s", "You re-turn and settle"]],
  { g: "t.legdrag-side" });
O("pass.legdrag.top.they-turn", "switch-to-stack", "Switch to the stack", "pass",
  "When they square, the ankle is still yours: lift it and stack the hips instead of circling.",
  "Keep the ankle grip and step your hips in | Lift the leg toward their head | Drive your chest over their hips | Cut through to side control",
  "A stack without the far arm controlled lets them triangle.",
  "ankle gripped | their hips within reach",
  "pressure weight-distribution",
  [[X.sideTop, 3, "s", "Cannot bring the leg back down"], ["closed.top.tapped-triangle", 1, "c", "Throws the legs over your shoulder"], ["open.top.standing", 2, "x", "Slides the hips out"]],
  { g: "t.stack-finish" });
O("pass.legdrag.top.they-turn", "disengage", "Disengage and re-set", "escape",
  "If the hip is square and the knee is inside, the drag is gone; re-set at range.",
  "Release the ankle and post your hands | Sit your hips back | Step away from their feet | Re-set HQ",
  "They follow you up with a single leg.",
  "space to step back",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your base"], ["open.top.ankles-grabbed", 2, "x", "Catches an ankle as you step"]],
  { g: "t.open-pass-hq" });
B("pass.legdrag.top.they-turn", "hold-the-ankle", "Hold the ankle and wait for the hip to turn", "low",
  "A square hip will not turn itself; they will recover their feet while you hold a dead ankle.",
  "Re-turn the hip with the knee or switch passes.");

// ======================================================================================================
// STACK
// ======================================================================================================
S("pass.stack.top.stacked", "pass.stack.top", "Stack: their hips are over their head", "you", 0,
  "Their hips are stacked above their shoulders, their knees near their face and their weight on their upper back. You are on your toes or knees with your chest over their hips and their shoulders pinned to the mat.",
  "Keep the stack and cut through before they can turn their hips or throw a leg over your shoulder.",
  "pressure weight-distribution posture-base alignment", ["chest over their hips | hips stacked | hands on their thighs or belt", "hips over shoulders | knees near face | hands on your head or arms"]);
O("pass.stack.top.stacked", "cut-through", "Cut through to side control", "pass",
  "A stack kills the guard's frames; walking your hips through the gap turns it into side control.",
  "Keep your chest over their hips | Walk your knees to one side of their head | Drop your hip beside their ribs | Settle side control",
  "If the stack slips, their hips come down and you are back in the guard.",
  "their hips over their shoulders | their shoulders pinned",
  "pressure alignment knee-line",
  [[X.sideTop, 4, "s", "Cannot bring the hips down"], ["pass.stack.top.they-invert", 2, "x", "Rolls the hips out of the stack"], ["closed.top.tapped-triangle", 1, "c", "Throws a leg over your shoulder"]],
  { g: "t.stack-finish" });
O("pass.stack.top.stacked", "to-mount", "Step to mount", "pass",
  "When the stack is deep and their arms are trapped, stepping over the hips lands mount.",
  "Keep the chest on their hips | Step your far leg over their thigh | Settle your knees into their ribs | Release the stack and control the arms",
  "A shallow stack lets them catch your leg on the way over.",
  "their hips high | arms not free",
  "pressure position-first",
  [[X.mountTop, 3, "s", "Cannot turn under the step"], [X.sideTop, 2, "p", "You settle to side"], ["pass.stack.top.they-invert", 2, "x", "Rolls out as the leg comes over"]],
  { g: "t.stack-finish" });
O("pass.stack.top.stacked", "to-ns", "Walk to north-south", "pass",
  "If their head is clear and their hips are high, walking around to north-south keeps the stack's pressure.",
  "Keep your chest on their hips | Walk your hips around their head | Take their far arm or head | Settle north-south",
  "A slow walk lets them turn their hips and recover the guard.",
  "their head clear | hips high",
  "pressure weight-distribution",
  [[X.nsTop, 3, "s", "Cannot turn the hips back"], [X.sideTop, 2, "p", "You settle to side"], ["pass.stack.top.they-invert", 2, "x", "Inverts out of the walk"]]);
O("pass.stack.top.stacked", "around-the-legs", "Circle around the legs", "pass",
  "If they keep their knees between you and side control, circling around their feet finishes the pass.",
  "Keep one hand on their hips and one on their thigh | Walk around their feet | Drop your hip behind their back | Settle side control",
  "Circling with your head low lets them armbar or triangle.",
  "their hips stacked | feet between you",
  "angle knee-line pressure",
  [[X.sideTop, 3, "s", "Cannot follow your circle"], [X.mountTop, 1, "s", "You circle to mount"], ["closed.top.tapped-armbar-guard", 1, "c", "Pivots into the armbar"]],
  { g: "t.stack-finish" });
O("pass.stack.top.stacked", "release", "Lower them and re-set", "reset",
  "If the stack is collapsing and their legs are coming over, put them down on your terms and re-set.",
  "Step your hips back and lower their hips | Keep hands on their thighs | Step out of the legs | Re-set HQ",
  "Lowering them with your head forward hands them a triangle.",
  "your base still under you",
  "posture-base distance",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["closed.top.tapped-triangle", 2, "x", "Throws the legs over as you lower them"]],
  { g: "t.closed-stack" });
O("pass.stack.top.stacked", "to-kesa", "Drop to scarf hold", "pass",
  "When the stack is deep and their near arm is trapped against your chest, sitting the hip down turns the stack into a scarf hold without a walk.",
  "Keep your chest on their hips | Slide your hip over their near shoulder | Trap the near arm against your ribs | Hug the head and settle",
  "If their arm is free, they frame your hip and the scarf is loose.",
  "their near arm trapped | hips high",
  "pressure head-position",
  [[X.kesaTop, 3, "s", "Cannot free the trapped arm"], [X.sideTop, 2, "p", "You settle to side"], ["halfg.top.underhooked", 2, "x", "Turns in as you drop"]],
  { g: "t.side-to-kesa" });
B("pass.stack.top.stacked", "stack-on-the-neck", "Drive the stack into the neck", "dang",
  "Compressing the neck under a stack risks a cervical injury and is not a pass; the pressure belongs on the hips and upper back.",
  "Keep the stack on the hips and shoulders.");
B("pass.stack.top.stacked", "let-go-hips", "Release the hips to reach for the legs", "low",
  "Letting the hips down to chase a leg gives the guard back its frames and its sweeps.",
  "Keep the chest on the hips.");

// ------------------------------------------------------------------------------------------------------
S("pass.stack.top.they-invert", "pass.stack.top", "Stack: they invert out", "them", 2,
  "They have rolled their hips to one side and their legs are coming over your shoulder or around your head. Your chest is still forward but the stack angle is gone.",
  "Do not follow the roll: square your base, clear the legs, and re-set or take the back.",
  "angle posture-base hip-mobility knee-line", ["chest forward | hips no longer stacked | legs over your shoulder", "hips rolled out | legs coming over | hands on your head"]);
T("pass.stack.top.they-invert", "triangle", "Lock a triangle", 2, "closed.top.tapped-triangle", "Their legs come over your shoulder and their ankle locks behind your neck.", "square-and-clear backstep disengage");
T("pass.stack.top.they-invert", "back-take", "Spin to your back", 2, X.backBottom, "They keep rolling and their hips come behind you.", "square-and-clear disengage");
T("pass.stack.top.they-invert", "armbar", "Pivot to the armbar", 1, "closed.top.tapped-armbar-guard", "They trap your arm as their hips turn out.", "square-and-clear backstep");
O("pass.stack.top.they-invert", "square-and-clear", "Square up and clear the legs", "escape",
  "The inversion works because your weight is forward; sitting your hips back and clearing the legs takes the angle away.",
  "Sit your hips back and post both feet wide | Peel their top leg off your shoulder | Turn your chest square to their hips | Re-set at range or re-enter HQ",
  "Standing too upright lets them follow with a leg entanglement.",
  "your base behind you | one leg free",
  "posture-base hip-mobility knee-line",
  [["open.top.standing", 3, "s", "Cannot keep a hook on you"], ["pass.hq.top.entered", 2, "s", "You clear and re-enter"], ["closed.top.tapped-triangle", 2, "x", "Locks the legs before you clear"]],
  { g: "t.open-pass-hq" });
O("pass.stack.top.they-invert", "backstep", "Back-step away from the roll", "escape",
  "Stepping the near leg back removes the shoulder they are inverting around.",
  "Sit your hips back and turn the near knee out | Back-step the leg away from their hips | Keep your hands on their thighs | Step out and re-set",
  "Back-stepping into their legs gives them a hook.",
  "their legs not yet locked around your head",
  "knee-line distance posture-base",
  [["open.top.standing", 3, "s", "Cannot follow the back-step"], ["slx.top.caught", 2, "x", "Catches the stepping leg"], ["pass.hq.top.entered", 1, "p", "You clear and circle back"]],
  { g: "t.open-pass-hq" });
O("pass.stack.top.they-invert", "disengage", "Disengage to standing", "reset",
  "If both legs are around your head, standing and clearing beats fighting the roll on the mat.",
  "Post both hands on their hips | Stand and step back | Peel the legs off your head | Re-set at range",
  "They follow to SLX or a single leg as you stand.",
  "your hands on their hips | base under you",
  "posture-base distance",
  [[X.stand, 3, "s", "Cannot hold your head"], ["slx.top.caught", 2, "x", "Enters SLX as you step"], ["closed.top.tapped-triangle", 1, "c", "Locks the triangle as you rise"]],
  { g: "t.open-pass-hq" });
B("pass.stack.top.they-invert", "follow-the-roll", "Follow their roll with your weight forward", "dang",
  "Chasing an inversion with your head low feeds the triangle, the armbar and the back.",
  "Square your base and clear the legs.");

// ======================================================================================================
// TOREANDO / BULLFIGHTER
// ======================================================================================================
S("pass.toreando.top.running", "open.top", "Toreando: circling with the legs pinned", "you", 0,
  "You have both shins pinned together against one hip and you are stepping around their legs toward their head. Their hips are still square, their shoulders on the mat, and their hands are reaching for your ankles.",
  "Keep the legs together and run your hips past theirs; the pass is won by the angle, not by holding the legs down.",
  "distance angle knee-line posture-base", ["both shins pinned to one hip | chest over the legs | stepping around", "shoulders on the mat | hands reaching for your ankles"]);
O("pass.toreando.top.running", "run-to-side", "Run around to side control", "pass",
  "The toreando finishes by circling past the hip line and dropping your weight behind their shoulder.",
  "Keep both shins pinned to your hip | Step your lead foot past their head | Turn your chest toward their shoulder | Drop your hip and settle side control",
  "If you stop circling, they put a foot on your hip and recover.",
  "legs pinned | their hips square",
  "angle distance pressure",
  [[X.sideTop, 4, "s", "Cannot turn their hips in time"], ["pass.toreando.top.blocked", 2, "x", "Plants a foot and stops the circle"], [X.mountTop, 1, "s", "Circles all the way to mount"]]);
O("pass.toreando.top.running", "to-kob", "Drop to knee on belly", "transition",
  "When their legs are pinned and their hips square, the knee can land on the belly as you circle.",
  "Keep the shins pinned with one hand | Step your shin across their belly | Take the far hip or head | Post your base and ride the knee",
  "If their hips turn, the knee slides off.",
  "legs pinned | their torso flat",
  "pressure alignment",
  [[X.kobTop, 3, "s", "Cannot bridge the knee off"], [X.sideTop, 2, "p", "You settle to side"], ["pass.toreando.top.blocked", 2, "x", "Frees a leg as you switch"]],
  { g: "t.kob-from-side" });
O("pass.toreando.top.running", "to-mount", "Circle to mount", "pass",
  "If they stay flat and the legs stay pinned, continue the circle and step over the hips.",
  "Keep the shins pinned and circle past their hip | Step your far leg over their thigh | Settle your knees into their ribs | Release the shins and control the arms",
  "Stepping over too early lets them catch your leg.",
  "legs pinned | their hips flat",
  "angle position-first",
  [[X.mountTop, 3, "s", "Cannot turn into the step"], [X.sideTop, 2, "p", "You settle to side"], ["pass.toreando.top.blocked", 2, "x", "Catches your leg on the way over"]]);
O("pass.toreando.top.running", "release-reset", "Release and re-set the HQ", "reset",
  "If the circle stalls, releasing the shins and re-entering HQ is better than chasing a moving guard.",
  "Release the shins and post your hands | Step back to range | Re-set hands on their knees | Re-enter HQ",
  "They follow you with their feet.",
  "space to step back",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles as you step"]],
  { g: "t.open-pass-hq" });
O("pass.toreando.top.running", "bodylock-follow", "Turn the circle into a body lock", "pass",
  "If the circle stalls but their feet stay light, closing the last step into a body lock removes the frames the toreando is fighting.",
  "Keep one hand on the shins and step into their hips | Shoot your other arm around the waist | Lock your hands at the small of the back | Put your head on their ribs and lift",
  "Stepping in with your head in front of their chest is a guillotine.",
  "their feet light | their hands not on your head",
  "inside-space pressure angle",
  [["pass.bodylock.top.locked", 3, "s", "Cannot frame the lock off"], ["pass.toreando.top.blocked", 2, "x", "Plants a foot and stops the entry"], [X.sideTop, 1, "s", "Locked and walked over"]],
  { g: "t.underhook-to-bodylock" });
B("pass.toreando.top.running", "hold-both-ankles-down", "Pin both ankles to the mat and stand still", "low",
  "Holding the ankles down with straight arms stalls the circle and lets them sit up into you.",
  "Keep the legs on your hip and keep circling.");
B("pass.toreando.top.running", "run-with-the-head-down", "Circle with your head down", "dang",
  "A low head as you circle is in guillotine and triangle range.",
  "Keep your head above their hip line.");

// ------------------------------------------------------------------------------------------------------
S("pass.toreando.top.blocked", "open.top", "Toreando: they block the circle", "them", 2,
  "They have planted one foot on your hip and turned their shoulders to face you, stopping your circle. Your grip on the shins is loosening and their other foot is looking for a hook behind your knee.",
  "Change the direction or the pass: a blocked toreando is an invitation to the body lock or the leg drag.",
  "distance angle knee-line frames", ["shins half-pinned | circle stopped | foot on your hip", "foot on your hip | shoulders square | other foot seeking a hook"]);
T("pass.toreando.top.blocked", "recover-guard", "Recover the open guard", 3, "open.top.standing", "They plant both feet and re-seat their frames on your hips.", "switch-to-legdrag bodylock-now disengage");
T("pass.toreando.top.blocked", "dlr-entry", "Thread the DLR hook", 2, "pass.hq.top.they-dlr", "Their outside foot slips behind your knee as you circle.", "bodylock-now disengage");
O("pass.toreando.top.blocked", "bodylock-now", "Switch to the body lock", "pass",
  "A blocked circle leaves their hips square and their feet on you: dropping low and locking the waist removes both.",
  "Drop your hips and shoot your arms around their waist | Lock your hands at the small of their back | Put your head on their ribs | Lift and walk the lock to the side",
  "Your head in front of their chest is a guillotine.",
  "their hands not on your head",
  "inside-space pressure head-position",
  [["pass.bodylock.top.locked", 3, "s", "Cannot frame the lock off"], ["open.top.standing", 2, "x", "Frames on your shoulders and re-seats"], [X.sideTop, 1, "s", "Locked and walked over"]],
  { g: "t.underhook-to-bodylock" });
O("pass.toreando.top.blocked", "switch-to-legdrag", "Switch to the leg drag", "pass",
  "The foot blocking your hip is an ankle within reach: drag it across and change the angle.",
  "Take the blocking ankle with both hands | Drag it across your hip | Pin the thigh with your far hand | Circle to their side",
  "If they free the ankle, you are square with no grips.",
  "ankle within reach | their shoulders square",
  "angle knee-line",
  [["pass.legdrag.top.dragging", 3, "s", "Cannot turn the hips back"], ["open.top.standing", 2, "x", "Frees the ankle and re-frames"]],
  { g: "t.hq-legdrag" });
O("pass.toreando.top.blocked", "disengage", "Stand and re-set", "reset",
  "If both their feet are on you and your grips are gone, standing out is the clean reset.",
  "Release the shins and post your hands | Stand and step back | Peel the foot off your hip | Re-set at range",
  "They follow with a single leg or SLX.",
  "space to stand",
  "distance posture-base",
  [["open.top.standing", 3, "s", "Cannot follow your feet"], ["slx.top.caught", 2, "x", "Enters SLX as you step"], ["open.top.ankles-grabbed", 2, "p", "Keeps a grip but you stand"]],
  { g: "t.open-pass-hq" });
B("pass.toreando.top.blocked", "push-the-foot-off", "Push the blocking foot off with your hand", "low",
  "Reaching for the foot gives them the ankle and pulls your posture forward; the circle is already stopped.",
  "Change the pass or switch to the body lock.");
B("pass.toreando.top.blocked", "run-through-the-foot", "Run through the planted foot", "dang",
  "Running through a posted foot risks a knee or ankle collision and does not move their hips.",
  "Circle the other way or switch passes.");

// ======================================================================================================
// BODY LOCK
// ======================================================================================================
S("pass.bodylock.top.locked", "open.top", "Body lock: hips locked", "you", 0,
  "Your arms are locked around their waist at the small of their back, your head is on their ribs or chest and your hips are under theirs. Their feet are still between you and side control but their frames are trapped outside your arms.",
  "Keep the lock tight and walk them onto their hip; the body lock passes by taking their base, not by lifting.",
  "pressure inside-space weight-distribution head-position", ["arms locked at the low back | head on ribs | hips under theirs", "feet on your hips or thighs | hands on your shoulders | back arched"]);
O("pass.bodylock.top.locked", "walk-to-side", "Walk the lock to side control", "pass",
  "The body lock removes the frames; walking your hips to their side turns their hips and lands the pin.",
  "Keep the lock tight and your head on their ribs | Step your hips toward their head | Turn your chest over their far shoulder | Release one arm and settle side control",
  "A loose lock lets them frame on your face and re-seat the guard.",
  "lock tight | their hips on the mat",
  "pressure alignment inside-space",
  [[X.sideTop, 4, "s", "Cannot frame the lock off"], [X.kesaTop, 1, "s", "You settle to scarf hold"], ["open.top.standing", 2, "x", "Frames out and stands"]],
  { g: "t.underhook-to-bodylock" });
O("pass.bodylock.top.locked", "to-mount", "Walk over to mount", "pass",
  "If they stay flat, stepping over the locked hips takes mount without releasing the pressure.",
  "Keep the lock and walk your hips up | Step one leg over their thigh | Settle your knee into their ribs | Release the lock and control the arms",
  "Stepping over too early lets them catch half guard.",
  "their hips flat | lock tight",
  "pressure position-first",
  [[X.mountTop, 3, "s", "Cannot turn under the lock"], [X.sideTop, 2, "p", "You settle to side"], ["halfg.top.underhooked", 2, "x", "Catches a leg and underhooks"]],
  { g: "t.underhook-to-bodylock" });
O("pass.bodylock.top.locked", "stack-lift", "Lift and stack", "pass",
  "The lock lets you lift their hips; a stack takes the feet off your hips and opens the pass.",
  "Keep the lock and stand or rise to your knees | Lift their hips toward their head | Drive your chest over their hips | Cut through to side control",
  "Lifting with the arms alone breaks your posture; a late stack lets them triangle.",
  "lock tight | their hips light",
  "pressure weight-distribution posture-base",
  [[X.sideTop, 3, "s", "Cannot bring the hips down"], ["closed.top.tapped-triangle", 1, "c", "Throws a leg over your shoulder"], ["open.top.standing", 2, "x", "Slides the hips out"]],
  { g: "t.stack-finish" });
O("pass.bodylock.top.locked", "back-take", "Take the back as they turn", "back-take",
  "When they turn their shoulders to escape the pressure, the lock becomes a seatbelt.",
  "Keep the lock and follow their turn | Slide your chest to their back | Change your grip to a seatbelt | Insert the hooks or ride",
  "Following without the seatbelt lets them turn back into you.",
  "their shoulders turning away | lock tight",
  "back-line angle chain",
  [[X.backSeatbelt, 3, "s", "Cannot square up"], [X.turtleTop, 2, "p", "Turtles and you ride"], ["open.top.standing", 2, "x", "Turns back in and frames"]],
  { g: "t.legdrag-finish" });
O("pass.bodylock.top.locked", "release-reset", "Release and re-set", "reset",
  "If the lock has lost its pressure and their frames are inside, re-setting beats carrying a dead lock.",
  "Release the lock and post both hands | Step back to range | Re-set hands on their knees | Re-enter HQ",
  "They follow you up with a single leg.",
  "space to step back",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["open.top.ankles-grabbed", 2, "x", "Grabs your ankles as you step"]],
  { g: "t.open-pass-hq" });
O("pass.bodylock.top.locked", "knee-slice-from-lock", "Slice a knee from the lock", "transition",
  "When their legs open to frame the lock, the inside knee can cut across the near thigh while the arms keep the hips controlled.",
  "Keep the lock with one arm and pin their near hip | Drive your knee across their thigh | Crossface with the free shoulder | Settle in the slice",
  "Releasing the lock too early lets them pummel the underhook.",
  "their legs opening | lock still on one side",
  "knee-line pressure inside-space",
  [["pass.kneeslice.top.cutting", 3, "s", "Cannot turn the knee back in"], ["halfg.top.vs-knee-shield", 2, "x", "Catches the knee in a shield"], ["pass.bodylock.top.they-frame", 2, "c", "Frames the lock open"]],
  { g: "t.halfg-top-slice" });
B("pass.bodylock.top.locked", "head-in-front", "Lock the hips with your head in front of their chest", "dang",
  "A head in front of the chest is a guillotine; the body lock needs the head on the ribs or shoulder.",
  "Keep your head on their side and tuck your chin.");
B("pass.bodylock.top.locked", "lift-and-slam", "Lift them and slam", "ill",
  "Slamming is illegal in every ruleset in the seed graph and injures the training partner.",
  "Stack them on the mat and pass.", { g: "t.closed-slam", leg: LEG.never });

// ------------------------------------------------------------------------------------------------------
S("pass.bodylock.top.they-frame", "open.top", "Body lock: they frame out", "them", 2,
  "They have got both hands inside your arms and are pushing on your face and shoulders, arching their back to make space. Your lock is still on but your head is being pushed away and their hips are sliding down.",
  "Keep the head safe and re-tighten the lock, or switch to the stack before they get their feet back in.",
  "pressure inside-space head-position weight-distribution", ["lock loosening | hands framing on your face | hips sliding", "both hands inside | back arched | feet coming to your hips"]);
T("pass.bodylock.top.they-frame", "recover-guard", "Recover the open guard", 3, "open.top.standing", "They get both feet on your hips and re-seat the frames.", "re-tighten head-safe switch-to-stack disengage");
T("pass.bodylock.top.they-frame", "guillotine", "Lock a guillotine as your head comes up", 2, "closed.top.tapped-guillotine", "Your head rises in front of their chest and their arm wraps the neck.", "head-safe re-tighten");
O("pass.bodylock.top.they-frame", "re-tighten", "Re-tighten the lock", "grip",
  "The frame works because the lock is loose at the small of the back; pulling their hips into you kills the space.",
  "Keep your head on their ribs, chin tucked | Pull your elbows to your ribs and their hips to yours | Re-lock your hands at the low back | Drop your weight and walk them onto a hip",
  "Pulling with your arms while your hips stay back lets them keep the frame.",
  "lock still on | head on the ribs",
  "pressure inside-space weight-distribution",
  [["pass.bodylock.top.locked", 3, "s", "Cannot keep the frames inside"], ["open.top.standing", 2, "x", "Gets the feet back on your hips"], [X.sideTop, 1, "s", "You re-tighten and walk over"]],
  { g: "t.underhook-to-bodylock" });
O("pass.bodylock.top.they-frame", "head-safe", "Clear the head and keep the lock", "escape",
  "The framing hands attack the head; turning your head to the safe side and pinning their arm removes the guillotine threat.",
  "Turn your head to the outside of their shoulder | Pin their near forearm to their chest with your shoulder | Keep the lock with the other arm | Re-set your hips under theirs",
  "Ripping your head out of a half-set guillotine can hurt your neck.",
  "their hands not yet clasped behind your neck",
  "head-position frames pressure",
  [["pass.bodylock.top.locked", 3, "s", "Cannot clasp the guillotine"], ["closed.top.tapped-guillotine", 2, "x", "Locks the choke as you turn"]],
  { g: "t.fh-guillotine" });
O("pass.bodylock.top.they-frame", "switch-to-stack", "Switch to the stack", "pass",
  "If the lock survives but the walk is blocked, lifting the hips turns the frames into a stack.",
  "Keep the lock and rise | Lift their hips toward their head | Drive your chest over their hips | Cut through to side",
  "If the lock breaks during the lift, their feet come back to your hips.",
  "lock still on | their hips within reach",
  "pressure weight-distribution",
  [[X.sideTop, 3, "s", "Cannot bring the hips down"], ["closed.top.tapped-triangle", 1, "c", "Throws a leg over your shoulder"], ["open.top.standing", 2, "x", "Frames out during the lift"]],
  { g: "t.stack-finish" });
O("pass.bodylock.top.they-frame", "disengage", "Release and re-set", "reset",
  "If both frames are inside and your head is exposed, letting go is safer than losing the neck.",
  "Release the lock and post your hands | Sit your hips back and step away | Re-set at range | Re-enter HQ",
  "They follow you up with a single leg.",
  "space to step back",
  "distance posture-base",
  [["pass.hq.top.entered", 3, "s", "Cannot follow your feet"], ["open.top.ankles-grabbed", 2, "x", "Grabs an ankle as you step"]],
  { g: "t.open-pass-hq" });
B("pass.bodylock.top.they-frame", "push-through-the-frame", "Push your head through their hands", "dang",
  "Driving your head through framing hands puts your neck into a guillotine and a crank.",
  "Turn the head to the safe side or disengage.");
