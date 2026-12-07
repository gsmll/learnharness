/** Pure pinyin helpers: tone marks, syllable inventory, splitting, sandhi. */

export type Tone = 1 | 2 | 3 | 4 | 5;

export const INITIALS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"] as const;
/** Standard finals in teaching order. */
export const FINALS = [
	"a", "o", "e", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "er",
	"i", "ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong",
	"u", "ua", "uo", "uai", "ui", "uan", "un", "uang", "ü", "üe", "üan", "ün",
] as const;

const G = "a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang";
/** Spelled finals (orthography, including y/w and ju/qu/xu spellings) that occur after each initial. */
const TABLE: Record<string, string> = {
	b: "a o ai ei ao an en ang eng i ie iao ian in ing u",
	p: "a o ai ei ao ou an en ang eng i ie iao ian in ing u",
	m: "a o e ai ei ao ou an en ang eng i ie iao iu ian in ing u",
	f: "a o ei ou an en ang eng u",
	d: "a e ai ei ao ou an en ang eng ong i ia ie iao iu ian ing u uo ui uan un",
	t: "a e ai ao ou an ang eng ong i ie iao ian ing u uo ui uan un",
	n: "a e ai ei ao ou an en ang eng ong i ie iao iu ian in iang ing u uo uan ü üe",
	l: "a o e ai ei ao ou an ang eng ong i ia ie iao iu ian in iang ing u uo uan un ü üe",
	g: G, k: G, h: G,
	j: "i ia ie iao iu ian in iang ing iong u ue uan un",
	q: "i ia ie iao iu ian in iang ing iong u ue uan un",
	x: "i ia ie iao iu ian in iang ing iong u ue uan un",
	zh: "a e i ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang",
	ch: "a e i ai ao ou an en ang eng ong u ua uo uai ui uan un uang",
	sh: "a e i ai ei ao ou an en ang eng u ua uo uai ui uan un uang",
	r: "e i ao ou an en ang eng ong u ua uo ui uan un",
	z: "a e i ai ei ao ou an en ang eng ong u uo ui uan un",
	c: "a e i ai ao ou an en ang eng ong u uo ui uan un",
	s: "a e i ai ao ou an en ang eng ong u uo ui uan un",
	y: "a o e ai ao ou an ang ong i in ing u ue uan un",
	w: "a o ai ei an en ang eng u",
	"": "a o e ai ei ao ou an en ang eng er",
};

function buildSyllables(): string[] {
	const out = new Set<string>();
	for (const [initial, finals] of Object.entries(TABLE)) for (const f of finals.split(" ")) out.add(initial + f);
	out.add("lo"); out.add("yo"); out.add("ng");
	return [...out].sort();
}
/** All valid toneless syllables in orthographic form (ü written as ü; v-spelling normalised away). */
export const SYLLABLES: readonly string[] = buildSyllables();
const SYLLABLE_SET = new Set(SYLLABLES);
// Longest-first list for greedy splitting.
const SYLLABLES_BY_LENGTH = [...SYLLABLES].sort((a, b) => b.length - a.length || a.localeCompare(b));

/** Initials plus orthographic finals present in the inventory, for chart layout. */
export function chartCell(initial: string, final: string): string | null {
	const spelled = chartSpelling(initial, final);
	return spelled && SYLLABLE_SET.has(spelled) ? spelled : null;
}
/** Orthographic spelling for a standard (initial, final) pair. */
export function chartSpelling(initial: string, final: string): string | null {
	if (initial === "y" || initial === "w") return null; // y/w are spelling devices, shown as zero-initial rows
	let f = final;
	if (/^[jqx]$/.test(initial)) {
		if (f === "ü") f = "u"; else if (f === "üe") f = "ue"; else if (f === "üan") f = "uan"; else if (f === "ün") f = "un";
		else if (f.startsWith("u")) return null;
	}
	if (/^[nl]$/.test(initial) && f === "ü") return initial + "ü";
	if (/^[nl]$/.test(initial) && f === "üe") return initial + "üe";
	if (f.startsWith("ü")) return null;
	return initial + f;
}

const TONE_MARKS: Record<string, string[]> = {
	a: ["ā", "á", "ǎ", "à"], e: ["ē", "é", "ě", "è"], i: ["ī", "í", "ǐ", "ì"], o: ["ō", "ó", "ǒ", "ò"],
	u: ["ū", "ú", "ǔ", "ù"], ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};
const MARK_TO_BASE = new Map<string, { base: string; tone: Tone }>();
for (const [base, marks] of Object.entries(TONE_MARKS)) marks.forEach((m, i) => MARK_TO_BASE.set(m, { base, tone: (i + 1) as Tone }));

/** Add a tone mark to a toneless syllable: a/e take it, "ou" → o, else the last vowel. */
export function applyTone(syllable: string, tone: Tone): string {
	const s = syllable.replace(/v/g, "ü").replace(/u:/g, "ü");
	if (tone === 5) return s;
	let index = -1;
	if (/[aeAE]/.test(s)) index = s.search(/[aeAE]/);
	else if (s.includes("ou")) index = s.indexOf("o");
	else { for (let i = s.length - 1; i >= 0; i--) if (/[aeiouü]/.test(s[i]!)) { index = i; break; } }
	if (index < 0) return s;
	const ch = s[index]!.toLowerCase();
	const marked = TONE_MARKS[ch]?.[tone - 1];
	return marked ? s.slice(0, index) + marked + s.slice(index + 1) : s;
}

/** Split `ni3hao3`, `Nǐ hǎo` etc. into raw tokens (letters + tone digit or mark). Does not validate. */
export function stripTone(syllable: string): { base: string; tone: Tone } {
	let tone: Tone = 5;
	let base = "";
	for (const ch of syllable.normalize("NFC")) {
		const hit = MARK_TO_BASE.get(ch);
		if (hit) { tone = hit.tone; base += hit.base; }
		else if (/[1-5]/.test(ch)) tone = Number(ch) as Tone;
		else if (ch === "0") tone = 5;
		else base += ch;
	}
	return { base: base.toLowerCase().replace(/v/g, "ü").replace(/u:/g, "ü"), tone };
}

/** Convert CC-CEDICT numbered pinyin (`ni3 hao3`) to tone marks (`nǐ hǎo`). Keeps capitalisation. */
export function numberedToMarked(numbered: string): string {
	return numbered.trim().split(/\s+/).map(token => {
		const m = /^([A-Za-züÜ:v]+?)([1-5])?$/.exec(token);
		if (!m) return token;
		const raw = m[1]!.replace(/u:/g, "ü").replace(/U:/g, "Ü");
		const tone = (m[2] ? Number(m[2]) : 5) as Tone;
		return applyTone(raw, tone);
	}).join(" ");
}

/** Marked pinyin → numbered, syllable-wise (`nǐ hǎo` → `ni3 hao3`). */
export function markedToNumbered(marked: string): string {
	return splitPinyin(marked).map(s => { const { base, tone } = stripTone(s); return base.replace(/ü/g, "v") + (tone === 5 ? "5" : String(tone)); }).join(" ");
}

/** Base spelling of an erhua syllable: `diǎnr` → `dian`, `nǎr` → `na`, `zhèr` → `zhe`.
 * A vowel immediately before the accented e of a final r (`nǚér`) is a separate ér syllable. */
function erhuaStem(syllable: string): string | null {
	const marked = syllable.normalize("NFC");
	if (!marked.endsWith("r")) return null;
	const beforeR = marked[marked.length - 2];
	if (beforeR && /[eéěèē]/i.test(beforeR)) {
		const beforeE = marked[marked.length - 3];
		if (!beforeE || /[aeiouüǖǘǚǜ]/i.test(beforeE)) return null;
	}
	const { base } = stripTone(marked);
	return base.length > 2 && SYLLABLE_SET.has(base.slice(0, -1)) ? base.slice(0, -1) : null;
}

/** Split a pinyin string into syllables. Handles spaces, apostrophes, tone digits and run-together
 * text such as `nǐhǎo`. Orthographic rules: a tone digit is a hard boundary; a syllable may only
 * begin with a/o/e at the start of a chunk or after a digit/apostrophe; a trailing `r` is erhua on
 * the preceding syllable. Unknown runs fall through whole. */
export function splitPinyin(text: string): string[] {
	const out: string[] = [];
	for (const chunk of text.normalize("NFC").split(/[\s'’\-·,.!?，。！？]+/).filter(Boolean)) {
		// Digits end a syllable; keep the digit with the syllable it marks.
		const groups: string[] = [];
		let current = "";
		for (const ch of chunk) {
			current += ch;
			if (/[1-5]/.test(ch)) { groups.push(current); current = ""; }
		}
		if (current) groups.push(current);
		for (const group of groups) {
			const parts = splitLetterRun(group);
			if (parts?.length) out.push(...parts);
			else out.push(group);
		}
	}
	return out;
}

/** Recursive longest-first split of one letter run, rejecting a vowel-initial syllable mid-run. */
function splitLetterRun(run: string): string[] | null {
	if (!run) return [];
	if (isValidSyllable(run)) return [run];
	if (run.endsWith("r") && erhuaStem(run)) {
		const stem = splitLetterRun(run.slice(0, -1));
		if (stem?.length) {
			stem[stem.length - 1] += "r";
			return stem;
		}
	}
	for (let end = Math.min(run.length, 7); end >= 1; end--) {
		const head = run.slice(0, end);
		// An erhua head (diǎnr) is only valid at the end of a run; an ordinary er syllable (ér) is not.
		if (!isValidSyllable(head) || (head.endsWith("r") && !SYLLABLE_SET.has(stripTone(head).base))) continue;
		const rest = run.slice(end);
		if (!rest) return [head];
		// Pinyin requires an apostrophe before a/o/e after another syllable (xi'an, not xian split).
		// ǚ/ǜ are the exception learners type most: nǚér is unambiguously nǚ + ér.
		if (/^[aoe]/.test(stripTone(rest).base) && !stripTone(head).base.endsWith("ü")) continue;
		const tail = splitLetterRun(rest);
		if (tail?.length) return [head, ...tail];
	}
	return null;
}

export function isValidSyllable(syllable: string): boolean {
	const { base } = stripTone(syllable);
	return SYLLABLE_SET.has(base) || erhuaStem(syllable) !== null;
}

export interface ParsedSyllable { initial: string; final: string; tone: Tone; base: string }
/** Standard initial/final decomposition (y/w expanded: yi → i, wu → u, yu → ü, ju → j+ü).
 *  An erhua syllable keeps the `r` in `final` (`diǎnr` → d + ianr). */
export function parseSyllable(syllable: string): ParsedSyllable | null {
	const { base, tone } = stripTone(syllable);
	const stem = SYLLABLE_SET.has(base) ? base : erhuaStem(syllable);
	if (!stem) return null;
	const erhua = stem !== base;
	const initial = [...INITIALS].sort((a, b) => b.length - a.length).find(i => stem.startsWith(i) && stem.length > i.length && i !== "y" && i !== "w") ?? "";
	if (stem.startsWith("y") || stem.startsWith("w")) {
		const rest = stem.slice(1);
		const map: Record<string, string> = {
			yi: "i", ya: "ia", ye: "ie", yao: "iao", you: "iu", yan: "ian", yin: "in", yang: "iang", ying: "ing", yong: "iong",
			wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "ui", wan: "uan", wen: "un", wang: "uang", weng: "ueng",
			yu: "ü", yue: "üe", yuan: "üan", yun: "ün",
		};
		return { initial: "", final: (map[stem] ?? rest) + (erhua ? "r" : ""), tone, base };
	}
	let final = stem.slice(initial.length);
	if (/^[jqx]$/.test(initial)) final = final.replace(/^u/, "ü");
	return { initial, final: final + (erhua ? "r" : ""), tone, base };
}

/** Sound-alike confusions to use for minimal pairs (initial or final contrasts). */
export const MINIMAL_PAIR_SETS: { label: string; pairs: [string, string][] }[] = [
	{ label: "zh / z", pairs: [["zhi", "zi"], ["zhao", "zao"], ["zhan", "zan"], ["zhong", "zong"]] },
	{ label: "ch / c", pairs: [["chi", "ci"], ["chao", "cao"], ["chan", "can"]] },
	{ label: "sh / s", pairs: [["shi", "si"], ["shan", "san"], ["shao", "sao"]] },
	{ label: "x / sh", pairs: [["xi", "shi"], ["xie", "she"], ["xia", "sha"]] },
	{ label: "j / q", pairs: [["ji", "qi"], ["jia", "qia"], ["jie", "qie"], ["jin", "qin"]] },
	{ label: "b / p", pairs: [["ba", "pa"], ["bi", "pi"], ["bao", "pao"]] },
	{ label: "d / t", pairs: [["da", "ta"], ["di", "ti"], ["dan", "tan"]] },
	{ label: "g / k", pairs: [["ge", "ke"], ["gao", "kao"], ["gu", "ku"]] },
	{ label: "n / l", pairs: [["na", "la"], ["ni", "li"], ["nu", "lu"]] },
	{ label: "an / ang", pairs: [["fan", "fang"], ["ban", "bang"], ["tan", "tang"]] },
	{ label: "en / eng", pairs: [["ben", "beng"], ["fen", "feng"], ["ren", "reng"]] },
	{ label: "in / ing", pairs: [["xin", "xing"], ["jin", "jing"], ["lin", "ling"]] },
	{ label: "u / ü", pairs: [["nu", "nü"], ["lu", "lü"], ["ju", "jü"]] },
];

// ---- tone sandhi -------------------------------------------------------------------

export interface SandhiResult { tones: Tone[]; notes: string[] }

/** Apply the standard sandhi rules to a sequence of syllables (marked pinyin), in order:
 *  不 → bú before 4th, V不V → neutral; 一 → yí before 4th, yì before 1-3, but stays yī after 第,
 *  in dates/ordinals (一月, 一楼) and in long numbers; 3-3 → 2-3 (right-to-left for runs).
 *  Content may pre-mark surface tones: a rule only fires when the written tone is the citation tone.
 *  `chars` gives the hanzi per syllable; without it, 不/一 are recognised by pinyin + tone alone. */
export function applySandhi(syllables: string[], chars?: string[]): SandhiResult {
	const original = syllables.map(s => stripTone(s).tone);
	const bases = syllables.map(s => stripTone(s).base);
	const tones = [...original];
	const notes: string[] = [];
	const char = (index: number): string | undefined => chars?.[index];
	const isDigit = (value: string | undefined): boolean => !!value && "零〇一二三四五六七八九十两".includes(value);
	const ORDINAL_HEADS: Record<string, true> = { 第: true, 初: true };
	const DATE_TAILS: Record<string, true> = { 月: true, 号: true, 日: true, 樓: true, 楼: true };
	for (let i = 0; i < syllables.length - 1; i++) {
		const following = original[i + 1]!;
		const prev = char(i - 1);
		const next = char(i + 1);
		const reduplicated = !!prev && prev === next;
		if (char(i) === "不" || (!chars && bases[i] === "bu")) {
			if (original[i] !== 4) continue; // already bú, or neutral bu; nothing to derive
			if (reduplicated) { tones[i] = 5; notes.push("不 in V不V is neutral (duì bu duì)"); continue; }
			if (following === 4) { tones[i] = 2; notes.push(`不 → bú before a 4th tone (${syllables[i + 1]})`); }
			continue;
		}
		if (char(i) !== "一" && (chars || bases[i] !== "yi")) continue;
		if (original[i] !== 1) continue; // already yí/yì/yi; keep the written surface
		if (reduplicated) { tones[i] = 5; notes.push("一 in V一V is neutral (xiǎng yi xiǎng)"); continue; }
		if (prev !== undefined && ORDINAL_HEADS[prev]) continue;
		if (next !== undefined && DATE_TAILS[next]) continue;
		if (isDigit(prev)) continue;
		if (isDigit(next) && isDigit(char(i + 2))) continue;
		if (following === 4) { tones[i] = 2; notes.push("一 → yí before a 4th tone"); }
		else if (following >= 1 && following <= 3) { tones[i] = 4; notes.push(`一 → yì before tone ${following}`); }
	}
	// 3-3 runs: every 3rd tone followed by another 3rd tone becomes 2nd.
	for (let i = 0; i < original.length - 1; i++) {
		if (original[i] === 3 && original[i + 1] === 3) {
			tones[i] = 2;
			notes.push(`3rd + 3rd: ${syllables[i]} is said as 2nd tone`);
		}
	}
	return { tones, notes };
}

/** Chao tone letters for a surface tone. 5 is neutral: pitch depends on the previous tone. */
export const CHAO: Record<1 | 2 | 3 | 4, string> = { 1: "55", 2: "35", 3: "214", 4: "51" };
export function toneName(tone: Tone): string {
	return ["", "1st (high level)", "2nd (rising)", "3rd (dipping)", "4th (falling)", "neutral"][tone]!;
}
/** Spoken form of a sandhi-modified syllable (marked), e.g. nǐ → ní. */
export function withTone(syllable: string, tone: Tone): string {
	const { base } = stripTone(syllable);
	return applyTone(base, tone);
}
