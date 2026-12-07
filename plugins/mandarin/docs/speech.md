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
- **Tones** — every target syllable's pitch contour was checked. A syllable with no pitch at all is
  “couldn't judge”, not a confident pass or fail; an utterance with no contour at all is not scored.
  A contour that merely differs from a citation template is not a confident fail: common intonation
  variants are accepted.

`pass` requires both verdicts plus the overall-score and intelligibility thresholds. A pass reads
“Understood — … no sound or tone was clearly wrong” and says the tone check is lenient, because native
acceptance is validated but catching wrong tones is not (see the tables below). It never passes when a
tone, a sound or the pitch evidence is missing, and it never calls an uncertain syllable wrong.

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
    uncertain: boolean;             // no pitch at all, not a rejection
    confidence: number;             // 0–1 strength of a contradiction (or of a clear pass)
    hint: Tone | null;              // soft “sounded closer to tone N”, never fails the attempt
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

`meta` is `{ model, latencyMs, audioSeconds, calibrated, voiced, acoustic?, reference?, gop?, phone?, toneModel? }`.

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
   Once the phoneme model has aligned the phrase, its boundary times are passed as hints, so the
   energy valley snaps near the phones instead of drifting to the even-split position. The scorer
   prefers the phone-aligned windows and uses the energy result as a fallback.
4. **Segments.** The primary verdict is ASR:
   - the recognised character (or erhua group) equals the target character, or both initial and final
     match;
   - if the recogniser heard more syllables than the target, `soundsPass` is false (an added 钟 after
     几点了 is an error even when the target syllables were heard);
   - a **recognised character substitution** needs care. If the heard reading has the same segments and
     a different tone, the phones were heard and the tone verdict decides. If it has the same segments
     and the same tone but is not a common spelling variant (会塌的 heard as 会他的), the transcript is
     a different word: sounds fail unless the phoneme model puts the target clearly above every
     competitor (`≥ 0.12` nats/frame). The same-segment form is kept for 他/她/它, 的/得/地, 在/再 and
     a few other ASR spelling choices. Without the phoneme model an unexplained substitution fails;
   - when the phoneme model is installed, its margin can reject a syllable the ASR repaired from
     context, but only below `−0.12` nats/frame; it does not override a clear ASR disagreement by itself;
   - without the phoneme model, the old multi-voice spectral DTW is a fallback only.

   `soundsSource` says which evidence decided the syllable. A wrong ASR segment is reported with the
   specific initial/final hint, not as a vague score.
5. **Tones.** Each learner syllable is scored from a **per-utterance log-F0 contour**:
   - remove the phrase's declination before comparing syllables: the trend is fitted robustly to the
     syllable means (never to the samples inside a syllable) and capped, so a real tone shape survives
     while a gradual fall across the phrase does not turn the last high tone into a falling one.
     Two-syllable utterances are left alone, because a line through two points would delete the height
     contrast that carries the tones;
   - z-score the adjusted contour over the whole utterance with a small spread floor, so a monotonous
     clip does not amplify tracker noise;
   - build each syllable window from the phoneme CTC alignment when the model is present: a Viterbi
     pass over the target phone sequence finds where the phones were emitted, the window is centred on
     the **final** (tone lives on the vowel), and a short window is widened until it contains voiced
     pitch. Without the phoneme model, the energy/voicing segmentation is used, with a snapped CTC hint
     when one exists;
   - score the syllable at the aligned window and at two small offsets, and accept the best consistent
     reading. A boundary slip at one offset must not reject a native speaker, while a wrong tone does
     not become the target at any offset;
   - summarise the shape: start/end height relative to its own minimum, rise, slope, curvature, the dip
     and its position, the final rise, and the voiced fraction of the window;
   - compare with the surface tone and, when different, the citation tone. **Both** readings are
     accepted: a sandhi or 一/不 form fails only when both the surface and citation readings are
     contradicted, never because one of them is. A third tone before another tone is a low half-third;
     a fourth tone after a low neighbour may start low. A neutral tone may carry a small contour;
   - fail only a **confident** contradiction: a level tone that clearly swoops, a second tone that
     clearly falls or stays high and flat, a third tone that is high and flat or falls like a fourth,
     a fourth tone that rises or starts at the bottom after a high neighbour, or a neutral tone with a
     full long contour. Weakly voiced windows, short windows, very wide windows and a low-start fourth
     tone after a low neighbour are not failed: they are passed or (when there is no pitch at all)
     reported as “couldn't judge”;
   - a model-voice shadow contour can break a tie, but not override a clear direction contradiction.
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
(52–60 frames). A full `speech.check` is **1.8–4.1 s** (mean 1.8 s on the 120 dev human clips and
2.9 s on the 109 test clips): whisper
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

## Learned tone classifier (AISHELL-3)

The hand-written tone rules are shape tests, not a tone classifier: they were tuned to accept native
connected-speech variants, and that is why they miss so many deliberate swaps. A learned classifier was
trained to test whether a richer model of the syllable does better.

- **Training data.** AISHELL-3 (Apache-2.0) read Mandarin, streamed from the public corpus and never
  stored in the repository. 5,734 utterances from **83 speakers** yielded 52,291 syllabic characters and
  **46,466 syllable rows** after weak windows were dropped.
  Speakers are split by speaker: 62 train / 10 dev / 11 test. None of the 20 human-benchmark speakers
  (dev or test) is in the training set, and the probe recordings are never training data.
- **Features.** The plugin's own pipeline: YIN at 40 ms / 10 ms hop, the phoneme CTC final window,
  per-utterance declination removal and z-scoring. The vector is a 12-point contour and its deltas,
  eight shape summaries, voicing ratio/seconds, duration, energy mean/slope/peak/range, the previous
  and next surface tone, phrase position and length, and neighbouring-syllable F0 summaries.
- **Model.** A 61-input MLP (64×32 ReLU, 5-way softmax), exported as a 138 KB JSON asset. Inference is
  **0.007 ms per syllable** in TypeScript; no native dependency. Training:
  `npx tsx scripts/tone-model-data.ts` then
  `uv run --with numpy --with scikit-learn --with scipy python scripts/train-tone-model.py`.
- **Decision.** On the natural held-out speakers the classifier is only **66.0%** accurate; the
  confusion matrix is below. On the human native dev/test speakers it is worse. A model that decides
  the verdict therefore rejects native speakers (test pass **73/109, 67.0%**). The shipped operating
  point is a **gate**: the hand rules keep their native-first verdict, and the model can only add a
  failure when it is almost certain the syllable is another tone. The gate is calibrated on dev and
  preserves the native test result; it adds almost no probe catches. If the asset is missing or
  malformed, the hand rules run exactly as before.

### Natural held-out syllables (speaker-disjoint test)

| True tone | n | Predicted 1 | 2 | 3 | 4 | 5 | Recall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1503 | 1028 | 135 | 42 | 288 | 10 | 68.4% |
| 2 | 1490 | 169 | 1013 | 77 | 211 | 20 | 68.0% |
| 3 | 677 | 38 | 132 | 355 | 139 | 13 | 52.4% |
| 4 | 1986 | 215 | 155 | 122 | 1472 | 22 | 74.1% |
| 5 | 275 | 34 | 59 | 49 | 86 | 47 | 17.1% |
| **all** | **5931** | | | | | | **66.0%** |

The model separates citation-like contours but not the connected-speech reductions: a reduced fourth
tone and a shallow first tone share the same z-contour, and tone 3's final rise is often lost by the
40 ms YIN window (the same limitation the hand rules were built around). More training data does not
remove that overlap; the natural held-out confusion is the ceiling of these features.

### Human-native and probe effect

Measured through the real `speech.check` handler and the committed human/probe manifests.

| Operating point | Native test pass | Native tone pass | gTTS correct | gTTS wrong tones | gTTS wrong segments |
| --- | --- | --- | --- | --- | --- |
| Hand rules (before) | 93/109 (85.3%) | 102/109 (93.6%) | 28/30 (93.3%) | 4/23 (17.4%) | 6/11 (54.5%) |
| Learned model primary | 73/109 (67.0%) | 80/109 (73.4%) | — | — | — |
| Learned gate, aggressive short bar | 91/109 (83.5%) | 100/109 (91.7%) | 24/30 (80.0%) | 12/23 (52.2%) | — |
| **Learned gate, shipped .02/.98** | **93/109 (85.3%)** | **102/109 (93.6%)** | **29/30 (96.7%)** | **8/23 (34.8%)** | **6/11 (54.5%)** |

On dev the hand rules and the gate both pass **102/120 (85.0%)**, with 114 tone passes and 32 uncertain
clips; the gate changes none of them. The shipped thresholds were frozen from the dev search and then
tightened so the native test stayed at exactly the hand-rule result.

The aggressive short bar (short bucket `maxTarget=0.15, minOther=0.30, margin=0.40`) is the point that
catches the most deliberate short tone swaps, and it still fails the native target: it rejects two
native test clips and six correct gTTS lines. The shipped operating point is the conservative gate
`maxTarget=0.02, minOther=0.98` for both length buckets. It preserves native acceptance and catches
8/23 gTTS wrong tones (up from 4/23) but remains far from the error-detection targets.

Human-voice probe results with the shipped gate are in the next table; the hand-rule columns are the
ToneBalance measurements on the same 444 probes (34/225 test attempts failed, 21/225 target tones
confidently wrong).

| Shipped gate, test probes | Attempt failures | Target tone confidently wrong | Uncertain |
| --- | --- | --- | --- |
| 1–4 syllables | 8/23 (34.8%) | 5/23 (21.7%) | 2/23 (8.7%) |
| 5–6 syllables | 20/92 (21.7%) | 9/92 (9.8%) | 11/92 (12.0%) |
| 7–8 syllables | 13/110 (11.8%) | 5/110 (4.5%) | 14/110 (12.7%) |
| **all** | **41/225 (18.2%)** | **19/225 (8.4%)** | **27/225 (12.0%)** |

The copy-resynthesis control (WORLD, original F0, same voice and timing) flags the target tone in
**6/444 copies (1.4%)** — 3/219 dev and 3/225 test. Attempt failures are 56/444 (12.6%) and are mostly
sounds/other-syllable effects, not the target tone. The target-tone rate is low but not zero: the 40 ms
YIN track on resynthesised audio is not identical to the original, which is exactly the artefact the
control is meant to expose.

The attempted targets are therefore **not met**. The honest trade-off is measurable: at the only
operating point that keeps native acceptance at 93/109, the model catches 8/23 gTTS wrong tones and does
not come close to the 70% human-probe target; at the point that catches 12/23 gTTS tones and more
probes, native acceptance falls below 85% and correct gTTS lines are rejected. The causes are the
features and the probe construction, not a threshold:

- the 40 ms YIN window smooths the short tone-3 dip and often loses its final rise; a WORLD "tone 3"
  probe in a 0.10–0.18 s window is frequently realised as a shallow fall, which is acoustically closer
  to a tone 4/2 and is classified as such;
- a reduced native fourth tone and a shallow first tone share the same z-contour, so a gate strict
  enough to catch swaps rejects native syllables;
- the model was trained on clean AISHELL-3 read speech; on the human benchmark (Tatoeba conversational
  recordings and held-out AISHELL speakers) its judged-syllable accuracy is only 64% (dev) / 69% (test),
  versus 66% on its own speaker-disjoint natural test.

The hand rules remain the operating point. The model asset is shipped in gate mode because it can only
reject an old-rule pass, never rescue an old-rule fail, and its asset is small; if the asset is missing
or malformed, the hand rules run exactly as before. A future model needs a finer pitch representation
(the 40 ms window is the bottleneck) or target-domain training speech, which this benchmark's speaker
split forbids.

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

### After (native-first operating point)

| Voice set | Correct passed | Wrong tones caught | Wrong segments caught | Couldn't judge |
| --- | --- | --- | --- | --- |
| gTTS | 29/30 (96.7%) | 8/23 (34.8%) | 6/11 (54.5%) | 0/30 (0.0%) |
| macOS leave-one-voice-out | 15/30 (50.0%) | 17/23 (73.9%) | 8/11 (72.7%) | 1/30 (3.3%) |
| macOS 0.8× | 15/30 (50.0%) | 16/23 (69.6%) | 8/11 (72.7%) | 2/30 (6.7%) |
| macOS 1.2× | 7/30 (23.3%) | 17/23 (73.9%) | 8/11 (72.7%) | 2/30 (6.7%) |

Only the gTTS row was re-run after the learned gate; the three macOS rows are from the previous scorer
generation and are kept for the speaker/rate comparison, not as current acceptance numbers. The gTTS
row still misses the wrong-tone and wrong-segment targets: the operating point was chosen to stop
rejecting native speakers (see “Human speech validation” below), and the old strict tone
rules that caught 20/23 were exactly the rules that failed connected native speech. The macOS rows do
not meet the correct-pass or tone targets. The cause is upstream of the pitch scorer: whisper mishears
several of the non-Tingting macOS TTS voices before any scoring happens. Reproducible on this machine:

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

The 1.2× rate is the worst because whisper degrades on fast synthetic speech; the app tells the learner
when the recogniser is unsure (confidence notes and uncertain-syllable counts).

The macOS LOO and rate rows were measured with an earlier, stricter tone scorer. They are not re-run
against the native-first operating point because the conclusion would not change: whisper mishears
those synthetic voices before tone scoring. Re-run `speech-heldout.ts` to reproduce the current row.

### Limits of this benchmark

- **The gTTS row was also the set used to iterate the tone thresholds.** It is an acceptance target, not
  an unbiased estimate. The human set is larger and speaker-split, but its test split was also inspected
  while choosing the native-first operating point, so it is not a pristine holdout either. Both error
  catches are below target; see “Human speech validation”.
- These are TTS voices, not human learners. They still cover the failure that mattered: a speaker the
  references never heard. Human noise, names, code-switching and non-native vowels will produce honest
  but sometimes harsh ASR errors.
- The macOS rate variants are the same six synthetic voices at a different speed, not six new people.
- The phoneme model is a **broad** IPA inventory (33 phones). It distinguishes sh/s, zh/z, x/ɕ, final
  nasals and the main vowels, but it has no aspiration contrast (b/p, d/t, g/k) and no tone labels. Tone
  is the pitch path.
- The tone targets are citation/sandhi shapes; real intonation can override them. The scorer accepts the
  connected-speech variants it knows and marks pitchless syllables uncertain rather than pretending to
  know.
- The wrong-tone target is the hardest one. On gTTS, `guo2` (国 tone 2 vs 郭 tone 1), `gui` (贵 tone 4 vs 鬼 tone 3) and `hao`
  (好 tone 3 vs 号 tone 4) remain missed: the wrong contours are a shallow dip, a low fall and a low
  rise that are within the accepted intonation variants. A learner with those specific substitutions is told the
  tones were uncertain, not that they were clear.

## Human speech validation

TTS proved too easy and too unlike connected speech. The permanent human set is
`scripts/speech-human.ts` with the committed `scripts/speech-human-manifest.json`; audio is downloaded
into the OS temp directory and never committed. It contains **229 clips from 20 native speakers**:

- 70 Tatoeba cmn recordings with audio from four volunteers (20 per speaker maximum). Their sentence
  text is CC BY 2.0 FR. 30 Tatoeba audio files declare CC BY-NC 4.0; 40 declare no licence, so those
  files are cached only for this local measurement and are **not redistributed**.
- 159 AISHELL-3 recordings from 16 speakers, Apache-2.0. AISHELL-3 supplies a pinyin transcription,
  which is used as the target reading; Tatoeba uses the CC-CEDICT reading.
- Sentences are 2–8 Han characters. AISHELL candidates are restricted to sentences whose words are
  covered by the HSK 1–4 word list, so the set is read conversational speech rather than names,
  addresses and number strings.

**Speakers are split, not clips.** 120 dev clips from 10 speakers and 109 test clips from 10 different
speakers; no speaker appears in both. The test split is the report. Thresholds were developed while
watching both splits (the dev split alone was too small to represent the speaker variance), so the
85.3% test figure is the operating point's measured value, not a pristine untouched holdout. Treat it
as an estimate with a speaker-mix caveat. `MANDARIN_HUMAN_E2E=1 npx tsx --test
tests/speech-human.test.ts` asserts the test split.

All clips are correct native speech, so every “fail” is a false reject. “Couldn't judge” is an
utterance with at least one pitchless syllable.

### After (current operating point)

| Split | Clips | Speakers | Correct pass | Tones pass | Sounds pass | Couldn't judge |
| --- | --- | --- | --- | --- | --- | --- |
| dev | 120 | 10 | 102 (85.0%) | 114 (95.0%) | 110 (91.7%) | 32 (26.7%) |
| **test** | 109 | 10 | **93 (85.3%)** | 102 (93.6%) | 100 (91.7%) | **19 (17.4%)** |
| all | 229 | 20 | 195 (85.2%) | 216 (94.3%) | 210 (91.7%) | 51 (22.3%) |

The test split is unchanged from the ToneHuman point (93/109, 17.4% uncertain); the dev split rose
from 80.8% to 85.0%. The pitch-feature fixes (near-octave-only folding, 20% rather than 35% end trim)
therefore improved the harder speakers without moving the test headline. The test split meets the
native acceptance targets, with little margin.

### Before (ToneHuman's native-first point, this work's starting point)

| Split | Clips | Correct pass | Tones pass | Sounds pass | Couldn't judge |
| --- | --- | --- | --- | --- | --- |
| dev | 120 | 97 (80.8%) | 107 (89.2%) | 110 (91.7%) | 32 (26.7%) |
| **test** | **109** | **93 (85.3%)** | **102 (93.6%)** | **100 (91.7%)** | **19 (17.4%)** |
| all | 229 | 190 (83.0%) | 209 (91.3%) | 210 (91.7%) | 51 (22.3%) |

### Before (original acoustic-DTW scorer, for context)

| Split | Clips | Correct pass | Tones pass | Sounds pass | Couldn't judge |
| --- | --- | --- | --- | --- | --- |
| dev | 120 | 37 (30.8%) | 40 (33.3%) | 111 (92.5%) | 80 (66.7%) |
| **test** | **109** | **29 (26.6%)** | **29 (26.6%)** | **99 (90.8%)** | **66 (60.6%)** |
| all | 229 | 66 (28.8%) | 69 (30.1%) | 210 (91.7%) | 146 (63.8%) |

## Human-voice error probes

The native set contains only **correct** speech, so it can measure false rejects but not error
detection. The gTTS minimal pairs are on a different voice domain. This work adds
`scripts/speech-probes.ts` and `scripts/speech-probe-world.py`: for each human clip, one syllable is
re-synthesised in the same voice with a deliberately wrong tone. The rest of the recording, its
duration and its intensity are kept.

- **Syllable choice** uses the phoneme CTC alignment window. Only citation tones 1–4 whose surface tone
  equals the citation tone are eligible; a sandhi form is skipped because both the surface and citation
  readings are accepted by the scorer, so it would not be an error.
- **Contour** is the citation shape of another tone, scaled to the speaker's own 10th–90th percentile
  pitch range. Tone 1 is high level, tone 2 mid-to-high rising, tone 3 low dip with a final rise,
  tone 4 high-to-low fall, and the "flat" probe is a level mid contour regardless of the target.
- **Joins** are a 10 ms raised-cosine blend into the original F0; the edit window is widened by 20 ms
  so the checker's vowel window sits inside the edited region. WORLD keeps the spectral envelope and
  aperiodicity, so the voice and the segments are the speaker's.
- **Coverage.** Dev: 219 probes (2→3 42, 3→2 26, 1→4 58, 4→1 24, flat 69). Test: 225 probes
  (52, 21, 51, 27, 74). The dev/test split is the speaker split from the human manifest; no speaker is
  in both. The probe plan is committed as `scripts/speech-probe-manifest.json`; audio stays in the
  temp directory.
- **Sound errors.** Human segment splicing was not built: moving a syllable from another clip needs a
  tone-preserving time-warp and the result was not reliably a single segment substitution. The TTS
  segment pairs from `speech-heldout.ts` remain the segment probe set and are labelled as such.

`npx tsx scripts/speech-probes.ts --split dev --json .cache/speech-probes/dev.json` plans, synthesises
and scores the set through the real `speech.check` handler. The tables below are measured with the
cached per-clip whisper, phoneme and pitch evidence so the operating point can be re-scored without
re-running the models.

**Sanity check.** The WORLD F0 of the edited syllable was checked against the requested contour (tone 1
flat high, tone 2 rising, tone 3 dipping, tone 4 falling, flat level mid); it follows the target in the
edit window. The edit is also a tone error and not a word change in most probes: whisper transcribes the
original hanzi in **340/444 (76.6%)** probes. In the other 104 the recogniser hears a different word,
usually a near-homophone; those are sounds errors as well as tone probes and are counted as attempt
failures. The app's 40 ms YIN track follows the edited F0 at the target syllable but smooths part of a
short low dip, which is exactly the failure mode the probe set exposes.

### Tone-swap catch per kind

| Kind | Dev n | Dev attempt fails | Dev tone verdict fails | Test n | Test attempt fails | Test tone verdict fails |
| --- | --- | --- | --- | --- | --- | --- |
| 2→3 | 42 | 7 (16.7%) | 2 (4.8%) | 52 | 3 (5.8%) | 1 (1.9%) |
| 3→2 | 26 | 7 (26.9%) | 1 (3.8%) | 21 | 2 (9.5%) | 0 (0.0%) |
| 1→4 | 58 | 17 (29.3%) | 7 (12.1%) | 51 | 7 (13.7%) | 3 (5.9%) |
| 4→1 | 24 | 2 (8.3%) | 1 (4.2%) | 27 | 5 (18.5%) | 3 (11.1%) |
| flat | 69 | 18 (26.1%) | 13 (18.8%) | 74 | 17 (23.0%) | 14 (18.9%) |
| **all** | **219** | **51 (23.3%)** | **24 (11.0%)** | **225** | **34 (15.1%)** | **21 (9.3%)** |

"Attempt fails" is the learner-visible result: the whole attempt does not pass, for a tone, sound or
score reason. "Tone verdict fails" is the stricter count: the target syllable's tone was confidently
wrong (an uncertain syllable is not counted). The target syllable alone is confidently wrong in 10/219
dev (4.6%) and 15/225 test (6.7%); the rest of the attempt failures come from the recogniser hearing a
different character or word after the synthesis, which also fails the learner's attempt.

Before this work, the same probe set scored with the ToneHuman scorer caught 49/219 dev (22.4%) and
38/225 test (16.9%) attempts. The pitch-feature fixes raised native dev pass from 80.8% to 85.0% and
test pass stayed at 85.3%, at the cost of 1.8 test catch points. That is the honest trade: the same
features that let a reduced native tone pass also let a deliberately wrong tone pass. The target was
not reachable by tuning the bar alone; see “Targets and the honest trade-off”.

### The length and position curve

Short targets are drills, the Sounds tab, and Say-it on cards; long targets are connected sentences.
The checker uses a lower evidence bar on 1–4 syllables and a little extra slack on the phrase-final
syllable. The table shows the measured trade-off on the same native speakers and the same probe set.

| Length | Native test pass | Dev probes | Dev attempt fails | Dev tone fails | Test probes | Test attempt fails | Test tone fails |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1–4 | 8/9 (88.9%) | 21 | 7 (33.3%) | 4 (19.0%) | 23 | 6 (26.1%) | 4 (17.4%) |
| 5–6 | 37/43 (86.0%) | 88 | 13 (14.8%) | 6 (6.8%) | 92 | 20 (21.7%) | 13 (14.1%) |
| 7–8 | 48/57 (84.2%) | 110 | 31 (28.2%) | 14 (12.7%) | 110 | 8 (7.3%) | 4 (3.6%) |
| all | 93/109 (85.3%) | 219 | 51 (23.3%) | 24 (11.0%) | 225 | 34 (15.1%) | 21 (9.3%) |

The two curves do not meet: short targets are the easiest natives and the probe catch is still 26%,
while 7–8-syllable natives already fall to 84.2% and their probe catch is the worst (7.3%). A threshold
that catches more long swaps fails more long natives; that is the trade-off the current point refuses.

The short rule does not meet the 85% short-target target. The test short set is 23 probes; the flat
swaps are the ones caught reliably, while a 2→3 or 3→2 swap in a short drill often lands inside the
same feature region as a reduced native tone 2 or 3.

### Operating point

- **Base contradiction bar 0.35**, plus 0.035 per syllable beyond four (capped at +0.24), plus 0.03 on
  the phrase-final syllable. A contradiction below the bar is a pass, not an uncertainty.
- **Short targets (1–4 syllables) add four strict contradictions**: a first tone that falls
  (`rise < −0.8`), a second tone with a deep late dip (`dip < −0.9` and `curvature > 0.8`), a third
  tone that rises from the start (`rise > 0.4` and `minIndex < 0.3`), and a fourth tone that rises
  (`rise > 0.5`). They are validated on dev; the test short set does not follow them as well as dev.
- **Weak windows are not failed**, except a first tone whose contradiction reaches the maximum
  confidence. A weak window is one with under 70 ms of voiced pitch, under 22% voicing, or a likely
  neighbouring-tone contamination. This is the main reason the catch rate is low: many swapped
  syllables are short, creaky, or sit beside a louder vowel.
- **The aligned window decides; the ±35 ms offsets only rescue a window with no usable pitch.** Before
  this work the offsets could turn a clear contradiction into a pass, which was the single largest
  false-pass source.
- **Soft hint on a pass.** Each syllable result can carry `tone.hint`, the tone the contour leaned
  toward. The Say-it widget renders `sounded closer to tone N` under the Chao line. It never changes
  `tonesPass`. The hint is only emitted when the syllable passes and a mild version of a contradiction
  is present (for example a first tone with a shallow fall leans towards tone 4).
- **Learned gate.** When `src/speech/tone-model.json` loads, a syllable that passes the hand rules is
  also sent to the 61-input MLP. The gate fails it only when `P(target) ≤ 0.02`, `P(best other) ≥ 0.98`
  and the margin is at least 0; it can never rescue a hand-rule fail. The gate was calibrated on dev and
  must keep the native dev/test results before it is considered; the current asset has almost no effect
  on native speech and adds seven test-probe attempt failures. If the asset is absent or invalid, the
  hand rules run alone.

### Targets and the honest trade-off

| Target | Hand rules (before) | Learned gate (shipped) | Met? |
| --- | --- | --- | --- |
| Native correct pass ≥ 85% (human test) | 93/109 = 85.3% | 93/109 = 85.3% | yes |
| Native “couldn't judge” ≤ 20% (human test) | 17.4% | 17.4% | yes |
| Human-voice tone swaps caught ≥ 70% overall (test) | 34/225 = 15.1% attempt; 21/225 = 9.3% tone | 41/225 = 18.2% attempt; 19/225 = 8.4% tone | **no** |
| Human-voice tone swaps caught ≥ 80% on 1–4 syllables (test) | 6/23 = 26.1% attempt; 4/23 = 17.4% tone | 8/23 = 34.8% attempt; 5/23 = 21.7% tone | **no** |
| gTTS wrong tones caught ≥ 60% | 4/23 = 17.4% | 8/23 = 34.8% | **no** |
| Wrong segments caught ≥ 70% | 6/11 = 54.5% (TTS probe set) | 6/11 = 54.5% | **no** |

The targets conflict on this data, and the human probes show why with the same speakers and the same
features: **a wrong citation tone in connected speech is often inside the native distribution of the
right tone**. On the dev split, a hand-rule set tuned to keep native clip pass ≥ 85% can catch at most
37/219 probes (16.9%) with the current pitch/feature pipeline. Raising the catch means failing native
syllables with the same shapes: shallow falling first tones, flat reduced fourth tones, and low tone-2/3
realisations. The learned model does not escape this: its natural held-out accuracy is 66.0%, and a
primary decision rejects 36 native test clips; a gate strict enough to preserve the 93/109 native
result catches only 41/225 test probe attempts. An aggressive short gate catches 12/23 gTTS wrong tones
but fails two native test clips and six correct gTTS lines. The release therefore keeps the native pass
target and reports the error targets as unmet. The limitation is in the **features**, not only the
threshold: the per-syllable summary comes from a 40 ms YIN track, and the probe's short tone-3 dip and
final rise are often smoothed away. The model also has a speaker-domain gap: 64–69% judged-syllable
accuracy on the human benchmark versus 66% on its own held-out AISHELL speakers.

The false pass that motivated this work (会塌的 heard as 会他的) no longer passes: the characters differ,
their readings are perfect homophones, and the phoneme margin is below 0.12 nats/frame, so sounds fail.
If the margin had been clearly positive, the pair is acoustically indistinguishable and would still
pass; the checker cannot know which homophone the speaker meant.

**What has been validated:** native read and connected speech from 20 adult speakers (Tatoeba and
AISHELL-3), the same 20 speakers with one syllable deliberately re-synthesised to another citation tone,
TTS voices from three engines/rates on minimal pairs, and unit-level tone/alignment cases.

**What has not been validated:** non-native learner speech (no L2 recordings at all), spontaneous
conversation or overlapping speech, children and elderly voices, strong dialect, shouting/whispering,
and noisy rooms. The human clips are read sentences, not free speech; the error probes are synthesised
from those sentences, not recordings of learners. The tone-swap and short-target targets are not met;
do not quote the 85.3% native pass rate as an error-detection result.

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
| **After, native-first operating point (current)** | **5/23 (21.7%)** | **5/11 (45.5%)** | **21/30 (70.0%, in-sample)** |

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

The learned tone model is **shipped**, not downloaded: `src/speech/tone-model.json` (138,376 bytes) is
copied to `dist/assets/tone-model.json` by `scripts/build.mjs`. It contains weights, standardisation
values and gate thresholds only; no corpus audio or transcript. Training data provenance and the
Apache-2.0 AISHELL-3 licence are recorded in `THIRD-PARTY.md`.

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
# native human set; audio is downloaded once into /tmp, never committed
npx tsx scripts/speech-human.ts --split test
# the same set through the opt-in test
MANDARIN_HUMAN_E2E=1 npx tsx --test tests/speech-human.test.ts

# human-voice tone probes: plan (small manifest), synthesise and score
npx tsx scripts/speech-probes.ts --split dev --json .cache/speech-probes/dev.json
# re-use the committed plan; MANDARIN_PROBE_PYTHON can point at a prepared pyworld venv
MANDARIN_PROBE_PYTHON=/path/to/venv/bin/python npx tsx scripts/speech-probes.ts \
  --plan scripts/speech-probe-manifest.json --json .cache/speech-probes/all.json
# F0-preserving WORLD copy control (must not flag the target tone)
npx tsx scripts/speech-probes.ts --copy-control --plan scripts/speech-probe-manifest.json \
  --json .cache/speech-probes/copies.json

# learned tone model: extract AISHELL-3 features, train, calibrate/report, then rebuild the asset
npx tsx scripts/tone-model-data.ts --speakers 84 --per-speaker 70 --out /tmp/mandarin-tone-model
uv run --with numpy --with scikit-learn --with scipy python scripts/train-tone-model.py \
  --data /tmp/mandarin-tone-model --out /tmp/tone-model-base.json
npx tsx scripts/tone-model-calibrate.ts --weights /tmp/tone-model-base.json \
  --gate --conservative --out src/speech/tone-model.json
```

The probe script calls WORLD through `uv run --with pyworld --with numpy --with scipy --with
'setuptools<81' python`; `MANDARIN_PROBE_PYTHON` skips the download. AISHELL-3 audio is not
redistributed: place those clips in `MANDARIN_HUMAN_CACHE` (the default is the OS temp directory).

The default suite covers splitting/sandhi/erhua, the Journey lexicon layers, safe t2s, character
identity, the tone gate and uncertainty, acoustic segmentation/DTW, the phoneme IPA map, CTC forward
score and forced alignment, phone-model download verification, shadow scoring, the whisper GOP proxy,
the whisper-server JSON parser, and `speech.check`'s result shape with a fake whisper process. The
opt-in tests run the full TTS and human sets and assert their acceptance rates.

## Limits

- **Speaker dependence is reduced, not eliminated.** The ASR/segment verdict still depends on whisper's
  acoustic model; the phoneme model and the z-scored pitch remove the model-voice distance that caused
  the 0/30 failure. A speaker far outside either model's training distribution can still be misheard.
- **Tone scoring needs voicing.** A whisper or a very quiet take has no contour, `tonesScored` is false,
  and the attempt cannot pass. A single pitchless syllable inside a longer phrase is “couldn't judge”
  and does not block the attempt. A short, weak or ambiguous contour is `uncertain`, not a confident fail.
- **Intonation is not lexical tone.** A question-final second tone, a level tone at the end of a phrase,
  and a half-third are accepted as uncertain. The trade-off is that a wrong tone realised with the same
  intonation can also be missed (the held-out table shows which).
- **The phoneme inventory is broad.** Aspiration (b/p, d/t, g/k) and tone are not in its 33 labels; those
  contrasts rely on ASR and pitch.
- A recording is limited to 15 s. Names, code-switching and heavy noise produce ASR errors that the
  scorer reports honestly.
- The thresholds are calibrated on native read speech and the synthetic human-voice probes, not on
  real learners. Re-measure on L2 recordings before claiming a learner pass or error-detection rate.
- `whisper-cli` is a system dependency; the plugin cannot install it. The phoneme model is optional: the
  old multi-voice DTW remains the fallback when it is not downloaded.
