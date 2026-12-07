# Mandarin (LearnHarness community plugin)

Mandarin from zero, simplified script, built around a daily loop the core loop lacks:

- **One door: Today's plan**. Reviews due, five new chunks, the next scene in Challenge, a two-minute tone warm-up aimed at your own confusions, and a real-world mission. Due/new counts sit on the tab bar. A six-screen first run asks your goal, the microphone, a ten-second glide, optional downloads with sizes, and three tone-perception questions before it opens the first scene.
- **Mastery that decays**: every item has an FSRS-6 card *per skill channel* (`recognize`, `read`, `hear`, `say`, `write`, `respond`), so "I can read it", "I can say it" and "I can answer in this situation" are tracked separately. Every retrieval — Today, Journey Challenge, Say it, drills, the tone problem, a Converse debrief, a mission voice-dump — writes one evidence event; only true retrievals move FSRS, exposure stays a counter.
- **Embodied feedback**: macOS text-to-speech for listening, and microphone pitch tracking (YIN) drawn over the target Chao tone contour. Scoring is local: no audio leaves the machine and no cloud model is involved. A small phoneme CTC model is an optional explicit download; sounds and tones are two separate verdicts, and a tone is failed only when the pitch confidently contradicts the target.
- **A situation RPG that starts standing up**: a day-1 micro-chain (first day, first words), then real-life chains (airport, food, metro, a new friend, a market, a pharmacy, a phone booking, a BJJ gym). Each later chain asks for an 8–12 chunk pre-teach that goes into the normal new-item queue. Each step shows what you can say and why, what not to say, and a weighted set of things you might hear back — including fast speech and not being understood. Explore rewinds and auditions other replies; Challenge hides the options until you type (tones required in pinyin) or dictate.
- **Listening before reading**: Journey and Converse lines start as audio, then gist, hanzi, pinyin and English, one layer at a time. Pinyin fades as the `read` card becomes stable; Challenge keeps the English behind an explicit click.
- **A conversation partner that stays inside what you know**, followed by a debrief worker that finds your errors and judges your gist guesses. Finish a chain and a mission sends you into the world; after you do it (or after a tutor session), voice-dump what happened and a worker turns it into passes, lapses and new items.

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
| **Today** | The default door and the daily plan: ① reviews due ② five new chunks (tone foundation first, then the next Journey step's chunks) ③ play that step in Challenge ④ a two-minute tone warm-up aimed at your top confusion ⑤ the pending real-world mission. Due/new counts are on the tab bar. The review session uses FSRS-6 per channel; prompts fit the channel: *recognize* (hanzi → meaning, pinyin never leaks the answer), *read* (type pinyin, checked tone by tone), *hear* (TTS audio → meaning, voice rotating across installed zh_CN voices; syllables → pick the tone), *say* (meaning → speak; local whisper.cpp transcription plus pitch scoring, then self-grade), *write* (stroke demo first, then Hanzi Writer quiz), *respond* (a scene card: hear the NPC, type or dictate your reply). Grades are 1–4; automatic checks only *suggest* and never suggest Easy, and a failed tone never suggests Good. Keys: Space/Enter reveal, 1–4 grade. |
| **Journey** | The situation RPG described below. Opens on **First day, first words**, a six-turn micro-chain. Each chain is a place you walk through, with the scene, the other person's line behind an audio-first ladder (listen → hanzi → pinyin → English), 3–6 graded lines you can say (with register, rationale, requirements and a grammar note when relevant), a list of common mistakes and why they fail, and the weighted replies you might get. Choose, hear it, record it (Say it; intelligibility re-weights the “not understood” reply in Explore and Challenge alike, and dictation is mounted in the Challenge panel), then continue. Explore mode rewinds and auditions a different reaction. Challenge hides the options until you type or dictate; pinyin answers need tones, a fuzzy match accepts a close answer, slot lines let you swap the number/place/name, a listed mistake is explained only when you actually said its distinctive part, and **Challenge from this step** keeps your path. Chains after the first ask for an 8–12 chunk pre-teach. |
| **Sounds** | *Pinyin chart*: every initial × final, click to hear, tone selector. *Listening drills*: four tones, the neutral tone **in context** (好吗/我的/走吧, never a bare particle), tone pairs (mā/má), initial/final contrasts (zh/z, x/sh, an/ang…), sandhi for 3rd+3rd, 一 and 不, plus measure words, 了/过/着 and prices/times. Every answer records tone/confusion evidence; per-tone accuracy persists and drives Today's warm-up. Voices rotate across installed zh_CN speakers. *Tone trainer*: calibrate your range with a low→high glide, pick a syllable or a two-syllable phrase (sandhi applied), hear the model, record, and see your contour over the Chao target with a score and specific feedback; results are evidence too. *Say anything*: free practice on any word or sentence with the full local check. |
| **Converse** | Scenario picker (8 seeds) or a custom scenario. Each NPC turn is audio-first (listen, then reveal hanzi/pinyin) with tappable words, a *guess the gist* box before the English, declared new words, and any word outside your list. You reply by dictation (`zh-CN`) or typing, with an optional "why this wording" note. **End & debrief** runs a worker that returns errors with corrections, register notes, **a verdict on every gist guess**, and sentences to mine. Errors become lapses and judged gists become comprehension evidence on the words involved; accepted sentences join the new-item queue under the same mining rule as Journey and Read. |
| **Read** | The graded reader (see below): pick a topic and length (or leave it empty), generate a story from your known words, read it with tap-a-word lookup, per-word pinyin and sentence-by-sentence read-aloud, guess the gist, answer three questions, mine words or sentences, and keep a library of stories with their measured coverage. |
| **Library** | Two sub-tabs. **Items**: browse/filter/search all items with their cards, add your own, and manage the full-data downloads. Grammar items have a **Teach me this pattern** button (opens a prefilled teaching session via `ctx.app.startTeaching`, shown only on hosts that have it). **Characters**: Hanzi Writer stroke animation and handwriting quiz, the component tree (semantic / phonetic tagged, from Make Me a Hanzi) with etymology, words that contain the character, and "Add to review". Starter characters work offline; the full pack is a one-click download. |

### First run: six screens, then a scene

![First run](docs/onboarding-goal.png)

A new profile gets a wizard before any tab: **goal** (it only changes what the plan suggests first), **microphone** permission (skippable; the checks stay local), a **ten-second calibration glide**, **downloads with sizes or skip** (dictionary, HSK lists, stroke pack, whisper model), a **three-question tone-perception primer** where being wrong is the point, and the **first scene**. Nothing downloads without a button press; every screen states its size. The choices and the calibration are saved, and the wizard can be skipped entirely.

| | |
| --- | --- |
| ![Downloads](docs/onboarding-downloads.png) | ![Tone primer](docs/onboarding-tones.png) |
| ![Calibration](docs/onboarding-calibration.png) | ![First scene](docs/onboarding-first-scene.png) |

### Today: one plan, not six tabs

![Today plan](docs/today-plan.png)

Today is the default door and the only thing a beginner has to open. It is one column:

1. **Reviews due** — start only the cards that are actually due; a failed card returns in about ten minutes.
2. **Five new chunks** — the tone/sandhi foundation first, then chunks from the next Journey step, interleaved with the everyday curriculum.
3. **Play the next scene in Challenge** — jumps straight to that step with the options hidden and the scene's `respond` card scheduled for spaced production.
4. **A two-minute tone warm-up** — aimed at your own confusion matrix (e.g. tone 2 heard as tone 3).
5. **A real-world mission** — once a chain ends.

Due and available-new counts are on the Today tab (`Today · 3/5`). The raw review queue is still available inside a session; when the plan service is missing, the tab falls back to it and says so. The session-complete card tells you that Again cards return in ten minutes and offers the next Challenge.

### Missions and real conversations

![Mission debrief](docs/mission-debrief.png)

Every chain ending adds one concrete mission (“Greet three people this week”, “Order bubble tea with 少冰 and 半糖”, “Ask the coach about the next class”). After you do it, or after an italki/tutor session, voice-dump what happened in English, Chinese or both. A worker (explicit model, `purpose: "user"`, nothing runs before you press Debrief) returns a summary and three lists: **used** (production passes), **failed** (production lapses) and **needed** (new items). Evidence goes into the same learner model as every other tab; needed words join the new-item queue, not the deck. Logs persist in `missions-log.json` and survive a restart; the dump itself can be dictated. There is no grade and no streak — failing a mission is data.



### Journey: situations, not a skill tree

![Journey home](docs/journey-home.png)

You start standing somewhere. The first door is **First day, first words**: six turns (greet, name, where you are from, thanks, sorry, goodbye) made of about twenty starter chunks. Then come the real-life chains: **Landing in Beijing** (passport control → SIM card → taxi → hotel check-in), **Eating in the city** (street food → bubble tea → restaurant ordering and paying), **Finding the metro** (directions → ticket → platform), **Meeting someone new** (names → origin → work and study → hobbies), **Haggling at the market**, **At the pharmacy** (symptoms → dosage → doctor), **Booking by phone**, and **First BJJ class**. They form a day: each ending suggests the natural next chain and leaves a mission. Chains after the first are locked until a **pre-teach** of 8–12 chunks; those chunks become real cards in the normal new-item queue, not a separate system. Unvisited steps are fogged out; a step is revealed when you stand in it or when a reply points at it.

Each step is a live scene, not a quiz:

- **What you hear.** The other person's line is audio-first: hear it, guess what it was, then reveal hanzi, pinyin and English one layer at a time. Words are tappable for lookup. Pinyin starts hidden once the word's `read` card is stable; a per-run Auto/On/Off toggle overrides it. In Challenge the English stays behind an explicit “Show English (challenge)”.
- **What you can say.** 3–6 lines, each with hanzi, tone-marked pinyin, English gloss (behind a Meaning toggle), register, a reason to pick it, and a grammar note where one matters. Every option is graded against what you have actually reviewed; a fresh profile honestly reads “new vocabulary”, and the new words are named. Options that invite substitution (a number, place, country, name) declare a slot, so “I'm staying ten days” matches an option written with five.
- **What not to say.** Common learner mistakes, wrong register, wrong measure words, literal translations and off-topic answers, each with the reason and what happens if you say it anyway. Challenge applies a mistake only when you say its distinctive part: 你好 is not flagged as 你好吗.
- **What you might hear back.** Every reply has a weight, a kind (`likely`, `fast speech`, `follow-up`, `unexpected`, `not understood`), hanzi/pinyin/gloss behind its own ladder, an optional clearer version and a coping note. The sampled reply is highlighted with its percentage; in Explore you can tap another reaction and see where it would have led.
- **Say it.** Choosing a line plays it, then the pending panel mounts the local **Say it** widget. Its intelligibility sets the weight of the “not understood” reply: a mumble is likely to be met with a confused reply even if the line was right; a clear recording almost never is. This works in Explore and Challenge. The widget’s two verdicts (Sounds, Tones) are separate, and a failed tone can never pass. The host’s Mandarin dictation is mounted inside the Challenge panel itself, so recording has a visible indicator before the first answer.
- **Challenge from this step.** Switching Explore → Challenge keeps your path and hides the options from here; switching back jumps to the same step in Explore. Restart is a separate button.
- **Exposure and review.** Words met and said count in one exposure counter shared with Read (never an FSRS signal). Mining follows one rule everywhere: the line joins the new-item queue and is taught by the normal allowance; the notification shows the forecast (`n/limit introduced today`). Punctuation is kept, so TTS gets question intonation.
- **Optional model check.** A free-form answer can be sent to a model only when you press Check, on a model you pick, as a user request.

Explore is the default: options and avoid notes are visible, the path rail rewinds to an earlier step, and any weighted reply can be auditioned. Challenge hides the options; type in Chinese or **pinyin with tones** (a toneless answer is close, never a match) or dictate. A close match asks which line you meant. The challenge counters persist, including a close verdict.

Content is pure data in `src/journey/`: each chain is one DSL file, the vocabulary is a separate lexicon, and nothing is generated at runtime. `tests/journey.test.ts` validates all of it: ids and legs, 3–6 options, at least two mistakes and a grammar note per step, exactly one exit per reply, no dangling or backward steps, reachability from the start and an ending from every step. It segments every line with max-match and requires the written pinyin to match the word readings; when the cached CC-CEDICT is present it also verifies every lexicon reading against the dictionary. Everything is `source: "seed"` (AI-authored, unverified); verify with a teacher.

![Journey scene](docs/journey-first-scene.png)

When a chain ends, the ending card shows the week's mission:

![Journey ending and mission](docs/journey-ending-mission.png)

### Graded reader (Read tab)

![Read tab](docs/reader.png)

1. **Generate.** A `ctx.workers` worker (`mandarin-reader`, result schema) writes a story on the model you pick in the composer (`purpose: "user"`; nothing runs until you press Send). The prompt lists your known words tiered by mastery: words still *learning* come first and are marked PRACTICE (the story should reuse them), then known/mature words, with the less-read words first inside each tier. If you have reviewed fewer than 40 words, the first starter words are assumed known and the story says so. New words are capped at three per hundred characters (at least one) and must be declared with pinyin and gloss.
2. **Validate deterministically.** After every submission the host calls `validateResult`: structure (length, three questions, declared words appear in the text, pinyin without hanzi) is always enforced; the text is then segmented by max-match (full CC-CEDICT when downloaded, otherwise the starter/catalog words) and measured. **The 98% target applies to *known or declared-new* tokens** (undeclared words at most 2%), and declared new words must stay under the cap. A story below target gets exactly one correction turn, with the measured percentages and the offending words as feedback; if the second try is still below target it is kept and shown as measured, flagged **below target**, never rounded up. Both numbers are displayed: "known or taught" and "already known". Proper names the story declares are excluded from the count. When the dictionary is the starter list only, the UI says that segmentation is approximate.
3. **Read.** Hanzi buttons (new word = amber underline, undeclared unknown word = red), a pinyin toggle that puts pinyin over each word, tap for pinyin, gloss, mastery and how many readings it appeared in, **Read aloud** (sentence by sentence through the existing `say` pipeline with the current sentence highlighted; Slow toggle; per-sentence play), a 🎙 pronunciation check for any sentence, a **guess the gist** box before the one-sentence English summary is revealed (the full translation stays behind a second click), and a one-click **＋** to mine a word or a sentence. Mining follows the same rule as Journey and Converse: `source: "reader"`, it joins the new-item queue un-introduced, and the notification shows the forecast. It never spends or bypasses the daily allowance.
4. **Questions.** Three English comprehension questions. The composer at the bottom becomes the answer box (type or dictate, in your global dictation language since the answers are English), one answer per Send. A second small worker (`mandarin-reader-check`, your selected model) judges the answers against the reference answers and gives one line of feedback each; reference answers are shown only afterwards.
5. **Library and exposure.** Stories are saved with their coverage. **Finish reading** counts one *exposure* for every known word in the story. Choice: this is a plain counter (`exposure[word] = {count, last}`) and never touches an FSRS card, because passive reading is not a graded recall and would inflate stability. The counter lowers the word's priority in the next story prompt (read-less words come first) and shows in lookups. Cards still age and are reviewed only through Today.

Stories, coverage, gist guesses, answers and checks persist in `state.json` (schema 2: `stories`, `exposure`); a task that finished while the plugin was down is picked up the next time the story is opened.

### Pronunciation checking (Say it)

The learner records one short phrase (up to 15 s). It is transcribed by **local whisper.cpp**, the
pitch is tracked locally, and an optional 242 MB Mandarin phoneme CTC model checks the segments. No
audio or text leaves the machine, no cloud model call is involved, and the temp WAV is deleted after
recognition. Only the score and transcript are kept (last 30 attempts) so a practice or teacher agent
can discuss the recording through `mandarin_check_pronunciation`.

- **Sounds.** Recognized hanzi are normalised to simplified, segmented with the dictionary, converted to
  pinyin, and aligned to the target by dynamic programming. The recognised character identity and the
  initial/final comparison are the primary verdict; an extra recognised syllable fails the line. When
  the phoneme model is installed, its CTC margin is reported per syllable and can reject a syllable the
  language model repaired from context, but it never overrules a clear ASR disagreement by itself. A
  recognised substitution of the word (会塌的 heard as 会他的) fails sounds unless the phoneme model
  clearly confirms the target; common spelling variants such as 他/她 are exempt. Each target syllable
  reports a specific contrast hint.
- **Tones come from pitch, not ASR.** Whisper's tone marks are its language model's guess. The YIN
  contour is split per syllable from the phoneme CTC alignment (or energy/voicing when that model is
  absent), the phrase's gradual declination is removed, and the result is **z-scored over the whole
  utterance**, so the same shape works for a deep and a high voice. Shape features (start/end height
  above the syllable minimum, slope, curvature, the dip and its position, the final rise) are checked
  against the sandhi-applied surface tone and the citation tone; either reading is accepted. A
  half-third before another tone, a reduced fourth after a low tone, a question-final second tone and a
  mildly moving neutral tone are accepted, not failed.
- **Two verdicts, not one score.** **Sounds** asks whether every target syllable's segments were heard
  and no extra syllable was added. **Tones** asks whether every syllable has a contour and none
  confidently contradicts its target. They are shown as separate badges. `pass` requires score ≥ 70,
  intelligibility ≥ 60, **and both verdicts**. A pass says “Understood” and that no sound or tone was
  clearly wrong, not that every tone was right: the tone check is lenient (see below). A failed tone never
  passes or suggests Good;
  a genuinely uncertain syllable is never reported as a confident fail. When no contour is available the
  tones badge says “not scored” instead of red.
- **Honest output.** Low whisper token confidence, an uncalibrated range, uncertain syllables or missing
  syllables are reported as such. The pitch contour is drawn beside each syllable with its Chao target
  and a per-syllable verdict. The two-verdict shape is what Say it, Journey, the tone problem and the
  drills share.
- **First run.** Both models are explicit, size- and SHA-256-checked downloads into the plugin data
  folder: whisper `ggml-large-v3-turbo-q5_0.bin` (~547 MB) and, optionally, the Mandarin phoneme
  CTC model (~242 MB). No implicit download, no URL from the renderer. `whisper-cli` itself is a
  separate install (`brew install whisper-cpp`).

Calibration uses speakers that are never references: **gTTS**, leave-one-macOS-voice-out, and
0.8×/1.2× rate variants. Real human speech is a separate, larger validation set: 229 recordings from
20 native speakers (Tatoeba plus AISHELL-3, split by speaker). The hand-rule scorer passes **93/109
(85.3%)** of the human test split and marks 17.4% uncertain. On held-out **gTTS** it passes 28/30
correct lines, catches 4/23 wrong tones and 6/11 wrong segments.

A learned tone classifier was trained on 46,466 natural AISHELL-3 syllables from 83 speakers that are
disjoint from the human dev/test speakers (Apache-2.0; audio streamed to `/tmp` and never committed).
Its natural held-out accuracy is **66.0%**. At primary decision it rejects native speakers (73/109
human test passes, 67.0%), so the shipped operating point is a conservative **gate**: the hand rules
keep the native verdict, and the model can only add a failure at very high confidence. That gate
preserves **93/109 (85.3%)** native test passes and raises held-out gTTS wrong-tone catches from 4/23
to **8/23 (34.8%)**, but it is far short of the error-detection targets. The model, training scripts and
the full negative result (natural confusion, gate thresholds, probe and copy-resynthesis controls) are
documented in [`docs/speech.md`](docs/speech.md) and licensed in `THIRD-PARTY.md`.

A third set measures the learner's actual failure: **human-voice tone swaps**. `scripts/speech-probes.ts`
re-synthesises one syllable of each human recording with another citation tone in the same voice
(WORLD), keeping the rest, the duration and the intensity. The shipped gate does not meet the tone
target: see the probe table in `docs/speech.md` for the measured test catch. The native-first operating
point remains **too lenient for learner errors**. The Say-it widget still shows a non-failing
`sounded closer to tone N` hint when a passing syllable leans towards another tone. Do not describe the
check as speaker-independent or as reliably catching learner tone errors: native acceptance is
validated, but the human-voice error targets are not met. No non-native learner speech has been
tested.

### Item model

Kinds: `syllable`, `component`, `character`, `word`, `grammar`, `sentence`. Channels per kind: syllable → hear, say; component → recognize; character → recognize, read, write; word → recognize, read, hear, say (+ write for one-character words); grammar → recognize; sentence → hear, read, respond. `respond` is a scene card: a Journey NPC line plus the scene, or a mined line with its English cue, and any listed option is an acceptable spoken answer. Channels are configurable in settings and staged: `read` opens after a first successful comprehension review, `say` from day 2, `write` from day 3, `respond` from day 2 (a scene is still playable immediately through Challenge). The queue puts at most one channel per item per day, so siblings do not run in lockstep. One-character words are words (not duplicated as characters); bound characters (客, 馆, 院…) become their own items right after the first word that uses them, and curated bound components (亻, 讠, 氵…) with real names, meanings and mnemonics are introduced before the first character that uses them; strokes are never items. The "known words" set that feeds the NPC, the reader and the agent tools is strict: a comprehension card (recognize/read/hear) in Review state, last graded Hard or better, reviewed at least a day after the item was introduced. Production alone does not count, and an Again removes the word.

### Agent integration (prober / teacher / practice)

`registerInstructions` text opens with "apply this section only when the session's subject is Mandarin/Chinese; otherwise ignore it". It pushes pinyin with tone marks, input-mode predictions (segment, call the sandhi, give the meaning before the breakdown), output-mode predictions (a situational constraint answered by dictation; explain measure-word and particle choices), counterexample probing (where a rule breaks), and mentions that the Read tab exists (suggest it; keep in-session passages short). Tools: `mandarin_lookup`, `mandarin_known_words` (strict known definition: Review-state comprehension, last rating Hard or better, a day after introduction), `mandarin_record_evidence` (a real retrieval observed in the session → FSRS + confusion matrix; exposure only when there was no answer), `mandarin_add_items` (teacher-taught items go straight into the deck as `source: "teacher"` and do not use the daily allowance), and `mandarin_graded_text` (no model call: returns a few sentences made only of the learner's known words with pinyin and glosses, taken from saved stories first, then introduced sentences, hand-written frames and starter sentences; deterministic per seed). A `mandarin_tone` practice problem (`mandarin_tone_problem` pose tool) has the learner pick or speak the spoken tone of each syllable; sandhi is applied by the plugin and `processSubmission` returns per-syllable observations.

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

State lives in the plugin data folder (`state.json` schema 2, atomic writes, `reviews.jsonl`, `tts/`, `datasets/`). Schema 1 is migrated losslessly on load (settings, items, cards, stories, conversations, Journey progress and exposure are kept; `channels`, `evidence`, `confusions`, `study`, `missions` are added, multi-reading pinyin is split into `readings`, and each reviewed card's last rating is backfilled from `reviews.jsonl`). A newer schema is refused rather than overwritten; unreadable JSON is moved aside.

## Development

```sh
npm install            # also run `npm run sdk` first (type-only SDK from the repo)
npm run typecheck && npm test && npm run build
npm run gen:starter    # regenerate src/data/* (needs network; output is committed)
```

Layout: `src/pitch.ts` (YIN, calibration, Chao targets, scoring), `src/pinyin.ts` (inventory, tones, sandhi), `src/srs.ts` (FSRS + queue), `src/store.ts`, `src/service.ts`, `src/converse*.ts`, `src/agent-integration.ts`, `src/tone-problem.ts`, `src/ui/*` (vanilla DOM, host widgets for the composer, dictation and settings).

### Tests

`tests/` covers: YIN and contour scoring on synthetic signals (glides, all four tones, octave glitches, wrong tone, wrong register), pinyin/sandhi, drill generation, SVG plot geometry, FSRS scheduling/queue/mastery, store persistence across a restart, schema/corruption handling, settings validation, the starter data (≥150 words, valid pinyin, stroke data for every character), dataset integrity/size rejection, the tar reader, TTS argv safety and caching (fake `say`), the speech scorer (DP alignment, confusion hints, sandhi-aware per-syllable tone scoring on synthetic contours, traditional→simplified, lexicon syllabification), the whisper runner with a fake exec (argv, JSON-full parsing, timeout, 15 s limit, temp cleanup) and verified/cancellable model downloads (fake fetch), the Converse flow with a **fake agent and fake worker** (no model calls), structured-reply parsing, the debrief contract, agent tools and the tone problem.

`tests/journey.test.ts` covers the situation RPG: full content validation (structure, segmentation, pinyin, CC-CEDICT when cached, reachability), the day-1 micro-chain and pre-teach gate, slot matching, tone-required pinyin, avoid-diff, intelligibility sampling, fuzzy answer matching, weighted replies summing to 100, a full run with exposure and an ending, restart persistence, Explore rewind and what-ifs, Challenge matched/close/none and listed mistakes, Challenge-from-this-step, mining into the new-item queue, and the optional model worker (explicit model, `purpose: "user"`, never called before the click).

`tests/reader.test.ts` covers the graded reader: sentence splitting, max-match segmentation (starter fallback vs a CC-CEDICT fixture), coverage computation (known / declared / names / unexplained, new-word cap), result validation (one correction turn, then the honest measurement; structure always enforced), the worker flow with a **fake host** (explicit user model, no start without one, correction turn, library, mining into the new-item queue, exposure counter, restart persistence, tasks finished while down, failed and lost tasks, the comprehension-check worker), and the model-free `mandarin_graded_text` passages.

`tests/missions.test.ts` covers the real-world loop: a chain ending leaves a mission, the voice-dump worker is registered and runs as a user request, used/failed/needed words become evidence and new items, and pending/done state plus debrief logs survive a restart.

`tests/evidence-plan.test.ts` covers the unified evidence model and the daily plan: FSRS mapping by outcome and channel, exposure as a counter, confusion pairs, staged channels, `items.forChunks`/scene cards, and the five-step `plan.today` order.

## Screenshots

| | |
| --- | --- |
| ![First run](docs/onboarding-goal.png) | ![Downloads with sizes](docs/onboarding-downloads.png) |
| ![Tone primer](docs/onboarding-tones.png) | ![First scene](docs/onboarding-first-scene.png) |
| ![Today plan](docs/today-plan.png) | ![Journey first scene](docs/journey-first-scene.png) |
| ![Challenge with dictation](docs/challenge-dictation.png) | ![Say it on a Journey line](docs/journey-sayit.png) |
| ![Ending and mission](docs/journey-ending-mission.png) | ![Mission debrief](docs/mission-debrief.png) |
| ![Journey home](docs/journey-home.png) | ![Journey scene](docs/journey-scene.png) |
| ![Weighted replies](docs/journey-replies.png) | ![Challenge mode](docs/journey-challenge.png) |
| ![Today](docs/today.png) | ![Say card](docs/today-say-card.png) |
| ![Write card](docs/today-write-card.png) | ![Pinyin chart](docs/sounds-chart.png) |
| ![Listening drill](docs/sounds-listening-drill.png) | ![Tone trainer](docs/sounds-tone-trainer.png) |
| ![Characters in Library](docs/characters.png) | ![Converse](docs/converse-setup.png) |
| ![Library](docs/library.png) | ![Full data](docs/library-data.png) |
| ![Say it result](docs/pronunciation.png) | ![Settings](docs/settings.png) |

The tone-trainer shot was produced with a synthetic oscillator standing in for the microphone device (calibration glide 110→230 Hz, then a 161→225 Hz rise); the page's real `getUserMedia` → YIN → scoring path ran on it.

## In-app verification (2026-12-07)

Run from the repository root against a built plugin installed in a disposable data directory:

```sh
cd plugins/mandarin && npm run build
node ../../scripts/install-plugin-local.mjs /tmp/lh-mandarin-ux/plugins
PORT=3101 LH_DATA_DIR=/tmp/lh-mandarin-ux LH_AUTH_FILE=/tmp/lh-mandarin-ux/auth.json \
  LH_IGNORE_ENV_KEYS=1 npm run dev
```

Checked in Chromium at `http://localhost:3101/plugins/mandarin/mandarin`:

- **First run** — goal, microphone prompt, calibration, downloads with sizes, three tone questions, first scene; the wizard's screenshots above are from this run.
- **Day-1 plan** — tab badge `Today · 0/5`; five ordered steps; the new chunks are the tone foundation (`妈 麻 马 骂 好吗`); “Play in Challenge” jumps to `first.hello`; reviews due is disabled at zero; the state survives a server restart.
- **Journey step in Challenge with dictation** — options hidden, the host dictation widget visible in the Challenge panel, a toneless pinyin answer (`ni3 hao3` → `ni hao`) marked close with the tone note and candidate lines, the chosen line opening the Say it panel, and `Challenge from this step` preserving the path.
- **Mission debrief with a loopback stub** — the first chain was finished, the ending created `Greet three people this week`, and a voice-dump was submitted to a local OpenAI-compatible loopback (`/tmp/fake-model.mjs`, not shipped). The worker call (`purpose: "user"`) returned used/failed/needed; `state.json` shows `word:你好` pass and `word:谢谢` fail with `source: "mission"`, and `word:服务员` created un-introduced. The `missions-log.json` entry survived a restart.

No real model calls were made; the microphone prompt could not be granted in the automated browser, so calibration and Say it were inspected without a recording.

## Known gaps

- Converse and the mission debrief were exercised against fakes and a loopback OpenAI-compatible stub, not a real provider: prompt quality (vocabulary adherence, 2% budget, extraction accuracy) still needs a real run. The UI shows words beyond your list so you can see violations.
- The microphone path in the automated browser was blocked; human-voice calibration and Say it still need a real recording. Speech scoring is benchmarked on macOS TTS, not learners.

- The Journey content is seed data. The language was checked mechanically against CC-CEDICT and the validator; it has not been reviewed by a teacher. Grammar notes and register judgements are the most likely places to need correction.
- Journey Challenge matching is text similarity, not error analysis: a grammatical near-synonym may be marked close or not understood. The optional model check exists for exactly that case and was exercised against a fake worker only.
- Journey tone scoring reuses the tone trainer and was not re-verified on human speech; it needs a calibrated range and a quiet room.
- The native-session instructions, tools and the `mandarin_tone` problem renderer were not run in a real teaching/practice session; registration succeeds at activation.
- Mic scoring was verified on synthetic signals, not human voices; thresholds (silence RMS, 3-semitone calibration minimum, scoring tolerances) may need tuning. Phrase scoring splits the contour evenly per syllable and does not detect syllable boundaries.
- TTS speaks bare syllables through an exemplar character, so isolated-syllable intonation is approximate.
- Pronunciation checking is validated on real **native** recordings (229 clips, 20 speakers), on the same recordings with one syllable re-synthesised to a wrong tone, and on TTS minimal pairs. No non-native learner speech has been tested. Native acceptance is 85.3% on the human test split; with the conservative learned gate, human-voice tone swaps (41/225 attempts, 19/225 target tones), gTTS wrong tones (8/23) and gTTS wrong segments (6/11) remain under-caught. Names, code-switching, whisper errors and accents still produce honest but sometimes harsh mis-hearings.
- Speech checking needs `whisper-cli` and a downloaded model; without them the panel says so and the rest of the plugin works unchanged.
- Dictation uses the host's language setting (see core patches in `fork/FORK.md`).

