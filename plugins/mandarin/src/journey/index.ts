/** Journey content registry. Everything here is AI-authored seed data (`source: "seed"`). */
import starterData from "../data/starter.json";
import { buildVocab, type Vocab } from "./core.ts";
import { arrive } from "./chains/arrive.ts";
import { first } from "./chains/first.ts";
import { booking } from "./chains/booking.ts";
import { directions } from "./chains/directions.ts";
import { food } from "./chains/food.ts";
import { friend } from "./chains/friend.ts";
import { gym } from "./chains/gym.ts";
import { health } from "./chains/health.ts";
import { market } from "./chains/market.ts";
import { EXTRA_READINGS, LEXICON } from "./lexicon.ts";
import type { Chain, Step } from "./types.ts";

export const CHAINS: readonly Chain[] = [first, arrive, food, directions, market, friend, health, booking, gym];

export const STARTER_WORDS = (starterData as unknown as { words: { h: string; p: string; g: string }[] }).words;
export const VOCAB: Vocab = buildVocab(STARTER_WORDS, LEXICON, EXTRA_READINGS);

const STEP_INDEX = new Map<string, { chain: Chain; step: Step }>(CHAINS.flatMap(chain => chain.steps.map(step => [step.id, { chain, step }] as const)));
export const stepOf = (id: string): { chain: Chain; step: Step } | undefined => STEP_INDEX.get(id);
export const chainOf = (id: string): Chain | undefined => CHAINS.find(c => c.id === id);
