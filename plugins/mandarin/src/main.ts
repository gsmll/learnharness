import type { PluginFrontendContext, PluginSettingsRow } from "learnharness-plugin-api";
import { VOICES, type Settings } from "./types.ts";
import { mountApp } from "./ui/app.ts";
import { toneProblemRenderer } from "./ui/tone-problem-view.ts";

const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h9M8.5 3v2M6 9c1.5 4 4 6 7 7M12 9c-1 4-4 7-8 8"/><path d="M14 21l4-10 4 10M15.5 18h5"/></svg>';

function settingsRows(settings: Settings, save: (patch: Partial<Settings>) => Promise<void>): PluginSettingsRow[] {
	return [
		{ type: "dropdown", key: "voice", label: "Voice", description: "macOS zh_CN voice used for all audio. Tingting is installed by default; the others need to be downloaded in System Settings → Accessibility → Spoken Content.", value: settings.voice, options: VOICES.map(v => ({ value: v, label: v })), onChange: voice => save({ voice }) },
		{ type: "slider", key: "rate", label: "Speech rate", description: "Words per minute for text-to-speech (80–300).", value: settings.rate, min: 80, max: 300, step: 10, onChange: rate => save({ rate }) },
		{ type: "number", key: "dailyNewLimit", label: "New items per day", description: "How many unseen words, characters, sounds or patterns Today introduces each day.", value: settings.dailyNewLimit, min: 0, max: 100, step: 1, onChange: dailyNewLimit => save({ dailyNewLimit }) },
		{ type: "dropdown", key: "pinyinDisplay", label: "Pinyin display", description: "Default for Converse and review prompts.", value: settings.pinyinDisplay, options: [{ value: "show", label: "Always show" }, { value: "tap", label: "Tap to reveal" }, { value: "hide", label: "Hide" }], onChange: pinyinDisplay => save({ pinyinDisplay: pinyinDisplay as Settings["pinyinDisplay"] }) },
		{ type: "toggle", key: "autoPlay", label: "Auto-play NPC audio", description: "Speak each Converse reply automatically.", value: settings.autoPlay, onChange: autoPlay => save({ autoPlay }) },
	];
}

export function activate(ctx: PluginFrontendContext) {
	let settings: Settings = { voice: "Tingting", rate: 150, dailyNewLimit: 5, pinyinDisplay: "show", maxReviews: 60, autoPlay: true };
	const save = async (patch: Partial<Settings>) => {
		settings = await ctx.call<Settings>("settings.set", patch);
		handle.update({ rows: settingsRows(settings, save) });
	};
	const handle = ctx.registerSettings({ rows: settingsRows(settings, save) });
	ctx.cleanup(() => handle.dispose());
	void ctx.call<{ settings: Settings }>("state").then(state => { settings = state.settings; handle.update({ rows: settingsRows(settings, save) }); }).catch(() => {});

	ctx.registerView({ id: "mandarin", name: "Mandarin", mount: (container, signal) => mountApp(ctx, container, signal) });
	ctx.cleanup(ctx.registerProblemRenderer(toneProblemRenderer(ctx)));
	ctx.registerAction({ id: "open", name: "Mandarin", icon: ICON, run: () => ctx.app.openView("mandarin") });
	ctx.placeAction({ id: "sidebar-open", actionId: "open", location: "sidebar" });
}
