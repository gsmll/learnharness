/** Pure parts of the conversation simulator: NPC instructions, structured-reply parsing, turn extraction,
 * tokenising, and the debrief contract. No host or model access, so everything here is unit-testable. */
import type { TSchema } from "typebox";
import type { Debrief, NpcTurn, NpcWord, Scenario } from "./types.ts";

export const NPC_TOOL_NAME = "npc_say";
export const BEGIN_MARKER = "[[begin]]";
export const MAX_KNOWN_WORDS_IN_PROMPT = 900;

const HAN = /\p{Script=Han}/u;
export const hasHan = (s: string): boolean => HAN.test(s);

export function npcInstructions(scenario: Scenario, known: string[], supplemented: boolean): string {
	const list = known.slice(0, MAX_KNOWN_WORDS_IN_PROMPT).join(" ");
	return [
		`You are role-playing ${scenario.npc}. Scene: ${scenario.setting} The learner's goal in this scene: ${scenario.goal}`,
		"The learner is a beginner studying simplified Mandarin. You are their conversation partner, not a teacher: stay in character.",
		"",
		`KNOWN WORDS (the learner can understand these; use them freely): ${list}`,
		supplemented ? "(The learner has barely started, so this list is a starter set. Keep sentences very short.)" : "",
		"Digits, punctuation, and names of people or places that the scene needs are also fine.",
		"",
		"VOCABULARY BUDGET: at most about 2% of the words you say may fall outside the known list. In practice: no more than one new word every two or three turns, only when the scene truly needs it and its meaning is clear from context. Declare every such word in new_words. Never use any other unknown word, and never reach for a synonym outside the list; rephrase with known words instead.",
		"",
		"STYLE: natural spoken Mandarin for this scene, as a native would say it (not textbook phrasing, no unnatural over-politeness). One or two short sentences per turn, then stop so the learner can answer. Often end with a simple question. Do not simplify by dropping grammar; simplify only through word choice. If the learner is stuck, rephrase in simpler known words instead of switching to English.",
		"If the learner's message is English or off-topic, stay in character and steer back in simple Chinese.",
		"If the learner makes a mistake that would confuse a real listener, react the way a native would (a puzzled look, a clarifying question, repeating) rather than correcting them. A separate debrief handles corrections afterwards.",
		"If a message contains [note: ...], that is the learner's own reasoning in English about a word choice. Do not answer it directly unless it shows a misconception; you may then address it naturally in the scene.",
		"",
		`OUTPUT FORMAT: every turn, call the ${NPC_TOOL_NAME} tool exactly once and write nothing else. Fields: hanzi (simplified characters and Chinese punctuation only), pinyin (tone-marked, syllables separated by spaces, matching hanzi exactly), english (a natural gloss of what you said), new_words (array of {h, p, g} for each word outside the known list, otherwise an empty array).`,
		`The first learner message is ${BEGIN_MARKER}: open the scene with a short in-character greeting or line.`,
	].filter(line => line !== "").join("\n");
}

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function normalizeNpcTurn(raw: unknown): NpcTurn | null {
	if (!raw || typeof raw !== "object") return null;
	const r = raw as Record<string, unknown>;
	const hanzi = str(r.hanzi, 400);
	if (!hanzi || !hasHan(hanzi)) return null;
	const words: NpcWord[] = Array.isArray(r.new_words ?? r.newWords) ? ((r.new_words ?? r.newWords) as unknown[]).slice(0, 8).flatMap(w => {
		if (!w || typeof w !== "object") return [];
		const o = w as Record<string, unknown>;
		const h = str(o.h ?? o.hanzi, 20);
		return h && hasHan(h) ? [{ h, p: str(o.p ?? o.pinyin, 60), ...(str(o.g ?? o.gloss ?? o.english, 120) ? { g: str(o.g ?? o.gloss ?? o.english, 120) } : {}) }] : [];
	}) : [];
	return { hanzi, pinyin: str(r.pinyin, 600), english: str(r.english, 600), newWords: words };
}

/** Strict-format fallbacks for models that answer in text instead of calling the tool:
 * a JSON object (optionally fenced), or HANZI:/PINYIN:/ENGLISH:/NEW: lines. */
export function parseNpcText(text: string): NpcTurn | null {
	const json = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? /\{[\s\S]*\}/.exec(text)?.[0];
	if (json) { try { const turn = normalizeNpcTurn(JSON.parse(json)); if (turn) return turn; } catch { /* fall through */ } }
	const field = (name: string) => new RegExp(`^\\s*\\**${name}\\**\\s*[:：]\\**\\s*(.+)$`, "im").exec(text)?.[1]?.trim();
	const hanzi = field("hanzi") ?? field("chinese");
	if (hanzi && hasHan(hanzi)) {
		const newLine = field("new(?:[_ ]words)?");
		const newWords: NpcWord[] = newLine && !/^(none|n\/a|-|—|\[\])$/i.test(newLine)
			? newLine.split(/[;；]/).flatMap(part => { const m = /([\p{Script=Han}]+)\s*[(（]?\s*([^)）=:：—-]*)[)）]?\s*[=:：—-]?\s*(.*)/u.exec(part.trim()); return m ? [{ h: m[1]!, p: m[2]!.trim(), g: m[3]!.trim() || undefined }] : []; })
			: [];
		return { hanzi, pinyin: field("pinyin") ?? "", english: field("english") ?? "", newWords };
	}
	const loose = text.split("\n").map(l => l.trim()).find(l => hasHan(l));
	return loose ? { hanzi: loose, pinyin: "", english: "", newWords: [] } : null;
}

interface ContentPart { type?: string; text?: string; name?: string; arguments?: unknown; input?: unknown }
interface MessageLike { role: string; content?: unknown }

function textOf(content: unknown): string {
	if (typeof content === "string") return content;
	return Array.isArray(content) ? (content as ContentPart[]).filter(p => p.type === "text").map(p => p.text ?? "").join("\n") : "";
}

/** Extract the NPC turn from one assistant message (tool call first, then text fallbacks). */
export function npcTurnOf(message: MessageLike): NpcTurn | null {
	if (message.role !== "assistant") return null;
	const parts = Array.isArray(message.content) ? (message.content as ContentPart[]) : [];
	for (const part of parts) {
		if (part.type === "toolCall" && part.name === NPC_TOOL_NAME) {
			const turn = normalizeNpcTurn(part.arguments ?? part.input);
			if (turn) return turn;
		}
	}
	const text = textOf(message.content);
	return text ? parseNpcText(text) : null;
}

export type ChatTurn =
	| ({ who: "npc"; index: number } & NpcTurn)
	| { who: "you"; index: number; text: string; why?: string };

/** `text [note: why]` ↔ separate fields. */
export function withNote(text: string, why?: string): string { return why?.trim() ? `${text.trim()}\n[note: ${why.trim().slice(0, 400)}]` : text.trim(); }
export function splitNote(text: string): { text: string; why?: string } {
	const m = /^([\s\S]*?)\s*\[note:\s*([\s\S]*?)\]\s*$/.exec(text);
	return m ? { text: m[1]!.trim(), why: m[2]!.trim() } : { text: text.trim() };
}

/** Convert an agent transcript to display turns, hiding the scene-opening trigger. */
export function chatTurns(messages: MessageLike[]): ChatTurn[] {
	const turns: ChatTurn[] = [];
	for (const message of messages) {
		if (message.role === "user") {
			const raw = textOf(message.content);
			if (!raw || raw.trim() === BEGIN_MARKER) continue;
			turns.push({ who: "you", index: turns.length, ...splitNote(raw) });
		} else if (message.role === "assistant") {
			const turn = npcTurnOf(message);
			if (turn) turns.push({ who: "npc", index: turns.length, ...turn });
		}
	}
	return turns;
}

export function transcriptText(turns: ChatTurn[], gist: Record<number, string> = {}): string {
	return turns.map(t => t.who === "npc"
		? `NPC [${t.index}]: ${t.hanzi} (${t.pinyin}) = ${t.english}${gist[t.index] ? `\n  (learner's guess at the gist: ${gist[t.index]})` : ""}`
		: `LEARNER [${t.index}]: ${t.text}${t.why ? `\n  (learner's note: ${t.why})` : ""}`).join("\n");
}

// ---- tokenising ---------------------------------------------------------------------------------

export interface Token { text: string; han: boolean }
/** Greedy longest-match segmentation against a vocabulary predicate; unmatched Han characters become single tokens. */
export function tokenize(text: string, inVocab: (word: string) => boolean, maxLength = 6): Token[] {
	const chars = [...text];
	const out: Token[] = [];
	let i = 0;
	while (i < chars.length) {
		const ch = chars[i]!;
		if (!hasHan(ch)) {
			let j = i + 1;
			while (j < chars.length && !hasHan(chars[j]!)) j++;
			out.push({ text: chars.slice(i, j).join(""), han: false });
			i = j;
			continue;
		}
		let length = 1;
		for (let n = Math.min(maxLength, chars.length - i); n > 1; n--) {
			const candidate = chars.slice(i, i + n).join("");
			if ([...candidate].every(hasHan) && inVocab(candidate)) { length = n; break; }
		}
		out.push({ text: chars.slice(i, i + length).join(""), han: true });
		i += length;
	}
	return out;
}

export type TokenStatus = "known" | "new" | "unknown" | "other";
export interface StatusToken extends Token { status: TokenStatus }

/** Classify tokens against the learner's words: known, declared-new by the model, or unexpected. */
export function classifyTokens(tokens: Token[], known: Set<string>, declaredNew: string[]): { tokens: StatusToken[]; unexpected: string[]; han: number } {
	const declared = new Set(declaredNew);
	const unexpected: string[] = [];
	let han = 0;
	const classified = tokens.map<StatusToken>(t => {
		if (!t.han) return { ...t, status: "other" };
		han++;
		if (declared.has(t.text)) return { ...t, status: "new" };
		if (known.has(t.text) || [...t.text].every(c => known.has(c))) return { ...t, status: "known" };
		unexpected.push(t.text);
		return { ...t, status: "unknown" };
	});
	return { tokens: classified, unexpected, han };
}

// ---- debrief ---------------------------------------------------------------------------------

export const DEBRIEF_WORKER_ID = "mandarin-debrief";

const strProp = { type: "string", minLength: 1 };
const debriefSchema = {
	type: "object", additionalProperties: false, required: ["summary", "errors", "register", "mined"],
	properties: {
		summary: { type: "string", minLength: 1, description: "Two or three sentences of encouragement-free, specific feedback." },
		errors: { type: "array", maxItems: 12, items: { type: "object", additionalProperties: false, required: ["learner", "correction", "explanation"], properties: { learner: strProp, correction: strProp, explanation: strProp } } },
		register: { type: "array", maxItems: 8, items: { type: "object", additionalProperties: false, required: ["phrase", "note", "register"], properties: { phrase: strProp, note: strProp, register: { type: "string", enum: ["textbook", "natural", "both"] } } } },
		mined: { type: "array", maxItems: 8, items: { type: "object", additionalProperties: false, required: ["hanzi", "pinyin", "english", "reason"], properties: { hanzi: strProp, pinyin: strProp, english: strProp, reason: strProp } } },
		gist: { type: "array", maxItems: 40, items: { type: "object", additionalProperties: false, required: ["turn", "verdict", "note"], properties: { turn: { type: "integer", minimum: 0 }, verdict: { type: "string", enum: ["correct", "partial", "wrong"] }, note: { type: "string", maxLength: 240 } } } },
	},
} as const;
/** Plain JSON Schema: the host validates it, so no typebox runtime is bundled. */
export const DEBRIEF_SCHEMA = debriefSchema as unknown as TSchema;

export const DEBRIEF_INSTRUCTIONS = [
	"You are an experienced Mandarin teacher debriefing a complete beginner (simplified script) after a role-play conversation. The transcript is in the task input and prompt.",
	"Return one result through submit_result with: summary, errors, register, mined.",
	"errors: only the learner's actual mistakes (grammar, word choice, measure words, aspect particles 了/过/着, word order, tones if visible in pinyin). Quote the learner's text, give the corrected sentence, and explain the rule in one or two plain English sentences. If the learner wrote no Chinese or made no mistakes, return an empty array; never invent errors.",
	"gist: judge every learner guess at an NPC line's meaning (the transcript marks them 'learner's guess at the gist'). verdict correct = the main point, partial = got some of it, wrong = missed the meaning. note is one short sentence on what was missed, or empty when correct. If there were no guesses, return an empty array.",
	"register: note where the learner's phrasing is textbook-correct but stiff versus what a native would naturally say in this scene (and the reverse: slang that is too casual). Give the natural alternative in the note. Mark each textbook / natural / both.",
	"mined: three to six sentences worth adding to a spaced-repetition deck: short, useful, within a beginner's reach, taken from the NPC's lines or corrected versions of the learner's lines. Give simplified hanzi, tone-marked pinyin with spaces between syllables, a natural English translation, and a reason in a few words.",
	"Be accurate and concise. Pinyin must match the hanzi and use tone marks. Do not praise generically.",
].join("\n");

export interface DebriefGist { turn: number; verdict: "correct" | "partial" | "wrong"; note: string }
export interface DebriefWithGist extends Debrief { gist?: DebriefGist[] }

export function validateDebrief(result: unknown): void {
	const r = result as DebriefWithGist;
	const problems: string[] = [];
	for (const m of r.mined ?? []) {
		if (!hasHan(m.hanzi)) problems.push(`mined sentence "${m.hanzi}" has no Chinese characters`);
		if (/[\u4e00-\u9fff]/.test(m.pinyin)) problems.push(`pinyin for "${m.hanzi}" contains hanzi`);
	}
	for (const e of r.errors ?? []) if (e.learner.trim() === e.correction.trim()) problems.push(`error "${e.learner}" has an identical correction`);
	for (const g of r.gist ?? []) if (!Number.isInteger(g.turn) || g.turn < 0) problems.push(`gist verdict has an invalid turn ${String(g.turn)}`);
	if (problems.length) throw new Error(problems.join("; "));
}

export function debriefPrompt(scenario: Scenario, turns: ChatTurn[], gist: Record<number, string>): string {
	return `Scene: ${scenario.title} — ${scenario.setting} (learner goal: ${scenario.goal})\n\nTranscript:\n${transcriptText(turns, gist)}\n\nDebrief this conversation.`;
}
