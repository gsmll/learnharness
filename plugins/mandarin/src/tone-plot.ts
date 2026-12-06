/** Pure SVG rendering of tone contours (Chao 1–5 scale). Numbers only are interpolated into markup. */

export interface PlotOptions {
	width?: number;
	height?: number;
	/** Target Chao-level contour (equal time spacing). Drawn as a thick band. */
	target?: number[];
	/** Learner contour in Chao levels; NaN breaks the line. */
	learner?: number[];
	/** Highlight the learner line as failing (red). */
	failed?: boolean;
	/** Syllable count; draws vertical dividers when > 1. */
	syllables?: number;
	/** Live (in-progress) contour, drawn thin. */
	live?: number[];
	label?: string;
}

const PAD = { left: 26, right: 10, top: 10, bottom: 12 };
const MIN_LEVEL = 0.5, MAX_LEVEL = 5.5;

/** Map level/time samples to SVG coordinates; out-of-range levels are clamped for display. */
export function plotPoints(levels: number[], width: number, height: number): ([number, number] | null)[] {
	const w = width - PAD.left - PAD.right, h = height - PAD.top - PAD.bottom;
	return levels.map((level, i) => {
		if (!Number.isFinite(level)) return null;
		const clamped = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level));
		const x = PAD.left + (levels.length === 1 ? 0 : (i / (levels.length - 1)) * w);
		const y = PAD.top + ((MAX_LEVEL - clamped) / (MAX_LEVEL - MIN_LEVEL)) * h;
		return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
	});
}

/** SVG path data for a contour; gaps start a new subpath. Empty string when nothing is drawable. */
export function contourPath(levels: number[], width: number, height: number): string {
	let d = "", pen = false;
	for (const point of plotPoints(levels, width, height)) {
		if (!point) { pen = false; continue; }
		d += `${pen ? "L" : "M"}${point[0]} ${point[1]} `;
		pen = true;
	}
	return d.trim();
}

export function plotSvg(options: PlotOptions = {}): string {
	const { width = 480, height = 260, target, learner, live, failed, syllables = 1, label } = options;
	const grid = [1, 2, 3, 4, 5].map(level => {
		const y = plotPoints([level], width, height)[0]![1];
		return `<line class="grid" x1="${PAD.left}" x2="${width - PAD.right}" y1="${y}" y2="${y}"/><text class="grid-label" x="${PAD.left - 8}" y="${y + 3}" text-anchor="end">${level}</text>`;
	}).join("");
	const dividers = syllables > 1 ? Array.from({ length: syllables - 1 }, (_, i) => {
		const x = PAD.left + ((i + 1) / syllables) * (width - PAD.left - PAD.right);
		return `<line class="grid" x1="${x}" x2="${x}" y1="${PAD.top}" y2="${height - PAD.bottom}" stroke-dasharray="3 4"/>`;
	}).join("") : "";
	const path = (levels: number[] | undefined, cls: string) => {
		const d = levels?.length ? contourPath(levels, width, height) : "";
		return d ? `<path class="${cls}" d="${d}"/>` : "";
	};
	const title = label ? `<title>${label.replace(/[&<>"]/g, "")}</title>` : "";
	return `<svg class="mdr-plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${(label ?? "Pitch contour").replace(/[&<>"]/g, "")}" xmlns="http://www.w3.org/2000/svg">${title}${grid}${dividers}${path(target, "target")}${path(learner, failed ? "learner learner-bad" : "learner")}${path(live, "live")}</svg>`;
}
