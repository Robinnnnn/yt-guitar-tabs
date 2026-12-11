"""Score the visual answers against the same references as the audio study."""
import argparse
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from score import aggregate

ARMS = ("direct", "comparison", "swapped")
MODELS = ("GPT-6.2 Sol", "Claude Opus 5.5")
CARBON = "Gemini 4 Carbon (audio)"
POLICIES = (*ARMS, "agreement")


def load_judgments(rows, cases):
    judges = defaultdict(lambda: defaultdict(dict))
    for row in rows:
        model, case, arm = row["model"], row["case"], row["arm"]
        assert model in MODELS and case in cases and arm in ARMS
        choice = row["choice"].lower()
        if choice == "unclear":
            answer = choice
        elif arm == "direct":
            assert choice in ("present", "absent")
            answer = choice
        else:
            assert choice in ("a", "b")
            included = cases[case]["first_includes"].lower()
            if arm == "swapped":
                included = "b" if included == "a" else "a"
            answer = "present" if choice == included else "absent"
        assert arm not in judges[model][case]
        judges[model][case][arm] = {"answer": answer, "choice": choice}
    assert set(judges) == set(MODELS)
    for predictions in judges.values():
        assert set(predictions) == set(cases)
        assert all(set(arms) == set(ARMS) for arms in predictions.values())
    return judges


def score_groups(cases):
    pickups = [i for i, c in cases.items() if c["dataset"] in ("GuitarSet", "GuitarTECHS")]
    partitions = {name: [i for i in pickups if cases[i]["shared"] == shared]
                  for name, shared in [("Initial 22", True), ("Reserved 42", False)]}
    assert len(partitions["Initial 22"]) == 22 and len(partitions["Reserved 42"]) == 42
    for name, items in [("All 64", pickups), *list(partitions.items())]:
        yield name, "All recordings", items
        for level in ("dataset", "recording"):
            for g in sorted({cases[i][level] for i in items}):
                yield name, g, [i for i in items if cases[i][level] == g]
    yield "Lesson arrangement", "Romance", [i for i,c in cases.items() if c["dataset"] == "Sky Guitar"]


def evaluate(answers, output):
    evidence = json.loads((HERE.parent / "evidence.json").read_text())
    cases = evidence["cases"]
    with answers.open() as f:
        judges = load_judgments(csv.DictReader(f), cases)
    judges[CARBON] = evidence["predictions"]["google/gemini-4-carbon"]
    fields = ("sample", "recording_or_group", "model", "rule", "reference_clock", "checked",
              "gaps_correct", "usable", "fixed", "spoiled", "correct", "both_clear", "order_flips")
    with output.open("w") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(fields)
        for model, predictions in judges.items():
            for sample, name, ids in score_groups(cases):
                # Carbon ran on one of the three lesson cases. Leave that partial group out.
                if not all(i in predictions for i in ids):
                    continue
                for clock in ("primary", "raw"):
                    for policy in POLICIES:
                        r = aggregate(cases, predictions, ids, policy, clock)
                        writer.writerow((sample, name, model, policy, clock, r["n"],
                                         r["gaps_correct"], r["usable"], r["fixed"], r["spoiled"],
                                         r["correct"], r.get("both_orders_clear", 0), r.get("clear_order_flips", 0)))
    return judges


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--answers", type=Path, default=HERE / "answers.csv")
    p.add_argument("--output", type=Path, default=HERE / "scores.csv")
    args = p.parse_args()
    evaluate(args.answers, args.output)
