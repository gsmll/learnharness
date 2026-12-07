/** Post-roll review: the timeline, turning points, mistakes with the better choice, and replay. */
import { RULESET_LABEL } from "../../types.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { RollReview } from "../../sim/api.ts";
import type { BeatResult, RollView } from "../../sim/types.ts";
import { h } from "../dom.ts";
import {
  LEVEL_LABEL, MOMENT_LABEL, MODE_LABEL, STYLE_LABEL, beatHeadline, clockText, momentForBeat, opponentVoice, rollOutcome,
  scoreLine, situationLabel, type RollUIState,
} from "./state.ts";

export interface ReviewActions {
  replay(beat: BeatResult): void;
  study(beat: BeatResult): void;
  practiceFrom(beat: BeatResult): void;
  again(): void;
}

export interface ReviewScreen {
  root: HTMLElement;
  sceneHost: HTMLElement;
  /** Which beat is shown in the detail pane and highlighted in the timeline. */
  selected(): BeatResult | null;
  destroy(): void;
}

export function createReviewScreen(
  review: RollReview,
  view: RollView,
  recorded: number,
  situations: SituationListItem[],
  st: RollUIState,
  actions: ReviewActions,
): ReviewScreen {
  const root = h("div", { class: "gr-review" });
  const sceneHost = h("div", { class: "gr-roll-stage gr-review-stage", attrs: { "aria-label": "Replay of the roll" } });
  const detailHost = h("div", { class: "gr-review-detail" });
  const timelineHost = h("div", { class: "gr-timeline" });

  const momentCounts = review.moments.reduce<Record<string, number>>((acc, m) => { acc[m.kind] = (acc[m.kind] ?? 0) + 1; return acc; }, {});
  const firstTurning = review.moments.find(m => m.kind === "turning-point") ?? review.moments.find(m => m.kind === "mistake");
  const outcome = rollOutcome(view, situations);
  let selected: BeatResult | null =
    view.beats.find(b => b.index === firstTurning?.beat) ?? view.beats[view.beats.length - 1] ?? null;

  const header = h("header", { class: "gr-review-head" },
    h("div", {},
      h("h2", { class: "gr-title", text: "Roll review" }),
    ),
    h("div", { class: `gr-review-result gr-finish-${outcome.kind}` },
      h("div", { class: "gr-review-result-head" },
        h("span", { class: "gr-finish-badge", text: outcome.badge }),
        outcome.method ? h("span", { class: "gr-kicker", text: outcome.method }) : null,
      ),
      h("h3", { class: "gr-review-result-title", text: outcome.title }),
      h("p", { class: "gr-review-result-detail", text: outcome.detail }),
      h("p", { class: "gr-review-result-meta", text: `Final: ${outcome.finalPosition} · You ${scoreLine(view.score, "you")} · him ${scoreLine(view.score, "them")}` }),
    ),
    h("p", { class: "gr-lead", text: opponentVoice(review.summary) }),
    h("div", { class: "gr-review-tags" },
      ...(Object.entries(momentCounts).map(([kind, count]) =>
        h("span", { class: `gr-badge gr-badge-${kind}`, text: `${count} ${MOMENT_LABEL[kind as keyof typeof MOMENT_LABEL].toLowerCase()}${count === 1 ? "" : "s"}` }))),
    ),
    h("div", { class: "gr-review-meta" },
      h("span", { text: `${STYLE_LABEL[view.config.style]} ${LEVEL_LABEL[view.config.level].toLowerCase()} · ${view.config.opponentKg} kg · ${RULESET_LABEL[view.config.ruleset]} · ${clockText(view.config.roundSeconds)} · ${view.config.decisionSeconds ? `${view.config.decisionSeconds} s beats` : "untimed"} · ${MODE_LABEL[st.session?.mode ?? "practice"]}` }),
      h("span", { text: review.evidence.length ? `Simulated evidence for ${review.evidence.length} item${review.evidence.length === 1 ? "" : "s"}${recorded ? " (recorded now)" : " (already recorded)"}.` : "No new simulated evidence." }),
    ),
  );

  const footer = h("div", { class: "gr-review-foot" });
  const again = h("button", { class: "gr-btn gr-btn-secondary", text: "Roll again", attrs: { type: "button" } });
  again.addEventListener("click", () => actions.again());
  const study = h("button", { class: "gr-btn gr-btn-ghost", text: "Study this situation", attrs: { type: "button" } });
  const practice = h("button", { class: "gr-btn gr-btn-primary", text: "Practice from here", attrs: { type: "button" } });
  const replay = h("button", { class: "gr-btn gr-btn-ghost", text: "Replay beat", attrs: { type: "button" } });
  study.addEventListener("click", () => { if (selected) actions.study(selected); });
  practice.addEventListener("click", () => { if (selected) actions.practiceFrom(selected); });
  replay.addEventListener("click", () => { if (selected) actions.replay(selected); });
  footer.append(again, replay, study, practice);

  const rail = h("aside", { class: "gr-review-rail", attrs: { "aria-label": "Beat timeline" } },
    detailHost,
    h("h3", { class: "gr-rpanel-title", text: "Timeline" }),
    timelineHost,
  );
  root.append(
    h("section", { class: "gr-review-main" }, header, sceneHost, footer),
    rail,
  );

  function renderDetail(): void {
    detailHost.replaceChildren();
    if (!selected) { detailHost.append(h("p", { class: "gr-muted", text: "No beats were played." })); return; }
    const beat = selected;
    const head = beatHeadline(beat);
    const moment = momentForBeat(review.moments, beat);
    const rawMoment = moment?.text ?? "";
    const momentText = opponentVoice(rawMoment);
    const reasons = beat.reasons.filter(reason => reason.text !== rawMoment).slice(0, 2);
    const rawTerminal = beat.terminal?.note ?? "";
    const terminalText = opponentVoice(rawTerminal);
    const showTerminal = !!rawTerminal && rawTerminal !== rawMoment && !beat.reasons.some(reason => reason.text === rawTerminal);
    detailHost.append(
      h("div", { class: "gr-review-card" },
        h("div", { class: "gr-review-card-head" },
          h("span", { class: "gr-kicker", text: `Beat ${beat.index + 1} · ${clockText(beat.t)}` }),
          moment ? h("span", { class: `gr-badge gr-badge-${moment.kind}`, text: MOMENT_LABEL[moment.kind] }) : null,
        ),
        h("p", { class: "gr-review-pos", text: `${situationLabel(situations, beat.fromSituation)} → ${situationLabel(situations, beat.toSituation)}` }),
        h("p", { class: `gr-review-line gr-review-you`, text: `You: ${head.you}` }),
        h("p", { class: `gr-review-line gr-review-them`, text: `Him: ${head.them}`, title: opponentVoice(beat.them.intent) }),
        reasons.length ? h("ul", { class: "gr-feedback-reasons" }, ...reasons.map(reason => h("li", { class: `gr-reason gr-reason-${reason.side}`, text: reason.side === "them" ? opponentVoice(reason.text) : reason.text }))) : null,
        moment ? h("p", { class: "gr-review-moment", text: momentText }) : null,
        beat.better ? h("p", { class: "gr-review-better" }, h("strong", { text: `Better: ${beat.better.name}. ` }), beat.better.why) : null,
        showTerminal ? h("p", { class: "gr-review-terminal", text: terminalText }) : null,
      ),
    );
  }

  function renderTimeline(): void {
    timelineHost.replaceChildren();
    if (!view.beats.length) { timelineHost.append(h("p", { class: "gr-muted", text: "No beats to replay." })); return; }
    for (const beat of view.beats) {
      const moment = momentForBeat(review.moments, beat);
      const head = beatHeadline(beat);
      const button = h("button", {
        class: `gr-tl-row${beat === selected ? " gr-tl-on" : ""}`,
        attrs: { type: "button" },
        on: { click: () => { selected = beat; renderDetail(); renderTimeline(); rail.scrollTop = 0; actions.replay(beat); } },
      },
        h("span", { class: "gr-tl-n", text: String(beat.index + 1) }),
        h("span", { class: "gr-tl-body" },
          h("span", { class: "gr-tl-line gr-review-you", text: `You: ${head.you}` }),
          h("span", { class: "gr-tl-line gr-review-them", text: `Him: ${head.them}` }),
          h("span", { class: "gr-tl-meta", text: `${clockText(beat.t)} · ${situationLabel(situations, beat.fromSituation)}` }),
        ),
        moment ? h("span", { class: `gr-badge gr-badge-${moment.kind}`, text: MOMENT_LABEL[moment.kind] }) : null,
      );
      timelineHost.append(button);
    }
  }

  renderDetail();
  renderTimeline();
  return {
    root,
    sceneHost,
    selected: () => selected,
    destroy: () => root.remove(),
  };
}
