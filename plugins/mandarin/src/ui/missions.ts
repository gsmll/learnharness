/** Missions and the real-conversation / tutor log with a voice-dump debrief. */
import type { PluginModelValue, PluginModelPickerProps, PluginWidgetHandle, PluginDictationHandle } from "learnharness-plugin-api";
import type { Mission } from "../types.ts";
import type { VoiceLog, VoiceDumpWord } from "../missions.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { defaultModel } from "./models.ts";

interface MissionsList { pending: Mission[]; done: Mission[]; logs: VoiceLog[] }

const KIND_LABEL = { mission: "Real-world mission", tutor: "Tutor / italki session" } as const;

export function mountMissions(container: HTMLElement, deps: Deps): () => void {
	const { signal } = deps;
	const message = h("p", { class: "mdr-error", role: "alert" });
	const listBox = h("div", {});
	const formBox = h("div", {});
	const logBox = h("div", {});
	const status = h("p", { class: "mdr-muted", role: "status" });
	let data: MissionsList = { pending: [], done: [], logs: [] };
	let kind: VoiceLog["kind"] = "mission";
	let missionId: string | undefined;
	let text = "";
	let model: PluginModelValue | undefined;
	let modelExplicit = false;
	let picker: PluginWidgetHandle<PluginModelPickerProps> | undefined;
	let dictation: PluginDictationHandle | undefined;
	let poll: NodeJS.Timeout | number | undefined;
	let busy = false;
	let signature = "";

	const textArea = h("textarea", {
		class: "mdr-input", rows: 4, lang: "zh-CN",
		placeholder: "Voice-dump what happened: what you said, what they said back, what you could not say. English, Chinese or both.",
		"aria-label": "Voice dump of the real conversation",
		onInput: (event: Event) => { text = (event.target as HTMLTextAreaElement).value; },
	});
	const missionSelect = h("select", { class: "mdr-input", "aria-label": "Mission" });
	const kindSelect = h("select", { class: "mdr-input", "aria-label": "What are you debriefing?" },
		h("option", { value: "mission", text: KIND_LABEL.mission }), h("option", { value: "tutor", text: KIND_LABEL.tutor }));
	kindSelect.addEventListener("change", () => { kind = kindSelect.value === "tutor" ? "tutor" : "mission"; paintMissionSelect(); });
	const dictationHost = h("div", {});
	const submit = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Debrief this", onClick: () => void submitDump() });

	const paintMissionSelect = () => {
		clear(missionSelect);
		missionSelect.append(h("option", { value: "", text: "No specific mission" }));
		for (const mission of data.pending) missionSelect.append(h("option", { value: mission.id, text: mission.title }));
		if (missionId && data.pending.some(mission => mission.id === missionId)) missionSelect.value = missionId;
		missionSelect.disabled = kind === "tutor";
	};
	missionSelect.addEventListener("change", () => { missionId = missionSelect.value || undefined; });

	const wordChips = (title: string, words: VoiceDumpWord[], empty: string) => h("div", { class: "mdr-dump-group" },
		h("h5", { class: "mdr-h5", text: `${title} (${words.length})` }),
		words.length ? h("div", { class: "mdr-chips" }, words.map(word => h("span", { class: "mdr-chip", title: word.note ?? "", text: `${word.h}${word.p ? ` ${word.p}` : ""}${word.g ? ` · ${word.g}` : ""}` }))) : h("p", { class: "mdr-muted", text: empty }));

	const renderLog = (log: VoiceLog) => {
		const worker = log.worker;
		const result = worker.result;
		return h("article", { class: "mdr-dump", "data-status": worker.status },
			h("div", { class: "mdr-dump-head" },
				h("span", { class: "mdr-badge", text: KIND_LABEL[log.kind] }),
				h("span", { class: "mdr-badge", "data-ok": String(worker.status === "succeeded"), text: worker.status }),
				h("span", { class: "mdr-muted", text: new Date(log.at).toLocaleString() })),
			h("p", { class: "mdr-dump-text", text: log.text }),
			worker.status === "running" ? h("p", { class: "mdr-muted", text: "Extracting what you used, what failed and what you needed…" }) : null,
			worker.status === "failed" ? h("div", {}, h("p", { class: "mdr-error", role: "alert", text: worker.error ?? "The debrief failed." }), h("button", { type: "button", class: "mdr-btn", text: "Try again", onClick: () => { text = log.text; textArea.value = log.text; kind = log.kind; kindSelect.value = log.kind; missionId = log.missionId; void submitDump(); } })) : null,
			result ? h("div", { class: "mdr-dump-result" },
				h("p", { text: result.summary }),
				wordChips("Used", result.used, "Nothing recorded as used."),
				wordChips("Failed", result.failed, "Nothing failed."),
				wordChips("Needed", result.needs, "Nothing new was needed.")) : null);
	};

	const render = () => {
		const next = JSON.stringify([data.pending.map(m => m.id), data.logs.map(l => [l.id, l.worker.status]), busy]);
		if (next === signature) return;
		signature = next;
		clear(listBox); clear(logBox);
		put(listBox,
			data.pending.length ? h("div", { class: "mdr-missions" }, data.pending.map(mission => h("article", { class: "mdr-mission" },
				h("div", { class: "mdr-mission-head" }, h("span", { class: "mdr-badge mdr-badge-warm", text: "This week" }), mission.chain ? h("span", { class: "mdr-badge", text: mission.chain }) : null),
				h("h4", { class: "mdr-h4", text: mission.title }),
				h("p", { text: mission.detail }),
				h("div", { class: "mdr-actions" },
					h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Debrief it", onClick: () => {
						kind = "mission"; kindSelect.value = "mission"; missionId = mission.id; paintMissionSelect(); textArea.focus();
					} }),
					h("button", { type: "button", class: "mdr-btn", text: "Mark done", onClick: () => void guarded(message, async () => { await deps.call("missions.complete", { id: mission.id }); await load(); }) })))))
				: h("p", { class: "mdr-muted", text: "No mission waiting. Finish a situation chain and one appears here." }),
			h("p", { class: "mdr-muted", text: "A mission is one exchange with a real person. Fail it, mumble, ask for a repeat: the debrief turns what happened into evidence, not a grade." }));
		put(logBox,
			h("h4", { class: "mdr-h4", text: "Recent dumps" }),
			data.logs.length ? data.logs.slice(0, 10).map(renderLog) : h("p", { class: "mdr-muted", text: "Nothing logged yet. After a mission or a tutor session, dump what happened above." }));
	};

	const load = () => guarded(message, async () => {
		data = await deps.call<MissionsList>("missions.list");
		if (signal.aborted) return;
		if (!missionId) missionId = data.pending[0]?.id;
		paintMissionSelect();
		render();
		clearTimeout(poll);
		if (data.logs.some(log => log.worker.status === "running")) poll = setTimeout(() => { signature = ""; void load(); }, 2000);
	});

	const submitDump = () => guarded(message, async () => {
		if (busy) return;
		if (!text.trim()) { status.textContent = "Say or type what happened first."; return; }
		if (!model) { status.textContent = "Choose a model in the picker first. Nothing runs until you press Debrief."; return; }
		busy = true; submit.disabled = true; status.textContent = "Sending the dump…";
		try {
			const log = await deps.call<VoiceLog>("missions.submit", { requestId: crypto.randomUUID(), kind, ...(kind === "mission" && missionId ? { missionId } : {}), text: text.trim(), model });
			text = ""; textArea.value = "";
			status.textContent = "Debriefing. This is a short worker call on the model you chose.";
			signature = "";
			await load();
			const current = data.logs.find(entry => entry.id === log.id);
			if (current?.worker.status === "succeeded") status.textContent = "Debriefed. Used words became passes, failed ones lapses, and what you needed joined the new-item queue.";
			else if (current?.worker.status === "failed") status.textContent = current.worker.error ?? "The debrief failed; try again.";
			if (log.worker.status === "running") {
				poll = setTimeout(() => { signature = ""; void load(); }, 1500);
			}
		} catch (error) { status.textContent = errorText(error); status.classList.add("is-error"); }
		finally { busy = false; submit.disabled = false; }
	});

	const form = h("div", { class: "mdr-dump-form" },
		h("h4", { class: "mdr-h4", text: "Debrief a real conversation" }),
		h("p", { class: "mdr-muted", text: "After the mission or a tutor session, dump it: what you said, what they said back, what went wrong. A worker extracts the evidence and adds what you needed to the new-item queue." }),
		h("div", { class: "mdr-form" }, kindSelect, missionSelect),
		textArea,
		h("div", { class: "mdr-actions" }, h("button", { type: "button", class: "mdr-btn", text: "🎙 Dictate the dump", onClick: () => dictation?.toggle() }), submit),
		dictationHost, status);
	put(formBox, form);
	const pickerHost = h("div", {});
	form.append(pickerHost);
	const chooseModel = (value: PluginModelValue | undefined) => {
		model = value;
		modelExplicit = true;
		picker?.update({ value, onChange: chooseModel });
	};
	picker = deps.ctx.ui.mountModelPicker(pickerHost, { value: model, onChange: chooseModel }, { signal });
	if (!model) {
		void defaultModel(deps, "debrief").then(value => {
			if (!value || modelExplicit || signal.aborted) return;
			model = value;
			picker?.update({ value, onChange: chooseModel });
		});
	}
	dictation = deps.ctx.ui.mountDictation(dictationHost, {
		language: "zh-CN",
		onTranscript: transcript => { text = `${text}${text ? "\n" : ""}${transcript.trim()}`; textArea.value = text; },
	}, { signal });

	put(container, h("section", { class: "mdr-missions-section" }, h("h3", { class: "mdr-h3", text: "Missions and real conversations" }), message, listBox, formBox, logBox));
	void load();
	return () => { clearTimeout(poll); picker?.dispose(); dictation?.dispose(); };
}
