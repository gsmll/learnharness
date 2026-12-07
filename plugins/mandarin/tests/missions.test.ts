import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { Datasets } from "../src/datasets.ts";
import { Journey } from "../src/journey-run.ts";
import { Missions, VOICE_DUMP_WORKER_ID } from "../src/missions.ts";
import { MandarinService } from "../src/service.ts";
import { Store } from "../src/store.ts";

function tempDir(): string {
	return fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-missions-"));
}

async function nextTick(): Promise<void> {
	const { promise, resolve } = Promise.withResolvers<void>();
	setImmediate(resolve);
	await promise;
}

function build(dir: string, result: unknown = { summary: "You greeted and said thanks.", used: [{ h: "你好", p: "nǐ hǎo", g: "hello" }], failed: [{ h: "谢谢", p: "xièxie", g: "thanks", note: "they did not catch it" }], needs: [{ h: "服务员", p: "fúwùyuán", g: "waiter" }] }) {
	const store = new Store(dir);
	const service = new MandarinService(store, new Datasets(dir));
	const starts: { id: string; options: Record<string, unknown> }[] = [];
	const registered: string[] = [];
	const host = {
		workers: {
			register(definition: { id: string }) { registered.push(definition.id); return () => {}; },
			start(id: string, options: Record<string, unknown>) { starts.push({ id, options }); return { id: "task-1", status: "running" }; },
			wait: async () => ({ id: "task-1", status: "succeeded" as const, result }),
			get: () => ({ id: "task-1", status: "succeeded", result }),
		},
		inference: { catalog: async () => ({ models: [{ provider: "fake", id: "model-a" }] }) },
	};
	return { store, service, host, starts, registered };
}

test("a chain ending leaves a real-world mission waiting in the store", () => {
	const dir = tempDir();
	const { service, store, host } = build(dir);
	const journey = new Journey(service, host, { signal: new AbortController().signal, rng: () => 0, clock: () => new Date("2026-03-01T09:00:00Z") });
	journey.init();
	const view = journey.jump("first", "first.bye", "explore");
	journey.choose(view.run!.step.options[0]!.id, "pick");
	journey.next();
	const mission = store.pendingMission();
	assert.ok(mission, "an ending suggests a mission");
	assert.equal(mission!.id, "mission-first");
	assert.match(mission!.detail, /你好/);
	assert.equal(mission!.chain, "first");
});

test("the voice-dump worker extracts used, failed and needed words and writes evidence", async () => {
	const dir = tempDir();
	const { service, store, host, starts, registered } = build(dir);
	const missions = new Missions(service, host, { dataDirectory: dir, signal: new AbortController().signal, clock: () => new Date("2026-03-02T10:00:00Z") });
	missions.init();
	assert.ok(registered.includes(VOICE_DUMP_WORKER_ID));
	const pending = missions.ensure({ chain: "first" });
	assert.ok(pending);

	const log = await missions.submit({ kind: "mission", missionId: pending!.id, text: "I said 你好 to the barista and asked for 服务员 but they didn't understand 谢谢.", model: { provider: "fake", id: "model-a" } });
	assert.equal(starts.length, 1);
	assert.equal(starts[0]!.options.purpose, "user", "voice-dump debrief is user-initiated");
	assert.ok(String(starts[0]!.options.prompt).includes("你好"));
	await nextTick();
	const done = missions.get(log.id);
	assert.equal(done.worker.status, "succeeded");
	assert.equal(done.worker.result?.used[0]?.h, "你好");
	const saved = store.state.evidence.filter(entry => entry.source === "mission");
	assert.ok(saved.some(entry => entry.itemId === "word:你好" && entry.outcome === "pass"), "used words become passes");
	assert.ok(saved.some(entry => entry.itemId === "word:谢谢" && entry.outcome === "fail"), "failed words become lapses");
	assert.ok(store.state.items["word:服务员"], "needed words join the new-item pool");
	assert.equal(store.state.items["word:服务员"]!.introducedAt, undefined, "needs do not bypass the daily allowance");
});

test("missions persist their pending/done state and debrief logs across a restart", async () => {
	const dir = tempDir();
	const first = build(dir);
	const missions = new Missions(first.service, first.host, { dataDirectory: dir, signal: new AbortController().signal });
	missions.init();
	const mission = missions.ensure({ chain: "food" });
	assert.ok(mission);
	const log = await missions.submit({ kind: "tutor", text: "My tutor asked me to order tea. I said 一杯茶 and understood 半糖.", model: { provider: "fake", id: "model-a" } });
	await nextTick();
	assert.equal(missions.get(log.id).worker.status, "succeeded");
	missions.complete({ id: mission!.id });

	const second = build(dir);
	const reopened = new Missions(second.service, second.host, { dataDirectory: dir, signal: new AbortController().signal });
	reopened.init();
	assert.equal(reopened.list().pending.some(entry => entry.id === mission!.id), false);
	assert.ok(reopened.list().done.some(entry => entry.id === mission!.id));
	assert.ok(reopened.list().logs.some(entry => entry.id === log.id), "tutor log survives a restart");
});
