/** First run: goal → microphone → a 10-second glide → optional downloads → tone-perception primer → first scene.
 * Six short screens, one decision each. Nothing downloads without a button press and every screen can be skipped. */
import type { DatasetStatus } from "../types.ts";
import { makeQuestion, type ChoiceQuestion } from "../drills.ts";
import type { PitchRange } from "../pitch.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, guarded, h, put } from "./dom.ts";
import { rotateVoice } from "./shared.ts";
import { mountCalibration } from "./tone-trainer.ts";

interface SpeechStatus { binary: string | null; available: boolean; models: { id: string; label: string; approxMb: number; recommended: boolean; installed: boolean }[]; selected: string | null; download: { percent: number } | null; phone?: { id: string; label: string; installed: boolean; approxMb: number; license: string; download: { percent: number } | null } }

const GOALS = [
	{ id: "travel", label: "Travel comfortably", hint: "Airports, hotels, food, directions." },
	{ id: "talk", label: "Talk to people", hint: "Introduce myself, make friends, keep a conversation alive." },
	{ id: "work", label: "Work in Chinese", hint: "Meetings, colleagues, phone calls." },
	{ id: "family", label: "Family and heritage", hint: "Speak with relatives and understand them." },
	{ id: "brain", label: "Keep my brain busy", hint: "A daily challenge, no deadline." },
];

const mb = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;
const TONE_WORDS: Record<string, string> = { "1": "1 · high and level  ˉ", "2": "2 · rising  ˊ", "3": "3 · low, then a rise  ˇ", "4": "4 · falling  ˋ", "5": "neutral · light and short" };

export function mountWizard(container: HTMLElement, deps: Deps, onDone: (startFirstScene: boolean) => void): () => void {
	const { signal } = deps;
	const stepBox = h("div", { class: "mdr-wiz-step" });
	const dots = h("div", { class: "mdr-wiz-dots", "aria-hidden": "true" });
	const message = h("p", { class: "mdr-error", role: "alert" });
	const back = h("button", { type: "button", class: "mdr-btn", text: "← Back", hidden: true });
	const next = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Continue" });
	let step = 0;
	let goal = "";
	let micOk: boolean | undefined;
	let speech: SpeechStatus | null = null;
	let range: PitchRange | undefined = deps.state.settings.calibration;
	const primer: { question: ChoiceQuestion; chosen?: string }[] = [];
	let cleanup: (() => void) | undefined;
	let downloadsChanged = false;

	const refreshSpeech = async () => {
		speech = await deps.call<SpeechStatus>("speech.status").catch(() => null);
	};

	const navigation = () => {
		back.hidden = step === 0;
		next.textContent = step === 0 ? "Start" : step === 3 ? "Continue (skip downloads)" : step === 5 ? "Start the first scene" : "Continue";
		next.disabled = (step === 0 && !goal) || (step === 4 && primer.some(q => !q.chosen));
		for (let i = 0; i < 6; i++) (dots.children[i] as HTMLElement).dataset.active = String(i === step);
	};

	const goalStep = () => {
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "1 · Why are you learning?" }),
			h("h2", { class: "mdr-h2", text: "What would make this month a success?" }),
			h("p", { class: "mdr-muted", text: "This only changes what the plan suggests first. You can change it later." }),
			h("div", { class: "mdr-wiz-goals" }, GOALS.map(option => h("button", {
				type: "button", class: "mdr-wiz-goal", "data-chosen": String(goal === option.id), text: "",
				onClick: () => { goal = option.id; try { localStorage.setItem("mandarin.goal", option.label); } catch { /* ignore */ } render(); },
			}, h("strong", { text: option.label }), h("span", { class: "mdr-muted", text: option.hint })))),
		);
		navigation();
	};

	const micStep = () => {
		const status = h("p", { class: "mdr-muted", role: "status", text: micOk === true ? "Microphone works." : micOk === false ? "No microphone access. You can still use the plan; speaking checks stay off until you allow it." : "The pitch and speech checks run on this machine. Nothing is uploaded. We ask once." });
		const ask = h("button", { type: "button", class: "mdr-btn", text: micOk === undefined ? "Allow the microphone" : "Ask again", onClick: () => void guarded(message, async () => {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
				for (const track of stream.getTracks()) track.stop();
				micOk = true;
				status.textContent = "Microphone works. Recording is local; audio is deleted after the check.";
			} catch (error) {
				micOk = false;
				status.textContent = `Microphone unavailable: ${errorText(error)}. You can continue and skip speaking checks.`;
			}
		}) });
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "2 · Speaking" }),
			h("h2", { class: "mdr-h2", text: "Check your pronunciation locally" }),
			h("p", { class: "mdr-muted", text: "Tone scoring uses your own pitch range; speech recognition uses a local whisper model. Both stay on this Mac." }),
			h("div", { class: "mdr-actions" }, ask), status,
		);
		navigation();
	};

	const calibrationStep = () => {
		const host = h("div", {});
		cleanup = mountCalibration(host, deps, found => { range = found; next.disabled = false; });
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "3 · A ten-second glide" }),
			h("h2", { class: "mdr-h2", text: "Find your comfortable pitch range" }),
			h("p", { class: "mdr-muted", text: "Say a long “aaaa” from your lowest comfortable pitch to your highest. This is what makes tone feedback fair for a deep voice and a high one." }),
			host,
		);
		navigation();
	};

	const downloadStep = () => {
		const host = h("div", { class: "mdr-wiz-downloads" });
		const paint = () => {
			clear(host);
			for (const dataset of deps.state.datasets) {
				const button = h("button", {
					type: "button", class: "mdr-btn", text: dataset.installed ? "Installed" : `Download (${mb(dataset.approxBytes)})`, disabled: dataset.installed || dataset.state === "downloading",
					onClick: () => void guarded(message, async () => {
						button.disabled = true; button.textContent = "Downloading…";
						try { await deps.call("datasets.download", { id: dataset.id }); downloadsChanged = true; await deps.refresh(); paint(); }
						catch (error) { button.textContent = errorText(error); button.disabled = false; }
					}),
				});
				host.append(h("div", { class: "mdr-wiz-download" }, h("div", {}, h("strong", { text: dataset.name }), h("p", { class: "mdr-muted", text: `${mb(dataset.approxBytes)} · ${dataset.license} · ${dataset.installed ? "installed" : "not installed"}` })), button));
			}
			const model = speech?.models.find(entry => entry.recommended) ?? speech?.models[0];
			if (model) {
				const button = h("button", {
					type: "button", class: "mdr-btn", text: model.installed ? "Installed" : `Download speech model (${model.approxMb} MB)`, disabled: model.installed,
					onClick: () => void guarded(message, async () => {
						button.disabled = true; button.textContent = "Downloading… 0%";
						const timer = setInterval(async () => {
							const current = await deps.call<SpeechStatus>("speech.status").catch(() => null);
							if (current?.download) button.textContent = `Downloading… ${current.download.percent}%`;
						}, 1200);
						try { await deps.call("speech.download", { model: model.id }); downloadsChanged = true; await refreshSpeech(); paint(); }
						catch (error) { button.textContent = errorText(error); button.disabled = false; }
						finally { clearInterval(timer); }
					}),
				});
				host.append(h("div", { class: "mdr-wiz-download" }, h("div", {}, h("strong", { text: "Speech recognition (whisper.cpp)" }), h("p", { class: "mdr-muted", text: `${model.approxMb} MB · ${model.label} · local only${speech?.binary ? "" : " · install whisper-cli first (brew install whisper-cpp)"}` })), button));
			}
			const phone = speech?.phone;
			if (phone) {
				const button = h("button", {
					type: "button", class: "mdr-btn", text: phone.installed ? "Installed" : `Download (${phone.approxMb} MB)`, disabled: phone.installed,
					onClick: () => void guarded(message, async () => {
						button.disabled = true; button.textContent = "Downloading… 0%";
						const timer = setInterval(async () => {
							const current = await deps.call<SpeechStatus>("speech.status").catch(() => null);
							if (current?.phone?.download) button.textContent = `Downloading… ${current.phone.download.percent}%`;
						}, 1200);
						try { await deps.call("speech.download", { model: phone.id }); downloadsChanged = true; await refreshSpeech(); paint(); }
						catch (error) { button.textContent = errorText(error); button.disabled = false; }
						finally { clearInterval(timer); }
					}),
				});
				host.append(h("div", { class: "mdr-wiz-download" }, h("div", {}, h("strong", { text: "Sharper sound check (phoneme model)" }), h("p", { class: "mdr-muted", text: `${phone.approxMb} MB · ${phone.license} · optional; judges each initial and final so a recogniser's guess can't hide a wrong sound` })), button));
			}
		};
		paint();
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "4 · Downloads (optional)" }),
			h("h2", { class: "mdr-h2", text: "Add sizes before you commit" }),
			h("p", { class: "mdr-muted", text: "Everything works offline from the starter set. Full dictionary coverage and speech checking are one-time downloads. Skip and add them later in Library → Full data." }),
			host,
		);
		navigation();
	};

	const primerStep = () => {
		const host = h("div", { class: "mdr-wiz-primer" });
		const paint = () => {
			clear(host);
			primer.forEach((entry, index) => {
				const question = entry.question;
				host.append(h("div", { class: "mdr-wiz-question" },
					h("p", { class: "mdr-prompt", text: `${index + 1}. ${question.prompt}` }),
					h("button", { type: "button", class: "mdr-btn", text: "🔊 Hear it", onClick: () => void deps.speak(question.audio, (() => { const voice = rotateVoice(deps, "wizard"); return voice ? { voice } : {}; })()) }),
					h("div", { class: "mdr-choices" }, question.options.map(option => h("button", {
						type: "button", class: "mdr-btn mdr-choice", "data-state": entry.chosen === undefined ? "" : option.key === question.answer ? "right" : option.key === entry.chosen ? "wrong" : "",
						text: TONE_WORDS[option.key] ?? option.label,
						onClick: () => { entry.chosen = option.key; paint(); },
					}))),
					entry.chosen !== undefined ? h("p", { class: "mdr-muted", text: question.explain }) : null));
			});
			navigation();
		};
		paint();
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "5 · Tones" }),
			h("h2", { class: "mdr-h2", text: "Three sounds before the first scene" }),
			h("p", { class: "mdr-muted", text: "Tones are the first thing a listener needs. Guess each one; being wrong here is the point." }),
			host,
		);
	};

	const firstStep = () => {
		put(stepBox,
			h("p", { class: "mdr-wiz-kicker", text: "6 · You are standing somewhere" }),
			h("h2", { class: "mdr-h2", text: "First day, first words" }),
			h("p", { text: "A classmate says hello, hands you tea and walks you to class. Six short turns, about twenty words. The options are visible; there is no test today." }),
			h("p", { class: "mdr-muted", text: "The plan opens on Today: reviews due, five new chunks, the next scene in Challenge, a two-minute tone warm-up and a real-world mission." }),
			h("div", { class: "mdr-wiz-recap" },
				h("p", {}, h("b", { text: "Goal: " }), GOALS.find(option => option.id === goal)?.label ?? "not set"),
				h("p", {}, h("b", { text: "Microphone: " }), micOk === true ? "allowed" : micOk === false ? "skipped" : "not asked"),
				h("p", {}, h("b", { text: "Pitch range: " }), range ? `${Math.round(range.lowHz)}–${Math.round(range.highHz)} Hz` : "not calibrated"),
				h("p", {}, h("b", { text: "Downloads: " }), downloadsChanged ? "added" : "using the starter set")),
		);
		navigation();
	};

	const steps = [goalStep, micStep, calibrationStep, downloadStep, primerStep, firstStep];
	const render = () => {
		cleanup?.(); cleanup = undefined;
		clear(stepBox);
		steps[step]!();
	};

	const advance = () => {
		if (step < 5) { step++; render(); return; }
		try { localStorage.setItem("mandarin.onboarded", "1"); } catch { /* ignore */ }
		onDone(true);
	};
	back.addEventListener("click", () => { if (step > 0) { step--; render(); } });
	next.addEventListener("click", advance);
	for (let i = 0; i < 6; i++) dots.append(h("span", { class: "mdr-wiz-dot" }));

	put(container, h("section", { class: "mdr-wizard" },
		h("div", { class: "mdr-wiz-brand" }, h("span", { class: "mdr-wiz-mark", text: "中" }), h("span", { text: "Mandarin · first run" })),
		dots, message, stepBox,
		h("div", { class: "mdr-wiz-nav" }, back, h("button", { type: "button", class: "mdr-btn mdr-btn-sm", text: "Skip setup", onClick: () => { try { localStorage.setItem("mandarin.onboarded", "1"); } catch { /* ignore */ } onDone(false); } }), next),
		h("p", { class: "mdr-muted", text: "Seed content is AI-authored and unverified. Verify it with a teacher; corrections override it." })));

	void refreshSpeech().then(() => { if (step === 3) render(); });
	// Three tone questions, generated once so going back does not reshuffle them.
	for (let i = 0; i < 3; i++) primer.push({ question: makeQuestion("tone", Math.random) });
	render();
	void deps.refresh().then(() => { if (step === 3) render(); }).catch(() => {});
	return () => cleanup?.();
}
