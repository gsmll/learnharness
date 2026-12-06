import { mergeInto } from "./graph.ts";
import { SEED_GRAPH } from "./seed/index.ts";
import type { Graph, Overlay } from "./types.ts";

/** Backend/test entry: the bundled seed merged with the user overlay. The frontend never imports the seed. */
export function mergeGraph(overlay: Overlay | undefined): Graph {
  return mergeInto(SEED_GRAPH, overlay);
}
