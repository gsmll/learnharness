import type { Scenario } from "./types.ts";

/** Seed scenarios. Every NPC is written to stay inside the learner's known words. */
export const SCENARIOS: Scenario[] = [
	{ id: "greeting", title: "Meeting a friend", setting: "You run into a friendly acquaintance on campus and chat.", npc: "Xiao Li, a cheerful classmate", goal: "Greet, ask how they are, say your name and where you are from." },
	{ id: "street-food", title: "Street food stall", setting: "A busy street stall sells jiaozi, noodles and tea. The seller is brisk and friendly.", npc: "the stall owner (老板)", goal: "Order something to eat and drink and ask the price." },
	{ id: "taxi", title: "Taking a taxi", setting: "You get into a taxi and need to reach a hotel in Beijing.", npc: "the taxi driver (师傅)", goal: "Say where you want to go and answer the driver's simple questions." },
	{ id: "haggling", title: "Haggling at a market", setting: "A clothes stall in a market. The first price is always too high.", npc: "a market seller who loves to bargain", goal: "Ask the price, say it is too expensive, and negotiate." },
	{ id: "restaurant", title: "Ordering in a restaurant", setting: "A small family restaurant at lunchtime.", npc: "the waiter (服务员)", goal: "Ask for a table, order two dishes and a drink, ask for the bill." },
	{ id: "introductions", title: "Meeting someone new", setting: "A language exchange evening. You meet a new person.", npc: "Wang Ming, a friendly language exchange partner", goal: "Introduce yourself, ask about their work or study, find something in common." },
	{ id: "directions", title: "Asking for directions", setting: "You are lost near a subway station.", npc: "a helpful passer-by", goal: "Ask where something is and understand left/right/straight." },
	{ id: "phone-shop", title: "Buying a phone card", setting: "A small shop sells SIM cards and phone accessories.", npc: "the shop assistant", goal: "Ask for what you need and understand the price and what to do next." },
];

export const scenarioById = (id: string): Scenario | undefined => SCENARIOS.find(s => s.id === id);
