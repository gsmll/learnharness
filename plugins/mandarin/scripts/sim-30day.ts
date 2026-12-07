/** 30-day Today simulation (read-only, no model calls, no network). Rebuilds the audit's probe:
 * a fresh Store + MandarinService with the bundled data, five new items a day, every due card graded
 * Good, learning steps repeated every 11 minutes. Each day also plays the next Journey step once its
 * chunks are pre-taught (a Challenge pass on the scene card), so the curriculum advances.
 *
 * Run: npx tsx scripts/sim-30day.ts [days]
 * Prints a compact table plus full JSON snapshots for days 1, 7 and 30. */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { Datasets } from "../src/datasets.ts";
import { nextJourneyStep, planToday, ensureSceneItem, stepChunks } from "../src/plan.ts";
import { localDate } from "../src/srs.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";
import type { Item, ItemKind } from "../src/types.ts";

const days = Number(process.argv[2] ?? 30);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-sim-"));
let clock = new Date(2026, 0, 5, 9, 0, 0, 0);
const store = new Store(dir, () => clock);
const datasets = new Datasets(dir, { now: () => clock });
const service = new MandarinService(store, datasets, () => clock);

interface Snapshot {
	day: number;
	date: string;
	introduced: { id: string; kind: ItemKind; hanzi?: string; pinyin?: string; gloss: string }[];
	introducedCount: number;
	cumulative: Record<string, number>;
	reviewsToday: number;
	knownCount: number;
	knownWords: string[];
	reviewedKnown: string[];
	cards: number;
	journeySteps: number;
}

const snapshots: Snapshot[] = [];

const introducedOn = (date: string): Item[] => Object.values(store.state.items as Record<string, Item>)
	.filter(item => item.introducedAt && localDate(new Date(item.introducedAt)) === date);

const cumulativeByKind = (): Record<string, number> => {
	const counts: Record<string, number> = {};
	for (const item of Object.values(store.state.items as Record<string, Item>)) if (item.introducedAt) counts[item.kind] = (counts[item.kind] ?? 0) + 1;
	return counts;
};

for (let day = 1; day <= days; day++) {
	const date = localDate(clock);
	for (let pass = 0; pass < 40; pass++) {
		const queue = service.queue();
		if (!queue.entries.length) break;
		for (const entry of queue.entries) {
			if (entry.type === "intro") service.introduce(entry.itemId, { countsToLimit: true });
			else service.grade(entry.itemId, entry.channel, 3);
		}
		clock = new Date(clock.getTime() + 11 * 60_000);
	}
	// Play the next Journey step when every chunk in it has been pre-taught.
	const next = nextJourneyStep(store.state.journey);
	if (next) {
		const chunks = stepChunks(next.step);
		const ready = chunks.every(chunk => {
			const item = service.getItem(`word:${chunk}`) ?? service.getItem(`char:${chunk}`);
			return !item || !!store.state.items[item.id]?.introducedAt;
		});
		if (ready) {
			const scene = ensureSceneItem(service, next.chain.id, next.step.id);
			if (scene) service.recordEvidence({ itemId: scene.id, channel: "respond", outcome: "pass", confidence: 0.8, source: "challenge" });
			const now = clock.toISOString();
			const prior = store.state.journey.steps[next.step.id];
			store.state.journey.steps[next.step.id] = { visits: (prior?.visits ?? 0) + 1, first: prior?.first ?? now, last: now };
			store.save();
		}
	}
	const known = store.knownItems(["word", "character"]);
	const log = store.readLog(100000).filter(entry => localDate(new Date(entry.at)) === date);
	const introduced = introducedOn(date);
	snapshots.push({
		day, date,
		introduced: introduced.map(item => ({ id: item.id, kind: item.kind, ...(item.hanzi ? { hanzi: item.hanzi } : {}), ...(item.pinyin ? { pinyin: item.pinyin } : {}), gloss: item.gloss })),
		introducedCount: introduced.length,
		cumulative: cumulativeByKind(),
		reviewsToday: log.length,
		knownCount: known.length,
		knownWords: known.map(item => item.hanzi!).filter(Boolean).sort(),
		reviewedKnown: known.filter(item => store.cardsOf(item.id).some(card => card.fsrs.state === 2)).map(item => item.hanzi!).filter(Boolean).sort(),
		cards: store.allCards().length,
		journeySteps: Object.keys(store.state.journey.steps).length,
	});
	clock = new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + 1, 9, 0, 0, 0);
}

const show = process.argv[3] === "all" ? new Set(snapshots.map(snapshot => snapshot.day)) : new Set([1, 7, 30].filter(day => day <= days));
for (const snapshot of snapshots) {
	if (!show.has(snapshot.day)) continue;
	console.log(`\n===== DAY ${snapshot.day} (${snapshot.date}) =====`);
	console.log(`new items today (${snapshot.introduced.length}):`);
	for (const item of snapshot.introduced) console.log(`  ${item.kind.padEnd(10)} ${(item.hanzi ?? "").padEnd(10)} ${(item.pinyin ?? "").padEnd(22)} ${item.gloss}`);
	console.log(`cumulative introduced: ${JSON.stringify(snapshot.cumulative)}`);
	console.log(`reviews today: ${snapshot.reviewsToday}`);
	console.log(`known (strict): ${snapshot.knownCount} — ${snapshot.knownWords.join(" ") || "(none)"}`);
	console.log(`cards: ${snapshot.cards}; journey steps played: ${snapshot.journeySteps}`);
}

console.log("\n===== TABLE =====");
console.log("day  new  cards  reviews  known  steps  words(known)");
for (const snapshot of snapshots) {
	if ([1, 7, 30].includes(snapshot.day) || snapshot.day % 5 === 0) {
		console.log(`${String(snapshot.day).padStart(3)}  ${String(snapshot.introducedCount).padStart(3)}  ${String(snapshot.cards).padStart(5)}  ${String(snapshot.reviewsToday).padStart(7)}  ${String(snapshot.knownCount).padStart(5)}  ${String(snapshot.journeySteps).padStart(5)}  ${snapshot.knownWords.slice(0, 25).join(" ")}`);
	}
}

console.log("\n===== JSON (days 1, 7, 30) =====");
console.log(JSON.stringify(snapshots.filter(s => show.has(s.day)), null, 2));
