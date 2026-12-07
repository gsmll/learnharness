import type { PluginDictationHandle, PluginStandardComposerProps, PluginWidgetHandle } from "learnharness-plugin-api";
import type { Drill, MissingPrerequisite, Hole } from "../holes.ts";
import { itemName } from "../graph.ts";
import type { DebriefProposal, DebriefResult, MatLogEntry } from "../types.ts";
import { App, mountButton } from "./app.ts";
import { h } from "./dom.ts";
import { chip } from "./widgets.ts";

interface Report { holes: Hole[]; missingPrerequisites: MissingPrerequisite[]; drills: Drill[]; intent?: string }
interface Draft { text: string; date: string; partner: string; dateTouched: boolean }
const drafts = new WeakMap<App, Draft>();

function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Prefill the mat log (Today's "Log tonight"): the intent becomes the first line of the dump. */
export function setMatLogDraft(app: App, patch: { text?: string; date?: string; partner?: string }): void {
  const today = localToday();
  const draft = drafts.get(app) ?? { text: "", date: today, partner: "", dateTouched: false };
  if (patch.text !== undefined) draft.text = patch.text;
  if (patch.date !== undefined) { draft.date = patch.date; draft.dateTouched = false; }
  if (patch.partner !== undefined) draft.partner = patch.partner;
  drafts.set(app, draft);
}

export function mountMatLog(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const today = localToday();
  const draft = drafts.get(app) ?? { text: "", date: today, partner: "", dateTouched: false };
  // A cached draft must not keep yesterday's UTC date; refresh the date unless the learner chose one.
  if (!draft.dateTouched) draft.date = today;
  drafts.set(app, draft);
  const root = h("div", { class: "gr-matlog" });
  const left = h("div", { class: "gr-ml-form" });
  const right = h("div", { class: "gr-ml-results" });
  root.append(left, right);
  container.append(root);
  let alive = true;
  let busy = false;
  let entries: MatLogEntry[] = [];
  let report: Report | null = null;
  const error = h("p", { class: "gr-error", attrs: { role: "alert" } });
  const note = h("p", { class: "gr-muted" });

  // ---- form ---------------------------------------------------------------------------------------------------
  const date = h("input", { attrs: { type: "date", "aria-label": "Session date" } });
  date.value = draft.date;
  date.addEventListener("input", () => { draft.date = date.value; draft.dateTouched = true; });
  const partner = h("input", { attrs: { type: "text", placeholder: "Partner notes (optional): who, belt, size, style", "aria-label": "Partner notes" } });
  partner.value = draft.partner;
  partner.addEventListener("input", () => { draft.partner = partner.value; });
  const composerHost = h("div", { class: "gr-composer" });
  const saveHost = h("span");
  left.append(
    h("h3", { text: "Mat log" }),
    h("p", { class: "gr-muted", text: "After training, dump your rounds by voice or text: positions, what worked, where you got stuck. A debrief worker maps it onto the graph, asks 2–3 clarifying questions if it needs them, then updates mastery and points each failure at the missing ingredient and the reaction that beat it. It runs only when you press Send, on the model you choose below." }),
    h("div", { class: "gr-row" }, date, partner), composerHost, h("div", { class: "gr-actions" }, saveHost), error, note);

  const composerProps = (): PluginStandardComposerProps => ({
    composer: {
      value: draft.text, busy, canSend: !!draft.text.trim() && !busy && !!app.model,
      placeholder: "Rolled with a blue belt: he passed to side control, I framed and shrimped but he followed my hips…",
      onChange: v => { draft.text = v; composer.update(composerProps()); },
      onSend: () => run(true),
    },
    model: { value: app.model, onChange: v => { app.model = v; app.thinking = undefined; composer.update(composerProps()); render(); } },
    thinking: { model: app.model, value: app.thinking, onChange: v => { app.thinking = v; composer.update(composerProps()); } },
    dictation: { onTranscript: t => { draft.text += (draft.text ? " " : "") + t; composer.update(composerProps()); } },
  });
  const composer: PluginWidgetHandle<PluginStandardComposerProps> = app.ctx.ui.mountStandardComposer(composerHost, composerProps(), { signal });
  mountButton(app, saveHost, { label: "Save log only", variant: "outline", size: "sm", disabled: false, onClick: () => run(false) }, signal);

  const guard = async (fn: () => Promise<void>) => {
    error.textContent = "";
    try { await fn(); } catch (e) { if (alive) error.textContent = e instanceof Error ? e.message : String(e); }
  };
  async function run(debrief: boolean): Promise<void> {
    await guard(async () => {
      if (!draft.text.trim()) throw new Error("Write or dictate something first.");
      const model = app.modelSpec();
      if (debrief && !model) throw new Error("Choose a model for the debrief first.");
      busy = true; composer.update(composerProps());
      try {
        const entry = await app.ctx.call<MatLogEntry>("matlog.add", { text: draft.text, date: draft.date, partnerNotes: draft.partner });
        draft.text = ""; draft.partner = ""; partner.value = "";
        if (debrief) { await app.ctx.call("matlog.debrief", { id: entry.id, model }); pendingDebrief = entry.id; }
        note.textContent = debrief ? "Saved. The debrief is running; you can leave this tab." : "Saved without a debrief. Use “Run debrief” on the entry to analyse it later.";
        await load();
      } finally { busy = false; if (alive) composer.update(composerProps()); }
    });
  }

  // ---- results ----------------------------------------------------------------------------------------------------
  let aborts: AbortController[] = [];
  /** Typed clarification answers by entry id. `render()` rebuilds the pane on every state event, so without this
   *  a background refresh would wipe what the learner was writing. */
  const answerDrafts = new Map<string, string[]>();
  /** Entry whose debrief this tab started; the save note follows it until it settles. */
  let pendingDebrief: string | null = null;
  function syncNote(): void {
    if (!pendingDebrief) return;
    const status = entries.find(e => e.id === pendingDebrief)?.debrief?.status;
    if (!status || status === "running") return;
    note.textContent = status === "clarifying" ? "The debrief has a few questions for you: answer them under History."
      : status === "failed" ? "The debrief failed; see the entry under History." : "Debriefed. The holes report and drills below are updated.";
    pendingDebrief = null;
  }
  async function reloadData(): Promise<void> {
    [entries, report] = await Promise.all([app.ctx.call<MatLogEntry[]>("matlog.list"), app.ctx.call<Report>("matlog.report")]);
    if (alive) { syncNote(); render(); }
  }
  /** Refreshing app state emits "state", which re-reads this tab's data. */
  async function load(): Promise<void> { await app.refresh(); }
  const sub = () => { const a = new AbortController(); aborts.push(a); return a.signal; };

  function render(): void {
    for (const a of aborts) a.abort();
    aborts = [];
    right.replaceChildren();
    right.append(holesReport(), proposalsBlock(), history());
  }

  function drillCard(d: Drill, sig: AbortSignal): HTMLElement {
    const card = h("article", { class: "gr-drill" },
      h("h4", { text: d.title }),
      h("div", { class: "gr-chips" },
        h("span", { class: "gr-tag", text: `you: ${d.perspective}` }),
        d.missingPrerequisite ? h("span", { class: "gr-tag gr-tag-missing", text: `missing: ${d.missingPrerequisite}` }) : null,
        d.targetEdge ? h("span", { class: "gr-tag", text: `target: ${itemName(app.graph, d.targetEdge)}` }) : null,
        chip(`start: ${itemName(app.graph, d.startPosition)}`, () => app.showOnMap(d.startPosition))),
      h("ul", {}, ...d.constraints.map(c => h("li", { text: c }))),
      h("p", {}, h("strong", { text: "Win: " }), d.winCondition), h("p", {}, h("strong", { text: "Reset: " }), d.resetRule));
    const row = h("div", { class: "gr-actions" });
    const study = h("span"), roll = h("span");
    row.append(study, roll);
    mountButton(app, study, { label: "Study it now", size: "sm", variant: "secondary", onClick: () => guard(() => app.studyAt(d.startPosition)) }, sig);
    mountButton(app, roll, { label: "Roll from here", size: "sm", variant: "outline", onClick: () => guard(() => app.rollFrom(d.startPosition)) }, sig);
    card.append(row);
    const check = h("div", { class: "gr-actions gr-checkin-row" }, h("span", { class: "gr-muted", text: "After class:" }));
    for (const [label, outcome] of [["Got it", "got-it"], ["Partial", "partial"], ["Never got there", "never"]] as const) {
      const host = h("span");
      check.append(host);
      mountButton(app, host, {
        label, size: "xs", variant: outcome === "got-it" ? "secondary" : "outline",
        title: "Writes drill evidence (mat drilling, not a simulator rep).",
        onClick: () => guard(async () => {
          await app.ctx.call("today.checkin", { positionId: d.startPosition, outcome, title: d.title, ...(d.targetEdge ? { targetEdge: d.targetEdge } : {}) });
          await app.refresh();
        }),
      }, sig);
    }
    card.append(check);
    return card;
  }

  function holesReport(): HTMLElement {
    const sec = h("section", { class: "gr-section" }, h("h3", { text: "Holes report" }));
    if (!report || (!report.holes.length && !report.missingPrerequisites.length)) {
      sec.append(h("p", { class: "gr-muted", text: "No holes yet. Positions with no known escape or advance, and positions with a high failure rate, appear here once your mat logs and marks give the graph evidence." }));
    }
    for (const hole of report?.holes ?? []) {
      const row = h("div", { class: "gr-hole" },
        h("span", { class: `gr-tag gr-hole-${hole.kind}`, text: hole.kind === "no-exit" ? "no escape" : hole.kind === "no-advance" ? "no advance" : "failing" }),
        hole.canRead ? h("span", { class: "gr-tag", text: "can read, not do" }) : null,
        h("span", { text: hole.reason }),
        chip("Show on map", () => app.showOnMap(hole.positionId)));
      const s = sub();
      const study = h("span"), roll = h("span");
      row.append(study, roll);
      mountButton(app, study, { label: "Study it", size: "xs", variant: "secondary", onClick: () => guard(() => app.studyAt(hole.positionId)) }, s);
      mountButton(app, roll, { label: "Roll from here", size: "xs", variant: "outline", onClick: () => guard(() => app.rollFrom(hole.positionId)) }, s);
      for (const id of hole.suggestions.slice(0, 2)) row.append(chip(`try: ${itemName(app.graph, id)}`, () => app.showOnMap(id), "A graph edge that would close this hole"));
      sec.append(row);
    }
    if (report?.missingPrerequisites.length) {
      sec.append(h("h4", { text: "Missing prerequisites that keep recurring" }),
        h("ul", {}, ...report.missingPrerequisites.map(m => h("li", { text: `${m.text} (${m.count}×; ${m.targets.slice(0, 3).map(t => itemName(app.graph, t)).join(", ")})` }))));
    }
    sec.append(h("h3", { text: "Before your next session: micro-drills" }));
    for (const d of report?.drills ?? []) sec.append(drillCard(d, sub()));
    return sec;
  }

  function proposalsBlock(): HTMLElement {
    const sec = h("section", { class: "gr-section" });
    const pending = app.state.proposals;
    if (!pending.length) return sec;
    sec.append(h("h3", { text: `Proposed additions (${pending.length})` }),
      h("p", { class: "gr-muted", text: "The debrief found techniques or positions that are not in the graph. Confirm to add them (marked as from a debrief); reject to discard." }));
    for (const p of pending) sec.append(proposalCard(p));
    return sec;
  }
  function proposalCard(p: DebriefProposal): HTMLElement {
    const el = h("article", { class: "gr-card" }, h("header", { class: "gr-card-head" }, h("h4", { text: p.name }), h("span", { class: "gr-tag", text: p.kind })), h("p", { text: p.description }));
    if (p.relatedTo?.length) el.append(h("div", { class: "gr-chips" }, ...p.relatedTo.map(id => chip(itemName(app.graph, id), () => app.showOnMap(id)))));
    const row = h("div", { class: "gr-actions" });
    const ok = h("span"), no = h("span");
    row.append(ok, no);
    const s = sub();
    mountButton(app, ok, { label: "Confirm", size: "sm", onClick: () => guard(async () => { await app.ctx.call("proposal.confirm", { id: p.id }); await app.refresh({ graph: true }); await load(); }) }, s);
    mountButton(app, no, { label: "Reject", size: "sm", variant: "ghost", onClick: () => guard(async () => { await app.ctx.call("proposal.reject", { id: p.id }); await load(); }) }, s);
    el.append(row);
    return el;
  }

  function history(): HTMLElement {
    const sec = h("section", { class: "gr-section" }, h("h3", { text: `History (${entries.length})` }));
    if (!entries.length) sec.append(h("p", { class: "gr-muted", text: "No sessions logged yet." }));
    for (const e of entries) sec.append(entryCard(e));
    return sec;
  }
  function entryCard(e: MatLogEntry): HTMLElement {
    const status = e.debrief?.status;
    const el = h("article", { class: "gr-card gr-entry" });
    el.append(h("header", { class: "gr-card-head" }, h("h4", { text: e.date }), e.partnerNotes ? h("span", { class: "gr-muted", text: e.partnerNotes }) : null,
      h("span", { class: `gr-tag gr-debrief-${status ?? "none"}`, text: status === "running" ? "debrief running…" : status === "clarifying" ? "needs your answers" : status === "succeeded" ? "debriefed" : status === "failed" ? "debrief failed" : "not debriefed" })));
    el.append(h("p", { class: "gr-entry-text", text: e.text }));
    if (status === "failed") el.append(h("p", { class: "gr-error", text: e.debrief?.error ?? "Debrief failed" }));
    if (status === "clarifying") el.append(clarifyBlock(e));
    if (e.debrief?.result && status !== "clarifying") el.append(resultBlock(e.debrief.result));
    const row = h("div", { class: "gr-actions" });
    const run_ = h("span"), del = h("span");
    row.append(run_, del);
    const s = sub();
    if (status !== "running" && status !== "succeeded" && status !== "clarifying") {
      mountButton(app, run_, { label: status === "failed" ? "Retry debrief" : "Run debrief", size: "sm", variant: "secondary", disabled: !app.model,
        title: app.model ? "Runs a model-backed worker on your chosen model." : "Choose a model in the composer first.",
        onClick: () => guard(async () => { await app.ctx.call("matlog.debrief", { id: e.id, model: app.modelSpec() }); await load(); }) }, s);
    }
    mountButton(app, del, {
      label: "Delete", size: "sm", variant: "ghost",
      title: status === "succeeded" ? "Deleting also restores the mastery snapshot this debrief wrote and removes its pending proposals." : "Remove this log entry.",
      onClick: () => guard(async () => { await app.ctx.call("matlog.delete", { id: e.id }); await app.refresh(); await load(); }),
    }, s);
    el.append(row);
    return el;
  }

  function clarifyBlock(e: MatLogEntry): HTMLElement {
    const qs = e.debrief?.questions ?? [];
    const wrap = h("div", { class: "gr-clarify" },
      h("h4", { text: "A few details change the diagnosis" }),
      h("p", { class: "gr-muted", text: "Answer by voice or text. The debrief runs again with your answers; nothing is applied until then." }));
    const drafts = answerDrafts.get(e.id) ?? qs.map(() => "");
    answerDrafts.set(e.id, drafts);
    const areas = qs.map((q, i) => {
      const area = h("textarea", { class: "gr-recall-input", attrs: { rows: "2", "aria-label": q, placeholder: "Your answer" } });
      area.value = drafts[i] ?? "";
      area.addEventListener("input", () => { drafts[i] = area.value; });
      wrap.append(h("label", { class: "gr-clarify-q" }, h("span", { text: q }), area));
      return area;
    });
    const row = h("div", { class: "gr-actions" });
    const finish = h("span"), mic = h("span");
    row.append(finish, mic);
    const s = sub();
    let dict: PluginDictationHandle | null = null;
    try {
      dict = app.ctx.ui.mountDictation(mic, {
        onTranscript: text => {
          const target = areas.find(a => !a.value.trim()) ?? areas[areas.length - 1];
          if (target) { target.value = `${target.value}${target.value ? " " : ""}${text}`; const i = areas.indexOf(target); if (i >= 0) drafts[i] = target.value; }
        },
      }, { signal: s });
    } catch { dict = null; }
    if (dict) mountButton(app, mic, { label: "Speak", size: "xs", variant: "ghost", onClick: () => dict!.toggle() }, s);
    mountButton(app, finish, {
      label: "Finish the debrief", size: "sm", variant: "secondary", disabled: !app.model,
      onClick: () => guard(async () => {
        await app.ctx.call("matlog.debrief", { id: e.id, model: app.modelSpec(), answers: areas.map(a => a.value) });
        await load();
      }),
    }, s);
    if (!app.model) row.append(h("span", { class: "gr-muted gr-small", text: "Pick a model in the composer above to finish." }));
    wrap.append(row);
    return wrap;
  }

  function resultBlock(r: DebriefResult): HTMLElement {
    const el = h("div", { class: "gr-debrief" }, h("p", { class: "gr-debrief-summary", text: r.summary }));
    if (r.events.length) {
      const table = h("table", { class: "gr-table" }, h("thead", {}, h("tr", {}, ...["Technique", "Mode", "Outcome", "Missing ingredient", "What beat it", ""].map(t => h("th", { text: t })))));
      const body = h("tbody");
      for (const ev of r.events) {
        const link = h("td");
        if (ev.situationId) {
          const host = h("span");
          link.append(host);
          const s = sub();
          mountButton(app, host, {
            label: "Study this", size: "xs", variant: "ghost",
            onClick: () => guard(async () => {
              await app.ctx.call("play.start", { start: ev.situationId, mode: "explore" });
              await app.refresh();
              app.go("study");
            }),
          }, s);
        } else if (ev.dilemmaId) {
          link.append(chip("dilemma", () => app.showOnMap(ev.dilemmaId!)));
        }
        body.append(h("tr", { class: `gr-outcome-${ev.outcome}` },
          h("td", {}, chip(itemName(app.graph, ev.target), () => app.showOnMap(ev.target))), h("td", { text: ev.mode }), h("td", { text: ev.outcome }),
          h("td", { text: [ev.missingPrerequisite, ev.prerequisiteId ? `(${itemName(app.graph, ev.prerequisiteId)})` : ""].filter(Boolean).join(" ") || (ev.note ?? "") }),
          h("td", { text: ev.opponentReaction ?? "" }), link));
      }
      table.append(body);
      el.append(table);
    }
    r.rounds.forEach((round, index) => {
      if (!round.steps.length) return;
      el.append(h("div", { class: "gr-round" }, h("strong", { text: roundTitle(round.partner, index) }),
        h("ol", {}, ...round.steps.map(s => h("li", { text: `${s.position ? itemName(app.graph, s.position) : "?"}${s.action ? ` → ${itemName(app.graph, s.action)}` : ""}: ${s.outcome}${s.note ? ` (${s.note})` : ""}` })))));
    });
    if (r.proposals.length) el.append(h("p", { class: "gr-muted", text: `${r.proposals.length} proposed addition(s): see “Proposed additions”.` }));
    return el;
  }

  app.subscribe(topic => { if (topic === "state") void guard(reloadData); }, signal);
  const offNote = app.ctx.onNotification(ev => { if (ev.topic === "matlog-changed") void load(); });
  const offResync = app.ctx.onResync(() => void load());
  void guard(load);
  return () => { alive = false; for (const a of aborts) a.abort(); offNote(); offResync(); composer.dispose(); root.remove(); };
}

/** "Round 2 · blue belt" from whatever the model put in `partner` ("R2", "Blue belt R1", "Round 3", "Alex"). */
export function roundTitle(partner: string | undefined, index: number): string {
  const raw = (partner ?? "").trim();
  const numbered = /\b(?:r|round)\s*(\d+)\b/i.exec(raw);
  const who = raw.replace(/\b(?:r|round)\s*\d+\b/gi, "").replace(/^\s*(?:with|vs\.?)\s+/i, "").replace(/\s{2,}/g, " ").trim();
  const n = numbered ? Number(numbered[1]) : index + 1;
  return who ? `Round ${n} · ${who}` : `Round ${n}`;
}
