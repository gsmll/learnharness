/** Domain-gated instructions and tools contributed to the native prober, teacher and practice agents. */
import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { PluginAgentKind, PluginBackendContext } from "learnharness-plugin-api";
import type { TSchema } from "typebox";
import type { Reader } from "./reader.ts";
import type { MandarinService, NewItemInput } from "./service.ts";
import { parseEvidenceInput } from "./evidence.ts";
import { CHANNELS, EVIDENCE_OUTCOMES, EVIDENCE_SOURCES, type Channel, type EvidenceOutcome, type EvidenceSource } from "./types.ts";

export const TOOL_LOOKUP = "mandarin_lookup";
export const TOOL_KNOWN = "mandarin_known_words";
export const TOOL_ADD = "mandarin_add_items";
export const TOOL_GRADED = "mandarin_graded_text";
export const TOOL_EVIDENCE = "mandarin_record_evidence";
const AGENTS: PluginAgentKind[] = ["prober", "teacher", "practice"];

export const MANDARIN_INSTRUCTIONS = `MANDARIN SECTION (Mandarin plugin). Apply this section only when the session's subject is Mandarin / Chinese (speaking, listening, reading, writing or grammar). For any other subject, ignore this entire section and do not mention it.

Display. Show every Chinese example as simplified hanzi plus pinyin with tone marks (nǐ hǎo, never ni3 hao3), then an English gloss. Use the spoken surface tones when sandhi applies and say so (你好 is written nǐ hǎo and said ní hǎo). Keep sentences short and in the learner's reach: call ${TOOL_KNOWN} early to see which words the learner already has, and build examples from those plus at most one or two new words that you name explicitly.

Input-mode predictions. When you present a Chinese sentence to analyze, do not break it down first. Ask the learner to predict, before you reveal anything: (1) how they would segment it into words, (2) the spoken tones where sandhi applies (3rd + 3rd, 一, 不), and (3) the meaning. Only after their prediction give the segmentation, the tones and the meaning, and compare with what they said. A wrong prediction is the lesson: say exactly where it diverged.

Output-mode predictions. Give a situational constraint in English (for example: "you are at a stall and want three apples, politely, and you want to know the price") and have the learner answer by dictating Chinese, not by translating word-for-word. Accept a spoken or typed attempt. Then explain the choices that a learner would not know to make: which measure word (个 / 杯 / 本 / 瓶 / 张 ...) and why, whether 了 / 过 / 着 / 在 fits the situation, 吗 / 呢 / 吧, 不 vs 没, 二 vs 两. Offer how a native would actually say it versus the textbook form.

Counterexample probing. After the learner states or accepts a rule, test it with at least one case where the rule breaks and ask whether the sentence is grammatical before you say. Useful probes: 是 before an adjective (我是高兴), 不 vs 没(有) with 有 and with completed events, 两 vs 二 before measure words, 了 with habitual actions, dropped 的 for close relations, adverb position (也 / 都 before the verb, not after). Say what the exception teaches.

Tools. ${TOOL_LOOKUP}: dictionary lookup (hanzi, pinyin or English) with the learner's mastery of the word. ${TOOL_KNOWN}: the words and characters the learner genuinely knows — a comprehension card in Review state, last graded Hard or better, reviewed at least a day after it was introduced. Do not describe introduced-but-unreviewed items as known; the grades in this session should follow that line. ${TOOL_ADD}: after you have actually taught a word, character, sentence or grammar pattern, add it to the learner's spaced-repetition deck (at most a handful per call, only things you taught in this session). ${TOOL_GRADED}: a short reading passage built only from words the learner already knows (no model call, instant), for reading drills inside this session: have the learner read it aloud or give the gist before you translate anything, then probe a word or two. ${TOOL_EVIDENCE}: record a real retrieval you observed here against the learner model, so the schedule reflects it (channel + pass/hard/fail; exposure only for listening/reading without an answer). Seed content in the plugin is AI-written and unverified: if you know it is wrong, teach the correct form and add the corrected item. Thinking fields stay optional; never require the learner to type long explanations, and prefer dictation prompts.

Graded reader. The Mandarin view has a Read tab where the learner generates a longer story on a topic they choose (about 98% known words plus one to three new words per hundred characters, measured, with tap-to-look-up, read-aloud, a guess-the-gist box and three comprehension questions). When reading practice fits, suggest it, and refer to the learner's saved stories rather than writing long passages yourself; use ${TOOL_GRADED} only for short in-session drills. Reading a story only counts as exposure, not as a graded review, so keep reviewing the words in the normal queue.`;

const schema = (value: object): TSchema => value as unknown as TSchema;
const text = (value: string) => ({ content: [{ type: "text" as const, text: value }], details: {} });

/** Compact one-line-per-item rendering that keeps tool results small. */
export function formatKnown(service: MandarinService, limit: number): string {
	const words = service.knownWords().sort((a, b) => a.hanzi.localeCompare(b.hanzi, "zh"));
	if (!words.length) return "The learner has no words that meet the known definition yet (a comprehension card in Review state, last graded Hard or better, reviewed at least a day after it was introduced). Treat them as a complete beginner; introduced-but-unproven items are not known.";
	const lines = words.slice(0, limit).map(w => `${w.hanzi}${w.pinyin ? ` ${w.pinyin}` : ""} = ${w.gloss.split(";")[0]} [${w.mastery}]`);
	return `${words.length} known items (showing ${lines.length}):\n${lines.join("\n")}`;
}

/** Text of the `mandarin_graded_text` result. Deterministic for a given learner state and seed. */
export function formatGradedText(reader: Reader, sentences: number, seed: number): string {
	const p = reader.passage(sentences, seed);
	if (!p.sentences.length) return "No passage can be built yet: the learner knows too few words. Teach a few starter words first.";
	const lines = p.sentences.map((s, i) => `${i + 1}. ${s.hanzi}\n   ${s.pinyin}`);
	return [
		`Graded passage (${p.sentences.length} sentence${p.sentences.length === 1 ? "" : "s"}; every word is in the learner's known set of ${p.knownCount}${p.assumedStarter ? ", which includes starter words assumed known because few have been reviewed" : ""}):`,
		...lines, "Word glosses:", ...p.glosses.map(g => `${g.hanzi} ${g.pinyin} = ${g.gloss}`),
		"Drill suggestion: show only the hanzi, ask for the gist (or a read-aloud) before revealing pinyin or glosses; then ask which word was hardest.",
	].join("\n");
}

export function createTools(service: MandarinService, signal: AbortSignal, reader?: Reader): AgentTool<any>[] {
	const guard = () => { if (signal.aborted) throw new Error("Mandarin plugin was disabled"); };
	return [
		{
			name: TOOL_LOOKUP, label: "Mandarin lookup", replay: "safe",
			description: "Look up a Chinese word or character (hanzi, pinyin or English) in the Mandarin plugin's dictionary and report whether the learner is already studying it.",
			parameters: schema({ type: "object", additionalProperties: false, required: ["query"], properties: { query: { type: "string", minLength: 1, maxLength: 80 }, limit: { type: "integer", minimum: 1, maximum: 12 } } }),
			async execute(_id: string, params: { query: string; limit?: number }) {
				guard();
				const result = service.lookup(params.query, params.limit ?? 6);
				if (!result.entries.length) return text(`No entry for "${params.query}" (source: ${result.source}). Dictionary data beyond the starter set needs a download in the plugin's Library tab.`);
				return text(result.entries.map(e => `${e.hanzi} ${e.pinyin} — ${e.definitions.join("; ")}${e.inLibrary ? ` [learner: ${e.inLibrary.mastery}]` : ""}`).join("\n"));
			},
		},
		{
			name: TOOL_KNOWN, label: "Learner's known words", replay: "safe",
			description: "List the Chinese words and characters the learner genuinely knows (a comprehension card in Review state, last graded Hard or better, reviewed at least a day after it was introduced), with mastery. Use it to keep examples inside their vocabulary.",
			parameters: schema({ type: "object", additionalProperties: false, properties: { limit: { type: "integer", minimum: 1, maximum: 400 } } }),
			async execute(_id: string, params: { limit?: number }) { guard(); return text(formatKnown(service, params.limit ?? 150)); },
		},
		{
			name: TOOL_EVIDENCE, label: "Record Mandarin evidence", replay: "never",
			description: "Record a real retrieval you observed in this session against the learner's spaced-repetition model (channel + pass/hard/fail). Use exposure only for listening or reading without an answer. This updates FSRS and the learner's confusion matrix; never call it for something the learner did not actually do.",
			parameters: schema({
				type: "object", additionalProperties: false, required: ["itemId", "channel", "outcome"],
				properties: {
					itemId: { type: "string", description: "Item id from mandarin_lookup or an existing deck item (e.g. word:你)" },
					channel: { type: "string", enum: [...CHANNELS] },
					outcome: { type: "string", enum: [...EVIDENCE_OUTCOMES] },
					confidence: { type: "number", minimum: 0, maximum: 1 },
					source: { type: "string", enum: [...EVIDENCE_SOURCES] },
					confusion: { type: "object", additionalProperties: false, required: ["kind", "expected", "heard"], properties: {
						kind: { type: "string", enum: ["tone", "initial", "final"] },
						expected: { type: "string" }, heard: { type: "string" },
					} },
				},
			}),
			async execute(_id: string, params: { itemId: string; channel: Channel; outcome: EvidenceOutcome; confidence?: number; source?: EvidenceSource; confusion?: { kind: "tone" | "initial" | "final"; expected: string; heard: string } }) {
				guard();
				const result = service.recordEvidence(parseEvidenceInput({ ...params, source: params.source ?? "today" }));
				if (!result.ok) return text(`Could not record evidence: ${result.reason ?? "unknown item"}. Use mandarin_add_items first when the item is not in the deck.`);
				const parts = [`Recorded ${result.outcome} on ${result.itemId} (${result.channel}).`];
				if (result.rating) parts.push(`FSRS grade ${result.rating}${result.due ? `, next due ${result.due}` : ""}.`);
				if (result.exposure !== undefined) parts.push(`Exposure count ${result.exposure}.`);
				return text(parts.join(" "));
			},
		},
		{
			name: TOOL_ADD, label: "Add to Mandarin deck", replay: "never",
			description: "Add words, characters, sentences or grammar patterns you have just taught to the learner's spaced-repetition deck, so they are reviewed. Only add things taught in this session.",
			parameters: schema({
				type: "object", additionalProperties: false, required: ["items"],
				properties: {
					items: { type: "array", minItems: 1, maxItems: 10, items: { type: "object", additionalProperties: false, required: ["kind", "gloss"], properties: {
						kind: { type: "string", enum: ["word", "character", "sentence", "grammar", "component"] },
						hanzi: { type: "string", description: "Simplified hanzi (omit for grammar)" },
						pinyin: { type: "string", description: "Tone-marked pinyin" },
						gloss: { type: "string", description: "English meaning, or the pattern's name for grammar" },
						pattern: { type: "string", description: "Grammar template, e.g. A + 是 + B (required for grammar)" },
						note: { type: "string", description: "Short teaching note" },
					} } },
				},
			}),
			async execute(_id: string, params: { items: NewItemInput[] }) {
				guard();
				const { added, skipped } = service.addItems(params.items, "teacher", { introduce: true });
				return text(`Added ${added.length} item(s) to the learner's deck: ${added.map(a => a.hanzi ?? a.gloss).join(", ") || "none"}.${skipped.length ? ` Skipped: ${skipped.join("; ")}.` : ""}`);
			},
		},
		...(reader ? [{
			name: TOOL_GRADED, label: "Graded reading passage", replay: "safe" as const,
			description: "Return a short reading passage (a few sentences) made only of words the learner already knows, with pinyin and word glosses. No model is called: it uses recent saved stories, starter sentences and fixed sentence frames. Use it for in-session reading drills.",
			parameters: schema({ type: "object", additionalProperties: false, properties: { sentences: { type: "integer", minimum: 1, maximum: 8, description: "How many sentences (default 4)" }, seed: { type: "integer", description: "Change to get a different passage" } } }),
			async execute(_id: string, params: { sentences?: number; seed?: number }) { guard(); return text(formatGradedText(reader, params.sentences ?? 4, params.seed ?? Math.floor(Date.now() / 86400000))); },
		}] : []),
	];
}

export function registerAgentIntegration(ctx: PluginBackendContext, service: MandarinService, reader?: Reader): () => void {
	const offInstructions = ctx.registerInstructions({ agents: AGENTS, text: MANDARIN_INSTRUCTIONS });
	const offTools = ctx.registerTools({ agents: AGENTS, create: () => createTools(service, ctx.signal, reader) });
	return () => { offInstructions(); offTools(); };
}
