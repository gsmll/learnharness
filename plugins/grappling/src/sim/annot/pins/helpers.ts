/**
 * Builders and shared vocabulary for the pins annotations.
 *
 * `counteredBy` is *derived* from the authored outcomes: for every non-success outcome we read the
 * `opponentAction` prose and map it to the semantic tag of the action that beat the move. That keeps the
 * sim faithful to the authored world instead of to a second, hand-maintained list. Threat counters are
 * derived from the authored `answers`: the tags of the options that answer the threat are exactly the tags
 * that defeat it.
 *
 * New tags introduced in this region (documented in ../pins.ts):
 *   step-mount, switch-kesa, north-south, knee-on-belly, side-control, turtle-ride, elbow-knee, gift-wrap,
 *   straighten-arm, sit-up, shrug-out, reset.
 */
import type { Ruleset } from "../../../types.ts";
import type {
  ActionTag, Body, BodyPart, Control, Effect, Force, ForceDir, MicroState, Need, OptionSim, Side,
  SituationSim, ThreatSim,
} from "../../types.ts";
import { PINS } from "../../../rpg/world/pins.ts";

type Q = 1 | 2 | 3;

// ---- World lookups (hard failure on a typo: annotations must name real content) --------------------

const SITUATIONS = new Map(PINS.situations.map(s => [s.id, s]));
const OPTIONS = new Map(PINS.options.map(o => [o.id, o]));
const THREATS = new Map(PINS.threats.map(t => [t.id, t]));

// ---- Body / state ----------------------------------------------------------------------------------

const DEFAULTS: Body = { posture: 0.5, base: 0.5, square: 0.5, pressure: 0.3, mobility: 0.5, fatigue: 0, head: "neutral" };

export const body = (p: Partial<Body> = {}): Body => ({ ...DEFAULTS, ...p });

export const ctl = (by: Side, kind: Control["kind"], quality: Q, side?: Control["side"]): Control => (
  side ? { by, kind, quality, side } : { by, kind, quality }
);

export const st = (you: Partial<Body>, them: Partial<Body>, controls: Control[]): MicroState => ({
  controls,
  you: body(you),
  them: body(them),
});

/** Positional points, learned once so every state uses the same words. */
const pt = (you: number | undefined, them: number | undefined, label: string) =>
  (you === undefined && them === undefined ? { label } : { ...(you !== undefined ? { you } : {}), ...(them !== undefined ? { them } : {}), label });

export const POINTS = {
  mountTop: { "ibjjf-white": pt(4, 0, "Mount: 4 points (IBJJF), 3 s stabilized"), adcc: pt(2, 0, "Mount: 2 points (ADCC)") },
  mountBottom: { "ibjjf-white": pt(undefined, 4, "They hold mount: 4 points (IBJJF)"), adcc: pt(undefined, 2, "They hold mount: 2 points (ADCC)") },
  kobTop: { "ibjjf-white": pt(2, 0, "Knee on belly: 2 points (IBJJF), 3 s"), adcc: pt(2, 0, "Knee on belly: 2 points (ADCC)") },
  kobBottom: { "ibjjf-white": pt(undefined, 2, "Their knee on belly: 2 points (IBJJF)"), adcc: pt(undefined, 2, "Their knee on belly: 2 points (ADCC)") },
  sideTop: { "ibjjf-white": pt(undefined, undefined, "No points for side control itself (IBJJF); the guard pass scored 3"), adcc: pt(undefined, undefined, "No points for side control itself (ADCC); the guard pass scored 3") },
  sideBottom: { "ibjjf-white": pt(undefined, undefined, "No points for being under side control (IBJJF)"), adcc: pt(undefined, undefined, "No points for being under side control (ADCC)") },
  kesaTop: { "ibjjf-white": pt(undefined, undefined, "Scarf hold is a pin but scores nothing itself (IBJJF)"), adcc: pt(undefined, undefined, "Scarf hold scores nothing itself (ADCC)") },
  kesaBottom: { "ibjjf-white": pt(undefined, undefined, "No points conceded for being under scarf hold (IBJJF)"), adcc: pt(undefined, undefined, "No points conceded for being under scarf hold (ADCC)") },
  nsTop: { "ibjjf-white": pt(undefined, undefined, "No points for north-south itself (IBJJF); the pass scored 3"), adcc: pt(undefined, undefined, "No points for north-south itself (ADCC); the pass scored 3") },
  nsBottom: { "ibjjf-white": pt(undefined, undefined, "No points for being under north-south (IBJJF)"), adcc: pt(undefined, undefined, "No points for being under north-south (ADCC)") },
  tapTop: { "ibjjf-white": pt(undefined, undefined, "Submission win (IBJJF)"), adcc: pt(undefined, undefined, "Submission win (ADCC)") },
  tapBottom: { "ibjjf-white": pt(undefined, undefined, "You were submitted (IBJJF)"), adcc: pt(undefined, undefined, "You were submitted (ADCC)") },
} satisfies Record<string, Partial<Record<Ruleset, { you?: number; them?: number; label: string }>>>;

export function sit(
  situationId: string,
  state: MicroState,
  points?: SituationSim["points"],
): SituationSim {
  if (!SITUATIONS.has(situationId)) throw new Error(`pins annot: unknown situation ${situationId}`);
  return points ? { situationId, state, points } : { situationId, state };
}

// ---- Needs / effects / forces ----------------------------------------------------------------------

export const need = {
  /** Hard by default: a control prerequisite that gates the action. */
  ctl: (by: Side, control: Control["kind"], minQuality: Q, why: string, hard = true): Need =>
    ({ kind: "control", by, control, minQuality, hard, why }),
  soft: (by: Side, control: Control["kind"], minQuality: Q, why: string): Need =>
    ({ kind: "control", by, control, minQuality, hard: false, why }),
  no: (by: Side, control: Control["kind"], why: string, hard = true): Need =>
    ({ kind: "no-control", by, control, hard, why }),
  body: (who: Side, dial: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue", op: ">=" | "<=", value: number, why: string, hard = false): Need =>
    ({ kind: "body", who, dial, op, value, hard, why }),
  head: (who: Side, is: Body["head"], why: string, hard = true): Need =>
    ({ kind: "head", who, is, hard, why }),
};

export const gain = (by: Side, control: Control["kind"], quality: Q, side?: Control["side"]): Effect =>
  side ? { kind: "gain", by, control, quality, side } : { kind: "gain", by, control, quality };
export const lose = (by: Side, control: Control["kind"]): Effect => ({ kind: "lose", by, control });
export const dial = (who: Side, d: "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue", delta: number): Effect =>
  ({ kind: "dial", who, dial: d, delta });
export const headTo = (who: Side, to: Body["head"]): Effect => ({ kind: "head", who, to });

export const f = (by: Side, from: BodyPart, on: BodyPart, dir: ForceDir, magnitude: number, label: string): Force =>
  ({ by, from, on, dir, magnitude, label });

/** Default readable force arrows for a learner action, keyed by semantic tag. */
const LEARNER_FORCES: Record<string, Force[]> = {
  crossface: [f("you", "far-arm", "chin", "drag-across", 0.8, "your forearm drags across his jaw and turns his chin away")],
  pressure: [f("you", "chest", "chest", "drive-down", 0.85, "your sternum sinks into his chest")],
  "pummel-underhook": [f("you", "near-arm", "back", "pull-in", 0.7, "your underhook clamps his far shoulder blade")],
  whizzer: [f("you", "near-arm", "near-shoulder", "pull-in", 0.65, "your whizzer traps his underhook arm against his shoulder")],
  "frame-neck": [f("you", "near-arm", "neck", "push-away", 0.6, "your forearm bars his neck and holds his weight off")],
  "frame-hip": [f("you", "far-arm", "near-hip", "push-away", 0.55, "your hand on his hip stops him settling his weight")],
  shrimp: [f("you", "hips", "hips", "push-away", 0.6, "your hips walk away from his pressure")],
  bridge: [f("you", "hips", "chest", "lift", 0.85, "your hips launch his chest upward")],
  "base-out": [f("you", "far-leg", "hips", "push-away", 0.6, "you throw a leg wide and post to kill the roll")],
  sprawl: [f("you", "hips", "chest", "drive-down", 0.8, "you kick your hips back and drop them on his chest")],
  "step-mount": [f("you", "near-knee", "chest", "drag-across", 0.7, "your near knee slides across his belly and pins it")],
  "knee-on-belly": [f("you", "near-knee", "chest", "drive-down", 0.9, "your shin and knee drive into his upper belly")],
  "north-south": [f("you", "chest", "chest", "drive-down", 0.7, "your chest slides toward his head and clamps him flat")],
  "switch-kesa": [f("you", "near-arm", "neck", "pull-in", 0.75, "your arm clamps his head and near arm together")],
  "side-control": [f("you", "chest", "chest", "drive-down", 0.7, "you settle your chest across his and re-pin the near hip")],
  "turtle-ride": [f("you", "chest", "back", "drive-down", 0.7, "your chest rides his shoulder blades as he turns")],
  "back-take": [f("you", "near-arm", "far-shoulder", "drag-across", 0.7, "your seatbelt turns his far shoulder away from the mat")],
  "isolate-arm": [f("you", "near-wrist", "far-elbow", "twist", 0.7, "you pin his wrist and turn his elbow into the lock")],
  "gift-wrap": [f("you", "near-wrist", "far-shoulder", "drag-across", 0.75, "you thread his wrist behind his own back and pin it")],
  finish: [f("you", "hips", "far-elbow", "lift", 0.9, "your hips rise into his elbow while the wrist stays pinned")],
  stack: [f("you", "chest", "chest", "drive-forward", 0.75, "you drive your chest over his and stack his hips")],
  "sit-up": [f("you", "chest", "chest", "drive-forward", 0.6, "you sit up into him and take his weight off your hips")],
  "strip-grip": [f("you", "near-wrist", "far-wrist", "pry-open", 0.6, "your near hand peels his grip off at the thumb")],
  "two-on-one": [f("you", "far-wrist", "near-wrist", "pry-open", 0.6, "both your hands strip his choking wrist down")],
  "hand-fight": [f("you", "near-wrist", "far-wrist", "push-away", 0.5, "your hands fight his grips off your centre line")],
  "hide-arm": [f("you", "near-arm", "chest", "pull-in", 0.6, "you clamp your elbow to your ribs and hide the arm")],
  "straighten-arm": [f("you", "far-arm", "far-shoulder", "push-away", 0.6, "you straighten the arm away from the rotation")],
  "shrug-out": [f("you", "near-shoulder", "neck", "push-away", 0.6, "you shrug your shoulder to your ear and pull the elbow off the neck")],
  "defend-neck": [f("you", "chin", "neck", "pull-in", 0.6, "your chin tucks into the crook of his arm")],
  "tuck-chin": [f("you", "chin", "neck", "pull-in", 0.55, "your chin tucks and your hand guards the near side of your neck")],
  "posture-up": [f("you", "back", "chest", "lift", 0.65, "you stack your spine and lift your chest off his")],
  "break-posture": [f("you", "near-arm", "neck", "pull-in", 0.7, "your collar tie pulls his posture down to your chest")],
  "turn-in": [f("you", "near-shoulder", "chest", "twist", 0.6, "you turn your chest into him and take your back off the mat")],
  "turn-away": [f("you", "far-shoulder", "chest", "twist", 0.6, "you turn your far shoulder to the mat and hunt his back")],
  reguard: [f("you", "near-leg", "hips", "pull-in", 0.6, "you bring your knee between you and lock the leg")],
  "knee-shield": [f("you", "near-knee", "chest", "push-away", 0.65, "your knee shield takes his chest weight off you")],
  "stand-up": [f("you", "far-leg", "hips", "lift", 0.6, "you post and drive your hips over your base to stand")],
  "elbow-knee": [f("you", "near-knee", "hips", "drag-across", 0.65, "your near knee slides inside his hip line")],
  "switch-base": [f("you", "far-leg", "hips", "drag-across", 0.55, "you shift your base to the far side of his hips")],
  "angle-off": [f("you", "hips", "hips", "twist", 0.55, "you circle your hips off his centre line")],
  "pass-knee-slice": [f("you", "near-knee", "near-leg", "drag-across", 0.7, "your knee slices across his thigh and pins the shield")],
  reset: [f("you", "chest", "chest", "lift", 0.4, "you release the grip and re-set your base")],
  wait: [f("you", "chest", "chest", "drive-down", 0.35, "you keep your weight on him and wait")],
};

/** Readable learner force arrows for a tag; falls back to chest pressure rather than an empty list. */
export function forcesFor(tag: ActionTag): Force[] {
  return LEARNER_FORCES[tag] ?? [f("you", "chest", "chest", "drive-down", 0.5, "you drive your weight through his chest")];
}

/** Opponent force arrows for threat tags (third person, seen from the learner). */
const THREAT_FORCES: Record<string, Force[]> = {
  crossface: [f("them", "far-arm", "chin", "drag-across", 0.8, "his forearm drags across your jaw and turns your face away")],
  pressure: [f("them", "chest", "chest", "drive-down", 0.85, "his sternum drops into your chest and pins you flat")],
  "pummel-underhook": [f("them", "near-arm", "back", "pull-in", 0.7, "his underhook clamps your far shoulder blade")],
  shrimp: [f("them", "hips", "hips", "push-away", 0.6, "his hips walk away from your weight")],
  bridge: [f("them", "hips", "chest", "lift", 0.85, "his hips launch your chest upward")],
  "base-out": [f("them", "far-leg", "hips", "push-away", 0.6, "he throws a leg wide and posts to stop your roll")],
  sprawl: [f("them", "hips", "chest", "drive-down", 0.8, "he kicks his hips back and drops them on you")],
  "step-mount": [f("them", "near-knee", "chest", "drag-across", 0.7, "his knee slides across your belly toward mount")],
  "knee-on-belly": [f("them", "near-knee", "chest", "drive-down", 0.9, "his shin drives across your upper belly")],
  "north-south": [f("them", "chest", "chest", "drive-down", 0.7, "his chest circles toward your head and stays heavy")],
  "switch-kesa": [f("them", "near-arm", "neck", "pull-in", 0.75, "his arm clamps your head and near arm together")],
  "turtle-ride": [f("them", "chest", "back", "drive-down", 0.7, "his chest follows your shoulder blades as you turn")],
  "back-take": [f("them", "near-arm", "far-shoulder", "drag-across", 0.7, "his seatbelt pulls your far shoulder off the mat")],
  "isolate-arm": [f("them", "near-wrist", "far-elbow", "twist", 0.7, "his hand cups your wrist and his elbow turns your arm")],
  "gift-wrap": [f("them", "near-wrist", "far-shoulder", "drag-across", 0.75, "he threads your wrist behind your own back")],
  finish: [f("them", "hips", "far-elbow", "lift", 0.9, "his hips rise into your elbow while your wrist stays trapped")],
  "isolate-arm-finish": [f("them", "far-wrist", "far-shoulder", "twist", 0.9, "he rotates your wrist behind your back and your shoulder follows")],
  "stack": [f("them", "chest", "chest", "drive-forward", 0.75, "he stacks your hips over your shoulders")],
  "sit-up": [f("them", "chest", "chest", "drive-forward", 0.6, "he sits up into you and takes his weight off your hips")],
  "strip-grip": [f("them", "near-wrist", "far-wrist", "pry-open", 0.6, "his hand peels your grip off at the thumb")],
  "turn-in": [f("them", "near-shoulder", "chest", "twist", 0.6, "his chest turns into you and your frame collapses")],
  "turn-away": [f("them", "far-shoulder", "chest", "twist", 0.6, "his far shoulder turns to the mat and he looks for the back")],
  "reguard": [f("them", "near-leg", "hips", "pull-in", 0.6, "his knee comes between you and his leg locks")],
  "knee-shield": [f("them", "near-knee", "chest", "push-away", 0.65, "his knee shield takes your chest weight off him")],
  "stand-up": [f("them", "far-leg", "hips", "lift", 0.6, "he posts and drives his hips over his base to stand")],
  "elbow-knee": [f("them", "near-knee", "hips", "drag-across", 0.65, "his near knee slides inside your hip line")],
  "defend-neck": [f("them", "chin", "neck", "pull-in", 0.6, "his chin tucks into the crook of your arm")],
  "straighten-arm": [f("them", "far-arm", "far-shoulder", "push-away", 0.6, "he straightens the trapped arm away from the rotation")],
  "hide-arm": [f("them", "near-arm", "chest", "pull-in", 0.6, "he clamps the trapped elbow to his own ribs")],
  "pass-knee-slice": [f("them", "near-knee", "near-leg", "drag-across", 0.7, "his knee slices across your thigh and pins your shield")],
  "frame-neck": [f("them", "near-arm", "neck", "push-away", 0.6, "his forearm finds your neck and pushes your head away")],
  "frame-hip": [f("them", "far-arm", "near-hip", "push-away", 0.55, "his hand on your hip stops your weight settling")],
  "shrug-out": [f("them", "near-shoulder", "neck", "push-away", 0.6, "he shrugs his shoulder to his ear and slips the choke line")],
};

export function threatForcesFor(tag: ActionTag): Force[] {
  return THREAT_FORCES[tag] ?? [f("them", "chest", "chest", "drive-down", 0.5, "he drives his weight through your chest")];
}

// ---- Deriving counters from authored prose ----------------------------------------------------------

/**
 * Ordered action phrases -> tags. Specific before generic; each non-success outcome contributes at most
 * two tags, and the whole option at most four, so a move is defeated by the *thing that beat it*, not by
 * every noun in the sentence.
 */
const ACTION_RULES: [RegExp, ActionTag[]][] = [
  [/\bclasp|hugs? (?:both )?(?:his|their|the) (?:hands|arms)|locks? (?:his|their|the) hands|interlac/i, ["hide-arm"]],
  [/\bstraighten|extends? the arm|the arm (?:is|stays) straight|straight arm/i, ["straighten-arm"]],
  [/\bshrimp|hip[- ]?escap|slips? the hips|slides? (?:the |his |their )?hips|hips (?:slide|move|walk|turn|out|away)|hip escape/i, ["shrimp"]],
  [/\bbridge|upa|rolls? (?:you|over|away|through)|roll(?:s|ed)? (?:toward|into)|the roll/i, ["bridge"]],
  [/\bturtle|hands and knees|belly[- ]down|onto (?:his|their|the) knees|to (?:his|their|the) knees|reaches? (?:his |their |the )?knees|gets? (?:both )?knees under|knees under|elbows and knees/i, ["turn-away"]],
  [/\bturns? (?:in|into)|turns? toward|chest turning toward|rolls? into (?:you|the)|turn(?:s|ed)? into/i, ["turn-in"]],
  [/\bturns? away|turning away|rolls? away|shoulder(?:s)? turn(?:s|ed)? (?:away|to the mat)|turns? (?:his |their )?back|back is turning|far shoulder (?:drops|turns)/i, ["turn-away"]],
  [/\bcross[- ]?face|crossfaces?|wins? the head|head control/i, ["crossface"]],
  [/\barm around (?:your|his|their|the) neck|slides? an arm around (?:your|his|their|the) neck/i, ["finish"]],
  [/\bkeeps? (?:the |his |their )?posture|postures? up/i, ["posture-up"]],
  [/\bre-sets? the knee|sets? the knee back|knee on (?:the )?belly/i, ["knee-on-belly"]],
  [/\bpins? the knee (?:outside|down)|hand pins? the knee/i, ["frame-hip"]],
  [/\bsteps? back|works? back to side|steps? back to side/i, ["side-control"]],
  [/\bclamps? (?:the |your |his )?(?:head|arm)|clamps? head and arm/i, ["isolate-arm"]],
  [/\bfollows? (?:with )?(?:the |his )?knee/i, ["knee-on-belly"]],
  [/\bknee (?:in|through|across)|leg trap|traps? the leg/i, ["knee-shield"]],
  [/\binserts? a knee|wedges? a knee|catches? (?:the |a )?(?:leg|knee)|traps? (?:the |a )?(?:stepping )?leg|lands? knees? tight/i, ["knee-shield"]],
  [/\bwins? the knee|continues? the escape|gets? the knee|wins? the hips/i, ["reguard"]],
  [/\bturns? (?:on|onto) (?:the |their )?(?:belly|knees)|comes? to the knees/i, ["turn-away"]],
  [/\bkeeps? (?:the )?(?:elbows? (?:in|tight)|hand under|arm (?:bent|trapped))|tucks? the arm|re-hugs|hides? the arm|re-bends? the elbow|stiffens? the arm/i, ["hide-arm"]],
  [/\brecovers? the arm|frees? a hand|rips? the arm out|pulls? the (?:elbow|arm) outside|shoves? it up/i, ["strip-grip"]],
  [/\bturns? the chin down/i, ["defend-neck"]],
  [/\bunderhook|swims?|pummels?|threads? (?:the |his |their )?arm under|digs? (?:the |his |their )?underhook/i, ["pummel-underhook"]],
  [/\btraps? (?:the |his |their )?(?:near )?(?:leg|knee)|knee between|closes? (?:the |his |their )?(?:knees|legs)|knee shield|knee in|knee inside/i, ["knee-shield"]],
  [/\bseatbelt|takes? (?:the |your |his )?back|back[- ]take|slides? behind|follows? (?:to )?(?:the )?back|takes? your back/i, ["back-take"]],
  [/\bstands?\b|comes? to (?:his |their |the )?feet|gets? to (?:his |their |the )?feet|pops? (?:up|to (?:his |their )?feet)|on (?:his |their )?feet/i, ["stand-up"]],
  [/\bsprawl/i, ["sprawl"]],
  [/\bbases? (?:wide|out)|posts? (?:a|his|their|both)|wide base|bases wide/i, ["base-out"]],
  [/\bsits? up|sits? back|comes? up|stacks?|rises?|sit-up/i, ["stack"]],
  [/\bpins? (?:the |your )?(?:wrist|arm|elbow)|cups? (?:the |your )?wrist|isolates? (?:the |your )?arm|two-on-one|figure[- ]four on/i, ["isolate-arm"]],
  [/\bstrips?|breaks? (?:the |your )?(?:grip|clasp)|yanks?|pulls? (?:the |his |your )?(?:hand|wrist|arm) (?:free|out)|frees? (?:the |his |your )?arm|peels?|pries?/i, ["strip-grip"]],
  [/\bfinish(?:es)?\b|\btaps? (?:you|out)\b|\bsubmits? you\b|\blocks? (?:the |his |their )?(?:choke|grip|ankle)|\bcloses? (?:the )?(?:choke|grip)|\bsqueezes\b|\btightens? (?:the )?(?:choke|grip)|\bcranks?\b/i, ["finish"]],
  [/\bknee on (?:the )?belly|knee (?:comes|arrives|slides|drives)/i, ["knee-on-belly"]],
  [/\bnorth[- ]?south|circles?|walks? (?:to|around) (?:the )?head/i, ["north-south"]],
  [/\bkesa|scarf hold/i, ["switch-kesa"]],
  [/\bpressure|flattens?|drives? .*mat|squashes?|crushes?|heavy|weight settles/i, ["pressure"]],
  [/\bkicks? (?:a |his |their )?(?:leg|foot) free|frees? (?:a |the )?leg/i, ["reguard"]],
  [/\bmount|steps? over (?:the )?(?:hips|leg|body)|slide(?:s)? over/i, ["step-mount"]],
  [/\bframe/i, ["frame-hip"]],
  [/\bhalf guard|reguards?|recover(?:s|ed)? (?:half|guard)|knee in|gets? the knee/i, ["reguard"]],
  [/\bhead (?:is )?(?:free|out)|shrugs? the head/i, ["shrug-out"]],
  [/\bguillotine|front headlock/i, ["finish"]],
];

function tagsForAction(text: string): ActionTag[] {
  const out: ActionTag[] = [];
  // Frame direction is decided by the body part named, not by the generic rule.
  if (/\bframe/i.test(text)) {
    if (/\bneck|jaw|face|throat|chin/i.test(text)) out.push("frame-neck");
    if (/\bhip/i.test(text)) out.push("frame-hip");
  }
  for (const [re, tags] of ACTION_RULES) {
    if (tags.length === 1 && tags[0] === "frame-hip" && /\bframe/i.test(text)) continue;
    if (re.test(text)) for (const t of tags) if (!out.includes(t)) out.push(t);
    if (out.length >= 2) break;
  }
  return out.slice(0, 2);
}

const COUNTER_CACHE = new Map<string, ActionTag[]>();

/** Tags of the opponent actions that produced this option's non-success outcomes. */
export function countersOf(optionId: string): ActionTag[] {
  const cached = COUNTER_CACHE.get(optionId);
  if (cached) return cached;
  const option = OPTIONS.get(optionId);
  if (!option) throw new Error(`pins annot: unknown option ${optionId}`);
  const out: ActionTag[] = [];
  for (const outcome of option.outcomes) {
    if (outcome.label === "success") continue;
    for (const tag of tagsForAction(outcome.opponentAction)) if (!out.includes(tag)) out.push(tag);
  }
  // A pure "stuffed" outcome with no readable action still means the move met pressure; do not leave the
  // list empty, or the resolver would treat the move as un-counterable.
  if (!out.length) out.push("pressure");
  const capped = out.slice(0, 4);
  COUNTER_CACHE.set(optionId, capped);
  return capped;
}

/** Tags that defeat a threat: the tags of the authored options listed as its answers. */
export function answerTags(threatId: string): ActionTag[] {
  const threat = THREATS.get(threatId);
  if (!threat) throw new Error(`pins annot: unknown threat ${threatId}`);
  const tags: ActionTag[] = [];
  for (const answer of threat.answers) {
    if (!OPTIONS.has(answer)) throw new Error(`pins annot: ${threatId} answers unknown option ${answer}`);
    tags.push(optionTag(answer));
  }
  return [...new Set(tags.filter(Boolean))];
}

/** The tag an option carries, from the registry populated by `opt()` (threat counters are derived after). */
const OPTION_TAGS = new Map<string, ActionTag>();
export function optionTag(optionId: string): ActionTag {
  const tag = OPTION_TAGS.get(optionId);
  if (!tag) throw new Error(`pins annot: option ${optionId} has no tag yet; define it before deriving threat counters`);
  return tag;
}

// ---- Option / threat builders ----------------------------------------------------------------------

export interface OptInit {
  needs?: Need[];
  effects?: Effect[];
  failEffects?: Effect[];
  /** Extra counters beyond those derived from the authored outcome prose. */
  counters?: ActionTag[];
  /** Override the tag's default force arrows for a more specific read. */
  forces?: Force[];
  beats?: 1 | 2 | 3;
  effort?: number;
}

export function opt(optionId: string, tag: ActionTag, init: OptInit = {}): OptionSim {
  if (!OPTIONS.has(optionId)) throw new Error(`pins annot: unknown option ${optionId}`);
  OPTION_TAGS.set(optionId, tag);
  return {
    optionId,
    tag,
    needs: init.needs ?? [],
    effects: init.effects ?? [],
    ...(init.failEffects ? { failEffects: init.failEffects } : {}),
    counteredBy: [...new Set([...countersOf(optionId), ...(init.counters ?? [])])],
    forces: init.forces ?? forcesFor(tag),
    beats: init.beats ?? 1,
    effort: init.effort ?? 0.15,
  };
}

export function thr(threatId: string, tag: ActionTag, needs: Need[] = [], effort = 0.2, counters: ActionTag[] = [], forces?: Force[]): ThreatSim {
  if (!THREATS.has(threatId)) throw new Error(`pins annot: unknown threat ${threatId}`);
  return {
    threatId,
    tag,
    needs,
    counteredBy: [...new Set([...answerTags(threatId), ...counters])],
    forces: forces ?? threatForcesFor(tag),
    effort,
  };
}

export const IDS = {
  situations: [...SITUATIONS.keys()],
  options: [...OPTIONS.keys()],
  threats: [...THREATS.keys()],
};
