"""Count changes in agreement with an independent list of timed string/fret positions."""
import argparse
from collections import Counter, defaultdict
import csv
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("guitar_benchmark", ROOT / "scripts" / "benchmark-guitarset.py")
benchmark = importlib.util.module_from_spec(spec)
spec.loader.exec_module(benchmark)


def pair(events, refs, tuning):
    targets, detected = defaultdict(list), defaultdict(list)
    for i, ref in enumerate(refs):
        assert tuning[ref["string"]-1] + ref["fret"] == ref["pitch"]
        targets[ref["pitch"]].append((ref["start"], i))
    for event in events:
        for slot, n in enumerate(event["notes"]):
            detected[n["pitch"]].append((n["start"], event["id"], slot))
    pairs = {}
    for pitch in targets.keys() & detected.keys():
        for (_, r), (_, idx, slot) in benchmark.align(targets[pitch], detected[pitch]):
            pairs[idx, slot] = refs[r]
    return pairs


def measure(song, refs, output):
    events = song["events"]
    pairs = pair(events, refs, song["tuning"])
    stats = Counter(groups=len(events), reference=len(refs), checked=len(pairs))
    changed = []
    for e, row in zip(events, output["events"], strict=True):
        assert row["id"] == e["id"] and row["time"] == e["time"]
        action = row["action"]
        stats[action] += 1
        stats["single"] += len(e["notes"]) == 1
        stats["rawAnswers"] += row["vote"] is not None
        for j, note in enumerate(e["notes"]):
            stats["detected"] += 1
            base, picked = row["protected"][j], row["picking"][j]
            assert (action == "changed") == (base != picked)
            ref = pairs.get((e["id"], j))
            outcome = "unchanged"
            if ref:
                target = [ref["string"], ref["fret"]]
                before, after = base == target, picked == target
                stats["audioCorrect"] += e["baseline"][j] == target
                stats["baseCorrect"] += before
                stats["pickedCorrect"] += after
                stats["checkedSingles"] += len(e["notes"]) == 1
                if row["vote"] is not None:
                    stats["votesChecked"] += 1
                    stats["votesCorrect"] += row["vote"] == target[0]
                if ref["fret"] == 0:
                    stats["writtenOpen"] += 1
                    stats["baseOpenCorrect"] += before
                    stats["pickedOpenCorrect"] += after
                if base != picked:
                    outcome = "fixed" if after else "spoiled" if before else "stillWrong"
                    stats[outcome] += 1
            elif base != picked:
                outcome = "changedUnscored"
                stats[outcome] += 1
            if base != picked:
                changed.append(dict(id=e["id"], time=note["start"], pitch=note["pitch"],
                                    original=base, selected=picked, outcome=outcome))
    assert stats["pickedCorrect"] == stats["baseCorrect"] + stats["fixed"] - stats["spoiled"]
    assert stats["groups"] == stats["single"] + stats["chord"]
    assert stats["single"] == stats["unclear"] + stats["rawAnswers"]
    assert stats["rawAnswers"] == sum(stats[k] for k in ("agreed", "changed", "unplayable", "ringing"))
    return stats, changed


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for key in ("manifest", "references", "outputs", "result_dir"):
        ap.add_argument(key, type=Path)
    args = ap.parse_args()
    read = lambda p: json.loads(p.read_text())
    refs = read(args.references)["songs"]
    outputs = read(args.outputs)["songs"]
    metrics, changes = [], {}
    columns = """groups single chord detected reference checked checkedSingles audioCorrect baseCorrect
                 pickedCorrect fixed spoiled stillWrong changedUnscored changed rawAnswers unclear agreed
                 unplayable ringing votesChecked votesCorrect writtenOpen baseOpenCorrect pickedOpenCorrect""".split()
    for song in read(args.manifest)["songs"]:
        idx = song["id"]
        stats, changes[idx] = measure(song, refs[idx], outputs[idx])
        metrics.append(dict(id=idx, player=song["player"], **{k: stats[k] for k in columns}))
    args.result_dir.mkdir(parents=True, exist_ok=True)
    with (args.result_dir / "metrics.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(metrics[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(metrics)
    (args.result_dir / "edits.json").write_text(json.dumps(changes, indent=2) + "\n")


if __name__ == "__main__":
    main()
