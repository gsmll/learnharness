/** Ideographic Description Sequence parsing for component trees (Make Me a Hanzi `decomposition`). */

export interface IdsNode { char?: string; op?: string; children: IdsNode[] }

const TERNARY = "⿲⿳";
const BINARY = "⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻";
export const IDS_NAMES: Record<string, string> = {
	"⿰": "left | right", "⿱": "top / bottom", "⿲": "left | middle | right", "⿳": "top / middle / bottom", "⿴": "surround", "⿵": "open below", "⿶": "open above",
	"⿷": "open right", "⿸": "open lower-right", "⿹": "open lower-left", "⿺": "open upper-right", "⿻": "overlaid",
};

/** Parse prefix-notation IDS. Unknown/placeholder components (？) become leaf nodes. Returns null on malformed input. */
export function parseIds(source: string): IdsNode | null {
	const chars = [...source];
	let index = 0;
	const next = (): IdsNode | null => {
		const ch = chars[index++];
		if (ch === undefined) return null;
		const arity = TERNARY.includes(ch) ? 3 : BINARY.includes(ch) ? 2 : 0;
		if (!arity) return { char: ch, children: [] };
		const children: IdsNode[] = [];
		for (let i = 0; i < arity; i++) {
			const child = next();
			if (!child) return null;
			children.push(child);
		}
		return { op: ch, children };
	};
	const root = next();
	return root && index === chars.length ? root : null;
}

export function idsLeafChars(node: IdsNode): string[] {
	return node.char ? [node.char] : node.children.flatMap(idsLeafChars);
}
