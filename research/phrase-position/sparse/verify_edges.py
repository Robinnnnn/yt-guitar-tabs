"""Small deterministic checks of the split, abstention, and note constraints."""

import itertools
from collections import defaultdict

from bridge import apply
from sampling import interpolate, schedule, segments


def event(i, t, p, s, f, end=None):
    return {
        "id": i,
        "time": t,
        "notes": [
            {
                "start": t,
                "end": end or t + 0.1,
                "pitch": p,
                "string": s,
                "fret": f,
                "velocity": 80,
            }
        ],
    }


def obs(e, choice):
    p = {k: float(k == choice) for k in "ABCDEFGH"}
    p["unclear"] = float(choice == "unclear")
    return {"id": e["id"], "time": e["time"], "choice": choice, "probabilities": p}


def main():
    ev = [event(i, t, 64, 1, 0) for i, t in enumerate([0, 0.25, 1, 1.25, 5, 5.25])]
    cuts = [0.70]
    assert [[x["id"] for x in group] for group in segments(ev, cuts)] == [
        [0, 1],
        [2, 3],
        [4, 5],
    ]
    assert [r["id"] for r in schedule(ev, cuts, 6)] == [0, 2, 4]
    only = interpolate(ev, cuts, [obs(ev[0], "H"), obs(ev[2], "unclear")], 6, "linear")
    assert [r["id"] for r in only] == [0, 1]
    rows = interpolate(
        ev, [], [obs(ev[0], "B"), obs(ev[2], "unclear"), obs(ev[4], "C")], 1, "linear"
    )
    assert all(r["id"] not in (2, 3) for r in rows)
    # A ringing open string crosses a cut. A fretted neighbor must leave the occupied string free.
    chord = [
        event(0, 0, 64, 1, 0, 2),
        event(1, 0.5, 68, 2, 9, 1.5),
        event(2, 2, 55, 3, 0),
    ]
    score = {
        "events": chord,
        "tuning": [64, 59, 55, 50, 45, 40],
        "frets": 22,
        "capo": 0,
    }
    baseline = apply(score, [], [0.3])
    assert [list(g) for g in baseline] == [[(1, 0)], [(2, 9)], [(3, 0)]]
    out = apply(score, [obs(e, "A") for e in chord], [0.3])
    occupied = defaultdict(list)
    for e, grip in zip(chord, out, strict=True):
        for n, (s, f) in zip(e["notes"], grip, strict=True):
            assert score["tuning"][s - 1] + f == n["pitch"]
            occupied[s].append((n["start"], n["end"]))
    for seq in occupied.values():
        assert all(a[1] <= b[0] + 1e-6 for a, b in itertools.pairwise(seq))
    print(
        "Passed cut, inactivity, abstention, open-string, physical pitch and cross-cut sustain checks."
    )


if __name__ == "__main__":
    main()
