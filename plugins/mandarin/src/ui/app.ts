import type { PluginFrontendContext } from "learnharness-plugin-api";
import { VOICES, type DatasetStatus } from "../types.ts";
import { mountCharacters } from "./characters.ts";
import { AudioPlayer, type AppState, type Deps } from "./context.ts";
import { mountConverse } from "./converse.ts";
import { clear, errorText, h, put } from "./dom.ts";
import { mountJourney } from "./journey.ts";
import { mountLibrary } from "./library.ts";
import { mountReader } from "./reader.ts";
import { mountSounds } from "./sounds.ts";
import { mountToday } from "./today.ts";
import { mountWizard } from "./wizard.ts";

interface PlanBadges { counts: { due: number; newAvailable: number; newLimit: number; newToday: number }; newChunks?: { id: string }[] }

type Cleanup = void | (() => void) | Promise<void | (() => void)>;
interface Tab { id: string; label: string; mount(container: HTMLElement, deps: Deps): Cleanup }

/** Library and Characters share one tab: the item browser and the character workbench read the same data. */
function mountLibraryTab(container: HTMLElement, deps: Deps): () => void {
	const bar = h("div", { class: "mdr-seg mdr-seg-lg", role: "group", "aria-label": "Library section" });
	const body = h("div", { class: "mdr-subtab" });
	let cleanup: (() => void) | undefined;
	let current: "items" | "characters" = "items";
	const show = (which: "items" | "characters") => {
		cleanup?.();
		current = which;
		for (const button of bar.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.sub === which));
		clear(body);
		cleanup = (which === "items" ? mountLibrary : mountCharacters)(body, deps) as (() => void) | undefined;
		// The inner tab already has a heading; the shared shell carries it.
		const heading = body.querySelector<HTMLElement>(".mdr-h2");
		if (heading) heading.hidden = true;
	};
	put(bar, h("button", { type: "button", "data-sub": "items", text: "Items", onClick: () => show("items") }));
	put(bar, h("button", { type: "button", "data-sub": "characters", text: "Characters", onClick: () => show("characters") }));
	container.append(h("div", { class: "mdr-subhead" }, h("h2", { class: "mdr-h2", text: "Library" }), bar), body);
	show(current);
	return () => cleanup?.();
}

export const TABS: Tab[] = [
	{ id: "today", label: "Today", mount: mountToday },
	{ id: "journey", label: "Journey", mount: mountJourney },
	{ id: "sounds", label: "Sounds", mount: mountSounds },
	{ id: "converse", label: "Converse", mount: mountConverse },
	{ id: "read", label: "Read", mount: mountReader },
	{ id: "library", label: "Library", mount: mountLibraryTab },
];

/** Tab survives leaving and re-entering the view within a window. The Today plan is the default door. */
let lastTab = "today";

const onboarded = (): boolean => {
	try { return localStorage.getItem("mandarin.onboarded") === "1"; } catch { return false; }
};

export function mountApp(ctx: PluginFrontendContext, container: HTMLElement, signal: AbortSignal): () => void {
	container.classList.add("mdr");
	const tabBar = h("div", { class: "mdr-tabs", role: "tablist", "aria-label": "Mandarin sections" });
	const body = h("div", { class: "mdr-body" });
	const toast = h("div", { class: "mdr-toast", role: "status", "aria-live": "polite" });
	container.append(tabBar, toast, body);

	const call = <T,>(operation: string, input?: unknown) => ctx.call<T>(operation, input);
	const audio = new AudioPlayer((text, voice, rate) => call("tts", { text, voice, rate }), signal);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	const notify = (message: string, kind: "info" | "error" = "info") => {
		toast.textContent = message;
		toast.dataset.kind = kind;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => { toast.textContent = ""; }, kind === "error" ? 9000 : 3500);
	};
	const state: AppState = {
		settings: { voice: "Tingting", rate: 150, dailyNewLimit: 5, pinyinDisplay: "show", maxReviews: 60, autoPlay: true },
		voices: [...VOICES], installedVoices: [], ttsAvailable: true, datasets: [],
		stats: { reviewsToday: 0, retention30d: null, byMastery: {}, introduced: 0, cards: 0, catalogSize: 0 },
	};
	const refresh = async (): Promise<AppState> => {
		Object.assign(state, await call<AppState>("state"));
		return state;
	};

	let tabController: AbortController | null = null;
	let tabCleanup: (() => void) | undefined;
	let wizardActive = !onboarded();
	let wizardCleanup: (() => void) | undefined;

	/** Due/new counts on the Today tab. One cheap call; the plan service is the source, the review queue is the fallback. */
	const updateBadges = async () => {
		let due = 0, fresh = 0, limit = 0;
		try {
			const plan = await call<PlanBadges>("plan.today");
			due = plan.counts.due;
			limit = plan.counts.newLimit;
			fresh = Math.max(0, Math.min(plan.counts.newLimit - plan.counts.newToday, plan.newChunks?.length ?? plan.counts.newLimit - plan.counts.newToday));
		} catch {
			try {
				const queue = await call<PlanBadges>("review.queue");
				due = queue.counts.due;
				limit = queue.counts.newLimit;
				fresh = Math.max(0, limit - queue.counts.newToday);
			} catch { return; }
		}
		const button = tabBar.querySelector<HTMLButtonElement>('[data-tab="today"]');
		if (!button) return;
		button.textContent = due || fresh ? `Today · ${due}/${fresh}` : "Today";
		button.title = `${due} cards due · ${fresh} new items today (limit ${limit})`;
		button.setAttribute("aria-label", `Today: ${due} due, ${fresh} new`);
	};
	const show = async (id: string) => {
		if (wizardActive) return;
		tabController?.abort();
		await Promise.resolve(tabCleanup?.()).catch(() => {});
		tabCleanup = undefined;
		const tab = TABS.find(t => t.id === id) ?? TABS[0]!;
		lastTab = tab.id;
		for (const button of tabBar.querySelectorAll<HTMLButtonElement>("button")) {
			const active = button.dataset.tab === tab.id;
			button.setAttribute("aria-selected", String(active));
			button.tabIndex = active ? 0 : -1;
		}
		clear(body);
		const controller = new AbortController();
		tabController = controller;
		const onAbort = () => controller.abort();
		signal.addEventListener("abort", onAbort, { once: true });
		const panel = h("div", { class: "mdr-panel", role: "tabpanel", "aria-label": tab.label });
		body.append(panel);
		const deps: Deps = {
			ctx, signal: controller.signal, state, call, notify,
			refresh: async () => { await refresh(); void updateBadges(); return state; },
			openTab: next => void show(next),
			speak: async (text, options) => {
				try { await audio.play(text, options?.voice, options?.rate); }
				catch (error) { notify(errorText(error), "error"); }
			},
			stopAudio: () => audio.stop(),
		};
		try {
			const cleanup = await tab.mount(panel, deps);
			if (controller.signal.aborted) { if (typeof cleanup === "function") cleanup(); return; }
			tabCleanup = typeof cleanup === "function" ? cleanup : undefined;
		} catch (error) {
			panel.replaceChildren(h("p", { class: "mdr-error", role: "alert", text: `Could not open ${tab.label}: ${errorText(error)}` }));
		}
		void updateBadges();
	};

	for (const tab of TABS) {
		tabBar.append(h("button", {
			type: "button", role: "tab", class: "mdr-tab", "data-tab": tab.id, text: tab.label,
			onClick: () => void show(tab.id),
			onKeydown: (event: KeyboardEvent) => {
				const index = TABS.findIndex(t => t.id === tab.id);
				const next = event.key === "ArrowRight" ? TABS[(index + 1) % TABS.length] : event.key === "ArrowLeft" ? TABS[(index + TABS.length - 1) % TABS.length] : undefined;
				if (next) { event.preventDefault(); void show(next.id); tabBar.querySelector<HTMLButtonElement>(`[data-tab="${next.id}"]`)?.focus(); }
			},
		}));
	}
	const finishWizard = (startFirstScene: boolean) => {
		wizardActive = false;
		wizardCleanup?.(); wizardCleanup = undefined;
		tabBar.hidden = false;
		clear(body);
		void refresh().then(async () => {
			if (startFirstScene) {
				await call("journey.start", { chain: "first", mode: "explore" }).catch(() => {});
				await show("journey");
			} else await show("today");
		}).catch(error => {
			body.replaceChildren(h("p", { class: "mdr-error", role: "alert", text: `Mandarin backend unavailable: ${errorText(error)}` }));
		});
	};
	const start = async () => {
		try { await refresh(); } catch (error) {
			body.replaceChildren(h("p", { class: "mdr-error", role: "alert", text: `Mandarin backend unavailable: ${errorText(error)}` }));
			return;
		}
		if (wizardActive) {
			tabBar.hidden = true;
			body.replaceChildren(h("div", { class: "mdr-panel" }));
			const panel = body.firstElementChild as HTMLElement;
			wizardCleanup = mountWizard(panel, {
				ctx, signal, state, call, notify, refresh: async () => { await refresh(); return state; }, openTab: next => void show(next),
				speak: async (text, options) => {
					try { await audio.play(text, options?.voice, options?.rate); }
					catch (error) { notify(errorText(error), "error"); }
				},
				stopAudio: () => audio.stop(),
			}, finishWizard);
			return;
		}
		void show(lastTab);
		void updateBadges();
	};
	void start();
	const offNotification = ctx.onNotification(event => {
		if (event.topic === "dataset-status") {
			const status = event.data as DatasetStatus;
			state.datasets = state.datasets.map(d => (d.id === status.id ? status : d));
		}
	});
	return () => {
		wizardCleanup?.();
		offNotification();
		tabController?.abort();
		void Promise.resolve(tabCleanup?.()).catch(() => {});
		clearTimeout(toastTimer);
		audio.stop();
		container.replaceChildren();
		container.classList.remove("mdr");
	};
}
