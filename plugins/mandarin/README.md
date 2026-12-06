# Mandarin (LearnHarness community plugin)

Mandarin from zero, simplified script, built on three ideas the core loop lacks:

- **Mastery that decays**: every item has an FSRS-6 card *per skill channel* (`recognize`, `read`, `hear`, `say`, `write`), so "I can read it" and "I can say it" are tracked separately.
- **Embodied feedback**: macOS text-to-speech for listening, and microphone pitch tracking (YIN) drawn over the target Chao tone contour. Scoring is local: no audio leaves the page and no model is involved.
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
| **Today** | The review queue: due cards (learning steps first, siblings of one item spread apart) plus new items up to the daily limit. Prompts fit the channel: *recognize* (hanzi → meaning), *read* (type pinyin, checked tone by tone), *hear* (TTS audio → meaning; syllables → pick the tone), *say* (meaning → speak, pitch-scored against the target contour, then self-grade), *write* (Hanzi Writer quiz; mistakes suggest a grade). Grades are 1–4 (Again/Hard/Good/Easy); automatic checks only *suggest* a grade and never suggest Easy. Keys: Space/Enter reveal, 1–4 grade. |
| **Sounds** | *Pinyin chart*: every initial × final, click to hear, tone selector. *Listening drills*: four tones (±neutral), tone pairs (mā/má), initial/final contrasts (zh/z, x/sh, an/ang…), sandhi for 3rd+3rd, 一 and 不 (the unshifted form is always an option). *Tone trainer*: calibrate your range with a low→high glide, pick a syllable or a two-syllable phrase (sandhi applied), hear the model, record, and see your semitone-normalised contour over the Chao target (55 / 35 / 214, 21(1) before another syllable / 51, neutral from the previous tone) with a score, "heard as tone N" and specific feedback. |
| **Characters** | Hanzi Writer stroke animation and handwriting quiz, the component tree (semantic / phonetic tagged, from Make Me a Hanzi) with etymology, words that contain the character, and "Add to review". Starter characters work offline; the full pack is a one-click download. |
| **Converse** | Scenario picker (8 seeds) or a custom scenario. The model comes from the host composer's picker (explicit selection; nothing runs until you press Start). Each NPC turn shows tappable hanzi (lookup, add to deck), a pinyin toggle, auto-played audio, a *guess the gist* box before the English is revealed, declared new words, and any word outside your list (transparency). You reply by dictation or typing, with an optional "why this wording" note. **End & debrief** runs a worker (result schema) that returns errors with corrections, textbook-vs-natural register notes, and sentences to mine; you add the ones you want to the deck. |
| **Library** | Browse/filter/search all items with their cards, add your own, and manage the full-data downloads. |

### Item model

Kinds: `syllable`, `component`, `character`, `word`, `grammar`, `sentence`. Channels per kind: syllable → hear, say; component → recognize; character → recognize, read, write; word → recognize, read, hear, say (+ write for one-character words); grammar → recognize; sentence → hear, read. One-character words are words (not duplicated as characters); bound characters (客, 馆, 院…) become their own items right after the first word that uses them, and recurring components (亻, 讠, 氵…) are introduced before the first character that uses them. The "known words" set that feeds the NPC and the agent tools is: items with at least one answered comprehension card (recognize/read/hear). Production alone does not count.

### Agent integration (prober / teacher / practice)

`registerInstructions` text opens with "apply this section only when the session's subject is Mandarin/Chinese; otherwise ignore it". It pushes pinyin with tone marks, input-mode predictions (segment, call the sandhi, give the meaning before the breakdown), output-mode predictions (a situational constraint answered by dictation; explain measure-word and particle choices), and counterexample probing (where a rule breaks). Tools: `mandarin_lookup`, `mandarin_known_words`, `mandarin_add_items` (teacher-taught items go straight into the deck as `source: "teacher"` and do not use the daily allowance). A `mandarin_tone` practice problem (`mandarin_tone_problem` pose tool) has the learner pick or speak the spoken tone of each syllable; sandhi is applied by the plugin and `processSubmission` returns per-syllable observations.

## Data and licenses

Everything works offline from the bundled starter set. "Full data" downloads run **only on a button press**, in the backend, from pinned URLs, with size bounds and hashes (see `THIRD-PARTY.md`); the renderer never fetches remote URLs.

| Data | License | Bundled / downloaded |
| --- | --- | --- |
| Make Me a Hanzi `dictionary.txt` (decomposition, etymology, readings) | LGPL-3.0-or-later | starter subset bundled; full file on download (SHA-256 pinned) |
| Hanzi Writer stroke data (hanzi-writer-data 2.0.1) | Arphic Public License | ~170 starter characters bundled; all 9,574 on download (npm SHA-512 pinned) |
| CC-CEDICT | CC BY-SA 4.0 | download only (size/format checks; the upstream file is a rolling release) |
| HSK 3.0 word lists, levels 1–7 (drkameleon/complete-hsk-vocabulary) | MIT | download only (SHA-256 pinned per file) |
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

`tests/` covers: YIN and contour scoring on synthetic signals (glides, all four tones, octave glitches, wrong tone, wrong register), pinyin/sandhi, drill generation, SVG plot geometry, FSRS scheduling/queue/mastery, store persistence across a restart, schema/corruption handling, settings validation, the starter data (≥150 words, valid pinyin, stroke data for every character), dataset integrity/size rejection, the tar reader, TTS argv safety and caching (fake `say`), the Converse flow with a **fake agent and fake worker** (no model calls), structured-reply parsing, the debrief contract, agent tools and the tone problem.

## Screenshots

| | |
| --- | --- |
| ![Today](docs/today.png) | ![Say card](docs/today-say-card.png) |
| ![Write card](docs/today-write-card.png) | ![Pinyin chart](docs/sounds-chart.png) |
| ![Listening drill](docs/sounds-listening-drill.png) | ![Tone trainer](docs/sounds-tone-trainer.png) |
| ![Characters](docs/characters.png) | ![Converse](docs/converse-setup.png) |
| ![Library](docs/library.png) | ![Full data](docs/library-data.png) |
| ![Settings](docs/settings.png) | |

The tone-trainer shot was produced with a synthetic oscillator standing in for the microphone device (calibration glide 110→230 Hz, then a 161→225 Hz rise); the page's real `getUserMedia` → YIN → scoring path ran on it.

## Known gaps

- Converse and the debrief were only exercised against fakes: no model is configured in the test profile and no real model calls were made. Prompt quality (vocabulary adherence, 2% budget) needs a real run; the UI shows words beyond your list so you can see violations.
- The native-session instructions, tools and the `mandarin_tone` problem renderer were not run in a real teaching/practice session; registration succeeds at activation.
- Mic scoring was verified on synthetic signals, not human voices; thresholds (silence RMS, 3-semitone calibration minimum, scoring tolerances) may need tuning. Phrase scoring splits the contour evenly per syllable and does not detect syllable boundaries.
- TTS speaks bare syllables through an exemplar character, so isolated-syllable intonation is approximate.
- Dictation uses the host's language setting (see core patches in `fork/FORK.md`).
- The graded reader from PLAN.md is not implemented.
