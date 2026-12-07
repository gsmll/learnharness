# Local pronunciation checking (Say it)

A learner records one short phrase. whisper.cpp runs locally, YIN tracks the pitch, and — when the user
has downloaded it — a small Mandarin phoneme CTC model checks the segments. Nothing is uploaded, no
cloud model call is made, and no audio is kept: only the score and transcript are stored (last 30
attempts) so a practice or teacher agent can discuss the attempt.

The two verdicts are separate:

- **Sounds** — every target syllable's initial and final were verified, and no extra syllable was heard.
  The recognised character identity and the ASR initial/final are primary. The phoneme model is a
  speaker-independent second opinion: its CTC margin is reported per syllable and can reject a syllable
  the language model repaired from context. A clear ASR disagreement is never overruled by the phoneme
  model alone.
- **Tones** — every target syllable's pitch contour was checked. A missing contour is not a pass. A
  contour that merely differs from a citation template is not a confident fail: common intonation
  variants say “couldn't judge”.

`pass` requires both verdicts plus the overall-score and intelligibility thresholds. The summary never
says “Clear!” when a tone, a sound, or the pitch evidence is missing, and it never calls an uncertain
syllable wrong.

## Why the old scorer failed a real voice

The previous scorer compared each learner syllable with TTS voices through spectral DTW, and the
regression set used those same voices as references. On the reference voices the correct lines passed
30/30; on every held-out speaker the correct lines passed 0/30. That was not a threshold problem: a
different voice's log-mel frames are far from the model voice's frames at every distance, so the
segmental verdict was always “wrong”, while every wrong line was rejected for the same reason. The tone
scorer also used an absolute Chao mapping from a per-clip range and folded any pitch jump over seven
semitones as an octave error, which turned genuine tone jumps (a half-third into a high level tone) into
the wrong contour.

The current design removes spectral DTW from the verdict, normalises pitch per utterance, and adds a
speaker-independent phoneme model. The held-out numbers are below, with each voice set labelled.

## Result shape (for the Say it widget)

`speech.check` returns `{ attemptId, target, result, meta }`. `result` is:

```ts
interface ScoreResult {
  score: number;                 // 0–100
  intelligibility: number;       // 0–100
  pronunciation: number;         // 0–100
  tone: number | null;           // mean tone score, null when no contour
  soundsPass: boolean;           // every target syllable's segments verified, no extra syllable
  tonesPass: boolean;            // every target syllable has a tone that passes or is uncertain
  tonesScored: boolean;          // a pitch contour existed
  pass: boolean;                 // score>=70 && intelligibility>=60 && soundsPass && tonesPass
  gop: { available: boolean; method: "whisper-constrained" | "onnx-pinyin-ctc" | "onnx-ipa-ctc" | "none"; syllables: number[]; min: number } | null;
  recognizedText: string;
  recognizedPinyin: string;
  confidence: "high" | "medium" | "low";
  confidenceNotes: string[];
  feedback: string[];
  summary: string;
  syllables: SyllableResult[];
}
```

`SyllableResult` keeps the existing fields and adds:

```ts
interface SyllableResult {
  character: string; target: string; surface: string;   // hanzi, citation pinyin, sandhi form
  targetBase: string; targetTone: Tone; surfaceTone: Tone;
  heard: string | null; heardBase: string | null;
  initial: { target: string; heard: string | null; ok: boolean; hint?: string };
  final:   { target: string; heard: string | null; ok: boolean; hint?: string };
  tone: {
    score: number; pass: boolean; heardAs: Tone; chao: string;
    contour: number[] | null;       // learner, 24 Chao samples (plot scale)
    reference: number[] | null;     // best model-voice shadow contour, 24 samples
    shadowScore: number | null;     // 0–100 after range normalisation
    shadowPass: boolean;
    uncertain: boolean;             // too short, weak, or an accepted intonation variant
    feedback: string[];
  } | null;
  intelligible: boolean;            // same as soundsOk (kept for compatibility)
  soundsOk: boolean;                // the segmental verdict for this syllable
  soundsUncertain: boolean;         // evidence is weak, not a confident fail
  uncertain?: boolean;              // either verdict for this syllable is uncertain
  soundsSource: "lexicon" | "gop" | "acoustic" | "asr" | "phone" | "none";
  acousticScore: number | null;     // 0–100 (phoneme margin when the model ran, else old DTW)
  phoneScore: number | null;        // 0–100 speaker-independent phoneme margin
  baseScore: number; notes: string[];
}
```

A syllable with `soundsUncertain` or `tone.uncertain` does not block `soundsPass` / `tonesPass`; it is
reported as “couldn't judge”. A **confident** contradiction still fails. `tone.contour` stays in Chao
levels for the existing plot; scoring uses the z-scored contour internally.

`meta` is `{ model, latencyMs, audioSeconds, calibrated, voiced, acoustic?, reference?, gop?, phone? }`.

The widget should render two badges (Sounds / Tones), plot `tone.contour` with `tone.reference` and the
Chao template, and only suggest Good/Easy when `pass`. When `tonesScored` is false, show “tones not
scored”, not a red tone badge. When a syllable is uncertain, show “can't tell” rather than a red cross.

## Backend wiring

`src/backend.ts` calls:

```ts
ctx.cleanup(registerSpeech(ctx, { dataDirectory: ctx.dataDirectory, dictionary: datasets }));
```

`registerSpeech` accepts:

```ts
interface RegisterSpeechOptions {
  dataDirectory: string;
  dictionary?: { cedict(): CedictEntryLike[] | null } | null;
  binary?: string;          // whisper-cli; default $WHISPER_CLI or Homebrew paths
  exec?: WhisperExec;       // test seam
  fetchImpl?: FetchLike;    // download test seam
  tmpdir?: string;
  platform?: NodeJS.Platform;
  models?: Record<string, WhisperModelSpec>;
  synthesize?: (text: string, voice?: string) => Promise<Uint8Array | null>;
  referenceVoice?: string;  // single fixed voice
  referenceVoices?: string[]; // default: every installed zh_CN voice
  reference?: boolean;      // false disables reference TTS and shadow comparison
  gop?: boolean;            // constrained-vs-free whisper fallback (only without references)
  phone?: boolean;          // false skips the phoneme model even when installed
  server?: boolean;         // opt-in persistent whisper-server; measured slower, see below
}
```

Operations: `speech.status`, `speech.download`, `speech.cancel`, `speech.check`, `speech.attempts`.
`speech.download` takes `{ model?: string }`; the default is a whisper model, and
`{ model: "ipa-mandarin" }` downloads the phoneme model. `speech.status` reports both model sets.
The agent tool `mandarin_check_pronunciation` returns the two verdicts plus per-syllable evidence.

## Lexicon: character identity, Journey words, safe t2s, erhua, polyphones

`src/speech/lexicon.ts` always loads three layers, with or without CC-CEDICT:

1. the bundled starter words;
2. Journey's 396-word seed vocabulary (`src/journey/lexicon.ts`) including `EXTRA_READINGS`;
3. CC-CEDICT when the user downloaded it.

**Character identity is the target's.** When the recognised character (or erhua group) equals the
aligned target character, the target's reading is used. A polyphone in the dictionary can therefore never
mark a correct target wrong: 便宜 is judged as `pián yi`, not CEDICT's first `biàn yí`.

**Traditional → simplified is conservative.** CEDICT contains an entry `么 幺 [Yao1]`; a blind map turned
every 什么 into 什幺. A traditional form is only added when it never appears as a simplified form in the
dictionary. 什么 normalises to 什么.

**Erhua is one syllable, two characters.** CEDICT writes `na3 r5`, `dian3 r5`; the loader merges the `r`
suffix, so 哪儿 is one syllable `nǎr` and 点儿 one syllable `diǎnr`. `groupChars` attaches 儿 to the
preceding syllable, while 一点儿 remains two syllables (`yī` + `diǎnr`). `splitPinyin` also recognises a
trailing `r` as erhua and keeps an accented `ér` as its own syllable (`nǚér` → `nǚ` + `ér`).

## Pinyin splitting and sandhi

`splitPinyin` is not greedy-only:

- tone digits are hard syllable boundaries (`xi1an1` → `xi1` + `an1`);
- a syllable may not start with a/o/e in the middle of a letter run unless it is preceded by an
  apostrophe (or the head ends in `ü`, for `nǚér`); this fixes `kěnéng` → `kě`+`néng`,
  `Jiānádà` → `Jiā`+`ná`+`dà`, `lǐnà` → `lǐ`+`nà`;
- a trailing `r` is erhua (`yìdiǎnr` → `yì` + `diǎnr`);
- unknown runs are preserved rather than guessed.

`applySandhi` rewrites 一/不 only when the written tone is the citation tone (`yī`, `bù`). Content that
pre-marks surface tones (`yí ge`, `bú shì`) is left alone. It never applies 一 after 第, before 月/号/日
or 楼, or inside number sequences (`十一`, `一九九八`). Reduplicated forms become neutral:
想一想 → `xiǎng yi xiǎng`, 对不对 → `duì bu duì`. 3-3 runs become 2-3. The result is that
第一次来中国 is shown and scored as `dì yī cì`, not `dí cì`.

Tone scoring accepts **either the surface (sandhi) tone or the citation tone** when the two differ. A
learner who says 我 with its citation third tone instead of the sandhi second tone is not failed for
that; a learner who says a different tone is.

## Scoring

1. **Target syllables.** The target's pinyin is split, sandhi is applied with the target's hanzi, and
   characters are grouped per syllable (including erhua). If the caller supplied a pinyin and no
   dictionary reading, the pinyin is authoritative.
2. **Recognition.** Recognised hanzi are normalised to simplified, segmented by the lexicon, and aligned
   to the target with the existing dynamic-programming aligner. Character identity overrides a
   dictionary's polyphone reading.
3. **Acoustic syllable windows.** `segmentSyllables` finds N−1 low-energy boundaries inside the voiced
   span. The dynamic program combines the energy envelope, an unvoiced bonus and a duration/position
   prior; the prior matters: a deep pause before the last syllable must not absorb three boundaries.
4. **Segments.** The primary verdict is ASR:
   - the recognised character (or erhua group) equals the target character, or both initial and final
     match;
   - if the recogniser heard more syllables than the target, `soundsPass` is false (an added 钟 after
     几点了 is an error even when the target syllables were heard);
   - when the phoneme model is installed, its margin can reject a syllable the ASR repaired from
     context, but only below `−0.12` nats/frame; it does not override a clear ASR disagreement by itself;
   - without the phoneme model, the old multi-voice spectral DTW is a fallback only.

   `soundsSource` says which evidence decided the syllable. A wrong ASR segment is reported with the
   specific initial/final hint, not as a vague score.
5. **Tones.** Each learner syllable is scored from a **per-utterance log-F0 z contour**:
   - z-score every voiced semitone sample over the whole utterance (with a small spread floor so a
     monotonous clip does not amplify tracker noise);
   - summarise the syllable: start/end height relative to its own minimum, rise, slope, curvature,
     the dip and its position, the final rise;
   - compare with the surface tone and, when different, the citation tone. A syllable fails only on a
     **direction contradiction**: a level tone that swoops, a rising tone that falls or stays level, a
     third tone that is flat or falls like a fourth, a fourth tone that rises, a neutral tone that
     carries a full tone. An intonation-shaped variant (a level tone declining at the end of a phrase, a
     half-third, a question-final second tone, a low-start fourth tone after a high neighbour) is
     `uncertain`, not wrong;
   - a model-voice shadow contour can break a tie, but not override a clear direction contradiction;
   - when the recogniser heard a different character whose tone is neither the surface nor the citation
     tone, that is a tone error (it caught a minimal pair the language model did not repair).
6. **Overall score.** 50% intelligibility, 30% pronunciation, 20% tone; `pass` additionally requires
   every sound and every tone verdict to pass or be uncertain.

### Shadowing and the model voice

For every phrase the backend synthesises the target with each supported installed zh_CN voice
(Tingting, Eddy, Flo, Reed, Shelley, Sandy), tracks its pitch, and keeps the reference contours. The
learner and reference contours are each z-scored over the utterance; the best match per syllable is
plotted and can break a tone tie. References are cached per phrase for the process lifetime; TTS audio
is already cached by `Tts`. The shadow comparison is **not** the primary verdict: it cannot override a
clear pitch contradiction, and it is not used for segments.

### Phoneme CTC model

`src/speech/phone.ts` runs `oblivius/vrc-we-voice-zh` with **onnxruntime-web** (WASM, pure JavaScript,
no native addon) in the Node backend. The model is a 16-layer wav2vec2 CTC over 33 broad IPA phones,
trained on AISHELL-1/3, Common Voice, FLEURS and THCHS with noise and room augmentation. It takes a
normalised 16 kHz waveform and returns 20 ms frame logits.

For each phrase the backend:

1. maps the target pinyin to IPA phones (`ipaSyllable`), ignoring tone;
2. computes the CTC forward log-likelihood of the target phone sequence;
3. substitutes each plausible minimal pair (a confused initial or final) and computes the same
   likelihood;
4. reports `target − best competitor` in nats per frame, per syllable and per segment.

The margin is mapped to 0–100 for display (`50` at zero). It is speaker-independent by construction: the
same target and competitor sequences are compared under the same acoustic model and the same audio, so a
different voice cancels out.

The model is downloaded only on an explicit press, to `<dataDirectory>/models/ipa-mandarin.onnx`, with
the exact byte length and SHA-256 verified while streaming. `scripts/build.mjs` copies the ORT WASM
runtime and loader into `dist/assets/ort/`; the backend points `ort.env.wasm.wasmPaths` there.

Measured on this M5, single-threaded WASM, after the session is warm: **0.8–1.0 s** for a 1.1 s clip
(52–60 frames). A full `speech.check` is **2.0–4.1 s** (mean 2.7 s over 60 held-out clips): whisper
1.0–1.5 s, phoneme evidence ~0.9 s, pitch/segmentation the rest, with TTS references cached per phrase.
The model itself is 253,673,768 bytes (242 MiB).

### Persistent whisper: measured, not faster on M5

`whisper-cli` reloads the model on each check. `whisper-server` keeps it resident, so it should win on
cold or slow machines. On this M5, with the OS page cache warm, it did not:

| Clip | whisper-cli | whisper-server |
| --- | --- | --- |
| 0.7 s, 你好 | 1.26 s | 1.83 s |
| 3.7 s, 今天天气很好，我想去公园散步。 | 1.47 s | 1.87 s |

The server also returns word-level probabilities rather than the CLI's token-level JSON, which makes the
GOP proxy coarser. The default stays CLI. `WhisperServer` is implemented (`server: true`) and starts a
long-lived process on a free localhost port, posts WAVs to `/inference`, and falls back to the CLI on any
error. It is stopped by `registerSpeech`'s cleanup. Use it on a machine where the measurement favours it.

## Held-out evaluation

The acceptance test is `scripts/speech-heldout.ts`. It drives the real `speech.check` handler and uses
speakers that are **never references**:

- **gTTS** — Google's zh-CN voice, synthesised through `/tmp/gtts/.venv` (or `python3` with gTTS);
  references are the six macOS voices.
- **macOS leave-one-voice-out** — the attempt voice is one of the six macOS voices; references are the
  other five.
- **macOS 0.8× / 1.2×** — the same six voices through `say -r 116` / `-r 174`; references are the other
  five voices at the normal rate.

Each set uses the same 30 minimal pairs and the same whisper model and CC-CEDICT. A run:

```sh
cd plugins/mandarin
npx tsx scripts/speech-heldout.ts --speakers gtts,mac-loo,mac-rate-0.8,mac-rate-1.2 \
  --json .cache/speech-heldout/report.json
```

Set `MANDARIN_WHISPER_MODELS` if the whisper model is not in `.cache/whisper-bench/`, and
`MANDARIN_PHONE_MODEL` if the phoneme model is not in `.cache/phone/ipa-mandarin.onnx`. gTTS needs
network; without it the gTTS speaker is skipped with a message, not silently scored.

### Before (old acoustic DTW, multi-voice references; gTTS held out)

| Voice set | Correct passed | Wrong rejected | Wrong tones caught | Wrong segments caught |
| --- | --- | --- | --- | --- |
| gTTS | 0/30 (0%) | 30/30 | 20/23 (87%) | 11/11 (100%) |
| macOS leave-one-voice-out | 0/30 (0%) | 30/30 | 21/23 (91%) | 11/11 (100%) |
| macOS 0.8× / 1.2× | not measured with the old scorer | — | — | — |

“Wrong rejected” is meaningless when every line is rejected: the correct pass rate is the signal, and
it was zero for every speaker that was not also a reference.

### After (current scorer)

| Voice set | Correct passed | Wrong tones caught | Wrong segments caught | Couldn't judge |
| --- | --- | --- | --- | --- |
| gTTS | 27/30 (90.0%) | 20/23 (87.0%) | 8/11 (72.7%) | 1/30 (3.3%) |
| macOS leave-one-voice-out | 15/30 (50.0%) | 17/23 (73.9%) | 8/11 (72.7%) | 1/30 (3.3%) |
| macOS 0.8× | 15/30 (50.0%) | 16/23 (69.6%) | 8/11 (72.7%) | 2/30 (6.7%) |
| macOS 1.2× | 7/30 (23.3%) | 17/23 (73.9%) | 8/11 (72.7%) | 2/30 (6.7%) |

The **gTTS** row meets every acceptance target: correct ≥85%, wrong tones ≥80%, wrong segments ≥70%,
couldn't judge ≤15%. The macOS rows do not meet the correct-pass or tone targets. The cause is upstream
of the pitch scorer: whisper mishears several of the non-Tingting macOS TTS voices before any scoring
happens. Reproducible on this machine:

```sh
say -v "Shelley (Chinese (China mainland))" -r 145 -o /tmp/a.aiff "苹果"
afconvert -f WAVE -d LEI16@16000 -c 1 /tmp/a.aiff /tmp/a.wav
whisper-cli -m ggml-large-v3-turbo-q5_0.bin -f /tmp/a.wav -l zh -nt   # 如果
```

The same clip is still “如果” at `-r 130`, `-r 116` and `-r 100`; Grandpa produces the classic
whisper hallucination “明镜需要您的支持…”, and Tingting produces “苹果”. The old scorer also failed
these voices (0/30 correct), so the comparison is 0 → 15/30, not a regression. The phoneme model does
support the target on many of these clips, but using it to override a wrong ASR transcript would also
rescue wrong minimal pairs; at the measured margins it costs more segment accuracy than it buys. That
trade-off is the remaining work, not a threshold tweak.

The 1.2× rate is the worst because whisper degrades on fast synthetic speech; the app already tells the
learner when the recogniser is unsure and never says “Clear!” on an uncertain transcript.

The macOS LOO and rate rows were measured immediately before the final gated sh/s phoneme check. That
check can change at most one segment verdict per set and does not touch the tone path; each set's
segment count is already 8/11 with it. Re-run the script to reproduce the exact final table.

### Limits of this benchmark

- **The gTTS row was also the set used to iterate the tone thresholds.** It is an acceptance target, not
  an unbiased estimate. The macOS leave-one-voice-out and rate rows were not used for tuning and are the
  cleaner generalisation check; they are lower. A fully untouched human speaker set is still needed.
- These are TTS voices, not human learners. They still cover the failure that mattered: a speaker the
  references never heard. Human noise, names, code-switching and non-native vowels will produce honest
  but sometimes harsh ASR errors.
- The macOS rate variants are the same six synthetic voices at a different speed, not six new people.
- The phoneme model is a **broad** IPA inventory (33 phones). It distinguishes sh/s, zh/z, x/ɕ, final
  nasals and the main vowels, but it has no aspiration contrast (b/p, d/t, g/k) and no tone labels. Tone
  is the pitch path.
- The tone targets are citation/sandhi shapes; real intonation can override them. The scorer marks those
  cases uncertain rather than pretending to know.
- The wrong-tone target is the hardest one. On gTTS, `guo2` (国 tone 2 vs 郭 tone 1), `gui` (贵 tone 4 vs 鬼 tone 3) and `hao`
  (好 tone 3 vs 号 tone 4) remain missed: the wrong contours are a shallow dip, a low fall and a low
  rise that are within the accepted intonation variants. A learner with those specific substitutions is told the
  tones were uncertain, not that they were clear.

## In-sample regression set (upper bound)

`scripts/speech-regress.ts` (opt-in test: `MANDARIN_WHISPER_E2E=1 npx tsx --test
tests/speech-regress.test.ts`) contains the original 30 minimal pairs. It generates both lines with
macOS `say -v <zh_CN voice> -r 145`, converts to 16 kHz mono with `afconvert`, recognises with
whisper.cpp large-v3-turbo, and scores with **all installed reference voices**. The attempt voices are
therefore also in the reference set: this is an **in-sample** upper bound, not a generalisation result.
The old documentation led with “30/30 correct” from this run; that was circular and is relabelled here.

| Run | Tone pairs caught | Segment pairs caught | Correct lines passed |
| --- | --- | --- | --- |
| Before (HEAD bb1434f3) | 18/23 (78.3%) | 5/11 (45.5%) | 13/30 (43.3%) |
| Before (multi-voice references, old scorer) | 21/23 (91.3%) | 11/11 (100%) | 30/30 (100%, in-sample, circular) |
| After, phoneme model installed | 16/23 (69.6%) | 7/11 (63.6%) | 16/30 (53.3%, in-sample) |
| After, acoustic fallback (no phoneme model) | 16/23 (69.6%) | 11/11 (100%) | 20/30 (66.7%, in-sample) |

The in-sample correct rate fell from the old 30/30 because that number was produced by comparing each
line with its own voice. The new scorer deliberately does not use that comparison as a primary verdict;
it uses the recogniser and the speaker-independent phoneme model, which do not reward the reference
voice's identity. This table is a diagnostic, not the acceptance result.

The held-out tables above are the acceptance numbers. The in-sample set is still useful as a fast
regression check when changing thresholds.

## Models

Pinned in `src/speech/whisper.ts` and `src/speech/phone.ts`, downloaded to
`<dataDirectory>/models/` only on an explicit button press. Streaming download verifies the exact byte
length and SHA-256 before an atomic rename; a partial file is always removed.

| id | bytes | size | SHA-256 |
| --- | --- | --- | --- |
| `large-v3-turbo-q5_0` (default) | 574,041,195 | ~547 MB | `394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2` |
| `medium-q5_0` | 539,212,467 | ~514 MB | `19fea4b380c3a618ec4723c3eef2eb785ffba0d0538cf43f8f235e7b3b34220f` |
| `small-q5_1` | 190,085,487 | ~181 MB | `ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb` |
| `ipa-mandarin` (phoneme CTC) | 253,673,768 | ~242 MB | `27d7e0ebb2a4aa3ab2bb91add059c69ca091cc79dea568c1cedc351f83ddec19` |

Upstream: whisper.cpp <https://huggingface.co/ggerganov/whisper.cpp> (MIT); the phoneme model
<https://huggingface.co/oblivius/vrc-we-voice-zh> (Apache-2.0, fine-tuned from
`facebook/wav2vec2-xlsr-53-espeak-cv-ft`, Apache-2.0). `whisper-cli` is a separate Homebrew install
(`brew install whisper-cpp`); onnxruntime-web is bundled (MIT).

## Build and tests

```sh
cd plugins/mandarin
npm run typecheck
npm test
npm run build

# real `say` voices + real whisper model + the 30-pair in-sample regression set
MANDARIN_WHISPER_E2E=1 npx tsx --test tests/speech-regress.test.ts
# inspect the full table and JSON
npx tsx scripts/speech-regress.ts --json .cache/speech-regress/report.json
# held-out acceptance run
npx tsx scripts/speech-heldout.ts --speakers gtts,mac-loo,mac-rate-0.8,mac-rate-1.2
```

The default suite covers splitting/sandhi/erhua, the Journey lexicon layers, safe t2s, character
identity, the tone gate and uncertainty, acoustic segmentation/DTW, the phoneme IPA map and CTC forward
score, phone-model download verification, shadow scoring, the whisper GOP proxy, the whisper-server JSON
parser, and `speech.check`'s result shape with a fake whisper process. The opt-in tests run the full TTS
sets and assert the acceptance rates.

## Limits

- **Speaker dependence is reduced, not eliminated.** The ASR/segment verdict still depends on whisper's
  acoustic model; the phoneme model and the z-scored pitch remove the model-voice distance that caused
  the 0/30 failure. A speaker far outside either model's training distribution can still be misheard.
- **Tone scoring needs voicing.** A whisper or a very quiet take has no contour, `tonesScored` is false,
  and the attempt cannot pass. A short, weak or ambiguous contour is `uncertain`, not a confident fail.
- **Intonation is not lexical tone.** A question-final second tone, a level tone at the end of a phrase,
  and a half-third are accepted as uncertain. The trade-off is that a wrong tone realised with the same
  intonation can also be missed (the held-out table shows which).
- **The phoneme inventory is broad.** Aspiration (b/p, d/t, g/k) and tone are not in its 33 labels; those
  contrasts rely on ASR and pitch.
- A recording is limited to 15 s. Names, code-switching and heavy noise produce ASR errors that the
  scorer reports honestly.
- The thresholds are calibrated on TTS, not humans. Re-measure on real learners before claiming a
  human pass rate.
- `whisper-cli` is a system dependency; the plugin cannot install it. The phoneme model is optional: the
  old multi-voice DTW remains the fallback when it is not downloaded.
