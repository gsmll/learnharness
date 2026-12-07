import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCurriculum, rankUnits, rankedNextUnit } from "../src/curriculum.ts";
import { computeHoles, microDrills, situationsAt } from "../src/holes.ts";
import { applyEvent, viewAll } from "../src/mastery.ts";
import { localDate } from "../src/store.ts";
import type { MatLogEntry } from "../src/types.ts";
import { MODEL, makeService } from "./fakes.ts";

const T0 = Date.UTC(2026, 5, 1, 12);
const DAY = 86400000;

test("first run: placement is pending, with a game checklist and ten blind situations across hubs", () => {
  const { service } = makeService();
  assert.equal(service.state().today.placement.status, "pending");
  const view = service.placementView();
  assert.equal(view.status, "pending");
  assert.equal(view.situations.length, 10);
  assert.equal(new Set(view.situations.map(s => s.positionId)).size, 10, "one situation per position/hub");
  assert.ok(view.checklist.some(x => x.id === "s.guillotine"), "guillotine from currentGame");
  assert.ok(view.checklist.some(x => x.id === "s.kimura"), "kimura from currentGame");
  assert.ok(view.checklist.some(x => x.id === "s.buggy"), "buggy choke from currentGame");
  assert.ok(view.checklist.some(x => x.id === "t.side-recover-guard"), "hip escape from currentGame");
  // The sample is stable across refreshes for the day.
  assert.deepEqual(service.placementView().situations.map(s => s.id), view.situations.map(s => s.id));
});

test("placement submit seeds review evidence, marks placement done and builds the first plan", () => {
  const { service } = makeService();
  const view = service.placementView();
  const [a, b] = view.situations;
  const out = service.placementSubmit({
    checklist: { "s.guillotine": "hit", "s.kimura": "hit-me" },
    blind: [{ situationId: a!.id, rating: 3 }, { situationId: b!.id, rating: 1 }],
  });
  assert.equal(out.placement.status, "done");
  const state = service.state();
  assert.equal(state.today.placement.status, "done");
  assert.equal(state.mastery["s.guillotine"]!.state, "learned");
  assert.equal(state.mastery["s.kimura"]!.state, "failing");
  assert.equal(state.mastery[a!.positionId]!.state, "learned");
  assert.equal(state.mastery[b!.positionId]!.state, "failing");
  assert.ok(state.today.plan, "the first Today plan exists");
  assert.ok(state.today.plan!.intent.length > 20);
  assert.ok(state.today.plan!.drills.length >= 2 && state.today.plan!.drills.length <= 3);
  for (const d of state.today.plan!.drills) {
    assert.ok(d.winCondition.length > 10);
    assert.ok(d.resetRule.length > 10);
    assert.ok(d.constraints.length >= 2);
  }
  assert.match(service.store.data.mastery["s.guillotine"]!.channels.know.events[0]!.source, /placement/);
});

test("Today intent is editable and prefills the mat log draft", () => {
  const { service } = makeService();
  service.placementSubmit({ checklist: {}, blind: [] });
  const plan = service.state().today.plan!;
  const updated = service.todayIntentSave({ intent: "Tonight: near underhook before the shrimp." });
  assert.equal(updated.intent, "Tonight: near underhook before the shrimp.");
  assert.equal(service.todayView().plan!.intent, updated.intent);
  assert.equal(plan.date, updated.date);
});

test("a drill check-in writes drill evidence on the position and the target edge, and keeps the streak", () => {
  const { service } = makeService();
  service.placementSubmit({ checklist: {}, blind: [] });
  const plan = service.state().today.plan!;
  const drill = plan.drills.find(d => d.targetEdge) ?? plan.drills[0]!;
  const res = service.todayCheckin({ positionId: drill.startPosition, targetEdge: drill.targetEdge, outcome: "got-it", title: drill.title });
  assert.equal(res.checkin.outcome, "got-it");
  const state = service.state();
  assert.equal(state.mastery[drill.startPosition]!.channels.drill.state, "drilled");
  assert.equal(state.mastery[drill.startPosition]!.canDo, true);
  if (drill.targetEdge) assert.equal(state.mastery[drill.targetEdge]!.channels.drill.state, "drilled");
  assert.equal(state.today.streak.current, 1);
  assert.equal(state.today.checkins.length, 1);
  assert.throws(() => service.todayCheckin({ positionId: "not.a.position", outcome: "got-it" }), /graph/);
  assert.throws(() => service.todayCheckin({ positionId: drill.startPosition, outcome: "maybe" }), /got-it/);
});

test("partial and never check-ins are Hard and Again, not both failures", () => {
  const { service } = makeService();
  service.placementSubmit({ checklist: {}, blind: [] });
  const drill = service.state().today.plan!.drills[0]!;
  service.todayCheckin({ positionId: drill.startPosition, outcome: "partial", title: "x" });
  const partial = service.store.data.mastery[drill.startPosition]!.channels.drill.events.at(-1)!;
  assert.equal(partial.rating, 2);
  service.todayCheckin({ positionId: drill.startPosition, outcome: "never", title: "x" });
  const never = service.store.data.mastery[drill.startPosition]!.channels.drill.events.at(-1)!;
  assert.equal(never.rating, 1);
});

test("the streak counts consecutive mat days from mat-log dates and check-ins", () => {
  const { service, setNow } = makeService();
  const entry = (date: string): MatLogEntry => service.matlogAdd({ text: `session ${date}`, date });
  entry("2026-05-30");
  entry("2026-05-31");
  entry("2026-06-01");
  const streak = service.state().today.streak;
  assert.equal(streak.current, 3);
  assert.equal(streak.best, 3);
  assert.equal(streak.lastMatDay, "2026-06-01");
  // A gap breaks it: yesterday and two days ago with nothing today still keeps yesterday's run.
  service.matlogAdd({ text: "later", date: "2026-06-02" });
  setNow(() => T0 + 3 * DAY);
  assert.equal(service.state().today.streak.current, 0);
});

test("due items appear after their FSRS due date and Today exposes them", () => {
  const { service, setNow } = makeService();
  service.store.data.mastery["side.bottom"] = applyEvent(undefined, { kind: "review", rating: 3, source: "practice" }, T0);
  assert.equal(service.todayView().due.length, 0, "not due the same day");
  setNow(() => T0 + 2 * DAY);
  const view = service.todayView();
  assert.ok(view.due.some(d => d.id === "side.bottom"));
  assert.ok(view.due.every(d => d.state !== "unknown"));
});

test("B2: the mat-log date defaults to the local calendar day, not the UTC day", () => {
  const { service, setNow } = makeService();
  const lateEvening = new Date(2026, 5, 1, 23, 30, 0, 0).getTime();
  setNow(() => lateEvening);
  const entry = service.matlogAdd({ text: "late session" });
  assert.equal(entry.date, localDate(lateEvening));
  assert.equal(entry.date, "2026-06-01");
});

test("study situations are exposed for a position (UI + agents bridge)", () => {
  const { service } = makeService();
  const list = service.studySituations({ positionId: "side.bottom" });
  assert.ok(list.length > 0);
  for (const s of list) assert.match(s.id, /^sit\.side\.bottom\./);
  assert.ok(list.every(s => !s.id.includes(".tap-")));
  assert.equal(situationsAt(service.world, "side.bottom").length, list.length);
  assert.throws(() => service.studySituations({}), /positionId/);
});

test("B1: the leg entangler is an attack position; a white-belt ruleset never suggests an illegal kneebar escape drill", () => {
  const { service } = makeService();
  const s = service.store.data;
  s.mastery["t.ashi-kneebar"] = applyEvent(undefined, { kind: "live", rating: 1, source: "matlog" }, T0);
  const ix = service.graph();
  const report = computeHoles(ix, viewAll(s.mastery, T0 + 1000), s.mastery, [], { ruleset: "ibjjf-white" });
  const ashi = report.holes.find(h => h.positionId === "ashi.bottom");
  if (ashi) {
    assert.equal(ashi.kind, "no-advance", "the entangler is attacking, not escaping");
    assert.doesNotMatch(ashi.reason, /escape or sweep/i);
    assert.ok(!ashi.suggestions.includes("t.ashi-kneebar"));
  }
  const drills = microDrills(ix, report, 3, { ruleset: "ibjjf-white" });
  assert.ok(!drills.some(d => d.startPosition === "ashi.bottom" && /escape/i.test(d.title)));
  for (const d of drills) {
    if (d.targetEdge) {
      const edge = ix.edge.get(d.targetEdge)!;
      assert.notEqual(edge.to, "s.kneebar", "no illegal target under IBJJF white");
    }
  }
  // Under a permissive ruleset the same hole is a legal attack drill.
  const sub = computeHoles(ix, viewAll(s.mastery, T0 + 1000), s.mastery, [], { ruleset: "sub-only" });
  const subAshi = sub.holes.find(h => h.positionId === "ashi.bottom");
  assert.ok(subAshi?.suggestions.some(id => id.startsWith("t.ashi-")), "permissive ruleset keeps the legal ashi attacks");
});

test("F3: ranking prefers systems that touch the learner's game and marks illegal hubs", () => {
  const { service } = makeService();
  const ix = service.graph();
  const views = viewAll({}, T0);
  const units = buildCurriculum(ix);
  const ranked = rankUnits(ix, units, { views, settings: service.store.data.settings, now: T0 });
  const first = ranked.find(r => !r.blocked)!;
  assert.match(first.unit.id, /^system:(front-headlock|kimura-trap|mount-triad|survival|judo-top|back-control)$/);
  assert.ok(first.relevance > 0);
  assert.ok(ranked.some(r => r.reasons.some(x => /touches your game/.test(x))));
  // The skeleton is present but does not gate: a system outranks an untouched hub.
  const hub = ranked.find(r => r.unit.id === "hub:leg")!;
  assert.ok(first.score > hub.score);
  assert.ok(rankedNextUnit(ix, units, { views, settings: service.store.data.settings, now: T0 }));
});
