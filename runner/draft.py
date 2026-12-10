"""Render the saved audio fingering checkpoint with the same exporter as the final tab."""
import json
from pathlib import Path
import re
import runpy
import sys
import tempfile


def draft_score(job, exporter_path):
    work = job / "work"
    if not (work / "metadata.json").is_file() or not (work / "notes.json").is_file():
        return None
    source = json.loads((work / "metadata.json").read_text())
    # The generator commits notes.json after writing all four audio-only exports.
    # Isolate the empty review set and all exporter output from the active job.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        inputs, outputs = root / "input", root / "output"
        inputs.mkdir()
        outputs.mkdir()
        for name in ("notes.json", "tab.gp5", "tab.txt", "performance.mid"):
            (inputs / name).symlink_to((work / name).resolve())
        for name in ("poster.jpg", "performance.mp4"):
            (outputs / name).symlink_to((job / "assets" / name).resolve())
        (inputs / "decisions.json").write_text(json.dumps({
            "model":None, "complete":False, "results":[], "cost":{"total_usd":None},
        }))
        export = runpy.run_path(str(exporter_path))["export_player_files"]
        export(inputs, outputs, source["title"], source["artist"],
               "Audio-based fingering before visual review.", allow_partial=True)
        return json.loads((outputs / "score.json").read_text())


if __name__ == "__main__":
    # Called as a fixed program by the DO on a job pinned to an older runner.
    job_id = sys.argv[1]
    if not re.fullmatch(r"[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}", job_id):
        raise ValueError("Invalid job ID")
    job = Path("/jobs") / job_id
    release = Path("/release") if Path("/release/revision").is_file() else Path("/app")
    try:
        score = draft_score(job, release / "scripts/import-song.py")
    except FileNotFoundError:
        score = None  # A final publication may remove the work tree during this read.
    print(json.dumps({**score, "playbackAvailable":False} if score else None, allow_nan=False, separators=(",", ":")))
