# LearnHarness fork: Mandarin + Grappling

Upstream's core loop is kept unchanged: probe → plan → teach (predict / explain / check)
→ adaptive practice, plus thinking fields and a proposition graph. That loop suits
declarative, symbolic subjects. Mandarin and BJJ need four more things, and this fork
adds them as plugins:

| Gap in upstream | What this fork adds |
| --- | --- |
| The graph only grows. It records what was *covered*, not what you still *remember*. | **Mastery layer**: FSRS memory state on every domain item, tracked per skill channel, shown as decay on the domain maps. |
| Only propositions. No model for skills or adversarial states. | **Domain models**: Mandarin uses a lexical/structural web. Grappling uses a positional state graph with dilemma edges. |
| No feedback on timing or the body (subagents only make static SVGs, PDFs and demos). | **Embodied feedback**: tone pitch tracking on the mic, TTS audio, video pause-and-predict, post-mat debriefs. |
| Plans follow only the happy path toward "obviously true". | **Adversarial practice**: counterexample probing, an opponent that resists, a conversation partner that doesn't simplify for you. |
| Desk-only sessions. | **Simulators + debriefs**: a Chinese conversation simulator, a roll simulator, and mat-log telemetry turned into holes and drills. |
| Typing in thinking fields is slow. | Plugin views are voice-first (host dictation) and the thinking field is always optional. |

Each plugin is a "domain pack" with the same parts:

```
Model ─ items/graph in plugin data, one record per item
Mastery ─ FSRS-6 per (item, channel); updated by reviews, practice, simulators, debriefs
Teach ─ registerInstructions + registerTools for prober/teacher/practice (domain-gated)
Practice ─ registerProblemType: domain problem editors inside native practice sessions
Simulate ─ ctx.agents managed conversation (interlocutor / opponent) in a plugin view
Debrief ─ ctx.workers structured extraction: transcript/mat log → events → mastery + plan
```

## Mandarin (`plugins/mandarin`), learner starts from zero, simplified

1. **Sounds**: pinyin initials and finals, the 4 tones plus neutral, tone sandhi (3-3, 一, 不).
   - Listening: minimal-pair drills (mā/má, shì/sì) with macOS TTS (Tingting and other zh_CN voices).
   - Speaking: mic pitch (YIN in Web Audio) is normalized to the learner's calibrated range and drawn over the target Chao contour, then scored. Runs locally, no LLM.
2. **Characters through components**: Make Me a Hanzi data (decomposition, etymology, semantic and phonetic parts) and Hanzi Writer (stroke animation and handwriting quiz). Edges run component → character → word → chengyu.
3. **Channels**: every item gets its own FSRS card for each of these: `recognize` (hanzi→meaning), `read` (hanzi→pinyin+tone), `hear` (audio→meaning), `say` (meaning→speech, pitch-scored), `write` (meaning→strokes). These are different recall cues for the same knowledge.
4. **Vocabulary**: HSK 3.0 bands in frequency order, plus CC-CEDICT for lookup. The known-word set is the learner model.
5. **Conversation simulator** (managed agent):
   - Pick a scenario (street food, taxi, meeting a friend, haggling…).
   - The NPC talks within your known words plus about 2% new ones, with audio, a pinyin toggle and tap-to-look-up.
   - Each turn, you guess the gist before the translation is revealed. Then you answer by voice or text, optionally saying why you chose a measure word or aspect particle (了/过/着).
   - After the conversation, a debrief worker checks register and collocation (textbook vs natural spoken), lists errors, and adds mined sentences to review.
6. **Graded reader** (worker): stories built from about 98% known words.
7. **Native sessions**: grammar is taught through probe/plan/teach. Plugin instructions push input-mode predictions (segment the sentence, call the sandhi, give the meaning before the breakdown) and output-mode predictions (situational constraint → answer by dictation). Problem types: pick the tone, type the pinyin, say it, translate.

## Grappling (`plugins/grappling`), white belt, no-gi, 145 lb, flexible

Current game: guillotine, kimura, buggy choke, hip escape. Top: mount → arm triangle, mounted triangle, armbar.
Goal: systematic coverage of every submission, transition and counter, plus a judo top game.

Graph schema (4 layers):

1. **Positional hubs** with perspective (top/bottom): standing/grips, front headlock, guards
   (closed, half, butterfly, open, SLX, K…), passing/top half, side control, north-south,
   mount, back control, turtle, leg entanglements (ashi, 50/50, saddle).
2. **Principle nodes**: inside space, knee line, elbow–knee connection, alignment, head
   position, kuzushi, frames vs pushes, pressure / hip-to-shoulder…
3. **Submission nodes**, each with a family and four required attributes: control prerequisites,
   breaking/strangling mechanism, early-stage counter, late-stage escape.
   Families: strangle, hyperextension, rotational, compression, and spine/neck crank.
   The last is kept separate from compression because cranks are not blood chokes.
4. **Dilemma edges** labeled with the opponent's reaction:
   `mount arm-triangle --[frames neck, turns away]--> back take`.

Curriculum: first a breadth-first skeleton (all hubs, all families, enough to recognize
everything), then one dilemma system at a time, ordered for the current game:

1. Front headlock web: guillotine / anaconda / d'arce / go-behind.
2. Kimura trap web.
3. Mount triad: arm triangle / S-mount armbar / mounted triangle / back exposure.
4. Survival: hip-escape guard recovery, side-control and mount escapes.
5. Judo top game for no-gi: collar tie, underhook, kuzushi; ko-uchi, o-soto, uchi-mata; transition
   to kesa, ushiro-kesa, kuzure-kesa and north-south; pin → submission.
6. Back control.
7. Leg entanglements. These are ruleset-gated: IBJJF white-belt rules differ from ADCC/sub-only.

Features:

- **Map**: interactive positional graph with filters for perspective, layer and family. Nodes are colored by mastery: unknown / learned / drilled / hit live / failing / decaying.
- **Encyclopedia**: every submission with its four attributes, counters and dilemma pivots.
- **Mat log debrief**: you voice-dump your rounds after training. A worker turns that into position
  sequences, successes and stalls, and points each failure to the missing prerequisite.
  Weak nodes are updated and you get a **holes report**.
- **Pre-session micro-drills**: 2–3 positional-sparring constraints for the next class.
- **Roll simulator** (managed agent): an adversarial text roll grounded in the graph. The opponent
  always picks the highest-percentage counter to what you state and never lets a finish land on the first
  attempt. Either you strip the defense or you pivot along a dilemma edge.
- **Native sessions**: the prober diagnoses mechanics, not names. Practice instructions force an
  adversarial counter before any finish is accepted. Problem types: scenario decision, step ordering, dilemma response.
- **Clips**: YouTube or local video pinned to edges with timestamps. Pause-and-predict: the clip
  stops at kuzushi or a hook insertion, you predict the adjustment, then it plays on.
- **Game plan export**: a one-page flowchart of your A-game.

Seed content is AI-authored and marked `source: "seed"`. Verify it with your coach.
Corrections from teaching sessions and mat logs override the seed.

## Milestones

- **M0**: fork, upstream remote, sync workflow, both plugins installable as community plugins.
- **M1**: domain models and seed data, mastery (FSRS), main views (map/encyclopedia/mat
  log; sounds/characters/review), simulators, agent instructions and tools.
- **M2**: practice problem types, graded reader, clips with pause-and-predict, game-plan export,
  debrief workers fully wired into mastery.
- **M3**: cross-domain mastery overlay on the native graph. This needs a core patch, see FORK.md.
