/** Aggregates the pins annotations. Split per group because the region has 126 situations and 342 options. */
import type { SimAnnotations } from "../../types.ts";
import { MOUNTBOTTOM_OPTIONS, MOUNTBOTTOM_THREATS } from "./opts-mountbottom.ts";
import { MOUNTTOP_OPTIONS, MOUNTTOP_THREATS } from "./opts-mounttop.ts";
import { KESA_OPTIONS, KESA_THREATS } from "./opts-kesa.ts";
import { KOBNS_OPTIONS, KOBNS_THREATS } from "./opts-kobns.ts";
import { SIDE_OPTIONS, SIDE_THREATS } from "./opts-side.ts";
import { KESA_STATES } from "./states-kesa.ts";
import { KOBNS_STATES } from "./states-kobns.ts";
import { MOUNT_STATES } from "./states-mount.ts";
import { SIDE_STATES } from "./states-side.ts";

/** Sim annotations for the pins region (src/rpg/world/pins/**). */
export const PINS_SIM: Omit<SimAnnotations, "micro"> = {
  situations: [...SIDE_STATES, ...KESA_STATES, ...KOBNS_STATES, ...MOUNT_STATES],
  options: [...SIDE_OPTIONS, ...KESA_OPTIONS, ...KOBNS_OPTIONS, ...MOUNTTOP_OPTIONS, ...MOUNTBOTTOM_OPTIONS],
  threats: [...SIDE_THREATS, ...KESA_THREATS, ...KOBNS_THREATS, ...MOUNTTOP_THREATS, ...MOUNTBOTTOM_THREATS],
};
