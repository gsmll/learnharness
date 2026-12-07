/** Structural and linguistic validation of Journey content. Used by tests/journey.test.ts; never at runtime. */
import { splitPinyin, isValidSyllable } from "../pinyin.ts";
import { alignLine, type Vocab } from "./core.ts";
import type { Chain, Line, Reply, Step } from "./types.ts";

export interface CedictLike { simplified: string; numbered: string; pinyin: string }

const squash = (p: string): string => p.normalize("NFC").toLowerCase().replace(/[\s'’]+/g, "");
/** CC-CEDICT writes 一 and 不 with their base tones; written textbook pinyin shows sandhi (yí gè, bú shì). Compare ignoring it. */
const sandhiless = (p: string): string => p.replace(/y[íì]/g, "yī").replace(/bú/g, "bù");

export function linesOf(step: Step): { where: string; line: Line }[] {
	const out: { where: string; line: Line }[] = [{ where: `${step.id} say`, line: step.say }];
	for (const o of step.options) out.push({ where: `${step.id}/${o.id}`, line: o.say }, ...(o.hear ?? []).flatMap(r => replyLines(`${step.id}/${o.id}/${r.id}`, r)));
	for (const a of step.avoid) out.push({ where: `${step.id}/avoid:${a.id}`, line: a.say });
	for (const r of step.hear) out.push(...replyLines(`${step.id}/${r.id}`, r));
	return out;
}
const replyLines = (where: string, r: Reply): { where: string; line: Line }[] => [{ where, line: r.say }, ...(r.slow ? [{ where: `${where} slow`, line: r.slow }] : [])];

export function validateChains(chains: readonly Chain[], vocab: Vocab): string[] {
	const problems: string[] = [];
	const add = (message: string) => problems.push(message);
	const stepIds = new Map<string, Step>();
	const chainIds = new Set<string>();
	for (const chain of chains) {
		if (chainIds.has(chain.id)) add(`duplicate chain ${chain.id}`);
		chainIds.add(chain.id);
		for (const step of chain.steps) {
			if (stepIds.has(step.id)) add(`duplicate step id ${step.id}`);
			stepIds.set(step.id, step);
		}
	}

	for (const chain of chains) {
		const own = new Map(chain.steps.map(s => [s.id, s]));
		if (!own.has(chain.start)) add(`${chain.id}: start step ${chain.start} does not exist`);
		if (chain.after && !chains.some(c => c.id === chain.after)) add(`${chain.id}: after ${chain.after} does not exist`);
		if (chain.after === chain.id) add(`${chain.id}: follows itself`);
		for (const step of chain.steps) {
			if (!step.id.startsWith(`${chain.id}.`)) add(`${step.id}: id should start with ${chain.id}.`);
			if (!chain.legs.includes(step.leg)) add(`${step.id}: leg "${step.leg}" is not listed in the chain's legs`);
			if (step.options.length < 3 || step.options.length > 6) add(`${step.id}: ${step.options.length} options (want 3-6)`);
			if (step.avoid.length < 2) add(`${step.id}: only ${step.avoid.length} things to avoid (want at least 2)`);
			if (!step.options.some(o => o.grammar)) add(`${step.id}: no option carries a grammar note`);
			const optionIds = new Set<string>();
			for (const o of step.options) {
				if (optionIds.has(o.id)) add(`${step.id}: duplicate option id ${o.id}`);
				optionIds.add(o.id);
				if (!o.why.trim()) add(`${step.id}/${o.id}: no reason given`);
			}
			const avoidIds = new Set<string>();
			for (const a of step.avoid) {
				if (avoidIds.has(a.id) || optionIds.has(a.id)) add(`${step.id}: duplicate id ${a.id} among options/avoid`);
				avoidIds.add(a.id);
				if (a.instead && !optionIds.has(a.instead)) add(`${step.id}/avoid:${a.id}: instead → unknown option ${a.instead}`);
				if (!a.why.trim()) add(`${step.id}/avoid:${a.id}: no reason given`);
			}
			const replyIds = new Set<string>();
			const checkReplies = (replies: Reply[], where: string, optionId?: string) => {
				for (const r of replies) {
					const here = `${where}/${r.id}`;
					if (!optionId) { if (replyIds.has(r.id)) add(`${here}: duplicate reply id`); replyIds.add(r.id); }
					const exits = [r.next !== undefined, r.end !== undefined, r.retry === true].filter(Boolean).length;
					if (exits !== 1) add(`${here}: needs exactly one of next / end / retry (has ${exits})`);
					if (r.next !== undefined && !stepIds.has(r.next)) add(`${here}: dangling next ${r.next}`);
					if (r.next !== undefined && stepIds.has(r.next) && !own.has(r.next)) add(`${here}: next ${r.next} is in another chain (chains join through endings)`);
					if (r.end?.nextChain && !chainIds.has(r.end.nextChain)) add(`${here}: ending points at unknown chain ${r.end.nextChain}`);
					if (!(r.weight > 0)) add(`${here}: weight must be positive`);
					for (const key of Object.keys(r.weightFor ?? {})) if (!step.options.some(o => o.id === key)) add(`${here}: weightFor names unknown option ${key}`);
				}
			};
			checkReplies(step.hear, step.id);
			for (const o of step.options) if (o.hear) checkReplies(o.hear, `${step.id}/${o.id}`, o.id);
			// Every option must have a playable, non-retry way forward.
			for (const o of step.options) {
				const replies = o.hear ?? step.hear;
				const weight = (r: Reply) => (r.weightFor && o.id in r.weightFor ? r.weightFor[o.id]! : r.weight);
				const live = replies.filter(r => weight(r) > 0);
				if (!live.length) add(`${step.id}/${o.id}: no reply has positive weight`);
				else if (!live.some(r => !r.retry)) add(`${step.id}/${o.id}: every possible reply is a retry; no way forward`);
			}
			// The unexpected (fast, follow-up, confusion) should exist somewhere on the step.
			const kinds = new Set(step.hear.map(r => r.kind));
			if (!kinds.has("confused") && !step.options.some(o => o.hear?.some(r => r.kind === "confused"))) add(`${step.id}: no 'they did not understand' reply`);
			if (kinds.size < 2) add(`${step.id}: replies are all of one kind`);
		}

		// Reachability: every step from start, and every step can reach an ending.
		const forward = new Map<string, Set<string>>();
		const endsHere = new Set<string>();
		for (const step of chain.steps) {
			const set = new Set<string>();
			for (const r of [...step.hear, ...step.options.flatMap(o => o.hear ?? [])]) { if (r.next) set.add(r.next); if (r.end) endsHere.add(step.id); }
			forward.set(step.id, set);
		}
		const reach = new Set<string>();
		const queue = [chain.start];
		while (queue.length) { const id = queue.pop()!; if (reach.has(id) || !own.has(id)) continue; reach.add(id); for (const n of forward.get(id) ?? []) queue.push(n); }
		for (const step of chain.steps) if (!reach.has(step.id)) add(`${chain.id}: step ${step.id} is unreachable from ${chain.start}`);
		const canFinish = new Set<string>(endsHere);
		for (let changed = true; changed;) { changed = false; for (const [id, next] of forward) if (!canFinish.has(id) && [...next].some(n => canFinish.has(n))) { canFinish.add(id); changed = true; } }
		for (const step of chain.steps) if (!canFinish.has(step.id)) add(`${chain.id}: step ${step.id} cannot reach an ending`);
		if (!endsHere.size) add(`${chain.id}: no ending`);
		// Steps that end the chain should be the last leg; legs should be visited in order.
		const order = new Map(chain.legs.map((l, i) => [l, i]));
		for (const step of chain.steps) for (const r of step.hear) if (r.next && own.has(r.next) && order.get(own.get(r.next)!.leg)! < order.get(step.leg)!) add(`${step.id}/${r.id}: moves backwards to an earlier leg`);
	}

	// Chains reachable: every chain is on the `after` tree rooted at the first chain, with no cycles.
	const root = chains.find(c => !c.after);
	if (!root) add("no root chain (one chain must have no `after`)");
	else {
		const seen = new Set<string>([root.id]);
		for (let changed = true; changed;) { changed = false; for (const c of chains) if (!seen.has(c.id) && c.after && seen.has(c.after)) { seen.add(c.id); changed = true; } }
		for (const c of chains) if (!seen.has(c.id)) add(`chain ${c.id} is not reachable from ${root.id} (check \`after\`)`);
	}

	// Language: every line segments completely and its pinyin matches the words.
	for (const chain of chains) for (const step of chain.steps) for (const { where, line } of linesOf(step)) {
		const aligned = alignLine(line, vocab);
		for (const p of aligned.problems) add(`${where} 「${line.h}」: ${p}`);
		for (const syllable of splitPinyin(line.p)) if (!/^[A-Za-z]+r?$/.test(syllable.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) && !isValidSyllable(syllable)) add(`${where}: odd pinyin token ${syllable}`);
		if (!line.g.trim()) add(`${where}: missing English gloss`);
	}
	return problems;
}

/** Check each lexicon word's readings against CC-CEDICT. Words absent from the dictionary must be listed in `allow`. */
export function verifyAgainstCedict(entries: readonly CedictLike[], vocab: Vocab, allow: ReadonlySet<string> = new Set()): string[] {
	const byWord = new Map<string, Set<string>>();
	for (const e of entries) { const set = byWord.get(e.simplified) ?? new Set(); set.add(squash(e.pinyin)); byWord.set(e.simplified, set); }
	const problems: string[] = [];
	for (const word of vocab.words()) {
		const known = byWord.get(word.h);
		if (!known) {
			// Compound of dictionary characters/words, or a name: accept when every character is known.
			const parts = [...word.h].map(c => byWord.get(c));
			if (!allow.has(word.h) && parts.some(p => !p)) problems.push(`${word.h} is not in CC-CEDICT`);
			continue;
		}
		for (const reading of word.readings) {
			if (known.has(squash(reading)) || (/[一不]/.test(word.h) && [...known].map(sandhiless).includes(sandhiless(squash(reading))))) continue;
			// Neutral-tone and erhua leniency: compare ignoring tone digits on light syllables.
			const loose = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
			if ([...known].some(k => loose(k) === loose(squash(reading)) && lightToneOnly(k, squash(reading)))) continue;
			problems.push(`${word.h}: ${reading} not in CC-CEDICT (${[...known].join(" / ")})`);
		}
	}
	return problems;
}

/** True when the two readings differ only in whether some syllable carries a tone mark (a light-tone variant). */
function lightToneOnly(a: string, b: string): boolean {
	const marks = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g;
	return (a.match(marks)?.length ?? 0) !== (b.match(marks)?.length ?? 0);
}
