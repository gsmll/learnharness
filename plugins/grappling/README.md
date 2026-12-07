# Grappling

A LearnHarness community plugin that turns BJJ / grappling into a positional state graph with
dilemma edges, tracks what you actually know with FSRS, debriefs your mat logs, simulates an
adversarial roll, and teaches the native prober / teacher / practice agents the domain.

> **Seed content is AI-authored and unverified.** Every built-in entry is marked `source: "seed"`
> and the UI says so. Legality per ruleset is best effort: verify with your coach and the current
> rulebook. Anything you teach, correct or confirm from a debrief overrides the seed.

Start with the sidebar action **Grappling**. Open **Settings → Grappling** (or the view's gear) for
the ruleset (IBJJF white belt / ADCC / submission-only), gi vs no-gi (no-gi by default) and your
athlete profile (belt, weight, height, body notes, current game).

## What it does

| Tab | Purpose |
| --- | --- |
| **Map** | Interactive graph (SVG, hand-rolled clustered layout, zoom/pan, level-of-detail labels) of 58 positions, 53 submissions, 22 principles and 304 edges (93 dilemmas). Filters: perspective, layer, family, hub, ruleset legality. Nodes are coloured by mastery; decaying items get an amber dashed ring. Dilemma labels are placed with collision avoidance (`src/ui/labels.ts`); labels with no free spot appear on hover. Click a node or edge for the panel: details, outgoing techniques, dilemmas ("if …"), principles, clips, mastery, **Mark…**, **Teach me this**, recall check. A running roll is highlighted live. |
| **Encyclopedia** | Every submission grouped by family with the four required attributes (control prerequisites, mechanism, early-stage counter, late-stage escape), legality per ruleset, entries, dilemma pivots, principles and search. |
| **Curriculum** | Phase 1 breadth-first skeleton (all 15 hubs, all 5 families), then the seven dilemma systems in plan order: front-headlock web, kimura trap web, mount triad, survival, judo top game, back control, leg entanglements. Progress comes from mastery. **Teach me this unit** opens a native teaching session with the goal prefilled (`ctx.app.startTeaching`; older hosts fall back to copying the goal and opening Home). **Export game plan** builds a Mermaid/SVG one-pager of your A-game. |
| **Mat log** | Voice or text dump after training, with date and partner notes. A debrief worker maps it onto graph ids, then you get a **holes report** (no known escape or advance, high failure rate, recurring missing prerequisites) and **2–3 pre-session micro-drills** with a win condition and a reset rule. Unknown techniques become proposals you confirm. |
| **Spar** | Text roll simulator: choose a start position, your perspective and an opponent style. The opponent plays the highest-percentage counter from the graph and never concedes a finish on the first attempt. A tool updates the roll's position (the Map follows). Ending the roll runs a short debrief recorded as *simulated* evidence. |

Screenshots (captured against the isolated test server with a loopback stub model; the debrief and
roll text are canned): `docs/map.png`, `docs/map-node.png`, `docs/encyclopedia.png`,
`docs/curriculum.png`, `docs/matlog.png`, `docs/spar.png`, `docs/spar-debrief.png`,
`docs/gameplan.png`, `docs/clip-player.png`, `docs/settings.png`.

![Map](docs/map.png)
![Encyclopedia](docs/encyclopedia.png)
![Curriculum](docs/curriculum.png)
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

`src/mastery.ts` wraps `ts-fsrs` (FSRS-6, 21 weights, no fuzz, no short-term steps) per node **and** per edge.

- **Evidence**: practice reviews (recall check buttons, `grappling_record_practice`, clip predictions), mat-log debriefs, spar debriefs, manual marks, and teaching (`learned`).
- **Weights**: a live success moves the memory state most (1.0), then drilled (0.7), practice review (0.6) and simulated (0.4). The FSRS update is blended by that weight.
- **States**: unknown, learned (review only), drilled (drill or simulated), hit-live (a live success), failing (recent failures dominate). **Decay** is orthogonal: retrievability below 0.7 marks a known item as decaying.
- A debrief stall counts as a failure for that item.

## Debrief and holes

The `grappling-debrief` worker (`ctx.workers`, `resultSchema`) is only started by a user click, with the model you pick in the host composer and `purpose: "user"`. Its `validateResult` rejects unknown graph ids and requires a missing prerequisite for every stall or failure, so the worker gets correction feedback in-loop. Unknown techniques come back as proposals; **Confirm** adds them to your overlay with `source: "debrief"`. The holes report and drills are deterministic (no model).

## Agent integration

Domain-gated instructions ("when the session's subject is grappling …, otherwise ignore") for prober, teacher and practice:

- Probe mechanics, not names: describe a live failure state and ask what is exposed and why.
- Teach breadth-first taxonomy, then depth-first dilemma chains; always tie a technique to a principle.
- In practice act as a resisting opponent with the most common counter before accepting a finish.

Tools (all agents): `grappling_graph_query` (subgraph around a position/technique, with legality and mastery), `grappling_record_taught` (adds or patches nodes, edges and attributes; user-taught data overrides seed; atomic and validated), `grappling_record_practice`, `grappling_mastery` (weak / decaying / failing items).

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
