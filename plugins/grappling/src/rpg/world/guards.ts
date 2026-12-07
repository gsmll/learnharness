import type { WorldPart } from "../types.ts";
// Region fragments append to the shared arrays in `./guards/dsl.ts`; import for their side effects, then read.
import { blocked, options, situations, threats } from "./guards/dsl.ts";
import "./guards/closed.ts";
import "./guards/half.ts";
import "./guards/open.ts";
import "./guards/legs.ts";
import "./guards/passing.ts";

/**
 * Region: guards. Closed, half (incl. knee shield and deep half), butterfly, seated open, DLR, K-guard and X-guard from
 * both sides, plus the leg entanglements (SLX, outside ashi, saddle, 50/50) with their entries, finishes and escapes,
 * and the passing platforms (headquarters, knee slice, over-under, leg drag, stack, toreando, body lock).
 * Every entry is AI-authored seed, unverified (`source: "seed"`).
 */
export const GUARDS: WorldPart = {
  start: "sit.open.bottom.seated",
  situations,
  options,
  blocked,
  threats,
};
