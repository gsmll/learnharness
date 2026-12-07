/**
 * Coherence invariants for a resolved roll. Three things must be true of every beat:
 *
 *  1. A submission stage (entry, lock, finish) may only advance for a side when the beat's own situation authored
 *     that submission for that side - an option/threat with the same lock family, a learner failure outcome that
 *     hands him the lock, or a situation state that already holds the grip. A finish carried by the engine across
 *     an unrelated position change shows up here as an unauthorized advance.
 *  2. A tap's label must name the position where it happened: the terminal situation's position must be the
 *     position the finishing beat started in.
 *  3. A position change must be attributed: it must match an authored success/partial outcome, an authored
 *     threat target, or a defined failure outcome. When neither side landed, the beat must also say in words that
 *     the position changed.
 *
 * The checker reads the world, not the engine's intent, so a regression in the resolver is caught rather than
 * rubber-stamped. It is deterministic and pure.
 */
import { indexWorld, type WorldIndex } from "../rpg/engine.ts";
import type { World } from "../rpg/types.ts";
import { buildSim, controlQuality } from "./defaults.ts";
import type { BeatResult, BeatSubmission, ControlKind, MicroState, Side, SimAnnotations } from "./types.ts";

export interface CoherenceAudit {
  beats: number;
  /** Beats that changed situation, terminal situations included. */
  positionChanges: number;
  unauthorizedSubmissionAdvances: number;
  finishLabelMismatches: number;
  unexplainedPositionChanges: number;
  /** Up to five readable examples per defect, for the soak log and a failing test message. */
  samples: { unauthorized: string[]; labels: string[]; unexplained: string[] };
}

export interface CoherenceAuditor {
  (beats: BeatResult[]): CoherenceAudit;
}

const SAMPLE_CAP = 5;

function isLanded(result: BeatResult["you"]["result"]): boolean {
  return result === "success" || result === "partial";
}

function isTap(ix: WorldIndex, id: string, kind: "you-win" | "you-lose"): boolean {
  const sit = ix.sit.get(id);
  if (sit?.terminal?.kind === kind) return true;
  return kind === "you-win" ? /\.tap-/.test(id) : /\.tapped-/.test(id);
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function beatLabel(beat: BeatResult): string {
  return `beat ${beat.index}: ${beat.fromSituation} -> ${beat.toSituation} | you ${beat.you.result} (${beat.you.name}) | them ${beat.them.result} (${beat.them.name})`;
}

export function createCoherenceAuditor(world: World, sim: SimAnnotations): CoherenceAuditor {
  const ix = indexWorld(world);
  const annotated = buildSim(world, sim);
  const stateById = new Map<string, MicroState>(annotated.situations.map(entry => [entry.situationId, entry.state]));

  /** Did the situation itself put this lock in this side's hands? */
  function stateAuthorsLock(situationId: string, by: Side, control: ControlKind): boolean {
    const state = stateById.get(situationId);
    return !!state && controlQuality(state, by, control) > 0;
  }

  /** Is this submission authored for the beat's situation and side, by any route the engine is allowed to use? */
  function authoredSubmission(beat: BeatResult, sub: BeatSubmission): boolean {
    const from = beat.fromSituation;
    const source = sub.source;
    if (source?.kind === "option") {
      const option = ix.option.get(source.id);
      if (!option || option.from !== from) return false;
      if (sub.by === "you") {
        return option.outcomes.some(outcome => (outcome.label === "success" || outcome.label === "partial") && isTap(ix, outcome.to, "you-win"));
      }
      // The learner's failed action can hand him the catch: that failure outcome is the author.
      return option.outcomes.some(outcome => outcome.label !== "success" && outcome.label !== "partial"
        && isTap(ix, outcome.to, "you-lose"));
    }
    if (source?.kind === "threat") {
      const threat = ix.threat.get(source.id);
      return !!threat && threat.from === from && sub.by === "them" && isTap(ix, threat.to, "you-lose");
    }
    // No authored action: the only remaining valid author is the situation's own lock state.
    return stateAuthorsLock(from, sub.by, sub.control);
  }

  /** Does an authored target in this beat point at the new situation? */
  function authoredTarget(beat: BeatResult, to: string): boolean {
    const from = beat.fromSituation;
    const youLanded = isLanded(beat.you.result);
    const themLanded = isLanded(beat.them.result);
    if (beat.you.choice.kind === "option") {
      const option = ix.option.get(beat.you.choice.id);
      if (option && option.from === from) {
        const match = option.outcomes.some(outcome => {
          const landed = outcome.label === "success" || outcome.label === "partial";
          return outcome.to === to && (youLanded ? landed : !landed);
        });
        if (match) return true;
      }
    }
    if (themLanded) {
      for (const threat of ix.threatsFrom.get(from) ?? []) if (threat.to === to) return true;
    }
    return false;
  }

  function saysPositionChanged(beat: BeatResult, to: string, ixWorld: WorldIndex): boolean {
    const name = normalize(ixWorld.sit.get(to)?.name ?? "");
    if (!name) return false;
    return beat.reasons.some(reason => {
      const text = normalize(reason.text);
      return text.includes(name);
    });
  }

  return (beats: BeatResult[]): CoherenceAudit => {
    const audit: CoherenceAudit = {
      beats: beats.length,
      positionChanges: 0,
      unauthorizedSubmissionAdvances: 0,
      finishLabelMismatches: 0,
      unexplainedPositionChanges: 0,
      samples: { unauthorized: [], labels: [], unexplained: [] },
    };
    for (const beat of beats) {
      for (const sub of beat.submissions ?? []) {
        if (!authoredSubmission(beat, sub)) {
          audit.unauthorizedSubmissionAdvances++;
          if (audit.samples.unauthorized.length < SAMPLE_CAP) {
            audit.samples.unauthorized.push(`${beatLabel(beat)} | ${sub.by} ${sub.stage} ${sub.control}`);
          }
        }
        if (sub.stage === "finish") {
          const terminal = sub.terminalTo ? ix.sit.get(sub.terminalTo) : undefined;
          const fromPosition = ix.sit.get(beat.fromSituation)?.positionId;
          const expected = sub.by === "you" ? "you-win" : "you-lose";
          const nameMatches = !!terminal && terminal.positionId === fromPosition;
          if (!terminal || terminal.terminal?.kind !== expected || beat.toSituation !== terminal.id || !nameMatches) {
            audit.finishLabelMismatches++;
            if (audit.samples.labels.length < SAMPLE_CAP) {
              audit.samples.labels.push(`${beatLabel(beat)} | tap ${sub.terminalTo ?? "?"} at ${terminal?.positionId ?? "unwritten"} vs ${fromPosition ?? "?"}`);
            }
          }
        }
      }
      if (beat.toSituation === beat.fromSituation) continue;
      audit.positionChanges++;
      const structural = authoredTarget(beat, beat.toSituation);
      const landed = isLanded(beat.you.result) || isLanded(beat.them.result);
      const narrated = saysPositionChanged(beat, beat.toSituation, ix);
      if (!structural || (!landed && !narrated)) {
        audit.unexplainedPositionChanges++;
        if (audit.samples.unexplained.length < SAMPLE_CAP) {
          audit.samples.unexplained.push(`${beatLabel(beat)} | structural ${structural}, narrated ${narrated}, landed ${landed}`);
        }
      }
    }
    return audit;
  };
}

export function auditBeats(beats: BeatResult[], world: World, sim: SimAnnotations): CoherenceAudit {
  return createCoherenceAuditor(world, sim)(beats);
}

export function addAuditCounts(into: CoherenceAudit, more: CoherenceAudit): void {
  into.beats += more.beats;
  into.positionChanges += more.positionChanges;
  into.unauthorizedSubmissionAdvances += more.unauthorizedSubmissionAdvances;
  into.finishLabelMismatches += more.finishLabelMismatches;
  into.unexplainedPositionChanges += more.unexplainedPositionChanges;
  for (const key of ["unauthorized", "labels", "unexplained"] as const) {
    for (const sample of more.samples[key]) {
      if (into.samples[key].length < SAMPLE_CAP) into.samples[key].push(sample);
    }
  }
}
