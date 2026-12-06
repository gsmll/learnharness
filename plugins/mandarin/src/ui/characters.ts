import type { CharInfo } from "../catalog.ts";
import { IDS_NAMES, parseIds, type IdsNode } from "../ids.ts";
import type { ItemSummary } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { MissingStrokeData, createWriter, type WriterHandle } from "./writer.ts";

type CharDetail = CharInfo & { componentGlosses: Record<string, string>; hasStrokes: boolean; etymologyNote?: string; words: ItemSummary[]; item?: ItemSummary };

const isHan = (c: string) => /\p{Script=Han}/u.test(c);

export function mountCharacters(container: HTMLElement, deps: Deps): () => void {
	const message = h("p", { class: "mdr-error", role: "alert" });
	const grid = h("div", { class: "mdr-chargrid", role: "group", "aria-label": "Characters in your library" });
	const detail = h("div", { class: "mdr-detail" });
	const input = h("input", { class: "mdr-input", lang: "zh-CN", placeholder: "Type or paste a character", "aria-label": "Character", maxlength: 4 });
	let writer: WriterHandle | null = null;
	let selected = "";

	const open = async (char: string) => guarded(message, async () => {
		const [c] = [...char];
		if (!c || !isHan(c)) { message.textContent = "Enter a single Chinese character."; return; }
		selected = c;
		for (const b of grid.querySelectorAll<HTMLElement>("button")) b.setAttribute("aria-pressed", String(b.textContent === c));
		const info = await deps.call<CharDetail | null>("char.info", { char: c });
		if (deps.signal.aborted || selected !== c) return;
		writer?.dispose(); writer = null;
		clear(detail);
		const writerBox = h("div", {});
		const status = h("p", { class: "mdr-muted", role: "status" });
		const controls = h("div", { class: "mdr-actions" });
		put(detail, h("div", { class: "mdr-charlayout" },
			h("div", {}, h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: c }), info ? infoBlock(info) : h("p", { class: "mdr-muted", text: "No dictionary entry for this character in the starter set. Download the Make Me a Hanzi dictionary in Library → Full data for decomposition and etymology." })),
			h("div", {}, writerBox, controls, status)));
		try {
			const w = await createWriter(deps, c, { large: true });
			if (deps.signal.aborted || selected !== c) { w.dispose(); return; }
			writer = w;
			writerBox.append(w.element);
			const btn = (text: string, onClick: () => void) => h("button", { type: "button", class: "mdr-btn", text, onClick });
			let outline = true;
			controls.append(
				btn("▶ Animate strokes", () => { status.textContent = ""; w.showOutline(true); void w.animate(); }),
				btn("✎ Quiz me", () => { status.textContent = "Draw each stroke in order."; w.showOutline(false); w.hide(); void w.quiz({ onMistake: n => { status.textContent = `${n} mistake${n === 1 ? "" : "s"}`; } }).then(r => { status.textContent = r.mistakes === 0 ? "Perfect, no mistakes." : `Finished with ${r.mistakes} mistake${r.mistakes === 1 ? "" : "s"}.`; w.reveal(); }); }),
				btn("Outline on/off", () => { outline = !outline; w.showOutline(outline); }),
				btn("Show character", () => w.reveal()),
			);
			if (info?.item === undefined && info) controls.append(btn("＋ Add to review", () => void addToReview(info, status)));
		} catch (error) {
			status.textContent = error instanceof MissingStrokeData ? error.message : errorText(error);
		}
	});

	const addToReview = (info: CharDetail, status: HTMLElement) => guarded(status, async () => {
		const result = await deps.call<{ added: ItemSummary[]; skipped: string[] }>("items.add", { items: [{ kind: "character", hanzi: info.char, pinyin: info.pinyin.join(" / "), gloss: info.definition || "(character)", note: info.etymologyNote }] });
		status.textContent = result.added.length ? "Added. It will appear as a new item in Today." : `Not added: ${result.skipped.join("; ")}`;
	});

	const treeNode = (node: IdsNode, info: CharDetail): HTMLElement => {
		if (node.char) {
			const role = info.etymology?.semantic === node.char ? "semantic" : info.etymology?.phonetic === node.char ? "phonetic" : undefined;
			const gloss = info.componentGlosses[node.char];
			const label = h("span", { class: "mdr-node", ...(role ? { "data-role": role } : {}) }, h("b", { lang: "zh-CN", text: node.char }), gloss ? h("span", { text: gloss }) : null, role ? h("span", { class: "mdr-tag", text: role }) : null);
			return h("li", {}, isHan(node.char) ? h("button", { type: "button", class: "mdr-word", title: `Open ${node.char}`, onClick: () => void open(node.char!) }, label) : label);
		}
		return h("li", {}, h("span", { class: "mdr-tag", text: IDS_NAMES[node.op!] ?? node.op }), h("ul", {}, node.children.map(child => treeNode(child, info))));
	};

	const infoBlock = (info: CharDetail) => {
		const tree = parseIds(info.decomposition);
		return h("div", {},
			h("p", { class: "mdr-prompt" }, h("span", { text: info.pinyin.join(" / ") }), " · ", h("span", { text: info.definition || "(no definition)" })),
			h("p", { class: "mdr-muted", text: `Radical ${info.radical || "–"} · ${info.source === "mmh" ? "from the downloaded Make Me a Hanzi dictionary" : "starter data (Make Me a Hanzi, LGPL-3.0+)"}` }),
			info.etymologyNote ? h("p", { class: "mdr-note", text: info.etymologyNote }) : null,
			tree && (tree.op || info.parts.length > 1) ? h("div", {}, h("h4", { class: "mdr-h3", text: "Components" }), h("ul", { class: "mdr-tree" }, treeNode(tree, info))) : h("p", { class: "mdr-muted", text: "Atomic: no further components." }),
			info.words.length ? h("div", {}, h("h4", { class: "mdr-h3", text: "Words containing it" }), h("div", { class: "mdr-chips" }, info.words.map(w => h("button", { type: "button", class: "mdr-chip", title: `${w.pinyin ?? ""} · ${w.gloss}`, onClick: () => void deps.speak(w.hanzi ?? ""), text: `${w.hanzi} ${w.pinyin ?? ""} ${w.gloss.split(";")[0]}` })))) : null,
		);
	};

	const loadGrid = () => guarded(message, async () => {
		const chars = new Map<string, true>();
		for (const kind of ["character", "word"]) {
			const result = await deps.call<{ items: ItemSummary[] }>("items.list", { kind, limit: 200 });
			for (const item of result.items) for (const c of [...(item.hanzi ?? "")]) if (isHan(c)) chars.set(c, true);
		}
		if (deps.signal.aborted) return;
		for (const c of chars.keys()) grid.append(h("button", { type: "button", class: "mdr-charcell", lang: "zh-CN", text: c, "aria-pressed": "false", onClick: () => void open(c) }));
	});

	input.addEventListener("keydown", e => { if (e.key === "Enter") void open(input.value.trim()); });
	container.append(h("section", { class: "mdr-section" },
		h("h2", { class: "mdr-h2", text: "Characters" }),
		h("p", { class: "mdr-muted", text: "Stroke order and handwriting practice (Hanzi Writer), the parts each character is built from, and the words that use it. Starter characters work offline; download the full data in Library for every character." }),
		h("div", { class: "mdr-toolbar" }, input, h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Open", onClick: () => void open(input.value.trim()) })),
		message, grid, detail));
	void loadGrid().then(() => { const first = grid.querySelector<HTMLElement>("button"); if (first && !selected) void open(first.textContent ?? ""); });
	return () => { writer?.dispose(); deps.stopAudio(); };
}
