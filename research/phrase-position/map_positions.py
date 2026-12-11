"""Rerank playable GAPS fingerings using independent fret-region probabilities."""
from bisect import bisect_left, bisect_right, insort
from pathlib import Path
import argparse
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "runner/engine"))
from fingerings import shapes

BINS = "ABCDEFGH"


def region_costs(events, positions, capo, config):
    times = [e["time"] for e in events]
    evidence = {p["id"]: p for p in positions}
    costs = []
    for event in events:
        t = event["time"]
        row = evidence.get(event["id"])
        if not row or row["choice"] == "unclear" or row["confidence"] < config["confidence"]:
            costs.append(None)
            continue
        # Average agreeing estimates nearby. A different bin can reflect a cut or a shift.
        width = config["context"]
        scores = [0.] * len(BINS)
        for idx in range(bisect_left(times, t-width), bisect_right(times, t+width)):
            neighbor = evidence.get(events[idx]["id"])
            if not neighbor or neighbor["choice"] != row["choice"]:
                continue
            weight = 1 - abs(times[idx]-t)/(width+.001)
            for b, letter in enumerate(BINS):
                scores[b] += weight * neighbor["probabilities"][letter]
        total = sum(scores)
        costs.append([config["open_cost"]] + [
            sum(p * min(8, max(3*b+1-(f+capo), f+capo-(3*b+3), 0))
                for b, p in enumerate(scores)) / total
            for f in range(1, 25)])
    return costs


def choices(events, tuning, fret_count):
    result = []
    for e in events:
        base = tuple((n["string"], n["fret"]) for n in e["notes"])
        grips = shapes(e["notes"], tuning, fret_count)
        assert base in grips
        result.append((base, grips))
    return result


def proposals(events, candidates, costs, config):
    proposals = []
    for i, ((base, grips), frets) in enumerate(zip(candidates, costs, strict=True)):
        if frets is None:
            continue
        for grip in grips:
            if grip == base:
                continue
            old_new = [(old, new) for old, new in zip(base, grip) if old != new]
            if any((old[1] == 0 and config["opens"] in ("both", "protect")) or
                   (new[1] == 0 and config["opens"] == "both") for old, new in old_new):
                continue
            # Require positive evidence for every individual change in a chord.
            improvements = [frets[a[1]] - frets[b[1]] for a, b in old_new]
            if min(improvements) <= config["margin"]:
                continue
            proposals.append((-min(improvements), -sum(improvements), i, grip))
    return sorted(proposals)


def apply(events, candidates, offers):
    # Prefer the best-supported change first, while preserving all ringing notes.
    # Intervals for each string are kept in sorted order and never overlap.
    ringing = [[] for _ in range(6)]
    current = [base for base, _ in candidates]
    def intervals(i, grip):
        for note, (string, _) in zip(events[i]["notes"], grip, strict=True):
            yield ringing[string-1], (note["start"], note["end"], i)
    for i, grip in enumerate(current):
        for bucket, interval in intervals(i, grip):
            insort(bucket, interval)
    def valid():
        return all(a[1] <= b[0]+1e-6 for bucket in ringing for a, b in zip(bucket,bucket[1:]))
    assert valid(), "Input baseline has a string overlap"
    changed = set()
    for _, _, i, grip in offers:
        if i in changed:
            continue
        for bucket, interval in intervals(i, current[i]):
            bucket.remove(interval)
        fits = True
        for bucket, interval in intervals(i, grip):
            start, end, _ = interval
            j = bisect_left(bucket, interval)
            if (j and bucket[j-1][1] > start+1e-6) or (j < len(bucket) and bucket[j][0] < end-1e-6):
                fits = False
                break
        if fits:
            current[i] = grip
            changed.add(i)
        for bucket, interval in intervals(i, current[i]):
            insort(bucket, interval)
    assert valid()
    return current


def predict(events, positions, tuning, capo, fret_count, config, candidates=None):
    if candidates is None:
        candidates = choices(events, tuning, fret_count)
    costs = region_costs(events, positions, capo, config)
    offers = proposals(events, candidates, costs, config)
    return apply(events, candidates, offers)


def control(events, positions, condition):
    if condition == "none":
        return []
    if condition == "swapped":
        k = len(events)//2
        by_id = {r["id"]:r for r in positions}
        return [dict(by_id[events[(i+k)%len(events)]["id"]], id=e["id"], time=e["time"])
                for i,e in enumerate(events)]
    return positions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("input", "positions", "config", "output"):
        parser.add_argument(arg, type=Path)
    parser.add_argument("--control", choices=["video","none","swapped"], default="video")
    args = parser.parse_args()
    score, positions, config = [json.loads(p.read_text()) for p in (args.input, args.positions, args.config)]
    events = score["events"]
    tuning = score.get("tuning", [64,59,55,50,45,40])
    grips = predict(events, control(events, positions, args.control), tuning,
                    score.get("capo",0), score.get("frets",22), config)
    for event, grip in zip(events, grips, strict=True):
        for n, (string, fret) in zip(event["notes"], grip, strict=True):
            n.update(string=string, fret=fret)
    args.output.write_text(json.dumps(score, separators=(",",":"))+"\n")


if __name__ == "__main__":
    main()
