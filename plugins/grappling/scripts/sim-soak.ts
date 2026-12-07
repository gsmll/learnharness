/**
 * Realism soak for the cerebral roll.
 *
 * Sections:
 *  - random learner distribution (the earlier invariants);
 *  - policy x level table: #1-ranked, highest-odds, random and always-Wait;
 *  - size table: the same ranked learner at 66 kg vs 90 kg;
 *  - mirror: the opponent intent also drives the learner at equal 66 kg, with win share and position time.
 *
 * Usage: npx tsx scripts/sim-soak.ts [rolls] [seed] [start] [--policy-rolls=N] [--mirror-rolls=N]
 */
import { createRoll } from "../src/sim/engine.ts";
import { addAuditCounts, createCoherenceAuditor, type CoherenceAudit } from "../src/sim/audit.ts";
import { SIM } from "../src/sim/annot/index.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import { roleOf } from "../src/sim/score.ts";
import type { BeatResult, RollConfig } from "../src/sim/types.ts";

interface Distribution {
  n: number;
  min: number;
  p10: number;
  p25: number;
  median: number;
  p75: number;
  p90: number;
  max: number;
  mean: number;
}

interface Outcome {
  wins: number;
  losses: number;
  timeouts: number;
  firstSubmission: number[];
  fullRoundFatigue: number[];
  topBeats: number;
  bottomBeats: number;
  neutralBeats: number;
}

type Policy = "ranked" | "odds" | "random" | "wait" | "mirror";
type Level = "beginner" | "equal" | "advanced";

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)))]!;
}

function distribution(values: number[]): Distribution {
  const sorted = [...values].sort((a, b) => a - b);
  const mean = sorted.reduce((sum, v) => sum + v, 0) / (sorted.length || 1);
  return {
    n: sorted.length,
    min: sorted[0] ?? 0,
    p10: percentile(sorted, 0.1),
    p25: percentile(sorted, 0.25),
    median: percentile(sorted, 0.5),
    p75: percentile(sorted, 0.75),
    p90: percentile(sorted, 0.9),
    max: sorted.at(-1) ?? 0,
    mean: Math.round(mean * 10) / 10,
  };
}

function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const args = process.argv.slice(2);
const flag = (name: string): number | undefined => {
  const hit = args.find(arg => arg.startsWith(`--${name}=`));
  return hit ? Number(hit.slice(name.length + 3)) : undefined;
};
const positional = args.filter(arg => !arg.startsWith("--"));
const rolls = Math.max(1, Number(positional[0] ?? 500));
const baseSeed = Number.isFinite(Number(positional[1])) ? Number(positional[1]) : 1;
const start = positional[2] ?? WORLD.start;
const roundSeconds = 300;
const learnerKg = 66;
const policyRolls = Math.max(1, flag("policy-rolls") ?? 60);
const mirrorRolls = Math.max(1, flag("mirror-rolls") ?? 200);
const randomKg = flag("random-kg") ?? 75;

function play(level: Level, kg: number, policy: Policy, count = rolls, seedStart = baseSeed, onRoll?: (beats: BeatResult[]) => void): Outcome {
  const outcome: Outcome = { wins: 0, losses: 0, timeouts: 0, firstSubmission: [], fullRoundFatigue: [], topBeats: 0, bottomBeats: 0, neutralBeats: 0 };
  for (let i = 0; i < count; i++) {
    const config: RollConfig = {
      ruleset: "ibjjf-white",
      style: "balanced",
      level,
      opponentKg: kg,
      learnerKg,
      roundSeconds,
      decisionSeconds: 0,
      start,
      seed: (seedStart + i * 7919) | 0,
    };
    const roll = createRoll(WORLD, SIM, config);
    const pick = rng(config.seed ^ 0x5f3759df);
    for (let beat = 0; beat < 200; beat++) {
      const view = roll.view();
      if (view.over) break;
      const position = WORLD.situations.find(s => s.id === view.situationId)?.positionId ?? view.situationId;
      const role = roleOf(position);
      if (role === "top") outcome.topBeats++;
      else if (role === "bottom") outcome.bottomBeats++;
      else outcome.neutralBeats++;
      let choice = view.choices[0]!;
      if (policy === "odds") choice = view.choices.reduce((best, c) => c.odds > best.odds ? c : best, view.choices[0]!);
      else if (policy === "random") choice = view.choices[Math.floor(pick() * view.choices.length)]!;
      else if (policy === "wait") choice = view.choices.find(c => c.choice.kind === "wait") ?? choice;
      else if (policy === "mirror") {
        // Match the opponent's tag when the learner has the same action; otherwise take the learner's top-ranked
        // action, which is already threat-aware under a live submission.
        const tag = view.opponentIntent.likely[0]?.tag;
        choice = view.choices.find(c => c.tag === tag) ?? choice;
      }
      const result = roll.step(choice.choice);
      if (result.terminal && result.terminal.kind !== "reset") {
        if (result.terminal.kind === "you-win") outcome.wins++;
        else outcome.losses++;
        outcome.firstSubmission.push(result.t);
        break;
      }
    }
    const final = roll.view();
    onRoll?.(final.beats);
    if (!final.beats.some(b => b.terminal && b.terminal.kind !== "reset") && final.t >= roundSeconds) {
      outcome.timeouts++;
      outcome.fullRoundFatigue.push(final.state.you.fatigue);
    }
  }
  outcome.firstSubmission.sort((a, b) => a - b);
  outcome.fullRoundFatigue.sort((a, b) => a - b);
  return outcome;
}

function ratio(outcome: Outcome): string {
  if (!outcome.losses) return outcome.wins ? `${outcome.wins}:0` : "n/a";
  return (outcome.wins / outcome.losses).toFixed(2);
}

function pct(part: number, total: number): string {
  return total ? `${((100 * part) / total).toFixed(1)}%` : "n/a";
}

function line(label: string, outcome: Outcome): string {
  return `${label.padEnd(22)} ${String(outcome.wins).padStart(4)}W ${String(outcome.losses).padStart(4)}L ${String(outcome.timeouts).padStart(4)}T  ratio ${ratio(outcome).padStart(5)}`;
}

console.log(`cerebral-roll soak: random ${rolls} + policy ${policyRolls}/cell + mirror ${mirrorRolls} rolls, ${roundSeconds}s, start ${start}, learner ${learnerKg}kg`);
console.log("");

// ---- Random distribution ----------------------------------------------------------------------------------------
const started = Date.now();
const coherence: CoherenceAudit = {
  beats: 0, positionChanges: 0, unauthorizedSubmissionAdvances: 0, finishLabelMismatches: 0,
  unexplainedPositionChanges: 0, samples: { unauthorized: [], labels: [], unexplained: [] },
};
const audit = createCoherenceAuditor(WORLD, SIM);
let submissionAdvances = 0;
let taps = 0;
const randomOutcome = play("equal", randomKg, "random", rolls, baseSeed, beats => {
  addAuditCounts(coherence, audit(beats));
  for (const beat of beats) {
    for (const submission of beat.submissions ?? []) {
      submissionAdvances++;
      if (submission.stage === "finish") taps++;
    }
  }
});
const first = distribution(randomOutcome.firstSubmission);
const fatigueBell = distribution(randomOutcome.fullRoundFatigue);
console.log(`RANDOM LEARNER vs EQUAL BALANCED ${randomKg} kg`);
line("random", randomOutcome);
console.log(`  first submission: n ${first.n} | p10 ${first.p10} p25 ${first.p25} median ${first.median} p75 ${first.p75} p90 ${first.p90}`);
console.log(`  time, no submission: ${pct(randomOutcome.timeouts, rolls)}; fatigue at bell: median ${fatigueBell.median} p10 ${fatigueBell.p10} p90 ${fatigueBell.p90}`);
console.log("");
console.log(`COHERENCE (${rolls} random rolls, ${coherence.beats} beats, ${coherence.positionChanges} position changes)`);
console.log(`  submission stage advances: ${submissionAdvances} (${taps} taps) | un-authored ${coherence.unauthorizedSubmissionAdvances} | bad finish labels ${coherence.finishLabelMismatches} | unexplained moves ${coherence.unexplainedPositionChanges}`);
for (const sample of [...coherence.samples.unauthorized, ...coherence.samples.labels, ...coherence.samples.unexplained].slice(0, 6)) {
  console.log(`  sample: ${sample}`);
}
console.log("");

// ---- Policy x level ----------------------------------------------------------------------------------------------
console.log(`POLICY x LEVEL (${policyRolls} rolls/cell, 66 kg, standing start)`);
console.log(`${"level".padEnd(10)} ${"policy".padEnd(10)} ${"W".padStart(4)} ${"L".padStart(4)} ${"T".padStart(4)}  ratio`);
const levels: Level[] = ["beginner", "equal", "advanced"];
const policyResults = new Map<string, Outcome>();
for (const level of levels) {
  for (const policy of ["ranked", "odds", "random", "wait"] as Policy[]) {
    const result = play(level, 66, policy, policyRolls);
    policyResults.set(`${level}:${policy}`, result);
    console.log(`${level.padEnd(10)} ${policy.padEnd(10)} ${String(result.wins).padStart(4)} ${String(result.losses).padStart(4)} ${String(result.timeouts).padStart(4)}  ${ratio(result)}`);
  }
}
console.log("");

// ---- Size ---------------------------------------------------------------------------------------------------------
console.log("SIZE (equal, ranked learner)");
const sizeResults = new Map<number, Outcome>();
for (const kg of [66, 90]) {
  const result = play("equal", kg, "ranked", policyRolls);
  sizeResults.set(kg, result);
  console.log(`${String(kg).padStart(3)} kg  ${line("ranked", result)}`);
}
console.log("");

// ---- Mirror -------------------------------------------------------------------------------------------------------
const mirror = play("equal", 66, "mirror", mirrorRolls);
const totalPosition = mirror.topBeats + mirror.bottomBeats + mirror.neutralBeats;
const decided = mirror.wins + mirror.losses;
console.log(`MIRROR (equal, 66 vs 66, opponent intent also driving the learner, ${mirrorRolls} rolls)`);
console.log(`  ${mirror.wins}W ${mirror.losses}L ${mirror.timeouts}T; win share ${pct(mirror.wins, decided)}`);
console.log(`  position time: top ${pct(mirror.topBeats, totalPosition)}, bottom ${pct(mirror.bottomBeats, totalPosition)}, neutral ${pct(mirror.neutralBeats, totalPosition)}`);
console.log("");

// ---- Targets ------------------------------------------------------------------------------------------------------
const beginner = policyResults.get("beginner:ranked")!;
const equal = policyResults.get("equal:ranked")!;
const advanced = policyResults.get("advanced:ranked")!;
console.log("TARGET CHECKS");
console.log(`  beginner ranked wins:loses >= 2:1             ${beginner.wins >= beginner.losses * 2 ? "PASS" : "FAIL"} (${ratio(beginner)})`);
console.log(`  equal ranked ratio 0.6..1.6                   ${equal.wins / Math.max(1, equal.losses) >= 0.6 && equal.wins / Math.max(1, equal.losses) <= 1.6 ? "PASS" : "FAIL"} (${ratio(equal)})`);
console.log(`  advanced ranked loses more                    ${advanced.wins < advanced.losses ? "PASS" : "FAIL"}`);
console.log(`  random median first submission > 90 s         ${first.median > 90 ? "PASS" : "FAIL"} (${first.median})`);
console.log(`  random time-to-time >= 30%                    ${randomOutcome.timeouts / rolls >= 0.3 ? "PASS" : "FAIL"} (${pct(randomOutcome.timeouts, rolls)})`);
console.log(`  fatigue at bell in 0.5..0.8                    ${fatigueBell.median >= 0.5 && fatigueBell.median <= 0.8 ? "PASS" : "FAIL"} (${fatigueBell.median})`);
const light = sizeResults.get(66)!;
const heavy = sizeResults.get(90)!;
const lightRate = light.wins / Math.max(1, light.wins + light.losses);
const heavyRate = heavy.wins / Math.max(1, heavy.wins + heavy.losses);
console.log(`  90 kg is harder than 66 kg                    ${heavyRate < lightRate ? "PASS" : "FAIL"} (${heavyRate.toFixed(2)} vs ${lightRate.toFixed(2)})`);
const mirrorShare = mirror.wins / Math.max(1, decided);
console.log(`  mirror win share 0.42..0.58                   ${mirrorShare >= 0.42 && mirrorShare <= 0.58 ? "PASS" : "FAIL"} (${mirrorShare.toFixed(2)})`);
const topShare = mirror.topBeats / Math.max(1, totalPosition);
const bottomShare = mirror.bottomBeats / Math.max(1, totalPosition);
console.log(`  mirror top/bottom time within 0.18            ${Math.abs(topShare - bottomShare) <= 0.18 ? "PASS" : "FAIL"} (${topShare.toFixed(2)}/${bottomShare.toFixed(2)})`);
console.log(`  coherence: un-authored submissions == 0       ${coherence.unauthorizedSubmissionAdvances === 0 ? "PASS" : "FAIL"} (${coherence.unauthorizedSubmissionAdvances})`);
console.log(`  coherence: finish labels == final position    ${coherence.finishLabelMismatches === 0 ? "PASS" : "FAIL"} (${coherence.finishLabelMismatches})`);
console.log(`  coherence: unexplained moves == 0             ${coherence.unexplainedPositionChanges === 0 ? "PASS" : "FAIL"} (${coherence.unexplainedPositionChanges})`);
console.log("");
console.log(`runtime ${((Date.now() - started) / 1000).toFixed(1)}s`);
