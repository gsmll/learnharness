import assert from "node:assert/strict";
import { test } from "node:test";
import { SYLLABLES, applySandhi, applyTone, chartCell, isValidSyllable, markedToNumbered, numberedToMarked, parseSyllable, splitPinyin, stripTone, withTone } from "../src/pinyin.ts";

test("tone marks follow the a/e/ou/last-vowel rule", () => {
	assert.equal(applyTone("ma", 1), "mā");
	assert.equal(applyTone("hao", 3), "hǎo");
	assert.equal(applyTone("gou", 3), "gǒu");
	assert.equal(applyTone("liu", 2), "liú");
	assert.equal(applyTone("hui", 4), "huì");
	assert.equal(applyTone("nü", 3), "nǚ");
	assert.equal(applyTone("de", 5), "de");
	assert.equal(applyTone("xue", 2), "xué");
});

test("numbered ↔ marked conversion", () => {
	assert.equal(numberedToMarked("ni3 hao3"), "nǐ hǎo");
	assert.equal(numberedToMarked("nu:3 er2"), "nǚ ér");
	assert.equal(numberedToMarked("xue2 sheng5"), "xué sheng");
	assert.equal(markedToNumbered("nǐ hǎo"), "ni3 hao3");
	assert.equal(markedToNumbered("nǚér"), "nv3 er2");
});

test("splitPinyin handles spaces, run-together text and apostrophes", () => {
	assert.deepEqual(splitPinyin("nǐ hǎo"), ["nǐ", "hǎo"]);
	assert.deepEqual(splitPinyin("nǐhǎo"), ["nǐ", "hǎo"]);
	assert.deepEqual(splitPinyin("ni3hao3"), ["ni3", "hao3"]);
	assert.deepEqual(splitPinyin("xīān"), ["xīān"], "ambiguous without an apostrophe (xian): kept whole");
	assert.deepEqual(splitPinyin("xī'ān"), ["xī", "ān"]);
	assert.deepEqual(splitPinyin("péngyou"), ["péng", "you"]);
	assert.deepEqual(splitPinyin("Zhōngguó"), ["Zhōng", "guó"]);
});

test("splitPinyin follows orthography: vowel starts, digit boundaries and erhua", () => {
	assert.deepEqual(splitPinyin("kěnéng"), ["kě", "néng"]);
	assert.deepEqual(splitPinyin("Jiānádà"), ["Jiā", "ná", "dà"]);
	assert.deepEqual(splitPinyin("lǐnà"), ["lǐ", "nà"]);
	assert.deepEqual(splitPinyin("xi1an1"), ["xi1", "an1"], "digits are hard boundaries");
	assert.deepEqual(splitPinyin("yìdiǎnr"), ["yì", "diǎnr"]);
	assert.deepEqual(splitPinyin("nǎr"), ["nǎr"]);
	assert.deepEqual(splitPinyin("huār"), ["huār"]);
	assert.deepEqual(splitPinyin("nǚér"), ["nǚ", "ér"]);
	assert.deepEqual(splitPinyin("nǚ'ér"), ["nǚ", "ér"]);
	assert.deepEqual(splitPinyin("érzi"), ["ér", "zi"]);
	assert.deepEqual(splitPinyin("èr"), ["èr"]);
	assert.equal(markedToNumbered("nǚér"), "nv3 er2");
	assert.equal(parseSyllable("diǎnr")?.final, "ianr");
	assert.equal(parseSyllable("nǎr")?.final, "ar");
});

test("inventory has the standard ~400 syllables and rejects non-syllables", () => {
	assert.ok(SYLLABLES.length > 390 && SYLLABLES.length < 430, String(SYLLABLES.length));
	for (const s of ["ma", "zhuang", "nü", "lüe", "yuan", "wu", "er", "ju"]) assert.ok(isValidSyllable(s), s);
	for (const s of ["zhi5x", "bx", "qu" + "u", "fie"]) assert.ok(!isValidSyllable(s), s);
});

test("parseSyllable returns initial, final and tone, expanding y/w and ju/qu/xu", () => {
	assert.deepEqual(parseSyllable("shuǐ"), { initial: "sh", final: "ui", tone: 3, base: "shui" });
	assert.deepEqual(parseSyllable("jù"), { initial: "j", final: "ü", tone: 4, base: "ju" });
	assert.equal(parseSyllable("yī")?.final, "i");
	assert.equal(parseSyllable("wǒ")?.final, "uo");
	assert.equal(parseSyllable("yuè")?.final, "üe");
	assert.equal(parseSyllable("zzz"), null);
});

test("chart cells follow orthography", () => {
	assert.equal(chartCell("j", "ü"), "ju");
	assert.equal(chartCell("n", "ü"), "nü");
	assert.equal(chartCell("j", "a"), null);
	assert.equal(chartCell("b", "a"), "ba");
	assert.equal(chartCell("zh", "uang"), "zhuang");
	assert.equal(chartCell("b", "uang"), null);
});

test("stripTone reads marks and digits", () => {
	assert.deepEqual(stripTone("lǜ"), { base: "lü", tone: 4 });
	assert.deepEqual(stripTone("lv4"), { base: "lü", tone: 4 });
	assert.deepEqual(stripTone("ma"), { base: "ma", tone: 5 });
});

test("sandhi: 3-3, 一 and 不", () => {
	assert.deepEqual(applySandhi(["nǐ", "hǎo"]).tones, [2, 3]);
	assert.deepEqual(applySandhi(["wǒ", "hěn", "hǎo"]).tones, [2, 2, 3]);
	assert.deepEqual(applySandhi(["bù", "shì"], ["不", "是"]).tones, [2, 4]);
	assert.deepEqual(applySandhi(["bù", "hǎo"], ["不", "好"]).tones, [4, 3]);
	assert.deepEqual(applySandhi(["yī", "gè"], ["一", "个"]).tones, [2, 4]);
	assert.deepEqual(applySandhi(["yī", "bēi"], ["一", "杯"]).tones, [4, 1]);
	assert.deepEqual(applySandhi(["yī", "nián"], ["一", "年"]).tones, [4, 2]);
	assert.deepEqual(applySandhi(["yī", "diǎn"], ["一", "点"]).tones, [4, 3]);
	assert.deepEqual(applySandhi(["dì", "yī"], ["第", "一"]).tones, [4, 1], "一 in final position is unchanged");
	assert.equal(withTone("nǐ", 2), "ní");
});

test("sandhi respects ordinals, dates, numbers and reduplication", () => {
	assert.deepEqual(applySandhi(["dì", "yī", "cì"], ["第", "一", "次"]).tones, [4, 1, 4], "第一次 keeps yī");
	assert.deepEqual(applySandhi(["yī", "lóu"], ["一", "楼"]).tones, [1, 2], "一楼 (first floor) keeps yī");
	assert.deepEqual(applySandhi(["yī", "yuè"], ["一", "月"]).tones, [1, 4], "dates keep yī");
	assert.deepEqual(applySandhi(["shí", "yī"], ["十", "一"]).tones, [2, 1], "numbers keep yī");
	assert.deepEqual(applySandhi(["yī", "jiǔ", "jiǔ", "bā"], ["一", "九", "九", "八"]).tones, [1, 2, 3, 1]);
	assert.deepEqual(applySandhi(["xiǎng", "yī", "xiǎng"], ["想", "一", "想"]).tones, [3, 5, 3], "V一V is neutral");
	assert.deepEqual(applySandhi(["duì", "bù", "duì"], ["对", "不", "对"]).tones, [4, 5, 4], "V不V is neutral");
	assert.deepEqual(applySandhi(["yī", "gè"], ["一", "个"]).tones, [2, 4]);
	assert.deepEqual(applySandhi(["yí", "gè"], ["一", "个"]).tones, [2, 4], "already-marked yí is left alone");
	assert.deepEqual(applySandhi(["bú", "shì"], ["不", "是"]).tones, [2, 4], "already-marked bú is left alone");
	assert.deepEqual(applySandhi(["bù", "shì"], ["不", "是"]).tones, [2, 4]);
});
