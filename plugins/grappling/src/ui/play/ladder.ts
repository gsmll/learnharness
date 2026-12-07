/** Difficulty-ladder controls and post-commit grading for the Play tab. DOM only; the rubric lives in rpg/decide.ts. */
import type { DecisionScore } from "../../rpg/decide.ts";
import type { PluginDictationHandle } from "learnharness-plugin-api";
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";
import { ladderBar, ratingWord, type PlayState } from "./state.ts";

export function ladderRow(app: App, st: PlayState, onPick: (mode: PlayState["ladder"]["mode"]) => void, sig: AbortSignal): HTMLElement {
  const row = h("div", { class: "gr-row gr-ladder" }, ladderBar(st.ladder.mode, onPick));
  row.append(h("span", {
    class: "gr-muted gr-small",
    text: st.ladder.mode === "blind" ? "Say it first; the options appear after you commit."
      : st.ladder.mode === "decide" ? "Names only. Commit, then see the odds and the cue you missed."
      : st.ladder.mode === "timed" ? "Four seconds. Answer before the clock does."
      : "Everything shown.",
  }));
  if (st.ladderOverride) {
    row.append(h("span", { class: "gr-muted gr-small", text: "Your rung for this session. New situations otherwise start on Decide, due ones on Blind." }));
  }
  return row;
}

/** Optional one-line "why" for Decide. Kept in memory; the reveal shows it back. */
export function whyComposer(app: App, st: PlayState, sig: AbortSignal): HTMLElement {
  const input = h("input", {
    class: "gr-why-input", attrs: { type: "text", placeholder: "Why? (optional — the cue you are reading)", "aria-label": "Why this move" },
  });
  input.value = st.why;
  input.addEventListener("input", () => { st.why = input.value; });
  const micHost = h("span");
  const row = h("div", { class: "gr-row gr-why" }, input, micHost);
  let dict: PluginDictationHandle | null = null;
  try {
    dict = app.ctx.ui.mountDictation(micHost, {
      onTranscript: text => { st.why = (st.why ? `${st.why} ` : "") + text; input.value = st.why; },
    }, { signal: sig });
  } catch { dict = null; }
  if (dict) mountButton(app, micHost, { label: "Speak", size: "xs", variant: "ghost", title: "Dictate your read", onClick: () => dict!.toggle() }, sig);
  return row;
}

/** Blind: free text or voice. Submit grades it with the rubric; the caller then reveals the options. */
export function blindComposer(app: App, st: PlayState, sig: AbortSignal, onSubmit: (text: string) => void): HTMLElement {
  const area = h("textarea", {
    class: "gr-blind-input", attrs: { rows: "3", placeholder: "What is the threat, and what would you do? Name the move and the cue.", "aria-label": "Your read and move" },
  });
  area.value = st.blind;
  area.addEventListener("input", () => { st.blind = area.value; });
  area.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); onSubmit(area.value); }
  });
  const micHost = h("span");
  const actions = h("div", { class: "gr-row" }, micHost);
  let dict: PluginDictationHandle | null = null;
  try {
    dict = app.ctx.ui.mountDictation(micHost, {
      onTranscript: text => { st.blind = (st.blind ? `${st.blind} ` : "") + text; area.value = st.blind; },
    }, { signal: sig });
  } catch { dict = null; }
  if (dict) mountButton(app, micHost, { label: "Speak", size: "xs", variant: "ghost", title: "Dictate your read", onClick: () => dict!.toggle() }, sig);
  const submitHost = h("span"); actions.append(submitHost);
  mountButton(app, submitHost, { label: "Commit the read", size: "sm", variant: "secondary", title: "Grade this before the options appear (⌘/Ctrl+Enter)", onClick: () => onSubmit(area.value) }, sig);
  const el = h("section", { class: "gr-block gr-blind" }, h("h4", { class: "gr-h", text: "Blind: what do you see?" }), area, actions);
  return el;
}

/** The post-commit rubric: rating, reasons, the expert ranking and the cue missed. */
export function gradePanel(score: DecisionScore, opts: { why?: string; title?: string } = {}): HTMLElement {
  const el = h("section", { class: `gr-grade gr-grade-${score.rating}`, attrs: { "aria-label": "Decision grade" } });
  el.append(h("div", { class: "gr-grade-head" },
    h("strong", { text: opts.title ?? `Decision ${score.rating}/4 · ${ratingWord(score.rating)}` }),
    score.holds ? h("span", { class: "gr-badge gr-badge-hold", text: "buys time" }) : null,
  ));
  if (score.reasons.length) el.append(h("ul", { class: "gr-grade-reasons" }, ...score.reasons.map(r => h("li", { text: r }))));
  if (score.cueMissed) el.append(h("p", { class: "gr-grade-cue" }, h("strong", { text: "Cue missed: " }), score.cueMissed));
  if (opts.why) el.append(h("p", { class: "gr-muted gr-small", text: `Your read: ${opts.why}` }));
  if (score.expert.length) {
    el.append(h("div", { class: "gr-grade-expert" },
      h("span", { class: "gr-kicker", text: "Expert ranking" }),
      h("ol", {}, ...score.expert.map(e => h("li", {}, h("strong", { text: e.name }), h("span", { class: "gr-muted", text: ` — ${e.why}` })))),
    ));
  }
  if (score.rubric.threats.length) {
    el.append(h("p", { class: "gr-muted gr-small", text: `Threats here: ${score.rubric.threats.join(" · ")}` }));
  }
  if (score.rubric.requires.length) {
    el.append(h("p", { class: "gr-muted gr-small", text: `Check the requirements: ${score.rubric.requires.join(" · ")}` }));
  }
  if (score.rubric.principles.length) {
    el.append(h("p", { class: "gr-muted gr-small", text: `Principles: ${score.rubric.principles.join(" · ")}` }));
  }
  return el;
}

export function gradeBadge(score: DecisionScore): HTMLElement {
  return h("span", { class: `gr-badge gr-badge-grade gr-badge-grade-${score.rating}`, text: `${score.rating}/4 ${ratingWord(score.rating)}` });
}
