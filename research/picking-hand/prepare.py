"""Build the frozen audio-only attack manifest for performance-only video excerpts."""
import argparse
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import sys
from time import perf_counter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "runner" / "engine"))
from fingerings import limit_sustains, map_guitar, shapes
from review import candidates, save_json
from transcribe import detect


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("sources", type=Path)
    ap.add_argument("directory", type=Path)
    args = ap.parse_args()
    args.directory.mkdir(parents=True, exist_ok=True)
    manifest, timings = [], {}
    for source in json.loads(args.sources.read_text())["songs"]:
        song = deepcopy(source)
        key = song["id"]
        assert key not in timings
        start = perf_counter()
        video = Path(song["video"]).resolve()
        tuning, frets = song["tuning"], song["frets"]
        cache = args.directory / key
        cache.mkdir(exist_ok=True)
        with video.open("rb") as f:
            song["sha256"] = hashlib.file_digest(f, "sha256").hexdigest()
        notes = detect(video, tuning, frets, cache)
        mapped, dropped = map_guitar(deepcopy(notes), tuning, frets)
        for group in mapped:
            for n in group["notes"]:
                n["raw_end"] = n["end"]
        limit_sustains(mapped)
        events = []
        for group in mapped:
            assert song["start"] <= group["time"] < song["end"], "Expected trimmed input videos"
            opts, baseline = candidates(group, tuning, frets)
            event = dict(id=len(events), **group, baseline=opts[baseline], candidates=list(opts.values()))
            if len(group["notes"]) == 1:
                event["playable"] = [grip[0] for grip in shapes(group["notes"], tuning, frets)]
            events.append(event)
        assert events
        song.update(video=str(video), events=events, dropped=dropped)
        manifest.append(song)
        timings[key] = perf_counter() - start
        print(key, len(events), "groups,", len(notes), "detections,", len(dropped), "dropped", flush=True)
    save_json(args.directory / "manifest.json", {"songs": manifest})
    save_json(args.directory / "preparation-seconds.json", timings)


if __name__ == "__main__":
    main()
