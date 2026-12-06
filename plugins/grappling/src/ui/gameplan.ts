import { buildGamePlan, toMermaid, toOutline } from "../gameplan.ts";
import { App, copyText, mountButton } from "./app.ts";
import { h } from "./dom.ts";

/** One-page game-plan export: Mermaid source, a rendered diagram and a downloadable SVG. */
export function openGamePlan(app: App, signal: AbortSignal): void {
  app.ctx.ui.openSurface({
    background: "opaque",
    title: "Game plan export",
    content: (container, contentSignal) => {
      const plan = buildGamePlan(app.graph, app.state.mastery);
      const mermaid = toMermaid(app.graph, plan, app.state.mastery);
      const root = h("div", { class: "gr-gameplan" });
      container.append(root);
      root.append(h("h3", { text: "Your A-game" }), h("p", { class: "gr-muted", text: `${plan.nodes.length} positions and submissions, ${plan.edges.length} edges. Built from your declared game plus everything you have marked or shown evidence for. Dashed arrows are dilemmas: the opponent's reaction decides the branch.` }));
      const preview = h("div", { class: "gr-gameplan-preview" });
      const actions = h("div", { class: "gr-actions" });
      const copyHost = h("span"), outlineHost = h("span"), svgHost = h("span");
      actions.append(copyHost, outlineHost, svgHost);
      const source = h("textarea", { attrs: { readonly: "", rows: "8", "aria-label": "Mermaid source" } });
      source.value = mermaid;
      root.append(actions, preview, h("details", {}, h("summary", { text: "Mermaid source" }), source));
      const md = app.ctx.ui.mountMarkdown(preview, { text: "```mermaid\n" + mermaid + "\n```" }, { signal: contentSignal });
      mountButton(app, copyHost, { label: "Copy Mermaid", size: "sm", variant: "secondary", onClick: () => copyText(mermaid) }, contentSignal);
      mountButton(app, outlineHost, { label: "Copy text outline", size: "sm", variant: "outline", onClick: () => copyText(toOutline(app.graph, plan)) }, contentSignal);
      mountButton(app, svgHost, {
        label: "Download SVG", size: "sm", variant: "outline",
        onClick: () => {
          const svgEl = preview.querySelector("svg");
          if (!svgEl) throw new Error("The diagram has not rendered yet.");
          const xml = new XMLSerializer().serializeToString(svgEl);
          const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
          const a = h("a", { attrs: { href: url, download: "grappling-game-plan.svg" } });
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        },
      }, contentSignal);
      return () => { md.dispose(); root.remove(); };
    },
  }, { signal });
}
