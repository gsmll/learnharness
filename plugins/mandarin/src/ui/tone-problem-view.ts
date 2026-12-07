import type { PluginFrontendContext, PluginProblemRenderer } from "learnharness-plugin-api";
import { extractContour, scorePhrase, type PitchRange } from "../pitch.ts";
import { splitPinyin, stripTone } from "../pinyin.ts";
import { expectedTones, type ToneObservations, type TonePayload, type ToneSubmission } from "../tone-problem.ts";
import { h, put } from "./dom.ts";
import { startPitchRecording } from "./recorder.ts";

const TONE_LABEL = ["", "1 ˉ", "2 ˊ", "3 ˇ", "4 ˋ", "· neutral"];
const recorded = new Set<string>();

/** A submitted tone problem is a real retrieval: write it into the learner model as a hear (or say) result. */
async function recordToneProblem(ctx: PluginFrontendContext, payload: TonePayload, submission: ToneSubmission, result: ToneObservations, problemId: string) {
	if (recorded.has(problemId)) return;
	recorded.add(problemId);
	try {
		const chunks = await ctx.call<{ items: { id: string }[] }>("items.forChunks", { chunks: [payload.hanzi] });
		const correct = result.perSyllable.length > 0 && result.perSyllable.every(s => s.correct);
		const some = result.perSyllable.some(s => s.correct);
		const confidence = Math.max(0, Math.min(1, (submission.pitch?.score ?? (100 * result.perSyllable.filter(s => s.correct).length) / Math.max(1, result.perSyllable.length)) / 100));
		for (const item of chunks.items) {
			await ctx.call("evidence.record", { itemId: item.id, channel: submission.pitch ? "say" : "hear", outcome: correct ? "pass" : some ? "hard" : "fail", confidence, source: "tone-problem" }).catch(() => {});
		}
	} catch { /* evidence is best effort; the problem result is still shown */ }
}

/** Problem renderer for `mandarin_tone`: choose a tone per syllable, or speak the phrase and let the plugin hear them. */
export function toneProblemRenderer(ctx: PluginFrontendContext): PluginProblemRenderer<TonePayload, ToneSubmission> {
	return {
		id: "mandarin_tone",
		supportedContractVersions: [1],
		mountSubmissionEditor(container, context) {
			const payload = context.input.payload;
			const syllables = splitPinyin(payload.pinyin);
			const picks: number[] = syllables.map(() => 0);
			let pitch: ToneSubmission["pitch"];
			let active = context.active;
			let stopRecording: (() => void) | null = null;
			const status = h("p", { class: "mdr-muted", role: "status" });
			const rows = syllables.map((syllable, index) => {
				const buttons = [1, 2, 3, 4, 5].map(tone => h("button", {
					type: "button", class: "mdr-btn", "aria-pressed": "false", text: TONE_LABEL[tone]!,
					onClick: () => { if (active) { picks[index] = tone; pitch = undefined; publish(); } },
				}));
				return { buttons, element: h("div", { class: "mdr-actions" }, h("strong", { text: stripTone(syllable).base, style: "min-width:4rem" }), buttons) };
			});
			const publish = () => {
				rows.forEach((row, i) => row.buttons.forEach((b, t) => b.setAttribute("aria-pressed", String(picks[i] === t + 1))));
				const ready = picks.every(p => p > 0);
				context.onChange(ready ? { status: "ready", value: { tones: picks, ...(pitch ? { pitch } : {}) } } : picks.some(p => p > 0) ? { status: "unready", value: { tones: picks } } : { status: "empty" });
			};
			const speak = h("button", { type: "button", class: "mdr-btn", text: "🎤 Say it instead", onClick: async () => {
				if (stopRecording) { stopRecording(); return; }
				try {
					const state = await ctx.call<{ settings: { calibration?: PitchRange } }>("state");
					const range = state.settings.calibration;
					if (!range) { status.textContent = "Calibrate your pitch range first: Mandarin → Sounds → Tone trainer."; return; }
					status.textContent = "Listening… say the phrase, then pause.";
					const recording = await startPitchRecording({ signal: context.signal, maxSeconds: 3 + syllables.length });
					stopRecording = recording.stop;
					speak.textContent = "■ Stop";
					const frames = await recording.done;
					stopRecording = null; speak.textContent = "🎤 Say it instead";
					const contour = extractContour(frames, range, 24 * syllables.length);
					if (!contour) { status.textContent = "I did not hear a clear voice. Try again."; return; }
					const { tones } = expectedTones(payload);
					const scored = scorePhrase(contour.levels, tones);
					scored.forEach((s, i) => { picks[i] = s.heardAs; });
					pitch = { score: Math.round(scored.reduce((a, s) => a + s.score, 0) / scored.length), syllables: scored.map(s => s.score) };
					status.textContent = `Heard tones ${scored.map(s => s.heardAs).join(" ")}. Adjust any you disagree with, then submit.`;
					publish();
				} catch (error) { stopRecording = null; speak.textContent = "🎤 Say it instead"; status.textContent = error instanceof Error ? error.message : String(error); }
			} });
			put(container, h("div", { class: "mdr" },
				h("div", { class: "mdr-hanzi-lg", lang: "zh-CN", text: payload.hanzi }),
				h("p", { class: "mdr-pinyin", text: payload.pinyin }),
				payload.context ? h("p", { class: "mdr-muted", text: payload.context }) : null,
				h("p", { class: "mdr-prompt", text: "Pick the tone you would say for each syllable, with sandhi applied." }),
				rows.map(r => r.element), h("div", { class: "mdr-actions" }, speak), status));
			return {
				update(props) {
					active = props.active;
					if (props.submission.status !== "empty") {
						const value = props.submission.value as { tones?: number[] };
						value.tones?.forEach((t, i) => { if (i < picks.length) picks[i] = t; });
						rows.forEach((row, i) => row.buttons.forEach((b, t) => b.setAttribute("aria-pressed", String(picks[i] === t + 1))));
					}
				},
				focus() { rows[0]?.buttons[0]?.focus(); },
				dispose() { stopRecording?.(); container.replaceChildren(); },
			};
		},
		mountSubmitted(container, context) {
			const result = context.processing && "result" in context.processing ? (context.processing.result as unknown as ToneObservations) : undefined;
			if (!result) { container.textContent = `Tones chosen: ${context.submission.tones.join(" ")}`; return; }
			void recordToneProblem(ctx, context.input.payload as TonePayload, context.submission, result, context.problemId);
			put(container, h("div", { class: "mdr" },
				h("p", { text: `${result.correctCount}/${result.perSyllable.length} syllables right${result.pitch ? ` · pitch score ${result.pitch.score}` : ""}` }),
				h("table", { class: "mdr-table" },
					h("thead", {}, h("tr", {}, ["Syllable", "You", "Expected", ""].map(t => h("th", { text: t })))),
					h("tbody", {}, result.perSyllable.map(s => h("tr", {}, h("td", { text: s.syllable }), h("td", { text: String(s.given) }), h("td", { text: `${s.expectedTone} (${s.expectedPinyin})${s.sandhi ? " sandhi" : ""}` }), h("td", { text: s.correct ? "✓" : "✗" }))))),
				result.sandhiNotes.length ? h("p", { class: "mdr-muted", text: result.sandhiNotes.join("; ") }) : null));
		},
	};
}
