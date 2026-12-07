import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { Roll, RollRecord, RollReview } from "../src/sim/api.ts";
import type { BeatResult, Body, Choice, ChoiceView, MicroState, PlanStep, RollConfig, RollView } from "../src/sim/types.ts";
import type { RollListEntry, RollSetupResponse } from "../src/ui/roll/wire.ts";
import { GrapplingService, type ServiceHost, type SimModule } from "../src/service.ts";

const START = "sit.stand.neutral.distance";

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "grappling-roll-test-"));
}

function body(overrides: Partial<Body> = {}): Body {
  return { posture: 0.6, base: 0.5, square: 0.7, pressure: 0.4, mobility: 0.5, fatigue: 0.2, head: "neutral", ...overrides };
}

function initial(): MicroState {
  return { controls: [{ by: "you", kind: "underhook", quality: 2 }], you: body(), them: body() };
}

const CHOICES: ChoiceView[] = [
  { choice: { kind: "option", id: "opt.pass" }, name: "Knee slice", tag: "pass-knee-slice", group: "advance", odds: 0.55, missing: [], cue: "pin the knee line" },
  { choice: { kind: "option", id: "opt.finish" }, name: "Arm triangle", tag: "finish", group: "attack", odds: 0.25, missing: [{ why: "their arm is not across", hard: true }], cue: "walk the shoulder" },
  { choice: { kind: "micro", id: "micro.frame" }, name: "Frame the neck", tag: "frame-neck", group: "setup", odds: 0.7, missing: [], cue: "forearm to the neck" },
  { choice: { kind: "option", id: "opt.escape" }, name: "Hip escape", tag: "shrimp", group: "escape", odds: 0.4, missing: [], cue: "hips away first" },
];

/** A small deterministic Roll: two beats and it is over; enough to exercise every handler and replay. */
class FakeRoll implements Roll {
  private choiceList: Choice[] = [];
  private planSteps: PlanStep[] = [];
  private beatList: BeatResult[] = [];
  private situation = START;
  private state = initial();

  constructor(readonly config: RollConfig, record?: RollRecord) {
    if (record) {
      this.planSteps = record.plan.map(step => ({ ...step }));
      for (const choice of record.choices) {
        this.choiceList.push(choice);
        this.beatList.push(this.makeBeat(choice));
      }
      this.situation = this.beatList.length ? this.beatList[this.beatList.length - 1]!.toSituation : START;
      this.state = this.beatList.length ? this.beatList[this.beatList.length - 1]!.stateAfter : initial();
    }
  }

  private makeBeat(choice: Choice): BeatResult {
    const index = this.beatList.length;
    const over = index + 1 >= 2;
    const good = choice.kind === "option" && (choice.id === "opt.pass" || choice.id === "opt.finish");
    const after: MicroState = {
      controls: [{ by: "you", kind: "underhook", quality: good ? 3 : 2 }],
      you: body({ fatigue: Math.min(1, this.state.you.fatigue + 0.1) }),
      them: body({ fatigue: Math.min(1, this.state.them.fatigue + 0.1) }),
    };
    return {
      index, t: (index + 1) * 2.5,
      you: { choice, name: choice.kind === "wait" ? "Wait" : CHOICES.find(c => c.choice.kind === choice.kind && c.choice.id === choice.id)?.name ?? "Move", tag: "pass-knee-slice", result: good ? "success" : choice.kind === "wait" ? "none" : "failed" },
      them: { name: "Knee shield", tag: "knee-shield", result: good ? "countered" : "success", intent: "recover the guard" },
      fromSituation: this.situation,
      toSituation: over ? "sit.stand.neutral.wrist-control" : "sit.stand.neutral.distance",
      stateBefore: this.state, stateAfter: after, forces: [],
      reasons: [{ side: "you", text: "your underhook was shallow", kind: "need" }, { side: "them", text: "his knee shield was in", kind: "counter" }],
      better: index === 0 ? { choice: { kind: "micro", id: "micro.frame" }, name: "Frame the neck", why: "it buys the angle first" } : undefined,
      score: {
        you: { points: good ? (index + 1) * 2 : 0, advantages: good ? 1 : 0, penalties: 0 },
        them: { points: good ? 0 : 2, advantages: 0, penalties: 0 },
      },
    };
  }

  private commit(choice: Choice): BeatResult {
    const beat = this.makeBeat(choice);
    this.beatList.push(beat);
    this.choiceList.push(choice);
    this.situation = beat.toSituation;
    this.state = beat.stateAfter;
    return beat;
  }

  view(): RollView {
    return {
      config: this.config, t: this.beatList.length * 2.5, situationId: this.situation, state: this.state,
      choices: CHOICES, opponentIntent: {
        text: "He is fighting the knee line and looking to reguard.",
        forces: [{ by: "them", from: "near-knee", on: "hips", dir: "pry-open", magnitude: 0.7, label: "prying your knee out" }],
        likely: [{ tag: "knee-shield", name: "Knee shield", p: 0.5 }],
      },
      plan: this.planSteps.map(step => ({ ...step })),
      beats: this.beatList.map(beat => ({ ...beat })),
      score: this.beatList.length ? this.beatList[this.beatList.length - 1]!.score : { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
      over: this.beatList.length >= 2,
    };
  }

  step(choice: Choice): BeatResult {
    if (this.beatList.length >= 2) throw new Error("This roll is over.");
    return this.commit(choice);
  }
  setPlan(plan: PlanStep[]): void { this.planSteps = plan.map(step => ({ ...step })); }
  rewind(n = 1): void {
    for (let i = 0; i < n && this.beatList.length; i++) { this.beatList.pop(); this.choiceList.pop(); }
    const last = this.beatList[this.beatList.length - 1];
    this.situation = last?.toSituation ?? START;
    this.state = last?.stateAfter ?? initial();
  }
  whatIf(choice: Choice, opponentTag: string): BeatResult {
    const beat = this.makeBeat(choice);
    return { ...beat, them: { ...beat.them, tag: opponentTag, intent: `forced: ${opponentTag}` } };
  }
  record(): RollRecord {
    return { config: this.config, choices: [...this.choiceList], plan: this.planSteps.map(step => ({ ...step })), forced: this.choiceList.map(() => null) };
  }
}

function fakeSim(): SimModule {
  return {
    createRoll: (_world, _sim, config, record) => new FakeRoll(config, record),
    reviewRoll: (roll: Roll): RollReview => {
      const view = roll.view();
      return {
        summary: "You cleared the knee line once and lost the underhook twice.",
        moments: [
          { beat: 0, kind: "turning-point", text: "The first underhook decided the beat." },
          { beat: 1, kind: "mistake", text: "You tried to finish without the arm across.", better: "Frame the neck first." },
        ],
        evidence: [{ graphId: "s.kimura", success: true }, { graphId: "no.such.node", success: true }],
      };
    },
  };
}

interface Harness {
  service: GrapplingService;
  dir: string;
  emitted: string[];
}

function makeService(dir = tempDir(), sim?: SimModule | null): Harness {
  const emitted: string[] = [];
  let clock = Date.UTC(2026, 5, 1, 12);
  const host: ServiceHost = {
    dataDirectory: dir,
    workers: { register: () => () => undefined, start: () => ({ id: "task-1" }), wait: async () => ({ status: "succeeded", result: {} }) } as unknown as ServiceHost["workers"],
    agents: {
      register: () => () => undefined, create: () => ({ id: "agent-1" }),
      get: () => ({ messages: [] }), send: async () => ({}), abort: () => undefined,
    } as unknown as ServiceHost["agents"],
    catalog: async () => ({ models: [] }),
    emit: topic => emitted.push(topic),
    now: () => { clock += 1000; return clock; },
    onDispose: () => undefined,
    ...(sim !== undefined ? { sim } : {}),
  };
  return { service: new GrapplingService(host), dir, emitted };
}

test("the backend registers exactly the required roll handlers", () => {
  const { service } = makeService(tempDir(), fakeSim());
  const names = Object.keys(service.handlers()).filter(name => name.startsWith("roll.")).sort();
  assert.deepEqual(names, [
    "roll.abandon", "roll.blind", "roll.list", "roll.plan", "roll.resume", "roll.review", "roll.rewind", "roll.setup",
    "roll.start", "roll.step", "roll.view", "roll.whatif",
  ]);
});

test("roll.start persists a session; view, list and resume survive a restart", async () => {
  const sim = fakeSim();
  const { service, dir } = makeService(tempDir(), sim);
  const started = await service.rolls.start({ start: START, mode: "practice", opponentKg: 75, roundSeconds: 300, decisionSeconds: 0, seed: 7 });
  assert.equal(started.mode, "practice");
  assert.equal(started.status, "active");
  assert.equal(started.view?.beats.length, 0);
  assert.equal(started.view?.choices.length, 4);
  assert.equal(service.state().activeRoll?.id, started.id);
  assert.equal(service.state().activeRoll?.positionId, "stand.neutral", "the Map highlights where the live roll is");

  const stepped = await service.rolls.step({ id: started.id, choice: { kind: "option", id: "opt.pass" } });
  assert.equal(stepped.beat.index, 0);
  assert.equal(stepped.view?.beats.length, 1);
  const list = service.rolls.list();
  assert.equal(list.length, 1);
  assert.equal(list[0]!.beats, 1);
  assert.equal(list[0]!.situationName.length > 0, true);

  const restarted = makeService(dir, sim);
  const view = await restarted.service.rolls.view({});
  assert.equal(view.id, started.id);
  assert.equal(view.view?.beats.length, 1);
  assert.equal(view.mode, "practice");
  const resumed = await restarted.service.rolls.resume({});
  assert.equal(resumed.id, started.id);
  assert.equal(resumed.view?.beats.length, 1);
});

test("plan is persisted and setPlan reaches the roll", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const started = await service.rolls.start({ start: START, seed: 3 });
  const plan = await service.rolls.plan({ id: started.id, plan: [{ choice: { kind: "option", id: "opt.finish" } }, { choice: { kind: "wait" } }] });
  assert.deepEqual(plan.view?.plan.map(s => s.choice.kind), ["option", "wait"]);
  const waited = await service.rolls.step({ id: started.id, choice: { kind: "wait" } });
  assert.equal(waited.beat.you.choice.kind, "wait");
  assert.equal(service.rolls.list()[0]!.beats, 1);
});

test("live rolls refuse rewind and what-if; practice allows both and what-if does not commit", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const live = await service.rolls.start({ start: START, mode: "live", seed: 1 });
  await assert.rejects(service.rolls.rewind({ id: live.id }), /Live rolls commit/);
  await assert.rejects(service.rolls.whatIf({ id: live.id, choice: { kind: "option", id: "opt.pass" }, opponentTag: "knee-shield" }), /practice/);

  const practice = await service.rolls.start({ start: START, mode: "practice", seed: 2 });
  await service.rolls.step({ id: practice.id, choice: { kind: "option", id: "opt.pass" } });
  const hypothetical = await service.rolls.whatIf({ id: practice.id, choice: { kind: "option", id: "opt.finish" }, opponentTag: "knee-shield" });
  assert.equal(hypothetical.beat.them.tag, "knee-shield");
  assert.equal(hypothetical.view.beats.length, 1);
  const rewound = await service.rolls.rewind({ id: practice.id, n: 1 });
  assert.equal(rewound.view?.beats.length, 0);
  assert.equal(rewound.status, "active");
});

test("terminal beat writes roll evidence once; review does not double it", async () => {
  const { service, emitted } = makeService(tempDir(), fakeSim());
  const started = await service.rolls.start({ start: START, mode: "practice", seed: 4 });
  await service.rolls.step({ id: started.id, choice: { kind: "option", id: "opt.pass" } });
  await service.rolls.step({ id: started.id, choice: { kind: "wait" } });
  assert.equal(service.rolls.list()[0]!.status, "over");
  await assert.rejects(() => service.rolls.step({ id: started.id, choice: { kind: "wait" } }), /over/);

  // Evidence is timed to the terminal beat, before anyone opens Review.
  assert.equal(service.store.data.mastery["s.kimura"]?.events[0]?.source, "roll");
  assert.equal(service.store.data.mastery["s.kimura"]?.events[0]?.kind, "sim");
  assert.equal(service.store.data.mastery["no.such.node"], undefined);
  assert.equal(service.state().mastery["s.kimura"]?.state, "rehearsed");
  assert.ok(emitted.includes("mastery-changed"));

  const review = await service.rolls.review({ id: started.id });
  assert.equal(review.review.moments.length, 2);
  assert.equal(review.recorded, 0);
  assert.equal(service.store.data.mastery["s.kimura"]?.events.length, 1);

  const again = await service.rolls.review({ id: started.id });
  assert.equal(again.recorded, 0);
  assert.equal(service.store.data.mastery["s.kimura"]?.events.length, 1);
});

test("setup and start are calm without the sim engine and strict about bad input", async () => {
  const missing = makeService(tempDir(), null);
  const setup = await missing.service.rolls.setup();
  assert.equal(setup.ready, false);
  assert.match(setup.error ?? "", /roll engine/i);
  assert.ok(setup.situations.length > 300);
  assert.equal(setup.prefs.opponentKg, 75);
  assert.equal(setup.prefs.roundSeconds, 300);
  await assert.rejects(missing.service.rolls.start({ start: START }), /roll engine/i);
  const view = await missing.service.rolls.view({});
  assert.equal(view.view, null);
  assert.equal(view.ready, false);

  const { service } = makeService(tempDir(), fakeSim());
  await assert.rejects(service.rolls.start({ start: "sit.nope" }), /Unknown start/);
  await assert.rejects(service.rolls.start({ start: START, style: "wrestler " }), /style/);
  await assert.rejects(service.rolls.start({ start: START, opponentKg: 500 }), /opponentKg/);
  await assert.rejects(service.rolls.start({ start: START, roundSeconds: 5 }), /roundSeconds/);
  await assert.rejects(service.rolls.start({ start: START, decisionSeconds: 2 }), /decisionSeconds/);
  const started = await service.rolls.start({ start: START, seed: 5 });
  await assert.rejects(service.rolls.plan({ id: started.id, plan: Array.from({ length: 13 }, () => ({ choice: { kind: "wait" as const } })) }), /at most 12/);
  await assert.rejects(service.rolls.step({ id: started.id, choice: { kind: "nope" } }), /choice.kind/);
});

test("abandon ends the roll, clears the active pointer and keeps it in history", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const started = await service.rolls.start({ start: START, seed: 13 });
  await service.rolls.step({ id: started.id, choice: { kind: "option", id: "opt.pass" } });
  await service.rolls.abandon({ id: started.id });
  assert.equal(service.state().activeRoll, null);
  assert.equal(service.rolls.list()[0]!.status, "over");
  assert.equal((await service.rolls.view({})).view, null);
  const resumed = await service.rolls.resume({ id: started.id });
  assert.equal(resumed.view?.beats.length, 1);
  assert.equal(service.state().activeRoll?.id, started.id);
  const reviewed = await service.rolls.review({ id: started.id });
  assert.equal(reviewed.view.over, false);
  assert.equal(service.rolls.list()[0]!.status, "over");
});

test("roll.setup returns the remembered defaults after a roll", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const setup = await service.rolls.setup();
  const response: RollSetupResponse = setup;
  assert.equal(response.ready, true);
  assert.equal(response.start, START);
  assert.deepEqual(response.poses, {});
  await service.rolls.start({ start: START, style: "wrestler", level: "advanced", opponentKg: 82, roundSeconds: 480, decisionSeconds: 6, ruleset: "adcc", mode: "live", seed: 9 });
  const next = await service.rolls.setup();
  assert.equal(next.prefs.style, "wrestler");
  assert.equal(next.prefs.opponentKg, 82);
  assert.equal(next.prefs.roundSeconds, 480);
  assert.equal(next.prefs.decisionSeconds, 6);
  assert.equal(next.prefs.ruleset, "adcc");
  assert.equal(next.prefs.mode, "live");
  assert.equal(next.prefs.start, "");
});

test("roll.list is newest first and carries the score and mode", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const first = await service.rolls.start({ start: START, seed: 11 });
  await service.rolls.step({ id: first.id, choice: { kind: "option", id: "opt.pass" } });
  const second = await service.rolls.start({ start: START, mode: "live", seed: 12 });
  const list: RollListEntry[] = service.rolls.list();
  assert.equal(list.length, 2);
  assert.equal(list[0]!.id, second.id);
  assert.equal(list[0]!.mode, "live");
  assert.equal(list[1]!.beats, 1);
  assert.equal(list[1]!.score.you.points, 2);
});

test("abandon writes the evidence for the beats that happened, and review does not add it twice", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const started = await service.rolls.start({ start: START, mode: "live", seed: 21 });
  await service.rolls.step({ id: started.id, choice: { kind: "option", id: "opt.pass" } });
  assert.equal(Object.hasOwn(service.store.data.mastery, "s.kimura"), false, "not written before the terminal beat or abandon");
  await service.rolls.abandon({ id: started.id });
  const kimura = service.store.data.mastery["s.kimura"];
  assert.ok(kimura, "abandon keeps the rehearsal evidence");
  const count = kimura.events.length;
  const review = await service.rolls.review({ id: started.id });
  assert.equal(review.recorded, 0);
  assert.equal(service.store.data.mastery["s.kimura"]!.events.length, count);
});

test("roll.blind grades free text with scoreDecision and writes decide evidence without stepping", async () => {
  const { service } = makeService(tempDir(), fakeSim());
  const started = await service.rolls.start({ start: START, mode: "live", seed: 31 });
  const before = service.rolls.list()[0]!.beats;
  const res = await service.rolls.blind({ id: started.id, text: "hand-fight to a collar tie" });
  assert.equal(res.score.matchedOptionId, "opt.stand.neutral.distance.collar-tie");
  assert.ok(res.score.rating >= 3);
  assert.equal(res.choice, null, "the fake roll does not offer the authored option, so the UI must not commit one");
  const ev = service.store.data.mastery["t.hand-fight-to-collar-tie"]?.events.at(-1);
  assert.equal(ev?.kind, "decide");
  assert.equal(ev?.source, "roll");
  assert.equal(ev?.rating, res.score.rating);
  assert.equal(service.rolls.list()[0]!.beats, before, "grading does not commit a beat");
  assert.equal(service.state().mastery["t.hand-fight-to-collar-tie"]?.state, "read");

  const miss = await service.rolls.blind({ id: started.id, text: "banana peel" });
  assert.equal(miss.score.matchedOptionId, null);
  assert.equal(miss.choice, null);
  const position = service.store.data.mastery["stand.neutral"]?.events.at(-1);
  assert.equal(position?.kind, "decide");
  assert.equal(position?.rating, 1);
});
