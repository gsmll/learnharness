import assert from "node:assert/strict";
import test from "node:test";
import { Engine, indexWorld, pickWeighted, Rng, skillFactor, adjustOutcomes } from "../src/rpg/engine.ts";
import { MODEL, makeService } from "./fakes.ts";
import { GrapplingService } from "../src/service.ts";
import type { PlayViewResponse } from "../src/rpg/view.ts";
import { WORLD } from "../src/rpg/world/index.ts";
import type { Option, Outcome, Situation, Threat, World } from "../src/rpg/types.ts";

const ALL_LEGAL = { "ibjjf-white": "legal", adcc: "legal", "sub-only": "legal" } as const;
const NO_IBJJF = { "ibjjf-white": "illegal", adcc: "legal", "sub-only": "legal" } as const;

function sit(id: string, extra: Partial<Situation> = {}): Situation {
  return {
    id, positionId: "stand.neutral", name: id, detail: "A precise picture of the situation with posture and weight described.", grips: { you: [], them: [] },
    initiative: "you", danger: 0, priority: "Stay balanced.", principles: [], source: "seed", ...extra,
  };
}
function opt(id: string, from: string, outcomes: Outcome[], extra: Partial<Option> = {}): Option {
  return { id, from, name: id, kind: "transition", requires: [], rationale: "Because it works against this reaction.", risk: "Gets stuffed.", steps: ["a", "b"], principles: [], outcomes, source: "seed", ...extra };
}
const out = (to: string, weight: number, label: Outcome["label"], opponentAction = "reacts"): Outcome => ({ to, weight, label, opponentAction });

/** start → (shot | wait | illegal-sub) → threatened → … terminals. */
const WORLD_FIXTURE: World = {
  start: "sit.a",
  situations: [
    sit("sit.a"),
    sit("sit.b", { initiative: "them", danger: 2 }),
    sit("sit.win", { terminal: { kind: "you-win", note: "Tap.", submissionId: "s.guillotine" } }),
    sit("sit.lose", { terminal: { kind: "you-lose", note: "You are tapped." } }),
    sit("sit.reset", { terminal: { kind: "reset", note: "Back to standing." } }),
    sit("sit.dead", { danger: 1 }),
  ],
  options: [
    opt("opt.shot", "sit.a", [out("sit.win", 5, "success"), out("sit.b", 3, "stuffed"), out("sit.nowhere", 2, "partial")], { graphId: "s.guillotine", kind: "submission" }),
    opt("opt.slam", "sit.a", [out("sit.win", 1, "success"), out("sit.lose", 1, "countered")], { legality: NO_IBJJF }),
    opt("opt.graph-illegal", "sit.a", [out("sit.win", 1, "success"), out("sit.b", 1, "stuffed")], { graphId: "t.closed-slam" }),
    opt("opt.always-legal", "sit.a", [out("sit.b", 1, "partial"), out("sit.reset", 1, "reversal")], { legality: ALL_LEGAL }),
    opt("opt.answer", "sit.b", [out("sit.a", 6, "success"), out("sit.lose", 4, "countered")]),
    opt("opt.wait", "sit.b", [out("sit.b", 1, "partial")], { kind: "wait" }),
  ],
  blocked: [
    { id: "blk.heel", from: "sit.a", name: "Heel hook", kind: "illegal", reason: "Heel hooks are not allowed for white belts under IBJJF.", legality: NO_IBJJF, source: "seed" },
    { id: "blk.always", from: "sit.a", name: "Turn your back", kind: "dangerous", reason: "Turning your back to a standing opponent hands them the back.", source: "seed" },
  ],
  threats: [
    { id: "thr.choke", from: "sit.b", name: "Chokes you", weight: 9, to: "sit.lose", tell: "Elbow tight to your neck.", answers: ["opt.answer"], source: "seed" } satisfies Threat,
    { id: "thr.reset", from: "sit.b", name: "Lets go", weight: 1, to: "sit.a", tell: "Grip loosens.", answers: [], source: "seed" } satisfies Threat,
  ],
};

test("Rng is reproducible and resumable", () => {
  const a = new Rng(42), b = new Rng(42);
  const xs = Array.from({ length: 5 }, () => a.next());
  assert.deepEqual(xs, Array.from({ length: 5 }, () => b.next()));
  assert.ok(xs.every(x => x >= 0 && x < 1));
  const resumed = new Rng(42, 3);
  assert.equal(resumed.next(), xs[3]);
  assert.notDeepEqual(xs, Array.from({ length: 5 }, ((r) => () => r.next())(new Rng(43))));
});

test("pickWeighted follows weights and tolerates zeros", () => {
  const rng = new Rng(7);
  const counts = [0, 0, 0];
  for (let i = 0; i < 6000; i++) counts[pickWeighted([1, 0, 3], rng)]!++;
  assert.equal(counts[1], 0);
  assert.ok(counts[2]! / counts[0]! > 2.5 && counts[2]! / counts[0]! < 3.6);
  assert.equal(pickWeighted([0, 0], { next: () => 0.9 }), 1);
});

test("available splits legal and illegal by ruleset, including graph legality", () => {
  const e = new Engine({ world: WORLD_FIXTURE, ruleset: "ibjjf-white", env: { legality: (id, rs) => (id === "t.closed-slam" && rs === "ibjjf-white" ? "illegal" : undefined) } });
  const a = e.available()!;
  assert.deepEqual(a.options.map(o => o.option.id).sort(), ["opt.always-legal", "opt.shot"]);
  assert.deepEqual(a.illegal.map(o => o.option.id).sort(), ["opt.graph-illegal", "opt.slam"]);
  assert.match(a.illegal[0]!.reason, /IBJJF white belt/);
  assert.deepEqual(a.blocked.map(b => b.id).sort(), ["blk.always", "blk.heel"]);
  e.ruleset = "adcc";
  const b = e.available()!;
  assert.deepEqual(b.options.map(o => o.option.id).sort(), ["opt.always-legal", "opt.graph-illegal", "opt.shot", "opt.slam"]);
  assert.deepEqual(b.blocked.map(x => x.id), ["blk.always"], "an illegal-kind block that is legal here is hidden");
  assert.equal(b.illegal.length, 0);
});

test("available reports threats, hints, stuck and terminals", () => {
  const e = new Engine({ world: WORLD_FIXTURE, start: "sit.b", env: { mastery: id => (id === "s.guillotine" ? { state: "failing" } : undefined) } });
  const a = e.available()!;
  assert.equal(a.threats.length, 2);
  assert.ok(a.hints.some(h => /initiative/i.test(h)));
  assert.deepEqual(a.options.find(o => o.option.id === "opt.answer")!.answers, ["thr.choke"]);
  assert.equal(new Engine({ world: WORLD_FIXTURE, start: "sit.dead" }).available()!.stuck, true);
  const t = new Engine({ world: WORLD_FIXTURE, start: "sit.win" }).available()!;
  assert.equal(t.terminal?.kind, "you-win");
  assert.equal(t.options.length, 0);
  assert.equal(t.stuck, false);
  const fail = new Engine({ world: WORLD_FIXTURE, env: { mastery: () => ({ state: "failing" }) } }).available()!;
  assert.match(fail.options[0]!.hint ?? "", /failing/);
  assert.ok(fail.hints.some(h => /failing/.test(h)));
});

test("Live odds move with the opponent level only; mastery is not fed back into the dice", () => {
  const o = WORLD_FIXTURE.options[0]!;
  const p = (mode: "live" | "explore", level: "beginner" | "equal" | "advanced") =>
    adjustOutcomes(o.outcomes, { mode, level }).probability[0]!;
  assert.ok(p("live", "beginner") > p("live", "equal"));
  assert.ok(p("live", "equal") > p("live", "advanced"));
  assert.equal(p("explore", "advanced"), 0.5);
  assert.equal(skillFactor("equal"), 1);
  assert.equal(skillFactor("advanced"), 0.65);
  const sum = adjustOutcomes(o.outcomes, { mode: "live", level: "advanced" }).probability.reduce((s, x) => s + x, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  const view = new Engine({ world: WORLD_FIXTURE, mode: "live", level: "advanced" }).available()!.options.find(x => x.option.id === "opt.shot")!;
  assert.ok(view.likelihood < 0.5);
  assert.ok(Math.abs(view.likelihood + view.partial + view.outcomes.filter(x => x.outcome.label === "stuffed").reduce((s, x) => s + x.probability, 0) - 1) < 1e-9);
  // A failing mastery state no longer lowers the odds: the same level gives the same dice.
  const failing = new Engine({ world: WORLD_FIXTURE, mode: "live", level: "equal", env: { mastery: () => ({ state: "failing" }) } }).available()!.options.find(x => x.option.id === "opt.shot")!;
  const clean = new Engine({ world: WORLD_FIXTURE, mode: "live", level: "equal" }).available()!.options.find(x => x.option.id === "opt.shot")!;
  assert.equal(failing.likelihood, clean.likelihood);
});

test("choose is reproducible with a seed and refuses illegal or foreign options", () => {
  const run = (seed: number) => {
    const e = new Engine({ world: WORLD_FIXTURE, mode: "live", seed });
    const labels: string[] = [];
    for (let i = 0; i < 4 && !e.terminal(); i++) {
      const a = e.available()!;
      if (a.stuck) break;
      const o = a.options[0]!.option;
      const r = e.choose(o.id);
      labels.push(`${o.id}:${r.step.label}`);
    }
    return labels;
  };
  assert.deepEqual(run(11), run(11));
  assert.ok(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(s => run(s).join())).size > 1, "different seeds diverge");
  const e = new Engine({ world: WORLD_FIXTURE, mode: "live" });
  assert.throws(() => e.choose("opt.slam"), /not allowed/);
  assert.throws(() => e.choose("opt.answer"), /not an option here/);
  assert.throws(() => e.choose("opt.nope"), /not an option here/);
});

test("Explore can force an outcome (what-if), Live ignores the request", () => {
  const e = new Engine({ world: WORLD_FIXTURE, mode: "explore" });
  const r = e.choose("opt.shot", undefined, { outcomeIndex: 1 });
  assert.equal(r.step.label, "stuffed");
  assert.equal(e.currentId, "sit.b");
  assert.throws(() => e.choose("opt.answer", undefined, { outcomeIndex: 9 }), /Unknown outcome/);
  const draws = e.rng.draws;
  e.choose("opt.answer", undefined, { outcomeIndex: 0 });
  assert.equal(e.rng.draws, draws, "a forced outcome does not consume the random stream");
  const live = new Engine({ world: WORLD_FIXTURE, mode: "live", seed: 3 });
  live.choose("opt.shot", undefined, { outcomeIndex: 1 });
  assert.equal(live.rng.draws, 1);
});

test("hesitation lets the opponent act first, weighted by threats", () => {
  const counts: Record<string, number> = {};
  for (let seed = 0; seed < 400; seed++) {
    const e = new Engine({ world: WORLD_FIXTURE, start: "sit.b", mode: "live", seed });
    const r = e.hesitate();
    assert.equal(r.forced, true);
    assert.equal(r.step.kind, "threat");
    counts[r.threat!.id] = (counts[r.threat!.id] ?? 0) + 1;
  }
  assert.ok(counts["thr.choke"]! > counts["thr.reset"]! * 4);
  // Picking the wait option on a "them" situation is hesitation too.
  const e = new Engine({ world: WORLD_FIXTURE, start: "sit.b", mode: "explore" });
  const r = e.choose("opt.wait");
  assert.equal(r.step.kind, "threat");
  assert.equal(r.option?.id, "opt.wait");
  // Explore can preview a specific threat; Live cannot.
  const p = new Engine({ world: WORLD_FIXTURE, start: "sit.b", mode: "explore" }).hesitate(undefined, { threatId: "thr.reset" });
  assert.equal(p.step.to, "sit.a");
  assert.throws(() => new Engine({ world: WORLD_FIXTURE, start: "sit.b" }).hesitate(undefined, { threatId: "thr.x" }), /Unknown threat/);
  // Without threats hesitation is a stall.
  const s = new Engine({ world: WORLD_FIXTURE, start: "sit.a" }).hesitate();
  assert.equal(s.step.kind, "stall");
  assert.equal(s.advanced, true);
});

test("terminal handling: win, lose, reset; no moves after the end", () => {
  const e = new Engine({ world: WORLD_FIXTURE, mode: "explore" });
  const r = e.choose("opt.shot", undefined, { outcomeIndex: 0 });
  assert.equal(r.terminal?.kind, "you-win");
  assert.equal(r.terminal?.submissionId, "s.guillotine");
  assert.throws(() => e.choose("opt.shot"), /ended/);
  assert.throws(() => e.hesitate(), /ended/);
  const l = new Engine({ world: WORLD_FIXTURE, start: "sit.b" });
  assert.equal(l.hesitate(undefined, {}).advanced, true);
  const reset = new Engine({ world: WORLD_FIXTURE, mode: "explore" });
  assert.equal(reset.choose("opt.always-legal", undefined, { outcomeIndex: 1 }).terminal?.kind, "reset");
  assert.equal(reset.restart().currentId, "sit.a");
  assert.equal(reset.restart("sit.b").currentId, "sit.b");
});

test("rewind: free in Explore; a Live run locks the moment it has a step", () => {
  const e = new Engine({ world: WORLD_FIXTURE, mode: "explore" });
  assert.equal(e.rewind(), false);
  e.choose("opt.shot", undefined, { outcomeIndex: 1 });
  e.choose("opt.answer", undefined, { outcomeIndex: 0 });
  assert.equal(e.steps.length, 2);
  assert.equal(e.rewindTo(1), true);
  assert.equal(e.currentId, "sit.b");
  assert.equal(e.rewind(), true);
  assert.equal(e.currentId, "sit.a");
  assert.equal(e.rewindTo(0), false);
  const live = new Engine({ world: WORLD_FIXTURE, mode: "live", seed: 1 });
  live.choose("opt.shot");
  assert.equal(live.modeLocked(), true);
  assert.equal(live.canRewind(), false);
  const ended = new Engine({ world: WORLD_FIXTURE, mode: "live", steps: [{ from: "sit.a", kind: "option", optionId: "opt.shot", outcomeIndex: 0, to: "sit.win", label: "success", mode: "live", t: 0 }] });
  assert.equal(ended.modeLocked(), true);
  assert.equal(ended.canRewind(), false);
  assert.equal(ended.rewind(), false);
  assert.equal(ended.currentId, "sit.win");
  // Switching the record's mode to Explore cannot unlock a run that already has a Live step.
  ended.mode = "explore";
  assert.equal(ended.canRewind(), false);
  assert.deepEqual(e.path().map(p => p.situationId), ["sit.a"]);
});

test("an outcome into an unauthored situation does not move the run", () => {
  const e = new Engine({ world: WORLD_FIXTURE, mode: "explore" });
  const r = e.choose("opt.shot", undefined, { outcomeIndex: 2 });
  assert.equal(r.advanced, false);
  assert.equal(r.to, undefined);
  assert.equal(r.step.to, "sit.nowhere");
  assert.equal(e.currentId, "sit.a");
  assert.equal(e.steps.length, 0);
  assert.equal(new Engine({ world: WORLD_FIXTURE, start: "sit.missing" }).available(), undefined);
});

test("restore continues the same random stream", () => {
  const a = new Engine({ world: WORLD_FIXTURE, mode: "live", seed: 99 });
  a.choose("opt.always-legal");
  const record = { id: "r", start: a.start, mode: a.mode, level: a.level, ruleset: a.ruleset, seed: a.seed, draws: a.rng.draws, steps: a.steps, current: a.currentId, startedAt: 0, updatedAt: 0 };
  const b = Engine.restore(WORLD_FIXTURE, record);
  assert.equal(b.currentId, a.currentId);
  assert.equal(b.rng.next(), a.rng.next());
});

test("the authored world indexes and starts (works while partially authored)", () => {
  const ix = indexWorld(WORLD);
  const e = new Engine({ world: ix });
  assert.equal(e.start, WORLD.start);
  if (ix.sit.has(WORLD.start)) assert.ok(e.available());
});

// ---- service: persistence, fog of war, mastery evidence, explainer -----------------------------------------------------
function playService() {
  const base = makeService();
  const service = new GrapplingService({ ...base.host, world: WORLD_FIXTURE });
  return { ...base, service };
}
type ViewResp = PlayViewResponse;
const call = <T>(s: GrapplingService, name: string, input?: unknown) => s.handlers()[name]!(input) as T;

test("play: start, choose, rewind and fog persist across a restart", () => {
  const { service, host } = playService();
  const started = call<ViewResp>(service, "play.start", { seed: 5, mode: "explore" });
  const v0 = started.view!;
  assert.equal(v0.run.current, "sit.a");
  assert.equal(v0.options.length, 2, "illegal options are moved out of the option list under IBJJF");
  assert.equal(v0.illegal.length, 2);
  const shot = v0.options.find(o => o.option.id === "opt.shot")!;
  assert.ok(shot.outcomes.every(o => o.targetName === null), "nothing seen yet beyond the start");
  const r = call<{ reveal: { label: string; toName: string | null; advanced: boolean }; view: NonNullable<ViewResp["view"]> }>(service, "play.choose", { runId: v0.run.id, optionId: "opt.shot", outcomeIndex: 1 });
  assert.equal(r.reveal.label, "stuffed");
  assert.equal(r.reveal.toName, "sit.b");
  assert.equal(r.view.run.current, "sit.b");
  assert.equal(r.view.path.length, 2);
  assert.equal(r.view.threats.length, 2);
  assert.equal(r.view.fog.seen, 2);
  const back = call<ViewResp>(service, "play.rewind", { runId: v0.run.id }).view!;
  assert.equal(back.run.current, "sit.a");
  // sit.b is now seen, so its name is no longer fog in the options of sit.a
  assert.equal(back.options.find(o => o.option.id === "opt.shot")!.outcomes[1]!.targetName, "sit.b");
  assert.equal(back.options.find(o => o.option.id === "opt.shot")!.outcomes[0]!.targetName, null);
  // restart the service on the same data directory
  const again = new GrapplingService({ ...host, world: WORLD_FIXTURE });
  const v = call<ViewResp>(again, "play.view").view!;
  assert.equal(v.run.id, v0.run.id);
  assert.equal(v.fog.seen, 2);
  assert.equal(v.options.find(o => o.option.id === "opt.shot")!.tried, 1);
  assert.equal(v.options.find(o => o.option.id === "opt.shot")!.outcomes[1]!.met, true);
  assert.deepEqual(call<{ id: string; seen: boolean }[]>(again, "play.situations").filter(s => s.seen).map(s => s.id).sort(), ["sit.a", "sit.b"]);
});

test("play: Explore records exposure only", () => {
  const { service } = playService();
  const run = call<ViewResp>(service, "play.start", { seed: 1, mode: "explore" }).view!.run;
  call(service, "play.choose", { runId: run.id, optionId: "opt.shot", outcomeIndex: 0 });
  assert.equal(service.store.data.mastery["s.guillotine"], undefined, "explore: no evidence");
  assert.equal(service.store.data.journey.fog.options["opt.shot"]!.tried, 1);
  assert.equal(service.store.data.journey.fog.options["opt.shot"]!.success, 0);

});

test("play: Live writes the decision grade, not the dice result", () => {
  // opt.shot is the expert pick in sit.a, whatever the outcome: a stuffed shot is still a good decision.
  const { service } = playService();
  const run = call<ViewResp>(service, "play.start", { seed: 1, mode: "live" }).view!.run;
  const good = call<{ reveal: { label: string; decision: { rating: number; acceptable: boolean }; evidence: { kind: string; rating: number } | null } }>(
    service, "play.choose", { runId: run.id, optionId: "opt.shot", outcomeIndex: 2 },
  );
  assert.ok(good.reveal.decision.rating >= 3);
  assert.equal(good.reveal.evidence?.kind, "good");
  assert.equal(good.reveal.evidence?.rating, good.reveal.decision.rating);
  const m = service.store.data.mastery["s.guillotine"];
  assert.equal(m!.channels.decide.events.at(-1)!.kind, "decide");
  assert.equal(m!.channels.decide.events.at(-1)!.rating, 3);
  assert.equal(m!.channels.decide.counts.success, 1);

  // A hold is legal but passive: a good result cannot make it a good decision.
  const base = makeService();
  const holdWorld: World = {
    ...WORLD_FIXTURE,
    options: [...WORLD_FIXTURE.options, opt("opt.hold", "sit.a", [out("sit.a", 9, "success")], { kind: "frame", name: "Hold the frames" })],
  };
  const weak = new GrapplingService({ ...base.host, world: holdWorld });
  const weakRun = call<ViewResp>(weak, "play.start", { seed: 1, mode: "live" }).view!.run;
  const bad = call<{ reveal: { decision: { rating: number; holds: boolean }; evidence: { kind: string; rating: number } | null } }>(
    weak, "play.choose", { runId: weakRun.id, optionId: "opt.hold", outcomeIndex: 0 },
  );
  assert.equal(bad.reveal.decision.rating, 2);
  assert.equal(bad.reveal.decision.holds, true);
  assert.equal(bad.reveal.evidence?.kind, "weak");
  assert.equal(bad.reveal.evidence?.rating, 2, "the reveal shows the 1–4 decision grade");
  assert.equal(weak.store.data.mastery["stand.neutral"]!.channels.decide.events.at(-1)!.rating, 1, "mastery writes 3/1");
});

test("play: Live refuses rewind mid-run; configure cannot unlock it; settings change the ruleset", () => {
  const { service } = playService();
  const run = call<ViewResp>(service, "play.start", { seed: 2, mode: "live", level: "advanced" }).view!.run;
  assert.equal(run.level, "advanced");
  call(service, "play.choose", { runId: run.id, optionId: "opt.always-legal" });
  const v = call<ViewResp>(service, "play.view").view!;
  assert.equal(v.run.modeLocked, true);
  if (!v.run.terminal) assert.throws(() => call(service, "play.rewind", { runId: run.id }), /Live mode/);
  const x = call<ViewResp>(service, "play.configure", { runId: run.id, mode: "explore", level: "beginner" }).view!;
  assert.equal(x.run.mode, "live", "the engine refuses a mode edit on a run with a Live step");
  assert.equal(x.run.level, "beginner");
  assert.equal(x.run.modeLocked, true);
  assert.equal(x.run.canRewind, false);
  assert.throws(() => call(service, "play.rewind", { runId: run.id }), /Nothing to rewind|Live mode/);
  assert.equal(call<ViewResp>(service, "play.view").view!.run.steps, 1, "the Live step is still there");
  service.saveSettings({ settings: { ruleset: "adcc" } });
  const fresh = call<ViewResp>(service, "play.start", { seed: 3, mode: "explore" }).view!;
  assert.equal(fresh.options.length, 3, "ADCC allows opt.slam but the graph still bans t.closed-slam");
  assert.throws(() => call(service, "play.start", { start: "sit.missing" }), /Unknown start/);
});

test("play: hesitating on a threatened situation records the threat, not an option", () => {
  const { service } = playService();
  const run = call<ViewResp>(service, "play.start", { seed: 4, mode: "explore", start: "sit.b" }).view!.run;
  const r = call<{ reveal: { forced: boolean; kind: string }; view: NonNullable<ViewResp["view"]> }>(service, "play.hesitate", { runId: run.id, threatId: "thr.reset" });
  assert.equal(r.reveal.forced, true);
  assert.equal(r.view.run.current, "sit.a");
  assert.ok(service.store.data.journey.fog.outcomes["thr.reset"]);
  assert.deepEqual(service.store.data.journey.fog.options, {});
});

test("play: a user pose is stored keyed by the situation and comes back in the view", () => {
  const { service } = playService();
  const run = call<ViewResp>(service, "play.start", { seed: 1 }).view!.run;
  const fig = { position: [0, 0, 0], rotation: [0, 0, 0], joints: { elbowL: 40 } };
  call(service, "play.pose.save", { situationId: "sit.a", pose: { id: "x", you: fig, them: fig, source: "seed" } });
  const v = call<ViewResp>(service, "play.view", { runId: run.id }).view!;
  assert.equal(v.userPose?.id, "sit.a");
  assert.equal(v.userPose?.source, "user");
  assert.throws(() => call(service, "play.pose.save", { situationId: "sit.a", pose: { you: fig } }), /them is not a figure pose/);
  call(service, "play.pose.reset", { situationId: "sit.a" });
  assert.equal(call<ViewResp>(service, "play.view", { runId: run.id }).view!.userPose, null);
});

test("explainer runs only on request, with the chosen model, purpose user, and the option plus graph context", async () => {
  const { service, workers } = playService();
  assert.equal(workers.calls.length, 0);
  workers.next = { status: "succeeded", result: { markdown: "It works because the opponent's head is low and you control the neck." } };
  const out = await call<Promise<{ markdown: string }>>(service, "play.explain", { situationId: "sit.a", optionId: "opt.shot", depth: "deeper", model: MODEL });
  assert.match(out.markdown, /head is low/);
  assert.equal(workers.calls.length, 1);
  const c = workers.calls[0]!;
  assert.equal(c.definitionId, "grappling-explain");
  assert.equal(c.purpose, "user");
  assert.deepEqual(c.model, MODEL);
  assert.match(c.prompt, /OPTION opt\.shot/);
  assert.match(c.prompt, /Depth: deeper/);
  assert.match(c.prompt, /Submission "Guillotine/i);
  assert.match(c.prompt, /Control prerequisites/);
  await assert.rejects(call<Promise<unknown>>(service, "play.explain", { situationId: "sit.a", model: { provider: "x", id: "y" } }), /available in your configured connections/);
  await assert.rejects(call<Promise<unknown>>(service, "play.explain", { situationId: "sit.a", optionId: "opt.answer", model: MODEL }), /Unknown option/);
  assert.throws(() => workers.registered["grappling-explain"]!.validateResult!({ markdown: "x" }), /non-trivial/);
  workers.next = { status: "failed", error: { message: "boom" } };
  await assert.rejects(call<Promise<unknown>>(service, "play.explain", { situationId: "sit.a", model: MODEL }), /boom/);
});

test("an empty world reports not ready instead of throwing", () => {
  const base = makeService();
  const service = new GrapplingService({ ...base.host, world: { start: "sit.stand.neutral.distance", situations: [], options: [], blocked: [], threats: [] } });
  const r = call<{ view: unknown; ready: boolean }>(service, "play.view");
  assert.equal(r.view, null);
  assert.equal(r.ready, false);
  assert.throws(() => call(service, "play.start", {}), /not been written yet/);
});
