/** Opt-in diagnostic for the in-sample TTS homophone set.
 *
 *   MANDARIN_WHISPER_E2E=1 npx tsx --test tests/speech-regress.test.ts
 *
 * The attempt voice is also one of the reference voices here, so these numbers are an in-sample upper
 * bound, not generalisation. The acceptance test is `scripts/speech-heldout.ts`, which uses held-out
 * speakers. This run still catches regressions in the lexical/sandhi/alignment path.
 */
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { runRegression } from "../scripts/speech-regress.ts";

const enabled = process.env.MANDARIN_WHISPER_E2E === "1" && process.platform === "darwin";
const binary = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";

test("in-sample TTS homophone diagnostic (not a generalisation test)", { skip: !enabled ? "set MANDARIN_WHISPER_E2E=1" : false }, async () => {
	if (!fs.existsSync(binary)) return; // whisper.cpp is optional; skip without failing
	const root = path.resolve(import.meta.dirname, "..");
	const json = path.join(root, ".cache", "speech-regress", "report-e2e.json");
	const { summary } = await runRegression({ json });
	assert.ok(summary.tonePairs >= 10, `tone pairs: ${summary.tonePairs}`);
	assert.ok(summary.segmentPairs >= 5, `segment pairs: ${summary.segmentPairs}`);
	// In-sample diagnostic only. The current operating point prefers native acceptance, so the wrong
	// tone/segment catches are lower than the old strict scorer; these floors catch regressions.
	assert.ok(summary.toneRate >= 0.12, `wrong tones caught ${(summary.toneRate * 100).toFixed(1)}% (${summary.toneCaught}/${summary.tonePairs})`);
	assert.ok(summary.segmentRate >= 0.4, `wrong segments caught ${(summary.segmentRate * 100).toFixed(1)}% (${summary.segmentCaught}/${summary.segmentPairs})`);
	assert.ok(summary.correctRate >= 0.6, `correct lines passed ${(summary.correctRate * 100).toFixed(1)}% (${summary.correctPass}/${summary.n})`);
});
