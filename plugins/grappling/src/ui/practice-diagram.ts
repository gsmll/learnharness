import type { LearnerRole } from "../practice/contract.ts";
import { h, svg } from "./dom.ts";

/** A small schematic of who is where: not an anatomy drawing, just enough to anchor "you" and "opponent" in a position. */
export function positionDiagram(positionName: string, role: LearnerRole): SVGSVGElement {
  const you = "#4c8dff", opp = "#f0a020";
  const label = (x: number, y: number, t: string, color: string) => {
    const el = svg("text", { x, y, "text-anchor": "middle", class: "grp-diagram-label", fill: color });
    el.textContent = t;
    return el;
  };
  const root = svg("svg", { viewBox: "0 0 200 104", class: "grp-diagram", role: "img", "aria-label": `${role === "neutral" ? "Both on your feet" : role === "top" ? "You are on top" : "You are on the bottom"}: ${positionName}` });
  if (role === "neutral") {
    const stand = (x: number, color: string) => svg("g", { fill: color }, svg("circle", { cx: x, cy: 24, r: 8 }), svg("rect", { x: x - 8, y: 34, width: 16, height: 46, rx: 8 }));
    root.append(
      svg("line", { x1: 62, y1: 50, x2: 138, y2: 50, stroke: "currentColor", "stroke-width": 2, "stroke-dasharray": "3 4", opacity: 0.5 }),
      stand(55, you), stand(145, opp), label(55, 96, "You", you), label(145, 96, "Opponent", opp),
    );
  } else {
    const lie = (x: number, y: number, color: string) => svg("g", { fill: color }, svg("circle", { cx: x, cy: y, r: 8 }), svg("rect", { x: x + 6, y: y - 8, width: 72, height: 16, rx: 8 }));
    const top = svg("g", { fill: role === "top" ? you : opp }, svg("circle", { cx: 70, cy: 22, r: 8 }), svg("rect", { x: 66, y: 32, width: 78, height: 18, rx: 9 }));
    const bottom = lie(46, 66, role === "bottom" ? you : opp);
    root.append(bottom, top, label(36, 92, role === "bottom" ? "You" : "Opponent", role === "bottom" ? you : opp), label(110, 18, role === "top" ? "You" : "Opponent", role === "top" ? you : opp));
  }
  return root;
}

/** The situation card shared by the three editors and their submitted views. */
export function situationCard(rows: [string, string][], diagram?: SVGSVGElement): HTMLElement {
  const dl = h("dl", { class: "grp-facts" });
  for (const [k, v] of rows) if (v) dl.append(h("dt", { text: k }), h("dd", { text: v }));
  return h("div", { class: "grp-situation" }, diagram, dl);
}
