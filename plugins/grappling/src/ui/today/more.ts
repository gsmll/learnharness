/** More: the low-frequency tabs live here so Today, Study, Roll, Map and Log stay one row. */
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";

export function mountMore(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const root = h("div", { class: "gr-more" });
  container.append(root);
  root.append(
    h("h2", { text: "More" }),
    h("p", { class: "gr-muted", text: "Library is the reference and the curriculum; Spar is the open-ended text roll. The core loop is Today, Study, Roll, Map and Log." }),
  );
  const grid = h("div", { class: "gr-more-grid" });
  root.append(grid);
  const card = (title: string, body: string, label: string, go: () => void) => {
    const el = h("article", { class: "gr-card gr-more-card" }, h("h3", { text: title }), h("p", { class: "gr-muted", text: body }));
    const host = h("div", { class: "gr-actions" });
    el.append(host);
    mountButton(app, host, { label, size: "default", variant: "secondary", onClick: go }, signal);
    return el;
  };
  grid.append(
    card("Library", "Every submission by family with its four attributes, legality, entries and dilemma pivots; the curriculum with the recognition track and the dilemma systems; game-plan export.", "Open Library", () => app.go("library")),
    card("Spar", "A text roll against a model opponent that always plays the highest-percentage counter and never concedes a finish on the first attempt. Ends in a simulated debrief.", "Open Spar", () => app.go("spar")),
    card("Settings", "Ruleset, gi/no-gi, belt, weight and your current game live in the header gear. The game text seeds placement and the relevance ranking.", "Back to Today", () => app.go("today")),
  );
  return () => root.remove();
}
