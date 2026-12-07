import type { PoseSpec } from "../solve.ts";
import { BACK } from "./back.ts";
import { GUARDS } from "./guards.ts";
import { LEGS } from "./legs.ts";
import { MORE } from "./more.ts";
import { PINS, PINS_EXTRA } from "./pins.ts";
import { STANDING } from "./standing.ts";
import { POSITIONS } from "../../../../seed/positions.ts";

const ALL: Record<string, PoseSpec> = { ...STANDING, ...MORE, ...GUARDS, ...LEGS, ...PINS, ...PINS_EXTRA, ...BACK };
const known = new Set(POSITIONS.map(p => p.id));
for (const id of Object.keys(ALL)) if (!known.has(id)) throw new Error(`pose spec ${id} is not a graph position`);

/** One spec per graph position, in graph order so `hub` fallbacks pick the first (most representative) pose of a hub. */
export const POSITION_SPECS: Record<string, PoseSpec> = Object.fromEntries(POSITIONS.filter(p => ALL[p.id]).map(p => [p.id, ALL[p.id]!]));

/** Graph positions with no spec (they resolve to a hub default). */
export const MISSING_SPECS: string[] = POSITIONS.filter(p => !ALL[p.id]).map(p => p.id);
