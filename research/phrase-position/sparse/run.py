"""Produce a sparse hand-position plan, replay saved observations or query Decisions 1."""

import argparse
import hashlib
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import itertools

from blind import run as review
from bridge import apply
from sampling import cut_times, interpolate, schedule

from exports import write_outputs

WIDTH = 6.0


def save(path, value):
    path.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "score",
        type=Path,
        help="GAPS score JSON with time-sorted events, IDs and mapped notes",
    )
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan-only", action="store_true")
    mode.add_argument(
        "--positions",
        type=Path,
        help="Replay a sparse or full archive without API calls",
    )
    mode.add_argument(
        "--query",
        action="store_true",
        help="Send selected raw-video questions using OPENROUTER_API_KEY",
    )
    args = parser.parse_args()
    began = time.monotonic()
    score = json.loads(args.score.read_bytes())
    events = score["events"]
    if not events:
        raise ValueError("The score has no attacks")
    if any(a["time"] >= b["time"] for a, b in itertools.pairwise(events)):
        raise ValueError("Expected distinct increasing attack times")
    if len({e["id"] for e in events}) != len(events):
        raise ValueError("Expected unique event IDs")
    cuts = cut_times(args.video)
    plan = {
        "width": WIDTH,
        "method": "nearest",
        "cuts": cuts,
        "events": schedule(events, cuts, WIDTH),
        "sourceSHA256": sha(args.video),
        "scoreSHA256": sha(args.score),
    }
    args.output.mkdir(exist_ok=True, parents=True)
    path = args.output / "plan.json"
    if path.exists() and json.loads(path.read_bytes()) != plan:
        raise ValueError("An existing plan in this folder belongs to different inputs")
    save(path, plan)
    if args.plan_only:
        print(f"{len(plan['events'])} selected questions across {len(events)} attacks")
        return
    if args.query:
        review(args.video, path, args.output / "raw", 8)
        positions_path = args.output / "raw/positions.json"
    else:
        positions_path = args.positions
    archive = json.loads(positions_path.read_bytes())
    by_id = {r["id"]: r for r in archive}
    if len(by_id) != len(archive):
        raise ValueError("Duplicate observation ID")
    selected = [by_id[e["id"]] for e in plan["events"]]
    if any(
        p["time"] != e["time"] for p, e in zip(selected, plan["events"], strict=True)
    ):
        raise ValueError("Observation times differ from the scheduled attacks")
    inferred = interpolate(events, cuts, selected, WIDTH, "nearest")
    tuning = score.get("tuning", [64, 59, 55, 50, 45, 40])
    for e, grip in zip(events, apply(score, inferred, cuts), strict=True):
        for n, (s, f) in zip(e["notes"], grip, strict=True):
            if tuning[s - 1] + f != n["pitch"]:
                raise ValueError("Output fingering changes a pitch")
            n.update(string=s, fret=f)
    score["note"] = (
        "Full-song sparse Gemini Decisions 1 fretting-hand review of GAPS pitches and times."
    )
    score["review"] = {
        "method": "sparse",
        "model": "google/gemini-decision-1",
        "fullSong": True,
        "sourceScoreSha256": plan["scoreSHA256"],
    }
    save(args.output / "score.json", score)
    write_outputs(
        args.output,
        score.get("title", "Guitar performance"),
        score.get("artist", ""),
        score.get("source", ""),
        events,
        tuning,
        score.get("capo", 0),
        score.get("frets", 22),
    )
    save(
        args.output / "result.json",
        {
            "elapsedSeconds": time.monotonic() - began,
            "selected": len(selected),
            "archiveSHA256": sha(positions_path),
            "exports": {
                n: sha(args.output / n)
                for n in ("score.json", "tab.txt", "performance.mid", "tab.gp5")
            },
        },
    )


if __name__ == "__main__":
    main()
