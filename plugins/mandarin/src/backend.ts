import type { PluginBackendContext } from "learnharness-plugin-api";
import { registerAgentIntegration } from "./agent-integration.ts";
import { buildApi } from "./api.ts";
import { Converse } from "./converse.ts";
import { converseApi } from "./converse-api.ts";
import { Datasets } from "./datasets.ts";
import { MandarinService } from "./service.ts";
import { Store } from "./store.ts";
import { registerToneProblem } from "./tone-problem.ts";
import { Tts } from "./tts.ts";

export function activate(ctx: PluginBackendContext) {
	const store = new Store(ctx.dataDirectory);
	const datasets = new Datasets(ctx.dataDirectory, { onChange: status => ctx.events.emit("dataset-status", status) });
	const service = new MandarinService(store, datasets);
	const tts = new Tts(ctx.dataDirectory);
	const converse = new Converse(
		{ agents: ctx.agents, workers: ctx.workers, inference: ctx.inference },
		service, { signal: ctx.signal, emit: (topic, data) => ctx.events.emit(topic, data) },
	);
	ctx.cleanup(converse.init());
	ctx.cleanup(registerAgentIntegration(ctx, service));
	ctx.cleanup(registerToneProblem(ctx));
	const api = buildApi({ service, tts, datasets, signal: ctx.signal, emit: (topic, data) => ctx.events.emit(topic, data), extra: converseApi(converse) });
	for (const [name, handler] of Object.entries(api)) ctx.cleanup(ctx.handle(name, handler));
}
