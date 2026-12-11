"""Portable raw-video phrase rule. Set GUITAR_ENGINE to the directory containing fingerings.py."""
import argparse
from bisect import bisect_left, bisect_right
from collections import defaultdict
from itertools import groupby
import json
import os
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_matrix

sys.path.insert(0, os.environ.get("GUITAR_ENGINE", str(Path.home() / "Cortana/tab-session/runner/engine")))
from fingerings import shapes


def video_costs(events, positions, capo, frets):
    by_id = {p["id"]: p for p in positions}
    good = np.array([e["id"] in by_id and by_id[e["id"]]["choice"] != "unclear" for e in events])
    times = np.array([e["time"] for e in events])
    bins = "ABCDEFGH"
    mass = np.array([[by_id[e["id"]]["probabilities"][b] for b in bins]
                     if usable else [1 / 8] * 8 for e, usable in zip(events, good)])
    mass = mass ** 1.5
    mass /= mass.sum(axis=1, keepdims=True)
    # The target for each three-fret bin is its upper wire, tuned on development.
    targets = np.arange(8) * 3 + 3
    physical_frets = np.arange(frets + 1) + capo
    distance = np.clip(abs(targets[:, None] - physical_frets[None, :]) - 1, 0, 8)
    costs = []
    for i, t in enumerate(times):
        w = np.maximum(0, 1 - abs(times - t) / 1.001) * good
        costs.append((w @ mass / w.sum()) @ distance if w.sum() else np.zeros(frets + 1))
    return np.array(costs), good


def audio_margins(events, options, frets):
    # A latent hand center explains neighboring pitches. Holding a lone high
    # alternative costs extra if neighboring pitches need a different position.
    centers = np.arange(1, frets + 1)
    transition = abs(centers[:, None] - centers[None, :])
    emission = np.zeros((len(events), frets))
    local = []
    for i, (event, opts) in enumerate(zip(events, options, strict=True)):
        row = []
        for note, pairs in zip(event["notes"], opts, strict=True):
            base = note["string"], note["fret"]
            costs = []
            for p in pairs:
                f = p[1]
                distance = np.maximum(abs(centers - f) - 1.5, 0) if f else np.ones(frets) * 1.25
                costs.append(.65 * distance + .15 * (p != base) + .4 * (p != base and not base[1])
                             + .04 * (f - base[1]))
            c = np.array(costs)
            row.append(c)
            emission[i] += .7 * c.min(axis=0)
        local.append(row)
    field = emission.copy()
    for order in (range(1, len(events)), range(len(events)-2, -1, -1)):
        prev = np.zeros(frets)
        for i in order:
            j = i - order.step
            dt = abs(events[i]["time"] - events[j]["time"])
            step = .6 * min(1, (.5 / max(.01, dt)) ** .5)
            prev = (prev[:, None] + emission[j, :, None] + step * transition).min(axis=0)
            prev -= prev.min()
            field[i] += prev
    margins = []
    for i, (event, opts, row) in enumerate(zip(events, options, local, strict=True)):
        for note, pairs, costs in zip(event["notes"], opts, row, strict=True):
            scores = (field[i] + costs - costs.min(axis=0)).min(axis=1)
            base = note["string"], note["fret"]
            margins.append(dict(zip(pairs, scores - scores[pairs.index(base)], strict=True)))
    return margins


def solve(events, tuning, frets, weights):
    grips, values, constraints = [], [], []
    intervals = defaultdict(list)
    k = 0
    for event in events:
        start = len(grips)
        for grip in shapes(event["notes"], tuning, frets):
            ix = len(grips)
            values.append(-sum(weights[k+j][p] for j, p in enumerate(grip)))
            grips.append(grip)
            for n, (s, _) in zip(event["notes"], grip, strict=True):
                intervals[s].append((n["start"], n["end"], ix))
        constraints.append(list(range(start, len(grips))))
        k += len(event["notes"])
    for group in intervals.values():
        active = []
        for t, notes in groupby(sorted(group), key=lambda n: n[0]):
            active = [n for n in active if n[1] > t + 1e-6]
            active.extend(notes)
            clique = {n[2] for n in active}
            if len(clique) > 1:
                constraints.append(sorted(clique))
    row, col = [], []
    for i, indices in enumerate(constraints):
        row.extend([i] * len(indices))
        col.extend(indices)
    matrix = coo_matrix((np.ones(len(row)), (row, col)), shape=(len(constraints), len(grips))).tocsr()
    lower = [1] * len(events) + [-np.inf] * (len(constraints) - len(events))
    answer = milp(np.array(values), integrality=np.ones(len(grips)), bounds=Bounds(0, 1),
                  constraints=LinearConstraint(matrix, lower, 1), options={"mip_rel_gap": 0})
    if not answer.success:
        raise ValueError(answer.message)
    return [grip for grip, x in zip(grips, answer.x, strict=True) if x > .5]


def predict(events, positions, tuning, capo=0, frets=22, *, audio=True, phrase=True, down=5):
    if not events:
        return []
    costs, good = video_costs(events, positions, capo, frets)
    options = [[[(s, n["pitch"]-pitch) for s, pitch in enumerate(tuning, 1)
                 if 0 <= n["pitch"]-pitch <= frets] for n in e["notes"]] for e in events]
    margins = audio_margins(events, options, frets)
    notes, gains = [], []
    for i, event in enumerate(events):
        cost = costs[i].copy()
        cost[0] = 2.25
        for n, pairs in zip(event["notes"], options[i], strict=True):
            base = n["string"], n["fret"]
            vals = {p: cost[base[1]] - cost[p[1]] - down * (p[0] < base[0]) - 2 * (not base[1])
                    for p in pairs if p != base}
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
        row = {base: 0.}
        for p, delta in vals.items():
            direction = int(p[0] > base[0])
            value = delta + phrase * neighbor[direction] - 2 - audio * margins[k][p]
            row[p] = value if good[i] and delta >= .25 else -10000.
        weights.append(row)
    return solve(events, tuning, frets, weights)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("score", "positions", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    score = json.loads(args.score.read_text())
    positions = json.loads(args.positions.read_text())
    events = score["events"]
    tuning = score.get("tuning", [64, 59, 55, 50, 45, 40])
    grips = predict(events, positions, tuning, score.get("capo", 0), score.get("frets", 22))
    for event, grip in zip(events, grips, strict=True):
        for n, (s, f) in zip(event["notes"], grip, strict=True):
            n.update(string=s, fret=f)
    args.output.write_text(json.dumps(score, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
