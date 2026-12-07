/** Dictionary access for pronunciation scoring: hanzi → tone-marked pinyin, and traditional → simplified.
 * CC-CEDICT is used when the user has downloaded it; the bundled starter set is always a fallback. */
import starterData from "../data/starter.json" with { type: "json" };
import { EXTRA_READINGS, LEXICON } from "../journey/lexicon.ts";
import { isValidSyllable, numberedToMarked, splitPinyin, stripTone } from "../pinyin.ts";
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
	const tokens = numbered.trim().split(/\s+/).filter(Boolean);
	const marked: string[] = [];
	for (const token of tokens) {
		// CEDICT writes erhua as two tokens: na3 r5, dian3 r5. The r is a suffix, not a syllable.
		if (/^r[1-5]?$/i.test(token) && marked.length) { marked[marked.length - 1] += "r"; continue; }
		marked.push(numberedToMarked(token));
	}
	return marked.flatMap(token => splitPinyin(token)).filter(isValidSyllable);
}

/** Attach each character to the syllable it is pronounced in. Erhua is the only normal case with
 * fewer syllables than characters: 点儿 (2 chars) is one syllable diǎnr, 一点儿 is yī + diǎnr. */
function groupChars(chars: string[], syllables: string[]): string[] | null {
	if (syllables.length === chars.length) return chars;
	if (syllables.length === 1) return [chars.join("")];
	if (chars.length === syllables.length + 1 && chars[chars.length - 1] === "儿" && stripTone(syllables[syllables.length - 1]!).base.endsWith("r")) {
		return [...chars.slice(0, syllables.length - 1), chars.slice(syllables.length - 1).join("")];
	}
	return null;
}

export class SpeechLexicon {
	readonly words = new Map<string, string[]>();
	readonly chars = new Map<string, string[]>();
	/** Additional readings for a word or character (polyphones, sandhi variants). */
	readonly wordAlternates = new Map<string, string[][]>();
	readonly charAlternates = new Map<string, string[]>();
	readonly t2sWords = new Map<string, string>();
	readonly t2sChars = new Map<string, string>();
	private maxWordLength = 1;

	constructor() {
		// The starter set is always available and needs no download.
		for (const word of starter.words) {
			if (!word.h || !word.p) continue;
			this.addReading(word.h, splitPinyin(word.p));
		}
		// Journey's vocabulary is seed content shipped with the plugin: load it whether or not the
		// user has downloaded CC-CEDICT, so 给您, 便宜, 行 and 这儿 never depend on a download.
		for (const [word, entry] of Object.entries(LEXICON)) {
			for (const reading of entry.p.split("|")) this.addReading(word, splitPinyin(reading.trim()));
		}
		for (const [word, extra] of Object.entries(EXTRA_READINGS)) {
			for (const reading of extra.split("|")) this.addReading(word, splitPinyin(reading.trim()));
		}
		for (const [word, readings] of this.allWordReadings()) {
			const chars = [...word];
			for (const syllables of readings) {
				if (chars.length !== syllables.length) continue;
				chars.forEach((ch, index) => this.addCharReading(ch, syllables[index]!));
			}
		}
	}

	private addReading(word: string, syllables: string[]): void {
		if (!word || !syllables.length || !syllables.every(isValidSyllable)) return;
		if ([...word].length > 8) return;
		const primary = this.words.get(word);
		if (!primary) {
			this.words.set(word, syllables);
			this.maxWordLength = Math.max(this.maxWordLength, [...word].length);
			return;
		}
		if (primary.join(" ") === syllables.join(" ")) return;
		const alternates = this.wordAlternates.get(word) ?? [];
		if (!alternates.some(reading => reading.join(" ") === syllables.join(" "))) alternates.push(syllables);
		this.wordAlternates.set(word, alternates);
	}

	private addCharReading(ch: string, syllable: string): void {
		const primary = this.chars.get(ch);
		if (!primary) { this.chars.set(ch, [syllable]); return; }
		if (primary[0] === syllable) return;
		const alternates = this.charAlternates.get(ch) ?? [];
		if (!alternates.includes(syllable)) alternates.push(syllable);
		this.charAlternates.set(ch, alternates);
	}

	/** Every reading of a word or character, primary first. */
	allReadings(hanzi: string): string[][] {
		const whole = this.words.get(hanzi);
		if (whole) return [whole, ...(this.wordAlternates.get(hanzi) ?? [])];
		const chars = [...hanzi];
		if (chars.length === 1) {
			const primary = this.chars.get(hanzi);
			if (!primary) return [];
			return [primary, ...(this.charAlternates.get(hanzi) ?? []).map(reading => [reading])];
		}
		return [];
	}

	private *allWordReadings(): Generator<[string, string[][]]> {
		const seen = new Set<string>();
		for (const word of this.words.keys()) {
			if (seen.has(word)) continue;
			seen.add(word);
			yield [word, this.allReadings(word)];
		}
	}

	static from(cedict: readonly CedictEntryLike[] | null | undefined): SpeechLexicon {
		const lexicon = new SpeechLexicon();
		if (!cedict?.length) return lexicon;
		// A traditional character that is itself a simplified form elsewhere must never be rewritten:
		// CEDICT has an entry 么 幺 (Yao1), and a blind t2s map turns every 什么 into 什幺.
		const simplifiedSingles = new Set<string>();
		const simplifiedWords = new Set<string>();
		for (const entry of cedict) {
			if (!entry.simplified) continue;
			simplifiedWords.add(entry.simplified);
			if ([...entry.simplified].length === 1) simplifiedSingles.add(entry.simplified);
		}
		for (const entry of cedict) {
			if (!entry.simplified || !entry.numbered) continue;
			const syllables = toMarkedSyllables(entry.numbered);
			if (!syllables.length) continue;
			const chars = [...entry.simplified];
			if (syllables.length <= chars.length) lexicon.addReading(entry.simplified, syllables);
			if (chars.length === 1) lexicon.addCharReading(entry.simplified, syllables[0]!);
			if (entry.traditional === entry.simplified) continue;
			if ([...entry.traditional].length === 1 && chars.length === 1) {
				if (!simplifiedSingles.has(entry.traditional)) lexicon.t2sChars.set(entry.traditional, entry.simplified);
			} else if (!simplifiedWords.has(entry.traditional)) {
				lexicon.t2sWords.set(entry.traditional, entry.simplified);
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

	/** The primary reading (whole word first, then its characters). */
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
			const groups = groupChars(chars.slice(i, i + taken), syllables);
			if (groups) {
				groups.forEach((group, index) => out.push({ chars: group, pinyin: syllables![index]!, known: true }));
			} else {
				// Pinyin and characters do not line up in a way we understand (abbreviations): show the
				// word on every syllable rather than inventing a character boundary.
				for (const syllable of syllables) out.push({ chars: word, pinyin: syllable, known: true });
			}
			i += taken;
		}
		return out;
	}

	/** Every CJK character in `text`, in order. */
	static hanziChars(text: string): string[] { return [...text].filter(ch => CJK.test(ch)); }
}
