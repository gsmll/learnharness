#!/usr/bin/env python3
"""Train the Mandarin tone classifier and export a JSON asset for the TypeScript backend.

    uv run --with numpy --with scikit-learn --with scipy python scripts/train-tone-model.py \
      --data /tmp/mandarin-tone-model --out /tmp/tone-model-base.json

Rows come from `scripts/tone-model-data.ts`: natural AISHELL-3 syllables, one fixed 61-value vector per
syllable, speaker-disjoint train/val/test. The probe recordings are never read here.

The network is a two-hidden-layer MLP (ReLU, softmax), standardised with the training mean/spread. The
decision thresholds are calibrated afterwards in TypeScript on the human dev split and dev probes.
"""
import argparse
import glob
import json
import os
import sys

import numpy as np
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler


def load_rows(directory):
    files = sorted(glob.glob(os.path.join(directory, "features-*.jsonl")))
    if not files:
        raise SystemExit(f"no features-*.jsonl under {directory}")
    rows = []
    for path in files:
        with open(path, encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if not line:
                    continue
                try:
                    rows.append(json.loads(line))
                except json.JSONDecodeError:
                    # A shard may be killed mid-append; its last line is not a complete row.
                    continue
    return rows


def softmax(logits):
    shifted = logits - logits.max(axis=1, keepdims=True)
    exponents = np.exp(shifted)
    return exponents / exponents.sum(axis=1, keepdims=True)


def fit_temperature(logits, labels):
    """Grid-search one temperature that minimises validation NLL. The MLP's softmax is often
    over-confident; temperature scaling keeps the decision thresholds interpretable."""
    best, best_nll = 1.0, float("inf")
    for temperature in np.linspace(0.4, 4.0, 181):
        probabilities = softmax(logits / temperature)
        nll = -np.log(np.clip(probabilities[np.arange(len(labels)), labels], 1e-12, 1.0)).mean()
        if nll < best_nll:
            best, best_nll = float(temperature), float(nll)
    return best, best_nll


def json_matrix(matrix):
    return [[float(value) for value in row] for row in matrix]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--hidden", default="64,32", help="comma-separated hidden widths")
    parser.add_argument("--alpha", type=float, default=1e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--balance", action="store_true", help="oversample rare tones in the training split")
    parser.add_argument("--drop-context", action="store_true", help="train without the 12 previous/next-tone slots")
    parser.add_argument("--context-dropout", type=float, default=0.0, help="shuffle the context slots for this fraction of training rows")
    parser.add_argument("--swap-augment", type=float, default=0.0, help="add tone-swapped natural-contour copies for this fraction of training rows")
    args = parser.parse_args()

    rows = load_rows(args.data)
    if not rows:
        raise SystemExit("no rows")
    width = len(rows[0]["features"])
    if any(len(row["features"]) != width for row in rows):
        raise SystemExit("inconsistent feature widths")
    speakers = {split: sorted({row["speaker"] for row in rows if row["set"] == split}) for split in ("train", "val", "test")}
    for split in ("train", "val", "test"):
        if not speakers[split]:
            raise SystemExit(f"no rows for split {split}")

    X = np.asarray([row["features"] for row in rows], dtype=np.float64)
    y = np.asarray([int(row["surface"]) - 1 for row in rows], dtype=np.int64)
    split = np.asarray([row["set"] for row in rows])
    train, val, test = split == "train", split == "val", split == "test"
    if args.drop_context:
        # Slots 40–51 are the six previous-tone and six next-tone indicators; zero them so the model
        # can only use the syllable's own pitch/energy and the position/neighbour summaries.
        X[:, 40:52] = 0

    scaler = StandardScaler().fit(X[train])
    Xs = scaler.transform(X)
    X_train, y_train = Xs[train], y[train]
    if args.context_dropout > 0:
        rng = np.random.default_rng(args.seed + 1)
        mask = rng.random(len(X_train)) < args.context_dropout
        X_train = X_train.copy()
        donors = rng.integers(0, len(X_train), size=int(mask.sum()))
        X_train[np.flatnonzero(mask)[:, None], np.arange(40, 52)[None, :]] = X_train[donors[:, None], np.arange(40, 52)[None, :]]
    if args.swap_augment > 0:
        # Verification-style augmentation: keep the recipient's context, duration, voicing and energy,
        # but replace the contour blocks with a *natural* syllable of another tone. This teaches the
        # classifier to use the observed pitch shape rather than the neighbouring-tone prior. The donor
        # is never a probe recording.
        rng = np.random.default_rng(args.seed + 2)
        count = int(len(X_train) * args.swap_augment)
        recipients = rng.integers(0, len(X_train), size=count)
        donors = rng.integers(0, len(X_train), size=count)
        keep = y_train[donors] != y_train[recipients]
        recipients, donors = recipients[keep], donors[keep]
        extra = X_train[recipients].copy()
        extra[:, 0:33] = X_train[donors, 0:33]
        X_train = np.concatenate([X_train, extra])
        y_train = np.concatenate([y_train, y_train[donors]])
    if args.balance:
        counts = np.bincount(y_train, minlength=5)
        target = counts.max()
        indices = []
        rng = np.random.default_rng(args.seed)
        for label in range(5):
            own = np.flatnonzero(y_train == label)
            if not len(own):
                continue
            if len(own) < target:
                own = rng.choice(own, size=target, replace=True)
            indices.append(own)
        selected = np.concatenate(indices)
        X_train, y_train = X_train[selected], y_train[selected]

    hidden = tuple(int(part) for part in args.hidden.split(",") if part)
    model = MLPClassifier(
        hidden_layer_sizes=hidden,
        activation="relu",
        solver="adam",
        alpha=args.alpha,
        batch_size=256,
        learning_rate_init=1e-3,
        max_iter=400,
        early_stopping=True,
        n_iter_no_change=25,
        validation_fraction=0.12,
        random_state=args.seed,
        verbose=False,
    )
    model.fit(X_train, y_train)

    def report(name, mask):
        predictions = model.predict(Xs[mask])
        probabilities = model.predict_proba(Xs[mask])
        logits = np.log(np.clip(probabilities, 1e-12, 1.0))
        temperature, nll = fit_temperature(logits, y[mask])
        accuracy = accuracy_score(y[mask], predictions)
        macro = f1_score(y[mask], predictions, average="macro", labels=list(range(5)), zero_division=0)
        matrix = confusion_matrix(y[mask], predictions, labels=list(range(5)))
        print(f"\n{name}: n={int(mask.sum())} speakers={len(speakers[name])} accuracy={accuracy:.4f} macro-F1={macro:.4f} temperature={temperature:.2f} NLL={nll:.4f}")
        print(classification_report(y[mask], predictions, labels=list(range(5)), target_names=[str(i + 1) for i in range(5)], zero_division=0))
        print("confusion (rows true 1–5, cols predicted 1–5):")
        print(matrix)
        return {
            "n": int(mask.sum()), "speakers": len(speakers[name]), "accuracy": float(accuracy),
            "macroF1": float(macro), "temperature": temperature, "nll": nll,
            "confusion": matrix.astype(int).tolist(),
        }

    metrics = {name: report(name, mask) for name, mask in (("train", train), ("val", val), ("test", test))}
    temperature = metrics["val"]["temperature"]

    layers = []
    for index, (coefficients, intercept) in enumerate(zip(model.coefs_, model.intercepts_)):
        # sklearn stores [in][out]; the TypeScript forward pass wants [out][in].
        weights = coefficients.T
        activation = "softmax" if index == len(model.coefs_) - 1 else "relu"
        layers.append({
            "weights": json_matrix(weights),
            "bias": [float(value) for value in intercept],
            "activation": activation,
        })

    asset = {
        "version": 1,
        "featureVersion": 1,
        "labels": [1, 2, 3, 4, 5],
        "mean": [float(value) for value in scaler.mean_],
        "scale": [float(value) for value in scaler.scale_],
        "layers": layers,
        "temperature": temperature,
        "ignoreRanges": [[40, 52]] if args.drop_context else [],
        # Placeholder; scripts/tone-model-calibrate.ts replaces these after the dev search.
        "decision": {
            "short": {"maxTarget": 0.4, "minBestOther": 0.5, "minMargin": 0.15},
            "long": {"maxTarget": 0.35, "minBestOther": 0.45, "minMargin": 0.1},
        },
        "metrics": {
            "training": {"rows": int(len(rows)), "features": width, "hidden": list(hidden), "seed": args.seed, "balanced": args.balance},
            "splits": metrics,
            "classes": {str(index + 1): int(count) for index, count in enumerate(np.bincount(y, minlength=5))},
        },
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as handle:
        json.dump(asset, handle, separators=(",", ":"))
    size = os.path.getsize(args.out)
    print(f"\nwrote {args.out} ({size} bytes, {size / 1024:.1f} KiB)")
    print(f"val accuracy {metrics['val']['accuracy']:.4f}; test accuracy {metrics['test']['accuracy']:.4f}")


if __name__ == "__main__":
    sys.exit(main())
