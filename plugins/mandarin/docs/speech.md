# Local pronunciation checking (Say it)

A learner records a short phrase, whisper.cpp transcribes it on this machine, and the plugin compares the
transcript and the pitch contour with the target. Nothing is uploaded, no model call is made, and no audio
is kept: the temp WAV is deleted after recognition, and only a score plus the recognized text is stored.

## What is new

| File | Purpose |
| --- | --- |
| `src/speech/whisper.ts` | `whisper-cli` runner (execFile, JSON-full output), pinned model catalog, verified downloads. |
| `src/speech/wav.ts` | WAV decode/encode, resampling, peak normalisation. Browser + Node, no dependencies. |
| `src/speech/hanzi.ts` | Traditional → simplified normalisation (built-in frequent-character table, CC-CEDICT pairs added when available). |
| `src/speech/lexicon.ts` | hanzi → tone-marked pinyin from CC-CEDICT or the starter set; max-match syllabification. |
| `src/speech/score.ts` | Pure DP alignment, per-syllable initial/final comparison, sandhi-aware tone scoring, feedback. |
| `src/speech/pitch-fit.ts` | Whole-phrase Chao contour from YIN frames and an uncalibrated fallback range. |
| `src/speech/capture.ts` | Microphone PCM + live YIN frames (reuses `pitch.ts` / `recorder-core.ts`). |
| `src/speech/attempts.ts` | Last 30 attempts (scores and text only) for the agent tool and history. |
| `src/speech/index.ts` | `registerSpeech` — call endpoints and the `mandarin_check_pronunciation` tool. |
| `src/ui/speak.ts` + `src/ui/speak.css` | The Say it widget and its scoped styles. |
| `tests/speech-*.test.ts` | Unit tests, whisper runner tests with a fake exec, and an opt-in real-model test. |

No new npm dependencies were added. Everything uses Node built-ins, `typebox` (already present), and the
existing pitch/pinyin modules.

## Backend wiring (already applied)

`src/backend.ts`:

```ts
import { registerSpeech } from "./speech/index.ts";
// inside activate(ctx), after `datasets` is created:
ctx.cleanup(registerSpeech(ctx, { dataDirectory: ctx.dataDirectory, dictionary: datasets }));
```

`registerSpeech` accepts:

```ts
interface RegisterSpeechOptions {
  dataDirectory: string;
  dictionary?: { cedict(): CedictEntryLike[] | null } | null; // Datasets satisfies this
  binary?: string;        // default: $WHISPER_CLI, /opt/homebrew/bin/whisper-cli, /usr/local/bin, /usr/bin
  exec?: WhisperExec;     // test seam
  fetchImpl?: FetchLike;  // test seam
  tmpdir?: string;
  platform?: NodeJS.Platform;
  models?: Record<string, WhisperModelSpec>; // test seam
}
```

It registers:

| Operation | Input | Result |
| --- | --- | --- |
| `speech.status` | — | binary path, installed/selected models, download progress, attempt count, dictionary source |
| `speech.download` | `{ model? }` | awaits the verified download, then returns status |
| `speech.cancel` | — | aborts a running download |
| `speech.check` | `{ target: { hanzi, pinyin? }, wav: base64, range?: { lowHz, highHz } }` | `{ attemptId, target, result, meta }` |
| `speech.attempts` | `{ limit? }` | recent stored attempts (no audio) |

`speech.check` refuses audio over 15 s, decodes and normalises it to 16 kHz mono, picks the best installed
model, runs whisper locally, computes pitch, scores, stores the attempt, and returns. If no model is
installed it throws a message that names the download; it never downloads implicitly.

The agent tool is `mandarin_check_pronunciation` for the `practice` and `teacher` agents. It takes
`{ hanzi, pinyin?, attemptId? }`, defaults to the most recent attempt, and returns which syllables were
understood, which initial/final was off, the tone result, and the tips. It does not record new audio.

## Frontend wiring (already applied)

`src/main.ts` does not import CSS, and the host loads exactly one stylesheet from the manifest without
serving relative `@import`s. `scripts/build.mjs` therefore concatenates `src/ui/speak.css` into
`dist/styles.css` (after `src/styles.css`). The widget CSS stays a separate source file, scoped under
`.mdr-say-*`, so it cannot collide with the rest of the plugin. If you build differently, concatenate it
the same way or inline it.

Mount the widget with:

```ts
import { mountSayIt, type SayItHandle } from "./speak.ts";

const sayIt: SayItHandle = mountSayIt(hostElement, {
  target: { hanzi: "你好", pinyin: "nǐ hǎo" }, // pinyin optional when CC-CEDICT is downloaded
  call: (operation, input) => deps.call(operation, input),
  speak: deps.speak,
  signal: deps.signal,
  range: deps.state.settings.calibration, // optional; without it tones are marked low-confidence
  showTarget: true,   // false hides the hanzi/pinyin (review cards)
  hideHear: false,    // true hides "Hear it" before an attempt
  onResult: reply => { /* reply.result is the ScoreResult; reply.attemptId feeds the agent tool */ },
});
sayIt.setTarget({ hanzi: "谢谢", pinyin: "xièxie" });
sayIt.dispose();
```

The widget handles the first-run gate (download with size and a progress percentage), hold/tap recording
(15 s cap, end-of-utterance auto-stop), a live level meter, the per-syllable result (colored hanzi, pinyin,
mini contour vs target, Chao digits), confidence notes, retry, and the last five attempts. It calls only
`speech.status`, `speech.download`, `speech.check`; it never fetches a URL.

Mount points:

- **Journey** — the pending-step tools panel ("Say it yourself") mounts one widget for the selected line.
- **Today** — the `say` channel card mounts it with `showTarget: false`, `hideHear: true`; the overall
  score feeds the existing grade suggestion.
- **Read** — each sentence has a 🎙 button that loads the sentence into one panel under the story.
- **Converse** — the latest learner reply has "🎙 Check my pronunciation", loading the reply text.
- **Sounds → Say anything** — free practice with a hanzi/pinyin form and a picker of studied words.

## Models

Pinned in `src/speech/whisper.ts`, downloaded to `<dataDirectory>/models/ggml-<id>.bin` only on a button
press. Streaming download verifies the exact byte length and SHA-256 before an atomic rename; a partial
file is always removed.

| id | file | bytes | size | SHA-256 |
| --- | --- | --- | --- | --- |
| `large-v3-turbo-q5_0` (default) | `ggml-large-v3-turbo-q5_0.bin` | 574,041,195 | ~547 MB | `394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2` |
| `medium-q5_0` | `ggml-medium-q5_0.bin` | 539,212,467 | ~514 MB | `19fea4b380c3a618ec4723c3eef2eb785ffba0d0538cf43f8f235e7b3b34220f` |
| `small-q5_1` | `ggml-small-q5_1.bin` | 190,085,487 | ~181 MB | `ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb` |

Upstream: <https://huggingface.co/ggerganov/whisper.cpp> (whisper.cpp models; MIT). `whisper-cli` itself is
a separate install (Homebrew `whisper-cpp`, tested with 1.9.6). The plugin does not ship the binary.

### Measured accuracy and latency (macOS TTS, Apple M5)

`MANDARIN_WHISPER_E2E=1 npx tsx --test tests/speech-e2e.test.ts`, 8 clips made with `say` (Tingting, Eddy,
Flo, Shelley, Sandy), converted with `afconvert` to 16 kHz mono, run through `-l zh -ojf`, no initial
prompt. Accuracy is character-level LCS overlap against the target text; "exact" counts clips at 100%.
Latency is the whisper process only, averaged over the 8 clips (each call loads the model):

| Model | Prompt | Exact | Overlap | Avg latency |
| --- | --- | --- | --- | --- |
| large-v3-turbo-q5_0 | none | 8/8 | 100% | 943 ms |
| large-v3-turbo-q5_0 | target text | 8/8 | 100% | 886 ms |
| medium-q5_0 | none | 7/8 | 98% | 704 ms |
| medium-q5_0 | target text | 8/8 | 100% | 684 ms |
| small-q5_1 | none | 6/8 | 89% | 363 ms |
| small-q5_1 | target text | 7/8 | 88% | 345 ms |

Caveats: synthetic macOS voices are much easier than a learner in a noisy room; eight short clips do not
establish a general error rate. Still, large-v3-turbo is the default because the gap between it and small
on human speech is much larger than on TTS. Medium is the sensible low-memory fallback; small is for slow
machines and is visibly weaker (it dropped or merged syllables on the harder phrases).

**Constrained pass.** Passing the target as `--prompt` is supported (`TranscribeOptions.prompt`) but off
by default. It helped medium on TTS (98% → 100%) and did nothing for large; for small it changed which
clips were exact but not the average overlap. More importantly, a prompt that contains the target biases
the decoder toward hearing it, which hides exactly the errors this feature exists to find. There is
therefore no value in a constrained pass for scoring; it remains available only for experiments and is
not used by `speech.check`.

## Scoring

1. The target's pinyin is split into syllables and sandhi is applied (3rd+3rd, 一, 不) to get the spoken
   tones. The written tones stay in the result for display.
2. Recognized hanzi are normalised to simplified, then segmented with a max-match dictionary and converted
   to pinyin. Unknown characters remain visible as `?` rather than being guessed.
3. A dynamic-programming alignment matches target syllables to recognized syllables. Skipping a recognized
   extra is cheaper than skipping a target syllable, and near-miss finals (an/ang, ü/u) cost less than
   unrelated ones, so a syllable does not slide out of place.
4. Per syllable: initial and final are compared with targeted hints (`zh/z`, `q/ch`, `x/sh`, `ü/u`,
   `-n/-ng`, `r/l`, aspiration pairs, and more). The result is displayed as “ sounded like ”.
5. Tones come from the pitch contour only, never from ASR (whisper's tones are its language model's guess).
   The contour is split with whisper token offsets when present, interpolated for unmatched syllables, and
   split evenly only as a last resort. Each slice is scored against the sandhi-aware Chao target with the
   existing `scoreContour`.
6. The overall score is 50% intelligibility (syllable match + character overlap), 30% pronunciation
   (initial/final), 20% tone. A missing pitch contour drops the tone part and lowers confidence.
7. Confidence is reported honestly: mean whisper token probability, whether the range was calibrated,
   and whether every target syllable was recognized. Low-confidence results say so, and their notes are
   shown next to the tips.

Feedback lines are short and concrete, for example: `你 sounded like nǐ ✓` and
`好 tone 3 came out flat → dip lower, then rise.` When a syllable was not heard the line says so instead of
inventing a sound comparison.

## Limits and known gaps

- The benchmark is macOS TTS, not human learners. Thresholds (70 pass, confidence bands) are plausible but
  not tuned on real recordings.
- Tone scoring needs a calibrated speaker range from Sounds → Tone trainer. Without it the range is
  estimated from the clip, tones are still shown, and the result says the range was estimated.
- Whisper's word timings are token timings. A token can span several characters, in which case its window
  is divided evenly across them. This is good enough for short phrases, not phoneme alignment.
- Pinyin for arbitrary recognized text needs CC-CEDICT. The starter set covers everyday words; without the
  dataset, unknown characters show as `?` and the target pinyin should be supplied by the caller.
- A recording is limited to 15 s, one phrase. Names, code-switching and heavy background noise will make
  ASR errors that the scorer will honestly report as pronunciation problems.
- `whisper-cli` is a system dependency; the plugin cannot install it. Downloading models is explicit and
  verified, but the download itself needs the network.
- The built-in traditional→simplified table covers frequent characters and everyday words. CC-CEDICT adds
  the rest (at runtime). One-to-many simplifications are resolved at word level where possible.

## Tests

```sh
cd plugins/mandarin
npm run typecheck
npm test

# opt-in: real whisper-cli, real model files, real `say` audio
MANDARIN_WHISPER_E2E=1 npx tsx --test tests/speech-e2e.test.ts
```

The default suite covers alignment, confusion hints, per-syllable tone scoring on synthetic contours,
sandhi, traditional→simplified normalisation, lexicon syllabification, WAV encode/decode/resample, the
whisper argv contract with an injected fake exec (no prompt by default, `-l zh`, JSON-full, cleanup,
15 s refusal, timeouts), and the verified/cancellable download with an injected `fetch`.
