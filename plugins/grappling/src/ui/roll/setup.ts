/** The Roll setup screen: start position, opponent, weight, ruleset, round, pace and mode, plus recent rolls. */
import { RULESET_LABEL, RULESETS } from "../../types.ts";
import { itemName } from "../../graph.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { App } from "../app.ts";
import { h } from "../dom.ts";
import { LEVEL_LABEL, MODE_LABEL, STYLE_LABEL, clockText, formFromPrefs, type RollUIState } from "./state.ts";
import type { RollListEntry, RollSetupForm } from "./wire.ts";

export interface SetupActions {
  start(form: RollSetupForm): void;
  open(id: string): void;
}

function option(value: string, label: string): HTMLOptionElement {
  return h("option", { text: label, attrs: { value } });
}

function labeled(text: string, control: HTMLElement, hint?: string): HTMLElement {
  const label = h("label", { class: "gr-field gr-field-wide" }, h("span", { class: "gr-field-label", text }), control);
  if (hint) label.append(h("span", { class: "gr-field-hint", text: hint }));
  return label;
}

/** Start situations as a searchable picker: a 300-option native select is unusable in a narrow setup panel. */
function startPicker(situations: SituationListItem[], selected: string, app: App, onChange: () => void): { element: HTMLElement; value(): string } {
  const candidates = situations.filter(s => !s.terminal);
  let chosen = selected;
  const label = h("strong", { class: "gr-startpick-label", text: "" });
  const input = h("input", { class: "gr-startpick-input", attrs: { type: "search", placeholder: "Search situations…", "aria-label": "Search start situations" } });
  const results = h("div", { class: "gr-startpick-results", attrs: { hidden: "", role: "listbox" } });

  function paintLabel(): void {
    const sit = candidates.find(s => s.id === chosen);
    label.textContent = sit ? sit.name : "Standing (default)";
  }
  function choose(id: string): void {
    chosen = id;
    paintLabel();
    results.toggleAttribute("hidden", true);
    input.value = "";
    onChange();
  }
  function renderResults(query: string): void {
    results.replaceChildren();
    const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const q = normalize(query);
    const matches = candidates.filter(situation => {
      if (!q) return true;
      const position = app.graph ? itemName(app.graph, situation.positionId) : situation.positionId;
      return normalize(situation.name).includes(q) || normalize(position).includes(q);
    });
    if (!q) results.append(row("", "Standing (default)", "the authored neutral start"));
    for (const situation of matches.slice(0, 40)) results.append(row(situation.id, situation.name, app.graph ? itemName(app.graph, situation.positionId) : situation.positionId));
    results.append(h("p", { class: "gr-startpick-count", text: q ? `${matches.length} match${matches.length === 1 ? "" : "es"} · click to start there` : `${candidates.length} situations · type to filter` }));
  }
  function row(id: string, name: string, group: string): HTMLElement {
    return h("button", {
      class: `gr-startpick-row${id === chosen ? " gr-startpick-on" : ""}`,
      attrs: { type: "button", role: "option", "aria-selected": String(id === chosen) },
      on: { click: () => choose(id) },
    }, h("span", { class: "gr-startpick-pos", text: group }), h("span", { class: "gr-startpick-name", text: name }));
  }
  function open(): void {
    renderResults(input.value);
    results.toggleAttribute("hidden", false);
  }
  input.addEventListener("focus", open);
  input.addEventListener("input", open);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { results.toggleAttribute("hidden", true); input.blur(); }
    if (event.key === "Enter") {
      const first = results.querySelector<HTMLButtonElement>(".gr-startpick-row");
      if (first) { event.preventDefault(); first.click(); }
    }
  });
  input.addEventListener("blur", () => window.setTimeout(() => results.toggleAttribute("hidden", true), 140));

  paintLabel();
  const element = h("div", { class: "gr-startpick" },
    h("div", { class: "gr-startpick-selected" }, h("span", { class: "gr-kicker", text: "Selected" }), label),
    input,
    results,
  );
  return { element, value: () => chosen };
}

export function createSetupScreen(app: App, st: RollUIState, actions: SetupActions): HTMLElement {
  const root = h("div", { class: "gr-setup" });
  const form = st.setup ?? formFromPrefs({
    start: "", style: "balanced", level: "equal", opponentKg: 75, roundSeconds: 300, decisionSeconds: 0, ruleset: app.settings.ruleset, mode: "practice",
  });

  const head = h("header", { class: "gr-setup-head" },
    h("div", {},
      h("h2", { class: "gr-title", text: "Roll" }),
      h("p", { class: "gr-lead", text: "A beat-by-beat roll. You and he act at the same time; the mechanics decide what lands." }),
    ),
  );
  if (!st.ready) {
    head.append(h("p", { class: "gr-notice-card", attrs: { role: "status" }, text: st.error || "The roll engine is not part of this build yet. The setup is here; starting waits for the engine." }));
  }
  root.append(head);

  const startPick = startPicker(st.situations, form.start, app, () => refreshSummary());
  const style = h("select", { attrs: { "aria-label": "Opponent style" } });
  for (const [value, label] of Object.entries(STYLE_LABEL)) style.append(option(value, label));
  style.value = form.style;

  const level = h("select", { attrs: { "aria-label": "Opponent level" } });
  for (const [value, label] of Object.entries(LEVEL_LABEL)) level.append(option(value, label));
  level.value = form.level;

  const ruleset = h("select", { attrs: { "aria-label": "Ruleset" } });
  for (const r of RULESETS) ruleset.append(option(r, RULESET_LABEL[r]));
  ruleset.value = form.ruleset;

  const weight = h("input", { attrs: { type: "number", min: "30", max: "200", step: "1", "aria-label": "Opponent weight in kilograms" } });
  weight.value = String(form.opponentKg);

  const round = h("select", { attrs: { "aria-label": "Round length" } });
  for (const minutes of [3, 5, 8, 10]) round.append(option(String(minutes), `${minutes} min`));
  round.value = String(form.roundMinutes);
  if (![3, 5, 8, 10].includes(form.roundMinutes)) {
    round.append(option(String(form.roundMinutes), `${form.roundMinutes} min`));
    round.value = String(form.roundMinutes);
  }

  const pace = h("select", { attrs: { "aria-label": "Pace" } });
  pace.append(option("0", "Untimed — think as long as you need"));
  for (const seconds of [5, 6, 8, 10]) pace.append(option(String(seconds), `Timed — ${seconds} s per beat`));
  if (![0, 5, 6, 8, 10].includes(form.decisionSeconds)) pace.append(option(String(form.decisionSeconds), `Timed — ${form.decisionSeconds} s per beat`));
  pace.value = String(form.decisionSeconds);

  let mode: RollUIState["setup"]["mode"] = form.mode;
  const modeSeg = h("div", { class: "gr-seg", attrs: { role: "radiogroup", "aria-label": "Roll mode" } });
  const modeNote = h("p", { class: "gr-field-hint" });
  const modeButtons = new Map<string, HTMLButtonElement>();
  for (const value of ["practice", "live"] as const) {
    const b = h("button", { class: "gr-seg-btn", text: MODE_LABEL[value], attrs: { type: "button", role: "radio", "aria-checked": "false" }, on: { click: () => setMode(value) } });
    modeButtons.set(value, b);
    modeSeg.append(b);
  }
  function setMode(value: RollUIState["setup"]["mode"]): void {
    mode = value;
    for (const [id, b] of modeButtons) { b.classList.toggle("gr-seg-on", id === value); b.setAttribute("aria-checked", String(id === value)); }
    modeNote.textContent = value === "live" ? "Beats commit. No rewind, no what-if; the review still shows every turning point." : "Rewind and preview what he might do; the roll still resolves honestly.";
    refreshSummary();
  }

  const fields = h("div", { class: "gr-setup-fields" },
    labeled("Start", startPick.element),
    labeled("Opponent style", style),
    labeled("Level", level),
    labeled("His weight", weight, "kg · you are 66 kg (145 lb)"),
    labeled("Ruleset", ruleset),
    labeled("Round", round),
    labeled("Pace", pace),
    h("div", { class: "gr-field gr-field-wide" }, h("span", { class: "gr-field-label", text: "Mode" }), modeSeg, modeNote),
  );

  const summary = h("p", { class: "gr-setup-summary" });
  function read(): RollSetupForm {
    return {
      start: startPick.value(),
      style: style.value as RollSetupForm["style"],
      level: level.value as RollSetupForm["level"],
      opponentKg: Number(weight.value) || 75,
      roundMinutes: Number(round.value) || 5,
      decisionSeconds: Number(pace.value) || 0,
      ruleset: ruleset.value as RollSetupForm["ruleset"],
      mode,
    };
  }
  function refreshSummary(): void {
    const f = read();
    summary.textContent = `${f.opponentKg} kg ${STYLE_LABEL[f.style].toLowerCase()} · ${LEVEL_LABEL[f.level].toLowerCase()} · ${RULESET_LABEL[f.ruleset]} · ${f.roundMinutes} min · ${f.decisionSeconds ? `${f.decisionSeconds} s beats` : "untimed"} · ${MODE_LABEL[f.mode]}`;
    st.setup = f;
  }
  for (const el of [style, level, weight, round, pace, ruleset]) el.addEventListener("change", refreshSummary);
  setMode(mode);
  refreshSummary();

  const startButton = h("button", { class: "gr-btn gr-btn-primary gr-btn-lg", text: "Start roll", attrs: { type: "button" }, on: { click: () => { const f = read(); st.setup = f; actions.start(f.start ? f : { ...f, start: st.worldStart }); } } });
  if (!st.ready) { startButton.disabled = true; startButton.title = st.error || "The roll engine is not part of this build yet."; }

  const activeSession = st.session?.view ? st.session : null;
  const activeEntry = activeSession ? null : st.history.find(entry => entry.status === "active") ?? null;
  const activeId = activeSession?.id ?? activeEntry?.id ?? null;
  const activeOver = activeSession ? !!activeSession.view?.over : activeEntry?.status === "over";
  const activeBeats = activeSession?.view?.beats.length ?? activeEntry?.beats ?? 0;
  const resumeButton = activeId
    ? h("button", {
        class: "gr-btn gr-btn-secondary gr-btn-lg",
        text: activeOver ? "Review last roll" : `Resume roll${activeBeats ? ` (beat ${activeBeats + 1})` : ""}`,
        attrs: { type: "button" },
        on: { click: () => actions.open(activeId) },
      })
    : null;

  const side = h("aside", { class: "gr-setup-side" },
    h("h3", { class: "gr-h", text: "Start" }),
    summary,
    h("div", { class: "gr-actions" }, startButton, ...(resumeButton ? [resumeButton] : [])),
    h("p", { class: "gr-muted gr-small", text: "Keys: 1–9 choose · Space waits (or runs the plan) · R rewinds in practice." }),
    h("h3", { class: "gr-h", text: "Recent rolls" }),
    historyList(st.history, st.situations, actions),
  );
  root.append(h("div", { class: "gr-setup-body" }, fields, side));
  return root;
}

function historyList(history: RollListEntry[], situations: SituationListItem[], actions: SetupActions): HTMLElement {
  if (!history.length) return h("p", { class: "gr-muted", text: "No rolls yet. The first one starts here." });
  const list = h("div", { class: "gr-history-list" });
  for (const entry of history.slice(0, 8)) {
    const name = situations.find(s => s.id === entry.situationId)?.name ?? entry.situationId;
    list.append(h("button", {
      class: "gr-history-row",
      attrs: { type: "button" },
      on: { click: () => actions.open(entry.id) },
    },
      h("span", { class: "gr-history-main", text: name }),
      h("span", { class: "gr-history-meta", text: `${MODE_LABEL[entry.mode]} · ${entry.beats} beat${entry.beats === 1 ? "" : "s"} · ${clockText(entry.t)} · ${entry.status === "over" ? "over" : "active"}` }),
    ));
  }
  return list;
}
