"""Replay the released mapper with frozen options and one hand interval per attack."""
import argparse
from collections import defaultdict
from copy import deepcopy
import json
from pathlib import Path
import sys
from time import perf_counter
from unittest.mock import patch

ENGINE = Path(__file__).resolve().parents[2] / "runner" / "engine"
sys.path.insert(0, str(ENGINE))
import fingerings


def visual_cost(grip, band):
    if band is None:
        return 0.0
    low, high = band
    total = 0
    for _, fret in grip:
        if fret:
            distance = max(low - fret, fret - high, 0)
            total += min(distance, 4) if distance else -1
    return 0.48 * total / len(grip)


def grip_tuple(shape):
    return tuple(tuple(pair) for pair in shape)


def conflicts(events, chosen):
    """Report all groups in overlapping export intervals, including fixed neighbors."""
    ringing = defaultdict(list)
    collided = set()
    for event in events:
        for note, (string, _) in zip(event["notes"], chosen[event["id"]], strict=True):
            ringing[string].append((note["start"], note["end"], event["id"]))
    for intervals in ringing.values():
        active = []
        for start, end, idx in sorted(intervals):
            active = [(other_end, other_id) for other_end, other_id in active if other_end > start]
            if active:
                collided.add(idx)
                collided.update(other_id for _, other_id in active)
            active.append((end, idx))
    return collided


def replay(song, context, estimates):
    events = sorted(context + song["events"], key=lambda group: group["time"])
    baseline = {e["id"]: grip_tuple(e["baseline"]) for e in events}
    assert len(baseline) == len(events) and not conflicts(events, baseline)
    options = {}
    for event in events:
        idx = event["id"]
        base = baseline[idx]
        band = estimates.get(idx)
        if band is not None:
            assert len(band) == 2 and all(type(v) is int for v in band)
            assert 0 <= band[0] <= band[1] <= song["frets"]
        candidates = [grip_tuple(g) for g in event.get("candidates", [base])]
        assert base in candidates
        for shape in candidates:
            assert len({s for s, _ in shape}) == len(event["notes"]) == len(shape)
            assert all(1 <= s <= len(song["tuning"]) and 0 <= f <= song["frets"]
                       and song["tuning"][s - 1] + f == n["pitch"]
                       for (s, f), n in zip(shape, event["notes"]))
        base_cost = visual_cost(base, band)
        options[idx] = {base: base_cost}
        for shape in candidates:
            cost = visual_cost(shape, band)
            if cost < base_cost:
                options[idx][shape] = cost

    raw = [dict(n, end=n["raw_end"], group_id=e["id"]) for e in events for n in e["notes"]]
    original_cost = fingerings.local_cost
    active_costs = {}
    locked = set()

    def frozen_shapes(group, tuning, frets):
        idx = group[0]["group_id"]
        assert all(n["group_id"] == idx for n in group)
        active_costs.clear()
        active_costs.update(options[idx])
        return [baseline[idx]] if idx in locked else list(active_costs)

    def local_cost(shape):
        return original_cost(shape) + active_costs[shape]

    # Only substitute the two inputs to the released sequence search. The runner's
    # grouping, beam, shifts, ring costs and backtracking all execute as shipped.
    with patch.multiple(fingerings, shapes=frozen_shapes, local_cost=local_cost):
        while True:
            mapped, dropped = fingerings.map_guitar(raw, song["tuning"], song["frets"])
            assert not dropped and len(mapped) == len(events)
            chosen = {}
            for predicted, event in zip(mapped, events, strict=True):
                assert predicted["time"] == event["time"]
                assert [(n["pitch"], n["start"]) for n in predicted["notes"]] == [
                    (n["pitch"], n["start"]) for n in event["notes"]
                ]
                chosen[event["id"]] = tuple((n["string"], n["fret"]) for n in predicted["notes"])
            blocked = conflicts(events, chosen)
            if not blocked:
                break
            repairs = {idx for idx in blocked if chosen[idx] != baseline[idx]}
            assert repairs and repairs.isdisjoint(locked)
            locked |= repairs
    return chosen, locked


def read(path):
    return json.loads(path.read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("manifest", "context", "ranges", "output"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--export-dir", type=Path)
    args = parser.parse_args()
    songs = read(args.manifest)["songs"]
    context, ranges = read(args.context), read(args.ranges)["songs"]
    assert set(ranges) == set(context) == {s["id"] for s in songs}
    results = {}
    for song in songs:
        key = song["id"]
        rows = ranges[key]
        estimates = {row["id"]: row["band"] for row in rows}
        assert len(rows) == len(estimates) and set(estimates) == {e["id"] for e in song["events"]}
        started = perf_counter()
        chosen, locked = replay(song, context[key], estimates)
        elapsed = perf_counter() - started
        results[key] = dict(events=[dict(id=e["id"], shape=chosen[e["id"]]) for e in song["events"]],
                            overlapLocked=sorted(locked), mapperSeconds=elapsed)
        if args.export_dir:
            from export_tab import write_outputs
            exported = deepcopy(song["events"])
            for event in exported:
                for note, (s, f) in zip(event["notes"], chosen[event["id"]], strict=True):
                    note.update(string=s, fret=f)
            folder = args.export_dir / key
            folder.mkdir(parents=True, exist_ok=True)
            write_outputs(folder, song["title"], "Hand-position experiment", song.get("sourceUrl", ""),
                          exported, song["tuning"], song["capo"], song["frets"])
    args.output.write_text(json.dumps(results, indent=2) + "\n")


if __name__ == "__main__":
    main()
