/** Covered recall: prompt → the learner says or types an answer → reveal → rate. No answer on screen first. */
import type { PluginDictationHandle } from "learnharness-plugin-api";
import { itemName } from "../../graph.ts";
import type { GraphEdge, GraphNode } from "../../types.ts";
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";

function answerFor(app: App, id: string): HTMLElement {
  const ix = app.graph;
  const node = ix.node.get(id);
  const edge = ix.edge.get(id);
  const out = h("div", { class: "gr-recall-answer-body" });
  if (node) nodeAnswer(app, node, out);
  else if (edge) edgeAnswer(app, edge, out);
  else out.append(h("p", { class: "gr-muted", text: "This item is not in the merged graph yet." }));
  return out;
}

function nodeAnswer(app: App, node: GraphNode, out: HTMLElement): void {
  if (node.kind === "submission") {
    out.append(
      h("p", {}, h("strong", { text: "Control: " }), node.controlPrerequisites.join("; ")),
      h("p", {}, h("strong", { text: "Mechanism: " }), node.mechanism),
      h("p", {}, h("strong", { text: "Early counter: " }), node.earlyCounter),
      h("p", {}, h("strong", { text: "Late escape: " }), node.lateEscape),
    );
    return;
  }
  if (node.kind === "principle") {
    out.append(h("p", { text: node.summary }));
    const uses = app.graph.graph.edges.filter(e => e.principles.includes(node.id));
    if (uses.length) out.append(h("p", { class: "gr-muted", text: `Used by ${uses.length} edge(s), for example ${uses.slice(0, 4).map(e => itemName(app.graph, e.id)).join(", ")}.` }));
    return;
  }
  out.append(h("p", { text: node.summary }));
  if (node.keyPoints?.length) out.append(h("ul", {}, ...node.keyPoints.map(k => h("li", { text: k }))));
  const exits = (app.graph.out.get(node.id) ?? []).filter(e => e.kind === "dilemma" || ["escape", "sweep", "retention", "transition", "pass", "back-take", "submission-entry"].includes(e.type));
  if (exits.length) {
    out.append(h("p", { class: "gr-muted", text: "Best exits / advances:" }),
      h("ul", {}, ...exits.slice(0, 4).map(e => h("li", { text: `${e.kind === "dilemma" ? `if they ${e.reaction}` : e.name}: ${e.summary}` }))));
  }
}

function edgeAnswer(app: App, edge: GraphEdge, out: HTMLElement): void {
  out.append(
    h("p", {}, h("strong", { text: `${itemName(app.graph, edge.from)} → ${itemName(app.graph, edge.to)}. ` }), edge.summary),
    h("p", { class: "gr-muted", text: edge.kind === "dilemma" ? `The opponent's reaction is the cue: ${edge.reaction}.` : `Type: ${edge.type}.` }),
  );
  if (edge.principles.length) out.append(h("p", { class: "gr-muted", text: `Principles: ${edge.principles.map(p => itemName(app.graph, p)).join(", ")}.` }));
}

function promptFor(app: App, id: string): string {
  const ix = app.graph;
  const node = ix.node.get(id);
  const edge = ix.edge.get(id);
  if (node?.kind === "submission") return `Without looking: what are the control prerequisites, the mechanism, and the early counter for ${node.name}?`;
  if (node?.kind === "position") return `Without looking: what are your two best exits from ${node.name}, and what does each require?`;
  if (node?.kind === "principle") return `Without looking: what does ${node.name} mean, and where do you use it?`;
  if (edge?.kind === "dilemma") return `They ${edge.reaction}. What does that open, and why is it the right branch?`;
  if (edge) return `Without looking: what does ${edge.name} require, and what does it expose if it fails?`;
  return `Without looking: explain ${id}.`;
}

/**
 * An inline covered recall card. The prompt is visible, the answer is not until
 * the learner commits a retrieval attempt (typed or dictated), then they rate it.
 */
export function coveredRecall(app: App, id: string, signal: AbortSignal, opts: { onRated?: () => void } = {}): HTMLElement {
  const el = h("section", { class: "gr-recall-card", attrs: { "aria-label": "Covered recall" } });
  const title = h("div", { class: "gr-recall-head" }, h("span", { class: "gr-kicker", text: "Covered recall" }), h("strong", { text: itemName(app.graph, id) }));
  const prompt = h("p", { class: "gr-recall-prompt", text: promptFor(app, id) });
  const area = h("textarea", { class: "gr-recall-input", attrs: { rows: "2", placeholder: "Say or type your answer before revealing…", "aria-label": "Your recall answer" } });
  const micHost = h("span");
  const actionRow = h("div", { class: "gr-actions" });
  const revealHost = h("span"), skipHost = h("span");
  actionRow.append(revealHost, micHost, skipHost);
  const revealed = h("div", { class: "gr-recall-revealed", attrs: { hidden: "" } });
  el.append(title, prompt, area, actionRow, revealed);

  let dict: PluginDictationHandle | null = null;
  try {
    dict = app.ctx.ui.mountDictation(micHost, {
      onTranscript: text => { area.value = `${area.value}${area.value ? " " : ""}${text}`; },
    }, { signal });
  } catch { dict = null; }
  signal.addEventListener("abort", () => dict?.dispose(), { once: true });

  const reveal = () => {
    dict?.cancel();
    revealed.removeAttribute("hidden");
    revealHost.replaceChildren();
    skipHost.replaceChildren();
    micHost.replaceChildren();
    revealed.replaceChildren(
      h("div", { class: "gr-recall-answer" }, h("div", { class: "gr-kicker", text: "Model answer" }), answerFor(app, id)),
    );
    const rates = h("div", { class: "gr-actions gr-recall-rates" }, h("span", { class: "gr-muted", text: "How did that retrieval feel?" }));
    const rateHosts: HTMLElement[] = [];
    for (const [label, rating] of [["Forgot", 1], ["Hard", 2], ["Got it", 3], ["Easy", 4]] as const) {
      const host = h("span");
      rateHosts.push(host);
      rates.append(host);
      mountButton(app, host, {
        label, size: "sm", variant: rating >= 3 ? "secondary" : "outline",
        onClick: async () => {
          await app.ctx.call("mastery.review", { id, rating, kind: "review" });
          await app.refresh();
          const due = app.view(id)?.due;
          rates.replaceChildren(h("p", { class: "gr-muted", text: `Recorded.${due ? ` Next due ${new Date(due).toLocaleDateString()}.` : ""}` }));
          opts.onRated?.();
        },
      }, signal);
    }
    revealed.append(rates);
  };
  mountButton(app, revealHost, { label: "Reveal answer", size: "sm", variant: "secondary", onClick: reveal }, signal);
  mountButton(app, skipHost, { label: "I don't know", size: "xs", variant: "ghost", title: "Reveal and rate it as forgotten", onClick: reveal }, signal);
  return el;
}
