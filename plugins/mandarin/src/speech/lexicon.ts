/** Dictionary access for pronunciation scoring: hanzi → tone-marked pinyin, and traditional → simplified.
 * CC-CEDICT is used when the user has downloaded it; the bundled starter set is always a fallback. */
import starterData from "../data/starter.json" with { type: "json" };
import { numberedToMarked, splitPinyin } from "../pinyin.ts";
import { BUILTIN_CHAR_MAP, BUILTIN_WORD_MAP, normalizeHanzi, type NormalizeSources } from "./hanzi.ts";

export interface CedictEntryLike {
	traditional: string;
	simplified: string;
	pinyin: string;
	numbered: string;
}

interface StarterShape { words: { h: string; p: string }[] }
const starter = starterData as unknown as StarterShape;

export interface RecognizedSyllable {
	/** The hanzi this syllable belongs to (a word may span several syllables). */
	chars: string;
	/** Tone-marked pinyin, or "" when the character has no known reading. */
	pinyin: string;
	known: boolean;
}

export type Syllabifier = (hanzi: string) => RecognizedSyllable[];

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function toMarkedSyllables(numbered: string): string[] {
	return numbered
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map(token => numberedToMarked(token))
		.flatMap(token => splitPinyin(token));
}

export class SpeechLexicon {
	readonly words = new Map<string, string[]>();
	readonly chars = new Map<string, string[]>();
	readonly t2sWords = new Map<string, string>();
	readonly t2sChars = new Map<string, string>();
	private maxWordLength = 1;

	constructor() {
		// The starter set is always available and needs no download.
		for (const word of starter.words) {
			if (!word.h || !word.p) continue;
			this.addWord(word.h, splitPinyin(word.p));
		}
		// Derive character readings from the starter words when the splits line up.
		for (const word of starter.words) {
			const chars = [...word.h];
			const syllables = splitPinyin(word.p);
			if (chars.length === syllables.length && chars.length > 1) {
				chars.forEach((ch, i) => { if (!this.chars.has(ch)) this.chars.set(ch, [syllables[i]!]); });
			}
		}
	}

	private addWord(word: string, syllables: string[]): void {
		if (!word || !syllables.length) return;
		const length = [...word].length;
		if (length > 8) return;
		if (!this.words.has(word)) this.words.set(word, syllables);
		this.maxWordLength = Math.max(this.maxWordLength, length);
	}

	static from(cedict: readonly CedictEntryLike[] | null | undefined): SpeechLexicon {
		const lexicon = new SpeechLexicon();
		for (const entry of cedict ?? []) {
			if (!entry.simplified || !entry.numbered) continue;
			const syllables = toMarkedSyllables(entry.numbered);
			if (!syllables.length) continue;
			if (syllables.length === [...entry.simplified].length) lexicon.addWord(entry.simplified, syllables);
			if ([...entry.simplified].length === 1 && !lexicon.chars.has(entry.simplified)) lexicon.chars.set(entry.simplified, [syllables[0]!]);
			if (entry.traditional !== entry.simplified) {
				if ([...entry.simplified].length === 1 && [...entry.traditional].length === 1) lexicon.t2sChars.set(entry.traditional, entry.simplified);
				else lexicon.t2sWords.set(entry.traditional, entry.simplified);
			}
		}
		return lexicon;
	}

	get sources(): NormalizeSources {
		return {
			words: this.t2sWords.size ? new Map([...BUILTIN_WORD_MAP, ...this.t2sWords]) : BUILTIN_WORD_MAP,
			chars: this.t2sChars.size ? new Map([...BUILTIN_CHAR_MAP, ...this.t2sChars]) : BUILTIN_CHAR_MAP,
		};
	}

	normalize(text: string): string { return normalizeHanzi(text, this.sources); }

	/** Look up a whole word first, then its characters. */
	readings(hanzi: string): string[] | null {
		const whole = this.words.get(hanzi);
		if (whole) return whole;
		const chars = [...hanzi];
		if (chars.length === 1) return this.chars.get(hanzi) ?? null;
		const out: string[] = [];
		for (const ch of chars) {
			const reading = this.chars.get(ch);
			if (!reading) return null;
			out.push(reading[0]!);
		}
		return out;
	}

	/** Max-match segmentation into syllables. Unknown runs are emitted as unknown syllables so the
	 * scorer can still align around them and the UI can show what the recognizer thought it heard. */
	syllabify(hanzi: string): RecognizedSyllable[] {
		const out: RecognizedSyllable[] = [];
		const chars = [...hanzi];
		for (let i = 0; i < chars.length;) {
			if (!CJK.test(chars[i]!)) { i++; continue; }
			let taken = 0, syllables: string[] | null = null;
			for (let length = Math.min(this.maxWordLength, chars.length - i); length >= 1; length--) {
				const candidate = chars.slice(i, i + length).join("");
				if (![...candidate].every(ch => CJK.test(ch))) continue;
				const found = this.words.get(candidate) ?? (length === 1 ? this.chars.get(candidate) : null);
				if (found && found.length) { taken = length; syllables = found; break; }
			}
			if (!syllables) {
				const ch = chars[i]!;
				out.push({ chars: ch, pinyin: "", known: false });
				i++;
				continue;
			}
			const word = chars.slice(i, i + taken).join("");
			if (syllables.length === taken) {
				for (let k = 0; k < taken; k++) out.push({ chars: chars[i + k]!, pinyin: syllables[k]!, known: true });
			} else {
				// Pinyin and characters do not line up (erhua, abbreviations): show the word on every syllable.
				for (const syllable of syllables) out.push({ chars: word, pinyin: syllable, known: true });
			}
			i += taken;
		}
		return out;
	}

	/** Every CJK character in `text`, in order. */
	static hanziChars(text: string): string[] { return [...text].filter(ch => CJK.test(ch)); }
}
