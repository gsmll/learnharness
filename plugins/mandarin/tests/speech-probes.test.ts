import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseSwaps, probeReadings, type ProbeKind } from "../scripts/speech-probes.ts";
import { SpeechLexicon } from "../src/speech/lexicon.ts";
import type { Tone } from "../src/pinyin.ts";

interface Eligible {
	index: number;
	pinyin: string;
	surface: Tone;
	citation: Tone;
	window: { start: number; end: number };
	voiced: number;
}

const syllable = (index: number, surface: Tone): Eligible => ({
	index, pinyin: `ma${surface}`, surface, citation: surface,
	window: { start: index * 0.2, end: index * 0.2 + 0.12 }, voiced: 10,
});

test("chooseSwaps covers the 2↔3, 1↔4 and flat learner errors in a stable order", () => {
	const chosen = chooseSwaps([syllable(0, 2), syllable(1, 4), syllable(2, 3), syllable(3, 1)]);
	assert.deepEqual(chosen.map(item => item.kind), ["2to3", "1to4", "flat"]);
	assert.deepEqual(chosen.map(item => item.index), [0, 3, 1]);
	assert.deepEqual(chosen.map(item => item.producedTone), [3, 4, 5]);
});

test("chooseSwaps prefers a third tone for the 2↔3 pair when there is no second tone", () => {
	const chosen = chooseSwaps([syllable(0, 3), syllable(1, 1)]);
	assert.equal(chosen[0]?.kind, "3to2");
	assert.equal(chosen[0]?.producedTone, 2);
});

test("chooseSwaps never uses a neutral citation tone and returns at most three probes", () => {
	const chosen = chooseSwaps([syllable(0, 5), syllable(1, 4), syllable(2, 2), syllable(3, 1)]);
	assert.equal(chosen.length, 3);
	assert.ok(chosen.every(item => item.kind !== ("flat" as ProbeKind) || item.producedTone === 5));
	assert.ok(chosen.every(item => item.index !== 0));
});

test("probeReadings keeps sandhi surface tones separate from the citation reading", () => {
	const lexicon = SpeechLexicon.from(null);
	const readings = probeReadings({
		source: "aishell3", id: "x", audioId: "x", text: "你好", author: "speaker",
		license: "Apache-2.0", split: "dev", pinyin: "ni3 hao3",
	}, lexicon);
	assert.ok(readings);
	assert.deepEqual(readings.pinyin, ["ni3", "hao3"]);
	assert.deepEqual(readings.surface, [2, 3]);
});

test("probeReadings rejects a reading whose syllable count does not match the hanzi", () => {
	const lexicon = SpeechLexicon.from(null);
	assert.equal(probeReadings({
		source: "aishell3", id: "x", audioId: "x", text: "你好", author: "speaker",
		license: "Apache-2.0", split: "dev", pinyin: "ni3",
	}, lexicon), null);
});
