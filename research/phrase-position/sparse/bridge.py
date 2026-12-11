"""Apply the published phrase weights within each shot and preserve global ringing strings."""

import os
import sys
from pathlib import Path

import numpy as np
from sampling import segments

REPO = Path(__file__).resolve().parents[3]
ENGINE = REPO / "runner/engine"
os.environ.setdefault("GUITAR_ENGINE", str(ENGINE))
sys.path[:0] = [str(REPO / "research/phrase-position"), str(ENGINE)]
from phrase_rule import audio_margins, solve, video_costs


def segment_weights(events, readings, tuning, capo, frets):
    costs, good = video_costs(events, readings, capo, frets)
    options = [
        [
            [
                (s, n["pitch"] - p)
                for s, p in enumerate(tuning, 1)
                if 0 <= n["pitch"] - p <= frets
            ]
            for n in e["notes"]
        ]
        for e in events
    ]
    margins = audio_margins(events, options, frets)
    notes, gains = [], []
    for i, event in enumerate(events):
        cost = costs[i].copy()
        cost[0] = 2.25
        for n, pairs in zip(event["notes"], options[i], strict=True):
            base = n["string"], n["fret"]
            vals = {
                p: cost[base[1]] - cost[p[1]] - 5 * (p[0] < base[0]) - 2 * (not base[1])
                for p in pairs
                if p != base
            }
            gains.append(vals)
            notes.append((i, n["start"], base))
    support = np.zeros((len(notes), 2))
    times = np.array([t for _, t, _ in notes])
    for k, ((i, t, base), vals) in enumerate(zip(notes, gains, strict=True)):
        if good[i]:
            for p, delta in vals.items():
                direction = int(p[0] > base[0])
                support[k, direction] = max(support[k, direction], delta)
    weights = []
    for k, ((i, t, base), vals) in enumerate(zip(notes, gains, strict=True)):
        w = np.maximum(0, 1 - abs(times - t) / 4.001)
        w[k] = 0
        neighbor = w @ support / max(1, w.sum())
        row = {base: 0.0}
        for p, delta in vals.items():
            direction = int(p[0] > base[0])
            value = delta + neighbor[direction] - 2 - margins[k][p]
            row[p] = value if good[i] and delta >= 0.25 else -10000.0
        weights.append(row)
    return weights


def apply(score, readings, cuts):
    ev = score["events"]
    tuning = score.get("tuning", [64, 59, 55, 50, 45, 40])
    frets = score.get("frets", 22)
    weights = []
    for group in segments(ev, cuts):
        weights.extend(
            segment_weights(group, readings, tuning, score.get("capo", 0), frets)
        )
    return solve(ev, tuning, frets, weights) if ev else []
