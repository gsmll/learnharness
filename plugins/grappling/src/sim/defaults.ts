/**
 * Defaults: everything the sim needs before the region annotations are authored. The engine runs on the real
 * 313-situation WORLD with only these derivations, so every un-annotated situation/option/threat gets a plausible
 * micro state, needs list, tag and effects. Authored `SituationSim` / `OptionSim` / `ThreatSim` entries always win.
 *
 * Everything here is heuristic and deterministic: keyword maps from the authored English (`grips`, `requires`,
 * names, tells) onto the closed vocabularies in `types.ts`. It is a bridge, not a replacement for authored data.
 */
import type { Blocked, Option, Situation, Threat, World } from "../rpg/types.ts";
import type {
  ActionTag, Body, Control, ControlKind, Effect, Force, MicroAction, MicroState, Need, OptionSim, SimAnnotations,
  SituationSim, ThreatSim, Side,
} from "./types.ts";
import { familyOf, pointsForPosition, roleOf, stanceOf } from "./score.ts";

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function quality(text: string, base: 1 | 2 | 3 = 2): 1 | 2 | 3 {
  if (/\b(loose|shallow|light|half|slipping|fading|not\s+(yet\s+)?(locked|tight|in)|partly|about to|coming|searching|reaching|trying to|fighting to)\b/i.test(text)) return 1;
  if (/\b(deep|tight|locked|clamped|secure|heavy|driving|full|both hooks|pinned|glued)\b/i.test(text)) return 3;
  return base;
}

type NeedDial = "posture" | "base" | "square" | "pressure" | "mobility" | "fatigue";

// ---- state quality of life ---------------------------------------------------------------------------------------

export function cloneState(state: MicroState): MicroState {
  return {
    controls: state.controls.map(c => ({ ...c })),
    you: { ...state.you },
    them: { ...state.them },
  };
}

export function controlQuality(state: MicroState, by: Side, kind: ControlKind): number {
  let q = 0;
  for (const c of state.controls) if (c.by === by && c.kind === kind) q = Math.max(q, c.quality);
  return q;
}

export function needSatisfied(state: MicroState, need: Need): boolean {
  switch (need.kind) {
    case "control":
      return controlQuality(state, need.by, need.control) >= (need.minQuality ?? 1);
    case "no-control":
      return controlQuality(state, need.by, need.control) === 0;
    case "body": {
      const v = state[need.who][need.dial];
      return need.op === ">=" ? v >= need.value : v <= need.value;
    }
    case "head":
      return state[need.who].head === need.is;
  }
}

export function applyEffect(state: MicroState, effect: Effect): void {
  if (effect.kind === "gain") {
    const existing = state.controls.find(c => c.by === effect.by && c.kind === effect.control);
    if (existing) {
      existing.quality = Math.max(existing.quality, effect.quality) as 1 | 2 | 3;
      if (effect.side) existing.side = effect.side;
    } else {
      state.controls.push({ by: effect.by, kind: effect.control, quality: effect.quality, ...(effect.side ? { side: effect.side } : {}) });
    }
    return;
  }
  if (effect.kind === "lose") {
    state.controls = state.controls.filter(c => !(c.by === effect.by && c.kind === effect.control));
    return;
  }
  if (effect.kind === "dial") {
    const b = state[effect.who];
    b[effect.dial] = clamp01(b[effect.dial] + effect.delta);
    return;
  }
  state[effect.who].head = effect.to;
}

/**
 * Apply authored effects. `fatigueScale` lets the beat model damp the authored fatigue dials: an authored
 * `+0.06 fatigue` is written as "this rep is tiring", not "6% of a five-minute round". The engine scales them
 * so a hard round lands in the 0.5–0.8 band instead of maxing out after ten beats.
 */
export function applyEffects(state: MicroState, effects: Effect[], opts: { fatigueScale?: number } = {}): void {
  const scale = opts.fatigueScale ?? 1;
  for (const e of effects) {
    if (e.kind === "dial" && e.dial === "fatigue" && scale !== 1) {
      applyEffect(state, { ...e, delta: e.delta * scale });
    } else {
      applyEffect(state, e);
    }
  }
}

// ---- keyword maps ------------------------------------------------------------------------------------------------

/** Text → control. Order matters: the first matching rule wins for a phrase. */
const CONTROL_RULES: [RegExp, ControlKind][] = [
  [/two[- ]?on[- ]?one|2[- ]?on[- ]?1|two hands on .{0,24}wrist|both hands .{0,24}wrist/, "two-on-one"],
  [/kimura|figure[- ]?four (on|under|behind)/, "kimura-grip"],
  [/seatbelt|over-the-shoulder arm/, "seatbelt"],
  [/body triangle/, "body-triangle"],
  [/butterfly|inside hook|hook inside the (thigh|leg)|feet inside (their|the) thighs/, "butterfly-hook"],
  [/reverse (de la riva|dlr)/, "reverse-dlr-hook"],
  [/de la riva|\bdlr\b/, "dlr-hook"],
  [/lockdown/, "half-guard-lockdown"],
  [/deep half|deep underhook/, "deep-half-underhook"],
  [/knee shield|shin across the thigh|shin on (the )?thigh|knee across the thigh|K shin across/, "knee-shield"],
  [/closed guard|legs (are )?(closed|closing)|closed legs|legs around (the )?(waist|torso|body)/, "closed-guard"],
  [/leg.?entangle|ashi|saddle|50\/50|single leg x|\bslx\b|x[- ]?guard|x hooks|mirror entanglement/, "leg-entanglement"],
  [/heel (is )?(exposed|under|out|half out|free)|heel under|hands fighting for (your|the) heel/, "heel-exposed"],
  [/knee line (passed|turned toward|at your chest|pressing)|knee inside (their|your) legs/, "knee-line-passed"],
  [/triangle/, "triangle-lock"],
  [/armbar|arm bar|elbow over your hips|arm across your hips/, "armbar-fulcrum"],
  [/guillotine/, "guillotine-grip"],
  [/d'?arce/, "darce-grip"],
  [/anaconda/, "anaconda-grip"],
  [/\brnc\b|rear naked|choking arm|choke arm|blade under the chin|forearm under (my|your) chin|arm under the chin/, "rnc-grip"],
  [/front headlock|guillotine wrap|head under (their|your) arm|head under (their|your) armpit|arm around (the )?head|head and arm|arm around the neck/, "front-headlock"],
  [/chin[- ]strap|hand on the chin/, "chin-strap"],
  [/cross[- ]?face/, "crossface"],
  [/head control|hand behind (the|your) head|hand on the back of (the|your) head|behind (the|your) head|head-and-wrist|forearm on (my|your) neck/, "head-control"],
  [/collar tie|neck tie/, "collar-tie"],
  [/body ?lock|arms (locked )?around (the )?(waist|hips)|bear hug|arms locked at the low back/, "bodylock"],
  [/whizzer/, "whizzer"],
  [/overhook/, "overhook"],
  [/underhook/, "underhook"],
  [/double leg|both arms around the knees|both arms around the legs|arms locked around their hips/, "double-leg"],
  [/single leg|leg clamped|hugging (their|the) thigh|arm (up|around) the thigh|both hands .{0,16}knee|leg (is )?trapped|leg trapped|legs holding (the|your) leg|head in the ribs|head inside (their|the) (leg|hip)/, "single-leg"],
  [/mount base|sitting on your chest|hips over your chest|weight on (your|the) shoulders/, "mount-base"],
  [/knee on (the )?belly|knee on (your|the) ribs|knee still on belly|knee pinning/, "knee-on-belly"],
  [/chest pressure|shoulder pressure|weight on (your|my) (chest|shoulders)|chest (glued|heavy|on)|hips (heavy|on your chest)|shoulder pinning/, "chest-pressure"],
  [/hip block|hand on (your|my|the) (near )?hip|near hand on the hip|forearm on .{0,12}hip/, "near-hip-block"],
  [/turtle|riding/, "turtle-ride"],
  [/arm isolated|arm trapped|trapped arm|near arm trapped|arm pinned|arm extended|arm (is )?over your shoulder|figure[- ]?four .{0,20}(wrist|arm)/, "arm-isolated"],
  [/frame on (the |your )?neck|frames? (on|against) (the |your )?neck|forearm on (my|your) neck|frames on neck/, "frame-neck"],
  [/frame on (the |your )?hip|frames? (on|against) (the |your )?hip/, "frame-hip"],
  [/frame on (the |your )?bicep|frames? (on|against) .{0,8}bicep/, "frame-bicep"],
  [/elbow[- ]knee|elbows? (tight )?(to|inside) the knees|elbow inside the knee/, "elbow-knee-connection"],
  [/inside position|arms inside|both arms inside|elbows inside|inside their shoulder|inside the armpits|arms are inside/, "inside-position"],
  [/hand[- ]fight|hand on the neck|fighting for .{0,12}neck/, "hand-fight-neck"],
  [/posture (is )?broken|broke(n)? (their|your) posture|pulling your head down|head down/, "posture-break"],
  [/wrist tie|wrist control|wrist[- ]trapped|wrist trapped|hands? on .{0,20}wrist|wrist in hand|wrist pinned|trap(ped)? the wrist/, "wrist-tie"],
  [/foot on (your|their|the)? ?hips?|feet on (your|their|the)? ?hips?|shin on hip|shins pinned to your hip|feet on shoulders/, "foot-on-hip"],
  [/foot on (your|their)? ?biceps?|feet on biceps/, "foot-on-bicep"],
  [/collar[- ]sleeve|collar and sleeve/, "collar-sleeve"],
];

export function controlsFromText(texts: string[], by: Side): Control[] {
  const out: Control[] = [];
  const add = (kind: ControlKind, text: string) => {
    const side = /\bright\b/i.test(text) ? "right" : /\bleft\b/i.test(text) ? "left" : undefined;
    const c: Control = { by, kind, quality: quality(text), ...(side ? { side } : {}) };
    const existing = out.find(x => x.kind === kind && x.by === by);
    if (existing) {
      existing.quality = Math.max(existing.quality, c.quality) as 1 | 2 | 3;
      if (c.side) existing.side = c.side;
    } else out.push(c);
  };
  for (const raw of texts) {
    const text = raw.toLowerCase();
    if (!text.trim()) continue;
    for (const [re, kind] of CONTROL_RULES) {
      if (!re.test(text)) continue;
      // Possessive corrections for the ambiguous "their underhook on your arm" / "head under your arm" phrasings.
      if (by === "them" && (kind === "underhook" || kind === "overhook") && /\byour (under|over)hook/.test(text)) continue;
      if (by === "you" && (kind === "underhook" || kind === "overhook") && /\btheir (under|over)hook/.test(text)) continue;
      if (by === "them" && kind === "front-headlock" && /head under your/.test(text)) continue;
      if (by === "you" && kind === "front-headlock" && /head under their/.test(text)) continue;
      add(kind, text);
      break;
    }
  }
  return out;
}

function headFrom(texts: string[], fallback: Body["head"]): Body["head"] {
  for (const raw of texts) {
    const t = raw.toLowerCase();
    if (/head (is )?(high|above|up)|head high/.test(t)) return "above";
    if (/head (is )?(low|down|below)|head under|head below/.test(t)) return "below";
    if (/head (is )?outside/.test(t)) return "outside";
    if (/head (is )?inside|head in the ribs|head tight to (their|your) (ribs|chest|back)|head on (their|your) (chest|back)/.test(t)) return "inside";
  }
  return fallback;
}

// ---- body and situation state ------------------------------------------------------------------------------------

function baseBody(stance: "stand" | "ground"): Body {
  return {
    posture: stance === "stand" ? 0.7 : 0.55,
    base: stance === "stand" ? 0.65 : 0.55,
    square: stance === "stand" ? 0.75 : 0.55,
    pressure: 0.35,
    mobility: stance === "stand" ? 0.75 : 0.55,
    fatigue: 0,
    head: "neutral",
  };
}

/**
 * Derive the micro state you land in from the authored Situation: grips text → controls, danger/initiative/role →
 * dials. Deterministic and side-effect free.
 */
export function deriveState(situation: Situation): MicroState {
  const stance = stanceOf(situation.positionId);
  const role = situation.positionId.split(".").at(-1);
  const you = baseBody(stance);
  const them = baseBody(stance);
  const controls = [
    ...controlsFromText(situation.grips.you, "you"),
    ...controlsFromText(situation.grips.them, "them"),
  ];
  you.head = headFrom(situation.grips.you, "neutral");
  them.head = headFrom(situation.grips.them, "neutral");

  if (situation.initiative === "you") you.pressure += 0.07;
  else if (situation.initiative === "them") them.pressure += 0.07;

  const fam = situation.positionId.split(".")[0] ?? "";
  const guardFamily = ["closed", "open", "butterfly", "halfg", "dlr", "kguard", "xguard", "slx", "ashi", "fifty", "saddle"].includes(fam);
  const pinned = role === "bottom" && !guardFamily;
  if (pinned) {
    you.posture -= 0.22;
    you.base -= 0.2;
    you.mobility -= 0.18;
    them.pressure += 0.2;
  }
  if (guardFamily) {
    if (role === "bottom") {
      you.mobility += 0.1;
      them.base -= 0.05;
      them.posture -= 0.04;
    } else {
      you.pressure += 0.08;
      you.base += 0.05;
    }
  }
  if ((fam === "mount" || fam === "back") && role === "bottom") {
    you.posture -= 0.2;
    you.mobility -= 0.15;
    them.pressure += 0.18;
  }
  you.posture -= 0.04 * situation.danger;
  you.mobility -= 0.04 * situation.danger;
  you.base -= 0.03 * situation.danger;
  them.pressure += 0.03 * situation.danger;

  for (const c of controls) {
    if (c.by === "them") {
      if (c.kind === "crossface" || c.kind === "head-control" || c.kind === "chest-pressure" || c.kind === "mount-base" || c.kind === "knee-on-belly" || c.kind === "seatbelt" || c.kind === "back-hooks" || c.kind === "body-triangle") {
        you.posture -= 0.06;
        you.mobility -= 0.04;
        them.pressure += 0.06;
      }
      if (c.kind === "closed-guard" || c.kind === "butterfly-hook" || c.kind === "knee-shield" || c.kind === "dlr-hook") {
        you.posture -= 0.06;
        you.base -= 0.05;
      }
      if (c.kind === "leg-entanglement" || c.kind === "heel-exposed") {
        you.mobility -= 0.06;
        you.base -= 0.06;
      }
      if (c.kind === "front-headlock" || c.kind === "guillotine-grip" || c.kind === "rnc-grip") you.posture -= 0.08;
    } else {
      if (c.kind === "mount-base" || c.kind === "knee-on-belly" || c.kind === "chest-pressure" || c.kind === "crossface") {
        them.posture -= 0.07;
        them.mobility -= 0.05;
        you.pressure += 0.08;
      }
      if (c.kind === "seatbelt" || c.kind === "back-hooks" || c.kind === "body-triangle") {
        them.posture -= 0.1;
        them.mobility -= 0.05;
      }
      if (c.kind === "leg-entanglement" || c.kind === "heel-exposed") {
        them.mobility -= 0.05;
        them.base -= 0.05;
      }
    }
  }
  for (const b of [you, them]) {
    b.posture = clamp01(b.posture);
    b.base = clamp01(b.base);
    b.square = clamp01(b.square);
    b.pressure = clamp01(b.pressure);
    b.mobility = clamp01(b.mobility);
    b.fatigue = clamp01(b.fatigue);
  }
  return { controls: controls.slice(0, 20), you, them };
}

export function deriveSituationSim(situation: Situation): SituationSim {
  const points = pointsForPosition(situation.positionId);
  return { situationId: situation.id, state: deriveState(situation), ...(points ? { points } : {}) };
}

// ---- tags --------------------------------------------------------------------------------------------------------

const TAG_BY_KIND: Record<Option["kind"], ActionTag> = {
  grip: "hand-fight",
  frame: "frame-hip",
  posture: "posture-up",
  "off-balance": "break-posture",
  takedown: "level-change",
  throw: "level-change",
  pass: "pass",
  sweep: "sweep",
  transition: "pressure",
  "back-take": "back-take",
  submission: "finish",
  escape: "shrimp",
  retention: "reguard",
  reset: "reset",
  wait: "wait",
};

export function tagForName(name: string, fallback = "pressure"): ActionTag {
  const n = name.toLowerCase();
  if (/heel|kneebar|knee ?bar|toe ?hold|estima|slicer|leg ?lock/.test(n)) return "finish";
  if (/armbar|kimura|americana|wrist ?lock|omoplata|triangle|guillotine|darce|d'?arce|anaconda|rear naked|\brnc\b|choke|neck crank/.test(n)) return "finish";
  if (/knee ?slice|knee through/.test(n)) return "pass-knee-slice";
  if (/leg ?drag/.test(n)) return "pass-leg-drag";
  if (/torreando|bull ?fighter/.test(n)) return "pass-torreando";
  if (/over[- ]?under/.test(n)) return "pass-over-under";
  if (/body ?lock/.test(n) && /pass/.test(n)) return "pass-bodylock";
  if (/stack/.test(n)) return "stack";
  if (/hip ?bump/.test(n)) return "sweep-hip-bump";
  if (/scissor/.test(n)) return "sweep-scissor";
  if (/butterfly/.test(n) && /sweep|elevat/.test(n)) return "sweep-butterfly";
  if (/sweep|reversal/.test(n)) return "sweep";
  if (/arm ?drag/.test(n)) return "angle-off";
  if (/snap ?down/.test(n)) return "snap-down";
  if (/sprawl/.test(n)) return "sprawl";
  if (/front headlock|guillotine|head and arm/.test(n)) return "front-headlock";
  if (/shoot|shooting|level[- ]?change|penetration|take.*down|takedown/.test(n)) return "level-change";
  if (/pull.*guard|guard pull|sit.*(to|into).*(guard|butterfly|open)|sitting.*guard/.test(n)) return "pull-guard";
  if (/single leg/.test(n)) return "level-change";
  if (/double leg|takedown|shot/.test(n)) return "level-change";
  if (/throw|trip|seoi|harai|uchi|osoto|foot sweep|tai ?otoshi|suplex/.test(n)) return "level-change";
  if (/two[- ]?on[- ]?one/.test(n)) return "two-on-one";
  if (/strip|peel|break the grip|clear the grip/.test(n)) return "strip-grip";
  if (/pummel/.test(n)) return "pummel-underhook";
  if (/collar tie|neck tie/.test(n)) return "collar-tie";
  if (/wrist/.test(n)) return "hand-fight";
  if (/crossface|cross-face/.test(n)) return "crossface";
  if (/knee shield/.test(n)) return "knee-shield";
  if (/reguard|recover guard/.test(n)) return "reguard";
  if (/shrimp|hip escape/.test(n)) return "shrimp";
  if (/bridge|\bupa\b/.test(n)) return "bridge";
  if (/technical stand|stand ?up|stand in base/.test(n)) return "stand-up";
  if (/turn in/.test(n)) return "turn-in";
  if (/turn away|roll away/.test(n)) return "turn-away";
  if (/base out|post.*base|widen.*base/.test(n)) return "base-out";
  if (/switch base|switch.*side/.test(n)) return "switch-base";
  if (/angle|circle|cut the corner/.test(n)) return "angle-off";
  if (/isolate.*arm|arm.*isolat|pin the wrist|wrist pin/.test(n)) return "isolate-arm";
  if (/hide.*arm/.test(n)) return "hide-arm";
  if (/hide.*heel/.test(n)) return "hide-heel";
  if (/defend.*neck|neck.*defen[cs]e/.test(n)) return "defend-neck";
  if (/chin|tuck/.test(n)) return "tuck-chin";
  if (/posture up|posture/.test(n)) return "posture-up";
  if (/break.*posture|pull.*posture/.test(n)) return "break-posture";
  if (/back take|take the back|seatbelt|hooks/.test(n)) return "back-take";
  if (/pressure|drive|weight/.test(n)) return "pressure";
  if (/switch/.test(n)) return "switch-base";
  return fallback;
}

export function tagForOption(option: Option): ActionTag {
  const n = option.name.toLowerCase();
  switch (option.kind) {
    case "pass": {
      const t = tagForName(n, "pass");
      return t.startsWith("pass-") || t === "stack" ? t : "pass";
    }
    case "sweep": {
      const t = tagForName(n, "sweep");
      return t.startsWith("sweep-") ? t : "sweep";
    }
    case "escape": {
      const t = tagForName(n, "shrimp");
      return ["shrimp", "bridge", "stand-up", "reguard", "turn-in", "turn-away", "granby", "sit-out", "base-out"].includes(t) ? t : "shrimp";
    }
    case "retention": {
      const t = tagForName(n, "reguard");
      return ["knee-shield", "reguard", "frame-neck", "frame-hip", "hide-heel", "hide-arm", "defend-neck", "tuck-chin", "posture-in-guard", "pummel-underhook", "sit-out", "granby", "stand-up", "turn-in", "turn-away", "shrimp", "pull-guard"].includes(t) ? t : "reguard";
    }
    case "submission": return "finish";
    case "back-take": return "back-take";
    case "takedown":
    case "throw": return "level-change";
    case "off-balance": {
      const t = tagForName(n, "break-posture");
      return ["snap-down", "break-posture", "pull", "push", "circle", "angle-off", "kuzushi"].includes(t) ? t : "break-posture";
    }
    case "frame": {
      const t = tagForName(n, "frame-hip");
      return t.startsWith("frame-") ? t : "frame-hip";
    }
    case "grip": {
      const t = tagForName(n, "hand-fight");
      return ["two-on-one", "strip-grip", "pummel-underhook", "collar-tie", "hand-fight", "wrist-tie"].includes(t) ? t : "hand-fight";
    }
    case "posture": return /break|down|pull/i.test(n) ? "break-posture" : "posture-up";
    case "transition": {
      const t = tagForName(n, "transition");
      return ["stand-up", "switch-base", "angle-off", "pressure", "level-change", "base-out"].includes(t) ? t : "transition";
    }
    case "reset": return "reset";
    case "wait": return "wait";
    default: return TAG_BY_KIND[option.kind] ?? "pressure";
  }
}

export function tagForThreat(threat: Threat): ActionTag {
  const n = `${threat.name} ${threat.tell}`.toLowerCase();
  if (/knee ?slice|knee through/.test(n)) return "pass-knee-slice";
  if (/leg ?drag/.test(n)) return "pass-leg-drag";
  if (/torreando/.test(n)) return "pass-torreando";
  if (/over[- ]?under/.test(n)) return "pass-over-under";
  if (/stack/.test(n)) return "stack";
  if (/pass/.test(n)) return "pass";
  if (/hip ?bump/.test(n)) return "sweep-hip-bump";
  if (/scissor/.test(n)) return "sweep-scissor";
  if (/butterfly/.test(n) && /sweep|elevat/.test(n)) return "sweep-butterfly";
  if (/sweep/.test(n)) return "sweep";
  if (/kick.*leg|clear.*leg|strip.*leg|pummel.*leg/.test(n)) return "reguard";
  return tagForName(n, "pressure");
}

export function tagForBlocked(blocked: Blocked): ActionTag {
  return tagForName(blocked.name, "pressure");
}

export const GENERIC_COUNTERS: Record<string, ActionTag[]> = {
  finish: ["defend-neck", "hide-arm", "tuck-chin", "two-on-one-choking-hand", "hide-heel", "posture-up"],
  pass: ["reguard", "knee-shield", "frame-hip", "shrimp", "base-out"],
  "pass-knee-slice": ["knee-shield", "reguard", "bridge", "frame-hip"],
  "pass-leg-drag": ["turn-in", "reguard", "frame-hip"],
  "pass-torreando": ["reguard", "frame-hip", "turn-in"],
  "pass-over-under": ["whizzer", "reguard", "knee-shield"],
  "pass-bodylock": ["base-out", "whizzer", "frame-hip"],
  stack: ["reguard", "turn-in", "frame-hip"],
  sweep: ["base-out", "whizzer", "switch-base", "pressure"],
  "sweep-hip-bump": ["base-out", "crossface", "pressure"],
  "sweep-scissor": ["base-out", "switch-base"],
  "sweep-butterfly": ["base-out", "pressure", "crossface"],
  "back-take": ["turn-in", "base-out", "angle-off"],
  "level-change": ["sprawl", "snap-down", "front-headlock"],
  "snap-down": ["posture-up", "frame-neck", "hand-fight"],
  "front-headlock": ["posture-up", "frame-neck", "defend-neck"],
  shrimp: ["pressure", "crossface", "near-hip-block"],
  bridge: ["pressure", "mount-base", "crossface"],
  reguard: ["pass", "pressure", "crossface"],
  "knee-shield": ["pass-knee-slice", "crossface", "stack"],
  "base-out": ["sweep", "level-change"],
  "posture-up": ["break-posture", "snap-down"],
  "break-posture": ["posture-up", "frame-neck"],
  "isolate-arm": ["hide-arm", "posture-up", "two-on-one"],
  "hide-arm": ["isolate-arm", "pressure"],
  "hide-heel": ["heel-exposed", "finish"],
  "defend-neck": ["finish", "two-on-one-choking-hand"],
  "two-on-one-choking-hand": ["posture-up", "strip-grip"],
  "strip-grip": ["hand-fight", "collar-tie"],
  "pummel-underhook": ["whizzer", "crossface"],
  crossface: ["frame-neck", "turn-in", "shrimp"],
  pressure: ["frame-hip", "shrimp", "bridge", "base-out"],
  "stand-up": ["pressure", "snap-down"],
  "turn-in": ["back-take", "pressure"],
  "turn-away": ["back-take", "seatbelt"],
  "pull-guard": ["sprawl", "level-change", "front-headlock", "pass"],
};

// ---- needs -------------------------------------------------------------------------------------------------------

const CONTROL_WORDS: [RegExp, ControlKind][] = [
  [/two[- ]?on[- ]?one/, "two-on-one"],
  [/underhook/, "underhook"],
  [/overhook/, "overhook"],
  [/whizzer/, "whizzer"],
  [/body ?lock/, "bodylock"],
  [/seatbelt/, "seatbelt"],
  [/back hooks|hooks in|both hooks|near hook/, "back-hooks"],
  [/body triangle/, "body-triangle"],
  [/closed guard|legs (are )?(closed|closing)/, "closed-guard"],
  [/knee shield/, "knee-shield"],
  [/butterfly/, "butterfly-hook"],
  [/\bdlr\b|de la riva/, "dlr-hook"],
  [/leg.?entangle|ashi|saddle|50\/50/, "leg-entanglement"],
  [/heel/, "heel-exposed"],
  [/knee line/, "knee-line-passed"],
  [/kimura|figure[- ]?four/, "kimura-grip"],
  [/triangle/, "triangle-lock"],
  [/armbar|arm bar/, "armbar-fulcrum"],
  [/guillotine/, "guillotine-grip"],
  [/\brnc\b|rear naked|choking arm/, "rnc-grip"],
  [/front headlock/, "front-headlock"],
  [/chin[- ]?strap/, "chin-strap"],
  [/cross[- ]?face/, "crossface"],
  [/head control|behind (the|your) head/, "head-control"],
  [/collar tie|neck tie/, "collar-tie"],
  [/wrist/, "wrist-tie"],
  [/ankle|shin grip/, "single-leg"],
  [/single leg|leg (is )?trapped|leg trapped|hugging .{0,10}thigh/, "single-leg"],
  [/double leg/, "double-leg"],
  [/mount/, "mount-base"],
  [/knee on (the )?belly/, "knee-on-belly"],
  [/chest pressure|shoulder pressure|chest on|weight on (your|my) (chest|shoulders)/, "chest-pressure"],
  [/near hip|hand on (your|my|the) hip/, "near-hip-block"],
  [/turtle/, "turtle-ride"],
  [/arm isolated|arm trapped|trapped arm|arm pinned|arm extended/, "arm-isolated"],
  [/frame on .{0,8}neck|frames on neck/, "frame-neck"],
  [/frame on .{0,8}hip/, "frame-hip"],
  [/frame on .{0,8}bicep/, "frame-bicep"],
  [/elbow[- ]knee|elbows? (tight )?(to|inside) the knees/, "elbow-knee-connection"],
  [/inside position|arms inside|elbows inside/, "inside-position"],
  [/legs pinned|legs locked|legs trapped/, "leg-entanglement"],
];

export function needsFromRequires(requires: string[], state?: MicroState): Need[] {
  const out: Need[] = [];
  const push = (need: Need) => {
    const key = JSON.stringify(need);
    if (!out.some(n => JSON.stringify(n) === key)) out.push(need);
  };
  for (const raw of requires) {
    const r = raw.trim();
    if (!r) continue;
    const t = r.toLowerCase();
    if (/^(none|space|a gap|gap|the referee is watching.*)$/.test(t)) continue;
    const by: Side = /\btheir\b|\bthey\b/.test(t) && !/\byour\b|\byou\b/.test(t) ? "them" : "you";

    if (/hips? (are )?(flat|on the mat)|shoulders (are )?flat|torso flat|they are flat|flat on the mat/.test(t)) {
      addBody(push, "them", "posture", "<=", 0.4, r, state);
      continue;
    }
    if (/weight (is )?(forward|on the (near|trapped) leg|on the heels|on the toes)|weight forward/.test(t)) {
      addBody(push, "them", "base", "<=", 0.55, r, state);
      continue;
    }
    if (/hips (are )?(mobile|free)|hips can (slide|move|follow|get|go)|your hips free|space to (post|step|slide)|a gap|space on one side|you have space/.test(t)) {
      addBody(push, "you", "mobility", ">=", 0.5, r, state);
      continue;
    }
    if (/base (behind|under)|free leg has a base|wide base|your base|both feet are on the mat|feet flat and close/.test(t)) {
      addBody(push, "you", "base", ">=", 0.45, r, state);
      continue;
    }
    if (/posture (is )?(up|tall|coming up)|tall posture|head above/.test(t)) {
      addBody(push, /\btheir\b|\bthey\b/.test(t) ? "them" : "you", "posture", ">=", 0.55, r, state);
      continue;
    }
    const headWho: Side = /\btheir head\b|\bthey\b/.test(t) ? "them" : "you";
    if (/head (is )?inside|head in the ribs|head tight/.test(t)) {
      addHead(push, headWho, "inside", r, state);
      continue;
    }
    if (/head (is )?outside/.test(t)) {
      addHead(push, headWho, "outside", r, state);
      continue;
    }
    if (/head (is )?(above|high)/.test(t)) {
      addHead(push, headWho, "above", r, state);
      continue;
    }
    if (/head (is )?(below|low|under)/.test(t)) {
      addHead(push, headWho, "below", r, state);
      continue;
    }
    if (/their leg (is )?trapped/.test(t)) {
      addControl(push, "you", "single-leg", 2, r, state);
      continue;
    }
    if (/legs pinned|legs locked|legs trapped|leg trapped|legs (are )?holding/.test(t)) {
      addControl(push, "them", "leg-entanglement", 2, r, state);
      continue;
    }
    if (/your hands are free|your arm is free|hands are free to frame|one arm is partly free|arm is free/.test(t)) {
      addNoControl(push, "them", "arm-isolated", r, state);
      continue;
    }
    if (/their hands (are )?not on your head|hands not on your head/.test(t)) {
      addNoControl(push, "them", "head-control", r, state);
      continue;
    }
    if (/lead hand is not on your wrist|hands? (are )?not on your wrist|grip is not on your wrist/.test(t)) {
      addNoControl(push, "them", "wrist-tie", r, state);
      continue;
    }
    if (/not (yet )?tied up|their hands are not locked|hands are not locked/.test(t)) {
      addNoControl(push, "them", "bodylock", r, state);
      continue;
    }
    if (/cannot clear the head|have two hands on the arm|arm is trapped inside|their near arm is controlled/.test(t)) {
      addControl(push, "you", "arm-isolated", 2, r, state);
      continue;
    }
    // Generic control keywords.
    for (const [re, kind] of CONTROL_WORDS) {
      if (!re.test(t)) continue;
      const minQuality: 1 | 2 | 3 = /deep|tight|locked|heavy|both|secure|set|full/.test(t) ? 2 : 1;
      addControl(push, by, kind, minQuality, r, state);
      break;
    }
  }
  return out;
}

function addControl(push: (n: Need) => void, by: Side, control: ControlKind, minQuality: 1 | 2 | 3, why: string, state?: MicroState): void {
  const need: Need = { kind: "control", by, control, minQuality, why };
  if (state) need.hard = needSatisfied(state, need);
  push(need);
}

function addNoControl(push: (n: Need) => void, by: Side, control: ControlKind, why: string, state?: MicroState): void {
  const need: Need = { kind: "no-control", by, control, why };
  if (state) need.hard = needSatisfied(state, need);
  push(need);
}

function addBody(push: (n: Need) => void, who: Side, dial: NeedDial, op: ">=" | "<=", value: number, why: string, state?: MicroState): void {
  const need: Need = { kind: "body", who, dial, op, value, why };
  if (state) need.hard = needSatisfied(state, need);
  push(need);
}

function addHead(push: (n: Need) => void, who: Side, is: Body["head"], why: string, state?: MicroState): void {
  const need: Need = { kind: "head", who, is, why };
  if (state) need.hard = needSatisfied(state, need);
  push(need);
}

// ---- effects -----------------------------------------------------------------------------------------------------

const CONTROL_BY_TAG: Record<string, ControlKind> = {
  "two-on-one": "two-on-one",
  "hand-fight": "wrist-tie",
  "pummel-underhook": "underhook",
  "collar-tie": "collar-tie",
  crossface: "crossface",
  "frame-neck": "frame-neck",
  "frame-hip": "frame-hip",
  "frame-bicep": "frame-bicep",
  "knee-shield": "knee-shield",
  reguard: "elbow-knee-connection",
  "isolate-arm": "arm-isolated",
  "pass-knee-slice": "knee-line-passed",
  "pass-leg-drag": "knee-line-passed",
  "pass-torreando": "knee-line-passed",
  "pass-over-under": "knee-line-passed",
  "pass-bodylock": "knee-line-passed",
  pass: "knee-line-passed",
  stack: "knee-line-passed",
  "back-take": "seatbelt",
  "front-headlock": "front-headlock",
  "snap-down": "front-headlock",
  "base-out": "inside-position",
};

/** Micro-state changes implied by an action, used when an option/threat has no authored effects. */
export function deriveEffects(tag: string, name: string, kind: Option["kind"] | "threat" | "micro", by: Side = "you"): Effect[] {
  const out: Effect[] = [];
  const other: Side = by === "you" ? "them" : "you";
  const gain = (control: ControlKind, quality: 1 | 2 | 3 = 2) => out.push({ kind: "gain", by, control, quality });
  const dial = (who: Side, d: NeedDial, delta: number) => out.push({ kind: "dial", who, dial: d, delta });
  const lose = (who: Side, control: ControlKind) => out.push({ kind: "lose", by: who, control });

  if (tag === "finish") {
    const grip = submissionControl(name);
    if (grip) gain(grip, 2);
    if (/armbar|kimura|americana|omoplata|triangle/.test(name.toLowerCase())) gain("arm-isolated", 2);
    if (/heel|kneebar|knee ?bar|toe ?hold|estela|estima|slicer/.test(name.toLowerCase())) gain("heel-exposed", 2);
    return out;
  }
  const known = CONTROL_BY_TAG[tag];
  if (known) gain(known, 2);

  switch (tag) {
    case "strip-grip":
      lose(other, "wrist-tie");
      lose(other, "two-on-one");
      dial(by, "mobility", 0.08);
      break;
    case "posture-up":
      dial(by, "posture", 0.2);
      dial(by, "base", 0.08);
      break;
    case "break-posture":
      dial(other, "posture", -0.18);
      dial(other, "base", -0.06);
      break;
    case "base-out":
      dial(by, "base", 0.2);
      dial(by, "square", 0.05);
      break;
    case "switch-base":
      dial(by, "base", 0.14);
      dial(by, "square", 0.1);
      break;
    case "shrimp":
      dial(by, "mobility", 0.18);
      lose(other, "near-hip-block");
      break;
    case "bridge":
      dial(by, "mobility", 0.08);
      dial(by, "base", 0.1);
      dial(other, "posture", -0.1);
      break;
    case "turn-in":
    case "turn-away":
    case "granby":
    case "sit-out":
      dial(by, "mobility", 0.14);
      lose(other, "crossface");
      break;
    case "pressure":
      dial(by, "pressure", 0.14);
      dial(other, "posture", -0.08);
      break;
    case "angle-off":
      dial(by, "square", -0.12);
      dial(by, "mobility", 0.08);
      break;
    case "stand-up":
      dial(by, "posture", 0.14);
      dial(by, "base", 0.12);
      lose(other, "mount-base");
      lose(other, "knee-on-belly");
      lose(other, "chest-pressure");
      break;
    case "sprawl":
      dial(by, "base", 0.16);
      lose(other, "single-leg");
      lose(other, "double-leg");
      break;
    case "crossface":
      dial(by, "pressure", 0.1);
      dial(other, "posture", -0.1);
      break;
    case "defend-neck":
      lose(other, "rnc-grip");
      lose(other, "guillotine-grip");
      lose(other, "triangle-lock");
      break;
    case "two-on-one-choking-hand":
      lose(other, "rnc-grip");
      lose(other, "guillotine-grip");
      break;
    case "hide-heel":
      lose(other, "heel-exposed");
      dial(by, "mobility", 0.06);
      break;
    case "hide-arm":
      dial(by, "posture", 0.04);
      lose(other, "arm-isolated");
      break;
    case "tuck-chin":
      dial(by, "posture", 0.05);
      lose(other, "guillotine-grip");
      lose(other, "rnc-grip");
      break;
    case "knee-shield":
      gain("knee-shield", 2);
      dial(other, "posture", -0.06);
      dial(by, "mobility", 0.08);
      break;
    case "isolate-arm":
      gain("arm-isolated", 2);
      break;
    case "back-take":
      gain("seatbelt", 2);
      dial(other, "posture", -0.12);
      break;
    case "level-change":
      if (/single/.test(name.toLowerCase())) gain("single-leg", 2);
      else if (/double/.test(name.toLowerCase())) gain("double-leg", 2);
      dial(by, "pressure", 0.1);
      break;
    case "sweep":
    case "sweep-hip-bump":
    case "sweep-scissor":
    case "sweep-butterfly":
      dial(other, "base", -0.18);
      dial(other, "posture", -0.06);
      break;
    case "pass":
    case "pass-knee-slice":
    case "pass-leg-drag":
    case "pass-torreando":
    case "pass-over-under":
    case "pass-bodylock":
    case "stack":
      dial(by, "pressure", 0.14);
      dial(other, "mobility", -0.12);
      break;
    case "pull":
      dial(other, "base", -0.08);
      break;
    case "push":
      dial(other, "base", -0.06);
      dial(other, "posture", 0.04);
      break;
    case "circle":
      dial(by, "square", -0.05);
      dial(by, "mobility", 0.05);
      break;
    default:
      if (kind === "escape" || kind === "retention") dial(by, "mobility", 0.08);
      break;
  }
  return out;
}

export function deriveFailEffects(effects: Effect[], effort: number, by: Side = "you"): Effect[] {
  const out: Effect[] = [];
  const key = effects.find(e => e.kind === "gain");
  if (key && key.kind === "gain") out.push({ kind: "lose", by: key.by, control: key.control });
  out.push({ kind: "dial", who: by, dial: "fatigue", delta: Math.max(0.03, effort * 0.5) });
  return out;
}

// ---- forces ------------------------------------------------------------------------------------------------------

/** Readable force arrows for an action, used when no annotation supplies them. */
export function forcesFor(tag: string, name = "", by: Side = "you"): Force[] {
  const t = `${tag} ${name}`.toLowerCase();
  const f = (from: Force["from"], on: Force["on"], dir: Force["dir"], magnitude: number, label: string): Force => ({ by, from, on, dir, magnitude, label });
  if (tag.startsWith("pass-") || tag === "pass" || tag === "stack") {
    return [
      f("near-knee", "near-leg", "drive-forward", 0.75, "knee driving across the thigh"),
      f("near-hip", "near-hip", "drive-down", 0.55, "weight pinning the near hip"),
    ];
  }
  if (tag === "finish") {
    if (/heel|kneebar|knee ?bar|toe|estima|slicer/.test(t)) return [f("near-wrist", "near-heel", "twist", 0.85, "hands rotating the heel")];
    if (/armbar|arm bar|omoplata|triangle/.test(t)) return [f("hips", "near-elbow", "lift", 0.8, "hips lifting into the elbow")];
    if (/kimura|americana|wrist/.test(t)) return [f("near-wrist", "near-wrist", "twist", 0.85, "figure-four rotating the arm")];
    return [f("near-arm", "neck", "squeeze", 0.85, "forearm closing on the neck")];
  }
  if (tag === "crossface") return [f("near-shoulder", "chin", "drag-across", 0.8, "shoulder driving across the jaw")];
  if (tag === "pressure") return [f("chest", "chest", "drive-down", 0.7, "chest weight settling")];
  if (tag === "snap-down" || tag === "break-posture") return [f("near-arm", "neck", "drive-down", 0.7, "hand snapping the head down")];
  if (tag === "level-change") return [f("near-shoulder", "near-leg", "drive-forward", 0.75, "shoulder driving into the leg")];
  if (tag.startsWith("sweep")) return [f("near-leg", "far-leg", "lift", 0.7, "hook lifting the far leg")];
  if (tag === "back-take") return [f("near-arm", "far-shoulder", "pull-in", 0.6, "seatbelt pulling the back in")];
  if (tag === "frame-neck" || tag === "frame-hip" || tag === "frame-bicep") return [f("near-arm", tag === "frame-neck" ? "neck" : tag === "frame-hip" ? "near-hip" : "near-arm", "push-away", 0.55, "frame holding the weight off")];
  if (tag === "shrimp" || tag === "bridge") return [f("hips", "hips", "push-away", 0.6, "hips escaping")];
  if (tag === "base-out" || tag === "switch-base") return [f("far-leg", "far-leg", "push-away", 0.5, "base widening")];
  if (tag === "grip" || tag === "hand-fight" || tag === "two-on-one" || tag === "collar-tie" || tag === "pummel-underhook" || tag === "strip-grip") {
    return [f("near-wrist", "near-wrist", "pull-in", 0.5, "grip fighting")];
  }
  return [f("chest", "chest", "drive-forward", 0.5, "forward pressure")];
}

// ---- option and threat defaults ----------------------------------------------------------------------------------

export interface OptionContext {
  situation?: Situation;
  state?: MicroState;
  threats?: Threat[];
  blocked?: Blocked[];
}

export function deriveOptionSim(option: Option, ctx: OptionContext = {}): OptionSim {
  const tag = tagForOption(option);
  const needs = needsFromRequires(option.requires, ctx.state);
  const effects = deriveEffects(tag, option.name, option.kind, "you");
  const effort = effortFor(option.kind, option.name);
  const counters: ActionTag[] = [];
  for (const t of ctx.threats ?? []) counters.push(tagForThreat(t));
  for (const b of ctx.blocked ?? []) counters.push(tagForBlocked(b));
  return {
    optionId: option.id,
    tag,
    needs,
    effects,
    failEffects: deriveFailEffects(effects, effort),
    counteredBy: countersFor(tag, counters),
    forces: forcesFor(tag, option.name, "you"),
    beats: beatsFor(option.kind, option.name),
    effort,
  };
}

export function deriveThreatSim(threat: Threat, answers: Option[] = []): ThreatSim {
  const tag = tagForThreat(threat);
  const counters: ActionTag[] = answers.map(a => tagForOption(a));
  const needs: Need[] = [];
  const n = threat.name.toLowerCase();
  const pushNeed = (control: ControlKind, why: string) => needs.push({ kind: "control", by: "them", control, minQuality: 2, why });
  if (/kimura|figure[- ]?four/.test(n)) pushNeed("kimura-grip", threat.name);
  else if (/rnc|rear naked|choke/.test(n)) pushNeed("rnc-grip", threat.name);
  else if (/guillotine/.test(n)) pushNeed("guillotine-grip", threat.name);
  else if (/armbar/.test(n)) pushNeed("armbar-fulcrum", threat.name);
  else if (/triangle/.test(n)) pushNeed("triangle-lock", threat.name);
  else if (/heel|kneebar|toe hold|estima|slicer/.test(n)) pushNeed("heel-exposed", threat.name);
  else if (/underhook/.test(n)) pushNeed("underhook", threat.name);
  else if (/head control|collar tie/.test(n)) pushNeed("head-control", threat.name);
  else if (/wrist/.test(n)) pushNeed("wrist-tie", threat.name);
  else if (/ankle/.test(n)) pushNeed("single-leg", threat.name);
  else if (/back|seatbelt|hooks/.test(n) && !/hook sweep|butterfly/.test(n)) pushNeed("seatbelt", threat.name);
  return {
    threatId: threat.id,
    tag,
    needs,
    counteredBy: countersFor(tag, counters),
    forces: forcesFor(tag, threat.name, "them"),
    effort: effortFor("threat", threat.name),
  };
}

function beatsFor(kind: Option["kind"], name: string): 1 | 2 | 3 {
  if (kind === "submission") return /finish|extend|lock|tighten|sink/.test(name.toLowerCase()) ? 2 : 2;
  if (kind === "pass" || kind === "sweep" || kind === "back-take") return 2;
  if (kind === "transition" && /mount|back|knee on belly/.test(name.toLowerCase())) return 2;
  return 1;
}

function effortFor(kind: Option["kind"] | "threat", name: string): number {
  if (kind === "wait" || kind === "reset") return 0;
  if (kind === "grip" || kind === "frame" || kind === "posture") return 0.05;
  if (kind === "off-balance") return 0.08;
  if (kind === "takedown" || kind === "throw") return 0.22;
  if (kind === "pass" || kind === "sweep") return 0.18;
  if (kind === "submission") return /finish|extend/.test(name.toLowerCase()) ? 0.2 : 0.12;
  if (kind === "escape") return 0.16;
  if (kind === "retention") return 0.08;
  if (kind === "back-take") return 0.15;
  if (kind === "threat") return /pass|sweep|shot|takedown/.test(name.toLowerCase()) ? 0.18 : 0.12;
  return 0.08;
}

export function countersFor(tag: ActionTag, extra: ActionTag[] = []): ActionTag[] {
  const set = new Set<ActionTag>([...(GENERIC_COUNTERS[tag] ?? []), ...extra]);
  if (tag.startsWith("pass-")) for (const t of GENERIC_COUNTERS.pass ?? []) set.add(t);
  if (tag.startsWith("sweep-")) for (const t of GENERIC_COUNTERS.sweep ?? []) set.add(t);
  set.delete(tag);
  return [...set];
}

// ---- micro applicability and role model --------------------------------------------------------------------------

/**
 * The coarse role the learner occupies in a situation. Standing and entangled are separate from top/bottom because
 * the same grip (underhook, frame) works standing or on the ground but not across the boundary.
 */
export type SituationRole = "standing" | "top" | "bottom" | "scramble" | "entangled";

const LEG_FAMILIES: Record<string, true> = {
  ashi: true, saddle: true, slx: true, xguard: true, fifty: true, kguard: true, dlr: true,
};

/** Families whose bottom-role actions are valid escapes from underneath a pass. */
const SUB_FAMILIES: Record<string, true> = {
  closed: true, open: true, butterfly: true, halfg: true, dlr: true, kguard: true, xguard: true, slx: true,
  ashi: true, fifty: true, saddle: true, side: true, mount: true, back: true, kesa: true, "kuzure-kesa": true,
  "ushiro-kesa": true, ns: true, kob: true, turtle: true,
};

/** Roles that a position id (or a `where` prefix) stands for. */
export function rolesOfPosition(positionId: string): SituationRole[] {
  const family = familyOf(positionId);
  const role = roleOf(positionId);
  const out: SituationRole[] = [];
  if (family === "stand" || family === "fh") out.push("standing");
  if (role === "top") out.push("top");
  else if (role === "bottom") out.push("bottom");
  else if (!out.includes("standing")) out.push("scramble");
  if (LEG_FAMILIES[family]) out.push("entangled");
  if (family === "turtle" && !out.includes("scramble")) out.push("scramble");
  if (family === "fifty") out.push("scramble");
  return [...new Set(out)];
}

/** Roles implied by one `where` prefix. Empty means the prefix is too broad to decide; it is then matched by id. */
function rolesOfWhere(prefix: string): SituationRole[] {
  const trimmed = prefix.replace(/\.$/, "");
  const parts = trimmed.split(".");
  const family = parts[0] ?? "";
  const last = parts[parts.length - 1] ?? "";
  const roles: SituationRole[] = [];
  if (family === "stand" || family === "fh") roles.push("standing");
  if (last === "top") roles.push("top");
  else if (last === "bottom") roles.push("bottom");
  else if (last === "neutral") roles.push("scramble");
  else if (family === "pass") roles.push("top");
  if (LEG_FAMILIES[family] ?? false) roles.push("entangled");
  if (family === "turtle") roles.push("scramble");
  if (family === "fifty") roles.push("scramble");
  return [...new Set(roles)];
}

/**
 * A micro action applies when one of its explicit `where` prefixes matches the authored situation/position id AND
 * the role that prefix implies intersects the acting side's role. The opponent's role is the inverse of the
 * learner's top/bottom role; standing, scramble and entangled are shared. This is why a bottom player is never
 * offered a top-only setup such as "posture up" or "base out".
 */
export function microApplies(action: MicroAction, situation: Situation, side: Side = "you"): boolean {
  if (!action.where?.length) return false;
  const roles = rolesOfPosition(situation.positionId);
  if (side === "you") {
    for (const prefix of action.where) {
      if (!situation.positionId.startsWith(prefix) && !situation.id.startsWith(prefix)) continue;
      const implied = rolesOfWhere(prefix);
      if (implied.length === 0 || implied.some(role => roles.includes(role))) return true;
    }
    return false;
  }
  // The opponent's position is the mirror of the learner's: the same family, opposite top/bottom role.
  // Prefixes describe the learner's position id, so match by family and the inverted role, not by startsWith.
  const partnerRoles = roles.map(role => (role === "top" ? "bottom" : role === "bottom" ? "top" : role));
  const family = familyOf(situation.positionId);
  for (const prefix of action.where) {
    const implied = rolesOfWhere(prefix);
    const explicit = implied.filter(role => role === "top" || role === "bottom");
    // A `.top`/`.bottom` prefix is decisive: sharing the standing or scramble role does not let the other side
    // use it. Only a prefix with no explicit side may match by the shared posture role.
    if (explicit.length ? !explicit.some(role => partnerRoles.includes(role)) : !implied.some(role => partnerRoles.includes(role))) continue;
    // A pass is the learner's top position; the defender under it still gets the whole bottom escape library
    // (reguard, shrimp, frames), not just actions authored with a `pass.` prefix.
    const passDefence = family === "pass" && implied.includes("bottom") && (SUB_FAMILIES[familyOf(prefix)] ?? false);
    if (familyOf(prefix) === family || passDefence) return true;
  }
  return false;
}

/** Mirror a generic micro action to the other athlete: his grips, his posture, his fatigue. */
export function microForSide(action: MicroAction, side: Side): MicroAction {
  if (side === "you") return action;
  return {
    ...action,
    needs: action.needs.map(need =>
      need.kind === "control" || need.kind === "no-control"
        ? { ...need, by: need.by === "you" ? "them" as Side : "you" as Side }
        : { ...need, who: need.who === "you" ? "them" as Side : "you" as Side }),
    effects: action.effects.map(effect =>
      effect.kind === "gain" || effect.kind === "lose"
        ? { ...effect, by: effect.by === "you" ? "them" as Side : "you" as Side }
        : { ...effect, who: effect.who === "you" ? "them" as Side : "you" as Side }),
  };
}

const CHOKE_CONTROLS: Record<string, true> = {
  "rnc-grip": true, "guillotine-grip": true, "triangle-lock": true, "darce-grip": true, "anaconda-grip": true,
  "front-headlock": true,
};

/** Does one effect change the current state at all? Magnitudes are compared against near-saturation dials. */
export function effectChanges(effect: Effect, state: MicroState): boolean {
  if (effect.kind === "gain") {
    return controlQuality(state, effect.by, effect.control) < effect.quality;
  }
  if (effect.kind === "lose") {
    return controlQuality(state, effect.by, effect.control) > 0;
  }
  if (effect.kind === "dial") {
    const v = state[effect.who][effect.dial];
    return effect.delta > 0 ? v < 0.8 : effect.delta < 0 ? v > 0.2 : false;
  }
  return state[effect.who].head !== effect.to;
}

/** The primary effect is the one the action is actually for: a posture dial outweighs a cleanup `lose`, while a
 * quality-style control gain outweighs a small posture nudge. */
export function microPrimaryEffect(action: MicroAction): Effect {
  const weight = (effect: Effect): number => {
    if (effect.kind === "gain") return 0.1 * effect.quality;
    if (effect.kind === "lose") return 0.08;
    if (effect.kind === "dial") return Math.abs(effect.delta);
    return 0.05;
  };
  return action.effects.reduce((best, effect) => weight(effect) > weight(best) ? effect : best, action.effects[0]!);
}

/**
 * Is this setup worth offering right now? A micro whose control effect already exists, whose dial is already
 * saturated, or whose only purpose (chin tuck / neck defence) has no choke to defend is a wasted move. Filtering
 * no-ops is what stops "Posture up" appearing while the athlete is already postured and "Tuck the chin" against
 * no choke.
 */
export function microUseful(action: MicroAction, state: MicroState, side: Side = "you"): boolean {
  if (!action.effects.length) return false;
  const other: Side = side === "you" ? "them" : "you";
  if (action.id === "micro.tuck-chin" || action.id === "micro.defend-neck") {
    if (!state.controls.some(c => c.by === other && CHOKE_CONTROLS[c.kind] === true)) return false;
  }
  if (action.id === "micro.stand-up") {
    const pinning: ControlKind[] = ["mount-base", "knee-on-belly", "chest-pressure", "turtle-ride", "body-triangle", "crossface"];
    if (pinning.some(control => controlQuality(state, other, control) > 0)) return false;
  }
  const primary = microPrimaryEffect(action);
  if (primary.kind === "gain" || primary.kind === "lose") {
    return action.effects.some(effect => (effect.kind === "gain" || effect.kind === "lose") && effectChanges(effect, state));
  }
  if (primary.kind === "dial") {
    if (effectChanges(primary, state)) return true;
    return action.effects.some(effect => (effect.kind === "gain" || effect.kind === "lose") && effectChanges(effect, state));
  }
  return effectChanges(primary, state);
}

/** Stable identity for the shape of an effect list, ignoring magnitudes and ordering. */
export function effectsSignature(effects: Effect[]): string {
  return effects.map(effect => {
    if (effect.kind === "gain") return `g:${effect.by}:${effect.control}:${effect.quality}`;
    if (effect.kind === "lose") return `l:${effect.by}:${effect.control}`;
    if (effect.kind === "dial") return `d:${effect.who}:${effect.dial}:${effect.delta > 0 ? "+" : "-"}`;
    return `h:${effect.who}:${effect.to}`;
  }).sort().join(";");
}

/** Stable identity for "same action": tag plus the control/dial shape of its effects, ignoring magnitudes. */
export function microSignature(action: MicroAction): string {
  return `${action.tag}|${effectsSignature(action.effects)}`;
}

/** The submission control family a finish acts on. Used by the staged resolver and by the UI's lock readout. */
export function submissionControl(name: string, tag = ""): ControlKind | null {
  const n = `${name} ${tag}`.toLowerCase();
  if (/arm[- ]?triangle|kata[- ]?gatame|head[- ]and[- ]arm|waki[- ]?gatame/.test(n)) return "arm-isolated";
  if (/triangle/.test(n)) return "triangle-lock";
  if (/omoplata/.test(n)) return "arm-isolated";
  if (/armbar|arm bar|juji[- ]?gatame/.test(n)) return "armbar-fulcrum";
  if (/kimura|americana|ude[- ]?garami/.test(n)) return "kimura-grip";
  if (/guillotine/.test(n)) return "guillotine-grip";
  if (/d'?arce/.test(n)) return "darce-grip";
  if (/anaconda/.test(n)) return "anaconda-grip";
  if (/rear naked|\brnc\b|short choke|bow and arrow|choke/.test(n) && !/leg|heel|slicer/.test(n)) return "rnc-grip";
  if (/heel|kneebar|knee ?bar|toe ?hold|estima|slicer|leg ?lock|ankle|calf/.test(n)) return "heel-exposed";
  if (/front.?headlock/.test(n)) return "front-headlock";
  return null;
}

// ---- merge annotations with defaults -----------------------------------------------------------------------------

/**
 * Fill every missing situation/option/threat with its derived default. Annotated entries win by id. Micro actions
 * have no defaults: they are authored content.
 */
export function buildSim(world: World, sim: SimAnnotations): SimAnnotations {
  const situationSimById = new Map(sim.situations.map(s => [s.situationId, s]));
  const situations = [...sim.situations];
  const states = new Map<string, MicroState>();
  for (const s of world.situations) {
    const authored = situationSimById.get(s.id);
    if (authored) {
      states.set(s.id, authored.state);
      continue;
    }
    const derived = deriveSituationSim(s);
    situations.push(derived);
    states.set(s.id, derived.state);
  }

  const threatsFrom = new Map<string, Threat[]>();
  const blockedFrom = new Map<string, Blocked[]>();
  for (const t of world.threats) {
    const list = threatsFrom.get(t.from);
    if (list) list.push(t); else threatsFrom.set(t.from, [t]);
  }
  for (const b of world.blocked) {
    const list = blockedFrom.get(b.from);
    if (list) list.push(b); else blockedFrom.set(b.from, [b]);
  }

  const optionSimById = new Map(sim.options.map(o => [o.optionId, o]));
  const situationById = new Map(world.situations.map(s => [s.id, s]));
  const options = [...sim.options];
  for (const o of world.options) {
    if (optionSimById.has(o.id)) continue;
    const from = situationById.get(o.from);
    options.push(deriveOptionSim(o, {
      ...(from ? { situation: from } : {}),
      ...(states.has(o.from) ? { state: states.get(o.from)! } : {}),
      threats: threatsFrom.get(o.from) ?? [],
      blocked: blockedFrom.get(o.from) ?? [],
    }));
  }

  const optionById = new Map(world.options.map(o => [o.id, o]));
  const threatSimById = new Map(sim.threats.map(t => [t.threatId, t]));
  const threats = [...sim.threats];
  for (const t of world.threats) {
    if (threatSimById.has(t.id)) continue;
    const answers = t.answers.map(id => optionById.get(id)).filter((o): o is Option => !!o);
    threats.push(deriveThreatSim(t, answers));
  }
  return { situations, options, threats, micro: sim.micro };
}
