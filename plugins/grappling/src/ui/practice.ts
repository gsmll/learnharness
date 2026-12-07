import type {
  JsonValue, PluginFrontendContext, PluginProblemEditorHandle, PluginProblemEditorProps, PluginProblemMountContext, PluginProblemProcessingOutcome, PluginProblemRenderer,
  PluginProblemSubmissionState,
} from "learnharness-plugin-api";
import {
  DILEMMA_ID, SCENARIO_ID, SEQUENCE_ID, readDilemmaPayload, readDilemmaSubmission, readScenarioPayload, readScenarioSubmission, readSequencePayload, readSequenceSubmission,
  type DilemmaPayload, type LearnerRole,
} from "../practice/contract.ts";
import { sequenceSeed, shuffledSteps } from "../practice/shuffle.ts";
import { RULESET_LABEL, type Ruleset } from "../types.ts";
import type { App } from "./app.ts";
import { h } from "./dom.ts";
import { positionDiagram, situationCard } from "./practice-diagram.ts";

const ROLE_TEXT: Record<LearnerRole, string> = { top: "top", bottom: "bottom", neutral: "neutral (on your feet)" };
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown): string => (typeof v === "string" ? v : "");

/** The graph loads asynchronously at activation; make sure the ids a pose names are known before drawing it. */
async function ensureGraph(app: App, ids: string[]): Promise<void> {
  const known = () => !!app.graph && ids.every(id => app.graph.node.has(id) || app.graph.edge.has(id));
  if (known()) return;
  try { await app.refresh({ graph: true }); } catch { /* the card falls back to raw ids */ }
}
const nameOf = (app: App, id: string | undefined): string => (id ? app.graph?.node.get(id)?.name ?? id : "");
const rulesetText = (app: App, r: Ruleset | undefined): string => RULESET_LABEL[r ?? app.settings.ruleset];

function ready(state: PluginProblemSubmissionState): JsonValue | undefined { return state.status === "empty" ? undefined : state.value; }

// ---- observation panels (read-only; the model concludes) -------------------------------------------------------
function chip(label: string, cls = ""): HTMLElement { return h("span", { class: `grp-chip ${cls}`.trim(), text: label }); }
function legalChip(legality: unknown, kit: unknown): HTMLElement {
  const l = text(legality);
  const label = l === "illegal" ? "illegal under ruleset" : l === "check" ? "check legality" : l === "unmatched" ? "no graph match" : "legal";
  return chip(kit ? `${label} · wrong kit` : label, l === "illegal" ? "grp-bad" : l === "check" || kit ? "grp-warn" : l === "unmatched" ? "grp-muted" : "grp-ok");
}
function matchChips(matches: unknown): HTMLElement {
  const row = h("span", { class: "grp-chips" });
  const seen = new Set<string>();
  for (const raw of list(matches)) {
    const m = rec(raw);
    const key = `${text(m.name)}|${text(m.legality)}|${m.availableFromSituation ? 1 : 0}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const el = h("span", { class: "grp-match", title: `${text(m.kind)} ${text(m.id)}${m.availableFromSituation ? "" : " (not directly available from this position)"}` },
      h("strong", { text: text(m.name) }), m.availableFromSituation ? "" : h("em", { text: " (elsewhere)" }), " ", legalChip(m.legality, m.kitMismatch));
    row.append(el);
  }
  if (!row.childNodes.length) row.append(chip("no graph match", "grp-muted"));
  return row;
}
function obsPanel(title: string, ...children: (Node | string | false)[]): HTMLElement {
  const box = h("section", { class: "grp-obs", attrs: { "aria-label": title } }, h("h4", { text: title }));
  for (const c of children) if (c) box.append(c);
  return box;
}
function line(label: string, value: Node | string): HTMLElement { return h("div", { class: "grp-line" }, h("span", { class: "grp-k", text: label }), value); }
const idChips = (items: unknown): HTMLElement => h("span", { class: "grp-chips" }, ...list(items).map(x => chip(text(rec(x).name) || text(x))));

function scenarioObservations(r: Record<string, unknown>): HTMLElement {
  const box = obsPanel("Graph observations (not a verdict)");
  box.append(line("Priority", matchChips(rec(r.priority).matches)));
  for (const raw of list(r.moves)) { const m = rec(raw); box.append(line(`Move ${text(String(m.move))}`, matchChips(m.matches))); }
  const principles = rec(r.principles);
  if (list(principles.named).length) box.append(line("Principles named", idChips(principles.named)));
  if (list(principles.implied).length) box.append(line("Principles implied by the techniques", idChips(principles.implied)));
  const legality = rec(r.legality);
  const bad = list(legality.illegalMoves), chk = list(legality.needsCheckMoves);
  box.append(line("Ruleset", h("span", { text: `${text(legality.ruleset)}: ${bad.length ? `illegal moves ${bad.join(", ")}` : chk.length ? `check moves ${chk.join(", ")}` : "no illegal matched moves"}` })));
  return box;
}
function sequenceObservations(r: Record<string, unknown>): HTMLElement {
  const run = rec(r.longestCorrectRun);
  const out = list(r.positionsOutOfOrder).map(x => text(rec(x).position === undefined ? "" : String(rec(x).position)));
  return obsPanel("Graph observations (not a verdict)",
    line("In place", h("span", { text: `${r.inPlace as number} of ${r.stepCount as number}` })),
    line("Out of order at", h("span", { text: out.length ? `positions ${out.join(", ")}` : "none" })),
    line("Longest correct run", h("span", { text: `${run.length as number} step${run.length === 1 ? "" : "s"}${run.startPosition ? ` from position ${run.startPosition as number}` : ""}` })));
}
function dilemmaObservations(r: Record<string, unknown>): HTMLElement {
  if (r.error) return obsPanel("Graph observations", h("p", { class: "grp-bad", text: text(r.error) }));
  const yes = (b: unknown) => (b ? "yes" : "no");
  const box = obsPanel("Graph observations (not a verdict)",
    line("Answer matches", matchChips(r.matches)),
    line("Matches this dilemma's destination", h("span", { text: yes(r.matchesThisDilemma) })),
    line("Matches another dilemma from here", h("span", { text: yes(r.matchesSiblingDilemma) })),
    line("Matches an edge destination", h("span", { text: yes(r.matchesEdgeDestination) })));
  const also = list(r.alternativesThatAlsoPunish);
  if (also.length) box.append(line("Also punishes", h("span", { class: "grp-chips" }, ...also.map(x => { const a = rec(x); return chip(`${text(a.toName)} (${text(a.relation)})${a.chosenByLearner ? " · yours" : ""}`); }))));
  return box;
}
function observations(kind: string, outcome: PluginProblemProcessingOutcome | undefined): HTMLElement | undefined {
  if (!outcome) return undefined;
  if ("error" in outcome) return obsPanel("Observations unavailable", h("p", { class: "grp-bad", text: outcome.error }));
  const r = rec(outcome.result);
  try {
    if (kind === SCENARIO_ID && r.kind === "scenario-observations") return scenarioObservations(r);
    if (kind === SEQUENCE_ID && r.kind === "sequence-observations") return sequenceObservations(r);
    if (kind === DILEMMA_ID && r.kind === "dilemma-observations") return dilemmaObservations(r);
  } catch { /* fall through to the raw view */ }
  return obsPanel("Saved observations", h("pre", { class: "grp-raw", text: JSON.stringify(outcome.result, null, 2) }));
}

// ---- shared editor plumbing --------------------------------------------------------------------------------------
interface Field { el: HTMLInputElement | HTMLTextAreaElement }
function label(caption: string, el: HTMLElement): HTMLElement { return h("label", { class: "grp-field" }, h("span", { class: "grp-caption", text: caption }), el); }

/** Enter moves between single-line fields and inserts a newline in textareas; Ctrl/Cmd+Enter (reserved) submits. */
function enterHandler(root: HTMLElement, fields: () => Field["el"][]): (key: string) => "handled" | "pass" {
  return key => {
    const target = root.ownerDocument.activeElement;
    if (!target || !root.contains(target)) return "pass";
    const all = fields();
    const at = all.indexOf(target as Field["el"]);
    if (at < 0) return "pass";
    if (key === "Enter") {
      const field = all[at]!;
      if (field instanceof HTMLTextAreaElement) {
        field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end");
        field.dispatchEvent(new Event("input", { bubbles: true }));
      } else (all[at + 1] ?? field).focus();
      return "handled";
    }
    return "pass";
  };
}

// ---- scenario ------------------------------------------------------------------------------------------------------
function mountScenarioEditor(app: App) {
  return async (container: HTMLElement, props: PluginProblemEditorProps): Promise<PluginProblemEditorHandle> => {
    const p = readScenarioPayload(props.input.payload);
    await ensureGraph(app, [p.positionId]);
    let disposed = false, active = props.active;
    const root = h("div", { class: "grp-root" });
    root.append(situationCard([
      ["Position", `${nameOf(app, p.positionId)} · you are ${ROLE_TEXT[p.perspective]}`],
      ["Grips", (p.grips ?? []).join("; ")],
      ["Opponent", p.opponentReaction],
      ["Ruleset", rulesetText(app, p.ruleset)],
    ], positionDiagram(nameOf(app, p.positionId), p.perspective)));
    const priority = h("input", { attrs: { type: "text", placeholder: "What do you prioritise right now?", "aria-label": "Priority" } });
    const moves = [1, 2, 3].map(i => h("input", { attrs: { type: "text", placeholder: i < 3 ? `Move ${i}` : "Move 3 (optional)", "aria-label": `Move ${i}` } }));
    const why = h("textarea", { attrs: { rows: "2", placeholder: "Optional: why?", "aria-label": "Why (optional)" } });
    const fields: Field["el"][] = [priority, ...moves, why];
    root.append(label("Priority", priority), label("Next moves (2 or 3)", h("div", { class: "grp-moves" }, ...moves)), label("Why (optional)", why));
    container.append(root);

    const value = () => {
      const m = moves.map(x => x.value.trim()).filter(Boolean);
      return { priority: priority.value.trim(), moves: m, ...(why.value.trim() ? { why: why.value.trim() } : {}) };
    };
    const publish = () => {
      if (disposed || props.signal.aborted || !active) return;
      const v = value();
      props.onChange({ status: v.priority && v.moves.length >= 2 ? "ready" : "unready", value: v });
    };
    const setActive = (a: boolean) => { active = a; for (const f of fields) { f.disabled = !a; } };
    const load = (state: PluginProblemSubmissionState) => {
      const raw = ready(state);
      if (raw === undefined) return;
      const s = readScenarioSubmission(raw);
      if (JSON.stringify(s) === JSON.stringify(value())) return;
      priority.value = s.priority;
      moves.forEach((m, i) => { m.value = s.moves[i] ?? ""; });
      why.value = s.why ?? "";
    };
    for (const f of fields) f.addEventListener("input", publish);
    load(props.submission);
    setActive(props.active);
    publish();
    const key = enterHandler(root, () => fields);
    return {
      update(next) { if (disposed) return; setActive(next.active); load(next.submission); },
      focus() { if (active) priority.focus(); },
      handleKeyDown: key,
      dispose() { if (disposed) return; disposed = true; root.remove(); },
    };
  };
}
function mountScenarioSubmitted(app: App) {
  return async (container: HTMLElement, props: PluginProblemMountContext & { submission: JsonValue; processing?: PluginProblemProcessingOutcome; footerContainer?: HTMLElement }): Promise<void> => {
    const p = readScenarioPayload(props.input.payload);
    await ensureGraph(app, [p.positionId]);
    if (props.signal.aborted) return;
    const s = readScenarioSubmission(props.submission);
    const root = h("div", { class: "grp-root" });
    root.append(situationCard([["Position", `${nameOf(app, p.positionId)} · you are ${ROLE_TEXT[p.perspective]}`], ["Opponent", p.opponentReaction], ["Priority", s.priority]], positionDiagram(nameOf(app, p.positionId), p.perspective)),
      h("ol", { class: "grp-answer" }, ...s.moves.map(m => h("li", { text: m }))), ...(s.why ? [h("p", { class: "grp-why", text: `Why: ${s.why}` })] : []));
    container.append(root);
    const obs = observations(SCENARIO_ID, props.processing);
    if (obs) (props.footerContainer ?? container).append(obs);
  };
}

// ---- sequence ------------------------------------------------------------------------------------------------------
function mountSequenceEditor(app: App) {
  return async (container: HTMLElement, props: PluginProblemEditorProps): Promise<PluginProblemEditorHandle> => {
    const p = readSequencePayload(props.input.payload);
    await ensureGraph(app, p.positionId ? [p.positionId] : []);
    let disposed = false, active = props.active, grabbed: number | null = null, dragFrom: number | null = null;
    const correct = p.steps;
    const isPermutation = (s: string[]) => s.length === correct.length && [...s].sort().join("\u0000") === [...correct].sort().join("\u0000");
    const initial = readSequenceSubmission(ready(props.submission)).steps;
    let order = isPermutation(initial) ? initial : shuffledSteps(correct, sequenceSeed(props.input.statement, correct));

    const root = h("div", { class: "grp-root" });
    if (p.positionId) root.append(situationCard([["Start", `${nameOf(app, p.positionId)}${p.perspective ? ` · you are ${ROLE_TEXT[p.perspective]}` : ""}`], ["Task", `Put the ${p.kind === "technique" ? "technique" : p.kind} steps in order`], ["Ruleset", rulesetText(app, p.ruleset)]], positionDiagram(nameOf(app, p.positionId), p.perspective ?? "neutral")));
    const hint = h("p", { class: "grp-hint", text: "Drag the steps, or focus one and press Enter (or Space), move it with the arrow keys, then Enter to drop. Alt+Arrow also moves the focused step. Buttons work too." });
    const ul = h("ol", { class: "grp-steps", attrs: { "aria-label": "Steps, in your order" } });
    const live = h("div", { class: "grp-sr", attrs: { "aria-live": "polite", role: "status" } });
    root.append(hint, ul, live);
    container.append(root);

    const publish = () => { if (!disposed && !props.signal.aborted && active) props.onChange({ status: "ready", value: { steps: [...order] } }); };
    const moveTo = (from: number, to: number, announce = true) => {
      if (!active || to < 0 || to >= order.length || from === to) return;
      const [step] = order.splice(from, 1);
      order.splice(to, 0, step!);
      if (grabbed === from) grabbed = to;
      render(to);
      publish();
      if (announce) live.textContent = `${step} moved to position ${to + 1} of ${order.length}`;
    };
    function render(focusIndex?: number): void {
      ul.replaceChildren();
      order.forEach((step, i) => {
        const li = h("li", { class: `grp-step${grabbed === i ? " grp-grabbed" : ""}`, attrs: { tabindex: "0", draggable: active ? "true" : "false", "aria-label": `${i + 1} of ${order.length}: ${step}${grabbed === i ? ", grabbed" : ""}` } });
        const btn = (glyph: string, name: string, delta: number) => h("button", { class: "grp-mini", text: glyph, attrs: { type: "button", tabindex: "-1", "aria-label": `${name}: ${step}`, ...(active && i + delta >= 0 && i + delta < order.length ? {} : { disabled: "" }) }, on: { click: () => moveTo(i, i + delta) } });
        li.append(h("span", { class: "grp-grip", text: "⋮⋮", attrs: { "aria-hidden": "true" } }), h("span", { class: "grp-n", text: String(i + 1) }), h("span", { class: "grp-step-text", text: step }), btn("↑", "Move step up", -1), btn("↓", "Move step down", 1));
        li.addEventListener("keydown", ev => {
          const k = ev.key;
          const focusAt = (j: number) => (ul.children[Math.max(0, Math.min(order.length - 1, j))] as HTMLElement | undefined)?.focus();
          if (k === "Enter" || k === " ") { ev.preventDefault(); ev.stopPropagation(); if (!active) return; grabbed = grabbed === i ? null : i; live.textContent = grabbed === null ? `${step} dropped at position ${i + 1}` : `${step} grabbed at position ${i + 1}; use the arrow keys`; render(i); }
          else if (k === "Escape" && grabbed !== null) { ev.preventDefault(); ev.stopPropagation(); grabbed = null; render(i); }
          else if (k === "ArrowUp" || k === "ArrowDown") {
            ev.preventDefault(); ev.stopPropagation();
            const d = k === "ArrowUp" ? -1 : 1;
            if (grabbed === i || ev.altKey) moveTo(i, i + d); else focusAt(i + d);
          }
        });
        li.addEventListener("dragstart", ev => { if (!active) { ev.preventDefault(); return; } dragFrom = i; ev.dataTransfer?.setData("text/plain", String(i)); if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move"; li.classList.add("grp-dragging"); });
        li.addEventListener("dragend", () => { dragFrom = null; for (const c of ul.children) c.classList.remove("grp-dragging", "grp-over"); });
        li.addEventListener("dragover", ev => { if (dragFrom === null) return; ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move"; li.classList.add("grp-over"); });
        li.addEventListener("dragleave", () => li.classList.remove("grp-over"));
        li.addEventListener("drop", ev => { ev.preventDefault(); const from = dragFrom; dragFrom = null; if (from !== null) moveTo(from, i); });
        ul.append(li);
      });
      if (focusIndex !== undefined) (ul.children[focusIndex] as HTMLElement | undefined)?.focus();
    }
    render();
    publish();
    return {
      update(next) {
        if (disposed) return;
        const changed = active !== next.active;
        active = next.active;
        const s = readSequenceSubmission(ready(next.submission)).steps;
        const reordered = isPermutation(s) && s.join("\u0000") !== order.join("\u0000");
        if (reordered) order = [...s];
        if (changed || reordered) {
          const focused = [...ul.children].findIndex(c => c === root.ownerDocument.activeElement);
          render(focused >= 0 ? focused : undefined);
        }
      },
      focus() { (ul.children[0] as HTMLElement | undefined)?.focus(); },
      handleKeyDown(key) {
        const inside = root.contains(root.ownerDocument.activeElement);
        return inside && (key === "Enter" || (key === "Escape" && grabbed !== null)) ? "handled" : "pass";
      },
      dispose() { if (disposed) return; disposed = true; root.remove(); },
    };
  };
}
function mountSequenceSubmitted(props: PluginProblemMountContext & { submission: JsonValue; processing?: PluginProblemProcessingOutcome; footerContainer?: HTMLElement }, container: HTMLElement): void {
  const s = readSequenceSubmission(props.submission).steps;
  const result = props.processing && "result" in props.processing ? rec(props.processing.result) : {};
  const bad = new Set(list(result.positionsOutOfOrder).map(x => Number(rec(x).position)));
  const run = rec(result.longestCorrectRun);
  const start = Number(run.startPosition) || 0, len = Number(run.length) || 0;
  const known = result.kind === "sequence-observations";
  const ol = h("ol", { class: "grp-steps grp-steps-ro" });
  s.forEach((step, i) => {
    const n = i + 1;
    const cls = !known ? "" : bad.has(n) ? " grp-wrong" : " grp-right";
    const inRun = known && start > 0 && n >= start && n < start + len;
    ol.append(h("li", { class: `grp-step${cls}${inRun ? " grp-run" : ""}`, attrs: { "aria-label": `${n}: ${step}${known ? (bad.has(n) ? ", out of order" : ", in place") : ""}` } },
      h("span", { class: "grp-n", text: String(n) }), h("span", { class: "grp-step-text", text: step }), known ? h("span", { class: "grp-mark", text: bad.has(n) ? "✗" : "✓" }) : null));
  });
  container.append(h("div", { class: "grp-root" }, ol));
  const obs = observations(SEQUENCE_ID, props.processing);
  if (obs) (props.footerContainer ?? container).append(obs);
}

// ---- dilemma -------------------------------------------------------------------------------------------------------
function dilemmaFacts(app: App, payload: DilemmaPayload): { rows: [string, string][]; role: LearnerRole; position: string } {
  const edge = app.graph?.edge.get(payload.dilemmaId);
  const from = edge?.kind === "dilemma" ? edge.from : undefined;
  const node = from ? app.graph.node.get(from) : undefined;
  const role: LearnerRole = payload.perspective ?? (node?.kind === "position" ? node.perspective : "neutral");
  const position = nameOf(app, from);
  return {
    role, position,
    rows: [
      ["Position", edge ? `${position} · you are ${ROLE_TEXT[role]}` : `Dilemma ${payload.dilemmaId} (not in the graph yet)`],
      ["You tried", payload.attempt ?? ""],
      ["Opponent reacts", edge?.kind === "dilemma" ? edge.reaction : ""],
      ["Ruleset", rulesetText(app, payload.ruleset)],
    ],
  };
}
function mountDilemmaEditor(app: App) {
  return async (container: HTMLElement, props: PluginProblemEditorProps): Promise<PluginProblemEditorHandle> => {
    const p = readDilemmaPayload(props.input.payload);
    await ensureGraph(app, [p.dilemmaId]);
    let disposed = false, active = props.active;
    const facts = dilemmaFacts(app, p);
    const root = h("div", { class: "grp-root" });
    root.append(situationCard(facts.rows, positionDiagram(facts.position, facts.role)), h("p", { class: "grp-q", text: "What is the punishing follow-up?" }));
    const group = `grp-dil-${props.problemId}`;
    const radios = (p.options ?? []).map((o, i) => {
      const input = h("input", { attrs: { type: "radio", name: group, value: String(i) } });
      return { input, row: h("label", { class: "grp-option" }, input, h("span", { text: o.label })) };
    });
    if (radios.length) root.append(h("div", { class: "grp-options", attrs: { role: "radiogroup", "aria-label": "Options" } }, ...radios.map(r => r.row)));
    const free = h("input", { attrs: { type: "text", placeholder: radios.length ? "Or answer in your own words" : "Your follow-up", "aria-label": "Your own answer" } });
    root.append(label(radios.length ? "Other" : "Answer", free));
    container.append(root);

    const publish = () => {
      if (disposed || props.signal.aborted || !active) return;
      const picked = radios.findIndex(r => r.input.checked);
      if (picked >= 0) props.onChange({ status: "ready", value: { answer: p.options![picked]!.label, optionIndex: picked } });
      else props.onChange({ status: free.value.trim() ? "ready" : "unready", value: { answer: free.value.trim() } });
    };
    const load = (state: PluginProblemSubmissionState) => {
      const raw = ready(state);
      if (raw === undefined) return;
      const s = readDilemmaSubmission(raw);
      radios.forEach((r, i) => { r.input.checked = s.optionIndex === i; });
      if (s.optionIndex === undefined && s.answer !== free.value.trim()) free.value = s.answer;
    };
    radios.forEach(r => r.input.addEventListener("change", () => { free.value = ""; publish(); }));
    free.addEventListener("input", () => { for (const r of radios) r.input.checked = false; publish(); });
    const setActive = (a: boolean) => { active = a; free.disabled = !a; for (const r of radios) r.input.disabled = !a; };
    load(props.submission);
    setActive(props.active);
    publish();
    return {
      update(next) { if (disposed) return; setActive(next.active); load(next.submission); },
      focus() { if (active) (radios[0]?.input ?? free).focus(); },
      dispose() { if (disposed) return; disposed = true; root.remove(); },
    };
  };
}
function mountDilemmaSubmitted(app: App) {
  return async (container: HTMLElement, props: PluginProblemMountContext & { submission: JsonValue; processing?: PluginProblemProcessingOutcome; footerContainer?: HTMLElement }): Promise<void> => {
    const p = readDilemmaPayload(props.input.payload);
    await ensureGraph(app, [p.dilemmaId]);
    if (props.signal.aborted) return;
    const facts = dilemmaFacts(app, p);
    const s = readDilemmaSubmission(props.submission);
    container.append(h("div", { class: "grp-root" }, situationCard(facts.rows, positionDiagram(facts.position, facts.role)), h("p", { class: "grp-answer", text: s.answer })));
    const obs = observations(DILEMMA_ID, props.processing);
    if (obs) (props.footerContainer ?? container).append(obs);
  };
}

// ---- registration --------------------------------------------------------------------------------------------------
export function registerPracticeRenderers(ctx: PluginFrontendContext, app: App): (() => void)[] {
  const renderers: PluginProblemRenderer[] = [
    { id: "scenario", supportedContractVersions: [1], mountSubmissionEditor: mountScenarioEditor(app), mountSubmitted: mountScenarioSubmitted(app) },
    { id: "sequence", supportedContractVersions: [1], mountSubmissionEditor: mountSequenceEditor(app), mountSubmitted: (container, props) => { mountSequenceSubmitted(props, container); } },
    { id: "dilemma", supportedContractVersions: [1], mountSubmissionEditor: mountDilemmaEditor(app), mountSubmitted: mountDilemmaSubmitted(app) },
  ];
  return renderers.map(r => ctx.registerProblemRenderer(r));
}
