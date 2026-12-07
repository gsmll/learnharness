/** Dev helper: print Journey validation problems and (when CC-CEDICT is available) pinyin verification results.
 * Usage: MANDARIN_CEDICT=/path/to/cedict.txt npx tsx scripts/journey-check.ts */
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { parseCedict } from "../src/catalog.ts";
import { CHAINS, VOCAB } from "../src/journey/index.ts";
import { validateChains, verifyAgainstCedict } from "../src/journey/validate.ts";

const problems = validateChains(CHAINS, VOCAB);
console.log(`${CHAINS.length} chains, ${CHAINS.reduce((n, c) => n + c.steps.length, 0)} steps, ${VOCAB.words().filter(w => !w.starter).length} lexicon words`);
console.log(problems.length ? problems.join("\n") : "structure + language: OK");
const file = process.env.MANDARIN_CEDICT ?? path.join(import.meta.dirname, "..", ".cache", "cedict.txt.gz");
if (fs.existsSync(file)) {
	const bytes = fs.readFileSync(file);
	const text = file.endsWith(".gz") ? zlib.gunzipSync(bytes).toString() : bytes.toString("utf8");
	const cedict = verifyAgainstCedict(parseCedict(text), VOCAB);
	console.log(cedict.length ? cedict.join("\n") : "CC-CEDICT: OK");
} else console.log(`CC-CEDICT: not checked (no file at ${file})`);
