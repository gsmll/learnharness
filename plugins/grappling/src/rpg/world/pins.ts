import type { WorldPart } from "../types.ts";
import { Region } from "./pins/dsl.ts";
import { sideTop } from "./pins/side-top.ts";
import { sideBottom } from "./pins/side-bottom.ts";
import { kesa } from "./pins/kesa.ts";
import { kobNs } from "./pins/kob-ns.ts";
import { mountTop } from "./pins/mount-top.ts";
import { mountBottom } from "./pins/mount-bottom.ts";

/**
 * Region: side control, the kesa family, knee on belly, north-south and the mount family, from both sides.
 * All content is `source: "seed"` (AI-authored, unverified).
 */
export const PINS: WorldPart = {
  // Region-local entry for isolated validation; the full world takes its start from STANDING.
  start: "sit.side.top.settled",
  ...buildPins(),
};

function buildPins(): WorldPart {
  const r = new Region();
  sideTop(r);
  sideBottom(r);
  kesa(r);
  kobNs(r);
  mountTop(r);
  mountBottom(r);
  return r.part();
}
