import { CHANNELS, DEFAULT_CHANNELS, ITEM_KINDS, type Channel, type DatasetStatus, type ItemKind, type ItemSummary, type Mastery } from "../types.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";

interface ItemDetail {
	item: { id: string; kind: ItemKind; hanzi?: string; pinyin?: string; gloss: string; note?: string; pattern?: string; examples?: { h: string; p: string; g: string }[]; source: string };
	summary: ItemSummary;
	cards: { channel: string; due: string; state: number; stability: number; difficulty: number; reps: number; lapses: number }[];
}

const STATE_NAMES = ["new", "learning", "review", "relearning"];
const MASTERIES: Mastery[] = ["new", "learning", "known", "mature"];

export function formatDue(iso: string, now = Date.now()): string {
	const ms = new Date(iso).getTime() - now;
	if (ms <= 0) return "due now";
	const minutes = ms / 60000;
	if (minutes < 60) return `in ${Math.round(minutes)} min`;
	if (minutes < 60 * 24) return `in ${Math.round(minutes / 60)} h`;
	return `in ${Math.round(minutes / 1440)} d`;
}

export function mountLibrary(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const list = h("div", { class: "mdr-list", role: "list" });
	const detail = h("div", { class: "mdr-detail", "aria-live": "polite" });
	const more = h("button", { type: "button", class: "mdr-btn", text: "Load more" });
	const search = h("input", { type: "search", class: "mdr-input", placeholder: "Search hanzi, pinyin or English", "aria-label": "Search library" });
	const kind = h("select", { class: "mdr-input", "aria-label": "Filter by kind" }, h("option", { value: "", text: "All kinds" }), ITEM_KINDS.map(k => h("option", { value: k, text: k })));
	const mastery = h("select", { class: "mdr-input", "aria-label": "Filter by mastery" }, h("option", { value: "", text: "Any mastery" }), MASTERIES.map(m => h("option", { value: m, text: m })));
	const total = h("span", { class: "mdr-muted" });
	let offset = 0;

	const load = async (reset: boolean) => guarded(message, async () => {
		if (reset) { offset = 0; clear(list); }
		const result = await deps.call<{ items: ItemSummary[]; total: number }>("items.list", {
			q: search.value || undefined, kind: kind.value || undefined, mastery: mastery.value || undefined, limit: 40, offset,
		});
		if (signal.aborted) return;
		for (const item of result.items) list.append(row(item));
		offset += result.items.length;
		total.textContent = `${Math.min(offset, result.total)} of ${result.total}`;
		more.hidden = offset >= result.total;
	});

	const row = (item: ItemSummary) => {
		const speakText = item.hanzi ?? item.pinyin;
		return h("div", { class: "mdr-row", role: "listitem" },
			h("button", { type: "button", class: "mdr-row-main", onClick: () => void showDetail(item.id) },
				h("span", { class: "mdr-hanzi-sm", lang: "zh-CN", text: item.hanzi ?? "—" }),
				h("span", { class: "mdr-row-text" },
					h("span", { class: "mdr-pinyin", text: item.pinyin ?? "" }),
					h("span", { class: "mdr-gloss", text: item.gloss }),
				),
				h("span", { class: "mdr-badge", text: item.kind }),
				h("span", { class: `mdr-badge mdr-m-${item.mastery}`, text: item.mastery }),
				item.dueCount ? h("span", { class: "mdr-badge mdr-due", text: `${item.dueCount} due` }) : null,
			),
			speakText ? h("button", { type: "button", class: "mdr-btn mdr-icon", "aria-label": `Hear ${speakText}`, title: "Hear it", text: "🔊", onClick: () => void deps.speak(item.hanzi ?? item.pinyin ?? "") }) : null,
		);
	};

	const showDetail = async (id: string) => guarded(message, async () => {
		const d = await deps.call<ItemDetail>("item.get", { itemId: id });
		if (signal.aborted) return;
		clear(detail);
		put(detail,
			h("h3", { class: "mdr-h3" }, h("span", { lang: "zh-CN", text: d.item.hanzi ?? d.item.pattern ?? d.item.pinyin ?? d.item.id }), " ", h("span", { class: "mdr-pinyin", text: d.item.pinyin ?? "" })),
			h("p", { text: d.item.gloss }),
			d.item.pattern && d.item.hanzi ? h("p", { class: "mdr-muted", text: d.item.pattern }) : null,
			d.item.note ? h("p", { class: "mdr-note", text: d.item.note }) : null,
			d.item.kind === "grammar" && typeof deps.ctx.app.startTeaching === "function" ? h("button", { type: "button", class: "mdr-btn", text: "Teach me this pattern", title: "Opens a new teaching session with this pattern as the goal", onClick: () => void guarded(message, async () => {
				await deps.ctx.app.startTeaching({ goal: `Teach me the Mandarin grammar pattern "${d.item.pattern ?? d.item.gloss}" (${d.item.gloss}). I am a beginner using simplified characters. Start by having me predict how it works from a few examples, then probe where it breaks.` });
			}) }) : null,
			(d.item.examples ?? []).map(e => h("p", { class: "mdr-example" }, h("span", { lang: "zh-CN", text: e.h }), " ", h("span", { class: "mdr-pinyin", text: e.p }), " — ", e.g)),
			h("p", { class: "mdr-muted", text: `Source: ${d.item.source}${d.item.source === "seed" ? " (AI-authored, unverified; verify with a teacher)" : ""}` }),
			d.cards.length ? h("table", { class: "mdr-table" },
				h("thead", {}, h("tr", {}, ["Channel", "State", "Due", "Stability", "Reps", "Lapses"].map(t => h("th", { text: t })))),
				h("tbody", {}, d.cards.sort((a, b) => CHANNELS.indexOf(a.channel as never) - CHANNELS.indexOf(b.channel as never)).map(c => h("tr", {},
					h("td", { text: c.channel }), h("td", { text: STATE_NAMES[c.state] ?? "?" }), h("td", { text: formatDue(c.due) }),
					h("td", { text: `${c.stability.toFixed(1)} d` }), h("td", { text: String(c.reps) }), h("td", { text: String(c.lapses) })))),
			) : h("p", { class: "mdr-muted", text: "Not introduced yet. It will appear in Today when it is next in the new-item order." }),
		);
	});

	// ---- add item -------------------------------------------------------------------------------
	const addKind = h("select", { class: "mdr-input", "aria-label": "Item kind" }, (["word", "sentence", "character", "grammar", "component"] as ItemKind[]).map(k => h("option", { value: k, text: k })));
	const addHanzi = h("input", { class: "mdr-input", lang: "zh-CN", placeholder: "汉字", "aria-label": "Hanzi" });
	const addPinyin = h("input", { class: "mdr-input", placeholder: "pinyin with tone marks", "aria-label": "Pinyin" });
	const addGloss = h("input", { class: "mdr-input", placeholder: "meaning", "aria-label": "Meaning" });
	const addPattern = h("input", { class: "mdr-input", placeholder: "pattern (grammar only), e.g. A + 是 + B", "aria-label": "Pattern" });
	const addMessage = h("p", { class: "mdr-muted", role: "status" });
	const addForm = h("form", { class: "mdr-form", onSubmit: (event: Event) => {
		event.preventDefault();
		void guarded(addMessage, async () => {
			const result = await deps.call<{ added: ItemSummary[]; skipped: string[] }>("items.add", {
				items: [{ kind: addKind.value, hanzi: addHanzi.value, pinyin: addPinyin.value, gloss: addGloss.value, pattern: addPattern.value || undefined }],
			});
			addMessage.textContent = result.added.length ? `Added ${result.added[0]!.hanzi ?? result.added[0]!.gloss}. It will come up as a new item in Today.` : `Not added: ${result.skipped.join("; ")}`;
			if (result.added.length) { addHanzi.value = addPinyin.value = addGloss.value = addPattern.value = ""; await load(true); }
		});
	} }, addKind, addHanzi, addPinyin, addGloss, addPattern, h("button", { type: "submit", class: "mdr-btn mdr-primary", text: "Add" }));

	// ---- data downloads ---------------------------------------------------------------------------
	const dataBox = h("div", { class: "mdr-data" });
	const renderData = (datasets: DatasetStatus[]) => {
		clear(dataBox);
		for (const ds of datasets) {
			const busy = ds.state === "downloading";
			const button = h("button", {
				type: "button", class: "mdr-btn", disabled: busy, text: busy ? "Downloading…" : ds.installed ? "Re-download" : `Download (~${(ds.approxBytes / 1e6).toFixed(1)} MB)`,
				onClick: () => {
					button.disabled = true;
					button.textContent = "Downloading…";
					void deps.call<DatasetStatus>("datasets.download", { id: ds.id })
						.then(async () => { deps.notify(`${ds.name} installed.`); renderData((await deps.refresh()).datasets); await load(true); })
						.catch(async error => { deps.notify(errorText(error), "error"); renderData((await deps.refresh()).datasets); });
				},
			});
			dataBox.append(h("div", { class: "mdr-dataset" },
				h("div", {}, h("strong", { text: ds.name }), " ", h("span", { class: `mdr-badge ${ds.installed ? "mdr-m-known" : ""}`, text: ds.installed ? `installed${ds.count ? ` · ${ds.count.toLocaleString()} entries` : ""}` : "not installed" })),
				h("div", { class: "mdr-muted", text: `License: ${ds.license}` }),
				h("div", { class: "mdr-muted mdr-url", text: ds.url }),
				ds.error ? h("div", { class: "mdr-error", role: "alert", text: ds.error }) : null,
				button,
			));
		}
	};
	renderData(deps.state.datasets);

	// ---- channels: which recall cues Today uses ------------------------------------------------
	const channelBox = h("div", { class: "mdr-channels" });
	for (const channel of CHANNELS) {
		const enabled = deps.state.settings.channels?.[channel] ?? DEFAULT_CHANNELS[channel];
		const input = h("input", { type: "checkbox", checked: enabled, "aria-label": `Enable ${channel} cards` });
		input.addEventListener("change", () => void guarded(message, async () => {
			const channels = { ...(deps.state.settings.channels ?? {}), [channel]: input.checked };
			const settings = await deps.call<{ channels?: Record<Channel, boolean> }>("settings.set", { channels });
			deps.state.settings.channels = { ...channels, ...(settings.channels ?? {}) };
		}));
		channelBox.append(h("label", { class: "mdr-channel" }, input, h("span", { text: channel }), h("span", { class: "mdr-muted", text: channel === "write" ? "day 3+" : channel === "respond" ? "scene cards" : channel === "read" ? "after first comprehension" : "" })));
	}
	const controls = h("div", { class: "mdr-toolbar" }, search, kind, mastery, total);
	container.append(
		h("section", { class: "mdr-section" },
			h("h2", { class: "mdr-h2", text: "Library" }),
			h("p", { class: "mdr-muted", text: "Seed content (pinyin, ~150 starter words, characters, grammar, sentences) is AI-authored and unverified; verify it with a teacher. Corrections from your teaching sessions override it." }),
			controls, message,
			h("div", { class: "mdr-split" }, h("div", {}, list, more), detail),
		),
		h("section", { class: "mdr-section" }, h("h3", { class: "mdr-h3", text: "Review channels" }),
			h("p", { class: "mdr-muted", text: "Each channel is a different memory. Turn one off if it is not helping; write opens from day 3, read after a first comprehension review, respond from day 2." }),
			channelBox),
		h("section", { class: "mdr-section" }, h("h3", { class: "mdr-h3", text: "Add your own item" }), addForm, addMessage),
		h("section", { class: "mdr-section" },
			h("h3", { class: "mdr-h3", text: "Full data (downloads on request)" }),
			h("p", { class: "mdr-muted", text: "Everything works offline with the bundled starter set. Downloads run in the plugin backend from pinned URLs, are size-checked and cached in your plugin data folder." }),
			dataBox,
			h("button", { type: "button", class: "mdr-btn", text: "Open Mandarin settings", onClick: () => deps.ctx.app.openSettings() }),
		),
	);
	more.addEventListener("click", () => void load(false));
	let timer: NodeJS.Timeout | number | undefined;
	search.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => void load(true), 200); });
	kind.addEventListener("change", () => void load(true));
	mastery.addEventListener("change", () => void load(true));
	void load(true);
	const offResync = deps.ctx.onNotification(event => { if (event.topic === "dataset-status") void deps.refresh().then(s => renderData(s.datasets)); });
	return () => { clearTimeout(timer); offResync(); };
}
