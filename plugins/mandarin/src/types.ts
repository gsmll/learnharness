/** Data model shared by backend and frontend. JSON-serialisable only. */
import type { JourneyState } from "./journey/types.ts";
import type { PitchRange } from "./pitch.ts";

export const SCHEMA_VERSION = 1 as const;

export type Channel = "recognize" | "read" | "hear" | "say" | "write";
export const CHANNELS: readonly Channel[] = ["recognize", "read", "hear", "say", "write"];
export type ItemKind = "syllable" | "component" | "character" | "word" | "grammar" | "sentence";
export const ITEM_KINDS: readonly ItemKind[] = ["syllable", "component", "character", "word", "grammar", "sentence"];
export type ItemSource = "seed" | "hsk" | "teacher" | "conversation" | "reader" | "user";

export interface Example { h: string; p: string; g: string }

export interface Item {
	/** `${kind}:${key}`; stable across sessions and datasets. */
	id: string;
	kind: ItemKind;
	/** Surface form: word/character/sentence/component. Absent for syllables and grammar. */
	hanzi?: string;
	/** Tone-marked pinyin of the surface form. */
	pinyin?: string;
	gloss: string;
	/** Teaching note (grammar explanation, etymology, usage). Seed notes are unverified. */
	note?: string;
	/** Grammar pattern template, e.g. "A + 是 + B". */
	pattern?: string;
	examples?: Example[];
	pos?: string;
	/** HSK 3.0 band, when known. */
	level?: number;
	/** Teaching order for unintroduced items (lower first). */
	rank?: number;
	source: ItemSource;
	/** Set when cards were created. Items without it are "new". */
	introducedAt?: string;
	createdAt: string;
}

/** ts-fsrs Card with dates as ISO strings. */
export interface StoredFsrs {
	due: string;
	stability: number;
	difficulty: number;
	scheduled_days: number;
	learning_steps: number;
	reps: number;
	lapses: number;
	/** 0 New, 1 Learning, 2 Review, 3 Relearning. */
	state: 0 | 1 | 2 | 3;
	last_review?: string;
}

export interface CardRecord {
	itemId: string;
	channel: Channel;
	fsrs: StoredFsrs;
	createdAt: string;
}
export const cardKey = (itemId: string, channel: Channel) => `${itemId}|${channel}`;

export type PinyinDisplay = "show" | "hide" | "tap";

export interface Settings {
	voice: string;
	/** `say -r` words per minute. */
	rate: number;
	dailyNewLimit: number;
	pinyinDisplay: PinyinDisplay;
	/** Max due reviews per Today session. */
	maxReviews: number;
	calibration?: PitchRange;
	/** Autoplay NPC audio in Converse. */
	autoPlay: boolean;
}

export const DEFAULT_SETTINGS: Settings = { voice: "Tingting", rate: 150, dailyNewLimit: 5, pinyinDisplay: "show", maxReviews: 60, autoPlay: true };

export const VOICES = ["Tingting", "Eddy", "Flo", "Reed", "Shelley", "Sandy"] as const;

export type Rating = 1 | 2 | 3 | 4; // Again Hard Good Easy

export interface ReviewLogEntry {
	at: string;
	itemId: string;
	channel: Channel;
	rating: Rating;
	/** Optional score from an automatic check (pitch score, stroke mistakes). */
	detail?: Record<string, number | string>;
}

export type Mastery = "new" | "learning" | "known" | "mature";

/** Item summary for lists and agent tools. */
export interface ItemSummary {
	id: string;
	kind: ItemKind;
	hanzi?: string;
	pinyin?: string;
	gloss: string;
	level?: number;
	mastery: Mastery;
	/** Mean retrievability over reviewed cards, 0..1. */
	retrievability?: number;
	dueCount: number;
	source: ItemSource;
}

export type QueueEntry =
	| { type: "intro"; itemId: string }
	| { type: "card"; itemId: string; channel: Channel; due: string; isNew: boolean };

export interface TodayCounts { due: number; newToday: number; newLimit: number; newAvailable: number; introduced: number; totalItems: number }

// ---- conversations -------------------------------------------------------------------

export interface Scenario { id: string; title: string; setting: string; npc: string; goal: string }

export interface NpcWord { h: string; p: string; g?: string }
export interface NpcTurn {
	hanzi: string;
	pinyin: string;
	english: string;
	newWords: NpcWord[];
}

export interface LearnerTurn { text: string; why?: string; at: string }

export interface ConversationMeta {
	/** Agent conversation id (ctx.agents). */
	agentId: string;
	definitionId: string;
	scenario: Scenario;
	model: { provider: string; id: string; thinkingLevel?: string };
	createdAt: string;
	endedAt?: string;
	/** Learner-side notes by user-turn index. */
	learnerWhy: Record<number, string>;
	gist: Record<number, string>;
	debrief?: { taskId: string; requestId: string; status: "running" | "succeeded" | "failed"; error?: string; result?: Debrief };
	/** Hash of the known-word list given to the NPC, for transparency. */
	knownWordCount: number;
}

export interface DebriefError { learner: string; correction: string; explanation: string }
export interface DebriefNote { phrase: string; note: string; register: "textbook" | "natural" | "both" }
export interface MinedSentence { hanzi: string; pinyin: string; english: string; reason: string }
export interface Debrief { summary: string; errors: DebriefError[]; register: DebriefNote[]; mined: MinedSentence[] }

// ---- graded reader --------------------------------------------------------------------------

export type StoryLength = "short" | "medium" | "long";
export interface StoryQuestion { q: string; answer: string }
export interface StoryNewWord { h: string; p: string; g: string }
/** What the worker returned (validated by the host schema and `validateStory`). */
export interface StoryContent { title: string; hanzi: string; pinyin: string; english: string; summary: string; newWords: StoryNewWord[]; names: string[]; questions: StoryQuestion[] }
/** Deterministic measurement of a story against the learner's known words. Percentages are 0..100, one decimal. */
export interface Coverage {
	/** Han tokens in the story. */
	total: number;
	known: number;
	/** Tokens of words the story declared as new (taught, but not yet known). */
	declared: number;
	/** Proper names declared by the story (excluded from the percentages' denominator). */
	names: number;
	/** Tokens that are neither known, declared new, nor declared names. */
	unexplained: number;
	/** known / total. */
	knownPct: number;
	/** (known + declared) / total: how much of the text the learner is told or knows. This is what the 98% target applies to. */
	understoodPct: number;
	target: number;
	met: boolean;
	unexplainedWords: string[];
	/** Segmentation dictionary: full CC-CEDICT, or the starter/catalog words only. */
	segmenter: "cedict" | "starter";
	declaredCount: number;
	declaredCap: number;
	/** The learner had too few reviewed words, so the first starter words were assumed known. */
	assumedStarter: boolean;
}
export interface QuestionCheck { taskId: string; status: "running" | "succeeded" | "failed"; error?: string; answers: string[]; verdicts?: { correct: boolean; feedback: string }[] }
export interface Story {
	id: string;
	createdAt: string;
	topic: string;
	length: StoryLength;
	model: { provider: string; id: string; thinkingLevel?: string };
	task: { id: string; requestId: string };
	status: "running" | "ready" | "failed";
	error?: string;
	content?: StoryContent;
	coverage?: Coverage;
	/** Finished readings (each counted once toward exposure). */
	readCount: number;
	lastReadAt?: string;
	gist?: string;
	check?: QuestionCheck;
}

// ---- datasets -------------------------------------------------------------------------------

export type DatasetId = "mmh-dictionary" | "cedict" | "hsk3" | "hanzi-strokes";
export interface DatasetStatus {
	id: DatasetId;
	name: string;
	license: string;
	url: string;
	approxBytes: number;
	installed: boolean;
	installedAt?: string;
	bytes?: number;
	count?: number;
	state: "idle" | "downloading" | "error";
	error?: string;
}

export interface PersistedState {
	schema: typeof SCHEMA_VERSION;
	settings: Settings;
	items: Record<string, Item>;
	cards: Record<string, CardRecord>;
	/** Count of items introduced on `date` (local YYYY-MM-DD). */
	daily: { date: string; introduced: number };
	datasets: Partial<Record<DatasetId, { installedAt: string; bytes: number; count?: number }>>;
	conversations: ConversationMeta[];
	/** Graded-reader stories (newest last). */
	stories: Story[];
	/** Reading exposure per word (hanzi): counted once per finished reading of a story. Not an FSRS signal. */
	exposure: Record<string, { count: number; last: string }>;
	/** Known-agent definitions, re-registered at activation. */
	definitions: { id: string; scenario: Scenario; model: ConversationMeta["model"]; instructions: string }[];
	/** Situation-RPG progress: runs, exposure, endings and mined lines. */
	journey: JourneyState;
	updatedAt: string;
}
