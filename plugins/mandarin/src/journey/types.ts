/** Journey content model: situation chains for real-life Mandarin. Pure data, JSON-serialisable, `source: "seed"`.
 * A Step is a live situation: someone says something, the learner chooses what to say, and a weighted set of
 * replies decides where the scene goes next (including failure and repair branches). */

export type Register = "casual" | "polite" | "neutral";

/** One utterance: hanzi, tone-marked pinyin (citation tones, spaces between words are optional) and an English gloss. */
export interface Line { h: string; p: string; g: string }

export type AvoidKind = "wrong-register" | "rude" | "measure-word" | "tone" | "word-choice" | "grammar" | "literal" | "off-topic";

export interface Option {
	/** Unique within its step. */
	id: string;
	say: Line;
	register: Register;
	/** Why you would pick this one. */
	why: string;
	/** A key grammar point worth a short note. */
	grammar?: { title: string; note: string };
	/** Parts of the line the learner is meant to swap in (a number, place, country, name). Challenge matching lets
	 * any value in that slot stand in, so "I'm staying ten days" matches an option written with five. */
	swap?: SwapField[];
	/** Replies for this option only; defaults to the step's `hear`. */
	hear?: Reply[];
}
export type SwapField = "number" | "place" | "country" | "name";

export interface Avoid {
	id: string;
	/** What a learner might say (kept as a line so it can be heard and segmented). */
	say: Line;
	kind: AvoidKind;
	why: string;
	/** What happens if you say it anyway (shown in Explore, applied as a stumble in Challenge). */
	heard?: string;
	/** The option that says what you meant. */
	instead?: string;
}

export type ReplyKind = "expected" | "fast" | "followup" | "confused" | "surprise";

export interface Ending {
	title: string;
	/** What happened and what you can take from it. */
	text: string;
	outcome: "great" | "ok" | "setback";
	/** Where the story goes next (another chain), shown as a suggestion. */
	nextChain?: string;
}

export interface Reply {
	id: string;
	weight: number;
	/** Per-option weight overrides (0 = never for that option). */
	weightFor?: Record<string, number>;
	kind: ReplyKind;
	/** What you hear; becomes the next step's spoken line. */
	say: Line;
	/** A slower, clearer version (for fast speech and for confusion). Defaults to `say`. */
	slow?: Line;
	/** Spoken noticeably fast. */
	fast?: boolean;
	/** What this tells you / how to cope. */
	note?: string;
	/** Exactly one of: next step id, ending, or retry (same step again). */
	next?: string;
	end?: Ending;
	retry?: boolean;
}

export interface Step {
	id: string;
	/** Place within the chain (leg), used to group the fog map. */
	leg: string;
	title: string;
	/** English description of the situation. */
	scene: string;
	who: string;
	/** The default line you hear on arrival; the reply that sent you here takes precedence. */
	say: Line;
	options: Option[];
	avoid: Avoid[];
	hear: Reply[];
}

export interface Chain {
	id: string;
	title: string;
	blurb: string;
	/** 1 = nearly all HSK 1 words ... 4 = introduces a lot of new vocabulary. */
	level: 1 | 2 | 3 | 4;
	/** The chain that is the natural lead-in to this one (undefined for the first). */
	after?: string;
	start: string;
	legs: string[];
	steps: Step[];
}

/** Word list entry beyond the starter set. `p` may offer alternatives separated by "|" (polyphones, 一/不 sandhi, neutral-tone variants). */
export interface LexEntry { p: string; g: string; lvl: 1 | 2 | 3 | 4 }

export const LEXICON_SOURCE = "seed" as const;

// ---- runtime views -------------------------------------------------------------------------

export interface Token { t: string; han: boolean; p?: string; g?: string; new?: boolean }
export type PinyinMode = "show" | "tap" | "hide";
export interface LineView extends Line { tokens: Token[]; pinyinMode?: PinyinMode }

export type Grade = "easy" | "reach" | "stretch";
export interface OptionView { id: string; say: LineView; register: Register; why: string; grammar?: Option["grammar"]; grade: Grade; unknown: string[]; chosen: number; pinyinMode?: PinyinMode; swap?: SwapField[] }
export interface AvoidView { id: string; say: LineView; kind: AvoidKind; why: string; heard?: string; instead?: string }
export interface ReplyView { id: string; kind: ReplyKind; pct: number; say: LineView; slow?: LineView; fast: boolean; note?: string; leadsTo: string; ends: boolean; ending?: Ending; pinyinMode?: PinyinMode }

export type Mode = "explore" | "challenge";
export type How = "pick" | "say" | "type" | "challenge";

export interface PathEntry {
	step: string;
	/** The reply that brought you here (absent for the first step). */
	heard?: { reply: string; from: string };
	/** Filled in when you answered. */
	choice?: { option?: string; text?: string; how: How; score?: number };
	/** The reply you went on with. */
	went?: string;
}

export interface Pending {
	option?: string; text?: string; how: How; sampled: string; avoid?: string; score?: number; verdict?: "matched" | "close" | "none";
	/** 0..1 intelligibility from Say it; sets how likely the confused reply is. */
	intelligibility?: number;
	tonesPass?: boolean;
	soundsPass?: boolean;
}

export interface RunState {
	chain: string;
	mode: Mode;
	path: PathEntry[];
	pending?: Pending;
	ending?: { reply: string; step: string; ending: Ending };
	startedAt: string;
	updatedAt: string;
}

export interface JourneyState {
	/** Steps you have stood in. */
	steps: Record<string, { visits: number; first: string; last: string }>;
	/** Steps you know exist because a reply you heard pointed at them. */
	glimpsed: Record<string, true>;
	/** step → option → times chosen. */
	chosen: Record<string, Record<string, number>>;
	/** step → reply ids you have heard. */
	heard: Record<string, Record<string, number>>;
	/** `${step}/${reply}` of endings you reached. */
	endings: Record<string, { count: number; last: string }>;
	chains: Record<string, { started: string; completed: number; last: string }>;
	run: RunState | null;
	/** Words met (heard or read) and used (said), by hanzi. Never an FSRS signal. */
	exposure: Record<string, { seen: number; used: number; last: string }>;
	challenge: { attempts: number; matched: number; stumbled: number };
	mined: Record<string, string>;
	/** Chains whose 8–12 chunk pre-teach has been completed. */
	preteach: Record<string, { at: string; chunks: string[] }>;
}

// ---- views (built on the backend, rendered by the UI) ------------------------------------------

export type StepStatus = "visited" | "glimpsed" | "hidden";

export interface ChainStepInfo { id: string; title: string; status: StepStatus; visits: number }
export interface ChainLegInfo { name: string; steps: ChainStepInfo[] }
export interface ChainInfo {
	id: string;
	title: string;
	blurb: string;
	level: Chain["level"];
	after?: string;
	legs: ChainLegInfo[];
	total: number;
	visited: number;
	started: boolean;
	completed: number;
	endings: number;
	next: boolean;
	/** Locked until the lead-in chain is finished or the pre-teach is done. */
	locked?: boolean;
	preteach?: { done: boolean; size: number; chunks: string[] };
	/** ISO time of the last visit to this chain, when started. */
	last?: string;
}

export interface PendingView {
	option?: OptionView;
	text?: string;
	how: How;
	score?: number;
	intelligibility?: number;
	tonesPass?: boolean;
	soundsPass?: boolean;
	/** close / none come from Challenge mode; matched is a normal choice. */
	verdict?: "matched" | "close" | "none";
	avoid?: AvoidView;
	replies: ReplyView[];
	replyIds: string[];
	sampled: string;
}

export interface HistoryEntry {
	step: string;
	title: string;
	leg: string;
	choice?: { option?: string; text?: string; how: How; score?: number };
	heard?: string;
}

export interface RunView {
	chain: ChainInfo;
	mode: Mode;
	step: StepView;
	pending?: PendingView;
	ending?: { step: string; title: string; text: string; outcome: Ending["outcome"]; nextChain?: string };
	path: HistoryEntry[];
}

export interface ChainSummary {
	uniqueWords: number;
	seen: number;
	used: number;
}

export interface StepView {
	id: string;
	chain: string;
	leg: string;
	title: string;
	scene: string;
	who: string;
	say: LineView;
	options: OptionView[];
	avoid: AvoidView[];
}

export interface JourneyView {
	chains: ChainInfo[];
	/** Always-available repair lines (ask again, slower, I don't understand). */
	lifelines: { id: string; say: Line; why: string }[];
	exposure: ChainSummary;
	challenge: { attempts: number; matched: number; stumbled: number };
	mined: number;
	run?: RunView;
}

export interface ChallengeCheck {
	option?: { id: string; score: number; tonesMissing?: boolean; toneErrors?: number };
	others: { id: string; score: number }[];
	avoid?: { id: string; score: number };
	/** Candidate lines shown after a near miss, with their option views. */
	choices?: OptionView[];
	verdict: "matched" | "close" | "none";
}


export function emptyJourney(): JourneyState {
	return { steps: {}, glimpsed: {}, chosen: {}, heard: {}, endings: {}, chains: {}, run: null, exposure: {}, challenge: { attempts: 0, matched: 0, stumbled: 0 }, mined: {}, preteach: {} };
}
