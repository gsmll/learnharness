import { OPPONENT_LEVELS, RULESET_LABEL, RULESETS, type PlayMode, type Ruleset } from "../../types.ts";
import type { PlayView } from "../../rpg/view.ts";
import { App, mountButton } from "../app.ts";
import { h } from "../dom.ts";
import { LABEL_TEXT, LEVEL_TEXT, type PlayActions, type PlayState } from "./state.ts";

function segmented(label: string, value: PlayMode, onPick: (m: PlayMode) => void): HTMLElement {
  const el = h("div", { class: "gr-seg", attrs: { role: "radiogroup", "aria-label": label } });
  for (const [m, text, title] of [["explore", "Explore", "See every outcome, force a 'what if' and rewind freely. Records exposure only."], ["live", "Live", "Odds follow your mastery and the opponent's level. Outcomes are rolled, moves stick, and results feed your mastery."]] as const) {
    el.append(h("button", { class: `gr-seg-btn${value === m ? " gr-seg-on" : ""}`, text, title, attrs: { type: "button", role: "radio", "aria-checked": String(value === m) }, on: { click: () => { if (value !== m) onPick(m); } } }));
  }
  return el;
}

function select(label: string, options: [string, string][], value: string, onChange: (v: string) => void, title = ""): HTMLElement {
  const sel = h("select", { attrs: { "aria-label": label }, ...(title ? { title } : {}) });
  for (const [v, t] of options) sel.append(h("option", { text: t, attrs: { value: v } }));
  sel.value = value;
  sel.addEventListener("change", () => onChange(sel.value));
  return sel;
}

/** Breadcrumb path with rewind, then mode / ruleset / opponent / start-point controls. */
export function topbar(app: App, view: PlayView, st: PlayState, actions: PlayActions, sig: AbortSignal): HTMLElement {
  const bar = h("header", { class: "gr-play-top" });
  const crumbs = h("nav", { class: "gr-crumbs", attrs: { "aria-label": "Your path" } });
  const last = view.path.length - 1;
  view.path.forEach((p, i) => {
    if (p.via) crumbs.append(h("span", { class: `gr-crumb-via gr-lbl-${p.via.label}`, title: LABEL_TEXT[p.via.label], text: p.via.name }), h("span", { class: "gr-arrow", text: "→" }));
    const canJump = i < last && view.run.canRewind;
    crumbs.append(h("button", {
      class: `gr-crumb${i === last ? " gr-crumb-now" : ""}`, text: p.name, attrs: { type: "button", ...(i === last ? { "aria-current": "step" } : {}) }, ...(canJump ? { title: "Go back to here" } : {}),
      on: { click: () => { if (canJump) void actions.rewind(i); } },
    }));
  });
  const rewindHost = h("span");
  const row1 = h("div", { class: "gr-play-pathrow" }, crumbs, rewindHost);
  mountButton(app, rewindHost, {
    label: "Rewind", size: "sm", variant: "ghost", disabled: !view.run.canRewind,
    title: view.run.canRewind ? "Take back the last move (Backspace)" : view.run.mode === "live" && view.run.steps ? "Live commits you to your moves. Switch to Explore to rewind." : "Nothing to rewind",
    onClick: () => actions.rewind(),
  }, sig);

  const startOpts: HTMLElement = h("select", { attrs: { "aria-label": "Start point" }, title: "Start a new run from any situation (a drill). Filled dots are situations you have already stood in." });
  const byHub = new Map<string, { id: string; name: string; seen: boolean }[]>();
  for (const s of st.situations.filter(x => !x.terminal)) {
    const hub = app.graph.node.get(s.positionId);
    const hubName = hub && hub.kind !== "principle" ? app.graph.hub.get(hub.hub)?.name ?? "Other" : "Other";
    (byHub.get(hubName) ?? byHub.set(hubName, []).get(hubName)!).push(s);
  }
  for (const [hub, list] of byHub) {
    const g = h("optgroup", { attrs: { label: hub } });
    for (const s of list) g.append(h("option", { text: `${s.seen ? "● " : "○ "}${s.name}`, attrs: { value: s.id } }));
    startOpts.append(g);
  }
  (startOpts as HTMLSelectElement).value = view.run.start;
  startOpts.addEventListener("change", () => void actions.start((startOpts as HTMLSelectElement).value));

  const newHost = h("span");
  const level = select("Opponent level", OPPONENT_LEVELS.map(l => [l, LEVEL_TEXT[l]] as [string, string]), view.run.level, v => void actions.configure({ level: v as typeof view.run.level }), "Opponent level. Shifts Live odds: a beginner is easier to beat, an advanced opponent punishes mistakes.");
  (level as HTMLSelectElement).disabled = view.run.mode === "explore";
  const fog = view.fog;
  const row2 = h("div", { class: "gr-play-controls" },
    segmented("Mode", view.run.mode, m => void actions.configure({ mode: m })),
    select("Ruleset", RULESETS.map(r => [r, RULESET_LABEL[r]] as [string, string]), view.run.ruleset, v => void saveRuleset(app, v as Ruleset), "Illegal moves move to Don't"),
    level,
    h("span", { class: "gr-spacer" }),
    h("label", { class: "gr-start" }, h("span", { class: "gr-muted", text: "Start" }), startOpts),
    newHost,
    h("span", { class: "gr-fogstat gr-muted", title: `${fog.triedOptions} of ${fog.totalOptions} options tried, ${fog.outcomesMet} of ${fog.totalOutcomes} outcomes met`, text: `Explored ${fog.seen}/${fog.total}` }),
  );
  mountButton(app, newHost, { label: "New run", size: "sm", variant: "secondary", title: "Start over from the selected start point", onClick: () => actions.start((startOpts as HTMLSelectElement).value) }, sig);
  bar.append(row1, row2);
  return bar;
}

async function saveRuleset(app: App, ruleset: Ruleset): Promise<void> {
  await app.ctx.call("settings.save", { settings: { ...app.settings, ruleset } });
  await app.refresh();
}
