import assert from "node:assert/strict";
import { test } from "node:test";
import { SANDHI_PHRASES, TONE_SYLLABLES, exemplar, makeQuestion, sandhiQuestion, surfaceForm, type DrillKind } from "../src/drills.ts";
import { targetContour } from "../src/pitch.ts";
import { contourPath, plotPoints, plotSvg } from "../src/tone-plot.ts";

const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

test("exemplars cover all four tones of the drill syllables", () => {
	assert.ok(TONE_SYLLABLES.length >= 25);
	assert.equal(exemplar("ma", 1), "妈");
	assert.equal(exemplar("shi", 4), "是");
	assert.equal(exemplar("mǎ", 3), "马", "tone marks in the input are ignored");
});

test("every drill kind yields a well-formed question whose answer is among the options", () => {
	const kinds: DrillKind[] = ["tone", "tone-neutral", "minimal-tone", "contrast", "sandhi-3-3", "sandhi-yi", "sandhi-bu"];
	const rng = seeded(7);
	for (const kind of kinds) for (let i = 0; i < 60; i++) {
		const q = makeQuestion(kind, rng);
		assert.ok(q.audio.length > 0 && q.options.length >= 2, kind);
		assert.equal(new Set(q.options.map(o => o.key)).size, q.options.length, `${kind}: duplicate option keys`);
		assert.ok(q.options.some(o => o.key === q.answer), `${kind}: answer missing from options`);
		assert.ok(q.explain.length > 0);
	}
});

test("sandhi surface forms", () => {
	const by = (h: string) => SANDHI_PHRASES.find(p => p.h === h)!;
	assert.deepEqual(surfaceForm(by("你好")).syllables, ["ní", "hǎo"]);
	assert.deepEqual(surfaceForm(by("一个")).syllables, ["yí", "gè"]);
	assert.deepEqual(surfaceForm(by("一杯")).syllables, ["yì", "bēi"]);
	assert.deepEqual(surfaceForm(by("第一")).syllables, ["dì", "yī"]);
	assert.deepEqual(surfaceForm(by("不是")).syllables, ["bú", "shì"]);
	assert.deepEqual(surfaceForm(by("不好")).syllables, ["bù", "hǎo"]);
	assert.deepEqual(surfaceForm(by("很好")).syllables, ["hén", "hǎo"]);
});

test("sandhi questions include the unshifted citation form as a distractor", () => {
	const rng = seeded(3);
	for (let i = 0; i < 40; i++) {
		const q = sandhiQuestion(rng, "3-3");
		assert.ok(q.options.length >= 3);
		assert.ok(q.options.some(o => o.key === q.answer));
	}
	const q = sandhiQuestion(() => 0, "不");
	assert.equal(q.answer, "bú shì");
	assert.ok(q.options.some(o => o.key === "bù shì"));
});

test("plot geometry: Chao levels map to y (5 at top, 1 at bottom), gaps break paths", () => {
	const [top, bottom] = plotPoints([5, 1], 480, 260) as [[number, number], [number, number]];
	assert.ok(top[1] < bottom[1]);
	assert.ok(top[0] < bottom[0]);
	const d = contourPath([3, 4, NaN, 2, 1], 480, 260);
	assert.equal((d.match(/M/g) ?? []).length, 2, "gap starts a second subpath");
	assert.equal(contourPath([NaN, NaN], 480, 260), "");
});

test("the neutral-tone drill is always a phrase in context, never a bare particle", () => {
	const rng = seeded(7);
	for (let i = 0; i < 30; i++) {
		const q = makeQuestion("tone-neutral", rng);
		assert.equal(q.kind, "neutral");
		assert.ok([...q.audio].length >= 2, `heard a phrase, not one character: ${q.audio}`);
		assert.ok(["好吗", "我的", "走吧", "来了", "对的", "你呢", "谢谢", "朋友"].includes(q.audio));
		assert.equal(q.answer, "neutral");
		assert.ok(q.options.some(option => option.key === "neutral"));
		assert.match(q.explain, /pitch is set by the syllable before it/);
	}
});

test("measure words, aspect particles and prices/times are listening questions with real phrases", () => {
	const rng = seeded(11);
	for (const kind of ["measure", "aspect", "numbers"] as DrillKind[]) {
		for (let i = 0; i < 20; i++) {
			const q = makeQuestion(kind, rng);
			assert.equal(q.kind, kind);
			assert.ok([...q.audio].length >= 2);
			assert.ok(q.item?.hanzi);
			assert.ok(q.options.some(option => option.key === q.answer));
			assert.ok(q.options.length >= 3);
		}
	}
});

test("plotSvg draws target and learner contours and escapes labels", () => {
	const markup = plotSvg({ target: targetContour(2, {}, 24), learner: targetContour(4, {}, 24), failed: true, label: 'mǎ <"x">', syllables: 2 });
	assert.match(markup, /<path class="target" d="M/);
	assert.match(markup, /<path class="learner learner-bad" d="M/);
	assert.equal((markup.match(/<line class="grid"/g) ?? []).length, 5 + 1);
	assert.ok(!markup.includes("<\"x\">"));
	const empty = plotSvg({});
	assert.ok(!empty.includes('class="target"') && !empty.includes('class="learner"'));
});
