"""Check that the retained predictions align with the manifest and display clock."""
import argparse
from hashlib import sha256
import json
import tempfile
from pathlib import Path

from region import display_times, extract_images, frame_index, interpret, options


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("manifest", type=Path)
    ap.add_argument("ranges", type=Path)
    args = ap.parse_args()
    manifest = args.manifest.read_bytes()
    ranges = json.loads(args.ranges.read_text())
    assert sha256(manifest).hexdigest() == ranges["manifest_sha256"]
    seen = set()
    for song in json.loads(manifest)["songs"]:
        times = display_times(song["video"], song["end"])
        outputs = ranges["songs"][song["id"]]
        ids = set()
        for event, row in zip(song["events"], outputs, strict=True):
            assert row["id"] == event["id"] and row["id"] not in ids
            ids.add(row["id"])
            assert row["time"] == event["time"]
            index = frame_index(times, row["time"])
            assert index == row["display_frame"] and abs(row["pts"] - times[index]) <= 1e-8
            assert times[index] <= row["time"] + 1e-7
            if index + 1 < len(times):
                assert row["time"] < times[index+1] + 1e-7
            region, reason = interpret({"answers": {"region": row["answer"]}}, options(song["frets"]))
            assert region == row["band"] and reason == row["reason"]
            seen.add(row["request_id"])
        indices = sorted({r["display_frame"] for r in outputs})
        with tempfile.TemporaryDirectory() as work:
            images = extract_images(song["video"], indices, Path(work))
            for r in outputs:
                assert sha256(images[r["display_frame"]].read_bytes()).hexdigest() == r["sha256"]
        print(song["id"], "verified", len(outputs), "attacks,", sum(r["band"] is not None for r in outputs), "usable")
    print(len(seen), "unique retained provider requests")


if __name__ == "__main__":
    main()
