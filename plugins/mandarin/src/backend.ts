import type { PluginBackendContext } from "learnharness-plugin-api";
import { registerAgentIntegration } from "./agent-integration.ts";
import { buildApi } from "./api.ts";
import { Converse } from "./converse.ts";
import { converseApi } from "./converse-api.ts";
import { Datasets } from "./datasets.ts";
import { Journey } from "./journey-run.ts";
import { Missions, missionsApi } from "./missions.ts";
import { journeyApi } from "./journey-api.ts";
import { Reader } from "./reader.ts";
import { readerApi } from "./reader-api.ts";
import { MandarinService } from "./service.ts";
import { registerSpeech } from "./speech/index.ts";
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
	const reader = new Reader({ workers: ctx.workers, inference: ctx.inference }, service, { signal: ctx.signal, emit: (topic, data) => ctx.events.emit(topic, data) });
	const journey = new Journey(service, { workers: ctx.workers, inference: ctx.inference }, { signal: ctx.signal });
	const missions = new Missions(service, { workers: ctx.workers, inference: ctx.inference }, { dataDirectory: ctx.dataDirectory, signal: ctx.signal });
	ctx.cleanup(missions.init());
	ctx.cleanup(converse.init());
	ctx.cleanup(reader.init());
	ctx.cleanup(journey.init());
	ctx.cleanup(registerAgentIntegration(ctx, service, reader));
	ctx.cleanup(registerToneProblem(ctx));
	ctx.cleanup(registerSpeech(ctx, { dataDirectory: ctx.dataDirectory, dictionary: datasets }));
	const api = buildApi({
		service, tts, datasets, signal: ctx.signal, emit: (topic, data) => ctx.events.emit(topic, data),
		extra: {
			...converseApi(converse), ...readerApi(reader, service), ...journeyApi(journey), ...missionsApi(missions),
			/** The host's configured model slot, so pickers start on a real default instead of “—”. */
			async "models.default"(input: unknown) {
				const asked = input && typeof input === "object" && !Array.isArray(input) ? (input as { purpose?: unknown }).purpose : undefined;
				const slot = asked === "debrief" || asked === "write" ? "strong" : "cheap";
				const catalog = await ctx.inference.catalog();
				const candidates = slot === "strong"
					? [catalog.slots?.strong, catalog.slots?.cheap, catalog.defaults]
					: [catalog.slots?.cheap, catalog.slots?.strong, catalog.defaults];
				const pin = candidates.find(candidate => candidate && catalog.models.some(model => model.provider === candidate.model.provider && model.id === candidate.model.id));
				if (!pin) return null;
				const model = pin.model;
				return {
					provider: model.provider, id: model.id,
					...(pin.thinkingLevel !== undefined ? { thinkingLevel: pin.thinkingLevel } : {}),
					source: "slot",
				};
			},
		},
	});
	for (const [name, handler] of Object.entries(api)) ctx.cleanup(ctx.handle(name, handler));
}
