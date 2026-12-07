# Grappling

A LearnHarness community plugin that turns BJJ / grappling into a positional state graph with
dilemma edges, tracks what you actually know with FSRS **per skill channel**, debriefs your mat logs,
runs a beat-by-beat roll simulator with a 3D scene and a post-roll review, keeps the text roll
simulator, and teaches the native prober / teacher / practice agents the domain.

> **Seed content is AI-authored and unverified.** Every built-in entry is marked `source: "seed"`
> and the UI says so. Legality per ruleset is best effort: verify with your coach and the current
> rulebook. Anything you teach, correct or confirm from a debrief overrides the seed.

Start with the sidebar action **Grappling**. The view opens on **Today**, the daily loop: due
reviews, the plan for the next class and the post-class check-in. Open **Settings → Grappling** (or
the view's gear) for the ruleset (IBJJF white belt / ADCC / submission-only), gi vs no-gi (no-gi by
default) and your athlete profile (belt, weight, height, body notes, current game).

## What it does

| Tab | Purpose |
| --- | --- |
| **Today** (default) | The daily loop. **Due now** renders FSRS-due items as playable Study situations or covered recall cards, never as a list of names. **Before class** is 2–3 constrained drills built from your holes plus a one-line intent, each with **Study it** / **Roll from here**. **After class** prefills the mat log with that intent and gives every drill a one-tap check-in (got it / partial / never got there) that writes drill evidence. A streak counts consecutive mat days. First run starts with placement: a "what do you hit / what hits you" checklist from your current game and ten blind situations sampled across hubs, seeded as review evidence. |
| **Roll** | A beat-by-beat grappling simulator. You and the opponent act at the same time; the resolver decides from the micro body state (who controls what, posture, base, pressure, fatigue) and explains every beat in one line per side. Left: the 3D scene and a top strip with the round clock, points / advantages / penalties, position and both fatigue bars. Right: **He's doing** (intent and force readout), **Your state** (controls each side holds plus posture / base / pressure dials), **Your move** (choices grouped Setup / Advance / Attack / Defend / Escape with odds and missing needs, keys 1–9) and a four-step **combo planner** with "only if he does X" conditions. Setup picks start position, opponent style and level, his weight (75 kg default; your profile weight is used for you), ruleset, round length and pace. See *Roll* below. |
| **Study** | The situation walkthrough. You start standing and choose where to go. Left: the 3D figures (when the viewer is built in) and the situation card (name, detail, grips you/them, danger meter, priority, principle chips). Right: **Your options** (name, kind, one-line rationale, success-likelihood bar; *Details* shows requires / risk / steps / every outcome incl. failure branches), **Don't** (illegal under your ruleset, missing prerequisite, low percentage, dangerous, each with the unlock) and **Watch for** (opponent threats with their tell and what they lead to). Choosing animates a reveal ("He sprawls and wins the head → Front headlock: you are caught") with a short note. A **Roll from here** action starts a practice roll from the current situation. See *Study* below. |
| **Map** | Interactive graph (SVG, hand-rolled clustered layout, zoom/pan, level-of-detail labels) of 58 positions, 53 submissions, 22 principles and 304 edges (93 dilemmas). Filters: perspective, layer, family, hub, ruleset legality. Nodes are coloured by mastery channel: **can read** (decision evidence) is distinct from **can do** (mat drill or live rolling); a simulator rep is **rehearsed**. Decaying items get an amber dashed ring. Click a node or edge for details, techniques, dilemmas, principles, clips, mastery, **Mark…**, **Teach me this**, **Study this**, **Roll from here** and a covered **Recall…** check. |
| **Log** | Voice or text dump after training. A debrief worker maps it onto graph ids, asks 2–3 clarifying questions when a detail changes the diagnosis, then you get a **holes report**, **2–3 constrained micro-drills** and a one-tap check-in per drill. Each failure records the missing prerequisite and the opponent's reaction, mapped to a dilemma edge and a Study situation. Unknown techniques become proposals you confirm. The date defaults to the local mat day and evidence is timed to that date, not to when you typed it. |
| **More** | **Library** and **Spar** live behind More so the daily row stays five tabs. Library is the searchable reference and the curriculum: the breadth-first skeleton is a parallel recognition track, not a gate, and the seven dilemma systems are ranked by your holes, due items, current game and ruleset. Spar is the open-ended text roll whose value is the debrief; Roll is the deterministic mechanical sim. |

## Today

The default tab is the daily loop. It is built from the same store as everything else: due FSRS
cards, the holes report and your mat days.

- **First run: placement.** Two minutes before the first plan. The checklist is generated from
  `profile.currentGame` and the graph (each phrase picks its closest items, attacks before
  positions), so the guillotine/kimura/buggy/hip-escape player marks what they hit and what hits
  them. The ten blind reads are sampled one per hub, show only the situation (detail, grips, danger)
  and ask for the priority and the next move before the authored read is revealed. Both seed the
  **know** channel as review evidence: "I hit this" is Good, "it hits me" is Again, and a blind read
  is your own 1–4. Nothing here is scored as a decision or a mat rep.
- **Due now.** `src/mastery.ts` keeps one FSRS card per channel. Any channel whose `due` has passed
  appears here, most overdue first. A position with authored situations renders as a playable Study
  card (**Study this situation** / **Roll from here**); everything else renders as a covered recall
  card. There is no name-only list.
- **Before class.** 2–3 drills from the holes report plus one line of intent. Each drill is built
  from `(position, missing prerequisite, legal target edge)`: the target is filtered by
  `effectiveLegality`, so a white belt is never sent to drill a kneebar from ashi. The intent is
  editable and is what **Log tonight** prefills. **Study it** opens the first authored situation at
  the drill start; **Roll from here** starts a practice roll there.
- **After class.** One tap per drill: **Got it** (drill 3), **Partial** (drill 2), **Never got there**
  (drill 1). That writes **drill** evidence on the position and the target edge; it is mat evidence,
  not a simulator rep. The check-in also counts as a mat day for the streak.
- **Streak.** Consecutive local calendar days with a logged session or a drill check-in. Today or
  yesterday keeps it alive; the best run is shown next to it.
- **Ranking.** The plan's focus is the highest-ranked curriculum unit: holes severity + due items +
  relevance to `currentGame` + legality, with the skeleton as a parallel recognition track. The
  drills themselves come from the holes, so a leg-entanglement player gets attack drills and a
  white-belt ruleset gets no illegal targets.


## Roll

The Roll tab is the realistic "cerebral roll": both athletes act on the same beat (~2.5 s of mat
time), and the result is resolved from the micro state, not from a menu odds table. The authored
situation world (`src/rpg`) supplies the coarse position; `src/sim/annot/` adds the fine state
(controls, posture, base, square, pressure, mobility, fatigue, head position) and tags for every
option, threat and generic setup action. `src/sim/engine.ts` is pure and deterministic for a seed
and choice sequence, so a roll is a small persisted record (`config + choices + plan + forced`) that
replays exactly, before and after a restart.

- **Setup.** Start standing (default) or any authored non-terminal situation; opponent style
  (pressure passer / guard player / wrestler / leg locker / balanced); level (beginner / equal /
  advanced); his weight (default 75 kg; you are 66 kg); ruleset (IBJJF white belt / ADCC /
  submission-only); round length (3 / 5 / 8 / 10 min); pace (untimed, or 5–10 s per beat); mode.
  The last setup is remembered in `rollPrefs`.
- **Reading the beat.** **He's doing** is his intent in the third person plus only the force rows he is
  applying (body part → body part, direction, magnitude, label); a YOU force is never shown there. It
  lists the four most likely next actions with their real share of his distribution. **Your state** lists
  the controls each side holds as quality‑dotted chips and dial bars for your posture, base and pressure.
  The top strip carries the clock, the score under the ruleset, the position name and both fatigue bars;
  under IBJJF a just-landed position shows its pending points ("pending: guard pass 3") until the
  three-second hold completes.
  Each beat resolves one line per side plus at most two reasons while the scene plays the exchange.
- **Choosing.** The rail shows the nine most useful choices for this position and role, grouped under
  compact Setup / Advance / Attack / Defend / Escape headers; the rest are behind **More**. Ranking uses
  the current odds, a small preference for attacks, and a strong penalty for a hard missing need, so a
  locked finish cannot crowd out the grip that unlocks it. Each choice shows an odds bar and up to two
  missing needs (hard needs in amber). Hover or press **?** for the one-line cue. Keys **1–9** choose;
  **Space** waits (which runs the next plan step); **R** rewinds in practice; **Esc** closes a cue.
- **Combos ("prep").** Press **＋** on a choice to queue it (up to four). Each step can carry an
  "only if he does X" condition from the predicted or common action tags, and steps can be reordered
  or removed. On Space, `step({kind:"wait"})` runs the first plan step that applies and consumes it.
- **Live vs Practice.** Live commits every beat. Practice also allows **Rewind beat** and
  **What if…**: choose a reaction (or click a likely action) and the next choice previews that beat
  without committing it. The backend gates both on the persisted session mode.
- **Timed beats.** With a per-beat limit, a visible countdown runs; on expiry the UI clears the queued
  plan and submits `wait`, so the timeout is a real beat with no plan step (a free beat for him).
- **The end of the roll.** A terminal does not jump straight to review. The scene plays the last beat
  and settles on the final position; the rail becomes a finish card with the result (submission by whom
  and how, or the time decision with the score), the final position, the round time and the score.
  **Review the roll** opens the full timeline, **Roll again** starts a fresh roll with the same setup,
  and **Practice the finish** starts a practice roll from the position before the decisive beat.
- **Review.** The review screen repeats the result above `reviewRoll`'s summary and a beat timeline
  with turning points, mistakes (each with the better choice) and good moments. Click a beat to
  replay it in the scene; **Study this situation** opens that situation in Study (via `play.start`),
  and **Practice from here** starts a practice roll from the same situation. Evidence is written once
  per roll on the terminal beat (or on abandon), graded by decision quality (`gradeBeats`), not by
  whether the dice landed; it goes to the `decide` channel, never `drill` or `live`.
- **Submissions are staged.** A finish is a chain (entry → locked → finishing), not a single-beat
  button: he chooses a real defence each beat from the submission's early counters and late escapes,
  and the odds move with control quality, fatigue, weight and level. A tap against a fresh equal
  opponent takes several beats; a failed stage returns to its authored failure position.
- **Calibration.** A 500-roll soak with random learner choices (standing start, equal balanced 75 kg
  opponent, 5-minute rounds) gives a median first submission at 110 s (p25 62.5 s, p75 190 s);
  32.2% of rolls reach time without a submission, the learner loses 339 and wins 0, and end fatigue
  has median 0.53 (p10 0.51, p90 0.54). Ranked play at 66 kg: beginner 45W/1L, equal 17W/14L,
  and a 90 kg opponent 13W/23L. Mirror play (the opponent intent also driving the learner) is
  24W/24L. Setups in the closed-guard repro sit around 46–69%; an unprepared submission entry is
  3% until the grip and angle are built.
- **Persistence.** `src/sim/service.ts` persists each roll (`rolls`, `activeRoll`, `rollPrefs` in
  `store.json`) and exposes `roll.setup`, `roll.start`, `roll.step`, `roll.plan`, `roll.rewind`,
  `roll.whatif`, `roll.view`, `roll.review`, `roll.list`, `roll.resume` and `roll.abandon` (New roll
  ends the current attempt and returns to setup; it stays in history). A restart rebuilds the live
  Roll from its record; the Roll tab resumes the active roll and lands on the review if it was
  finished.
- **Without the sim core.** The Roll tab is coded against `src/sim/api.ts` and feature-detects it. A
  build without `src/sim/engine.ts` (or without `src/three/roll`) still renders the setup and a calm
  placeholder instead of failing; tests inject a small fake Roll.

## Study

- **Modes.** *Explore* shows authored odds, lets you force any outcome ("What if" on an outcome or a threat), rewinds freely (Rewind, Backspace, or click an earlier crumb) and records exposure only. *Live* rolls the outcome with a seeded RNG; Live commits you to your moves, and once a Live run has a step the mode is locked (no Live → Explore → rewind → Live retry loop). After a finish you can take the last move back. Hesitating ("wait", or **Hold still**) on a situation where they have the initiative lets the opponent act first, weighted by the threat weights.
- **Difficulty ladder.** *Read* shows everything. *Decide* shows names only in randomized order: odds, rationale, priority, "answers a threat" and "likely next" stay hidden until you commit, then the expert ranking and the cue you missed appear. *Blind* shows no option list: you state the priority and next move in text or voice, the rubric grades it, then the options appear. *Timed* is Decide or Blind with a short clock. New situations default to Decide; due situations default to Blind.
- **Ruleset.** Options illegal under the selected ruleset move to **Don't** with the reason. Legality comes from the option, else its linked graph item.
- **Evidence.** The decision is scored, not the dice: the **decide** channel gets rating 3 when the choice was among the expert-acceptable options and answered the active threat, rating 1 otherwise. Outcome luck stays in the narrative. An option with no `graphId` falls back to its first principle id, then to the situation's position id, so it still writes evidence. Explore never touches mastery.
- **Bridges.** A situation has **Roll from here**; the Map nodes, holes and drills have **Study this** / **Roll from here**, and a debrief failure has **Study this** at the situation the opponent's reaction opens. A hole or a mat failure leads back into a playable situation rather than only to the graph.
- **Covered recall.** **Recall…** on the Map (and the due cards on Today) shows the prompt first, takes a typed or dictated answer, then reveals the model answer and asks for a 1–4 rating. The answer is never on screen before the attempt.
- **Fog of war.** Situations you have stood in, options tried and outcomes met persist (`journey` in the plugin store, with the run path and terminal result). Unseen outcome targets show as "Unexplored position"; the start picker marks unseen situations with an open dot. Any situation can be a drill start.
- **Explain.** *Why?* / *Go deeper* start one `grappling-explain` worker task only on click, on the model you pick in the compact host picker (`purpose: "user"`); the prompt carries the situation, option and graph context, and the Markdown answer is rendered by the host. *Teach me this* uses `ctx.app.startTeaching`.
- **3D.** When `src/three` exists the scene shows `poseId ?? id` and animates `option.keyframes` on success. **Pose** makes the figures draggable; saving stores a user override keyed by the situation.
- **Keys.** 1–9 pick an option, Backspace rewinds, Esc dismisses the reveal.
- The world (`src/rpg/world`) is AI-authored seed content, unverified. Sections that are not authored yet show a clear empty state; the engine skips options without outcomes and treats outcomes into unwritten situations as "not written yet" without moving the run.

Screenshots (captured against the isolated test server with a loopback stub model; the debrief and
roll text are canned): `docs/roll-ui-setup.png`, `docs/roll-ui.png`, `docs/roll-ui-finish.png`,
`docs/roll-ui-review.png`, `docs/play.png`, `docs/play-details.png`, `docs/map.png`, `docs/map-node.png`,
`docs/library.png`, `docs/matlog.png`, `docs/spar.png`, `docs/spar-debrief.png`,
`docs/today.png`, `docs/today-placement.png`, `docs/today-checkin.png`, `docs/gameplan.png`, `docs/clip-player.png`, `docs/settings.png`.

![Today](docs/today.png)
![Placement](docs/today-placement.png)
![Check-in](docs/today-checkin.png)
![Roll setup](docs/roll-ui-setup.png)
![Roll](docs/roll-ui.png)
![Roll finish](docs/roll-ui-finish.png)
![Roll review](docs/roll-ui-review.png)
![Study](docs/play.png)
![Play details](docs/play-details.png)
![Map](docs/map.png)
![Library](docs/library.png)
![Mat log](docs/matlog.png)
![Spar](docs/spar.png)

## Graph model

Four layers (`src/types.ts`, validated by `src/schema.ts`):

1. **Positional hubs** with top / bottom / neutral perspective (standing, front headlock, turtle, closed / half / butterfly / open guard, leg entanglements, passing platforms, side control, kesa-family pins, knee on belly, north-south, mount, back). For leg entanglements `bottom` is the entangler and `top` the defender.
2. **Principle nodes** (inside space, knee line, elbow–knee connection, alignment, head position, kuzushi, frames vs pushes, pressure, dilemma, …), linked from edges and submissions.
3. **Submission nodes**: family (strangle, hyperextension, rotational, compression, spine/neck crank) plus the four required attributes and legality per ruleset. Spine/neck cranks are their own family because they are not blood chokes.
4. **Edges**: technique edges typed `transition`, `pass`, `sweep`, `takedown`, `throw`, `submission-entry`, `escape`, `retention`, `back-take`, and **dilemma edges** labelled with the opponent's reaction, for example `arm triangle --[frames neck, turns away]--> back`.

The seed covers all required dilemma systems and the judo throws (collar tie, underhook, ko-uchi,
o-soto, uchi-mata, harai-goshi, kata-guruma, de-ashi-harai, okuri-ashi-harai, sumi-gaeshi, tani-otoshi) with transitions into kesa, ushiro kesa, kuzure kesa, kata-gatame and north-south. Slam-type techniques are flagged and gated by ruleset.
Legality is cited per ruleset at the top of `src/seed/subs.ts` (IBJJF table 6.2.3 incl. the 2027 changes, ADCC, EBI-style beginner sub-only). `src/seed/REVIEW.md` lists sources, changes and what still needs a coach's eye.
`npm test` checks that the seed has no dangling references or unresolved legality, every submission has all four attributes with real content, every family and system is present and nothing is orphaned.

## Mastery

`src/mastery.ts` wraps `ts-fsrs` (FSRS-6, 21 weights, no fuzz, no short-term steps) per node **and**
per edge, and **per skill channel**.

- **Channels.** Every item has four independent cards: `know` (recall, teaching, practice review,
  placement), `decide` (a decision scored on the choice, in Study or Roll), `drill` (mat drilling and
  drill check-ins) and `live` (mat rolling and debriefs). Each channel keeps its own events, counters,
  stability, difficulty and due date.
- **States.** unknown, learned (know), read (decide), rehearsed (simulator), drilled (mat drill),
  hit-live (mat roll), failing (recent failures dominate). A simulator success is **rehearsed**, never
  drilled: a cognitive rep is not a motor rep. **Can read** and **can do** are separate claims on the
  view; holes close on drill/live evidence, while decision evidence marks an exit as read.
- **Weights.** A live success moves the memory state most (1.0), then decide (0.8), drilled (0.7),
  practice review (0.6) and simulated (0.4). The FSRS update is blended by that weight.
- **Debrief ratings.** A live success defaults to Good (3), not Easy; against a clearly stronger
  partner (blue belt and up, or "advanced"/"bigger") it is Hard (2). A stall is Hard (2), distinct
  from being countered (1). Drill check-ins map got it / partial / never to 3 / 2 / 1.
- **Timing.** Debrief evidence is timed to the local noon of the training date, not to when the log
  was typed. Roll evidence is written on the terminal beat (or on abandon), once per roll.
- **Migration.** Store v1 → v2 splits the single mixed card into the four channels. Every event,
  counter and the old card is preserved (the old card stays on the channel of the last event); the
  migration is tested. A v2 store round-trips unchanged.
- **Decay** is orthogonal: retrievability below 0.7 marks a known item as decaying. `due` is the
  earliest due date among the channels with evidence, which is what Today surfaces.

## Debrief and holes

The `grappling-debrief` worker (`ctx.workers`, `resultSchema`) is only started by a user click, with
the model you pick in the host composer and `purpose: "user"`. It runs in two passes:

1. **Questions.** The first pass may return 2–3 `clarifyingQuestions` (which grip, which way he
   turned, whether the arm was isolated). The entry waits in `clarifying`; **nothing is applied**.
   The Log shows the questions and a voice/text answer box.
2. **Commit.** The second pass includes your answers, sets `clarifyingQuestions` to `[]`, and applies
   the result. A succeeded entry cannot be debriefed again; deleting it restores the mastery snapshot
   it wrote and removes its pending proposals.

Every stall or failure must carry a `missingPrerequisite` (the control condition that was missing)
and every failure must carry an `opponentReaction` (what he actually did). The reaction is matched
to the position's dilemma edges and to the first authored Study situation at the branch, so the Log
shows **Study this** next to the failure. Unknown techniques come back as proposals; **Confirm** adds
them to your overlay with `source: "debrief"`.

Holes and drills are deterministic (no model). A hole is a position with no drill/live evidence of
an exit, or a high failure rate; entangler positions (`hub === "leg"` bottom) count as attack
positions, not escape holes. Each drill is built from `(position, missing prerequisite, legal target
edge)`, and the target is filtered with `effectiveLegality`, so the default IBJJF-white ruleset never
produces a kneebar "escape drill" from ashi. A drill with no legal target is skipped and the fallback
positional spar fills the slot.

## Agent integration

Domain-gated instructions ("when the session's subject is grappling …, otherwise ignore") for prober, teacher and practice:

- Probe mechanics, not names: describe a live failure state and ask what is exposed and why.
- Teach breadth-first taxonomy, then depth-first dilemma chains; always tie a technique to a principle.
- In practice act as a resisting opponent with the most common counter before accepting a finish.

Tools (all agents): `grappling_graph_query` (subgraph around a position/technique, with legality, per-channel mastery and the authored Study situation ids at a position), `grappling_record_taught` (adds or patches nodes, edges and attributes; user-taught data overrides seed; atomic and validated), `grappling_record_practice`, `grappling_mastery` (weak / decaying / failing items, plus the current holes, their missing ingredients and the recurring debrief prerequisites).

### Practice problem types

Registered with `registerProblemType` / `registerProblemRenderer` for native practice sessions (`src/practice/`, `src/ui/practice.ts`):

| Tool | Learner does | `processSubmission` observations (never a verdict) |
| --- | --- | --- |
| `grappling_scenario` | Reads a live situation (position, role, grips, opponent reaction, ruleset; small SVG diagram) and states a priority and the next 2–3 moves, optional why. | Fuzzy-matched graph techniques/edges, principles they imply, legality under the ruleset. |
| `grappling_sequence` | Reorders shuffled steps (drag or keyboard); shuffle is deterministic from the pose. | Out-of-order positions, longest correct run. |
| `grappling_dilemma` | Picks or types the follow-up that punishes the opponent's reaction. | Whether it matches the dilemma destination, alternatives that also punish. |

The practice agent is told to prefer these for grappling, to answer a finish with the most common counter, and to conclude only after a revision handles it.

![Scenario problem](docs/practice-scenario.png)
![Sequence problem](docs/practice-sequence.png)
![Dilemma problem](docs/practice-dilemma-submitted.png)

## Clips and game plan

- Pin a YouTube link, a direct video URL or a local file to any node or edge with start, end and **pause-and-predict** timestamps. Playback opens as a page surface: it pauses at each marked moment, you say or type the adjustment (dictation available, always optional), then it plays on. A hit or miss writes a recall review.
- **YouTube works in the browser build**: the iframe loads and is driven through the iframe `postMessage` protocol (no script is fetched). Neither the repo's Next config nor the Electron main process sets a CSP in this checkout, so the Electron app was not separately exercised; if a CSP is added later, `frame-src https://www.youtube.com` is needed. Local files cannot be read from a path in the renderer: you choose the file when you press Play (object URL, never uploaded).
- **Game plan export** produces Mermaid source, a rendered diagram (host `mountMarkdown`), a text outline and a downloadable SVG.

## Data and privacy

State lives in `<plugin data>/store.json` (schema version 1, atomic tmp+fsync+rename writes, refuses to rewrite a newer schema). Nothing is written to core learning files. The plugin does no network fetches itself and downloads no datasets. Model use: only when you press Send / Start roll / Run debrief / End roll, on a model chosen explicitly in the host picker. No model fallback.

## Development

```sh
cd plugins/grappling
npm run sdk && npm ci
npm run typecheck && npm test && npm run build
node ../../fork/install-plugins.mjs <plugins-dir> grappling   # or: npm run install:local -- <plugins-dir>
```

Tests use fake workers, agents and host seams (`tests/fakes.ts`); no model is ever called.

## Third-party

- [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs) 6.0.1, MIT, FSRS-6 scheduling. Bundled into `backend.cjs`; its license text is emitted to `dist/THIRD-PARTY-LICENSES.txt`.
- No external datasets, fonts or media. Mermaid rendering is provided by the host.

Licensed AGPL-3.0-only (see `LICENSE`).
