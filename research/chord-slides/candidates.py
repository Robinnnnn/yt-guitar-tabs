"""Find parallel fretted shifts for review without consulting or changing technique labels."""
from argparse import ArgumentParser
from array import array
from collections import defaultdict
import json
import math
from pathlib import Path
import subprocess
import sys


RATE = 16000


def movements(events):
    for left, right in zip(events, events[1:]):
        start, landing = left["time"], right["time"]
        if not 0 < landing - start <= 0.250:
            continue
        origin = {note["string"]: note for note in left["notes"]}
        groups = defaultdict(dict)
        for note in right["notes"]:
            string = note["string"]
            previous = origin.get(string)
            if not previous or min(previous["fret"], note["fret"]) <= 0:
                continue
            step = note["fret"] - previous["fret"]
            if not step or note["pitch"] - previous["pitch"] != step:
                continue
            if note["start"] - previous["end"] > 0.045:
                continue
            groups[step][string] = [previous["fret"], note["fret"]]
        for step, frets in groups.items():
            if len(frets) >= 2:
                yield {"start": start, "landing": landing, "step": step, "fretsByString": frets}


def audio(source):
    pcm = array("f")
    pcm.frombytes(subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(source.resolve(strict=True)),
        "-map", "0:a:0", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-",
    ]))
    if sys.byteorder != "little":
        pcm.byteswap()
    return pcm


def landing_rise(samples, start, landing):
    # Ignore the initial pluck. Measure power in 20 ms windows every 5 ms.
    begin = max(landing - 0.060, start + 0.030)
    half = round(RATE * 0.010)
    levels = []
    for center in range(round(RATE * begin), round(RATE * (landing + 0.080)), round(RATE * 0.005)):
        if center < half or center + half > len(samples):
            continue
        window = samples[center - half:center + half]
        levels.append(10 * math.log10(sum(x*x for x in window) / len(window) + 1e-12))
    if len(levels) < 4 or max(levels) < -70:
        return None
    return round(max(after - before for before, after in zip(levels, levels[3:])), 1)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("score", type=Path)
    parser.add_argument("recording", type=Path, nargs="?", help="optional local recording on the same clock")
    args = parser.parse_args()
    rows = list(movements(json.loads(args.score.read_text())["events"]))
    if rows and args.recording:
        samples = audio(args.recording)
        for row in rows:
            row["largest15msRiseDb"] = landing_rise(samples, row["start"], row["landing"])
    print(json.dumps(rows, indent=2))


if __name__ == "__main__":
    main()
