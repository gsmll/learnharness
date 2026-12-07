import { InputError, object, text, type Handler } from "./api.ts";
import type { Reader } from "./reader.ts";
import type { MandarinService } from "./service.ts";

export function readerApi(reader: Reader, service: MandarinService): Record<string, Handler> {
	return {
		"reader.list": () => reader.list(),
		"reader.get": input => reader.view(text(object(input).id, "id", 100)),
		"reader.generate"(input) {
			const v = object(input);
			if (typeof v.requestId !== "string") throw new InputError("requestId is required");
			return reader.generate({ topic: typeof v.topic === "string" ? v.topic : undefined, length: typeof v.length === "string" ? v.length : undefined, model: v.model, requestId: v.requestId });
		},
		"reader.delete"(input) { reader.remove(text(object(input).id, "id", 100)); return null; },
		"reader.gist"(input) { const v = object(input); reader.setGist(text(v.id, "id", 100), text(v.text, "text", 400)); return null; },
		"reader.finish": input => reader.finish(text(object(input).id, "id", 100)),
		"reader.check"(input) {
			const v = object(input);
			return reader.check(text(v.id, "id", 100), v.answers, v.model);
		},
		"reader.mine"(input) {
			const v = object(input);
			return reader.mine(text(v.id, "id", 100), { word: typeof v.word === "string" ? v.word : undefined, sentence: typeof v.sentence === "string" ? v.sentence : undefined });
		},
		/** Tap-a-word lookup: reading, gloss, mastery and how often the learner has read it. */
		"reader.word"(input) {
			const word = text(object(input).word, "word", 20);
			const info = service.wordInfo(word);
			const exposure = service.store.state.exposure[word];
			return { hanzi: word, pinyin: info?.pinyin ?? "", gloss: info?.gloss ?? "", mastery: info?.item?.mastery ?? "new", inDeck: !!info?.item && info.item.mastery !== "new", exposures: exposure?.count ?? 0 };
		},
	};
}
