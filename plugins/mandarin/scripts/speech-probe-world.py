#!/usr/bin/env python3
"""Synthesise human-voice tone swaps with the WORLD vocoder.

Called by `scripts/speech-probes.ts`; not meant to be run by hand, though it takes a jobs file:

    uv run --with pyworld --with numpy --with scipy --with 'setuptools<81' \
      python scripts/speech-probe-world.py jobs.json

Each job replaces the F0 of one syllable with the citation shape of another tone, scaled to the
speaker's own 10th–90th percentile range. Spectral envelope and aperiodicity are unchanged, so the
voice, the phone segments, the duration and the loudness stay the speaker's. A 10 ms raised-cosine
edge joins the new contour to the old one; the edit window is widened by 20 ms so the checker's
vocalic window is inside the edited region rather than straddling the join.

A job with `"copy": true` runs the same WORLD analysis and synthesis with the original F0. That is the
copy-resynthesis control: it keeps the speaker's pitch exactly, so any flag is an artefact of the
vocoder, not a tone error.
"""
import json
import sys
import numpy as np
import pyworld as pw
from scipy.io import wavfile

# Citation shapes in Chao levels. Neutral/flat is a level mid contour, not tone 5.
SHAPES = {
    1: [5.0, 5.0],
    2: [3.0, 3.2, 4.1, 5.0],
    3: [2.8, 1.6, 1.4, 2.6],
    4: [5.0, 4.0, 2.2, 1.0],
    5: [3.0, 3.0, 3.0, 3.0],
}
EDGE_SECONDS = 0.010
WIDEN_SECONDS = 0.020


def analyse(path):
    sample_rate, raw = wavfile.read(path)
    samples = raw.astype(np.float64) / 32768.0
    f0, times = pw.harvest(samples, sample_rate, f0_floor=60, f0_ceil=600, frame_period=5.0)
    f0 = pw.stonemask(samples, f0, times, sample_rate)
    spectral = pw.cheaptrick(samples, f0, times, sample_rate)
    aperiodicity = pw.d4c(samples, f0, times, sample_rate)
    voiced = f0 > 0
    semitones = 12 * np.log2(f0[voiced] / 100.0)
    low, high = np.percentile(semitones, 10), np.percentile(semitones, 90)
    return samples, sample_rate, f0, times, spectral, aperiodicity, voiced, low, high


def synthesise(job, analysis):
    samples, sample_rate, f0, times, spectral, aperiodicity, voiced, low, high = analysis
    if job.get("copy"):
        # Control: run the same WORLD analysis/synthesis with the original F0. The timbre and timing
        # are resynthesised, so this flags any decision that depends on vocoder artefacts rather than
        # the pitch contour. No F0 samples are replaced.
        audio = pw.synthesize(f0, spectral, aperiodicity, sample_rate)
        peak = np.max(np.abs(audio))
        if peak > 0:
            audio *= min(1.0, 0.98 / peak)
        old_rms = np.sqrt(np.mean(samples ** 2))
        new_rms = np.sqrt(np.mean(audio ** 2))
        if new_rms > 0:
            audio *= old_rms / new_rms
        wavfile.write(job["out"], sample_rate, (np.clip(audio, -1, 1) * 32767).astype(np.int16))
        return True
    start = max(0.0, job["start"] - WIDEN_SECONDS)
    end = min(len(samples) / sample_rate, job["end"] + WIDEN_SECONDS)
    selected = np.where((times >= start) & (times <= end) & voiced)[0]
    if len(selected) < 3:
        return False
    progress = (selected - selected[0]) / max(1e-9, selected[-1] - selected[0])
    shape = np.array(SHAPES[int(job["producedTone"])], dtype=float)
    target = low + (high - low) * (np.interp(progress, np.linspace(0, 1, len(shape)), shape) - 1) / 4.0
    original = 12 * np.log2(f0[selected] / 100.0)
    # Keep a little of the speaker's micro-prosody instead of a machine-perfect line.
    residual = original - np.polyval(np.polyfit(progress, original, 1), progress)
    replacement = target + 0.12 * residual
    edge = max(1, int(EDGE_SECONDS / (times[1] - times[0])))
    weight = np.ones(len(selected))
    width = min(edge, len(selected) // 2)
    if width > 0:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, width))
        weight[:width] = ramp
        weight[-width:] = ramp[::-1]
    new_f0 = f0.copy()
    new_f0[selected] = 100.0 * 2 ** ((weight * replacement + (1 - weight) * original) / 12.0)
    audio = pw.synthesize(new_f0, spectral, aperiodicity, sample_rate)
    peak = np.max(np.abs(audio))
    if peak > 0:
        audio *= min(1.0, 0.98 / peak)
    old_rms = np.sqrt(np.mean(samples ** 2))
    new_rms = np.sqrt(np.mean(audio ** 2))
    if new_rms > 0:
        audio *= old_rms / new_rms
    wavfile.write(job["out"], sample_rate, (np.clip(audio, -1, 1) * 32767).astype(np.int16))
    return True


def main():
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    cache = {}
    written = 0
    for job in jobs:
        source = job["src"]
        if source not in cache:
            cache[source] = analyse(source)
        if synthesise(job, cache[source]):
            written += 1
        else:
            print(f"SKIP {job['id']}: fewer than three voiced frames in the window", file=sys.stderr)
        if written and written % 50 == 0:
            print(f"  synthesised {written}/{len(jobs)}", file=sys.stderr)
    print(f"wrote {written}/{len(jobs)} probes")


if __name__ == "__main__":
    main()
