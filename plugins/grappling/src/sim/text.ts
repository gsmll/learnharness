/**
 * Perspective rewriting for authored prose.
 *
 * The world authors a mix of voices: threat names in the third person ("They drop their head to stack"), option
 * names as imperatives ("Stand and pry the guard open"), and micro-action cues in the second person to the learner
 * ("Peel the pinky side… turn your wrist"). The roll UI speaks as a coach about the learner ("you") and about the
 * opponent ("he"), so every opponent-facing string passes through here before it reaches a BeatResult or RollView.
 *
 * Rules are deliberately small and deterministic: `They …` becomes `He …` with subject-verb agreement, their/them
 * become his/him, and imperative names are conjugated. Second-person coaching cues are never shown as his intent;
 * the engine builds a third-person intent sentence from the action name and its force labels instead.
 */
import type { Force } from "./types.ts";

const IRREGULAR: Record<string, string> = {
  are: "is", were: "was", have: "has", do: "does", go: "goes", be: "is",
  can: "can", will: "will", should: "should", must: "must", may: "may", might: "might",
};

/** Base verb forms seen in the authored names and force labels. Only these are conjugated. */
const VERBS: Record<string, true> = {
  stand: true, stack: true, push: true, pull: true, pry: true, strip: true, break: true, take: true, step: true, walk: true,
  circle: true, post: true, drive: true, sit: true, turn: true, sweep: true, pass: true, shoot: true, sprawl: true,
  snap: true, cut: true, pummel: true, trap: true, peel: true, clear: true, frame: true, base: true, switch: true,
  posture: true, crossface: true,
  climb: true, drop: true, lock: true, hook: true, thread: true, scoop: true, lift: true, pin: true, hide: true,
  expose: true, enter: true, invert: true, roll: true, hip: true, shrimp: true, bridge: true, relax: true,
  settle: true, establish: true, finish: true, attack: true, defend: true, recover: true, reguard: true,
  isolate: true, control: true, drag: true, angle: true, wedge: true, insert: true, free: true,
  swim: true, feed: true, cup: true, rotate: true, elevate: true, chop: true, wrap: true, grab: true,
  slice: true, slide: true, come: true, flatten: true, shove: true, slip: true, retract: true, spin: true,
  close: true, complete: true, get: true,
  "re-set": true, "re-clamp": true, "re-lock": true, "re-pin": true, "re-turn": true, "re-thread": true,
  "re-establish": true, "re-insert": true, "re-close": true, "re-break": true, "re-attempt": true, "re-snap": true,
  kick: true, plant: true, press: true, lower: true, raise: true,
};

function conjugate(verb: string): string {
  const lower = verb.toLowerCase();
  if (IRREGULAR[lower]) return IRREGULAR[lower]!;
  if (VERBS[lower] !== true) return verb; // nouns, adjectives and unknowns stay as written
  if (/[^aeiou]y$/.test(lower)) return `${lower.slice(0, -1)}ies`;
  if (/(s|sh|ch|x|z|o)$/.test(lower)) return `${lower}es`;
  return `${lower}s`;
}

/** Conjugate the first word (and the verbs after `and`/`then`) when it is a known base verb. */
function conjugateImperative(text: string): string {
  const words = text.split(/(\s+)/);
  let expectVerb = true;
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    if (!word.trim()) continue;
    if (expectVerb) {
      words[i] = conjugate(word);
      expectVerb = false;
      continue;
    }
    if (/^(and|then|,)$/i.test(word)) expectVerb = true;
  }
  return words.join("");
}

/** The actor's own body and possessions: "they drop their head" → "he drops his head". */
function replacePronouns(text: string): string {
  return text
    .replace(/\bthemselves\b/gi, "himself")
    .replace(/\btheir\b/gi, "his")
    .replace(/\btheirs\b/gi, "his")
    .replace(/\bthem\b/gi, "him")
    .replace(/\bthey\b/gi, "he");
}

/**
 * The learner as the object of the opponent's action: "break their posture" → "break your posture",
 * "pull them onto their heels" → "pull you onto your heels". Imperative authored names are written from the
 * learner's seat, so their "them/their" is the opponent when the learner acts and the learner when he acts.
 */
function replaceLearnerObject(text: string): string {
  return text
    .replace(/\bthemselves\b/gi, "yourself")
    .replace(/\btheir\b/gi, "your")
    .replace(/\btheirs\b/gi, "yours")
    .replace(/\bthem\b/gi, "you");
}

/** The roll speaks about one opponent, "he". Authored prose occasionally uses she/her for the same athlete. */
function normalizeGender(text: string): string {
  return text
    .replace(/\bshe\b/gi, "he")
    .replace(/\bher\b/gi, "his")
    .replace(/\bhers\b/gi, "his");
}

/** A finish name loses the learner-body phrase: "D'arce your arm" → "D'arce". */
function finishNoun(source: string): string {
  return source
    .replace(/\s+your\s+(?:near|far)?\s*(?:arm|neck|head|leg|hip|hips|back|shoulder|wrist|ankle|heel|chin|thigh)\b.*$/i, "")
    .trim();
}

/** "They drop their head to stack" → "He drops his head to stack". */
export function toThirdPerson(text: string): string {
  const source = text.trim();
  if (!source) return source;
  if (/^they\b/i.test(source)) {
    return normalizeGender(`He ${replacePronouns(conjugateImperative(source.replace(/^they\s+/i, "")))}`);
  }
  if (/^he\b/i.test(source)) {
    // A force label may already say "He come to his knees"; fix the agreement without conjugating a correct verb.
    return normalizeGender(`He ${conjugateImperative(source.replace(/^he\s+/i, ""))}`);
  }
  if (/^their\b/i.test(source)) return replacePronouns(`His${source.slice(5)}`);
  return normalizeGender(replacePronouns(source));
}

/** A display name for his action: "Drops his head to stack", "Stacks you with a hip drive", "Triangle". */
export function thirdPersonName(name: string): string {
  const source = name.trim().replace(/[.!?]+$/, "");
  if (!source) return "Nothing yet";
  if (/^they\b/i.test(source)) {
    const rewritten = toThirdPerson(source).replace(/^He\s+/i, "");
    return rewritten.charAt(0).toUpperCase() + rewritten.slice(1);
  }
  if (/^he\b/i.test(source)) return source;
  const rewritten = normalizeGender(replaceLearnerObject(conjugateImperative(source)));
  return rewritten.charAt(0).toUpperCase() + rewritten.slice(1);
}

const FINISH_NAME = /triangle|armbar|arm bar|kimura|americana|omoplata|guillotine|d'?arce|anaconda|rear naked|\brnc\b|choke|heel|kneebar|knee ?bar|toe ?hold|estima|slicer|ankle|calf|waki|kata|arm.?triangle/i;
const POSITION_NAME = /pass|sweep|back|mount|guard|clinch|takedown|throw|escape|retention|drag|knee|turtle|leg/i;

/**
 * The base-form phrase after "He's trying to …". Imperatives stay base, noun names become "go for the …" or
 * "finish the …", and authored sentences lose their subject and become base-form actions.
 */
export function actionPhrase(name: string, tag = ""): string {
  const source = name.trim().replace(/[.!?]+$/, "");
  if (!source) return "hold position";
  const first = source.split(/\s+/)[0]!.toLowerCase();
  const imperative = /^they\b/i.test(source)
    ? source.replace(/^they\s+/i, "")
    : VERBS[first] === true
      ? source
      : "";
  if (imperative) return source.startsWith("They ") || /^they\b/i.test(source)
    ? replacePronouns(imperative.charAt(0).toLowerCase() + imperative.slice(1))
    : replaceLearnerObject(imperative.charAt(0).toLowerCase() + imperative.slice(1));
  if (FINISH_NAME.test(`${source} ${tag}`)) return `finish the ${finishNoun(source).toLowerCase()}`;
  if (POSITION_NAME.test(source)) return `go for the ${finishNoun(source).toLowerCase()}`;
  return `work the ${finishNoun(source).toLowerCase()}`;
}

/** Intent sentence in the third person that names the forces he is applying. */
export function opponentIntentText(name: string, tag: string, forces: Force[]): string {
  const labels = forces
    .map(f => f.label.trim().replace(/[.!?]+$/, ""))
    .filter(label => label.length > 0)
    .slice(0, 2);
  const detail = labels.length ? ` — ${labels.join("; ")}` : "";
  return `He's trying to ${actionPhrase(name, tag)}${detail}.`;
}

/**
 * Authored micro-action force arrows are written for the learner ("your near leg closes on his neck"). Flip them
 * to the opponent's perspective when the same action is his: his limbs, and the learner as "you".
 */
export function opponentForce(force: Force): Force {
  const label = force.label
    .replace(/\byourself\b/gi, "himself")
    .replace(/\byour\b/gi, "his")
    .replace(/\byou\b/gi, "he")
    .replace(/\btheir\b/gi, "your")
    .replace(/\bthemselves\b/gi, "yourself")
    .replace(/\bthem\b/gi, "you");
  return { ...force, by: force.by === "you" ? "them" : "you", label };
}

export const DEFENSE_NAME: Record<string, string> = {
  "posture-up": "Posture up",
  "strip-grip": "Strip the grip",
  "hand-fight": "Fight the hands",
  "frame-neck": "Frame the neck",
  "frame-hip": "Frame the hip",
  "two-on-one": "Two-on-one the wrist",
  "two-on-one-choking-hand": "Two-on-one the choking hand",
  "hide-arm": "Hide the arm",
  "hide-heel": "Hide the heel",
  "defend-neck": "Defend the neck",
  "tuck-chin": "Tuck the chin",
  stack: "Stack the hips",
  "turn-away": "Turn away",
  "roll-away": "Roll away",
  bridge: "Bridge",
  shrimp: "Shrimp",
  "stand-up": "Stand up",
  granby: "Granby roll",
  "sit-out": "Sit out",
  "turn-in": "Turn in",
  "base-out": "Base out",
  "switch-base": "Switch the base",
  crossface: "Crossface",
  pressure: "Settle the pressure",
  "knee-shield": "Knee shield",
  reguard: "Reguard",
  "leg-entanglement": "Pummel the legs",
  "heel-exposed": "Expose the heel",
  "front-headlock": "Front headlock",
  "snap-down": "Snap the head down",
  "angle-off": "Angle off",
};
