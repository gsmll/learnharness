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

/** Split a pinyin string into syllables. Handles spaces, apostrophes and run-together text
 * such as `nǐhǎo` by greedy matching against the valid inventory. Unknown runs fall through whole. */
export function splitPinyin(text: string): string[] {
	const out: string[] = [];
	for (const chunk of text.normalize("NFC").split(/[\s'’\-·,.!?，。！？]+/).filter(Boolean)) {
		let rest = chunk;
		while (rest) {
			let taken = 0;
			for (let end = Math.min(rest.length, 7); end >= 1 && !taken; end--) {
				if (!SYLLABLE_SET.has(stripTone(rest.slice(0, end)).base)) continue;
				const digit = /^[1-5]/.test(rest.slice(end)) ? 1 : 0;
				const remainder = rest.slice(end + digit);
				if (remainder && !startsWithSyllable(remainder)) continue;
				taken = end + digit;
			}
			if (!taken) { out.push(rest); break; }
			out.push(rest.slice(0, taken));
			rest = rest.slice(taken);
		}
	}
	return out;
}
function startsWithSyllable(text: string): boolean {
	for (let end = Math.min(text.length, 7); end >= 1; end--) if (SYLLABLE_SET.has(stripTone(text.slice(0, end)).base)) return true;
	return false;
}

export function isValidSyllable(syllable: string): boolean { return SYLLABLE_SET.has(stripTone(syllable).base); }

export interface ParsedSyllable { initial: string; final: string; tone: Tone; base: string }
/** Standard initial/final decomposition (y/w expanded: yi → i, wu → u, yu → ü, ju → j+ü). */
export function parseSyllable(syllable: string): ParsedSyllable | null {
	const { base, tone } = stripTone(syllable);
	if (!SYLLABLE_SET.has(base)) return null;
	const initial = [...INITIALS].sort((a, b) => b.length - a.length).find(i => base.startsWith(i) && base.length > i.length && i !== "y" && i !== "w") ?? "";
	if (base.startsWith("y") || base.startsWith("w")) {
		const rest = base.slice(1);
		const map: Record<string, string> = {
			yi: "i", ya: "ia", ye: "ie", yao: "iao", you: "iu", yan: "ian", yin: "in", yang: "iang", ying: "ing", yong: "iong",
			wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "ui", wan: "uan", wen: "un", wang: "uang", weng: "ueng",
			yu: "ü", yue: "üe", yuan: "üan", yun: "ün",
		};
		return { initial: "", final: map[base] ?? rest, tone, base };
	}
	let final = base.slice(initial.length);
	if (/^[jqx]$/.test(initial)) final = final.replace(/^u/, "ü");
	return { initial, final, tone, base };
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

/** Apply the three standard sandhi rules to a sequence of syllables (marked pinyin), in order:
 *  不 → bú before 4th; 一 → yí before 4th, yì before 1-3; 3-3 → 2-3 (right-to-left for runs).
 *  `chars` optionally gives the hanzi per syllable so 不 / 一 are recognised by character. */
export function applySandhi(syllables: string[], chars?: string[]): SandhiResult {
	const original = syllables.map(s => stripTone(s).tone);
	const bases = syllables.map(s => stripTone(s).base);
	const tones = [...original];
	const notes: string[] = [];
	for (let i = 0; i < syllables.length - 1; i++) {
		const following = original[i + 1]!;
		const isBu = chars ? chars[i] === "不" : bases[i] === "bu" && original[i] === 4;
		const isYi = chars ? chars[i] === "一" : bases[i] === "yi" && original[i] === 1;
		if (isBu && following === 4) { tones[i] = 2; notes.push(`不 → bú before a 4th tone (${syllables[i + 1]})`); }
		else if (isYi && following === 4) { tones[i] = 2; notes.push("一 → yí before a 4th tone"); }
		else if (isYi && following >= 1 && following <= 3) { tones[i] = 4; notes.push(`一 → yì before tone ${following}`); }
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
