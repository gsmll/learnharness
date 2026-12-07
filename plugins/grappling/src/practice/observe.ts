import { availability, effectiveLegality, itemName, type GraphIndex } from "../graph.ts";
import type { DilemmaEdge, GraphEdge, GraphNode, Legal, Ruleset, Settings, TechniqueEdge } from "../types.ts";
import type { DilemmaPayload, DilemmaSubmission, ScenarioPayload, ScenarioSubmission, SequencePayload, SequenceSubmission } from "./contract.ts";

/** Pure observation builders for the practice problem types. They describe what an answer touches in the graph; they never judge it. */

const STOP = new Set(["the", "a", "an", "to", "of", "and", "into", "with", "from", "on", "in", "your", "their", "his", "her", "then", "my", "i", "it", "for", "at", "by", "as", "is", "that", "this", "they", "he", "she", "up"]);

function stem(token: string): string {
  let t = token;
  if (t.length > 4) t = t.replace(/(ing|ed|es|s)$/, "");
  else if (t.length > 3 && /[^s]s$/.test(t)) t = t.slice(0, -1);
  if (t.length > 3) t = t.replace(/e$/, "");
  return t;
}
/** Lower-case, diacritic-free, punctuation-free stems without stop words. */
export function tokens(s: string): string[] {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ")
    .filter(t => t && !STOP.has(t)).map(stem);
}
function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}
function tokenEquals(a: string, b: string): boolean { return a === b || (a.length >= 5 && b.length >= 5 && editDistanceAtMostOne(a, b)); }

/** 0..1: how completely `text` mentions `name`. Whole phrase = 1; otherwise the share of the name's words present, only when at least 3/4 of them are. */
export function fuzzyScore(text: string, name: string): number {
  const n = tokens(name);
  if (!n.length) return 0;
  const t = tokens(text);
  if (!t.length) return 0;
  const joined = ` ${t.join(" ")} `;
  if (joined.includes(` ${n.join(" ")} `)) return 1;
  const hit = n.filter(w => t.some(x => tokenEquals(x, w))).length;
  const cov = hit / n.length;
  return cov >= 0.75 ? Math.round(cov * 0.9 * 100) / 100 : 0;
}
function mentionsId(text: string, id: string): boolean {
  return text.toLowerCase().split(/[^a-z0-9.\-_]+/).some(w => w === id.toLowerCase());
}

export type MatchKind = "technique" | "submission" | "position" | "principle";
export interface Match {
  id: string;
  kind: MatchKind;
  name: string;
  score: number;
  via: "id" | "name" | "alias" | "option";
  from?: string;
  to?: string;
  /** Whether the item starts at, or is one hop out of, the situation's position. */
  availableFromSituation: boolean;
  legality: Legal;
  /** Gi-only technique in a no-gi session or the reverse. */
  kitMismatch: boolean;
}

interface Candidate { id: string; kind: MatchKind; names: { text: string; via: "name" | "alias" }[]; tokenCount: number }
const candidateCache = new WeakMap<GraphIndex, Candidate[]>();
function candidates(ix: GraphIndex): Candidate[] {
  const hit = candidateCache.get(ix);
  if (hit) return hit;
  const list: Candidate[] = [];
  for (const n of ix.graph.nodes) {
    const names = [{ text: n.name, via: "name" as const }, ...(n.aliases ?? []).map(a => ({ text: a, via: "alias" as const }))];
    list.push({ id: n.id, kind: n.kind, names, tokenCount: Math.max(...names.map(x => tokens(x.text).length)) });
  }
  for (const e of ix.graph.edges) if (e.kind === "technique") list.push({ id: e.id, kind: "technique", names: [{ text: e.name, via: "name" }], tokenCount: tokens(e.name).length });
  candidateCache.set(ix, list);
  return list;
}

function itemOf(ix: GraphIndex, id: string): GraphNode | GraphEdge | undefined { return ix.node.get(id) ?? ix.edge.get(id); }
function nearSituation(ix: GraphIndex, id: string, positionId: string | undefined): boolean {
  if (!positionId) return false;
  if (id === positionId) return true;
  const e = ix.edge.get(id);
  if (e) return e.from === positionId;
  return (ix.out.get(positionId) ?? []).some(x => x.to === id);
}
function describe(ix: GraphIndex, id: string, kind: MatchKind, score: number, via: Match["via"], positionId: string | undefined, rules: Pick<Settings, "ruleset" | "gi">): Match {
  const item = itemOf(ix, id)!;
  const e = ix.edge.get(id);
  const legality = kind === "principle" || kind === "position" ? "legal" : effectiveLegality(ix, item as GraphNode | GraphEdge, rules.ruleset);
  const kitMismatch = kind !== "principle" && kind !== "position" && legality !== "illegal" && availability(ix, item as GraphNode | GraphEdge, rules) === "blocked";
  return {
    id, kind, name: itemName(ix, id), score, via, ...(e ? { from: e.from, to: e.to } : {}),
    availableFromSituation: nearSituation(ix, id, positionId), legality, kitMismatch,
  };
}

/** Graph items a free-text answer mentions, best first. Items whose words are a subset of a longer matched name are dropped. */
export function matchText(ix: GraphIndex, text: string, opts: { positionId?: string; rules: Pick<Settings, "ruleset" | "gi">; kinds?: MatchKind[]; limit?: number }): Match[] {
  const found: { c: Candidate; score: number; via: Match["via"]; words: Set<string> }[] = [];
  for (const c of candidates(ix)) {
    if (opts.kinds && !opts.kinds.includes(c.kind)) continue;
    let best = 0, via: Match["via"] = "name", words = new Set<string>();
    if (mentionsId(text, c.id)) { best = 1; via = "id"; words = new Set(tokens(itemName(ix, c.id))); }
    else for (const n of c.names) {
      const s = fuzzyScore(text, n.text);
      if (s > best) { best = s; via = n.via; words = new Set(tokens(n.text)); }
    }
    if (best > 0) found.push({ c, score: best, via, words });
  }
  const kept = found.filter(f => !found.some(o => o !== f && o.score >= f.score && o.words.size > f.words.size && [...f.words].every(w => o.words.has(w))));
  kept.sort((a, b) => b.score - a.score || Number(nearSituation(ix, b.c.id, opts.positionId)) - Number(nearSituation(ix, a.c.id, opts.positionId)) || b.words.size - a.words.size || a.c.id.localeCompare(b.c.id));
  // The same technique name often exists from several positions: keep the situation's own edge, then a few others.
  const perName = new Map<string, number>();
  const out: Match[] = [];
  for (const f of kept) {
    const key = `${f.c.kind}:${itemName(ix, f.c.id).toLowerCase()}`;
    const n = perName.get(key) ?? 0;
    if (n >= 2) continue;
    perName.set(key, n + 1);
    out.push(describe(ix, f.c.id, f.c.kind, f.score, f.via, opts.positionId, opts.rules));
    if (out.length >= (opts.limit ?? 5)) break;
  }
  return out;
}

export function rulesFor(ruleset: Ruleset | undefined, settings: Settings): Pick<Settings, "ruleset" | "gi"> {
  return { ruleset: ruleset ?? settings.ruleset, gi: settings.gi };
}

// ---- scenario ------------------------------------------------------------------------------------------------------
export type MoveLegality = Legal | "unmatched";
function moveLegality(matches: Match[]): MoveLegality {
  const techniques = matches.filter(m => m.kind === "technique" || m.kind === "submission");
  if (!techniques.length) return matches.length ? "legal" : "unmatched";
  const best = techniques[0]!.score;
  let pool = techniques.filter(m => m.score >= best - 0.01);
  const near = pool.filter(m => m.availableFromSituation);
  if (near.length) pool = near;
  if (pool.some(m => m.legality === "illegal")) return "illegal";
  if (pool.some(m => m.legality === "check")) return "check";
  return "legal";
}

export function observeScenario(ix: GraphIndex, settings: Settings, payload: ScenarioPayload, submission: ScenarioSubmission): Record<string, unknown> {
  const rules = rulesFor(payload.ruleset, settings);
  const at = { positionId: payload.positionId, rules };
  const priority = matchText(ix, submission.priority, at);
  const moves = submission.moves.map((text, i) => {
    const matches = matchText(ix, text, at);
    return { move: i + 1, text, matches, legality: moveLegality(matches) };
  });
  const all = [...priority, ...moves.flatMap(m => m.matches)];
  const named = new Map<string, string>();
  for (const m of matchText(ix, [submission.priority, ...submission.moves, submission.why ?? ""].join(". "), { ...at, kinds: ["principle"], limit: 8 })) named.set(m.id, m.name);
  const implied = new Map<string, { id: string; name: string; via: string[] }>();
  for (const m of all) {
    const item = itemOf(ix, m.id);
    const ids = item?.kind === "submission" || item?.kind === "technique" || item?.kind === "dilemma" ? item.principles : [];
    for (const p of ids) if (!named.has(p) && ix.node.has(p)) {
      const cur = implied.get(p) ?? { id: p, name: itemName(ix, p), via: [] };
      if (!cur.via.includes(m.id)) cur.via.push(m.id);
      implied.set(p, cur);
    }
  }
  const touched = new Set(all.map(m => m.id));
  const mentionedAnywhere = (id: string) => touched.has(id) || named.has(id);
  const targets = payload.targetIds ?? [];
  const position = ix.node.get(payload.positionId);
  const unmatched = moves.filter(m => m.legality === "unmatched").map(m => m.move);
  const illegal = moves.filter(m => m.legality === "illegal").map(m => m.move);
  const check = moves.filter(m => m.legality === "check").map(m => m.move);
  return {
    kind: "scenario-observations",
    situation: { positionId: payload.positionId, position: position?.name ?? null, perspective: payload.perspective, ruleset: rules.ruleset, gi: rules.gi },
    priority: { text: submission.priority, matches: priority },
    moves,
    principles: { named: [...named].map(([id, name]) => ({ id, name })), implied: [...implied.values()] },
    legality: { ruleset: rules.ruleset, illegalMoves: illegal, needsCheckMoves: check, unmatchedMoves: unmatched, allMatchedMovesLegal: illegal.length === 0 && check.length === 0 && unmatched.length < moves.length },
    ...(targets.length ? { targets: { touched: targets.filter(mentionedAnywhere), notTouched: targets.filter(id => !mentionedAnywhere(id)) } } : {}),
    note: "Fuzzy text match against graph names and aliases. Observations only: a missing match may be a paraphrase, and a match does not make an answer right. Judge the answer yourself.",
  };
}

// ---- sequence ------------------------------------------------------------------------------------------------------
export function observeSequence(ix: GraphIndex, settings: Settings, payload: SequencePayload, submission: SequenceSubmission): Record<string, unknown> {
  const correct = payload.steps;
  const sent = submission.steps;
  const rankOf = new Map(correct.map((s, i) => [s, i]));
  const outOfOrder: { position: number; step: string }[] = [];
  sent.forEach((s, i) => { if (correct[i] !== s) outOfOrder.push({ position: i + 1, step: s }); });
  let best = { length: 0, start: 0 };
  let run = { length: 0, start: 0 };
  sent.forEach((s, i) => {
    const prev = i > 0 ? rankOf.get(sent[i - 1]!) : undefined;
    const here = rankOf.get(s);
    if (i > 0 && prev !== undefined && here === prev + 1) run.length++;
    else run = { length: 1, start: i };
    if (run.length > best.length) best = { ...run };
  });
  const rules = rulesFor(payload.ruleset, settings);
  const tech = payload.techniqueId ? itemOf(ix, payload.techniqueId) : undefined;
  return {
    kind: "sequence-observations",
    stepCount: correct.length,
    inPlace: sent.length - outOfOrder.length,
    positionsOutOfOrder: outOfOrder,
    longestCorrectRun: { length: best.length, startPosition: best.length ? best.start + 1 : null, steps: sent.slice(best.start, best.start + best.length) },
    matchesCommittedOrder: outOfOrder.length === 0 && sent.length === correct.length,
    ...(tech ? { technique: { id: tech.id, name: itemName(ix, tech.id), legality: effectiveLegality(ix, tech, rules.ruleset), ruleset: rules.ruleset } } : {}),
    note: "Positions are 1-based places in the submitted order. A run is consecutive steps that follow each other in the committed order. Observations only.",
  };
}

// ---- dilemma -------------------------------------------------------------------------------------------------------
function reactionOverlap(a: string, b: string): number {
  const x = new Set(tokens(a)), y = new Set(tokens(b));
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const t of x) if (y.has(t)) both++;
  return both / (x.size + y.size - both);
}

export function observeDilemma(ix: GraphIndex, settings: Settings, payload: DilemmaPayload, submission: DilemmaSubmission): Record<string, unknown> {
  const rules = rulesFor(payload.ruleset, settings);
  const edge = ix.edge.get(payload.dilemmaId);
  if (!edge || edge.kind !== "dilemma") return { kind: "dilemma-observations", error: `${payload.dilemmaId} is not a dilemma edge in the graph.` };
  const at = { positionId: edge.from, rules };
  const option = submission.optionIndex !== undefined ? payload.options?.[submission.optionIndex] : undefined;
  const matches = matchText(ix, submission.answer, at);
  if (option?.graphId && itemOf(ix, option.graphId) && !matches.some(m => m.id === option.graphId)) {
    const item = itemOf(ix, option.graphId)!;
    const kind: MatchKind = item.kind === "dilemma" ? "technique" : item.kind;
    matches.unshift(describe(ix, option.graphId, kind, 1, "option", edge.from, rules));
  }
  const matchedIds = new Set(matches.map(m => m.id));
  // A matched technique edge also reaches its own destination.
  const reached = new Set([...matchedIds, ...matches.flatMap(m => (m.to ? [m.to] : []))]);

  const out = ix.out.get(edge.from) ?? [];
  const siblings = out.filter((e): e is DilemmaEdge => e.kind === "dilemma");
  const techniques = out.filter((e): e is TechniqueEdge => e.kind === "technique");
  const followUps = (ix.out.get(edge.to) ?? []).filter((e): e is TechniqueEdge => e.kind === "technique");
  const hit = (e: GraphEdge) => matchedIds.has(e.id) || reached.has(e.to);
  const relation = (e: GraphEdge, rel: string) => ({ edgeId: e.id, relation: rel, kind: e.kind, to: e.to, toName: itemName(ix, e.to), ...(e.kind === "dilemma" ? { reaction: e.reaction } : { name: e.name }), legality: effectiveLegality(ix, e, rules.ruleset) });
  const matched = [
    ...siblings.filter(hit).map(e => relation(e, e.id === edge.id ? "this dilemma" : "sibling dilemma")),
    ...techniques.filter(hit).map(e => relation(e, "technique edge from the position")),
    ...followUps.filter(hit).map(e => relation(e, "technique edge from the dilemma destination")),
  ];
  const alsoPunish = [
    ...siblings.filter(e => e.id !== edge.id && (e.to === edge.to || reactionOverlap(e.reaction, edge.reaction) >= 0.5)).map(e => ({ ...relation(e, e.to === edge.to ? "dilemma with the same destination" : "dilemma with a similar reaction"), chosenByLearner: hit(e) })),
    ...techniques.filter(e => e.to === edge.to).map(e => ({ ...relation(e, "technique edge to the same destination"), chosenByLearner: hit(e) })),
  ].slice(0, 6);
  return {
    kind: "dilemma-observations",
    dilemma: { id: edge.id, from: edge.from, fromName: itemName(ix, edge.from), reaction: edge.reaction, to: edge.to, toName: itemName(ix, edge.to), ruleset: rules.ruleset },
    answer: { text: submission.answer, ...(option ? { optionIndex: submission.optionIndex, optionLabel: option.label, ...(option.graphId ? { optionGraphId: option.graphId } : {}) } : {}) },
    matches,
    matchesThisDilemma: matchedIds.has(edge.id) || reached.has(edge.to),
    matchesSiblingDilemma: siblings.some(e => e.id !== edge.id && hit(e)),
    matchesEdgeDestination: [...techniques, ...followUps].some(hit),
    matched,
    alternativesThatAlsoPunish: alsoPunish,
    note: "Fuzzy text match against graph names and aliases. Observations only; a paraphrase may not match. Judge the answer yourself.",
  };
}
