import type { SimAnnotations } from "../types.ts";
import { MICRO } from "./micro.ts";
import { STANDING_SIM } from "./standing.ts";
import { GUARDS_SIM } from "./guards.ts";
import { PINS_SIM } from "./pins.ts";

/** All sim annotations: generic micro actions plus per-region situation/option/threat annotations. */
export const SIM: SimAnnotations = {
  micro: MICRO,
  situations: [...STANDING_SIM.situations, ...GUARDS_SIM.situations, ...PINS_SIM.situations],
  options: [...STANDING_SIM.options, ...GUARDS_SIM.options, ...PINS_SIM.options],
  threats: [...STANDING_SIM.threats, ...GUARDS_SIM.threats, ...PINS_SIM.threats],
};
