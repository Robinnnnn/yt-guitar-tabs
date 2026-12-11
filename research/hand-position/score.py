"""Score saved output grips against the separately held onset/pitch matches."""
import argparse
import csv
import hashlib
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_text())


def score(song, refs, answers, predictions):
    estimates = {r["id"]: r["band"] for r in answers}
    positions = {r["id"]: r["shape"] for r in predictions["events"]}
    ids = {e["id"] for e in song["events"]}
    assert ids == set(estimates) == set(positions)
    labels = {(r["event_id"], r["note_index"]): r for r in refs["rows"]}
    assert len(labels) == len(refs["rows"])
    metrics = dict(groups=len(ids), usableGroups=sum(x is not None for x in estimates.values()),
                   detected=0, aligned=0, missingCandidate=0, baselineCorrect=0, correct=0,
                   gained=0, lost=0, wrongToWrong=0, changedUnaligned=0,
                   answeredAligned=0, answeredBaseCorrect=0, answeredCorrect=0,
                   openAligned=0, openBaseCorrect=0, openCorrect=0, openLost=0,
                   answeredStopped=0, referenceFretInRange=0)
    details = []
    for event in song["events"]:
        idx = event["id"]
        baseline, shape, band = event["baseline"], positions[idx], estimates[idx]
        assert shape in event["candidates"] and (band is not None or shape == baseline)
        for j, (n, base, pos) in enumerate(zip(event["notes"], baseline, shape, strict=True)):
            metrics["detected"] += 1
            label = labels.pop((idx, j), None)
            changed = base != pos
            outcome = "unchanged"
            if label is None:
                metrics["changedUnaligned"] += changed
                if changed:
                    outcome = "unaligned"
            else:
                target = [label["string"], label["fret"]]
                assert label["pitch"] == n["pitch"] and label["time"] == n["start"]
                assert abs(n["start"] - label["ref_time"]) <= .06000001
                before, after = base == target, pos == target
                metrics["aligned"] += 1
                metrics["baselineCorrect"] += before
                metrics["correct"] += after
                metrics["missingCandidate"] += all(g[j] != target for g in event["candidates"])
                if band is not None:
                    metrics["answeredAligned"] += 1
                    metrics["answeredBaseCorrect"] += before
                    metrics["answeredCorrect"] += after
                    if target[1]:
                        metrics["answeredStopped"] += 1
                        metrics["referenceFretInRange"] += band[0] <= target[1] <= band[1]
                if target[1] == 0:
                    metrics["openAligned"] += 1
                    metrics["openBaseCorrect"] += before
                    metrics["openCorrect"] += after
                    metrics["openLost"] += before and not after
                if changed:
                    outcome = "gained" if after else "lost" if before else "wrongToWrong"
                    metrics[outcome] += 1
            if changed:
                details.append(dict(song=song["id"], id=idx, time=n["start"], pitch=n["pitch"],
                                    band=band, base=base, selected=pos,
                                    target=[label["string"], label["fret"]] if label else None,
                                    outcome=outcome))
    assert not labels
    assert metrics["correct"] - metrics["baselineCorrect"] == metrics["gained"] - metrics["lost"]
    assert metrics["answeredCorrect"] - metrics["answeredBaseCorrect"] == metrics["gained"] - metrics["lost"]
    return metrics, details


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("manifest", "references", "ranges", "predictions", "metrics", "changes"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    refs = read(args.references)
    assert hashlib.sha256(args.manifest.read_bytes()).hexdigest() == refs["manifestSha256"]
    ranges, predictions = read(args.ranges)["songs"], read(args.predictions)
    table, changes = [], []
    for song in read(args.manifest)["songs"]:
        key = song["id"]
        stats, edits = score(song, refs["songs"][key], ranges[key], predictions[key])
        table.append(dict(song=key, **stats))
        changes.extend(edits)
    with args.metrics.open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(table[0]))
        writer.writeheader()
        writer.writerows(table)
    args.changes.write_text(json.dumps(changes, indent=2) + "\n")


if __name__ == "__main__":
    main()
