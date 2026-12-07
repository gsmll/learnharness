import { mergeWorld } from "../validate.ts";
import type { World } from "../types.ts";
import { STANDING } from "./standing.ts";
import { GUARDS } from "./guards.ts";
import { PINS } from "./pins.ts";

/** The full situation world: AI-authored seed, unverified (`source: "seed"`). */
export const WORLD: World = mergeWorld([STANDING, GUARDS, PINS]);
