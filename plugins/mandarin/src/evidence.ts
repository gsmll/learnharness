/** The unified evidence model: one event per real retrieval or exposure, from any tab.
 *
 * Only true retrievals become FSRS grades. A Challenge match, a Say-it score, a debrief correction or a
 * tone-problem answer all arrive here with a channel, an outcome and a confidence; exposure only bumps
 * the merged counter. Mapping lives in one place so every caller grades the same way. */
import {
	CHANNELS, CONFUSION_KINDS, EVIDENCE_OUTCOMES, EVIDENCE_SOURCES,
	type Channel, type ConfusionInput, type EvidenceInput, type EvidenceOutcome, type EvidenceSource, type Rating,
} from "./types.ts";

export class EvidenceError extends Error {}

/** Outcome + confidence → FSRS grade. Easy is never inferred. */
export function ratingForEvidence(outcome: EvidenceOutcome, confidence = 1): Rating | undefined {
	if (outcome === "exposure") return undefined;
	if (outcome === "fail") return 1;
	if (outcome === "hard") return 2;
	return confidence < 0.5 ? 2 : 3;
}

export function confusionPairKey(input: ConfusionInput): string {
	return `${input.kind}:${input.expected}>${input.heard}`;
}

/** Validate and normalise an API/agent evidence payload. Unknown items are handled by the service,
 * not here: shape errors throw, a missing item is a normal `ok: false` result. */
export function parseEvidenceInput(raw: unknown): EvidenceInput {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new EvidenceError("Expected an evidence object");
	const input = raw as Record<string, unknown>;
	const itemId = typeof input.itemId === "string" ? input.itemId.trim() : "";
	if (!itemId || itemId.length > 300) throw new EvidenceError("itemId is required");
	if (!CHANNELS.includes(input.channel as Channel)) throw new EvidenceError("Unknown channel");
	if (!EVIDENCE_OUTCOMES.includes(input.outcome as EvidenceOutcome)) throw new EvidenceError("outcome must be pass, hard, fail or exposure");
	if (!EVIDENCE_SOURCES.includes(input.source as EvidenceSource)) throw new EvidenceError("Unknown source");
	const confidence = typeof input.confidence === "number" && Number.isFinite(input.confidence) ? Math.min(1, Math.max(0, input.confidence)) : undefined;
	const at = typeof input.at === "string" && Number.isFinite(new Date(input.at).getTime()) ? input.at : undefined;
	const confusion = parseConfusion(input.confusion);
	return {
		itemId, channel: input.channel as Channel, outcome: input.outcome as EvidenceOutcome,
		...(confidence !== undefined ? { confidence } : {}), source: input.source as EvidenceSource,
		...(at ? { at } : {}), ...(confusion ? { confusion } : {}),
	};
}

export function parseConfusion(raw: unknown): ConfusionInput | undefined {
	if (raw === undefined || raw === null) return undefined;
	if (typeof raw !== "object" || Array.isArray(raw)) throw new EvidenceError("confusion must be an object");
	const value = raw as Record<string, unknown>;
	if (!CONFUSION_KINDS.includes(value.kind as never)) throw new EvidenceError("confusion.kind must be tone, initial or final");
	const expected = typeof value.expected === "string" ? value.expected.trim().slice(0, 20) : "";
	const heard = typeof value.heard === "string" ? value.heard.trim().slice(0, 20) : "";
	if (!expected || !heard) throw new EvidenceError("confusion.expected and confusion.heard are required");
	return { kind: value.kind as ConfusionInput["kind"], expected, heard };
}

/** One reported sound error → the confusion matrix entry it should update. Tone notes arrive as
 * "2→3"; segment notes as the two sounds. */
export function confusionFromNote(kind: ConfusionInput["kind"], expected: string, heard: string): ConfusionInput | undefined {
	if (!expected || !heard || expected === heard) return undefined;
	return { kind, expected, heard };
}
