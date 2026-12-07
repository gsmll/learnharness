import type { Hub } from "../types.ts";
import { pos, principle } from "./dsl.ts";

export const HUBS: Hub[] = [
  { id: "stand", name: "Standing & grips", order: 0, blurb: "Hand-fighting, ties, clinches, takedown entries." },
  { id: "fh", name: "Front headlock", order: 1, blurb: "Chin/head control from the front: the junction between standing, turtle and the back." },
  { id: "turtle", name: "Turtle", order: 2, blurb: "Knees and elbows down, opponent hunting the back." },
  { id: "closed", name: "Closed guard", order: 3, blurb: "Legs locked around the waist." },
  { id: "halfg", name: "Half guard", order: 4, blurb: "One of your legs trapped between theirs." },
  { id: "butterfly", name: "Butterfly guard", order: 5, blurb: "Seated, hooks inside the thighs." },
  { id: "open", name: "Open guard", order: 6, blurb: "Feet and hands as distance management; DLR and seated guards." },
  { id: "leg", name: "Leg entanglements", order: 7, blurb: "SLX, X, ashi garami, saddle (inside sankaku), 50/50." },
  { id: "pass", name: "Passing platforms", order: 8, blurb: "The top player's stations between open guard and a pin." },
  { id: "side", name: "Side control", order: 9, blurb: "Chest-to-chest across the body." },
  { id: "pins", name: "Judo pins (kesa family)", order: 10, blurb: "Scarf hold, reverse scarf hold, broken scarf hold." },
  { id: "kob", name: "Knee on belly", order: 11, blurb: "Mobile pressure between side control and mount." },
  { id: "ns", name: "North-south", order: 12, blurb: "Chest over the head, hips facing the feet." },
  { id: "mount", name: "Mount", order: 13, blurb: "Straddling the torso; the top of the position hierarchy." },
  { id: "back", name: "Back control", order: 14, blurb: "Behind the opponent, seatbelt and hooks." },
];

export const POSITIONS = [
  // standing
  pos("stand.neutral", "Standing: hand fighting", "stand", "neutral", "Both standing at distance, fighting for wrist and head ties.", ["Win grips before level changes", "Keep a stance wider than shoulders"]),
  pos("stand.collar-tie", "Collar tie / 2-on-1", "stand", "neutral", "Hand behind the neck plus a wrist or elbow tie; the base of snap-downs and many judo entries.", ["Elbow tight to ribs", "Tie pulls their head below their hips"], ["head tie", "collar tie"]),
  pos("stand.underhook", "Underhook / over-under clinch", "stand", "neutral", "One arm under their armpit, chest and head inside; the winner of the pummel owns the inside.", ["Head on the underhook side", "Hips close"], ["pummel", "over-under"]),
  pos("stand.bodylock", "Bodylock clinch", "stand", "neutral", "Hands locked around the waist, head on the chest or ribs, hips tight.", ["Lock below the ribs", "Hips under their hips"]),
  pos("stand.single-leg", "Single leg shot / sprawl point", "stand", "neutral", "Head inside, one leg lifted; branch point between finish and sprawl.", ["Head position decides the finish", "Hips under the shoulders", "Head OUTSIDE their body is a prohibited-but-unpenalised move for IBJJF white belts: the referee stops the match and restarts both standing (Rules Book v6.1 art. 1.3.11; the 2026 edition renumbers it 1.3.10). Dumping them onto their head by the belt is a disqualification"]),
  // front headlock
  pos("fh.top", "Front headlock (attacker)", "fh", "top", "Chin strap or head down under your arm, opponent bent forward, hips low or sprawled.", ["Elbow-to-elbow seal on the head", "Chest high on their shoulder blades"], ["chin strap", "snap-down position"]),
  pos("fh.bottom", "Front headlock (defender)", "fh", "bottom", "Your head is trapped under their arm, you are bent forward.", ["Posture and clear the chin strap first", "Never leave the near arm trapped inside"]),
  // turtle
  pos("turtle.top", "Turtle (attacker / ride)", "turtle", "top", "Opponent on hands and knees; you ride from the side or behind.", ["Chest to their shoulder blades", "Hook a leg and seatbelt before chasing a finish"]),
  pos("turtle.bottom", "Turtle (defender)", "turtle", "bottom", "You are on hands and knees with elbows tight and chin tucked.", ["Elbows inside knees", "Never stay still"]),
  // closed guard
  pos("closed.bottom", "Closed guard (bottom)", "closed", "bottom", "Legs locked around their waist; you control posture with grips and angles.", ["Break posture before attacking", "Angle off the centerline"]),
  pos("closed.top", "Inside closed guard (top)", "closed", "top", "On your knees inside their locked legs.", ["Posture up, elbows inside knees", "Do not let them break your posture"]),
  // half guard
  pos("halfg.bottom", "Half guard (bottom, underhook)", "halfg", "bottom", "One of their legs trapped between yours; you fight for an underhook and get on your side.", ["Underhook before anything else", "Be on your side, not flat"], ["dogfight position", "half guard"]),
  pos("halfg.top", "Half guard (top)", "halfg", "top", "You are on top with one leg trapped; your goal is to free the leg and cross-face.", ["Crossface and underhook control the shoulders", "Free the knee line before the leg"], ["top half"]),
  pos("halfg.kneeshield.bottom", "Knee shield half guard (bottom)", "halfg", "bottom", "Your top knee is a frame across their chest or hip; keeps the distance while you hunt grips.", ["Knee line stays across the sternum", "Do not let the shield get flattened"], ["z guard", "knee shield"]),
  pos("halfg.deep.bottom", "Deep half guard (bottom)", "halfg", "bottom", "Under their hips with their trapped leg in your grip; sweeps, not submissions.", ["Head under their center of mass", "Control the far hip"]),
  // butterfly
  pos("butterfly.bottom", "Butterfly guard (bottom)", "butterfly", "bottom", "Seated with both hooks inside their thighs, underhooks on both sides.", ["Underhook before hooks lift", "Elevate with the back, not the arms"]),
  pos("butterfly.top", "Inside butterfly guard (top)", "butterfly", "top", "Kneeling or standing over a seated opponent with hooks in your thighs.", ["Sprawl hips back to kill the hooks", "Control the head"]),
  // open
  pos("open.bottom", "Open guard / seated guard (bottom)", "open", "bottom", "Feet on hips, biceps or knees; grips on wrists; distance management.", ["Feet before hands", "Chase an angle, not the feet"]),
  pos("open.top", "Standing vs open guard (top)", "open", "top", "Standing and controlling the legs while their feet and hands try to stop the pass.", ["Control the knees before moving", "Base wide, hips low"]),
  pos("dlr.bottom", "De La Riva guard (bottom)", "open", "bottom", "Outside hook behind their lead leg, ankle or heel grip.", ["Hook stays behind the knee", "Off-balance them with the leg + grip"]),
  // leg entanglements: 'bottom' is always the entangler, 'top' the defender, 'neutral' symmetric
  pos("slx.bottom", "Single leg X (entangler)", "leg", "bottom", "You are on your side or back with one of your legs hooked under their trapped leg, your other foot on their hip and their ankle controlled in your hands or under your arm.", ["Foot on the hip, knee line pinned", "Their weight cannot get over your hips"], ["SLX", "single leg x", "x-guard single leg"]),
  pos("slx.top", "Single leg X (defender)", "leg", "top", "Your leg is trapped in SLX while you stand over the entangler.", ["Keep the knee line outside, pointed to the entangler's hips", "Never let toes point inward"]),
  pos("ashi.bottom", "Outside ashi garami (entangler)", "leg", "bottom", "Their leg is trapped between your legs with your foot inside their hip; heel exposed for kneebar and heel hook.", ["Knee line hip-to-hip", "Control the heel with the forearm, not the hand"], ["ashi", "ashi garami", "outside ashi"]),
  pos("ashi.top", "Outside ashi garami (defender)", "leg", "top", "Their legs have your leg trapped from the outside.", ["Do not kick the foot out straight", "Turn the knee line down and off to the outside"]),
  pos("saddle.bottom", "Saddle / inside sankaku (entangler)", "leg", "bottom", "Their leg is trapped across your hips with your legs in a figure-four, heel under your arm.", ["Pinch the knee line", "Heel line is controlled, hips are under theirs"], ["inside sankaku", "honey hole", "411"], "XLL", "Treated as knee reaping by IBJJF rule 6.2.3 M row 19 (calf over their body above the knee, your foot past their midline, their foot trapped hip-to-armpit): illegal for white belts. Legal in ADCC and reaping-allowed EBI-style rules. The bare entanglement without pressure is a grey area; encoded illegal as the conservative reading."),
  pos("saddle.top", "Saddle / inside sankaku (defender)", "leg", "top", "Your leg is trapped in the saddle.", ["Escape early before the hips lock", "Turn your knee out, never pull straight back"]),
  pos("fifty.neutral", "50/50 guard", "leg", "neutral", "Each player has one leg trapped by the other: symmetric leg entanglement.", ["Sit up and secure the heel", "The player who controls the heel line first wins"], ["fifty fifty", "5050"]),
  pos("kguard.bottom", "K-guard / matrix (bottom)", "leg", "bottom", "A leg is across their thigh and a hand reaches the ankle, making entries to SLX and saddle.", ["Knee across the thigh", "Enter ashi before they pass"], ["k guard", "matrix"]),
  pos("xguard.bottom", "X-guard (bottom)", "leg", "bottom", "Underneath them, one leg beneath their thigh, one hand on the ankle; sweep platform.", ["Hook goes deep", "Keep your hips under their center"], ["x guard"]),
  pos("xguard.top", "Standing vs X-guard (top)", "leg", "top", "Your lead leg is trapped by an X-guard from underneath.", ["Base the trapped leg back", "Never lift your hips off the mat"]),
  // passing platforms
  pos("pass.hq.top", "Headquarters (passer)", "pass", "top", "Kneeling with one knee between their legs; the main base for most passes.", ["Back foot posted", "Hands on knees, hips ahead of their feet"], ["HQ"]),
  pos("pass.kneeslice.top", "Knee slice (half guard pass)", "pass", "top", "Your knee is cutting across their thigh while your crossface pins the shoulders.", ["Underhook the far arm", "Crossface"]),
  pos("pass.overunder.top", "Over-under pass", "pass", "top", "One arm under their leg, one over; chest heavy on their hips.", ["Chest heavy", "Hips lower than their hips"]),
  pos("pass.legdrag.top", "Leg drag", "pass", "top", "Their legs are dragged across your hip and pinned to the mat.", ["Hip pinned behind the knee", "Control the hip with the back-side hand"]),
  pos("pass.stack.top", "Stack pass", "pass", "top", "Their hips are stacked high above their shoulders from inside the guard.", ["Weight forward", "Hips cut through before they invert"]),
  // side control
  pos("side.top", "Side control (top)", "side", "top", "Chest across theirs, crossface and underhook, hips low.", ["Shoulder pressure to their jaw", "Hips heavy, knees wide"], ["100 kilos", "cross side"]),
  pos("side.bottom", "Side control (bottom)", "side", "bottom", "Pinned under chest pressure with a crossface; you need frames and hips.", ["Frames: forearm on the neck and the hip", "Escape to your side before they settle"], ["bottom side control"]),
  pos("side.kimura.top", "Side control: kimura grip", "side", "top", "Figure-four grip on their far wrist while pinning the far arm to the mat.", ["Their elbow stays close to their head", "Shoulders stay low"], ["kimura trap", "kimura grip"]),
  // pins
  pos("kesa.top", "Kesa gatame / scarf hold (top)", "pins", "top", "Facing their head, arm trapped against your body with your hip under their shoulder.", ["Hips pinned near their armpit", "Head controlled by the arm"], ["scarf hold", "kesa gatame"]),
  pos("kesa.bottom", "Scarf hold (bottom)", "pins", "bottom", "Pinned under a scarf hold with one arm trapped.", ["Bridge to your trapped side only if the arm is free", "Create frames at the neck and hip"]),
  pos("ushiro-kesa.top", "Ushiro kesa gatame / reverse scarf (top)", "pins", "top", "Facing their feet, controlling the near arm and head from behind.", ["Weight on the shoulder", "Their hips are blocked by your near knee"], ["reverse kesa", "ushiro kesa gatame"]),
  pos("ushiro-kesa.bottom", "Reverse scarf hold (bottom)", "pins", "bottom", "Pinned with an opponent facing your feet over your head side.", ["Do not turn into the pin", "Frame to the elbow, not the neck"]),
  pos("kuzure-kesa.top", "Kuzure kesa gatame / broken scarf (top)", "pins", "top", "Scarf variation with an underhook on the head-side arm and a free hand for control.", ["Free hand posts or attacks", "Your knee blocks their hips"], ["broken scarf", "kuzure kesa gatame"]),
  pos("kuzure-kesa.bottom", "Broken scarf hold (bottom)", "pins", "bottom", "Under a broken scarf hold with the underhook and arm trapped.", ["Slide hips out only when pressure releases", "Frame the knee"]),
  // knee on belly
  pos("kob.top", "Knee on belly (top)", "kob", "top", "Shin across the stomach, one hand controlling the head or far hip (collar or lapel in the gi).", ["Weight on the knee and hips", "Base foot wide and light"], ["knee on stomach"]),
  pos("kob.bottom", "Knee on belly (bottom)", "kob", "bottom", "Pinned with a shin across the abdomen.", ["Frame at the knee and hip", "Turn in to recover guard"]),
  // north-south
  pos("ns.top", "North-south (top)", "ns", "top", "Chest over their head, hips facing their feet.", ["Hips low, chest heavy", "Arms control both of their arms"], ["north south", "N/S"]),
  pos("ns.bottom", "North-south (bottom)", "ns", "bottom", "Pinned with an opponent's chest over your face.", ["Frame the hips, do not push the chest", "Shrimp to side control or turtle"]),
  // mount
  pos("mount.top", "Mount (top)", "mount", "top", "Knees pinching their ribs, hips over their stomach.", ["Knees pinch, hips heavy", "Hands control the head and elbows"], ["full mount"]),
  pos("mount.bottom", "Mount (bottom)", "mount", "bottom", "Pinned under their hips with their knees against your ribs.", ["Frames, then hips: bridge only with a trapped arm", "Keep your elbows inside"]),
  pos("mount.high.top", "High mount (top)", "mount", "top", "Knees in their armpits, hips high on the chest.", ["Knees pinch the arms", "Head forward to trap the elbow"]),
  pos("mount.smount.top", "S-mount (top)", "mount", "top", "One leg high across the face-side shoulder, one knee under the arm; the armbar gateway.", ["Knee tight to the shoulder", "Heel to the far hip"], ["s mount"]),
  pos("mount.technical.top", "Technical mount (top)", "mount", "top", "One knee up beside their ribs, the other leg posted on the far side; used to take the back or switch to armbar.", ["Hips low, knee against the ribs", "Far hand controls the head"], ["technical mount"]),
  pos("mount.low.top", "Low mount (top)", "mount", "top", "Hips lower on their thighs; greater control of the hips for leg control and transitions.", ["Hips low", "Posture to stay out of guard recovery"]),
  // back
  pos("back.seatbelt.top", "Back control: seatbelt (top)", "back", "top", "Chest to their back, one arm over the shoulder and one under the arm, no hooks yet.", ["Head beside theirs", "Hips behind their hips"], ["seatbelt", "back mount"]),
  pos("back.hooks.top", "Back control: both hooks (top)", "back", "top", "Seatbelt plus both heels inside their thighs.", ["Hooks inside the thighs, not the shins", "Chest glued to their back"], ["back mount", "hooks in"]),
  pos("back.bodytri.top", "Back control: body triangle (top)", "back", "top", "Legs locked in a triangle around the waist: a tight, hook-free control.", ["Triangle above the hip bones", "Squeeze hips together"], ["body triangle"]),
  pos("back.bottom", "Back control (defender)", "back", "bottom", "They are behind you with a seatbelt and hooks.", ["Protect the neck first, then the hooks", "Strip the choking arm before you turn"], ["back taken"]),
];

export const PRINCIPLES = [
  principle("p.inside-space", "Inside space / inside position", "Whoever has hands, elbows or knees inside the opponent's limbs controls the center line: win it before anything else."),
  principle("p.knee-line", "Knee line", "The line from the knee to the hip decides passing, retention and leg-entanglement control. Closing it kills the opponent's options."),
  principle("p.elbow-knee", "Elbow–knee connection", "Elbows tight to the knees or hips keep frames from collapsing and stop the opponent from getting inside."),
  principle("p.alignment", "Alignment", "Break alignment of the opponent's hips and shoulders, keep yours aligned: submissions need a bent line, escapes need a straight one."),
  principle("p.head-position", "Head position", "The head is the steering wheel. Whoever controls the head and keeps their own on the right side of the hip controls where the body goes."),
  principle("p.kuzushi", "Kuzushi (off-balancing)", "Move or pull them past their base before the throw, sweep or pass. Technique is easy when they are already falling."),
  principle("p.frames", "Frames vs pushes", "A frame is a skeletal structure that holds space; a push is a muscle effort that loses to a heavier person."),
  principle("p.pressure", "Pressure: hip to shoulder", "Connect your hips and shoulders to the opponent so that your body weight, not your arms, pins them."),
  principle("p.posture-base", "Posture and base", "A wide, upright base cannot be swept or broken. Break theirs first or be broken."),
  principle("p.isolate", "Isolate the limb from the body", "A joint lock needs the limb away from the structure of the body; a strangle needs the shoulder away from the neck."),
  principle("p.angle", "Angle", "Creating an angle off the centerline gives you leverage and removes their strongest tools."),
  principle("p.grip-hierarchy", "Grip hierarchy", "Wrist and head control beat sleeve and lapel grips: control the part that decides where the body can move."),
  principle("p.position-first", "Position before submission", "A pin is the platform for a submission. Most failed finishes are an unsecured position."),
  principle("p.hip-mobility", "Hip mobility", "Escapes are made with hips: shrimp, bridge, turn. Arm strength only delays the end."),
  principle("p.dilemma", "Dilemma / forced choice", "Attack so that the defense to option A opens option B. Chain threats until every reaction is wrong."),
  principle("p.underhook", "Underhook priority", "The underhook beats the crossface: it stops the shoulder from turning in and gives access to the hips."),
  principle("p.chain", "Chain attacks", "Submit as a series. A failed finish should be a move toward a better position or an adjacent attack."),
  principle("p.fulcrum", "Fulcrum and hips", "A hyperextension needs the joint pinned on a fulcrum such as the hip, the chest or the thigh, with your hips lifted."),
  principle("p.distance", "Distance management", "Control the gap: too far, you cannot attack. Too close, you cannot frame."),
  principle("p.heel-line", "Heel line and knee line", "In leg locks control the heel line and keep the opponent's knee line pointed at your hips: it prevents rotation and exposes the heel."),
  principle("p.back-line", "Chest-to-back glue", "Back control is a chest-to-back connection: hooks matter less than staying glued behind the hips."),
  principle("p.weight-distribution", "Weight distribution", "Put weight where they cannot bridge or frame: over the diaphragm, on the shoulder, behind the hips."),
];
