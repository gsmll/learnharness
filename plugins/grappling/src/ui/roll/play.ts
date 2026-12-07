/** The Roll screen: scene, top strip, opponent read, your state, grouped moves, combo planner and beat feedback. */
import type { PluginDictationHandle } from "learnharness-plugin-api";
import { gradeBeats, initLadder, ladderEvent, LADDER_LABEL, type BeatGrade, type DecisionScore, type LadderMode, type LadderState } from "../../rpg/decide.ts";
import type { SituationListItem } from "../../rpg/view.ts";
import type { BeatResult, Choice, ChoiceView, Force, PlanStep, RollView } from "../../sim/types.ts";
import type { App } from "../app.ts";
import { h } from "../dom.ts";
import {
  CHOICE_PREVIEW, PLAN_LIMIT, beatHeadline, choiceKey, choicePreview, choiceUsefulness, clockText, conditionTags, controlChips,
  flatChoices, groupChoices, hisForces, likelyPreview, missingWarnings, oddsBand, oddsText, opponentIntentText, opponentVoice,
  pendingScoreText, percent, planAdd, planMove, planRemove, planWithCondition, rollOutcome, situationLabel, stageLabel,
  type RollOutcome, type RollUIState,
} from "./state.ts";

export interface PlayActions {
  choose(choice: Choice): void;
  wait(): void;
  setPlan(plan: PlanStep[]): void;
  rewind(): void;
  reviewRoll(): void;
  whatIf(choice: Choice, tag: string): void;
  newRoll(): void;
  again(): void;
  practiceFromKey(beat: BeatResult): void;
  /** Grade a Blind answer on the service (writes decide evidence) and return the choice to commit, if any. */
  blind(text: string): Promise<{ score: DecisionScore; choice: Choice | null }>;
}

export interface PlayScreen {
  root: HTMLElement;
  sceneHost: HTMLElement;
  update(view: RollView, st: RollUIState, situations: SituationListItem[]): void;
  feedback(beat: BeatResult | null, hypothetical: boolean): void;
  /** Mark the scene playback so the readout stays legible while bodies move. */
  setPlaying(on: boolean): void;
  armTimer(seconds: number, onExpire: () => void): void;
  stopTimer(): void;
  /** The 1–9 key mapping respects collapsed groups. */
  keyChoice(index: number): ChoiceView | null;
  destroy(): void;
}

function bar(fillClass = ""): HTMLElement {
  const el = h("span", { class: "gr-bar-track" }, h("span", { class: `gr-bar-fill ${fillClass}` }));
  return el;
}
function setBar(track: HTMLElement, value: number): void {
  const fill = track.firstElementChild as HTMLElement | null;
  if (fill) fill.style.width = `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

/** Minimal Web Speech shape; browsers expose it as SpeechRecognition or webkitSpeechRecognition. */
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

/** Deterministic shuffle so a re-render does not reshuffle the same decision. */
const LADDER_TITLE: Record<LadderMode, string> = {
  read: "Everything shown: odds, missing needs, cues and his likely next actions.",
  decide: "Names only, shuffled. Odds and missing needs stay hidden until you commit.",
  blind: "No list: say the move. It is fuzzy-matched and graded against the best available action.",
  timed: "Decide with a 4-second clock; when it expires the moment passes.",
};

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let a = seed | 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function createPlayScreen(actions: PlayActions, app?: App): PlayScreen {
  const widgetAbort = new AbortController();
  const root = h("div", { class: "gr-rollscr" });
  const sceneHost = h("div", { class: "gr-roll-stage", attrs: { "aria-label": "The roll in progress" } });

  // ---- top strip ------------------------------------------------------------------------------------------------
  const clock = h("span", { class: "gr-clock-text", text: "0:00" });
  const clockSub = h("span", { class: "gr-clock-sub" });
  const timerChip = h("span", { class: "gr-timer", attrs: { hidden: "" } });
  const positionName = h("strong", { class: "gr-pos-name" });
  const modeBadge = h("span", { class: "gr-badge" });
  const scoreCells = {
    you: { points: h("b"), advantages: h("span"), penalties: h("span") },
    them: { points: h("b"), advantages: h("span"), penalties: h("span") },
  };
  const pendingScore = h("span", { class: "gr-score-pending", attrs: { hidden: "", title: "IBJJF: hold the position for three seconds before the points count" } });
  const yourFatigue = bar("gr-fatigue-you");
  const theirFatigue = bar("gr-fatigue-them");
  const yourFatigueValue = h("span", { class: "gr-fat-value" });
  const theirFatigueValue = h("span", { class: "gr-fat-value" });
  const strip = h("div", { class: "gr-roll-strip" },
    h("div", { class: "gr-clockbox" }, clock, clockSub, timerChip),
    h("div", { class: "gr-posbox" },
      h("div", { class: "gr-pos-head" }, h("span", { class: "gr-kicker", text: "Position" }), modeBadge),
      positionName,
    ),
    h("div", { class: "gr-fatbox" },
      h("div", { class: "gr-fat", attrs: { title: "Your fatigue" } }, h("span", { class: "gr-fat-head" }, h("span", { class: "gr-kicker", text: "You" }), yourFatigueValue), yourFatigue),
      h("div", { class: "gr-fat", attrs: { title: "His fatigue" } }, h("span", { class: "gr-fat-head" }, h("span", { class: "gr-kicker", text: "Him" }), theirFatigueValue), theirFatigue),
    ),
    h("div", { class: "gr-scoreboard" },
      h("div", { class: "gr-score-head" }, h("span"), h("span", { text: "Pts" }), h("span", { text: "Adv" }), h("span", { text: "Pen" })),
      h("div", { class: "gr-score-row gr-score-you" }, h("span", { text: "You" }), scoreCells.you.points, scoreCells.you.advantages, scoreCells.you.penalties),
      h("div", { class: "gr-score-row gr-score-them" }, h("span", { text: "Him" }), scoreCells.them.points, scoreCells.them.advantages, scoreCells.them.penalties),
      pendingScore,
    ),
  );

  // ---- opponent panel -------------------------------------------------------------------------------------------
  const intentText = h("p", { class: "gr-intent" });
  const forcesHost = h("div", { class: "gr-forces" });
  const likelyHost = h("div", { class: "gr-chips gr-likely" });
  const likelyWrap = h("div", { class: "gr-sub" }, h("span", { class: "gr-kicker", text: "Likely next" }), likelyHost);
  const whatIfButton = h("button", { class: "gr-btn gr-btn-ghost gr-btn-sm", text: "What if…", attrs: { type: "button", "aria-pressed": "false" } });
  const whatIfSelect = h("select", { class: "gr-whatif-select", attrs: { "aria-label": "What if he does" } });
  const whatIfRow = h("div", { class: "gr-whatif" }, whatIfButton, whatIfSelect);

  // ---- your state -----------------------------------------------------------------------------------------------
  const yourControls = h("div", { class: "gr-chips" });
  const theirControls = h("div", { class: "gr-chips" });
  const dialsHost = h("div", { class: "gr-dials" });

  // ---- moves ----------------------------------------------------------------------------------------------------
  const movesHost = h("div", { class: "gr-move-groups" });
  const ladderHost = h("div", { class: "gr-row gr-ladder" });
  const clockChip = h("span", { class: "gr-badge gr-badge-timer", attrs: { hidden: "" } });
  const blindHost = h("div", { class: "gr-blind-roll" });
  const whatIfBanner = h("p", { class: "gr-whatif-banner", attrs: { hidden: "" } });
  const waitButton = h("button", { class: "gr-btn gr-btn-secondary", attrs: { type: "button" } });
  const rewindButton = h("button", { class: "gr-btn gr-btn-ghost", text: "Rewind beat", attrs: { type: "button" } });
  const newRollButton = h("button", { class: "gr-btn gr-btn-ghost gr-btn-sm", text: "New roll", attrs: { type: "button" } });
  waitButton.addEventListener("click", () => { lastCommit = null; actions.wait(); });
  rewindButton.addEventListener("click", () => actions.rewind());
  newRollButton.addEventListener("click", () => actions.newRoll());

  // ---- planner ---------------------------------------------------------------------------------------------------
  const planHost = h("div", { class: "gr-plan-list" });
  const planHint = h("p", { class: "gr-muted gr-small" });

  // ---- end of roll -----------------------------------------------------------------------------------------------
  const finishBadge = h("span", { class: "gr-finish-badge" });
  const finishTitle = h("h2", { class: "gr-finish-title" });
  const finishDetail = h("p", { class: "gr-finish-detail" });
  const finishMeta = h("p", { class: "gr-finish-meta" });
  const finishScore = h("div", { class: "gr-finish-score" });
  const finishReview = h("button", { class: "gr-btn gr-btn-primary gr-btn-lg", text: "Review the roll", attrs: { type: "button" } });
  const finishAgain = h("button", { class: "gr-btn gr-btn-secondary", text: "Roll again", attrs: { type: "button" } });
  const finishPractice = h("button", { class: "gr-btn gr-btn-secondary", text: "Practice the finish", attrs: { type: "button" } });
  const finishSetup = h("button", { class: "gr-btn gr-btn-ghost gr-btn-sm", text: "Change setup", attrs: { type: "button" } });
  let finishOutcome: RollOutcome | null = null;
  finishReview.addEventListener("click", () => actions.reviewRoll());
  finishAgain.addEventListener("click", () => actions.again());
  finishPractice.addEventListener("click", () => { if (finishOutcome?.beat) actions.practiceFromKey(finishOutcome.beat); });
  finishSetup.addEventListener("click", () => actions.newRoll());
  const finishPanel = h("section", { class: "gr-rpanel gr-finish", attrs: { hidden: "", "aria-label": "Roll result" } },
    h("div", { class: "gr-finish-head" }, h("span", { class: "gr-kicker", text: "Roll over" }), finishBadge),
    finishTitle,
    finishDetail,
    finishMeta,
    finishScore,
    h("div", { class: "gr-finish-actions" }, finishReview, finishAgain, finishPractice, finishSetup),
  );

  const feedbackHost = h("div", { class: "gr-roll-feedback", attrs: { "aria-live": "polite" } });

  const oppPanel = h("section", { class: "gr-rpanel gr-rpanel-opp" },
    h("h3", { class: "gr-rpanel-title", text: "He's doing" }),
    intentText,
    forcesHost,
    likelyWrap,
    whatIfRow,
  );
  const statePanel = h("section", { class: "gr-rpanel" },
    h("h3", { class: "gr-rpanel-title", text: "Your state" }),
    h("div", { class: "gr-controls-row" }, h("span", { class: "gr-kicker", text: "You" }), yourControls),
    h("div", { class: "gr-controls-row" }, h("span", { class: "gr-kicker", text: "Him" }), theirControls),
    dialsHost,
  );
  const movePanel = h("section", { class: "gr-rpanel" },
    h("h3", { class: "gr-rpanel-title" }, "Your move", h("span", { class: "gr-keyhint", text: "1–9" })),
    ladderHost,
    clockChip,
    blindHost,
    whatIfBanner,
    movesHost,
    h("div", { class: "gr-move-foot" }, waitButton, rewindButton, newRollButton),
  );
  const planPanel = h("section", { class: "gr-rpanel" },
    h("h3", { class: "gr-rpanel-title" }, "Combo planner", h("span", { class: "gr-keyhint", text: `${PLAN_LIMIT} max` })),
    planHost,
    planHint,
  );

  root.append(
    h("section", { class: "gr-roll-main" },
      strip,
      sceneHost,
      feedbackHost,
    ),
    h("aside", { class: "gr-roll-rail", attrs: { "aria-label": "Read and decide" } },
      finishPanel,
      oppPanel,
      movePanel,
      statePanel,
      planPanel,
    ),
  );

  let lastView: RollView | null = null;
  /** Beats fed to the coach grade in this screen; reset on a new roll and trimmed on rewind. */
  let gradedBeats: BeatResult[] = [];
  let lastState: RollUIState | null = null;
  let situations: SituationListItem[] = [];
  let timerId: number | undefined;
  let lastBeatCount = 0;
  let difficulty: LadderMode | null = null;
  let ladder: LadderState = initLadder({ mode: "read" });
  let ladderClockId: number | undefined;
  let ladderDeadline = 0;
  let lastCommit: ChoiceView | null = null;
  let lastBlind: { text: string; matched: string; rating: 1 | 2 | 3 | 4; reasons: string[] } | null = null;
  let lastGrade: BeatGrade | null = null;

  /** The decision screen hides odds, missing needs and likely-next until the learner commits. */
  function hidingAnswer(): boolean {
    return ladder.phase === "choosing" && (difficulty === "decide" || difficulty === "blind" || difficulty === "timed");
  }
  function stopLadderClock(): void {
    if (ladderClockId !== undefined) window.clearInterval(ladderClockId);
    ladderClockId = undefined;
    clockChip.hidden = true;
  }
  function startLadderClock(view: RollView): void {
    stopLadderClock();
    if (difficulty !== "timed" || ladder.phase !== "choosing" || view.over) return;
    ladderDeadline = performance.now() + 4000;
    clockChip.hidden = false;
    const tick = (): void => {
      const left = ladderDeadline - performance.now();
      clockChip.textContent = `${Math.max(0, left / 1000).toFixed(1)} s`;
      if (left <= 0) {
        stopLadderClock();
        ladder = ladderEvent(ladder, { type: "expire" });
        // Timed means the moment passes: submit the wait, whichever beat clock fires first.
        actions.wait();
      }
    };
    tick();
    ladderClockId = window.setInterval(tick, 200);
  }
  function resetLadder(view: RollView, keepBlind = false): void {
    stopBlindRecognition();
    ladder = initLadder({ mode: difficulty ?? "read", seed: view.beats.length + 1, optionIds: view.choices.filter(c => c.choice.kind !== "wait").map(c => choiceKey(c.choice)) });
    if (!keepBlind) lastBlind = null;
    startLadderClock(view);
  }
  function renderLadder(): void {
    ladderHost.replaceChildren();
    for (const mode of ["read", "decide", "blind", "timed"] as const) {
      const on = (difficulty ?? "read") === mode;
      ladderHost.append(h("button", {
        class: `gr-btn gr-btn-sm ${on ? "gr-btn-on" : "gr-btn-ghost"}`, text: mode === "timed" ? `${LADDER_LABEL[mode]} 4 s` : LADDER_LABEL[mode],
        attrs: { type: "button", "aria-pressed": String(on), title: LADDER_TITLE[mode] },
        on: { click: () => { if (difficulty !== mode) { difficulty = mode; if (lastView) resetLadder(lastView); if (lastView && lastState) renderChoices(lastView, lastState); } } },
      }));
    }
    ladderHost.append(h("span", {
      class: "gr-muted gr-small",
      text: difficulty === "blind" ? "Say the move before the list appears."
        : difficulty === "decide" ? "Names only until you commit."
        : difficulty === "timed" ? "Four seconds, then the moment passes." : "",
    }));
  }

  function conditionSelect(step: PlanStep, index: number, view: RollView): HTMLElement {
    const select = h("select", { class: "gr-plan-cond", attrs: { "aria-label": `Condition for plan step ${index + 1}` } });
    select.append(h("option", { text: "always", attrs: { value: "" } }));
    for (const tag of conditionTags(view)) select.append(h("option", { text: tag, attrs: { value: tag } }));
    select.value = step.ifTheyDo?.[0] ?? "";
    select.addEventListener("change", () => {
      const plan = planWithCondition(view.plan, index, select.value ? [select.value] : []);
      actions.setPlan(plan);
    });
    return select;
  }

  function renderPlan(view: RollView): void {
    planHost.replaceChildren();
    if (!view.plan.length) {
      planHost.append(h("p", { class: "gr-muted gr-small", text: "Queue a choice with ＋. On Space, wait runs the next step that applies." }));
      planHint.textContent = "Steps fire in order, one per beat. A condition waits for him to show that action first.";
      return;
    }
    view.plan.forEach((step, index) => {
      const choice = view.choices.find(c => choiceKey(c.choice) === choiceKey(step.choice));
      const name = choice?.name ?? (step.choice.kind === "wait" ? "Wait" : step.choice.id);
      planHost.append(h("div", { class: "gr-plan-step" },
        h("span", { class: "gr-plan-n", text: String(index + 1) }),
        h("span", { class: "gr-plan-name", text: name }),
        h("span", { class: "gr-plan-controls" },
          h("button", { class: "gr-icon-btn", text: "↑", title: "Move earlier", attrs: { type: "button", "aria-label": "Move step earlier", ...(index === 0 ? { disabled: "" } : {}) }, on: { click: () => actions.setPlan(planMove(view.plan, index, index - 1)) } }),
          h("button", { class: "gr-icon-btn", text: "↓", title: "Move later", attrs: { type: "button", "aria-label": "Move step later", ...(index === view.plan.length - 1 ? { disabled: "" } : {}) }, on: { click: () => actions.setPlan(planMove(view.plan, index, index + 1)) } }),
          h("button", { class: "gr-icon-btn", text: "×", title: "Remove from plan", attrs: { type: "button", "aria-label": "Remove plan step" }, on: { click: () => actions.setPlan(planRemove(view.plan, index)) } }),
        ),
        conditionSelect(step, index, view),
      ));
    });
    planHint.textContent = "On Space, wait runs the next applicable step and consumes it.";
  }

  function forceRow(force: Force): HTMLElement {
    const track = bar("gr-force-fill");
    setBar(track, force.magnitude);
    return h("div", { class: "gr-force gr-force-his" },
      h("span", { class: "gr-force-side gr-force-them", text: "His" }),
      h("span", { class: "gr-force-text", text: `${force.from.replace(/-/g, " ")} → ${force.on.replace(/-/g, " ")}` }),
      h("span", { class: "gr-force-dir", text: force.dir.replace(/-/g, " ") }),
      track,
      h("span", { class: "gr-force-label", text: force.label, title: force.label }),
    );
  }

  function choiceRow(choice: ChoiceView, key: number | null, view: RollView, st: RollUIState, hidden: boolean): HTMLElement {
    if (hidden) {
      const main = h("button", { class: "gr-choice-main gr-choice-hidden-main", attrs: { type: "button", title: choice.name, ...(view.over ? { disabled: "" } : {}) } },
        h("span", { class: "gr-choice-key", text: key ? String(key) : "" }),
        h("span", { class: "gr-choice-body" }, h("span", { class: "gr-choice-top" }, h("span", { class: "gr-choice-name", text: choice.name }))),
      );
      main.addEventListener("click", () => {
        if (view.over) return;
        lastCommit = choice;
        if (st.whatIf && st.whatIfTag) actions.whatIf(choice.choice, st.whatIfTag);
        else actions.choose(choice.choice);
      });
      return h("div", { class: "gr-choice gr-choice-hidden" }, h("div", { class: "gr-choice-row" }, main));
    }
    const band = oddsBand(choice.odds);
    const missing = missingWarnings(choice, 2);
    const cueId = `${choice.tag}|${choice.name}`;
    const cue = h("p", { class: "gr-choice-cue", text: choice.cue, attrs: st.openCue === cueId ? {} : { hidden: "" } });
    const stage = stageLabel(choice);
    const main = h("button", { class: "gr-choice-main", attrs: { type: "button", title: choice.cue, ...(view.over ? { disabled: "" } : {}) } },
      h("span", { class: "gr-choice-key", text: key ? String(key) : "" }),
      h("span", { class: "gr-choice-body" },
        h("span", { class: "gr-choice-top" },
          h("span", { class: "gr-choice-name" }, choice.name, stage ? h("span", { class: "gr-choice-stage", text: stage, attrs: { title: "Staged finish: entry, lock, then finishing beat; he defends each stage" } }) : null),
          h("span", { class: "gr-choice-odds-value", text: oddsText(choice.odds) }),
        ),
        h("span", { class: "gr-choice-odds" }, bar(`gr-odds-${band}`)),
        missing.length
          ? h("span", { class: "gr-choice-warns" }, ...missing.map(m => h("span", { class: `gr-choice-warn${m.hard ? " gr-warn-hard" : ""}`, text: m.why, title: m.hard ? "Hard requirement: the move cannot work until this is true" : "Soft requirement: this lowers the odds" })))
          : null,
      ),
    );
    main.addEventListener("click", () => {
      if (view.over) return;
      lastCommit = choice;
      if (st.whatIf && st.whatIfTag) actions.whatIf(choice.choice, st.whatIfTag);
      else actions.choose(choice.choice);
    });
    const prep = h("button", { class: "gr-icon-btn gr-prep", text: "＋", title: view.plan.length >= PLAN_LIMIT ? "Plan is full" : "Add to the combo plan", attrs: { type: "button", "aria-label": `Add ${choice.name} to the plan`, ...(view.plan.length >= PLAN_LIMIT ? { disabled: "" } : {}) } });
    prep.addEventListener("click", event => { event.stopPropagation(); if (view.plan.length < PLAN_LIMIT) actions.setPlan(planAdd(view.plan, choice.choice)); });
    const info = h("button", { class: "gr-icon-btn", text: "?", title: "Show the cue", attrs: { type: "button", "aria-label": `Cue for ${choice.name}` } });
    info.addEventListener("click", () => {
      st.openCue = st.openCue === cueId ? "" : cueId;
      cue.toggleAttribute("hidden", st.openCue !== cueId);
    });
    return h("div", { class: `gr-choice gr-choice-${band}` },
      h("div", { class: "gr-choice-row" }, main, h("span", { class: "gr-choice-actions" }, prep, info)),
      cue,
    );
  }

  let showAll = false;
  let blindText = "";
  let blindRecognition: SpeechRecognitionLike | null = null;
  let blindDict: PluginDictationHandle | null = null;
  function stopBlindRecognition(): void {
    blindRecognition?.stop();
    blindRecognition = null;
    blindDict?.dispose();
    blindDict = null;
  }
  function visibleChoices(view: RollView): ChoiceView[] {
    // Wait already has its own button (and Space); it must not take a ranked move slot or a number key.
    const choices = view.choices.filter(choice => choice.choice.kind !== "wait");
    if (difficulty === "blind" && ladder.phase === "choosing") return [];
    if (hidingAnswer()) return shuffled(choices, ladder.seed + view.beats.length);
    return showAll ? choices : choicePreview(choices, CHOICE_PREVIEW).shown;
  }
  function renderBlind(view: RollView): void {
    blindHost.replaceChildren();
    stopBlindRecognition();
    if (difficulty !== "blind" || ladder.phase !== "choosing" || view.over) return;
    const area = h("textarea", { class: "gr-blind-input", attrs: { rows: "2", placeholder: "Name the move you would take.", "aria-label": "Blind move" } });
    area.value = blindText;
    area.addEventListener("input", () => { blindText = area.value; });
    const row = h("div", { class: "gr-row" }, area);
    const micHost = h("span");
    let hostDictation = false;
    if (app) {
      try {
        blindDict = app.ctx.ui.mountDictation(micHost, {
          onTranscript: text => { blindText = `${blindText ? `${blindText} ` : ""}${text}`; area.value = blindText; },
        }, { signal: widgetAbort.signal });
        hostDictation = !!blindDict;
      } catch { blindDict = null; }
    }
    if (hostDictation) {
      row.append(micHost);
    } else {
      // Web Speech is a fallback for hosts without dictation; Electron has no speech engine.
      const Speech = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike });
      const Ctor = Speech.SpeechRecognition ?? Speech.webkitSpeechRecognition;
      if (Ctor) {
        const mic = h("button", { class: "gr-btn gr-btn-ghost gr-btn-sm", text: "Speak", attrs: { type: "button", title: "Dictate the move (browser speech)" } });
        mic.addEventListener("click", () => {
          if (blindRecognition) { stopBlindRecognition(); mic.textContent = "Speak"; return; }
          const rec = new Ctor();
          rec.continuous = false;
          rec.interimResults = false;
          rec.lang = "en-US";
          rec.onresult = event => {
            const text = Array.from(event.results).flatMap(result => Array.from(result).map(part => part.transcript)).join(" ").trim();
            if (!text) return;
            blindText = `${blindText ? `${blindText} ` : ""}${text}`;
            area.value = blindText;
          };
          rec.onend = () => { blindRecognition = null; mic.textContent = "Speak"; };
          rec.onerror = () => { blindRecognition = null; mic.textContent = "Speak"; };
          blindRecognition = rec;
          mic.textContent = "Stop";
          try { rec.start(); } catch { blindRecognition = null; mic.textContent = "Speak"; }
        });
        row.append(mic);
      }
    }
    const submit = h("button", { class: "gr-btn gr-btn-secondary gr-btn-sm", text: "Commit the move", attrs: { type: "button" } });
    submit.addEventListener("click", () => void submitBlind(view, area.value));
    row.append(submit);
    blindHost.append(h("p", { class: "gr-muted gr-small", text: "Blind: the list is hidden. Say the move; the service grades the read, writes decide evidence, then commits it." }), row);
  }
  async function submitBlind(view: RollView, text: string): Promise<void> {
    stopBlindRecognition();
    if (!text.trim()) { blindHost.append(h("p", { class: "gr-error", text: "Name the move first." })); return; }
    try {
      const res = await actions.blind(text);
      const score = res.score;
      lastBlind = {
        text, matched: score.matchedOptionName ?? "", rating: score.rating,
        reasons: score.reasons.length ? score.reasons : [score.cueMissed ?? "No authored move matched that."],
      };
      if (!res.choice) {
        blindHost.append(h("p", { class: "gr-error", text: lastBlind.reasons[0]! }));
        return;
      }
      const choice = res.choice;
      if (choice.kind === "wait") return;
      lastCommit = view.choices.find(c => c.choice.kind !== "wait" && c.choice.id === choice.id) ?? null;
      actions.choose(choice);
    } catch (error) {
      blindHost.append(h("p", { class: "gr-error", text: error instanceof Error ? error.message : String(error) }));
    }
  }
  function renderChoices(view: RollView, st: RollUIState): void {
    renderLadder();
    movesHost.replaceChildren();
    blindHost.replaceChildren();
    if (view.over) { stopLadderClock(); return; }
    if (difficulty === "blind" && ladder.phase === "choosing") { renderBlind(view); return; }
    const hidden = hidingAnswer();
    const choices = visibleChoices(view);
    if (!choices.length) {
      movesHost.append(h("p", { class: "gr-muted", text: "No move is written for this spot yet." }));
      return;
    }
    if (hidden) {
      movesHost.append(h("div", { class: "gr-move-group" },
        h("h4", { class: "gr-move-group-title", text: "Pick one — names only" }),
        ...choices.map((choice, i) => choiceRow(choice, i < 9 ? i + 1 : null, view, st, true)),
      ));
      movesHost.append(h("p", { class: "gr-muted gr-small", text: "Odds, missing needs and his likely next stay hidden until you commit." }));
      return;
    }
    const all = view.choices.filter(choice => choice.choice.kind !== "wait");
    const { hidden: hiddenCount } = showAll ? { hidden: 0 } : choicePreview(all, CHOICE_PREVIEW);
    for (const section of groupChoices(choices)) {
      movesHost.append(h("div", { class: "gr-move-group" },
        h("h4", { class: "gr-move-group-title", text: section.label }),
        ...section.items.map(item => choiceRow(item.choice, item.key, view, st, false)),
      ));
    }
    if (hiddenCount > 0) {
      movesHost.append(h("button", {
        class: "gr-more", attrs: { type: "button" },
        text: `More — ${hiddenCount} other move${hiddenCount === 1 ? "" : "s"}`,
        on: { click: () => { showAll = true; renderChoices(view, st); } },
      }));
    } else if (showAll && all.length > CHOICE_PREVIEW) {
      movesHost.append(h("button", {
        class: "gr-more", attrs: { type: "button" }, text: "Show fewer",
        on: { click: () => { showAll = false; renderChoices(view, st); } },
      }));
    }
  }

  function renderWhatIf(view: RollView, st: RollUIState): void {
    whatIfButton.classList.toggle("gr-btn-on", st.whatIf);
    whatIfButton.setAttribute("aria-pressed", String(st.whatIf));
    whatIfSelect.hidden = !st.whatIf;
    whatIfSelect.replaceChildren();
    const tags = conditionTags(view);
    if (!st.whatIfTag || !tags.includes(st.whatIfTag)) st.whatIfTag = view.opponentIntent.likely[0]?.tag ?? tags[0] ?? "";
    for (const tag of tags) whatIfSelect.append(h("option", { text: tag, attrs: { value: tag } }));
    whatIfSelect.value = st.whatIfTag;
    whatIfBanner.hidden = !st.whatIf;
    whatIfBanner.textContent = st.whatIf
      ? `What-if: your next choice previews against “${st.whatIfTag || "his action"}” without committing.`
      : "";
  }

  function renderControls(view: RollView): void {
    const paint = (host: HTMLElement, side: "you" | "them"): void => {
      host.replaceChildren();
      const chips = controlChips(view.state.controls, side);
      if (!chips.length) { host.append(h("span", { class: "gr-chip gr-chip-static gr-chip-empty", text: "nothing" })); return; }
      for (const chip of chips) {
        host.append(h("span", { class: `gr-chip gr-chip-static${side === "them" ? " gr-chip-them" : ""}` },
          h("span", { text: chip.label }),
          h("span", { class: "gr-q", text: String(chip.quality), title: `Quality ${chip.quality} of 3` }),
        ));
      }
    };
    paint(yourControls, "you");
    paint(theirControls, "them");
  }

  function renderDials(view: RollView): void {
    dialsHost.replaceChildren();
    const body = view.state.you;
    const rows: [string, number][] = [["Posture", body.posture], ["Base", body.base], ["Pressure", body.pressure]];
    for (const [label, value] of rows) {
      const track = bar(value >= 0.6 ? "gr-dial-good" : value >= 0.35 ? "gr-dial-mid" : "gr-dial-low");
      setBar(track, value);
      dialsHost.append(h("div", { class: "gr-dial" }, h("span", { class: "gr-dial-label", text: label }), track, h("span", { class: "gr-dial-value", text: percent(value) })));
    }
  }

  function renderFinish(view: RollView): void {
    const outcome = rollOutcome(view, situations);
    finishOutcome = outcome;
    finishPanel.className = `gr-rpanel gr-finish gr-finish-${outcome.kind}`;
    finishBadge.textContent = outcome.badge;
    finishTitle.textContent = outcome.title;
    finishDetail.textContent = outcome.detail;
    finishDetail.hidden = !outcome.detail;
    finishMeta.textContent = [outcome.method, `Final: ${outcome.finalPosition}`, `${view.beats.length} beat${view.beats.length === 1 ? "" : "s"} · ${clockText(view.t)}`]
      .filter(Boolean).join(" · ");
    finishScore.replaceChildren(...(["you", "them"] as const).map(side => {
      const score = outcome.score[side];
      return h("div", { class: `gr-finish-score-row gr-finish-score-${side}${outcome.winner === side ? " gr-finish-winner" : ""}` },
        h("span", { text: side === "you" ? "You" : "Him" }),
        h("strong", { text: `${score.points} pts` }),
        h("span", { text: `${score.advantages} adv · ${score.penalties} pen` }),
      );
    }));
    finishPractice.textContent = outcome.kind === "you-lose" || outcome.kind === "you-win" ? "Practice the finish" : "Practice the moment";
    finishPractice.disabled = !outcome.beat;
    finishPractice.title = outcome.beat ? `Start a practice roll from ${situationLabel(situations, outcome.beat.fromSituation)}` : "No beat to practise yet";
  }

  function update(view: RollView, st: RollUIState, list: SituationListItem[]): void {
    const first = lastView === null;
    lastView = view;

    lastState = st;
    situations = list;
    clock.textContent = clockText(view.t);
    clockSub.textContent = view.over
      ? `final · ${view.beats.length} beat${view.beats.length === 1 ? "" : "s"}`
      : `${clockText(view.config.roundSeconds)} · beat ${view.beats.length + 1}`;
    positionName.textContent = situationLabel(situations, view.situationId);
    positionName.title = positionName.textContent;
    modeBadge.textContent = view.over ? "Final position" : `${st.session?.mode === "live" ? "Live" : "Practice"} · ${view.config.decisionSeconds ? "timed" : "untimed"}`;
    for (const side of ["you", "them"] as const) {
      const s = view.score[side];
      scoreCells[side].points.textContent = String(s.points);
      scoreCells[side].advantages.textContent = String(s.advantages);
      scoreCells[side].penalties.textContent = String(s.penalties);
    }
    const pending = pendingScoreText(view.score);
    pendingScore.textContent = pending;
    pendingScore.hidden = !pending;
    setBar(yourFatigue, view.state.you.fatigue);
    setBar(theirFatigue, view.state.them.fatigue);
    yourFatigueValue.textContent = percent(view.state.you.fatigue);
    theirFatigueValue.textContent = percent(view.state.them.fatigue);
    yourFatigue.title = `Your fatigue ${percent(view.state.you.fatigue)}`;
    theirFatigue.title = `His fatigue ${percent(view.state.them.fatigue)}`;

    const intent = opponentIntentText(view);
    intentText.textContent = intent;
    intentText.title = intent;
    const forces = hisForces(view.opponentIntent.forces);
    forcesHost.replaceChildren(...forces.slice(0, 5).map(forceRow));
    if (!forces.length) forcesHost.append(h("span", { class: "gr-muted gr-small", text: "No hands on you right now." }));
    else if (forces.length > 5) forcesHost.append(h("span", { class: "gr-muted gr-small", text: `+${forces.length - 5} more` }));
    const likely = likelyPreview(view.opponentIntent.likely, 4);
    likelyHost.replaceChildren(...likely.map(entry =>
      h("button", { class: "gr-chip", attrs: { type: "button", title: `${entry.name} — preview this reaction with what-if` }, on: { click: () => { st.whatIf = true; st.whatIfTag = entry.tag; update(view, st, situations); } } },
        h("span", { text: entry.name }), h("span", { class: "gr-chip-p", text: oddsText(entry.p) }),
      )));
    if (!likely.length) likelyHost.append(h("span", { class: "gr-muted gr-small", text: "Nothing readable." }));

    renderWhatIf(view, st);
    renderControls(view);
    renderDials(view);
    if (difficulty === null) difficulty = st.session?.mode === "live" ? "read" : "decide";
    if (first || view.beats.length !== lastBeatCount) {
      lastBeatCount = view.beats.length;
      showAll = false;
      if (view.beats.at(-1)?.you.choice.kind === "wait") lastCommit = null;
      resetLadder(view, true);
    }
    const hidden = hidingAnswer();
    if (hidden) st.whatIf = false;
    likelyWrap.hidden = hidden || view.over;
    whatIfBanner.hidden = !st.whatIf || hidden;
    renderChoices(view, st);
    renderPlan(view);

    root.classList.toggle("gr-over", view.over);
    oppPanel.hidden = view.over;
    statePanel.hidden = view.over;
    movePanel.hidden = view.over;
    planPanel.hidden = view.over;
    finishPanel.hidden = !view.over;
    if (view.over) renderFinish(view);
    else finishOutcome = null;

    waitButton.textContent = view.plan.length ? "Run plan (Space)" : "Wait (Space)";
    waitButton.disabled = view.over;
    rewindButton.hidden = st.session?.mode !== "practice";
    rewindButton.disabled = !view.beats.length;
    if (st.session?.mode !== "practice") st.whatIf = false;
    whatIfRow.hidden = view.over || st.session?.mode !== "practice" || hidden;
    if (st.whatIf) whatIfSelect.value = st.whatIfTag;
  }

  function feedback(beat: BeatResult | null, hypothetical: boolean): void {
    feedbackHost.replaceChildren();
    if (!beat) { gradedBeats = []; return; }
    const head = beatHeadline(beat);
    const reasons = head.reasons;
    const previous = gradedBeats.at(-1);
    if ((beat.index === 0 && previous && previous.index !== 0) || beat.index < (previous?.index ?? -1)) gradedBeats = [];
    // A distinct beat object is a distinct decision even when the engine reused the same index on a resumed start.
    if (gradedBeats.at(-1) !== beat) gradedBeats.push(beat);
    const sequence = gradedBeats
      .filter(existing => !hypothetical || existing.index !== beat.index)
      .concat(hypothetical ? [beat] : [])
      .sort((a, b) => a.index - b.index);
    lastGrade = gradeBeats(sequence, { maxLessons: 1 }).grades.at(-1) ?? null;
    const committed = lastCommit;
    const commitBits: string[] = [];
    if (committed) {
      commitBits.push(`You chose ${committed.name}: ${oddsText(committed.odds)} when you committed`);
      const missing = missingWarnings(committed, 2);
      if (missing.length) commitBits.push(`missing ${missing.map(m => m.why).join("; ")}`);
    }
    feedbackHost.append(h("div", { class: `gr-feedback${hypothetical ? " gr-feedback-whatif" : ""}` },
      hypothetical ? h("span", { class: "gr-badge gr-badge-whatif", text: "What if (not committed)" }) : null,
      h("div", { class: "gr-feedback-lines" },
        h("span", { class: "gr-feedback-you", text: `You: ${head.you}` }),
        h("span", { class: "gr-feedback-them", text: `Him: ${head.them}`, title: opponentVoice(beat.them.intent) }),
      ),
      lastGrade
        ? h("div", { class: `gr-grade gr-grade-${lastGrade.rating} gr-grade-inline` },
          h("strong", { text: `Decision ${lastGrade.rating}/4 · ${lastGrade.headline}` }),
          lastGrade.lesson ? h("p", { class: "gr-muted gr-small", text: lastGrade.lesson }) : null,
          commitBits.length ? h("p", { class: "gr-muted gr-small", text: commitBits.join(" · ") }) : null,
          lastBlind ? h("p", { class: "gr-muted gr-small", text: `Blind: “${lastBlind.text}” → ${lastBlind.matched || "no match"} (${lastBlind.rating}/4). ${lastBlind.reasons[0] ?? ""}` }) : null,
        )
        : null,
      reasons.length
        ? h("ul", { class: "gr-feedback-reasons" }, ...reasons.map(r => h("li", { class: `gr-reason gr-reason-${r.side}`, text: r.text })))
        : null,
    ));
  }

  /** Keeps the feedback row visually tied to the scene while the playback runs. */
  function setPlaying(on: boolean): void {
    root.classList.toggle("gr-playing", on);
    feedbackHost.setAttribute("aria-busy", String(on));
  }

  function stopTimer(): void {
    if (timerId !== undefined) window.clearInterval(timerId);
    timerId = undefined;
    timerChip.hidden = true;
    timerChip.classList.remove("gr-timer-low");
  }

  function armTimer(seconds: number, onExpire: () => void): void {
    stopTimer();
    if (seconds <= 0) return;
    timerChip.hidden = false;
    const deadline = performance.now() + seconds * 1000;
    const tick = (): void => {
      const left = deadline - performance.now();
      timerChip.textContent = `${Math.max(0, Math.ceil(left / 1000))}s`;
      timerChip.classList.toggle("gr-timer-low", left <= 3000);
      if (left <= 0) {
        stopTimer();
        onExpire();
      }
    };
    tick();
    timerId = window.setInterval(tick, 200);
  }

  whatIfButton.addEventListener("click", () => {
    if (!lastView || !lastState) return;
    lastState.whatIf = !lastState.whatIf;
    renderWhatIf(lastView, lastState);
  });
  whatIfSelect.addEventListener("change", () => {
    if (!lastView || !lastState) return;
    lastState.whatIfTag = whatIfSelect.value;
    renderWhatIf(lastView, lastState);
  });

  return {
    root,
    sceneHost,
    update,
    feedback,
    setPlaying,
    armTimer,
    stopTimer,
    keyChoice: index => {
      if (!lastView) return null;
      const choices = visibleChoices(lastView);
      const choice = hidingAnswer() ? choices[index - 1] ?? null : flatChoices(choices)[index - 1] ?? null;
      if (choice) lastCommit = choice;
      return choice;
    },
    destroy: () => {
      stopTimer();
      stopLadderClock();
      stopBlindRecognition();
      widgetAbort.abort();
      root.remove();
    },
  };
}
