import type { PluginBackendContext } from "learnharness-plugin-api";
import { PRACTICE_INSTRUCTIONS, PROBER_INSTRUCTIONS, teacherTools, TEACHER_INSTRUCTIONS } from "./agents.ts";
import { GrapplingService } from "./service.ts";
import { problemTypes } from "./practice/problems.ts";

export function activate(ctx: PluginBackendContext): () => void {
  const disposers: (() => void)[] = [];
  const service = new GrapplingService({
    dataDirectory: ctx.dataDirectory,
    workers: ctx.workers,
    agents: ctx.agents,
    catalog: () => ctx.inference.catalog(),
    emit: (topic, data) => ctx.events.emit(topic, data),
    now: () => Date.now(),
    onDispose: fn => disposers.push(fn),
  });
  for (const [name, handler] of Object.entries(service.handlers())) disposers.push(ctx.handle(name, handler));
  disposers.push(ctx.registerInstructions({ agents: ["prober"], text: PROBER_INSTRUCTIONS }));
  disposers.push(ctx.registerInstructions({ agents: ["teacher"], text: TEACHER_INSTRUCTIONS }));
  disposers.push(ctx.registerInstructions({ agents: ["practice"], text: PRACTICE_INSTRUCTIONS }));
  // Native practice problem types: one posing tool each, offered to practice agents only by the host.
  for (const definition of problemTypes(service.deps)) disposers.push(ctx.registerProblemType(definition));
  // Tools are distinctive (grappling_*), so every agent kind can see them; the instructions gate their use.
  disposers.push(ctx.registerTools({ agents: ["prober", "teacher", "practice"], create: () => teacherTools(service.deps) }));
  return () => { for (const d of disposers.splice(0).reverse()) { try { d(); } catch { /* best effort */ } } };
}
