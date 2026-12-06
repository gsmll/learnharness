import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyClipUrl, duePause, formatTime, parseTime, parseTimes, youtubeTime } from "../src/clips.ts";
import { buildGamePlan, DECLARED_GAME, toMermaid, toOutline } from "../src/gameplan.ts";
import { indexGraph, reactionLabel } from "../src/graph.ts";
import { mergeGraph } from "../src/merged.ts";
import { applyEvent, viewAll } from "../src/mastery.ts";

test("clip URLs: youtube variants, direct video, local files, and rejection of other schemes", () => {
  assert.deepEqual(classifyClipUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10"), { kind: "youtube", videoId: "dQw4w9WgXcQ" });
  assert.deepEqual(classifyClipUrl("https://youtu.be/dQw4w9WgXcQ"), { kind: "youtube", videoId: "dQw4w9WgXcQ" });
  assert.deepEqual(classifyClipUrl("https://www.youtube.com/embed/dQw4w9WgXcQ"), { kind: "youtube", videoId: "dQw4w9WgXcQ" });
  assert.deepEqual(classifyClipUrl("https://example.com/a/b.mp4"), { kind: "video", url: "https://example.com/a/b.mp4" });
  assert.deepEqual(classifyClipUrl("/Users/me/clip.mov"), { kind: "file", path: "/Users/me/clip.mov" });
  assert.equal(classifyClipUrl("javascript:alert(1)"), null);
  assert.equal(classifyClipUrl("https://youtube.com/watch?v=bad"), null);
});

test("clip times parse seconds, m:ss and h:mm:ss", () => {
  assert.equal(parseTime("75"), 75);
  assert.equal(parseTime("1:15"), 75);
  assert.equal(parseTime("1:02:03"), 3723);
  assert.equal(parseTime("abc"), null);
  assert.deepEqual(parseTimes("0:42, 1:05"), [42, 65]);
  assert.equal(parseTimes("0:42, nope"), null);
  assert.equal(formatTime(75), "1:15");
});

test("pause-and-predict fires each pause point once, in order", () => {
  const pauses = [10, 30];
  const fired = new Set<number>();
  assert.equal(duePause(pauses, fired, 5), -1);
  assert.equal(duePause(pauses, fired, 10.2), 0);
  fired.add(0);
  assert.equal(duePause(pauses, fired, 12), -1);
  assert.equal(duePause(pauses, fired, 31), 1);
  assert.equal(youtubeTime(JSON.stringify({ event: "infoDelivery", info: { currentTime: 12.5 } })), 12.5);
  assert.equal(youtubeTime("not json"), null);
});

test("game plan starts from the declared game and grows with mastery; mermaid is well-formed", () => {
  const ix = indexGraph(mergeGraph(undefined));
  const empty = buildGamePlan(ix, {});
  for (const id of DECLARED_GAME.filter(i => ix.node.has(i))) assert.ok(empty.nodes.includes(id), id);
  assert.ok(empty.edges.length > 0);
  const t0 = Date.UTC(2026, 5, 1);
  const views = viewAll({ "s.rnc": applyEvent(undefined, { kind: "live", rating: 4, source: "manual" }, t0), "t.back-rnc": applyEvent(undefined, { kind: "live", rating: 4, source: "manual" }, t0) }, t0);
  const grown = buildGamePlan(ix, views);
  assert.ok(grown.nodes.includes("s.rnc") && grown.edges.includes("t.back-rnc"));
  const text = toMermaid(ix, grown, views);
  assert.match(text, /^flowchart LR/);
  assert.match(text, /classDef hitlive/);
  assert.match(text, /-\. "if defender /);
  assert.doesNotMatch(text, /if they defender/);
  assert.match(text, /\{\{"Rear naked choke"\}\}/);
  assert.doesNotMatch(text, /\n\s*\n/);
  assert.match(toOutline(ix, grown), /Rear naked choke/);
  assert.ok(grown.edges.length <= 48);
});

test("reaction labels never double the subject", () => {
  assert.equal(reactionLabel("defender posts the near arm"), "if defender posts the near arm");
  assert.equal(reactionLabel("They turn away"), "if They turn away");
  assert.equal(reactionLabel("posts a hand"), "if opponent posts a hand");
});
