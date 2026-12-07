/** Sim annotations for the standing region (src/rpg/world/standing/**). */
import type { SimAnnotations } from "../types.ts";
import { STANDING_OPTIONS_CLINCH } from "./standing/options-clinch.ts";
import { STANDING_OPTIONS_FRONTHEAD } from "./standing/options-fronthead.ts";
import { STANDING_OPTIONS_NEUTRAL } from "./standing/options-neutral.ts";
import { STANDING_OPTIONS_TURTLE_BACK } from "./standing/options-turtle-back.ts";
import { STANDING_SITUATIONS } from "./standing/situations.ts";
import { STANDING_THREATS } from "./standing/threats.ts";

export const STANDING_SIM: Omit<SimAnnotations, "micro"> = {
  situations: STANDING_SITUATIONS,
  options: [
    ...STANDING_OPTIONS_NEUTRAL,
    ...STANDING_OPTIONS_CLINCH,
    ...STANDING_OPTIONS_FRONTHEAD,
    ...STANDING_OPTIONS_TURTLE_BACK,
  ],
  threats: STANDING_THREATS,
};
