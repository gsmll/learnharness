/** Opt-in validation on real native recordings (Tatoeba + AISHELL-3).
 *
 *   MANDARIN_HUMAN_E2E=1 npx tsx --test tests/speech-human.test.ts
 *
 * The clips are correct native speech; a learner should not be told their tones are wrong. The test
 * split's speakers never appear in the dev split used for tuning. Needs whisper-cli, a whisper model
 * (`.cache/whisper-bench/`), the phoneme model for the full path, and network on the first run to fill
 * the audio cache under the OS temp directory. The set is small (109 test clips) and expensive, so it
 * is opt-in like the TTS held-out test.
 */
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { runHumanSet } from "../scripts/speech-human.ts";

const enabled = process.env.MANDARIN_HUMAN_E2E === "1" && process.platform === "darwin";
const binary = process.env.WHISPER_CLI ?? "/opt/homebrew/bin/whisper-cli";

test("native human test split is not rejected", { skip: !enabled ? "set MANDARIN_HUMAN_E2E=1" : false }, async () => {
	if (!fs.existsSync(binary)) return; // whisper.cpp is optional; skip without failing
	const root = path.resolve(import.meta.dirname, "..");
	const json = path.join(root, ".cache", "speech-human", "report-e2e.json");
	const { summaries } = await runHumanSet({ split: "test", json, quiet: true });
	const summary = summaries[0]!;
	assert.ok(summary.n >= 100, `test clips: ${summary.n}`);
	assert.ok(summary.speakers >= 8, `test speakers: ${summary.speakers}`);
	assert.ok(summary.rate >= 0.85, `native correct pass ${(summary.rate * 100).toFixed(1)}% (${summary.correctPass}/${summary.n})`);
	assert.ok(summary.uncertain / summary.n <= 0.25, `native uncertain ${summary.uncertain}/${summary.n}`);
});
