import { itemName } from "../../graph.ts";
import type { OptionWire, PlayView, Reveal, ThreatWire } from "../../rpg/view.ts";
import type { Option } from "../../rpg/types.ts";
import { RULESET_LABEL } from "../../types.ts";
import { App, mountButton, STATE_COLOR } from "../app.ts";
import { h } from "../dom.ts";
import type { MasteryState } from "../../types.ts";
import { explainRow } from "./situation.ts";
import { gradePanel } from "./ladder.ts";
import { LABEL_TEXT, kindText, likelihoodWord, pctText, type PlayActions, type PlayState } from "./state.ts";

const FOG = "Unexplored position";

function likelihoodBar(o: OptionWire, mode: string): HTMLElement {
  if (o.holds) {
    const wrap = h("div", { class: "gr-odds gr-odds-hold", title: "Every success returns to this situation. It buys time; it does not advance the position." });
    wrap.append(h("span", { class: "gr-odds-text", text: "Buys time" }));
    if (o.partial > 0) wrap.append(h("span", { class: "gr-muted gr-small", text: `partial ${pctText(o.partial)}` }));
    return wrap;
  }
  const wrap = h("div", { class: "gr-odds", title: `${mode === "live" ? "Adjusted for the opponent level. " : "Authored odds against a resisting opponent. "}Clean success ${pctText(o.likelihood)}${o.partial ? `, partial ${pctText(o.partial)}` : ""}.` });
  const bar = h("div", { class: "gr-odds-bar", attrs: { role: "meter", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(o.likelihood * 100)), "aria-label": "Success likelihood" } });
  bar.append(h("span", { class: "gr-odds-ok", style: `width:${o.likelihood * 100}%` }), h("span", { class: "gr-odds-part", style: `width:${o.partial * 100}%` }));
  wrap.append(bar, h("span", { class: "gr-odds-text", text: `${likelihoodWord(o.likelihood)} · ${pctText(o.likelihood)}` }));
  return wrap;
}

/** The chosen option's mechanics, reusable after the commit and in the reveal card. */
export function optionFacts(app: App, op: Option): HTMLElement {
  const d = h("div", { class: "gr-opt-details gr-opt-facts" });
  if (op.requires.length) d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Requires" }), h("ul", {}, ...op.requires.map(r => h("li", { text: r })))));
  d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Risk" }), h("p", { text: op.risk })));
  d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Steps" }), h("ol", {}, ...op.steps.map(x => h("li", { text: x })))));
  if (op.graphId) d.append(h("div", { class: "gr-chips" }, h("button", { class: "gr-chip", attrs: { type: "button" }, text: `In the graph: ${itemName(app.graph, op.graphId)}`, on: { click: () => app.showOnMap(op.graphId!) } })));
  return d;
}

function outcomesList(app: App, o: OptionWire, actions: PlayActions, sig: AbortSignal, canWhatIf: boolean): HTMLElement {
  const ul = h("ul", { class: "gr-outcomes" });
  for (const x of o.outcomes) {
    const target = !x.authored ? "Not written yet" : x.targetName ?? FOG;
    const li = h("li", { class: `gr-outcome gr-lbl-${x.display}` },
      h("span", { class: "gr-lbl", text: LABEL_TEXT[x.display] }),
      h("span", { class: "gr-outcome-pct", text: pctText(x.probability) }),
      h("span", { class: "gr-outcome-text" }, x.outcome.opponentAction, h("span", { class: "gr-arrow", text: " → " }), h("span", { class: x.targetName ? "" : "gr-fog", text: target })));
    if (canWhatIf) {
      const host = h("span", { class: "gr-outcome-act" });
      li.append(host);
      mountButton(app, host, { label: "What if", size: "xs", variant: "ghost", title: "Explore: jump straight to this outcome", onClick: () => actions.choose(o.option.id, x.index) }, sig);
    }
    if (x.outcome.note && x.met) li.append(h("div", { class: "gr-outcome-note gr-muted", text: x.outcome.note }));
    ul.append(li);
  }
  return ul;
}

function optionDetails(app: App, o: OptionWire, view: PlayView, st: PlayState, actions: PlayActions, sig: AbortSignal): HTMLElement {
  const op = o.option;
  const d = h("div", { class: "gr-opt-details" });
  if (op.requires.length) d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Requires" }), h("ul", {}, ...op.requires.map(r => h("li", { text: r })))));
  d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Risk" }), h("p", { text: op.risk })));
  if (o.hint) d.append(h("p", { class: "gr-hint", text: o.hint }));
  d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: "Steps" }), h("ol", {}, ...op.steps.map(x => h("li", { text: x })))));
  d.append(h("div", { class: "gr-attr" }, h("div", { class: "gr-attr-title", text: view.run.mode === "explore" ? "Outcomes (pick one to see what if)" : "Outcomes" }), outcomesList(app, o, actions, sig, view.run.mode === "explore")));
  if (o.uncertain) d.append(h("p", { class: "gr-warn gr-warn-check", text: `Legality under ${RULESET_LABEL[view.run.ruleset]} is uncertain: check the current rulebook.` }));
  if (op.graphId) d.append(h("div", { class: "gr-chips" }, h("button", { class: "gr-chip", attrs: { type: "button" }, text: `In the graph: ${itemName(app.graph, op.graphId)}`, on: { click: () => app.showOnMap(op.graphId!) } })));
  d.append(explainRow(app, view, st, actions, op.id, sig));
  return d;
}

export function optionCard(app: App, o: OptionWire, index: number, view: PlayView, st: PlayState, actions: PlayActions, outer: AbortSignal, hidden = false): HTMLElement {
  const op = o.option;
  // Toggling details re-renders just this card, so its widgets get their own lifetime.
  const own = new AbortController();
  const sig = AbortSignal.any([outer, own.signal]);
  const open = !hidden && st.open.has(op.id);
  // Only flag threat answers when the opponent holds the initiative; elsewhere it is noise on most cards.
  const answering = o.answers.length > 0 && view.situation?.initiative !== "you";
  if (hidden) {
    const main = h("button", {
      class: "gr-opt-main gr-opt-hidden-main", attrs: { type: "button", "aria-keyshortcuts": index < 9 ? String(index + 1) : "", "aria-label": op.name },
      on: { click: () => void actions.choose(op.id) },
    });
    main.append(h("span", { class: "gr-opt-key", text: index < 9 ? String(index + 1) : "·" }), h("span", { class: "gr-opt-body" }, h("span", { class: "gr-opt-title" }, h("span", { class: "gr-opt-name", text: op.name }))));
    return h("article", { class: "gr-opt gr-opt-hidden", dataset: { option: op.id } }, main);
  }
  const el = h("article", { class: `gr-opt${open ? " gr-opt-open" : ""}${answering ? " gr-opt-answers" : ""}`, dataset: { option: op.id } });
  const main = h("button", {
    class: "gr-opt-main", attrs: { type: "button", "aria-keyshortcuts": index < 9 ? String(index + 1) : "", "aria-label": `${op.name}. ${o.holds ? "Buys time." : likelihoodWord(o.likelihood)}. Do it.` },
    on: { click: () => void actions.choose(op.id) },
  });
  main.append(
    h("span", { class: "gr-opt-key", text: index < 9 ? String(index + 1) : "·" }),
    h("span", { class: "gr-opt-body" },
      h("span", { class: "gr-opt-title" }, h("span", { class: "gr-opt-name", text: op.name }), h("span", { class: "gr-badge", text: kindText(op.kind) }),
        o.holds ? h("span", { class: "gr-badge gr-badge-hold", text: "buys time", title: "Every success stays in this situation: it does not advance." }) : null,
        answering ? h("span", { class: "gr-badge gr-badge-answer", text: "answers a threat", title: "This option answers a threat listed under Watch for." }) : null,
        o.uncertain ? h("span", { class: "gr-badge gr-badge-check", text: "check rules" }) : null,
        o.tried ? h("span", { class: "gr-badge gr-badge-tried", text: `tried ${o.tried}×`, title: view.run.mode === "live" ? `${o.success} worked, ${o.fail} failed in Live` : "Tried before" }) : null),
      h("span", { class: "gr-opt-why", text: op.rationale }),
      likelihoodBar(o, view.run.mode)),
  );
  if (o.masteryState && o.masteryState !== "unknown") main.querySelector(".gr-opt-key")!.setAttribute("style", `--mastery:${STATE_COLOR[o.masteryState as MasteryState]}`);
  const toggleHost = h("span", { class: "gr-opt-toggle" });
  el.append(main, toggleHost);
  mountButton(app, toggleHost, {
    label: open ? "Hide details" : "Details", size: "xs", variant: "ghost", title: "Requirements, risk, exact steps and every outcome",
    onClick: () => { if (st.open.has(op.id)) st.open.delete(op.id); else st.open.add(op.id); own.abort(); el.replaceWith(optionCard(app, o, index, view, st, actions, outer)); },
  }, sig);
  if (open) el.append(optionDetails(app, o, view, st, actions, sig));
  return el;
}

/** Moves that are illegal under the ruleset, or that a beginner might try and should not. */
export function dontSection(view: PlayView): HTMLElement | null {
  const items: HTMLElement[] = [];
  for (const x of view.illegal) {
    items.push(h("li", { class: "gr-dont" }, h("div", { class: "gr-dont-head" }, h("span", { class: "gr-dont-name", text: x.option.name }), h("span", { class: "gr-badge gr-badge-bad", text: "illegal" })),
      h("p", { text: x.reason }), h("p", { class: "gr-muted", text: `Unlock: switch to a ruleset where it is legal (now ${RULESET_LABEL[view.run.ruleset]}).` })));
  }
  for (const b of view.blocked) {
    items.push(h("li", { class: "gr-dont" }, h("div", { class: "gr-dont-head" }, h("span", { class: "gr-dont-name", text: b.name }), h("span", { class: `gr-badge gr-badge-${b.kind === "dangerous" || b.kind === "illegal" ? "bad" : "warn"}`, text: kindText(b.kind) })),
      h("p", { text: b.reason }), b.unlock ? h("p", { class: "gr-unlock" }, h("strong", { text: "Unlock: " }), b.unlock) : null));
  }
  if (!items.length) return null;
  return h("section", { class: "gr-block" }, h("h4", { class: "gr-h", text: "Don't" }), h("ul", { class: "gr-donts" }, ...items));
}

function threatCard(app: App, t: ThreatWire, total: number, view: PlayView, actions: PlayActions, sig: AbortSignal): HTMLElement {
  const share = total > 0 ? t.weight / total : 0;
  const el = h("li", { class: "gr-threat" },
    h("div", { class: "gr-threat-head" }, h("span", { class: "gr-threat-name", text: t.name }), h("span", { class: "gr-badge", text: `${pctText(share)} of the time` })),
    h("p", { class: "gr-threat-tell" }, h("strong", { text: "Tell: " }), t.tell),
    h("p", { class: "gr-muted" }, "If you let it happen: ", h("span", { class: t.seen ? "" : "gr-fog", text: t.seen ? t.targetName ?? t.to : FOG })),
  );
  if (t.answerNames.length) el.append(h("div", { class: "gr-chips" }, h("span", { class: "gr-muted", text: "Answers:" }), ...t.answerNames.map(n => h("span", { class: "gr-chip gr-chip-static", text: n }))));
  if (view.run.mode === "explore") {
    const host = h("span"); el.append(h("div", { class: "gr-actions" }, host));
    mountButton(app, host, { label: "What if they do this", size: "xs", variant: "ghost", onClick: () => actions.hesitate(t.id) }, sig);
  }
  return el;
}

export function threatSection(app: App, view: PlayView, actions: PlayActions, sig: AbortSignal): HTMLElement | null {
  if (!view.threats.length) return null;
  const total = view.threats.reduce((s, t) => s + t.weight, 0);
  const sec = h("section", { class: "gr-block" }, h("h4", { class: "gr-h", text: "Watch for" }), h("ul", { class: "gr-threats" }, ...view.threats.map(t => threatCard(app, t, total, view, actions, sig))));
  if (!view.options.some(o => o.option.kind === "wait")) {
    const host = h("span"); sec.append(h("div", { class: "gr-actions" }, host));
    mountButton(app, host, { label: "Hold still and let them act", size: "sm", variant: "outline", title: "Hesitating hands the opponent the first move, weighted by what they usually do here.", onClick: () => actions.hesitate() }, sig);
  }
  return sec;
}

/** The animated "what just happened" strip: opponent action → next situation, the decision grade and a short note. */
export function revealCard(app: App, r: Reveal, view: PlayView, actions: PlayActions, st: PlayState, sig: AbortSignal): HTMLElement {
  const el = h("section", { class: `gr-reveal gr-lbl-${r.label}`, attrs: { role: "status" } });
  el.append(
    h("div", { class: "gr-reveal-head" },
      h("span", { class: "gr-lbl", text: LABEL_TEXT[r.label] }), h("span", { class: "gr-reveal-move", text: r.optionName }),
      h("span", { class: "gr-reveal-mode gr-muted", text: r.mode === "live" ? "Live" : "Explore" })),
    h("p", { class: "gr-reveal-line" }, r.opponentAction.charAt(0).toUpperCase() + r.opponentAction.slice(1), h("span", { class: "gr-arrow", text: " → " }),
      h("strong", { text: r.advanced ? r.toName ?? r.toId : r.toName ?? "a position that has not been written yet" })),
  );
  if (r.note) el.append(h("p", { class: "gr-reveal-note", text: r.note }));
  if (!r.advanced) el.append(h("p", { class: "gr-warn gr-warn-check", text: "That position is not written yet, so you stay where you are." }));
  el.append(gradePanel(r.decision, { title: `Decision ${r.decision.rating}/4 · ${r.decision.acceptable ? "acceptable" : "below the bar"}`, ...(st.revealWhy ? { why: st.revealWhy } : {}) }));
  if (r.chance) {
    el.append(h("p", { class: "gr-muted gr-small", text: r.chance.holds
      ? "At the time: every success stays in this position — it buys time, it does not advance."
      : `At the time: ${pctText(r.chance.success)} clean success${r.chance.partial ? `, ${pctText(r.chance.partial)} partial` : ""}.` }));
  }
  if (r.option) el.append(h("details", { class: "gr-reveal-option" }, h("summary", { text: `${r.option.name}: requirements, risk and steps` }), optionFacts(app, r.option)));
  if (r.evidence) {
    el.append(h("p", { class: "gr-muted" },
      `Recorded as a ${r.evidence.kind === "good" ? "good" : "weak"} decision (${r.evidence.rating}/4) on ${itemName(app.graph, r.evidence.graphId)}.`,
      r.evidence.reasons.length ? ` ${r.evidence.reasons[0]}` : ""));
  }
  if (r.terminal) {
    const t = r.terminal;
    const title = t.kind === "you-win" ? `Tap! You win${t.submissionId ? ` with ${itemName(app.graph, t.submissionId)}` : ""}.` : t.kind === "you-lose" ? `You were finished${t.submissionId ? ` by ${itemName(app.graph, t.submissionId)}` : ""}.` : "Reset to standing.";
    const act = h("div", { class: "gr-actions" });
    el.append(h("div", { class: `gr-terminal gr-terminal-${t.kind}` }, h("strong", { text: title }), h("p", { text: t.note }), act));
    const a = h("span"), b = h("span"); act.append(a, b);
    mountButton(app, a, { label: "Start again", size: "sm", onClick: () => actions.start() }, sig);
    if (view.run.canRewind) mountButton(app, b, { label: "Take the last move back", size: "sm", variant: "outline", onClick: () => actions.rewind() }, sig);
  }
  const close = h("span", { class: "gr-reveal-close" });
  el.append(close);
  mountButton(app, close, { label: "Dismiss", size: "xs", variant: "ghost", onClick: () => { st.reveal = null; el.remove(); } }, sig);
  return el;
}
