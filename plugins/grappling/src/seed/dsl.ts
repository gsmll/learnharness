import type { EdgeType, Family, GiRequirement, Legal, Legality, Perspective, PositionNode, PrincipleNode, SubmissionNode, SystemId, TechniqueEdge, DilemmaEdge } from "../types.ts";

const LEG: Record<string, Legal> = { L: "legal", X: "illegal" };
/** Legality shorthand in the order IBJJF-white, ADCC, sub-only: L legal, X illegal. There is no "unknown": see the sources block in subs.ts. */
export function lg(code: string): Legality {
  const [a, b, c] = code.split("").map(ch => LEG[ch]);
  if (!a || !b || !c) throw new Error(`bad legality code ${code}`);
  return { "ibjjf-white": a, adcc: b, "sub-only": c };
}
export const ALL_LEGAL = lg("LLL");

export function pos(id: string, name: string, hub: string, perspective: Perspective, summary: string, keyPoints?: string[], aliases?: string[], legal?: string, note?: string): PositionNode {
  return { kind: "position", id, name, hub, perspective, summary, ...(keyPoints ? { keyPoints } : {}), ...(aliases ? { aliases } : {}), ...(legal ? { legality: lg(legal) } : {}), ...(note ? { note } : {}), source: "seed" };
}
export function principle(id: string, name: string, summary: string): PrincipleNode {
  return { kind: "principle", id, name, summary, source: "seed" };
}
export interface SubInput {
  id: string; name: string; family: Family; hub: string; perspective: Perspective; summary: string;
  prereq: string[]; mechanism: string; early: string; late: string;
  legal?: string; gi?: GiRequirement; principles: string[]; aliases?: string[]; note?: string;
}
export function sub(i: SubInput): SubmissionNode {
  return {
    kind: "submission", id: i.id, name: i.name, family: i.family, hub: i.hub, perspective: i.perspective, summary: i.summary,
    controlPrerequisites: i.prereq, mechanism: i.mechanism, earlyCounter: i.early, lateEscape: i.late,
    legality: lg(i.legal ?? "LLL"), gi: i.gi ?? "both", principles: i.principles.map(x => `p.${x}`),
    ...(i.aliases ? { aliases: i.aliases } : {}), ...(i.note ? { note: i.note } : {}), source: "seed",
  };
}
export interface TechOpts { legal?: string; slam?: boolean; systems?: SystemId[]; note?: string }
/** Technique edge. `p` lists principle ids (without the `p.` prefix). */
export function tech(slug: string, from: string, to: string, type: EdgeType, name: string, summary: string, p: string[], o: TechOpts = {}): TechniqueEdge {
  return {
    kind: "technique", id: `t.${slug}`, from, to, type, name, summary, principles: p.map(x => `p.${x}`), systems: o.systems ?? [],
    ...(o.legal ? { legality: lg(o.legal) } : {}), ...(o.slam ? { flags: ["slam" as const] } : {}), ...(o.note ? { note: o.note } : {}), source: "seed",
  };
}
/** Dilemma edge: when the opponent does `reaction`, `to` is the correct branch from `from`. */
export function dil(slug: string, system: SystemId, from: string, reaction: string, to: string, summary: string, p: string[]): DilemmaEdge {
  return { kind: "dilemma", id: `d.${slug}`, from, to, reaction, summary, principles: p.map(x => `p.${x}`), systems: [system], source: "seed" };
}
