import { InputError, object, text, type Handler } from "./api.ts";
import type { Journey } from "./journey-run.ts";
import type { Mode } from "./journey/types.ts";

export function journeyApi(journey: Journey): Record<string, Handler> {
	return {
		"journey.state": () => journey.view(),
		"journey.start"(input) {
			const v = object(input);
			const mode = v.mode === "challenge" ? "challenge" : v.mode === "explore" ? "explore" : undefined;
			if (!mode) throw new InputError("mode must be explore or challenge");
			return journey.start(text(v.chain, "chain", 60), mode as Mode);
		},
		"journey.choose"(input) {
			const v = object(input);
			const how = v.how === "say" || v.how === "challenge" || v.how === "type" ? v.how : "pick";
			const score = typeof v.score === "number" && Number.isFinite(v.score) ? Math.max(0, Math.min(1, v.score)) : undefined;
			return journey.choose(text(v.option, "option", 40), how, score, typeof v.text === "string" ? v.text.slice(0, 300) : undefined);
		},
		"journey.answer"(input) {
			const v = object(input);
			const how = v.how === "say" ? "say" : "type";
			return journey.answer(text(v.text, "text", 300), how);
		},
		"journey.whatif"(input) { return journey.whatif(text(object(input).reply, "reply", 40)); },
		"journey.preteach"(input) { return journey.preteach(text(object(input).chain, "chain", 60)); },
		"journey.jump"(input) {
			const v = object(input);
			const mode = v.mode === "explore" ? "explore" : "challenge";
			return journey.jump(text(v.chain, "chain", 60), text(v.step, "step", 80), mode);
		},
		"journey.challengeFrom": () => journey.challengeFrom(),
		"journey.sayit"(input) {
			const v = object(input);
			if (typeof v.score !== "number" || !Number.isFinite(v.score)) throw new InputError("score is required");
			return journey.sayit({ score: Math.max(0, Math.min(1, v.score)), ...(typeof v.tonesPass === "boolean" ? { tonesPass: v.tonesPass } : {}), ...(typeof v.soundsPass === "boolean" ? { soundsPass: v.soundsPass } : {}) });
		},
		"journey.next": () => journey.next(),
		"journey.rewind"(input) {
			const v = object(input);
			if (typeof v.index !== "number" || !Number.isInteger(v.index)) throw new InputError("index must be an integer");
			return journey.rewind(v.index);
		},
		"journey.reset": () => journey.reset(),
		"journey.mine"(input) {
			const v = object(input);
			const kind = v.kind === "sentence" ? "sentence" : "word";
			return journey.mine(kind, text(v.hanzi, "hanzi", 200), typeof v.pinyin === "string" ? v.pinyin : "", typeof v.gloss === "string" ? v.gloss : "(from the journey)");
		},
		"journey.check"(input) {
			const v = object(input);
			return journey.check(text(v.text, "text", 300), v.model);
		},
		"journey.lifelines": () => journey.view().lifelines,
	};
}
