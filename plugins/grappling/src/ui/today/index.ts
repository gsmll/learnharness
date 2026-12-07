/** Today: the default screen. Due reviews, the pre-class plan and the post-class check-in, in one place. */
import type { Drill, DrillOutcome, TodayPlan } from "../../types.ts";
import { itemName } from "../../graph.ts";
import { App, mountButton, STATE_COLOR, STATE_LABEL } from "../app.ts";
import { h, pct } from "../dom.ts";
import { setMatLogDraft } from "../matlog.ts";
import { coveredRecall } from "./recall.ts";

interface PlacementItem { id: string; name: string; kind: "position" | "submission" | "technique"; score: number }
interface PlacementSituation { id: string; name: string; positionId: string; detail: string; grips: { you: string[]; them: string[] }; danger: number; priority: string }
interface PlacementView { status: "pending" | "done"; checklist: PlacementItem[]; situations: PlacementSituation[] }

const CHECK_LABEL: Record<DrillOutcome, string> = { "got-it": "Got it", partial: "Partial", never: "Never got there" };

export function mountToday(app: App, container: HTMLElement, signal: AbortSignal): () => void {
  const root = h("div", { class: "gr-today" });
  container.append(root);
  let alive = true;
  let busy = false;
  const error = h("p", { class: "gr-error", attrs: { role: "alert" } });
  let placement: PlacementView | null = null;
  let placementLoading = false;
  const picked = new Map<string, "hit" | "hit-me">();
  const blind = new Map<string, 1 | 2 | 3 | 4>();
  let blindIndex = 0;
  let revealed = false;

  const guard = async (fn: () => Promise<void>) => {
    error.textContent = "";
    try { await fn(); } catch (e) { if (alive) error.textContent = e instanceof Error ? e.message : String(e); }
  };

  async function loadPlacement(): Promise<void> {
    if (placementLoading) return;
    placementLoading = true;
    try { placement = await app.ctx.call<PlacementView>("placement.view"); }
    finally { placementLoading = false; }
    if (alive) render();
  }

  function render(): void {
    if (!alive) return;
    root.replaceChildren();
    root.append(header(), error);
    if (app.state.today.placement.status === "pending") root.append(placementSection());
    root.append(dueSection(), beforeClass(), afterClass());
    if (placement === null && app.state.today.placement.status === "pending" && !placementLoading) void guard(loadPlacement);
  }

  function header(): HTMLElement {
    const t = app.state.today;
    const date = t.date ? new Date(`${t.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }) : "Today";
    const streak = t.streak;
    const badge = h("span", {
      class: `gr-streak${streak.current > 0 ? " gr-streak-live" : ""}`,
      title: "Consecutive mat days: a logged session or a drill check-in counts. Today or yesterday keeps it alive.",
    }, h("strong", { text: String(streak.current) }), ` day streak`, streak.best > 1 ? h("span", { class: "gr-muted", text: ` · best ${streak.best}` }) : null);
    return h("header", { class: "gr-today-head" },
      h("div", {}, h("h2", { text: "Today" }), h("p", { class: "gr-muted", text: date })),
      h("div", { class: "gr-today-meta" }, badge,
        t.placement.status === "pending" ? h("span", { class: "gr-badge", text: "placement" }) : null));
  }

  // ---- first-run placement ----------------------------------------------------------------------------------------
  function placementSection(): HTMLElement {
    const sec = h("section", { class: "gr-today-block gr-placement" }, h("h3", { text: "Start where you are" }),
      h("p", { class: "gr-muted", text: "Two minutes of placement: what you already hit, what catches you, and ten blind reads. This seeds your mastery so Study does not re-teach your own game. Every answer is review evidence; nothing here is a test." }));
    if (!placement) { sec.append(h("p", { class: "gr-muted", text: "Loading placement…" })); return sec; }
    sec.append(checklistBlock());
    sec.append(blindBlock());
    return sec;
  }

  function checklistBlock(): HTMLElement {
    const block = h("div", { class: "gr-placement-block" },
      h("h4", { text: "What do you hit? What hits you?" }),
      h("p", { class: "gr-muted", text: "Built from your current game. Mark each one: something you land on people, or something that lands on you. Leave the rest alone." }));
    if (!placement?.checklist.length) {
      block.append(h("p", { class: "gr-muted", text: "Add your current game in Settings to build this checklist." }));
      return block;
    }
    for (const item of placement.checklist) {
      const row = h("div", { class: "gr-check-row" });
      const state = () => picked.get(item.id);
      const hit = h("button", { class: "gr-toggle", text: "I hit this", attrs: { type: "button" } });
      const hitMe = h("button", { class: "gr-toggle", text: "It hits me", attrs: { type: "button" } });
      const paint = () => {
        hit.classList.toggle("gr-toggle-on", state() === "hit");
        hitMe.classList.toggle("gr-toggle-on", state() === "hit-me");
      };
      hit.addEventListener("click", () => { if (state() === "hit") picked.delete(item.id); else picked.set(item.id, "hit"); paint(); });
      hitMe.addEventListener("click", () => { if (state() === "hit-me") picked.delete(item.id); else picked.set(item.id, "hit-me"); paint(); });
      row.append(h("span", { class: "gr-check-name" }, item.name, h("span", { class: "gr-tag", text: item.kind })), h("span", { class: "gr-chips" }, hit, hitMe));
      block.append(row);
    }
    return block;
  }

  function blindBlock(): HTMLElement {
    const block = h("div", { class: "gr-placement-block" });
    const situations = placement?.situations ?? [];
    if (!situations.length) return block;
    const s = situations[Math.min(blindIndex, situations.length - 1)]!;
    const rated = blind.get(s.id);
    block.append(h("h4", { text: `Blind read ${Math.min(blindIndex + 1, situations.length)} of ${situations.length}` }),
      h("p", { class: "gr-muted", text: "No options are shown. Read the situation and say what matters and what you do; then compare with the authored read and rate yourself." }));
    const card = h("article", { class: "gr-situation-mini" },
      h("header", {}, h("strong", { text: s.name }), h("span", { class: "gr-tag", text: `danger ${s.danger}/3` })),
      h("p", { text: s.detail }),
      h("div", { class: "gr-grips-mini" },
        h("div", {}, h("span", { class: "gr-kicker", text: "Your grips" }), h("span", { text: s.grips.you.join(", ") || "none" })),
        h("div", {}, h("span", { class: "gr-kicker", text: "Their grips" }), h("span", { text: s.grips.them.join(", ") || "none" }))));
    const area = h("textarea", { class: "gr-recall-input", attrs: { rows: "2", placeholder: "What is the priority here, and what is your next move?", "aria-label": "Blind read" } });
    const actions = h("div", { class: "gr-actions" });
    const revealHost = h("span"), nextHost = h("span");
    actions.append(revealHost, nextHost);
    const revealBox = h("div", { class: "gr-recall-revealed", attrs: { hidden: "" } });
    const rates = h("div", { class: "gr-actions" });
    for (const [label, rating] of [["I had it", 3], ["I missed it", 1]] as const) {
      const host = h("span");
      rates.append(host);
      mountButton(app, host, {
        label, size: "sm", variant: rating === 3 ? "secondary" : "outline",
        onClick: () => {
          blind.set(s.id, rating);
          if (blindIndex < situations.length - 1) { blindIndex++; revealed = false; render(); }
          else { blindIndex = situations.length; render(); }
        },
      }, signal);
    }
    const showReveal = () => {
      revealed = true;
      revealBox.removeAttribute("hidden");
      revealBox.replaceChildren(
        h("p", {}, h("strong", { text: "Priority: " }), s.priority),
        h("p", { class: "gr-muted", text: "That is the authored read for this situation. You will see the full option set in Study." }),
        rates);
    };
    mountButton(app, revealHost, { label: "Compare with the read", size: "sm", variant: "secondary", onClick: showReveal }, signal);
    if (revealed) showReveal();
    block.append(card, area, actions, revealBox);
    if (rated) block.append(h("p", { class: "gr-muted", text: "Rated for this situation. Continue to the next one." }));
    if (blindIndex >= situations.length) {
      block.append(h("p", { class: "gr-muted", text: `All ${situations.length} blind reads are done. Finish placement to build the first plan.` }));
    }
    const finish = h("div", { class: "gr-actions" });
    const finishHost = h("span"), skipHost = h("span");
    finish.append(finishHost, skipHost);
    mountButton(app, finishHost, {
      label: blindIndex >= situations.length ? "Finish placement" : "Finish with what I have", size: "default",
      disabled: busy,
      onClick: () => guard(submitPlacement),
    }, signal);
    mountButton(app, skipHost, {
      label: "Skip placement", size: "sm", variant: "ghost",
      title: "Start with an empty model; you can mark items later.",
      onClick: () => guard(() => submitPlacement(true)),
    }, signal);
    block.append(finish);
    return block;
  }

  async function submitPlacement(skip = false): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      const checklist = skip ? {} : Object.fromEntries(picked);
      const blindRows = skip ? [] : [...blind.entries()].map(([situationId, rating]) => ({ situationId, rating }));
      await app.ctx.call("placement.submit", { checklist, blind: blindRows });
      placement = null;
      picked.clear();
      blind.clear();
      blindIndex = 0;
      revealed = false;
      await app.refresh();
      await loadPlacement();
      render();
    } finally { busy = false; }
  }

  // ---- due now ------------------------------------------------------------------------------------------------------
  function dueSection(): HTMLElement {
    const sec = h("section", { class: "gr-today-block" }, h("h3", { text: "Due now" }));
    const now = app.state.now;
    const due = Object.entries(app.state.mastery)
      .filter(([, v]) => v.due !== null && v.due <= now && v.state !== "unknown")
      .sort((a, b) => (a[1].due ?? 0) - (b[1].due ?? 0))
      .slice(0, 5);
    if (!due.length) {
      sec.append(h("p", { class: "gr-muted", text: "Nothing is due. Study a position you have not met, or open the Map." }));
      const row = h("div", { class: "gr-actions" });
      const study = h("span"), map = h("span");
      row.append(study, map);
      mountButton(app, study, { label: "Study", size: "sm", variant: "secondary", onClick: () => app.go("study") }, signal);
      mountButton(app, map, { label: "Map", size: "sm", variant: "ghost", onClick: () => app.go("map") }, signal);
      sec.append(row);
      return sec;
    }
    for (const [id, v] of due) {
      const node = app.graph.node.get(id);
      if (node?.kind === "position" && app.situationsFor(id).length) {
        const sit = app.situationsFor(id)[0]!;
        const card = h("article", { class: "gr-due-card" },
          h("header", {}, h("strong", { text: sit.name }), h("span", { class: "gr-pill", style: `--pill:${STATE_COLOR[v.state]}`, text: STATE_LABEL[v.state] }), v.decaying ? h("span", { class: "gr-decay", text: `decaying ${pct(v.retrievability)}` }) : null),
          h("p", { class: "gr-muted", text: node.summary }),
          h("p", { class: "gr-muted", text: `Can read: ${v.canRead ? "yes" : "no"} · Can do: ${v.canDo ? "yes" : "no"}` }));
        const row = h("div", { class: "gr-actions" });
        const study = h("span"), roll = h("span");
        row.append(study, roll);
        mountButton(app, study, { label: "Study this situation", size: "sm", variant: "secondary", onClick: () => guard(() => app.studyAt(id)) }, signal);
        mountButton(app, roll, { label: "Roll from here", size: "sm", variant: "outline", onClick: () => guard(() => app.rollFrom(id)) }, signal);
        card.append(row, coveredRecall(app, id, signal));
        sec.append(card);
      } else {
        sec.append(coveredRecall(app, id, signal));
      }
    }
    return sec;
  }

  // ---- before class -------------------------------------------------------------------------------------------------
  function beforeClass(): HTMLElement {
    const sec = h("section", { class: "gr-today-block gr-before" }, h("h3", { text: "Before class" }));
    const plan = app.state.today.plan;
    if (!plan) {
      sec.append(h("p", { class: "gr-muted", text: "The plan is being built from your holes and due items." }));
      return sec;
    }
    if (plan.focus) sec.append(h("p", { class: "gr-muted gr-small", text: `Focus: ${plan.focus}` }));
    const intent = h("input", { class: "gr-intent-input", attrs: { type: "text", "aria-label": "Intent for tonight", maxlength: "400" } });
    intent.value = plan.intent;
    const saveIntent = () => guard(async () => { await app.ctx.call("today.intent", { intent: intent.value }); await app.refresh(); });
    intent.addEventListener("change", saveIntent);
    intent.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); intent.blur(); } });
    sec.append(h("label", { class: "gr-intent" }, h("span", { class: "gr-kicker", text: "Intent for tonight" }), intent));
    const log = h("span");
    sec.append(h("div", { class: "gr-actions" }, log));
    mountButton(app, log, {
      label: "Log tonight with this intent", size: "sm", variant: "outline",
      title: "Opens Log with the intent already written.",
      onClick: () => { setMatLogDraft(app, { text: plan.intent, date: app.state.today.date }); app.go("matlog"); },
    }, signal);
    for (const drill of plan.drills) sec.append(drillCard(drill));
    return sec;
  }

  function drillCard(drill: Drill): HTMLElement {
    const card = h("article", { class: "gr-drill gr-today-drill" },
      h("header", { class: "gr-drill-head" }, h("h4", { text: drill.title }),
        h("span", { class: "gr-tag", text: `you: ${drill.perspective}` }),
        drill.missingPrerequisite ? h("span", { class: "gr-tag gr-tag-missing", text: `missing: ${drill.missingPrerequisite}` }) : null),
      h("div", { class: "gr-chips" }, h("span", { class: "gr-tag", text: `start: ${itemName(app.graph, drill.startPosition)}` }), drill.targetEdge ? h("span", { class: "gr-tag", text: `target: ${itemName(app.graph, drill.targetEdge)}` }) : null),
      h("ul", {}, ...drill.constraints.map(c => h("li", { text: c }))),
      h("p", {}, h("strong", { text: "Win: " }), drill.winCondition),
      h("p", {}, h("strong", { text: "Reset: " }), drill.resetRule));
    const row = h("div", { class: "gr-actions" });
    const study = h("span"), roll = h("span");
    row.append(study, roll);
    mountButton(app, study, { label: "Study it", size: "sm", variant: "secondary", onClick: () => guard(() => app.studyAt(drill.startPosition)) }, signal);
    mountButton(app, roll, { label: "Roll from here", size: "sm", variant: "outline", onClick: () => guard(() => app.rollFrom(drill.startPosition)) }, signal);
    card.append(row);
    return card;
  }

  // ---- after class --------------------------------------------------------------------------------------------------
  function afterClass(): HTMLElement {
    const sec = h("section", { class: "gr-today-block gr-after" }, h("h3", { text: "After class" }));
    const plan: TodayPlan | null = app.state.today.plan;
    if (!plan?.drills.length) {
      sec.append(h("p", { class: "gr-muted", text: "No drills to check in yet." }));
      return sec;
    }
    sec.append(h("p", { class: "gr-muted", text: "One tap per drill. This is mat evidence (drill channel), not a simulator rep. It also keeps the streak alive." }));
    for (const drill of plan.drills) {
      const done = app.state.today.checkins.find(c => c.positionId === drill.startPosition && c.date === app.state.today.date);
      const card = h("article", { class: "gr-checkin" },
        h("div", { class: "gr-checkin-head" }, h("strong", { text: drill.title }), done ? h("span", { class: "gr-badge", text: `checked in: ${done.outcome}` }) : null));
      const row = h("div", { class: "gr-actions" });
      for (const outcome of ["got-it", "partial", "never"] as const) {
        const host = h("span");
        row.append(host);
        mountButton(app, host, {
          label: CHECK_LABEL[outcome], size: "sm", variant: outcome === "got-it" ? "secondary" : "outline", disabled: busy,
          onClick: () => guard(async () => {
            if (busy) return;
            busy = true;
            try {
              await app.ctx.call("today.checkin", {
                positionId: drill.startPosition, outcome, title: drill.title,
                ...(drill.targetEdge ? { targetEdge: drill.targetEdge } : {}),
              });
              await app.refresh();
            } finally { busy = false; }
          }),
        }, signal);
      }
      card.append(row);
      sec.append(card);
    }
    const recent = app.state.today.checkins.slice(-6).reverse();
    if (recent.length) {
      sec.append(h("h4", { text: "Recent check-ins" }),
        h("ul", { class: "gr-checkin-list" }, ...recent.map(c => h("li", { text: `${c.date} · ${itemName(app.graph, c.positionId)} · ${c.outcome}` }))));
    }
    return sec;
  }

  app.subscribe(topic => { if (topic === "state" || topic === "focus") render(); }, signal);
  const offNote = app.ctx.onNotification(ev => { if (ev.topic === "today-changed") render(); });
  const offResync = app.ctx.onResync(() => render());
  render();
  return () => { alive = false; offNote(); offResync(); root.remove(); };
}
