import { InputError, object, text, type Handler } from "./api.ts";
import type { Converse } from "./converse.ts";

export function converseApi(converse: Converse): Record<string, Handler> {
	return {
		"converse.scenarios": () => converse.scenarios(),
		"converse.list": () => converse.list(),
		"converse.get": input => converse.view(text(object(input).id, "id", 100)),
		"converse.start"(input) {
			const v = object(input);
			if (typeof v.requestId !== "string") throw new InputError("requestId is required");
			return converse.start({ scenarioId: typeof v.scenarioId === "string" ? v.scenarioId : undefined, custom: v.custom && typeof v.custom === "object" ? v.custom as never : undefined, model: v.model });
		},
		"converse.send"(input) {
			const v = object(input);
			return converse.send(text(v.id, "id", 100), text(v.text, "text", 600), typeof v.why === "string" ? v.why : undefined, text(v.requestId, "requestId", 100));
		},
		"converse.abort"(input) { converse.abort(text(object(input).id, "id", 100)); return null; },
		"converse.end": input => { const v = object(input); return converse.end(text(v.id, "id", 100), v.model); },
		"converse.gist"(input) {
			const v = object(input);
			converse.setGist(text(v.id, "id", 100), Number(v.turn), text(v.text, "text", 300));
			return null;
		},
		"converse.accept"(input) {
			const v = object(input);
			return converse.accept(text(v.id, "id", 100), {
				sentences: Array.isArray(v.sentences) ? v.sentences.filter((n): n is number => Number.isInteger(n)) : undefined,
				words: Array.isArray(v.words) ? v.words.slice(0, 20) as { h: string; p: string; g?: string }[] : undefined,
			});
		},
	};
}
