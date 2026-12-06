import HanziWriter from "hanzi-writer";
import type { Deps } from "./context.ts";
import { h } from "./dom.ts";

export interface WriterHandle {
	element: HTMLElement;
	animate(): Promise<void>;
	/** Hand-writing quiz. Resolves with the number of mistakes (stroke attempts rejected) when finished. */
	quiz(options?: { onMistake?: (total: number) => void }): Promise<{ mistakes: number }>;
	showOutline(show: boolean): void;
	reveal(): void;
	hide(): void;
	dispose(): void;
}

export class MissingStrokeData extends Error {}

function themeColor(el: HTMLElement, variable: string, fallback: string): string {
	return getComputedStyle(el).getPropertyValue(variable).trim() || fallback;
}

/** Create a Hanzi Writer for one character. Stroke data comes from the backend (bundled starter set or the
 * downloaded pack); the renderer never fetches remote data. Rejects with MissingStrokeData when unavailable. */
export async function createWriter(deps: Deps, char: string, options: { size?: number; large?: boolean; showOutline?: boolean; showCharacter?: boolean } = {}): Promise<WriterHandle> {
	const data = await deps.call<unknown | null>("char.strokes", { char });
	if (!data) throw new MissingStrokeData(`No stroke data for ${char}. Download the stroke pack in Library → Full data.`);
	const size = options.size ?? (options.large ? 300 : 220);
	const element = h("div", { class: `mdr-writer${options.large ? " mdr-writer-lg" : ""}`, role: "img", "aria-label": `Stroke order for ${char}`, style: `width:${size}px;height:${size}px` });
	const color = themeColor(element, "--foreground", "#e6e6e6");
	const outline = themeColor(element, "--border", "#434343");
	const writer = HanziWriter.create(element, char, {
		width: size, height: size, padding: 12,
		showOutline: options.showOutline ?? true, showCharacter: options.showCharacter ?? true,
		strokeColor: color, outlineColor: outline, drawingColor: color, highlightColor: "#60a5fa", radicalColor: "#f59e0b",
		strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250, drawingWidth: 18,
		charDataLoader: (_c, onComplete) => onComplete(data as never),
	});
	let disposed = false;
	return {
		element,
		animate() {
			const { promise, resolve } = Promise.withResolvers<void>();
			void writer.animateCharacter({ onComplete: () => resolve() });
			return promise;
		},
		quiz(quizOptions = {}) {
			const { promise, resolve } = Promise.withResolvers<{ mistakes: number }>();
			let mistakes = 0;
			void writer.quiz({
				showHintAfterMisses: 2, leniency: 1.2,
				onMistake: () => { mistakes++; quizOptions.onMistake?.(mistakes); },
				onComplete: summary => resolve({ mistakes: summary.totalMistakes }),
			});
			return promise;
		},
		showOutline(show) { if (show) void writer.showOutline(); else void writer.hideOutline(); },
		reveal() { void writer.cancelQuiz(); void writer.showCharacter(); },
		hide() { void writer.hideCharacter(); },
		dispose() { if (!disposed) { disposed = true; void writer.cancelQuiz(); element.replaceChildren(); } },
	};
}
