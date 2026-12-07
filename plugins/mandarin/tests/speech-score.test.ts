import assert from "node:assert/strict";
import { test } from "node:test";
import { targetContour } from "../src/pitch.ts";
import { scoreTone } from "../src/speech/tone.ts";
import { normalizeHanzi, BUILTIN_CHAR_MAP } from "../src/speech/hanzi.ts";
import { SpeechLexicon } from "../src/speech/lexicon.ts";
import { alignSyllables, lcsLength, scoreAttempt, syllableWindows, type PitchInfo, type ScoreInput } from "../src/speech/score.ts";
import type { Tone } from "../src/pinyin.ts";

/** Character→pinyin stub for tests: recognition syllabification without loading CC-CEDICT. */
const READINGS: Record<string, string> = {
	你: "nǐ", 好: "hǎo", 尼: "ní", 知: "zhī", 道: "dào", 资: "zī", 妈: "mā", 马: "mǎ", 女: "nǚ", 努: "nǔ",
	三: "sān", 桑: "sāng", 谢: "xiè", 社: "shè", 人: "rén", 林: "lín", 吃: "chī", 七: "qī", 次: "cì", 鱼: "yú", 游: "yóu", 她: "tā", 他: "tā", 塌: "tā",
};
const syllabify = (hanzi: string) => [...hanzi].filter(ch => READINGS[ch]).map(ch => ({ chars: ch, pinyin: READINGS[ch]!, known: true }));

/** Two-syllable pitch: `first` and `second` are Chao level functions of t (0..1). */
function pitchFor(first: (t: number) => number, second: (t: number) => number, points = 24): PitchInfo {
	const levels = [
		...Array.from({ length: points }, (_, i) => first(i / (points - 1))),
		...Array.from({ length: points }, (_, i) => second(i / (points - 1))),
	];
	return { levels, startSeconds: 0, endSeconds: 1, calibrated: true };
}

const flat = (level: number) => () => level;
const ramp = (a: number, b: number) => (t: number) => a + (b - a) * t;
/** Full third tone: 2 → 1 → 4 (Chao 214). */
const dip = (t: number) => (t < 0.4 ? 2 - 2.5 * t : 1 + 5 * (t - 0.4));

function score(input: Omit<ScoreInput, "syllabify">) {
	return scoreAttempt({ ...input, syllabify });
}

test("tone contours from pitch score per syllable: level and dipping pass, flat third fails", () => {
	const good = score({
		target: { hanzi: "妈马", pinyin: "mā mǎ" },
		recognition: { text: "妈马" },
		pitch: pitchFor(flat(5), dip),
	});
	assert.equal(good.syllables.length, 2);
	assert.equal(good.syllables[0]!.tone?.pass, true);
	assert.equal(good.syllables[1]!.tone?.pass, true);
	assert.ok(good.tone !== null && good.tone >= 70, String(good.tone));

	const flatThird = score({
		target: { hanzi: "马", pinyin: "mǎ" },
		recognition: { text: "马" },
		pitch: { levels: Array(24).fill(3), startSeconds: 0, endSeconds: 1, calibrated: true },
	});
	assert.equal(flatThird.syllables[0]!.tone?.pass, false);
	assert.ok(flatThird.feedback.some(line => /stayed flat instead of dipping/.test(line)), flatThird.feedback.join(" | "));
});

test("sandhi is applied before tone scoring: 你好 is judged with a rising first syllable", () => {
	const good = score({
		target: { hanzi: "你好", pinyin: "nǐ hǎo" },
		recognition: { text: "你好" },
		pitch: pitchFor(ramp(3, 5), dip),
	});
	assert.equal(good.syllables[0]!.targetTone, 3);
	assert.equal(good.syllables[0]!.surfaceTone, 2, "nǐ is said ní before hǎo");
	assert.equal(good.syllables[0]!.tone?.pass, true);
	assert.equal(good.syllables[1]!.tone?.pass, true);
	assert.ok(good.pass, JSON.stringify(good));
});

test("alignment handles a dropped syllable, an extra syllable and a substitution", () => {
	const dropped = score({ target: { hanzi: "你好", pinyin: "nǐ hǎo" }, recognition: { text: "你" } });
	assert.equal(dropped.syllables[1]!.heard, null);
	assert.equal(dropped.syllables[1]!.intelligible, false);
	assert.ok(dropped.feedback.some(line => /好.*not heard/.test(line)));

	const extra = score({ target: { hanzi: "你", pinyin: "nǐ" }, recognition: { text: "你好" } });
	assert.equal(extra.syllables[0]!.intelligible, true);

	const substituted = score({ target: { hanzi: "知道", pinyin: "zhī dào" }, recognition: { text: "资道" } });
	assert.equal(substituted.syllables.length, 2);
	assert.equal(substituted.syllables[0]!.heard, "zī");
	assert.equal(substituted.syllables[1]!.heard, "dào");
	assert.equal(substituted.recognizedPinyin, "zī dào");
});

test("initial and final comparison produces specific confusion hints", () => {
	const zhZ = score({ target: { hanzi: "知道", pinyin: "zhī dào" }, recognition: { text: "资道" } });
	assert.equal(zhZ.syllables[0]!.initial.ok, false);
	assert.equal(zhZ.syllables[0]!.final.ok, true);
	assert.match(zhZ.syllables[0]!.initial.hint ?? "", /curls the tongue back/);

	const uUm = score({ target: { hanzi: "女", pinyin: "nǚ" }, recognition: { text: "努" } });
	assert.equal(uUm.syllables[0]!.final.ok, false);
	assert.match(uUm.syllables[0]!.final.hint ?? "", /tongue forward/);

	const nasal = score({ target: { hanzi: "三", pinyin: "sān" }, recognition: { text: "桑" } });
	assert.equal(nasal.syllables[0]!.final.ok, false);
	assert.match(nasal.syllables[0]!.final.hint ?? "", /nasal/);

	const xSh = score({ target: { hanzi: "谢", pinyin: "xiè" }, recognition: { text: "社" } });
	assert.equal(xSh.syllables[0]!.initial.ok, false);
	assert.match(xSh.syllables[0]!.initial.hint ?? "", /tongue forward/);

	const rL = score({ target: { hanzi: "人", pinyin: "rén" }, recognition: { text: "林" } });
	assert.equal(rL.syllables[0]!.initial.ok, false);
	assert.match(rL.syllables[0]!.initial.hint ?? "", /curls back/);

	const qCh = score({ target: { hanzi: "吃", pinyin: "chī" }, recognition: { text: "七" } });
	assert.equal(qCh.syllables[0]!.initial.ok, false);
	assert.match(qCh.syllables[0]!.initial.hint ?? "", /tongue forward/);
});

test("a perfect attempt passes and reports recognizer confidence honestly", () => {
	const perfect = score({
		target: { hanzi: "你好", pinyin: "nǐ hǎo" },
		recognition: { text: "你好", tokens: [{ text: "你好", probability: 0.94, fromMs: 0, toMs: 600 }] },
		pitch: pitchFor(ramp(3, 5), dip),
	});
	assert.ok(perfect.pass);
	assert.equal(perfect.intelligibility, 100);
	assert.equal(perfect.confidence, "high");
	assert.equal(perfect.syllables[0]!.initial.ok, true);
	assert.ok(perfect.feedback.some(line => /✓/.test(line)));

	const unsure = score({
		target: { hanzi: "你好", pinyin: "nǐ hǎo" },
		recognition: { text: "你好", tokens: [{ text: "你好", probability: 0.21 }] },
	});
	assert.equal(unsure.confidence, "low");
	assert.ok(unsure.confidenceNotes.some(note => /21%/.test(note)));
	assert.equal(unsure.tone, null);
	assert.equal(unsure.syllables[0]!.tone, null);
});

test("alignment is dynamic-programming, not positional", () => {
	const parsed = (list: string[]) => list.map(s => ({ base: s, initial: "", final: s, tone: 5 as Tone }));
	// Drop into the scorer's exported DP: an unrelated first recognized syllable should be skipped.
	const steps = alignSyllables(parsed(["ni", "hao"]), parsed(["ma", "ni", "hao"]));
	assert.equal(steps[0]!.recognized, 1);
	assert.equal(steps[1]!.recognized, 2);
	assert.ok(lcsLength(["你", "好"], ["你", "好", "吗"]) === 2);
});

test("even splitting is used without timestamps; token times drive the windows when present", () => {
	const pitch: PitchInfo = { levels: Array.from({ length: 100 }, (_, i) => 1 + (i % 24) / 6), startSeconds: 0, endSeconds: 2, calibrated: false };
	const steps = [{ target: 0, recognized: 0 }, { target: 1, recognized: 1 }];
	const even = syllableWindows(2, steps, [], pitch);
	assert.ok(Math.abs(even[0]!.start) < 0.01 && Math.abs(even[0]!.end - 1) < 0.01);
	assert.ok(Math.abs(even[1]!.end - 2) < 0.01);

	const heard = [
		{ chars: "你", pinyin: "nǐ", known: true, start: 0.2, end: 0.7 },
		{ chars: "好", pinyin: "hǎo", known: true, start: 1.1, end: 1.8 },
	];
	const timed = syllableWindows(2, steps, heard, pitch);
	assert.deepEqual(timed[0], { start: 0.2, end: 0.7 });
	assert.deepEqual(timed[1], { start: 1.1, end: 1.8 });

	const gap = syllableWindows(3, [{ target: 0, recognized: 0 }, { target: 1, recognized: -1 }, { target: 2, recognized: 1 }], [heard[0]!, heard[1]!], pitch);
	assert.ok(gap[1]!.start >= gap[0]!.end && gap[1]!.end <= gap[2]!.start + 1e-9, JSON.stringify(gap));
});

test("traditional characters are normalised before recognition is matched", () => {
	assert.equal(normalizeHanzi("你好嗎？我很好！"), "你好吗？我很好！");
	assert.equal(normalizeHanzi("這個人說甚麼"), "这个人说什么");
	assert.equal(normalizeHanzi("妳好"), "你好");
	assert.ok(BUILTIN_CHAR_MAP.get("說") === "说");

	const extra = new SpeechLexicon().normalize("裏面");
	assert.equal(extra, "裏面", "CC-CEDICT pairs are optional and not loaded for the starter lexicon");

	const lexicon = SpeechLexicon.from([{ traditional: "裏", simplified: "里", pinyin: "li3", numbered: "li3" }]);
	assert.equal(lexicon.normalize("裏面"), "里面");

	const recognized = score({ target: { hanzi: "你好", pinyin: "nǐ hǎo" }, recognition: { text: "你好嗎" } });
	assert.equal(recognized.recognizedText, "你好吗");
	assert.equal(recognized.recognizedPinyin, "nǐ hǎo");
});

test("lexicon syllabifies with word-level pinyin and falls back to characters", () => {
	const lexicon = SpeechLexicon.from([
		{ traditional: "你好", simplified: "你好", pinyin: "ni3 hao3", numbered: "ni3 hao3" },
		{ traditional: "你", simplified: "你", pinyin: "ni3", numbered: "ni3" },
		{ traditional: "好", simplified: "好", pinyin: "hao3", numbered: "hao3" },
		{ traditional: "好", simplified: "好", pinyin: "hao4", numbered: "hao4" },
	]);
	const syllables = lexicon.syllabify("你好");
	assert.deepEqual(syllables.map(item => item.pinyin), ["nǐ", "hǎo"]);
	assert.deepEqual(lexicon.syllabify("你好龘"), [
		{ chars: "你", pinyin: "nǐ", known: true }, { chars: "好", pinyin: "hǎo", known: true }, { chars: "龘", pinyin: "", known: false },
	]);
	assert.deepEqual(lexicon.readings("好"), ["hǎo"]);
});

test("target tones drive the Chao label, including the half-third in context", () => {
	const levels = [...Array(24).fill(2.5), ...Array.from({ length: 24 }, (_, i) => dip(i / 23)), ...Array(24).fill(3)];
	const result = score({
		target: { hanzi: "你好吗", pinyin: "nǐ hǎo ma" },
		recognition: { text: "你好吗" },
		pitch: { levels, startSeconds: 0, endSeconds: 1.5, calibrated: true },
	});
	assert.equal(result.syllables[0]!.tone?.chao, "35");
	assert.equal(result.syllables[1]!.tone?.chao, "21(1)");
	assert.equal(result.syllables[2]!.tone?.chao, "4", "neutral after a 3rd tone sits high");
	assert.ok(targetContour(3, {}, 4).length === 4);
});

test("tone is a gate: correct sounds with flat tones do not pass and never say Clear", () => {
	const flat = score({
		target: { hanzi: "你好", pinyin: "nǐ hǎo" },
		recognition: { text: "你好" },
		pitch: { levels: Array(48).fill(5), startSeconds: 0, endSeconds: 1, calibrated: true },
	});
	assert.equal(flat.soundsPass, true);
	assert.equal(flat.tonesScored, true);
	assert.equal(flat.tonesPass, false);
	assert.equal(flat.pass, false, JSON.stringify(flat));
	assert.doesNotMatch(flat.summary, /Clear!/);
	assert.match(flat.summary, /tones were off/);

	const noPitch = score({ target: { hanzi: "你好", pinyin: "nǐ hǎo" }, recognition: { text: "你好" } });
	assert.equal(noPitch.tonesScored, false);
	assert.equal(noPitch.tonesPass, false);
	assert.equal(noPitch.pass, false);
	assert.doesNotMatch(noPitch.summary, /Clear!/);
});

test("Journey vocabulary, character identity, safe t2s and erhua work without a download", () => {
	const lexicon = new SpeechLexicon();
	assert.deepEqual(lexicon.readings("给您"), ["gěi", "nín"]);
	assert.deepEqual(lexicon.readings("便宜"), ["pián", "yi"]);
	assert.deepEqual(lexicon.readings("行"), ["xíng"]);
	assert.deepEqual(lexicon.syllabify("这儿"), [{ chars: "这儿", pinyin: "zhèr", known: true }]);
	assert.deepEqual(lexicon.syllabify("一点儿"), [
		{ chars: "一", pinyin: "yì", known: true }, { chars: "点儿", pinyin: "diǎnr", known: true },
	]);
	assert.deepEqual(lexicon.readings("什么"), ["shén", "me"]);

	// CEDICT has 么 幺 (Yao1); the safe map must not rewrite 什么 as 什幺.
	const cedict = SpeechLexicon.from([
		{ traditional: "麼", simplified: "么", pinyin: "me5", numbered: "me5" },
		{ traditional: "么", simplified: "幺", pinyin: "yao1", numbered: "yao1" },
		{ traditional: "哪兒", simplified: "哪儿", pinyin: "na3 r5", numbered: "na3 r5" },
	]);
	assert.equal(cedict.normalize("什么"), "什么");
	assert.equal(cedict.t2sChars.get("么"), undefined);
	assert.deepEqual(cedict.syllabify("哪儿"), [{ chars: "哪儿", pinyin: "nǎr", known: true }]);
});

test("the target reading wins over a dictionary polyphone when the character is identical", () => {
	const c = scoreAttempt({
		target: { hanzi: "便宜", pinyin: "pián yi" },
		recognition: { text: "便宜" },
		syllabify: (hanzi: string) => hanzi === "便宜"
			? [{ chars: "便", pinyin: "biàn", known: true }, { chars: "宜", pinyin: "yí", known: true }]
			: [{ chars: "便", pinyin: "biàn", known: true }, { chars: "宜", pinyin: "yí", known: true }],
	});
	assert.equal(c.syllables[0]!.initial.ok, true);
	assert.equal(c.syllables[1]!.initial.ok, true);
	assert.equal(c.soundsPass, true);
	assert.equal(c.syllables[0]!.soundsSource, "lexicon");
});

test("acoustic evidence can override a repaired transcript and reject a copied one", () => {
	const target = { hanzi: "学生", pinyin: "xuéshēng" };
	const good = score({ target, recognition: { text: "学生" }, pitch: { levels: Array(48).fill(3), startSeconds: 0, endSeconds: 1, calibrated: true }, acousticScores: [90, 90] });
	assert.equal(good.soundsPass, true);
	assert.equal(good.syllables[0]!.soundsSource, "acoustic");

	const repaired = score({
		target,
		recognition: { text: "学生" },
		pitch: { levels: Array(48).fill(3), startSeconds: 0, endSeconds: 1, calibrated: true },
		acousticScores: [20, 90],
	});
	assert.equal(repaired.soundsPass, false);
	assert.equal(repaired.syllables[0]!.soundsOk, false);
	assert.match(repaired.summary, /sounds were not clear/);
});

test("a half-third is a low tone before another syllable, not a flat failure", () => {
	const lowFlat = Array(24).fill(-1);
	const verdict = scoreTone(lowFlat, 3, { next: 5 }, 3, 0.2);
	assert.equal(verdict.pass, true, verdict.reasons.join("; "));
	const highFlat = Array(24).fill(1.5);
	assert.equal(scoreTone(highFlat, 3, { next: 5 }, 3, 0.2).pass, false);
});

test("phrase declination is removed before tones are compared", () => {
	// Three level first tones on a descending baseline: correct tones, a declining phrase.
	const dipAt = (i: number) => { const t = i / 23; return t < 0.4 ? 2.5 - 2.5 * t : 1.5 + 6.25 * (t - 0.4); };
	const levels = [
		...Array.from({ length: 24 }, () => 5),
		...Array.from({ length: 24 }, () => 4),
		...Array.from({ length: 24 }, (_, i) => dipAt(i)),
	];
	const result = score({
		target: { hanzi: "妈妈马", pinyin: "mā mā mǎ" },
		recognition: { text: "妈妈马" },
		pitch: { levels, startSeconds: 0, endSeconds: 3, calibrated: true },
	});
	assert.equal(result.syllables[0]!.tone?.pass, true, JSON.stringify(result.syllables[0]!.tone));
	assert.equal(result.syllables[1]!.tone?.pass, true, JSON.stringify(result.syllables[1]!.tone));
	assert.equal(result.syllables[2]!.tone?.pass, true, JSON.stringify(result.syllables[2]!.tone));
});

test("weak voicing is uncertain, not a confident tone failure", () => {
	const contour = Array.from({ length: 24 }, (_, i) => 1 - 2.5 * (i / 23));
	const verdict = scoreTone(contour, 1, {}, 1, 0.2, { voicing: { ratio: 0.02, seconds: 0.004 } });
	assert.equal(verdict.pass, false);
	assert.equal(verdict.uncertain, true);
});

test("a short drill target judges a mild falling first tone but a long sentence accepts it", () => {
	const contour = Array.from({ length: 24 }, (_, index) => 0.8 - 1.6 * (index / 23));
	const short = scoreTone(contour, 1, {}, 1, 0.2, { utteranceSyllables: 3 });
	assert.equal(short.pass, false);
	assert.match(short.reasons.join(" "), /fell instead of staying level/);
	const long = scoreTone(contour, 1, {}, 1, 0.2, { utteranceSyllables: 8 });
	assert.equal(long.pass, true);
});

test("a passing tone can carry a soft hint towards another tone", () => {
	const contour = Array.from({ length: 24 }, (_, index) => 0.7 - 1.4 * (index / 23));
	const verdict = scoreTone(contour, 1, {}, 1, 0.2, { utteranceSyllables: 8 });
	assert.equal(verdict.pass, true);
	assert.equal(verdict.hint, 4);
});

test("a homophone substitution needs a confident phoneme margin to pass sounds", () => {
	const phone = (all: number) => ({ method: "onnx-ipa-ctc" as const, frames: 50, classes: 33, latencyMs: 0, syllables: [{ syllable: "tā", initial: all, final: all, all, initialBest: "d", finalBest: "a", startSeconds: null, endSeconds: null, confidence: null }] });
	const weak = score({ target: { hanzi: "塌", pinyin: "tā" }, recognition: { text: "他" }, phone: phone(0.04) });
	assert.equal(weak.syllables[0]!.soundsOk, false);
	assert.equal(weak.soundsPass, false);
	const strong = score({ target: { hanzi: "塌", pinyin: "tā" }, recognition: { text: "他" }, phone: phone(0.2) });
	assert.equal(strong.syllables[0]!.soundsOk, true);
});
