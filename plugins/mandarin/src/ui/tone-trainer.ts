import { calibrateRange, extractContour, scoreContour, scorePhrase, targetContour, toChaoLevel, type PitchFrame, type PitchRange, type ToneScore } from "../pitch.ts";
import { CHAO, applySandhi, splitPinyin, withTone, type Tone } from "../pinyin.ts";
import { exemplar, TONE_SYLLABLES } from "../drills.ts";
import { plotSvg } from "../tone-plot.ts";
import type { Deps } from "./context.ts";
import { clear, errorText, h, svg } from "./dom.ts";
import { recordChunks, rotateVoice } from "./shared.ts";
import { startPitchRecording, type Recording } from "./recorder.ts";

export interface TrainerTarget {
	/** Shown above the plot, e.g. "nǐ hǎo → ní hǎo". */
	label: string;
	/** Text for the model recording. */
	speak: string;
	/** Surface tones per syllable. */
	tones: Tone[];
}

export interface TrainerResult { score: number; pass: boolean; detail: ToneScore[] }

/** Build the target for one syllable in isolation. */
export function syllableTarget(base: string, tone: Tone): TrainerTarget {
	return { label: `${withTone(base, tone)}  (Chao ${CHAO[tone as 1 | 2 | 3 | 4]})`, speak: exemplar(base, tone) ?? base, tones: [tone] };
}
/** Build the target for a hanzi phrase with citation pinyin: sandhi is applied to get spoken tones. */
export function phraseTarget(hanzi: string, pinyin: string): TrainerTarget {
	const citation = splitPinyin(pinyin);
	const { tones } = applySandhi(citation, [...hanzi]);
	const spoken = citation.map((s, i) => withTone(s, tones[i]!)).join(" ");
	return { label: spoken === citation.join(" ") ? `${hanzi}  ${spoken}` : `${hanzi}  ${citation.join(" ")} → said ${spoken}`, speak: hanzi, tones };
}

export function targetLevels(tones: Tone[], points = 24): number[] {
	return tones.flatMap((tone, i) => targetContour(tone, { next: tones[i + 1], previous: tones[i - 1] }, points));
}

/** Score captured frames against a target. Returns null when no usable voiced stretch was captured. */
export function scoreRecording(frames: PitchFrame[], range: PitchRange, tones: Tone[]): { learner: number[]; result: TrainerResult } | null {
	const points = 24;
	const contour = extractContour(frames, range, points * tones.length);
	if (!contour) return null;
	if (tones.length === 1) {
		const score = scoreContour(contour.levels, targetContour(tones[0]!, {}, points), tones[0]!);
		return { learner: contour.levels, result: { score: score.score, pass: score.pass, detail: [score] } };
	}
	const detail = scorePhrase(contour.levels, tones);
	const score = Math.round(detail.reduce((s, d) => s + d.score, 0) / detail.length);
	return { learner: contour.levels, result: { score, pass: detail.every(d => d.pass) && score >= 70, detail } };
}

/** Calibration card: record a low→high glide and store the speaker's range. */
export function mountCalibration(container: HTMLElement, deps: Deps, onDone: (range: PitchRange) => void): () => void {
	const status = h("p", { class: "mdr-muted", role: "status" });
	const meter = h("div", { class: "mdr-meter", "aria-hidden": "true" }, h("span", {}));
	const button = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "Calibrate" });
	let recording: Recording | null = null;
	const range = deps.state.settings.calibration;
	const describe = (r: PitchRange | undefined) => (r ? `Your range: ${Math.round(r.lowHz)}–${Math.round(r.highHz)} Hz (bottom = Chao 1, top = Chao 5).` : "Not calibrated yet. Contours are drawn relative to your own comfortable range.");
	status.textContent = describe(range);
	button.addEventListener("click", async () => {
		if (recording) { recording.stop(); return; }
		try {
			status.textContent = "Say a long “aaaa”, sliding from your lowest comfortable pitch up to your highest. Stop when done.";
			button.textContent = "Stop";
			recording = await startPitchRecording({
				signal: deps.signal, maxSeconds: 8, silenceSeconds: 1.0, minVoicedFrames: 20,
				onFrame: frame => { (meter.firstElementChild as HTMLElement).style.width = `${Math.min(100, frame.rms * 600)}%`; },
			});
			const frames = await recording.done;
			recording = null;
			button.textContent = "Calibrate";
			(meter.firstElementChild as HTMLElement).style.width = "0";
			if (deps.signal.aborted) return;
			const found = calibrateRange(frames);
			if (!found) { status.textContent = "Could not hear a clear glide of at least 3 semitones. Try again, closer to the mic, with a steady voiced “aaaa”."; return; }
			await deps.call("calibration.set", { range: found });
			deps.state.settings.calibration = found;
			status.textContent = describe(found);
			onDone(found);
		} catch (error) {
			recording = null;
			button.textContent = "Calibrate";
			status.textContent = errorText(error);
			status.setAttribute("role", "alert");
		}
	});
	container.append(h("div", { class: "mdr-section" }, h("h3", { class: "mdr-h3", text: "1 · Calibrate your range" }), h("p", { class: "mdr-muted", text: "Everyone's pitch range differs. Tone shapes are judged on a 1–5 scale relative to yours, so a deep voice and a high voice get the same target." }), button, meter, status));
	return () => recording?.stop();
}

/** Plot + hear + record + score for one fixed target. */
export function mountRecordPanel(container: HTMLElement, deps: Deps, target: TrainerTarget, onResult?: (result: TrainerResult) => void, options: { hear?: boolean } = {}): { update(target: TrainerTarget): void; dispose(): void } {
	let current = target;
	let learner: number[] | undefined;
	let failed = false;
	let recording: Recording | null = null;
	const plot = h("div", { class: "mdr-plot-box" });
	const label = h("p", { class: "mdr-prompt" });
	const status = h("p", { class: "mdr-muted", role: "status" });
	const result = h("div", { "aria-live": "polite" });
	const hear = h("button", { type: "button", class: "mdr-btn", text: "🔊 Hear it", onClick: () => { const voice = rotateVoice(deps, "tone-trainer"); void deps.speak(current.speak, voice ? { voice } : {}); } });
	const record = h("button", { type: "button", class: "mdr-btn mdr-primary", text: "● Record" });
	const meter = h("div", { class: "mdr-meter", "aria-hidden": "true" }, h("span", {}));

	const draw = (live?: number[]) => {
		clear(plot);
		plot.append(svg(plotSvg({ target: targetLevels(current.tones), learner, failed, live, syllables: current.tones.length, label: `Target contour for ${current.label}` })));
	};
	const range = () => deps.state.settings.calibration;
	record.addEventListener("click", async () => {
		if (recording) { recording.stop(); return; }
		const r = range();
		if (!r) { status.textContent = "Calibrate your range first (step 1)."; return; }
		try {
			learner = undefined; clear(result); draw();
			status.textContent = "Listening… say it, then pause.";
			record.textContent = "■ Stop";
			recording = await startPitchRecording({
				signal: deps.signal, maxSeconds: 3 + current.tones.length,
				onFrame: (frame, all) => {
					(meter.firstElementChild as HTMLElement).style.width = `${Math.min(100, frame.rms * 600)}%`;
					const live = all.filter(f => f.voiced).slice(-120).map(f => toChaoLevel(f.hz, r));
					draw(live.length > 1 ? live : undefined);
				},
			});
			const frames = await recording.done;
			recording = null;
			record.textContent = "● Record";
			(meter.firstElementChild as HTMLElement).style.width = "0";
			if (deps.signal.aborted) return;
			const scored = scoreRecording(frames, r, current.tones);
			if (!scored) { learner = undefined; draw(); status.textContent = "I did not hear a clear voiced sound. Speak up a little and avoid whispering."; return; }
			learner = scored.learner; failed = !scored.result.pass; draw();
			status.textContent = "";
			showResult(scored.result);
			onResult?.(scored.result);
			void recordChunks(deps, [current.speak], {
				channel: "say", source: "drill",
				outcome: scored.result.pass ? "pass" : scored.result.score >= 50 ? "hard" : "fail",
				confidence: Math.max(0, Math.min(1, scored.result.score / 100)),
			});
		} catch (error) {
			recording = null; record.textContent = "● Record";
			status.textContent = errorText(error);
		}
	});
	const showResult = (r: TrainerResult) => {
		clear(result);
		result.append(h("div", { class: "mdr-big-score", text: `${r.score}/100 ${r.pass ? "✓" : ""}` }));
		const list = h("ul", { class: "mdr-feedback" });
		r.detail.forEach((d, i) => {
			const word = current.tones.length > 1 ? `Syllable ${i + 1}: ` : "";
			list.append(h("li", { text: `${word}${d.score}/100 · shape ${Math.round(d.shape * 100)}% · height ${Math.round(d.height * 100)}% · sounded like tone ${d.heardAs}` }));
			for (const f of d.feedback) list.append(h("li", { class: "mdr-muted", text: f }));
		});
		result.append(list);
	};
	label.textContent = current.label;
	draw();
	container.append(label, plot, h("div", { class: "mdr-actions" }, options.hear === false ? null : hear, record), meter, status, result);
	return {
		update(next) { current = next; learner = undefined; failed = false; label.textContent = next.label; clear(result); status.textContent = ""; draw(); },
		dispose() { recording?.stop(); },
	};
}

const TONE_NAMES: Record<number, string> = { 1: "1 · high level (55)", 2: "2 · rising (35)", 3: "3 · dipping (214)", 4: "4 · falling (51)" };
const PHRASES: [string, string][] = [["你好", "nǐ hǎo"], ["谢谢", "xièxie"], ["妈妈", "māma"], ["老师", "lǎoshī"], ["再见", "zàijiàn"], ["朋友", "péngyou"], ["不是", "bù shì"], ["一个", "yī gè"], ["很好", "hěn hǎo"], ["学生", "xuésheng"]];

/** The full Speak workflow: calibrate, choose a target, record and score. */
export function mountToneTrainer(container: HTMLElement, deps: Deps): () => void {
	const cleanups: (() => void)[] = [];
	const calibrationBox = h("div", {});
	cleanups.push(mountCalibration(calibrationBox, deps, () => {}));
	const mode = h("select", { class: "mdr-input", "aria-label": "Practice mode" }, h("option", { value: "syllable", text: "Single syllable" }), h("option", { value: "phrase", text: "Two-syllable phrase (with sandhi)" }));
	const syllable = h("select", { class: "mdr-input", "aria-label": "Syllable" }, TONE_SYLLABLES.map(s => h("option", { value: s, text: s })));
	const tone = h("select", { class: "mdr-input", "aria-label": "Tone" }, ([1, 2, 3, 4] as Tone[]).map(t => h("option", { value: String(t), text: TONE_NAMES[t]! })));
	const phrase = h("select", { class: "mdr-input", "aria-label": "Phrase", hidden: true }, PHRASES.map(([hz, py]) => h("option", { value: hz, text: `${hz}  ${py}` })));
	const panelBox = h("div", {});
	const choose = (): TrainerTarget => {
		if (mode.value === "phrase") { const [hz, py] = PHRASES.find(p => p[0] === phrase.value)!; return phraseTarget(hz, py); }
		return syllableTarget(syllable.value, Number(tone.value) as Tone);
	};
	const panel = mountRecordPanel(panelBox, deps, choose());
	cleanups.push(() => panel.dispose());
	const sync = () => {
		const phraseMode = mode.value === "phrase";
		syllable.hidden = tone.hidden = phraseMode;
		phrase.hidden = !phraseMode;
		panel.update(choose());
	};
	for (const el of [mode, syllable, tone, phrase]) el.addEventListener("change", sync);
	container.append(
		calibrationBox,
		h("div", { class: "mdr-section" },
			h("h3", { class: "mdr-h3", text: "2 · Say it and compare" }),
			h("p", { class: "mdr-muted", text: "Hear the model, record yourself, and see your pitch contour over the target. Scoring runs locally in your browser: no audio leaves this page and no model is used. Target contours: 55 / 35 / 214 (21 before another syllable) / 51; the neutral tone follows the syllable before it." }),
			h("div", { class: "mdr-toolbar" }, mode, syllable, tone, phrase),
			panelBox),
	);
	return () => { for (const c of cleanups) c(); };
}
