import type { WorldPart } from "../types.ts";
import { Region } from "./standing/dsl.ts";
import { DISTANCE } from "./standing/ids.ts";
import { neutral } from "./standing/neutral.ts";
import { clinch } from "./standing/clinch.ts";
import { single } from "./standing/single.ts";
import { fronthead } from "./standing/fronthead.ts";
import { turtle } from "./standing/turtle.ts";
import { back } from "./standing/back.ts";
import { more } from "./standing/more.ts";

/** Region: standing, takedowns/throws, front headlock, turtle, back control (both sides). Owned by the standing content author. */
const region = new Region();
neutral(region);
clinch(region);
single(region);
fronthead(region);
turtle(region);
back(region);
more(region);

export const STANDING: WorldPart = region.part(DISTANCE);
