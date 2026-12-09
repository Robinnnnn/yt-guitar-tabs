"""Evaluate the runner's audio-only transcription against GuitarSet note_midi annotations."""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import json
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "runner" / "engine"))
from fingerings import limit_sustains, map_guitar
from review import candidates
from transcribe import detect

TUNING = [64, 59, 55, 50, 45, 40]
ONSET_TOLERANCE = 0.060


def align(reference, predicted):
    """Chronologically pair equal pitches, maximizing matches then minimizing onset error."""
    reference.sort()
    predicted.sort()
    # Independent clusters keep the time and memory cost small on long performances.
    times = sorted({note[0] for note in reference + predicted})
    breaks = [t for s, t in zip(times, times[1:]) if t - s > ONSET_TOLERANCE]
    ri = pi = 0
    for boundary in [*breaks, float("inf")]:
        start_ref, start_pred = ri, pi
        while ri < len(reference) and reference[ri][0] < boundary:
            ri += 1
        while pi < len(predicted) and predicted[pi][0] < boundary:
            pi += 1
        refs, preds = reference[start_ref:ri], predicted[start_pred:pi]

        @lru_cache(None)
        def best(i, j):
            if i == len(refs) or j == len(preds):
                return 0, 0.0, ()
            choices = [best(i + 1, j), best(i, j + 1)]
            error = abs(refs[i][0] - preds[j][0])
            if error <= ONSET_TOLERANCE:
                count, distance, pairs = best(i + 1, j + 1)
                choices.append((count + 1, distance - error, ((i, j),) + pairs))
            return max(choices, key=lambda result: result[:2])

        for i, j in best(0, 0)[2]:
            yield refs[i], preds[j]
        best.cache_clear()


def benchmark(annotation, audio, cache):
    refs, preds = defaultdict(list), defaultdict(list)
    for part in json.loads(annotation.read_text())["annotations"]:
        if part["namespace"] != "note_midi":
            continue
        string = 6 - int(part["annotation_metadata"]["data_source"])
        for note in part["data"]:
            pitch = round(note["value"])
            refs[pitch].append((note["time"], string, pitch - TUNING[string - 1]))
    events, _ = map_guitar(detect(audio, TUNING, 22, cache), TUNING, 22)
    limit_sustains(events)
    options = []
    for index, event in enumerate(events):
        options.append(list(candidates(event, TUNING, 22)[0].values()))
        for slot, note in enumerate(event["notes"]):
            preds[note["pitch"]].append((note["start"], note["string"], note["fret"], index, slot))
    result = Counter(annotated=sum(map(len, refs.values())), generated=sum(map(len, preds.values())),
                     matched=0, sameString=0, positionOffered=0, fullyMatchedGroups=0, groupOffered=0)
    by_group = defaultdict(dict)
    for pitch in refs.keys() | preds.keys():
        for ref, pred in align(refs[pitch], preds[pitch]):
            result["matched"] += 1
            position = ref[1:]
            index, slot = pred[3:]
            result["sameString"] += position == pred[1:3]
            result["positionOffered"] += any(grip[slot] == position for grip in options[index])
            by_group[index][slot] = position
    for index, positions in by_group.items():
        if len(positions) == len(events[index]["notes"]):
            result["fullyMatchedGroups"] += 1
            result["groupOffered"] += any(all(grip[i] == pos for i, pos in positions.items())
                                          for grip in options[index])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path, help="Folder containing extracted .jams and _mic.wav files")
    parser.add_argument("output", type=Path, help="Write per-recording and aggregate counts here")
    parser.add_argument("--track", action="append", default=[], help="Recording stem, repeat for a fixed subset")
    args = parser.parse_args()
    annotations = {p.stem: p for p in args.dataset.rglob("*.jams") if "__MACOSX" not in p.parts}
    audio = {p.name.removesuffix("_mic.wav"): p for p in args.dataset.rglob("*_mic.wav") if "__MACOSX" not in p.parts}
    tracks = sorted(set(args.track or annotations))
    if not tracks or set(tracks) - (annotations.keys() & audio.keys()):
        parser.error("Each selected recording requires its GuitarSet annotation and microphone WAV.")
    results, total = {}, Counter()
    with tempfile.TemporaryDirectory() as tmp:
        for track in tracks:
            report = benchmark(annotations[track], audio[track], Path(tmp))
            results[track] = dict(report)
            total.update(report)
    args.output.write_text(json.dumps({"onsetToleranceSeconds": ONSET_TOLERANCE,
                                      "recordings": results, "total": dict(total)}, indent=2) + "\n")


if __name__ == "__main__":
    main()
