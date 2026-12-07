/** Segmental evidence beyond the free whisper decode.
 *
 * Whisper's language model repairs a wrong syllable to the intended word (我资道 → 我知道), so the free
 * transcript cannot tell a learner's zh from z. This constrained-vs-free proxy re-decodes the same audio
 * with the target text as the initial prompt and compares the per-character decoder probabilities with
 * the free decode. A character the free decoder did not produce, or produced with low probability even
 * when biased by the target, is weak segmental evidence. It is not a phoneme CTC model: it is a
 * likelihood-ratio proxy that uses only the already-installed whisper model. The ONNX pinyin-CTC path
 * was researched but cannot be shipped in this plugin's dist (native onnxruntime dependency); see
 * docs/speech.md.
 */
import type { WhisperResult } from "./whisper.ts";

export interface GopResult {
	method: "whisper-constrained";
	/** 0–100 per target syllable. */
	syllables: number[];
	/** Per target character: probability in the free and constrained decodes. */
	details: { char: string; free: number; constrained: number }[];
}

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

/** Per-character probabilities from whisper's token stream. A token can cover several characters; all
 * of them receive the token's probability. Characters the decoder never produced stay at 0. */
function characterProbabilities(result: WhisperResult, targetChars: string[]): number[] {
	const decoded: { char: string; probability: number }[] = [];
	for (const token of result.tokens) {
		const chars = [...token.text].filter(ch => CJK.test(ch));
		const probability = typeof token.probability === "number" && Number.isFinite(token.probability) ? token.probability : 0.35;
		for (const char of chars) decoded.push({ char, probability });
	}
	// Longest-common-subsequence alignment so an extra recognised character does not shift the rest.
	const n = targetChars.length, m = decoded.length;
	const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
	for (let i = 1; i <= n; i++) {
		for (let j = 1; j <= m; j++) {
			dp[i]![j] = targetChars[i - 1] === decoded[j - 1]!.char
				? dp[i - 1]![j - 1]! + 1
				: Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
		}
	}
	const out = new Array<number>(n).fill(0);
	let i = n, j = m;
	while (i > 0 && j > 0) {
		if (targetChars[i - 1] === decoded[j - 1]!.char) { out[i - 1] = decoded[j - 1]!.probability; i--; j--; }
		else if (dp[i - 1]![j]! >= dp[i]![j - 1]!) i--;
		else j--;
	}
	return out;
}

/** Combine the free and constrained decodes per target syllable. The free decode is the honest one;
 * the constrained decode is used only as a lower bound when the prompt could have supplied the word. */
export function whisperGop(free: WhisperResult, constrained: WhisperResult, groups: string[][]): GopResult {
	const chars = groups.flat();
	const freeP = characterProbabilities(free, chars);
	const constrainedP = characterProbabilities(constrained, chars);
	const details = chars.map((char, index) => ({ char, free: freeP[index]!, constrained: constrainedP[index]! }));
	let cursor = 0;
	const syllables = groups.map(group => {
		const scores = group.map(() => {
			const index = cursor++;
			const freeValue = freeP[index] ?? 0;
			const constrainedValue = constrainedP[index] ?? 0;
			// A high constrained value with a low free value means the prompt supplied the character.
			const value = Math.min(freeValue, constrainedValue + 0.18);
			return Math.round(100 * Math.sqrt(Math.max(0, Math.min(1, value))));
		});
		return scores.length ? Math.min(...scores) : 0;
	});
	return { method: "whisper-constrained", syllables, details };
}
