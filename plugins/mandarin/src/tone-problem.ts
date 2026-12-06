/** `mandarin_tone` practice problem: pick (or speak) the tone of each syllable in a phrase. */
import type { PluginBackendContext } from "learnharness-plugin-api";
import type { TSchema } from "typebox";
import { applySandhi, isValidSyllable, splitPinyin, stripTone, withTone, type Tone } from "./pinyin.ts";

export const TONE_PROBLEM_TOOL = "mandarin_tone_problem";

export type TonePayload = { hanzi: string; pinyin: string; context?: string };
export type ToneSubmission = { tones: number[]; pitch?: { score: number; syllables: number[] } };
export interface SyllableObservation { syllable: string; citationTone: number; expectedTone: number; given: number; correct: boolean; sandhi: boolean; expectedPinyin: string }
export interface ToneObservations {
	perSyllable: SyllableObservation[];
	correctCount: number;
	allCorrect: boolean;
	sandhiNotes: string[];
	/** True when the learner reproduced the citation tones where sandhi changes them. */
	missedSandhi: boolean;
	pitch?: ToneSubmission["pitch"];
}

/** Expected spoken tones for a phrase: citation tones with sandhi applied (hanzi decides 一 and 不). */
export function expectedTones(payload: TonePayload) {
	const syllables = splitPinyin(payload.pinyin);
	const citation = syllables.map(s => stripTone(s).tone);
	const { tones, notes } = applySandhi(syllables, [...payload.hanzi].filter(c => /\p{Script=Han}/u.test(c)));
	return { syllables, citation, tones, notes };
}

export function validatePayload(payload: TonePayload): string[] | undefined {
	const problems: string[] = [];
	const hanzi = [...payload.hanzi].filter(c => /\p{Script=Han}/u.test(c));
	const syllables = splitPinyin(payload.pinyin);
	if (!syllables.length || syllables.length > 8) problems.push("pinyin must contain 1–8 syllables");
	else if (!syllables.every(isValidSyllable)) problems.push("pinyin contains an invalid syllable; use tone-marked pinyin with spaces");
	if (hanzi.length !== syllables.length) problems.push(`hanzi count (${hanzi.length}) must equal pinyin syllable count (${syllables.length}); put erhua in the pinyin as one syllable`);
	return problems.length ? problems : undefined;
}

export function validateSubmission(payload: TonePayload, submission: ToneSubmission): string[] | undefined {
	const count = splitPinyin(payload.pinyin).length;
	return submission.tones.length === count ? undefined : [`Pick one tone for each of the ${count} syllables.`];
}

export function observe(payload: TonePayload, submission: ToneSubmission): ToneObservations {
	const { syllables, citation, tones, notes } = expectedTones(payload);
	const perSyllable = syllables.map<SyllableObservation>((s, i) => ({
		syllable: stripTone(s).base, citationTone: citation[i]!, expectedTone: tones[i]!, given: submission.tones[i]!,
		correct: submission.tones[i] === tones[i], sandhi: tones[i] !== citation[i], expectedPinyin: withTone(s, tones[i]! as Tone),
	}));
	return {
		perSyllable, correctCount: perSyllable.filter(s => s.correct).length, allCorrect: perSyllable.every(s => s.correct), sandhiNotes: notes,
		missedSandhi: perSyllable.some(s => s.sandhi && s.given === s.citationTone),
		...(submission.pitch ? { pitch: submission.pitch } : {}),
	};
}

const asSchema = (value: object): TSchema => value as unknown as TSchema;
export const TONE_PROBLEM_SCHEMA = asSchema({
	type: "object", additionalProperties: false, required: ["hanzi", "pinyin"],
	properties: {
		hanzi: { type: "string", minLength: 1, maxLength: 24, description: "Phrase in simplified hanzi, one character per syllable." },
		pinyin: { type: "string", minLength: 1, maxLength: 80, description: "Citation pinyin with tone marks and spaces between syllables (before sandhi), e.g. 'nǐ hǎo'. The plugin applies 3-3, 一 and 不 sandhi to get the expected spoken tones." },
		context: { type: "string", maxLength: 200, description: "Optional situation for the phrase." },
	},
});
export const TONE_SUBMISSION_SCHEMA = asSchema({
	type: "object", additionalProperties: false, required: ["tones"],
	properties: {
		tones: { type: "array", minItems: 1, maxItems: 8, items: { type: "integer", minimum: 1, maximum: 5 } },
		pitch: { type: "object", additionalProperties: false, required: ["score", "syllables"], properties: { score: { type: "number", minimum: 0, maximum: 100 }, syllables: { type: "array", maxItems: 8, items: { type: "number", minimum: 0, maximum: 100 } } } },
	},
});

export function registerToneProblem(ctx: PluginBackendContext): () => void {
	return ctx.registerProblemType({
		id: "mandarin_tone", label: "Mandarin tones", contractVersion: 1,
		tool: { toolName: TONE_PROBLEM_TOOL, description: "Pose a Mandarin tone problem (Mandarin sessions only): the learner picks, or speaks into the mic, the spoken tone of every syllable of a phrase. Sandhi (3rd+3rd, 一, 不) is applied by the plugin, so give citation pinyin and let the learner find the changes. The submission includes per-syllable observations." },
		problemSchema: TONE_PROBLEM_SCHEMA, submissionSchema: TONE_SUBMISSION_SCHEMA,
		validateProblem: context => validatePayload(context.input.payload as TonePayload),
		validateSubmission: context => validateSubmission(context.input.payload as TonePayload, context.submission as ToneSubmission),
		processSubmission: context => observe(context.input.payload as TonePayload, context.submission as ToneSubmission) as never,
	});
}
