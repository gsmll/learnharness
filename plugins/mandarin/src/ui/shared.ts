/** Small shared UI services: rotating talkers, evidence recording, and the audio-first reveal ladder. */
import type { Channel, EvidenceOutcome, EvidenceSource } from "../types.ts";
import type { Deps } from "./context.ts";

// ---- voice rotation -------------------------------------------------------------------------

let voiceCursor = 0;
const localCursor = new Map<string, number>();

/** The six installed zh_CN voices are six talkers. Rotating them is the cheapest form of high-variability
 * phonetic training: the same syllable sounds different from Tingting, Eddy, Flo and the rest. */
export function nextVoice(deps: Deps): string | undefined {
	const installed = deps.state.installedVoices.filter(name => deps.state.voices.includes(name));
	if (!installed.length) return undefined;
	voiceCursor = (voiceCursor + 1) % installed.length;
	return installed[voiceCursor];
}

/** Per-subsystem cursor so drills and review cards do not lock step. */
export function rotateVoice(deps: Deps, key: string): string | undefined {
	const installed = deps.state.installedVoices.filter(name => deps.state.voices.includes(name));
	if (!installed.length) return undefined;
	const cursor = ((localCursor.get(key) ?? 0) + 1) % installed.length;
	localCursor.set(key, cursor);
	return installed[cursor];
}

export function speakWithVoice(deps: Deps, text: string, options: { rate?: number; voice?: string; key?: string } = {}): Promise<void> {
	const voice = options.voice ?? rotateVoice(deps, options.key ?? "general");
	return deps.speak(text, { rate: options.rate, ...(voice ? { voice } : {}) });
}

// ---- evidence -------------------------------------------------------------------------------

export interface ChunkItem { id: string; hanzi?: string; pinyin?: string; gloss: string; kind: string; introduced: boolean }

/** Resolve hanzi chunks to item ids (creating un-introduced items is the backend's job). */
export async function itemsForChunks(deps: Deps, chunks: readonly string[]): Promise<ChunkItem[]> {
	const wanted = [...new Set(chunks.map(chunk => chunk.trim()).filter(Boolean))];
	if (!wanted.length) return [];
	try {
		const reply = await deps.call<{ items: ChunkItem[] }>("items.forChunks", { chunks: wanted });
		return reply.items;
	} catch {
		// A host without the new operation (or a line the segmenter cannot resolve) should not break the lesson.
		return [];
	}
}

export type EvidenceRecord = {
	itemId: string;
	channel: Channel;
	outcome: EvidenceOutcome;
	source: EvidenceSource;
	confidence?: number;
	confusion?: { kind: "tone" | "initial" | "final"; expected: string; heard: string };
};

export async function recordEvidence(deps: Deps, records: readonly EvidenceRecord[]): Promise<void> {
	for (const record of records) {
		await deps.call("evidence.record", record).catch(() => { /* never interrupt the lesson for an evidence write */ });
	}
}

export async function recordChunks(
	deps: Deps,
	chunks: readonly string[],
	options: { channel: Channel; outcome: EvidenceOutcome; source: EvidenceSource; confidence?: number },
): Promise<void> {
	const items = await itemsForChunks(deps, chunks);
	await recordEvidence(deps, items.map(item => ({ itemId: item.id, ...options })));
}

/** One Say-it result → the tone/sound verdicts and a confidence for evidence. */
export function verdictOutcome(result: { pass: boolean; tonesPass?: boolean; soundsPass?: boolean; score: number }): { outcome: EvidenceOutcome; confidence: number; label: string } {
	const confidence = Math.max(0, Math.min(1, result.score / 100));
	if (result.pass) return { outcome: "pass", confidence, label: "Clear" };
	if (result.soundsPass && result.tonesPass === false) return { outcome: "hard", confidence, label: "Sounds clear; tones need work" };
	if (result.tonesPass && result.soundsPass === false) return { outcome: "hard", confidence, label: "Tones right; some sounds slipped" };
	return { outcome: "fail", confidence, label: "Not intelligible yet" };
}
