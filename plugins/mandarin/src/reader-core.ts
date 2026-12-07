/** Pure parts of the graded reader: the story contract, deterministic coverage measurement, sentence splitting,
 * the worker prompts/validators, and the model-free passages used by the teaching tool. No host or model access. */
import type { TSchema } from "typebox";
import { hasHan, tokenize, type Token } from "./converse-core.ts";
import type { Coverage, Mastery, StoryContent, StoryLength, StoryNewWord } from "./types.ts";

export const READER_WORKER_ID = "mandarin-reader";
export const CHECK_WORKER_ID = "mandarin-reader-check";
/** Share of Han tokens that must be known or explicitly declared as new. */
export const COVERAGE_TARGET = 0.98;
export const LENGTH_CHARS: Record<StoryLength, number> = { short: 120, medium: 250, long: 450 };
export const MAX_KNOWN_IN_PROMPT = 900;
export const MIN_READER_VOCAB = 40;

/** New words allowed for a story of about `chars` characters: three per hundred, at least one. */
export const newWordCap = (chars: number): number => Math.max(1, Math.floor((chars * 3) / 100));
const hanCount = (s: string): number => [...s].filter(c => hasHan(c)).length;
const pct = (n: number, d: number): number => (d ? Math.round((1000 * n) / d) / 10 : 100);

// ---- coverage ---------------------------------------------------------------------------------

export interface CoverageInput {
	text: string;
	known: ReadonlySet<string>;
	newWords?: readonly string[];
	names?: readonly string[];
	/** Dictionary predicate for segmentation (CC-CEDICT words when downloaded, else the starter/catalog words). */
	inVocab: (word: string) => boolean;
	segmenter: "cedict" | "starter";
	assumedStarter?: boolean;
	/** Intended story length in characters (sets the new-word cap). Defaults to the text's own Han character count. */
	chars?: number;
	target?: number;
}

export type StoryTokenStatus = "known" | "new" | "name" | "unknown" | "other";
export interface StoryToken extends Token { status: StoryTokenStatus }

export interface CoverageResult { coverage: Coverage; tokens: StoryToken[] }

const isKnownToken = (text: string, known: ReadonlySet<string>): boolean => known.has(text) || [...text].every(c => known.has(c));

/** Segment with max-match (the dictionary plus the story's own declared words and names win) and classify each token. */
export function measureCoverage(input: CoverageInput): CoverageResult {
	const declared = new Set((input.newWords ?? []).filter(w => w && [...w].every(c => hasHan(c))));
	const names = new Set((input.names ?? []).filter(w => w && [...w].every(c => hasHan(c))));
	const tokens = tokenize(input.text, w => input.inVocab(w) || input.known.has(w) || declared.has(w) || names.has(w));
	let total = 0, known = 0, declaredTokens = 0, nameTokens = 0;
	const unexplained = new Map<string, number>();
	const distinctDeclared = new Set<string>();
	const classified = tokens.map<StoryToken>(t => {
		if (!t.han) return { ...t, status: "other" };
		if (names.has(t.text)) { nameTokens++; return { ...t, status: "name" }; }
		total++;
		if (isKnownToken(t.text, input.known)) { known++; return { ...t, status: "known" }; }
		if (declared.has(t.text)) { declaredTokens++; distinctDeclared.add(t.text); return { ...t, status: "new" }; }
		unexplained.set(t.text, (unexplained.get(t.text) ?? 0) + 1);
		return { ...t, status: "unknown" };
	});
	const unexplainedCount = [...unexplained.values()].reduce((a, b) => a + b, 0);
	const chars = input.chars ?? hanCount(input.text);
	const target = input.target ?? COVERAGE_TARGET;
	const cap = newWordCap(chars);
	const understoodPct = pct(known + declaredTokens, total);
	return {
		tokens: classified,
		coverage: {
			total, known, declared: declaredTokens, names: nameTokens, unexplained: unexplainedCount,
			knownPct: pct(known, total), understoodPct, target, met: total > 0 && understoodPct >= target * 100 && distinctDeclared.size <= cap,
			unexplainedWords: [...unexplained.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 30),
			segmenter: input.segmenter, declaredCount: distinctDeclared.size, declaredCap: cap, assumedStarter: input.assumedStarter === true,
		},
	};
}

// ---- sentences --------------------------------------------------------------------------------

/** Split into sentences (keeping closing punctuation and quotes). Concatenating the pieces gives the original text, minus newlines. */
export function splitSentences(text: string): string[] {
	const out: string[] = [];
	for (const m of text.matchAll(/[^。！？!?；;\n]+[。！？!?；;]*[”’」』）)]*|[。！？!?；;]+[”’」』）)]*/g)) {
		const s = m[0].trim();
		if (s) out.push(s);
	}
	return out;
}

// ---- the story worker ---------------------------------------------------------------------------

export interface KnownWord { hanzi: string; mastery: Mastery; exposures?: number }

/** Tiered known-word list for the prompt: words still being learned first (use them often), then comfortable ones. Less-read words first within a tier. */
export function knownPromptLists(words: readonly KnownWord[], max = MAX_KNOWN_IN_PROMPT): { practice: string[]; comfortable: string[] } {
	const byExposure = (a: KnownWord, b: KnownWord) => (a.exposures ?? 0) - (b.exposures ?? 0) || a.hanzi.localeCompare(b.hanzi, "zh");
	const practice = words.filter(w => w.mastery === "learning").sort(byExposure).slice(0, Math.floor(max / 3));
	const comfortable = words.filter(w => w.mastery !== "learning").sort(byExposure).slice(0, max - practice.length);
	return { practice: practice.map(w => w.hanzi), comfortable: comfortable.map(w => w.hanzi) };
}

export const READER_INSTRUCTIONS = [
	"You write short graded reading passages in simplified Mandarin for a beginner. The task prompt lists the words the learner already knows and the passage's topic and length.",
	"HARD CONSTRAINT: about 98% of the words in the passage must come from the learner's known list. Use no other word except (a) the few new words you declare in new_words, and (b) proper names you declare in names. Do not reach for synonyms outside the list; rephrase with known words. Function words (的, 了, 吗, 不, 很…) are only allowed if they are in the known list.",
	"NEW WORDS: at most the cap given in the prompt (about one to three per hundred characters). Each must be genuinely guessable from context, appear at least once in the text, and be declared in new_words with tone-marked pinyin and a short English gloss. Repeat each new word in a second sentence so the learner meets it twice.",
	"Prefer the words marked PRACTICE: use them several times in different sentences, because the learner is still learning them.",
	"Write a connected, natural mini-story (not a list of sentences): a scene, a small event, a turn. Short sentences with simple grammar. Chinese punctuation. The passage is read aloud sentence by sentence, so end sentences with 。！？.",
	"Fields: title (Chinese or English, short), hanzi (the passage), pinyin (tone-marked, syllables separated by spaces, sentence for sentence matching hanzi), english (a natural translation with one line per sentence, separated by newlines, the same number of lines as sentences in hanzi), summary (one English sentence stating the gist, written so that it does not give away the ending), new_words, names, questions.",
	"questions: exactly three comprehension questions in English about what happened, each with a one-sentence English answer. They must be answerable from the passage alone.",
	"If submit_result is rejected with word-coverage feedback, rewrite the passage replacing the listed words with known words (or declare them within the cap) and resubmit. Do not explain; just resubmit.",
].join("\n");

const str = { type: "string", minLength: 1 };
export const STORY_SCHEMA = {
	type: "object", additionalProperties: false, required: ["title", "hanzi", "pinyin", "english", "summary", "new_words", "names", "questions"],
	properties: {
		title: { type: "string", minLength: 1, maxLength: 80 }, hanzi: { type: "string", minLength: 10, maxLength: 1500 }, pinyin: { type: "string", maxLength: 6000 },
		english: { type: "string", minLength: 1, maxLength: 3000 }, summary: { type: "string", minLength: 1, maxLength: 400 },
		new_words: { type: "array", maxItems: 20, items: { type: "object", additionalProperties: false, required: ["h", "p", "g"], properties: { h: str, p: { type: "string" }, g: str } } },
		names: { type: "array", maxItems: 10, items: str },
		questions: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, required: ["q", "answer"], properties: { q: str, answer: str } } },
	},
} as unknown as TSchema;

export interface StoryWorkerInput { kind: "graded-story"; known: string[]; chars: number; topic: string; length: StoryLength; assumedStarter: boolean }

export function storyPrompt(input: { topic: string; length: StoryLength; chars: number; lists: { practice: string[]; comfortable: string[] }; assumedStarter: boolean }): string {
	const cap = newWordCap(input.chars);
	return [
		`Topic or genre: ${input.topic || "your choice (something concrete and friendly)"}.`,
		`Length: about ${input.chars} Chinese characters (${input.length}).`,
		`New-word cap: at most ${cap} declared new word${cap === 1 ? "" : "s"}.`,
		input.assumedStarter ? "The learner has reviewed very few words, so the list below is the starter set; keep the passage very short and simple." : "",
		`PRACTICE words (still being learned; use often): ${input.lists.practice.join(" ") || "(none)"}`,
		`KNOWN words: ${input.lists.comfortable.join(" ")}`,
		"Digits and punctuation are fine. Write the passage now and submit it with submit_result.",
	].filter(Boolean).join("\n");
}

const str255 = (v: unknown, n: number): string => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Convert the worker's snake_case result into the stored shape. Assumes the host already validated the schema. */
export function normalizeStory(raw: unknown): StoryContent {
	const r = (raw ?? {}) as Record<string, unknown>;
	const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
	return {
		title: str255(r.title, 80), hanzi: str255(r.hanzi, 1500), pinyin: str255(r.pinyin, 6000), english: str255(r.english, 3000), summary: str255(r.summary, 400),
		newWords: list(r.new_words ?? r.newWords).flatMap<StoryNewWord>(w => { const o = (w ?? {}) as Record<string, unknown>; const h = str255(o.h, 20); return h && hasHan(h) ? [{ h, p: str255(o.p, 60), g: str255(o.g, 120) }] : []; }),
		names: list(r.names).map(n => str255(n, 20)).filter(Boolean),
		questions: list(r.questions).slice(0, 3).map(q => { const o = (q ?? {}) as Record<string, unknown>; return { q: str255(o.q, 300), answer: str255(o.answer, 400) }; }).filter(q => q.q),
	};
}

export interface StoryValidation { known: ReadonlySet<string>; inVocab: (word: string) => boolean; chars: number; segmenter: "cedict" | "starter"; assumedStarter?: boolean }

/** Structural problems with a story (independent of coverage). */
export function storyProblems(content: StoryContent, chars: number): string[] {
	const problems: string[] = [];
	const han = hanCount(content.hanzi);
	if (han < chars * 0.5) problems.push(`the passage has only ${han} Chinese characters; aim for about ${chars}`);
	if (han > chars * 1.8) problems.push(`the passage has ${han} Chinese characters; aim for about ${chars}`);
	if (/[\u3400-\u9fff]/.test(content.pinyin)) problems.push("pinyin must not contain hanzi");
	if (content.questions.length !== 3) problems.push("exactly three questions are required");
	for (const w of content.newWords) if (!content.hanzi.includes(w.h)) problems.push(`declared new word ${w.h} does not appear in the passage`);
	return problems;
}

/** Feedback for a story below target. Deterministic given the same text and known set. */
export function coverageFeedback(result: CoverageResult): string {
	const c = result.coverage;
	const parts = [`Measured coverage: ${c.knownPct}% known words and ${c.understoodPct}% known-or-declared (target ${Math.round(c.target * 100)}%); ${c.declaredCount} of ${c.declaredCap} allowed new words declared.`];
	if (c.unexplainedWords.length) parts.push(`Words outside the known list that are not declared: ${c.unexplainedWords.join(" ")}. Replace each with known words, or declare it in new_words if you are still under the cap.`);
	if (c.declaredCount > c.declaredCap) parts.push(`You declared ${c.declaredCount} new words; the cap is ${c.declaredCap}. Remove some.`);
	return parts.join(" ");
}

/** Worker `validateResult`. Pure given its inputs. Structural problems are always rejected; coverage below target
 * is rejected only on `attempt` 1, so the model gets exactly one correction turn and the measured result is then shown as is. */
export function validateStory(raw: unknown, v: StoryValidation, attempt: number): void {
	const content = normalizeStory(raw);
	const problems = storyProblems(content, v.chars);
	if (!hasHan(content.hanzi)) problems.push("the passage has no Chinese text");
	if (problems.length) throw new Error(problems.join("; "));
	if (attempt > 1) return;
	const measured = measureCoverage({ text: content.hanzi, known: v.known, newWords: content.newWords.map(w => w.h), names: content.names, inVocab: v.inVocab, segmenter: v.segmenter, assumedStarter: v.assumedStarter, chars: v.chars });
	if (!measured.coverage.met) throw new Error(coverageFeedback(measured));
}

// ---- comprehension check worker ---------------------------------------------------------------------

export const CHECK_INSTRUCTIONS = [
	"You check a Mandarin beginner's answers to reading-comprehension questions. The passage, the questions with reference answers, and the learner's answers are in the prompt.",
	"For each question return correct (true when the learner's answer captures the main point of the reference answer, even in simple or imperfect English or pinyin; false when it is wrong, off-topic or empty) and feedback: one short sentence. If wrong, say what the passage actually says. Return exactly one verdict per question, in order, through submit_result.",
].join("\n");
export const CHECK_SCHEMA = {
	type: "object", additionalProperties: false, required: ["verdicts"],
	properties: { verdicts: { type: "array", minItems: 1, maxItems: 3, items: { type: "object", additionalProperties: false, required: ["correct", "feedback"], properties: { correct: { type: "boolean" }, feedback: { type: "string", minLength: 1, maxLength: 300 } } } } },
} as unknown as TSchema;

export function checkPrompt(content: StoryContent, answers: string[]): string {
	return [`Passage: ${content.hanzi}`, `Translation: ${content.english}`, ...content.questions.map((q, i) => `Q${i + 1}: ${q.q}\nReference answer: ${q.answer}\nLearner's answer: ${answers[i]?.trim() || "(no answer)"}`)].join("\n\n");
}
export function validateCheck(result: unknown, questionCount: number): void {
	const verdicts = result && typeof result === "object" && "verdicts" in result ? result.verdicts : undefined;
	if (!Array.isArray(verdicts) || verdicts.length !== questionCount) throw new Error(`Return exactly ${questionCount} verdicts, one per question, in order.`);
}

// ---- model-free passages (teaching tool) --------------------------------------------------------------

/** Hand-written frames; a frame is usable only when every word of the chosen fill is known. Slots are word lists. */
const PEOPLE = ["学生", "老师", "医生", "朋友", "同学"];
const PLACES = ["家", "学校", "商店", "饭馆", "医院", "北京", "中国", "美国"];
const PRON = ["我", "你", "他", "她"];
export const FRAMES: { id: string; parts: (string | readonly string[])[] }[] = [
	{ id: "is-person", parts: [PRON, "是", PEOPLE, "。"] },
	{ id: "is-person-q", parts: ["你", "是", PEOPLE, "吗", "？"] },
	{ id: "am-not-person", parts: ["我", "不", "是", PEOPLE, "。"] },
	{ id: "at-place", parts: [PRON, "在", PLACES, "。"] },
	{ id: "where-q", parts: [PRON, "在", "哪儿", "？"] },
	{ id: "want-go", parts: ["我", "想", "去", PLACES, "。"] },
	{ id: "go-where-q", parts: ["你", "去", "哪儿", "？"] },
	{ id: "this-is", parts: ["这", "是", "我", "的", ["朋友", "老师", "学校", "家", "同学"], "。"] },
	{ id: "family-is", parts: [["他", "她", "我"], "的", ["爸爸", "妈妈", "朋友"], "是", ["老师", "医生", "学生"], "。"] },
	{ id: "hello", parts: ["你", "好", "！"] },
];

/** Small deterministic PRNG so a seed gives a reproducible passage. */
export function seeded(seed: number): () => number {
	let s = (seed >>> 0) || 1;
	return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
}

/** Sentences built from frames using only known words. Duplicates are skipped. */
export function frameSentences(known: ReadonlySet<string>, count: number, seed: number): string[] {
	const rand = seeded(seed);
	const out: string[] = [];
	const frames = FRAMES.map(f => ({ f, order: rand() })).sort((a, b) => a.order - b.order).map(x => x.f);
	for (let round = 0; round < 3 && out.length < count; round++) {
		for (const frame of frames) {
			if (out.length >= count) break;
			let ok = true;
			const words: string[] = [];
			for (const part of frame.parts) {
				if (typeof part === "string") { if (!/^[。？！]$/.test(part) && !known.has(part)) { ok = false; break; } words.push(part); }
				else {
					const options = part.filter(w => known.has(w));
					if (!options.length) { ok = false; break; }
					words.push(options[Math.floor(rand() * options.length)]!);
				}
			}
			const sentence = words.join("");
			if (ok && !out.includes(sentence)) out.push(sentence);
		}
	}
	return out;
}
