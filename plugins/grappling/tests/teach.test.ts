import { test } from "node:test";
import assert from "node:assert/strict";
import { teachWithGoal } from "../src/ui/teach.ts";

test("teachWithGoal uses startTeaching when the host has it", async () => {
  const calls: string[] = [];
  const host = { startTeaching: async ({ goal }: { goal: string }) => { calls.push(`start:${goal}`); }, openHome: () => calls.push("home") };
  assert.equal(await teachWithGoal(host, "G", async t => { calls.push(`copy:${t}`); }), "started");
  assert.deepEqual(calls, ["start:G"]);
});

test("teachWithGoal copies the goal and opens Home on hosts without startTeaching", async () => {
  const calls: string[] = [];
  assert.equal(await teachWithGoal({ openHome: () => calls.push("home") }, "G", async t => { calls.push(`copy:${t}`); }), "copied");
  assert.deepEqual(calls, ["copy:G", "home"]);
});

test("teachWithGoal falls back when the host refuses the goal", async () => {
  const calls: string[] = [];
  const host = { startTeaching: async () => { throw new Error("too long"); }, openHome: () => calls.push("home") };
  assert.equal(await teachWithGoal(host, "G", async t => { calls.push(`copy:${t}`); }), "copied");
  assert.deepEqual(calls, ["copy:G", "home"]);
});

test("teachWithGoal keeps the host's this binding", async () => {
  const host = { seen: "", async startTeaching(this: { seen: string }, o: { goal: string }) { this.seen = o.goal; }, openHome() {} };
  await teachWithGoal(host, "bound", async () => {});
  assert.equal(host.seen, "bound");
});
