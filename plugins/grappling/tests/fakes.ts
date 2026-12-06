import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { PluginModelSpec } from "learnharness-plugin-api";
import { GrapplingService, type ServiceHost } from "../src/service.ts";

export const MODEL: PluginModelSpec = { provider: "fake", id: "fake-model" };

export interface FakeWorkerCall { definitionId: string; prompt: string; requestId: string; purpose: string; model: PluginModelSpec }
export interface FakeAgentSend { text: string; purpose?: string }

/** Fake worker service: records starts, resolves `wait` with whatever the test queued. No model is ever called. */
export class FakeWorkers {
  calls: FakeWorkerCall[] = [];
  registered: Record<string, { validateResult?: (r: unknown) => void; resultSchema: unknown; instructions: string }> = {};
  outcomes = new Map<string, { id: string; status: string; result?: unknown; error?: { message: string } }>();
  next: { status: string; result?: unknown; error?: { message: string } } = { status: "succeeded", result: undefined };
  register(def: { id: string; instructions: string; resultSchema: unknown; validateResult?: (r: unknown) => void }): () => void {
    this.registered[def.id] = def;
    return () => { delete this.registered[def.id]; };
  }
  start(definitionId: string, options: { requestId: string; prompt: string; purpose: string; model: PluginModelSpec }): { id: string } {
    const id = `task-${this.calls.length + 1}`;
    this.calls.push({ definitionId, prompt: options.prompt, requestId: options.requestId, purpose: options.purpose, model: options.model });
    const outcome = { id, ...this.next };
    if (outcome.status === "succeeded") this.registered[definitionId]?.validateResult?.(outcome.result);
    this.outcomes.set(id, outcome);
    return { id };
  }
  async wait(id: string) {
    await Promise.resolve();
    return this.outcomes.get(id)!;
  }
}

export class FakeAgents {
  definitions: Record<string, { instructions: string; model: PluginModelSpec; tools?: { name: string; execute: (id: string, p: unknown) => Promise<unknown> }[] }> = {};
  sessions = new Map<string, { id: string; definitionId: string; messages: unknown[]; status: string }>();
  sends: FakeAgentSend[] = [];
  register(def: { id: string; instructions: string; model: PluginModelSpec; tools?: never }): () => void {
    this.definitions[def.id] = def as FakeAgents["definitions"][string];
    return () => { delete this.definitions[def.id]; };
  }
  create(definitionId: string) {
    if (!this.definitions[definitionId]) throw new Error("missing definition");
    const s = { id: `agent-${this.sessions.size + 1}`, definitionId, messages: [], status: "idle" };
    this.sessions.set(s.id, s);
    return { ...s, pending: [] };
  }
  get(id: string) { const s = this.sessions.get(id)!; return { ...s, pending: [], error: undefined, partial: undefined } as never; }
  async send(id: string, text: string, options: { purpose?: string }) {
    const s = this.sessions.get(id)!;
    this.sends.push({ text, ...(options.purpose ? { purpose: options.purpose } : {}) });
    s.messages.push({ role: "user", content: text });
    return this.get(id);
  }
  abort() { /* no-op */ }
}

export function tempDir(): string { return fs.mkdtempSync(path.join(os.tmpdir(), "grappling-test-")); }

export function makeService(dir = tempDir(), opts: { now?: () => number } = {}) {
  const workers = new FakeWorkers();
  const agents = new FakeAgents();
  const emitted: string[] = [];
  let clock = opts.now ?? (() => Date.UTC(2026, 5, 1, 12));
  const host: ServiceHost = {
    dataDirectory: dir,
    workers: workers as unknown as ServiceHost["workers"],
    agents: agents as unknown as ServiceHost["agents"],
    catalog: async () => ({ models: [{ provider: MODEL.provider, id: MODEL.id }] }),
    emit: topic => emitted.push(topic),
    now: () => clock(),
    onDispose: () => {},
  };
  const service = new GrapplingService(host);
  return { service, workers, agents, emitted, dir, host, setNow: (fn: () => number) => { clock = fn; } };
}
