/**
 * Opponent AI for the cerebral roll. A utility policy over the authored threats (its attacks) and the generic
 * micro-action library (its grip fighting, frames, pressure, posture and base work). Style biases the utility;
 * level controls how well it reads the learner's telegraphed multi-beat actions and how often it picks the counter.
 *
 * While one athlete is mid-submission the policy changes character: the defender selects a real early counter or
 * late escape for that submission, and the attacker keeps working the same finish. That is what makes the staged
 * resolver's "each beat the defender picks a defense" true for both sides of the roll.
 *
 * It only picks legal actions under the current ruleset. `intent()` is deterministic: the Roll view calls it every
 * beat to show what the opponent is pushing at before the learner commits. All opponent-facing prose goes through
 * `text.ts`, so the UI never shows a second-person coaching cue as his action.
 */
import type { Threat, World } from "../rpg/types.ts";
import { indexWorld, pickWeighted, type WorldIndex } from "../rpg/engine.ts";
import { roleOf } from "./score.ts";
import { controlQuality, forcesFor, microApplies, microForSide, microSignature, microUseful, tagForThreat } from "./defaults.ts";
import { actionAllowed, kindFromTagName } from "./roles.ts";
import { DEFENSE_NAME, opponentForce, opponentIntentText, thirdPersonName, toThirdPerson } from "./text.ts";
import type {
  ActionTag, ControlKind, Force, MicroAction, MicroState, OpponentLevel, OpponentStyle, SimAnnotations, ThreatSim,
} from "./types.ts";
import type { Ruleset } from "../types.ts";

/** A submission currently being worked, from the engine's staged resolver. */
export interface FinishContext {
  by: "you" | "them";
  control: ControlKind;
  name: string;
  tag: ActionTag;
  /** 1 = entry secured, 2 = locked, 3 = finishing attempt. */
  stage: 1 | 2 | 3;
  early: ActionTag[];
  late: ActionTag[];
  terminalTo?: string;
  optionId?: string;
  threatId?: string;
}

export interface OpponentContext {
  world: World;
  sim: SimAnnotations;
  situationId: string;
  state: MicroState;
  style: OpponentStyle;
  level: OpponentLevel;
  ruleset: Ruleset;
  rng: { next(): number };
  /** The learner's multi-beat action, visible before it lands. */
  telegraph?: { tag: ActionTag; counteredBy: ActionTag[]; name: string };
  /** A staged submission. The defender picks a stage-appropriate defense; the attacker keeps the finish. */
  finish?: FinishContext;
  /** Opponent-perspective position value 0..1, used to price his threats and micro effects. */
  value?: (situationId: string) => number;
  ix?: WorldIndex;
}

export interface OpponentCandidate {
  source: "threat" | "micro";
  id: string;
  name: string;
  tag: ActionTag;
  /** Utility weight before the weighted pick. */
  weight: number;
  threat?: Threat;
  threatSim?: ThreatSim;
  micro?: MicroAction;
  forces: Force[];
  intent: string;
  /** Set by forced what-if beats; not used by the policy. */
  forceTag?: string;
  /** A synthesized stage-appropriate defense for the submission the learner is working. */
  defense?: boolean;
}

export type OpponentAction = OpponentCandidate;

const READ_CHANCE: Record<OpponentLevel, number> = { beginner: 0.12, equal: 0.45, advanced: 0.88 };

/** Ruleset legality for opponent actions. Conservative: illegal-for-white-belt submissions are never chosen there. */
export function actionLegal(ruleset: Ruleset, name: string, tag: string): boolean {
  const n = `${name} ${tag}`.toLowerCase();
  if (/\bslam\b|slamming|suplex/.test(n)) return false;
  if (ruleset === "adcc") return true;
  const legFinish = /heel ?hook|knee ?bar|kneebar|toe ?hold|estima|slicer|\breap\b/.test(n);
  const ankleLock = /straight ankle|ankle ?lock|foot ?lock/.test(n);
  const flying = /jump(ing)? guard|flying (scissor|triangle|armbar)|flying/.test(n);
  if (legFinish || flying) return false;
  if (ruleset === "ibjjf-white" && ankleLock) return false;
  return true;
}

/** Rough opponent utility of a micro's state change: his grips, his posture, the learner's lost structure. */
function microUtility(micro: MicroAction, state: MicroState): number {
  let value = 0;
  for (const effect of micro.effects) {
    if (effect.kind === "gain" && effect.by === "them") value += 0.08 * effect.quality;
    else if (effect.kind === "lose" && effect.by === "you") value += 0.06;
    else if (effect.kind === "dial") {
      const positive = effect.delta > 0;
      if (effect.who === "them" && (effect.dial === "pressure" || effect.dial === "posture" || effect.dial === "base")) value += positive ? 0.04 * effect.delta : 0;
      if (effect.who === "you" && (effect.dial === "posture" || effect.dial === "base" || effect.dial === "mobility")) value += positive ? 0 : 0.04 * -effect.delta;
    }
  }
  const current = state.them;
  return value + 0.02 * (1 - current.posture);
}

/**
 * Situational priorities, not just style: a bottom guard player should break posture and grip a wrist before he
 * tucks his chin for no reason, and a top pin should crossface/pressure before it frames.
 */
function situationalPriority(c: OpponentCandidate, state: MicroState, learnerRole: "top" | "bottom" | "neutral"): number {
  const tag = c.tag;
  const opponentBottom = learnerRole === "top";
  const opponentTop = learnerRole === "bottom";
  if (opponentBottom) {
    if (tag === "break-posture") return 2.2 + 1.2 * Math.max(0, state.you.posture - 0.3);
    if (tag === "hand-fight" || tag === "strip-grip") return 1.6 + (controlQuality(state, "you", "wrist-tie") > 0 ? 1 : 0);
    if (tag.startsWith("sweep")) return 1.3 + 0.7 * (1 - state.you.base);
    if (tag === "pummel-underhook" || tag === "inside-position" || tag === "back-take") return 1.5;
    if (tag === "frame-neck" || tag === "frame-hip" || tag === "frame-bicep" || tag === "shrimp" || tag === "bridge" || tag === "turn-in" || tag === "turn-away" || tag === "reguard" || tag === "elbow-knee" || tag === "knee-shield") return 1.2;
    if (tag === "tuck-chin" || tag === "defend-neck" || tag === "hide-arm") return 0.4;
    if (tag === "pressure" || tag === "crossface" || tag === "mount-base" || tag === "knee-on-belly" || tag === "base-out") return 0.3;
  }
  if (opponentTop) {
    if (tag === "posture-up" || tag === "posture-in-guard") return 2.2 + 1.2 * (1 - state.them.posture);
    if (tag === "strip-grip" || tag === "hand-fight") return 1.8;
    if (tag === "base-out" || tag === "switch-base") return 1.3;
    if (tag === "back-take") return 2.3;
    if (tag.startsWith("pass") || tag === "stack") return 2.5;
    if (tag === "pressure" || tag === "crossface" || tag === "chest-pressure" || tag === "mount-base" || tag === "knee-on-belly") return 2.0;
    if (tag === "frame-neck" || tag === "frame-hip" || tag === "frame-bicep" || tag === "shrimp" || tag === "bridge" || tag === "reguard" || tag === "stand-up" || tag === "granby") return 0.6;
  }
  return 1;
}

function styleWeight(style: OpponentStyle, c: OpponentCandidate, learnerRole: "top" | "bottom" | "neutral"): number {
  const t = `${c.name} ${c.tag}`.toLowerCase();
  const opponentTop = learnerRole === "bottom";
  const opponentBottom = learnerRole === "top";
  const isPass = c.tag.startsWith("pass") || c.tag === "stack" || /pass|knee slice|leg drag|torreando|over-under|stack/.test(t);
  const isSweep = c.tag.startsWith("sweep") || /sweep|reversal|elevat/.test(t);
  const isSub = c.tag === "finish" || /submission|choke|armbar|kimura|triangle|guillotine|heel|ankle|lock/.test(t);
  const isTakedown = c.tag === "level-change" || /takedown|shot|single leg|double leg|snap ?down|sprawl/.test(t);
  const isBack = c.tag === "back-take" || /back take|seatbelt|hooks/.test(t);
  const isReguard = c.tag === "reguard" || /reguard|recover|frame|shrimp|bridge|escape|turn in/.test(t);
  const isLeg = /entangle|ashi|saddle|50\/50|heel|leg ?lock|slx|x-guard/.test(t);
  const isPressure = c.tag === "pressure" || c.tag === "crossface" || /pressure|crossface|stack|chest|shoulder|drive/.test(t);
  const isStand = c.tag === "stand-up" || /stand.?up|technical stand/.test(t);

  switch (style) {
    case "pressure-passer": {
      let w = 1;
      if (isPass || isPressure || c.tag === "crossface" || c.tag === "stack") w *= 2.4;
      if (isSweep || isReguard) w *= opponentBottom ? 0.55 : 0.4;
      if (isSub) w *= 1.15;
      if (isBack) w *= 1.2;
      if (opponentTop) w *= 1.15;
      return w;
    }
    case "guard-player": {
      let w = 1;
      if (isSweep || isSub || isBack) w *= opponentBottom ? 2.4 : 1.05;
      if (isReguard) w *= opponentBottom ? 2.1 : 0.6;
      if (isPass) w *= opponentTop ? 1.35 : 0.55;
      if (isLeg) w *= 1.3;
      if (isStand) w *= 0.8;
      return w;
    }
    case "wrestler": {
      let w = 1;
      if (isTakedown || isStand) w *= 2.4;
      if (c.tag === "front-headlock" || c.tag === "sprawl" || c.tag === "snap-down") w *= 2.1;
      if (isSub) w *= 0.9;
      if (isSweep) w *= 0.8;
      return w;
    }
    case "leg-locker": {
      let w = 1;
      if (isLeg) w *= 2.8;
      if (isSub && isLeg) w *= 1.3;
      if (isPass) w *= 0.8;
      if (isTakedown) w *= 0.6;
      return w;
    }
    case "balanced": return 1;
  }
}

/** Stage-appropriate defenses synthesized from the submission's counters. */
function defenseCandidates(finish: FinishContext): OpponentCandidate[] {
  const tags = finish.stage >= 3 ? finish.late : finish.early;
  return [...new Set(tags)].slice(0, 5).map(tag => {
    const name = DEFENSE_NAME[tag] ?? tag.replace(/-/g, " ");
    return {
      source: "micro",
      id: `defense.${tag}`,
      name: thirdPersonName(name),
      tag,
      weight: 7 + (finish.stage >= 3 ? 4 : 0),
      forces: forcesFor(tag, name, "them"),
      intent: `He fights the ${finish.name.toLowerCase()}: ${name.toLowerCase()}.`,
      defense: true,
    };
  });
}

export function opponentCandidates(ctx: OpponentContext): OpponentCandidate[] {
  const ix = ctx.ix ?? indexWorld(ctx.world);
  const sit = ix.sit.get(ctx.situationId);
  if (!sit) return [];
  const role = roleOf(sit.positionId);
  const threatSimById = new Map(ctx.sim.threats.map(t => [t.threatId, t]));
  const read = READ_CHANCE[ctx.level];
  const out: OpponentCandidate[] = [];
  const defending = ctx.finish?.by === "you";
  const attacking = ctx.finish?.by === "them";
  if (ctx.finish && defending) out.push(...defenseCandidates(ctx.finish));
  for (const threat of ix.threatsFrom.get(ctx.situationId) ?? []) {
    const sim = threatSimById.get(threat.id);
    const tag = sim?.tag ?? tagForThreat(threat);
    if (!actionLegal(ctx.ruleset, threat.name, tag)) continue;
    if (!actionAllowed({ kind: kindFromTagName(tag, threat.name), tag, name: threat.name }, sit.positionId, "them")) continue;
    const candidate: OpponentCandidate = {
      source: "threat",
      id: threat.id,
      name: thirdPersonName(threat.name),
      tag,
      weight: Math.max(0.01, threat.weight),
      threat,
      ...(sim ? { threatSim: sim } : {}),
      forces: (sim?.forces ?? []).map(f => ({ ...f, label: toThirdPerson(f.label) })),
      intent: "",
    };
    candidate.weight *= styleWeight(ctx.style, candidate, role) * situationalPriority(candidate, ctx.state, role);
    if (ctx.value) candidate.weight *= 0.5 + 1.8 * ctx.value(threat.to);
    if (ctx.telegraph && ctx.telegraph.counteredBy.includes(tag)) {
      candidate.weight *= 1 + 2.5 + 6 * read;
    }
    if (defending) candidate.weight *= 0.55;
    if (attacking && ctx.finish?.threatId === threat.id) candidate.weight *= 8;
    candidate.intent = opponentIntentText(threat.name, tag, candidate.forces);
    out.push(candidate);
  }
  const seenMicros = new Set<string>();
  for (const m of ctx.sim.micro) {
    if (m.by !== "them" && m.by !== "both") continue;
    if (!microApplies(m, sit, "them")) continue;
    if (!actionAllowed({ tag: m.tag, name: m.name }, sit.positionId, "them")) continue;
    const flipped = microForSide(m, "them");
    if (!microUseful(flipped, ctx.state, "them")) continue;
    const signature = microSignature(flipped);
    if (seenMicros.has(signature)) continue;
    seenMicros.add(signature);
    if (!actionLegal(ctx.ruleset, m.name, m.tag)) continue;
    const forces = m.forces.map(opponentForce);
    const candidate: OpponentCandidate = {
      source: "micro",
      id: m.id,
      name: thirdPersonName(m.name),
      tag: m.tag,
      weight: 0.55 * styleWeight(ctx.style, { source: "micro", id: m.id, name: m.name, tag: m.tag, weight: 1, forces: [], intent: "" }, role)
        * situationalPriority({ source: "micro", id: m.id, name: m.name, tag: m.tag, weight: 1, forces: [], intent: "" }, ctx.state, role)
      * (1 + microUtility(flipped, ctx.state)),
      micro: flipped,
      forces,
      intent: opponentIntentText(m.name, m.tag, forces),
    };
    if (ctx.telegraph && ctx.telegraph.counteredBy.includes(m.tag)) candidate.weight *= 1 + 2 + 5 * read;
    if (defending) candidate.weight *= 0.6;
    out.push(candidate);
  }
  if (defending) {
    // The defined behaviour while a finish is being worked: the defender defends. Keep the synthesized early
    // counters and late escapes only, so every beat has a real answer to the submission.
    const defenses = out.filter(c => c.defense);
    if (defenses.length) return defenses;
  }
  if (attacking && ctx.finish) {
    const finish = ctx.finish;
    if (finish.terminalTo && !out.some(c => c.source === "threat" && ((finish.threatId && c.id === finish.threatId) || c.tag === finish.tag))) {
      out.unshift({
        source: "threat",
        id: `finish.${finish.control}`,
        name: thirdPersonName(finish.name),
        tag: finish.tag,
        weight: 20,
        forces: forcesFor(finish.tag, finish.name, "them"),
        intent: opponentIntentText(finish.name, finish.tag, []),
      });
    }
    const same = out.find(c => (finish.threatId && c.id === finish.threatId) || (c.tag === finish.tag && c.source === "threat"));
    if (same) {
      // The attacker keeps working the finish instead of wandering into an unrelated grip.
      return [same];
    }
  }
  if (out.length === 0) {
    out.push({
      source: "micro",
      id: "micro.fallback.pressure",
      name: "Settles his weight",
      tag: "pressure",
      weight: 1,
      forces: [{ by: "them", from: "chest", on: "chest", dir: "drive-down", magnitude: 0.5, label: "leaning his weight into you" }],
      intent: "He leans his weight into you and waits for you to move.",
    });
  }
  return out;
}

export function chooseOpponent(ctx: OpponentContext): OpponentAction {
  const list = opponentCandidates(ctx);
  // The level controls how sharply he concentrates on the best action: a beginner sprays, an advanced player
  // commits to the highest-utility threat.
  const exponent = ctx.level === "beginner" ? 0.6 : ctx.level === "advanced" ? 1.7 : 1.15;
  const idx = pickWeighted(list.map(c => Math.pow(Math.max(0.01, c.weight), exponent)), ctx.rng);
  return list[idx] ?? list[0]!;
}

export interface OpponentIntentView {
  text: string;
  forces: Force[];
  likely: { tag: ActionTag; name: string; p: number }[];
}

export interface OpponentPolicy {
  candidates(ctx: OpponentContext): OpponentCandidate[];
  choose(ctx: OpponentContext): OpponentAction;
  intent(ctx: OpponentContext): OpponentIntentView;
}

/** Named policy surface for callers that prefer an object over the free functions. */
export const opponentPolicy: OpponentPolicy = {
  candidates: opponentCandidates,
  choose: chooseOpponent,
  intent: opponentIntent,
};

export function opponentIntent(ctx: OpponentContext): OpponentIntentView {
  const list = opponentCandidates(ctx);
  if (list.length === 0) return { text: "He is not doing anything yet.", forces: [], likely: [] };
  const sorted = [...list].sort((a, b) => b.weight - a.weight);
  const top = sorted[0]!;
  // The UI shows the top four; normalize those four so the readout is a real distribution, not four slices of a
  // distribution that sums to one only after the invisible tail.
  const shown = sorted.slice(0, 4);
  const shownTotal = shown.reduce((s, c) => s + Math.max(0, c.weight), 0) || 1;
  // One entry per distinct action, not per tag: the mount has five different "finish" threats, and the readout
  // must show them as different attacks. Exact name+tag duplicates are merged.
  const byTag = new Map<string, { tag: ActionTag; name: string; p: number }>();
  for (const c of shown) {
    const p = Math.max(0, c.weight) / shownTotal;
    const key = `${c.tag}|${c.name}`;
    const hit = byTag.get(key);
    if (hit) hit.p += p;
    else byTag.set(key, { tag: c.tag, name: c.name, p });
  }
  return {
    text: top.intent,
    forces: top.forces,
    likely: [...byTag.values()],
  };
}
