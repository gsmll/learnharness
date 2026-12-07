/** Collision-avoiding placement of edge labels on the Map. Pure geometry, no DOM, so it can be unit tested. */
export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
export interface LabelRequest { id: string; a: Pt; b: Pt; text: string }
export interface PlacedLabel { id: string; x: number; y: number; text: string; box: Box }

export const MAX_LABEL_CHARS = 38;
const FRACTIONS = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8];

export function truncate(text: string, max = MAX_LABEL_CHARS): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}
/** World-space font size of an edge label at zoom `k` (mirrors the CSS clamp in styles.css). */
export function labelFont(k: number): number { return Math.min(26, Math.max(10, 10 / k)); }

export function overlaps(p: Box, q: Box, pad = 2): boolean {
  return p.x < q.x + q.w + pad && q.x < p.x + p.w + pad && p.y < q.y + q.h + pad && q.y < p.y + p.h + pad;
}

/** Greedy, deterministic: labels go in the given order, each at the first spot along its edge (nudged above or below it) that overlaps no placed label or obstacle. A label with no free spot is left out (the edge still shows it on hover). */
export function placeLabels(requests: LabelRequest[], obstacles: Box[], k: number, maxChars = MAX_LABEL_CHARS): { placed: PlacedLabel[]; skipped: string[] } {
  const font = labelFont(k);
  const h = font * 1.25;
  const taken: Box[] = [...obstacles];
  const placed: PlacedLabel[] = [];
  const skipped: string[] = [];
  for (const r of requests) {
    const text = truncate(r.text, maxChars);
    const w = text.length * font * 0.6;
    const dx = r.b.x - r.a.x, dy = r.b.y - r.a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len; // unit normal
    let spot: Box | undefined;
    search: for (const nudge of [0, -1, 1, -2, 2]) {
      for (const f of FRACTIONS) {
        const cx = r.a.x + dx * f + nx * nudge * h, cy = r.a.y + dy * f + ny * nudge * h - (nudge === 0 ? font * 0.45 : 0);
        const box = { x: cx - w / 2, y: cy - h / 2, w, h };
        if (!taken.some(t => overlaps(box, t))) { spot = box; break search; }
      }
    }
    if (!spot) { skipped.push(r.id); continue; }
    taken.push(spot);
    placed.push({ id: r.id, text, x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 + font * 0.35, box: spot });
  }
  return { placed, skipped };
}
