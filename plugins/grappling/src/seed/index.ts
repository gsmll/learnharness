import type { Graph } from "../types.ts";
import { HUBS, POSITIONS, PRINCIPLES } from "./positions.ts";
import { SUBMISSIONS } from "./subs.ts";
import { TECHNIQUES } from "./techniques.ts";
import { DILEMMAS } from "./dilemmas.ts";

/** AI-authored seed graph; every entry has `source: "seed"` and is unverified. */
export const SEED_GRAPH: Graph = {
  hubs: HUBS,
  nodes: [...POSITIONS, ...PRINCIPLES, ...SUBMISSIONS],
  edges: [...TECHNIQUES, ...DILEMMAS],
};
