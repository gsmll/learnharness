/**
 * Sim annotations for the guards region (src/rpg/world/guards/**).
 *
 * Besides the common action tags, this region emits these tags (all documented in guards/helpers.ts):
 * triangle, armbar, kimura, omoplata, guillotine, darce, heel-hook, straight-ankle, kneebar,
 * toe-hold, calf-slicer, arm-drag, flower-sweep, technical-stand-up, bodylock, and the positional
 * entry/finish tags in the split files.
 */
import type { SimAnnotations } from "../types.ts";
import * as closed from "./guards/closed.ts";
import * as half from "./guards/half.ts";
import * as open from "./guards/open.ts";
import * as legs from "./guards/legs.ts";
import * as passing from "./guards/passing.ts";

/** Sim annotations for the guards region (src/rpg/world/guards/**). */
export const GUARDS_SIM: Omit<SimAnnotations, "micro"> = {
  situations: [
    ...closed.situations, ...half.situations, ...open.situations, ...legs.situations, ...passing.situations,
  ],
  options: [
    ...closed.options, ...half.options, ...open.options, ...legs.options, ...passing.options,
  ],
  threats: [
    ...closed.threats, ...half.threats, ...open.threats, ...legs.threats, ...passing.threats,
  ],
};
