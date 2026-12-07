import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { buildApi } from "../src/api.ts";
import { hskItems, parseCedict, parseMmh, readTar, starterItems } from "../src/catalog.ts";
import { Datasets } from "../src/datasets.ts";
import { idsLeafChars, parseIds } from "../src/ids.ts";
import { isValidSyllable } from "../src/pinyin.ts";
import { compareReading, splitReading, suggestFromMistakes, suggestFromPitch, suggestFromReading } from "../src/review-logic.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";
import { Tts } from "../src/tts.ts";
import { channelsFor } from "../src/srs.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-svc-"));
function make(now = () => new Date("2026-05-01T10:00:00Z")) {
	const dir = tmp();
	const store = new Store(dir, now);
	const datasets = new Datasets(dir, { now });
	return { dir, store, datasets, service: new MandarinService(store, datasets, now) };
}

test("starter catalog: ≥150 words with valid, unique, correctly spelled pinyin", () => {
	const items = starterItems("2026-01-01T00:00:00Z");
	const words = items.filter(i => i.kind === "word");
	assert.ok(words.length >= 150, String(words.length));
	assert.equal(new Set(items.map(i => i.id)).size, items.length, "unique ids");
	for (const w of words) {
		const erhua = w.hanzi!.endsWith("儿") && w.hanzi!.length > 1 && /r$/.test(w.pinyin!) && !/ér$/.test(w.pinyin!);
		const syllables = splitReading(erhua ? w.pinyin!.replace(/r$/, "") : w.pinyin!);
		assert.ok(syllables.length >= 1 && syllables.every(isValidSyllable), `${w.hanzi} ${w.pinyin}`);
		assert.equal(syllables.length, [...w.hanzi!].length - (erhua ? 1 : 0), `${w.hanzi} syllable count`);
		assert.equal(w.source, "seed");
	}
	for (const kind of ["syllable", "grammar", "sentence", "character", "component"] as const) assert.ok(items.some(i => i.kind === kind), kind);
	assert.deepEqual(items.map(i => i.rank), items.map((_, i) => i), "ranks are the teaching order");
});

test("starter data: every character has stroke graphics and a decomposition; bound characters become items", () => {
	const { service } = make();
	const chars = new Set([...starterItems("x").filter(i => i.kind === "word").flatMap(w => [...w.hanzi!])]);
	for (const c of chars) {
		assert.ok(service.strokeData(c), `strokes for ${c}`);
		const info = service.charInfo(c);
		assert.ok(info && info.decomposition, `decomposition for ${c}`);
	}
	assert.ok(starterItems("x").some(i => i.id === "char:客"), "bound character 客 is its own item");
	assert.ok(!starterItems("x").some(i => i.id === "char:我"), "single-character words are not duplicated as characters");
	const guest = service.charInfo("客")!;
	assert.equal(guest.etymology?.type, "ideographic");
	assert.ok(guest.words.some(w => w.hanzi === "不客气"));
});

test("new-item order: tones first, teacher-added first, then Journey pre-teach and catalog rank", () => {
	const { service } = make();
	const first = service.newCandidates(6).map(i => i.id);
	assert.equal(first[0], "syllable:tone-1");
	assert.deepEqual(first.slice(0, 5), ["syllable:tone-1", "syllable:tone-2", "syllable:tone-3", "syllable:tone-4", "sentence:好吗"]);
	service.addItems([{ kind: "word", hanzi: "老板", pinyin: "lǎobǎn", gloss: "boss" }], "teacher");
	assert.equal(service.newCandidates(2)[0]!.id, "word:老板");
	const intro = service.introduce("word:我");
	assert.equal(intro.cards.length, 5);
	assert.ok(!service.newCandidates(10).some(i => i.id === "word:我"));
	const q = service.queue();
	assert.equal(q.counts.newToday, 1);
	assert.ok(q.entries.some(e => e.type === "card" && e.itemId === "word:我"));
});

test("curriculum: tones and sandhi occupy week 1, verbs arrive by week 2, no stroke items", () => {
	const { service } = make();
	const items = service.catalogItems();
	const week1 = items.slice(0, 35);
	assert.ok(week1.filter(i => i.pos === "foundation").length >= 15, "the tone/sandhi/contrast foundation is in week 1");
	assert.ok(items.slice(0, 18).every(i => i.pos === "foundation"), "sound foundation comes before vocabulary");
	const verbs = items.filter(i => i.pos === "v" && i.kind === "word");
	const firstVerbRank = verbs[0]!.rank!;
	assert.ok(firstVerbRank < 70, `first verb at rank ${firstVerbRank}, within week 2 at 5 new items a day`);
	const components = items.filter(i => i.kind === "component");
	assert.ok(components.length >= 8 && components.length < 40, `curated component items: ${components.length}`);
	assert.ok(components.every(i => i.hanzi && !/^[丨丿丶乛乚亅乙]$/.test(i.hanzi)), "strokes are not items");
	assert.ok(items.some(i => i.id === "component:亻" && /单人旁/.test(i.gloss)), "real component name and gloss");
	assert.equal(new Set(items.map(i => i.id)).size, items.length, "no duplicate ids");
	const charItems = items.filter(i => i.kind === "character" && i.hanzi);
	assert.ok(charItems.every(i => !items.some(other => other.kind === "component" && other.hanzi === i.hanzi)), "no component/character duplicates");
});

test("grading through the service updates FSRS state", () => {
	const { service, store } = make();
	service.introduce("word:你");
	const reply = service.grade("word:你", "recognize", 3);
	assert.equal(reply.reps, 1);
	assert.equal(store.state.cards["word:你|recognize"]!.fsrs.reps, 1);
	assert.equal(service.detail("word:你").summary.mastery, "learning");
});

test("addItems validates, clips and reports skips", () => {
	const { service } = make();
	const result = service.addItems([
		{ kind: "word", hanzi: "老板", pinyin: "lǎobǎn", gloss: "boss" },
		{ kind: "word", hanzi: "", gloss: "no hanzi" },
		{ kind: "grammar", gloss: "pattern without template" },
		{ kind: "bogus" as never, gloss: "x" },
		{ kind: "grammar", gloss: "把 construction", pattern: "S + 把 + O + V + 了" },
	], "teacher");
	assert.equal(result.added.length, 2);
	assert.equal(result.skipped.length, 3);
	assert.throws(() => service.addItems(Array.from({ length: 31 }, () => ({ kind: "word" as const, hanzi: "好", gloss: "good" })), "teacher"));
	service.introduce("word:你");
	assert.match(service.addItems([{ kind: "word", hanzi: "你", gloss: "you" }], "teacher").skipped[0]!, /already/);
});

test("known words: only a day-later Review comprehension with last rating >= 2 counts; beginners get a starter supplement", () => {
	let clock = new Date("2026-05-01T10:00:00Z");
	const dir = tmp();
	const store = new Store(dir, () => clock);
	const datasets = new Datasets(dir, { now: () => clock });
	const service = new MandarinService(store, datasets, () => clock);
	assert.equal(service.knownWords().length, 0);
	assert.equal(service.knownForGrading().length, 0);
	const beginner = service.knownForConversation();
	assert.equal(beginner.supplemented, true);
	assert.ok(beginner.words.length >= 15);
	service.introduce("word:你"); service.introduce("word:好");
	service.grade("word:你", "say", 3);
	assert.equal(service.knownWords().length, 0, "production alone does not count");
	service.grade("word:你", "recognize", 3); service.grade("word:好", "hear", 3);
	assert.equal(service.knownWords().length, 0, "first same-day reviews are Learning, not known");
	clock = new Date("2026-05-01T10:10:00Z");
	service.grade("word:你", "recognize", 3); service.grade("word:好", "hear", 3);
	assert.equal(service.knownWords().length, 0, "still less than a day after introduction");
	clock = new Date("2026-05-03T10:10:00Z");
	service.grade("word:你", "recognize", 3); service.grade("word:好", "hear", 3);
	assert.deepEqual(service.knownWords().map(w => w.hanzi).sort(), ["你", "好"]);
	assert.deepEqual(service.knownForGrading().sort(), ["你", "好"]);
	service.grade("word:你", "recognize", 1);
	assert.deepEqual(service.knownForGrading(), ["好"], "grading Again removes the word from known");
});

test("lookup falls back to the starter list and handles pinyin/English/hanzi", () => {
	const { service } = make();
	assert.equal(service.lookup("老师").entries[0]!.pinyin, "lǎoshī");
	assert.equal(service.lookup("teacher").entries[0]!.hanzi, "老师");
	assert.equal(service.lookup("laoshi").entries[0]!.hanzi, "老师");
	assert.equal(service.lookup("zzzz").source, "none");
});

test("CC-CEDICT, MMH and HSK parsers", () => {
	const cedict = parseCedict("# comment\n你好 你好 [ni3 hao3] /hello/hi/\n女兒 女儿 [nu:3 er2] /daughter/\n");
	assert.equal(cedict.length, 2);
	assert.equal(cedict[1]!.pinyin, "nǚ ér");
	assert.deepEqual(cedict[0]!.definitions, ["hello", "hi"]);
	const mmh = parseMmh('{"character":"好","definition":"good","pinyin":["hǎo"],"decomposition":"⿰女子","radical":"女","etymology":{"type":"ideographic","hint":"x"}}\nbroken\n');
	assert.deepEqual(mmh.get("好")!.parts, ["女", "子"]);
	const hsk = hskItems(2, [
		{ s: "也", q: 5, f: [{ i: { y: "Yě" }, m: ["surname Ye"] }, { i: { y: "yě" }, m: ["also", "too"] }] },
		{ s: "我", q: 1, f: [{ i: { y: "wǒ" }, m: ["I"] }] },
		{ s: "咖啡", q: 3, p: ["n"], f: [{ i: { y: "kā fēi" }, m: ["coffee"] }] },
	], new Set(["我"]), 100, "now");
	assert.deepEqual(hsk.map(i => [i.hanzi, i.pinyin, i.gloss, i.level, i.rank]), [["咖啡", "kā fēi", "coffee", 2, 100], ["也", "yě", "also; too", 2, 101]]);
});

test("tar reader returns regular files", () => {
	const block = (name: string, body: string) => {
		const header = Buffer.alloc(512);
		header.write(name, 0); header.write(body.length.toString(8).padStart(11, "0"), 124); header.write("0", 156);
		return Buffer.concat([header, Buffer.from(body), Buffer.alloc((512 - (body.length % 512)) % 512)]);
	};
	const tar = Buffer.concat([block("package/你.json", '{"a":1}'), block("package/package.json", "{}"), Buffer.alloc(1024)]);
	assert.deepEqual([...readTar(tar)].map(([n, d]) => [n, d.toString()]), [["package/你.json", '{"a":1}'], ["package/package.json", "{}"]]);
});

test("datasets reject oversize, truncated and tampered downloads without installing", async () => {
	const dir = tmp();
	const body = (n: number, headers: Record<string, string> = {}) => async () => new Response(Buffer.alloc(n, 65), { headers });
	for (const [fetch, pattern] of [
		[body(100), /only 100 bytes/], [body(10, { "content-length": "999999999" }), /exceeds/], [body(2_600_000), /integrity/],
	] as const) {
		const datasets = new Datasets(dir, { fetch });
		await assert.rejects(datasets.download("mmh-dictionary"), pattern);
		assert.equal(datasets.status().find(s => s.id === "mmh-dictionary")!.installed, false);
		assert.equal(datasets.status().find(s => s.id === "mmh-dictionary")!.state, "error");
	}
	const failing = new Datasets(dir, { fetch: async () => new Response("no", { status: 503 }) });
	await assert.rejects(failing.download("cedict"), /HTTP 503/);
	await assert.rejects(new Datasets(dir).download("bogus" as never), /Unknown dataset/);
});

test("datasets record license and size for every package", () => {
	const status = new Datasets(tmp()).status();
	assert.equal(status.length, 4);
	for (const s of status) { assert.ok(s.license.length > 10 && s.url.startsWith("https://") && s.approxBytes > 1e6, s.id); }
});

test("IDS parser builds component trees", () => {
	const tree = parseIds("⿰亻尔")!;
	assert.equal(tree.op, "⿰");
	assert.deepEqual(idsLeafChars(tree), ["亻", "尔"]);
	assert.deepEqual(idsLeafChars(parseIds("⿱宀⿰女子")!), ["宀", "女", "子"]);
	assert.equal(parseIds("⿰亻"), null);
	assert.equal(parseIds("⿰亻尔多"), null);
	assert.equal(parseIds("我")!.char, "我");
});

test("review logic: reading comparison and grade suggestions", () => {
	assert.equal(compareReading("nǐ hǎo", "nǐ hǎo"), "exact");
	assert.equal(compareReading("ni3 hao3", "nǐ hǎo"), "exact");
	assert.equal(compareReading("nihao", "nǐ hǎo"), "tones");
	assert.equal(compareReading("ni2 hao3", "nǐ hǎo"), "tones");
	assert.equal(compareReading("ni hau", "nǐ hǎo"), "wrong");
	assert.equal(compareReading("", "nǐ hǎo"), "wrong");
	// B6: run-together expected pinyin is split by orthography, not greedily.
	assert.equal(compareReading("ke3 neng2", "kěnéng"), "exact");
	assert.equal(compareReading("keneng", "kěnéng"), "tones");
	assert.equal(compareReading("xi1 an1", "xi1an1"), "exact");
	assert.equal(compareReading("jianada", "Jiānádà"), "tones");
	assert.equal(compareReading("lin4", "lǐnà"), "wrong", "one syllable for two is still wrong");
	// B7: any listed reading of a polyphone is accepted.
	assert.equal(compareReading("le", "le / liǎo"), "exact");
	assert.equal(compareReading("liao3", "le / liǎo"), "exact");
	assert.equal(compareReading("le", ["le", "liǎo"]), "exact");
	assert.equal(compareReading("xing2", ["xíng", "háng"]), "exact");
	assert.equal(compareReading("le", "le"), "exact", "a neutral-tone reading with no mark is exact");
	assert.equal(suggestFromReading("exact"), 3);
	assert.equal(suggestFromPitch(90), 3, "Easy is never auto-suggested");
	assert.equal(suggestFromPitch(60), 2);
	assert.equal(suggestFromMistakes(0), 3);
	assert.equal(suggestFromMistakes(2), 2);
	assert.equal(suggestFromMistakes(5), 1);
	assert.equal(suggestFromMistakes(0, true), 1);
	assert.deepEqual(channelsFor({ kind: "word", hanzi: "我" }).slice(-1), ["write"]);
});

test("API table: validation, settings, grade path, and error surface", async () => {
	const { service, datasets, dir } = make();
	const emitted: string[] = [];
	const api = buildApi({ service, datasets, tts: new Tts(dir, { platform: "linux" }), signal: new AbortController().signal, emit: t => { emitted.push(t); } });
	assert.deepEqual((api["settings.set"]!({ rate: 120 }) as { rate: number }).rate, 120);
	assert.throws(() => api["settings.set"]!("nope"), /Expected input object/);
	assert.throws(() => api["review.grade"]!({ itemId: "word:你", channel: "bogus", rating: 3 }), /Unknown channel/);
	await api["review.introduce"]!({ itemId: "word:你" });
	const graded = await api["review.grade"]!({ itemId: "word:你", channel: "read", rating: 3, detail: { verdict: "exact", nested: { x: 1 } } }) as { reps: number };
	assert.equal(graded.reps, 1);
	assert.deepEqual(service.store.readLog()[0]!.detail, { verdict: "exact" }, "non-scalar detail is dropped");
	const state = await api.state!({}) as { ttsAvailable: boolean; installedVoices: string[]; datasets: unknown[] };
	assert.equal(state.ttsAvailable, false);
	assert.deepEqual(state.installedVoices, []);
	await assert.rejects(Promise.resolve().then(() => api.tts!({ text: "你好" })), /macOS/);
	assert.ok((await api["char.strokes"]!({ char: "我" })) !== null);
	assert.equal(await api["char.strokes"]!({ char: "𠀀" }), null);
});
