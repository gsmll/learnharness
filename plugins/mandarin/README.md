# Mandarin (LearnHarness community plugin)

Mandarin from zero, simplified script, built on four ideas the core loop lacks:

- **Mastery that decays**: every item has an FSRS-6 card *per skill channel* (`recognize`, `read`, `hear`, `say`, `write`), so "I can read it" and "I can say it" are tracked separately.
- **Embodied feedback**: macOS text-to-speech for listening, and microphone pitch tracking (YIN) drawn over the target Chao tone contour. Scoring is local: no audio leaves the page and no model is involved.
- **A situation RPG that starts standing up**: real-life chains (airport, food, metro, a new friend, a market, a pharmacy, a phone booking, a BJJ gym). Each step shows what you can say and why, what not to say, and a weighted set of things you might hear back — including fast speech and not being understood. Explore mode rewinds and auditions other replies; Challenge hides the options until you type or dictate the line.
- **A conversation partner that stays inside what you know**: a model-driven NPC limited to your known words plus about 2% new ones, followed by a debrief worker that finds your errors and register problems.

Seed content (starter words, glosses, grammar notes, sentences) is **AI-authored and marked `source: "seed"`; the UI says it is unverified**. Verify it with a teacher; corrections from teaching sessions replace it.

## Install

```sh
# from the repo root: builds, then installs into a plugins directory
node fork/install-plugins.mjs "<plugins-dir>" mandarin
# or, inside plugins/mandarin
npm install && npm run install:local -- "<plugins-dir>"
```

Then Settings → Community plugins → leave Restricted mode, Refresh, enable **Mandarin**. It adds a **Mandarin** button to the sidebar and a settings page (voice, speech rate, new items per day, pinyin display, auto-play). Restart the app after rebuilding code that is already loaded.

## What is in each tab

| Tab | What it does |
| --- | --- |
| **Journey** | The situation RPG described below. It is the default tab. Each chain is a place you walk through, with the scene, the other person's line (hanzi, pinyin toggle, TTS, tap-to-look-up), 3–6 graded lines you can say (with register, rationale, requirements and a grammar note when relevant), a list of common mistakes and why they fail, and the weighted replies you might get. Choose, hear it, repeat it (dictation in `zh-CN`, optional pitch scoring), then continue. Explore mode rewinds to an earlier step and lets you audition a different reaction. Challenge mode hides the options until you type or dictate; a fuzzy match accepts a close answer, asks which line you meant when it is ambiguous, and explains a listed mistake instead of advancing. Progress, endings, exposure and mined lines persist in the plugin store. |
| **Today** | The review queue: due cards (learning steps first, siblings of one item spread apart) plus new items up to the daily limit. Prompts fit the channel: *recognize* (hanzi → meaning), *read* (type pinyin, checked tone by tone), *hear* (TTS audio → meaning; syllables → pick the tone), *say* (meaning → speak; local whisper.cpp transcription plus pitch scoring against the target, then self-grade), *write* (Hanzi Writer quiz; mistakes suggest a grade). Grades are 1–4 (Again/Hard/Good/Easy); automatic checks only *suggest* a grade and never suggest Easy. Keys: Space/Enter reveal, 1–4 grade. |
| **Sounds** | *Pinyin chart*: every initial × final, click to hear, tone selector. *Listening drills*: four tones (±neutral), tone pairs (mā/má), initial/final contrasts (zh/z, x/sh, an/ang…), sandhi for 3rd+3rd, 一 and 不 (the unshifted form is always an option). *Tone trainer*: calibrate your range with a low→high glide, pick a syllable or a two-syllable phrase (sandhi applied), hear the model, record, and see your semitone-normalised contour over the Chao target (55 / 35 / 214, 21(1) before another syllable / 51, neutral from the previous tone) with a score, "heard as tone N" and specific feedback. *Say anything*: free practice on any word or sentence with the full local pronunciation check, plus a picker of words you are studying. |
| **Converse** | Scenario picker (8 seeds) or a custom scenario. The model comes from the host composer's picker (explicit selection; nothing runs until you press Start). Each NPC turn shows tappable hanzi (lookup, add to deck), a pinyin toggle, auto-played audio, a *guess the gist* box before the English is revealed, declared new words, and any word outside your list (transparency). You reply by dictation (Chinese, `zh-CN`) or typing, with an optional "why this wording" note. **End & debrief** runs a worker (result schema) that returns errors with corrections, textbook-vs-natural register notes, and sentences to mine; you add the ones you want to the deck. |
| **Read** | The graded reader (see below): pick a topic and length (or leave it empty), generate a story from your known words, read it with tap-a-word lookup, per-word pinyin and sentence-by-sentence read-aloud, guess the gist, answer three questions, mine words or sentences, and keep a library of stories with their measured coverage. |
| **Library** | Two sub-tabs. **Items**: browse/filter/search all items with their cards, add your own, and manage the full-data downloads. Grammar items have a **Teach me this pattern** button (opens a prefilled teaching session via `ctx.app.startTeaching`, shown only on hosts that have it). **Characters**: Hanzi Writer stroke animation and handwriting quiz, the component tree (semantic / phonetic tagged, from Make Me a Hanzi) with etymology, words that contain the character, and "Add to review". Starter characters work offline; the full pack is a one-click download. |

### Journey: situations, not a skill tree

![Journey home](docs/journey-home.png)

You start standing somewhere. The home screen is a set of real-life chains rather than a syllabus: **Landing in Beijing** (passport control → SIM card → taxi → hotel check-in), **Eating in the city** (street food → bubble tea → restaurant ordering and paying), **Finding the metro** (directions → ticket → platform), **Meeting someone new** (names → origin → work and study → hobbies), **Haggling at the market**, **At the pharmacy** (symptoms → dosage → doctor), **Booking by phone**, and **First BJJ class**. They form a day: each ending suggests the natural next chain, and every chain can be played on its own. Unvisited steps are fogged out; a step is revealed when you stand in it or when a reply points to it.

Each step is a live scene, not a quiz:

- **What you hear.** The other person's line, segmented into tappable words with pinyin, gloss and text-to-speech (normal and slow). Tap a word to look it up or add it to review.
- **What you can say.** 3–6 lines, each with hanzi, tone-marked pinyin, English gloss, register (`casual` / `neutral` / `polite`), a reason to pick it, and a grammar note where one matters. Every option is graded **all known / 1–2 new words / new vocabulary** against the starter set plus everyday HSK-1 words and what you have actually reviewed; the new words are named.
- **What not to say.** Common learner mistakes, wrong register, wrong measure words, literal translations and off-topic answers, each with the reason and what happens if you say it anyway.
- **What you might hear back.** Every reply has a weight, a kind (`likely`, `fast speech`, `follow-up`, `unexpected`, `not understood`), its own hanzi/pinyin/gloss, an optional clearer version and a coping note. A reply can move the scene on, end the chain, or make the other person repeat themselves. The sampled reply is highlighted with its percentage; in Explore mode you can tap another reaction and see where it would have led.
- **Say it.** Choosing a line plays it. The tools panel mounts the host's Mandarin dictation (`language: "zh-CN"`) for a text match, and the **Say it** widget records the line, recognises it locally with whisper.cpp, and compares each syllable's initial, final and pitch contour with the sandhi-aware target. It names the likely confusion (zh/z, x/sh, ü/u, -n/-ng…) and gives one concrete tone tip per syllable. Recognition and scoring run on this machine; the temp audio is deleted. Calibration lives in Sounds → Tone trainer.
- **Optional model check.** A free-form answer can be sent to a model **only when you press Check**, with a model you pick and `purpose: "user"`. The worker returns `natural` / `understandable` / `awkward`, one correction and its pinyin. No model runs while you type or choose.
- **Exposure and review.** Words met and words said are counted per hanzi (a counter, never an FSRS signal). **Add to review** on any line creates real FSRS cards due now, without using the daily new-item allowance.

Explore is the default: all options and avoid notes are visible, the path rail rewinds to an earlier step, and any weighted reply can be auditioned. Challenge restarts the chain with the options hidden: type in Chinese or pinyin (no IME needed) or dictate. A fuzzy match accepts word-order and particle differences, a close match asks which line you meant, and a listed mistake gets its explanation and a stumble in the challenge counter instead of progress.

Content is pure data in `src/journey/`: each chain is one DSL file, the vocabulary is a separate lexicon, and nothing is generated at runtime. `tests/journey.test.ts` validates all of it: ids and legs, 3–6 options, at least two mistakes and a grammar note per step, exactly one exit per reply, no dangling or backward steps, reachability from the start and an ending from every step. It segments every line with max-match and requires the written pinyin to match the word readings; when the cached CC-CEDICT is present it also verifies every lexicon reading against the dictionary. Everything is `source: "seed"` (AI-authored, unverified); verify with a teacher.

![Journey scene](docs/journey-scene.png)

### Graded reader (Read tab)

![Read tab](docs/reader.png)

1. **Generate.** A `ctx.workers` worker (`mandarin-reader`, result schema) writes a story on the model you pick in the composer (`purpose: "user"`; nothing runs until you press Send). The prompt lists your known words tiered by mastery: words still *learning* come first and are marked PRACTICE (the story should reuse them), then known/mature words, with the less-read words first inside each tier. If you have reviewed fewer than 40 words, the first starter words are assumed known and the story says so. New words are capped at three per hundred characters (at least one) and must be declared with pinyin and gloss.
2. **Validate deterministically.** After every submission the host calls `validateResult`: structure (length, three questions, declared words appear in the text, pinyin without hanzi) is always enforced; the text is then segmented by max-match (full CC-CEDICT when downloaded, otherwise the starter/catalog words) and measured. **The 98% target applies to *known or declared-new* tokens** (undeclared words at most 2%), and declared new words must stay under the cap. A story below target gets exactly one correction turn, with the measured percentages and the offending words as feedback; if the second try is still below target it is kept and shown as measured, flagged **below target**, never rounded up. Both numbers are displayed: "known or taught" and "already known". Proper names the story declares are excluded from the count. When the dictionary is the starter list only, the UI says that segmentation is approximate.
3. **Read.** Hanzi buttons (new word = amber underline, undeclared unknown word = red), a pinyin toggle that puts pinyin over each word, tap for pinyin, gloss, mastery and how many readings it appeared in, **Read aloud** (sentence by sentence through the existing `say` pipeline with the current sentence highlighted; Slow toggle; per-sentence play), a 🎙 pronunciation check for any sentence, a **guess the gist** box before the one-sentence English summary is revealed (the full translation stays behind a second click), and a one-click **＋** to mine a word or a sentence into the deck. Mined items are `source: "reader"` with FSRS cards due now; they do not use the daily new-item allowance.
4. **Questions.** Three English comprehension questions. The composer at the bottom becomes the answer box (type or dictate, in your global dictation language since the answers are English), one answer per Send. A second small worker (`mandarin-reader-check`, your selected model) judges the answers against the reference answers and gives one line of feedback each; reference answers are shown only afterwards.
5. **Library and exposure.** Stories are saved with their coverage. **Finish reading** counts one *exposure* for every known word in the story. Choice: this is a plain counter (`exposure[word] = {count, last}`) and never touches an FSRS card, because passive reading is not a graded recall and would inflate stability. The counter lowers the word's priority in the next story prompt (read-less words come first) and shows in lookups. Cards still age and are reviewed only through Today.

Stories, coverage, gist guesses, answers and checks persist in `state.json` (additive fields on schema v1: `stories`, `exposure`); a task that finished while the plugin was down is picked up the next time the story is opened.

### Pronunciation checking (Say it)

The learner records one short phrase (up to 15 s). It is transcribed by **local whisper.cpp** and scored
against the target; no audio or text leaves the machine, no model call is involved, and the temp WAV is
deleted after recognition. Only the score and transcript are kept (last 30 attempts) so a practice or
teacher agent can discuss the recording through `mandarin_check_pronunciation`.

- **Sounds.** You supply the target's hanzi and (ideally) tone-marked pinyin. The backend may add pinyin
  from CC-CEDICT when it is downloaded.
- **Syllables.** Recognized hanzi are normalised to simplified, segmented with the dictionary, converted to
  pinyin, and aligned to the target by dynamic programming. Each target syllable reports whether its
  initial and final were heard, with a specific contrast hint when they were not.
- **Tones come from pitch, not ASR.** Whisper's tone marks are its language model's guess. The YIN contour
  is split per syllable using whisper token offsets when available (evenly otherwise), scored against
  `pitch.ts`'s sandhi-applied Chao target, and drawn as a mini plot beside the syllable. Without a
  calibrated range the result says the range was estimated and lowers its confidence.
- **Honest output.** The overall score is 50% intelligibility, 30% initials/finals, 20% tone. Low
  whisper token confidence, an uncalibrated range, or missing syllables are reported as such; the widget
  never presents a shaky guess as a pass.
- **First run.** The model is an explicit, size- and SHA-256-checked download (default
  `ggml-large-v3-turbo-q5_0.bin`, ~547 MB) into the plugin data folder. No implicit download, no URL from
  the renderer. `whisper-cli` itself is a separate install (`brew install whisper-cpp`).

Measured on macOS TTS through 8 phrases (Tingting, Eddy, Flo, Shelley, Sandy), 16 kHz mono, no initial
prompt: large-v3-turbo 100% character overlap at ~0.94 s per clip, medium 98% at ~0.70 s, small 89% at
~0.36 s. Prompting with the target text helped medium slightly, did nothing for large, and can hide real
errors, so it is off by default. Full numbers, the pinned hashes and the wiring steps are in
[`docs/speech.md`](docs/speech.md).

### Item model

Kinds: `syllable`, `component`, `character`, `word`, `grammar`, `sentence`. Channels per kind: syllable → hear, say; component → recognize; character → recognize, read, write; word → recognize, read, hear, say (+ write for one-character words); grammar → recognize; sentence → hear, read. One-character words are words (not duplicated as characters); bound characters (客, 馆, 院…) become their own items right after the first word that uses them, and recurring components (亻, 讠, 氵…) are introduced before the first character that uses them. The "known words" set that feeds the NPC and the agent tools is: items with at least one answered comprehension card (recognize/read/hear). Production alone does not count.

### Agent integration (prober / teacher / practice)

`registerInstructions` text opens with "apply this section only when the session's subject is Mandarin/Chinese; otherwise ignore it". It pushes pinyin with tone marks, input-mode predictions (segment, call the sandhi, give the meaning before the breakdown), output-mode predictions (a situational constraint answered by dictation; explain measure-word and particle choices), counterexample probing (where a rule breaks), and mentions that the Read tab exists (suggest it; keep in-session passages short). Tools: `mandarin_lookup`, `mandarin_known_words`, `mandarin_add_items` (teacher-taught items go straight into the deck as `source: "teacher"` and do not use the daily allowance), and `mandarin_graded_text` (no model call: returns a few sentences made only of the learner's known words with pinyin and glosses, taken from saved stories first, then introduced sentences, hand-written frames and starter sentences; deterministic per seed). A `mandarin_tone` practice problem (`mandarin_tone_problem` pose tool) has the learner pick or speak the spoken tone of each syllable; sandhi is applied by the plugin and `processSubmission` returns per-syllable observations.

## Data and licenses

Everything works offline from the bundled starter set. "Full data" downloads run **only on a button press**, in the backend, from pinned URLs, with size bounds and hashes (see `THIRD-PARTY.md`); the renderer never fetches remote URLs.

| Data | License | Bundled / downloaded |
| --- | --- | --- |
| Make Me a Hanzi `dictionary.txt` (decomposition, etymology, readings) | LGPL-3.0-or-later | starter subset bundled; full file on download (SHA-256 pinned) |
| Hanzi Writer stroke data (hanzi-writer-data 2.0.1) | Arphic Public License | ~170 starter characters bundled; all 9,574 on download (npm SHA-512 pinned) |
| CC-CEDICT | CC BY-SA 4.0 | download only (size/format checks; the upstream file is a rolling release) |
| HSK 3.0 word lists, levels 1–7 (drkameleon/complete-hsk-vocabulary) | MIT | download only (SHA-256 pinned per file) |
| whisper.cpp models (ggerganov/whisper.cpp) | MIT | explicit download only (byte size + SHA-256 pinned) |
| ts-fsrs 6.0.1, hanzi-writer 3.7.3 | MIT | bundled |

macOS voices: Tingting (default), Eddy, Flo, Reed, Shelley, Sandy (zh_CN). The plugin calls `say -v "<Name> (Chinese (China mainland))"`; the short names silently fall back to a non-Chinese voice, so the qualified names are required. `say`/`afconvert` run through `execFile` (no shell) and the text goes in a temp file, never argv; WAV output is cached by hash under the plugin data folder. On non-macOS systems audio is reported unavailable.

State lives in the plugin data folder (`state.json` schema v1, atomic writes, `reviews.jsonl`, `tts/`, `datasets/`). A newer schema is refused rather than overwritten; unreadable JSON is moved aside.

## Development

```sh
npm install            # also run `npm run sdk` first (type-only SDK from the repo)
npm run typecheck && npm test && npm run build
npm run gen:starter    # regenerate src/data/* (needs network; output is committed)
```

Layout: `src/pitch.ts` (YIN, calibration, Chao targets, scoring), `src/pinyin.ts` (inventory, tones, sandhi), `src/srs.ts` (FSRS + queue), `src/store.ts`, `src/service.ts`, `src/converse*.ts`, `src/agent-integration.ts`, `src/tone-problem.ts`, `src/ui/*` (vanilla DOM, host widgets for the composer, dictation and settings).

### Tests

`tests/` covers: YIN and contour scoring on synthetic signals (glides, all four tones, octave glitches, wrong tone, wrong register), pinyin/sandhi, drill generation, SVG plot geometry, FSRS scheduling/queue/mastery, store persistence across a restart, schema/corruption handling, settings validation, the starter data (≥150 words, valid pinyin, stroke data for every character), dataset integrity/size rejection, the tar reader, TTS argv safety and caching (fake `say`), the speech scorer (DP alignment, confusion hints, sandhi-aware per-syllable tone scoring on synthetic contours, traditional→simplified, lexicon syllabification), the whisper runner with a fake exec (argv, JSON-full parsing, timeout, 15 s limit, temp cleanup) and verified/cancellable model downloads (fake fetch), the Converse flow with a **fake agent and fake worker** (no model calls), structured-reply parsing, the debrief contract, agent tools and the tone problem.

`tests/journey.test.ts` covers the situation RPG: full content validation (structure, segmentation, pinyin, CC-CEDICT when cached, reachability), fuzzy answer matching and the avoid threshold, weighted replies summing to 100, a full run with exposure and an ending, restart persistence, Explore rewind and what-ifs, Challenge matched/close/none and listed mistakes, mining into FSRS cards, and the optional model worker (explicit model, `purpose: "user"`, never called before the click).

`tests/reader.test.ts` covers the graded reader: sentence splitting, max-match segmentation (starter fallback vs a CC-CEDICT fixture), coverage computation (known / declared / names / unexplained, new-word cap), result validation (one correction turn, then the honest measurement; structure always enforced), the worker flow with a **fake host** (explicit user model, no start without one, correction turn, library, mining into FSRS cards, exposure counter, restart persistence, tasks finished while down, failed and lost tasks, the comprehension-check worker), and the model-free `mandarin_graded_text` passages.

## Screenshots

| | |
| --- | --- |
| ![Journey home](docs/journey-home.png) | ![Journey scene](docs/journey-scene.png) |
| ![Weighted replies](docs/journey-replies.png) | ![Challenge mode](docs/journey-challenge.png) |
| ![Today](docs/today.png) | ![Say card](docs/today-say-card.png) |
| ![Write card](docs/today-write-card.png) | ![Pinyin chart](docs/sounds-chart.png) |
| ![Listening drill](docs/sounds-listening-drill.png) | ![Tone trainer](docs/sounds-tone-trainer.png) |
| ![Characters in Library](docs/characters.png) | ![Converse](docs/converse-setup.png) |
| ![Library](docs/library.png) | ![Full data](docs/library-data.png) |
| ![Say it result](docs/pronunciation.png) | ![Settings](docs/settings.png) |

The tone-trainer shot was produced with a synthetic oscillator standing in for the microphone device (calibration glide 110→230 Hz, then a 161→225 Hz rise); the page's real `getUserMedia` → YIN → scoring path ran on it.

## Known gaps

- Converse and the debrief were only exercised against fakes: no model is configured in the test profile and no real model calls were made. Prompt quality (vocabulary adherence, 2% budget) needs a real run; the UI shows words beyond your list so you can see violations.
- The Journey content is seed data. The language was checked mechanically against CC-CEDICT and the validator; it has not been reviewed by a teacher. Grammar notes and register judgements are the most likely places to need correction.
- Journey Challenge matching is text similarity, not error analysis: a grammatical near-synonym may be marked close or not understood. The optional model check exists for exactly that case and was exercised against a fake worker only.
- Journey tone scoring reuses the tone trainer and was not re-verified on human speech; it needs a calibrated range and a quiet room.
- The native-session instructions, tools and the `mandarin_tone` problem renderer were not run in a real teaching/practice session; registration succeeds at activation.
- Mic scoring was verified on synthetic signals, not human voices; thresholds (silence RMS, 3-semitone calibration minimum, scoring tolerances) may need tuning. Phrase scoring splits the contour evenly per syllable and does not detect syllable boundaries.
- TTS speaks bare syllables through an exemplar character, so isolated-syllable intonation is approximate.
- Pronunciation checking is benchmarked on macOS TTS, not human learners. Passing thresholds (70) and confidence bands are plausible but not tuned on real recordings; whisper's token timings are coarser than phoneme boundaries. Names, code-switching and noise will produce honest but sometimes harsh mis-hearings.
- Speech checking needs `whisper-cli` and a downloaded model; without them the panel says so and the rest of the plugin works unchanged.
- Dictation uses the host's language setting (see core patches in `fork/FORK.md`).

