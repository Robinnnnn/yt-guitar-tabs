"""Check recorded passages in a Tab Session score. These fixtures are for evaluation only."""
import argparse
import json
from pathlib import Path

# Source-video seconds; expected notes are (MIDI pitch, string, fret, harmonic touch fret).
CASES = {
    "gIrNZxDOYUY": [
        (1.498, [(59, 4, 9, None)], False),
        (3.705, [(59, 4, 9, None)], False),
        (7.109, [(59, 3, 4, None)], False),
        (8.794, [(59, 2, 0, None)], False),
    ],
    "janKkHWiP38": [
        (33.935, [(48, 5, 3, None), (52, 4, 2, None), (57, 3, 2, None), (60, 2, 1, None)], True),
        (81.356, [(55, 4, 5, None), (60, 3, 5, None), (64, 2, 5, None), (71, 1, 7, None)], True),
    ],
    "4fuF9uU26X8": [
        (41.14, [(63, 4, 13, None)], False),
        (89.326, [(79, 2, 8, 20)], False),
        (90.093, [(83, 1, 7, 19)], False),
    ],
}


def check(song, score):
    notes = [n for e in score["events"] for n in e["notes"]]
    start = score.get("sourceStartSeconds", 0)
    findings = []
    for time, expected, complete_chord in CASES[song]:
        pitches = {pitch for pitch, *_ in expected}
        actual = sorted(
            (n["pitch"], n["string"], n["fret"], n.get("harmonic_touch_fret"))
            for n in notes if abs(start + n["start"] - time) <= .06 and (complete_chord or n["pitch"] in pitches)
        )
        findings.append({"sourceSeconds": time, "matched": actual == sorted(expected),
                         "expected": expected, "actual": actual})
    return findings


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("song", choices=CASES)
    parser.add_argument("score", type=Path, help="Score JSON covering the requested source times")
    args = parser.parse_args()
    print(json.dumps(check(args.song, json.loads(args.score.read_bytes())), indent=2))
