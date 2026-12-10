"""Import a finished yt-guitar-tabs run beside its browser-ready performance.mp4 and poster.jpg."""
import argparse
import json
import math
from pathlib import Path
import re
import shutil
import subprocess

PUBLIC = Path(__file__).resolve().parents[1] / "public"


def read(path):
    return json.loads(path.read_text())


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n")


def timestamp(seconds):
    return f"{int(seconds) // 60}:{int(seconds) % 60:02d}"


def export_player_files(run, folder, title, artist, note, billed_usd=None, billed_requests=None, *, include_receipts=False, allow_partial=False):
    source = read(run / "notes.json")
    settings = source["settings"]
    track = settings["id"]
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", track):
        raise ValueError("Invalid YouTube ID")
    media = folder / "performance.mp4"
    duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
        "format=duration", "-of", "default=nk=1:nw=1", str(media)]))
    if not (folder / "poster.jpg").is_file():
        raise ValueError("Missing video poster")
    votes = read(run / "decisions.json")
    raw = source["events"]
    by_time = {row["time"]: row for row in votes["results"]}
    if len(by_time) != len(votes["results"]) or set(by_time) - {row["time"] for row in raw}:
        raise ValueError("Invalid review timestamps")
    if (not votes["complete"] and not allow_partial) or (votes["complete"] and len(by_time) != len(raw)):
        raise ValueError("Missing per-attack reviews")

    # Unmetered arrangements use four-second passages for navigation. The original
    # source-clock note onsets and durations drive playback independently of the layout.
    measures, sections, events, results = [], [], [], []
    last_window = None
    for index, event in enumerate(raw):
        time = event["time"]
        if not 0 <= time < duration or (index and time <= raw[index-1]["time"]):
            raise ValueError(f"Out-of-order attack or recording length mismatch at {time}s")
        window = int(time // 4) * 4
        if window != last_window:
            measures.append({"number":len(measures)+1, "start":window, "end":min(window+4, duration)})
            if last_window is None or last_window // 32 != window // 32:
                sections.append({"name":timestamp(window), "start":window})
            last_window = window
        notes = event["notes"]
        events.append(dict(id=index, time=time, measure=len(measures), notes=notes))
        if time not in by_time:
            continue
        vote = by_time[time]
        placements = {}
        for key, description in vote["candidates"].items():
            if key == "unclear":
                continue
            strings = re.findall(r"string (\d+) fret (\d+)", description)
            if len(strings) != len(notes):
                raise ValueError(f"Unrecognized choice description at {time}s: {description}")
            placements[key] = [dict(string=int(s), fret=int(f)) for s, f in strings]
        tab = sorted((n["string"], n["fret"]) for n in notes)
        tab_choice = next((k for k, grip in placements.items()
                           if sorted((n["string"], n["fret"]) for n in grip) == tab), None)
        if tab_choice is None or not math.isclose(sum(vote["probabilities"].values()), 1, abs_tol=.002):
            raise ValueError(f"Final tab absent from the reviewed choices or invalid probabilities at {time}s")
        row = dict(id=index, tabChoice=tab_choice, choice=vote["choice"], candidates=vote["candidates"],
                   fingerings=placements, probabilities=vote["probabilities"])
        if include_receipts:
            row.update(confidence=vote["confidence"], providerRequestId=vote["request_id"], costUsd=vote["cost_usd"],
                       inputType=vote.get("inputType", "video"), model=vote["model"])
            if vote.get("secondOpinion"):
                row.update(baselineChoice=vote["baseline"], secondOpinion=vote["secondOpinion"])
        results.append(row)
    tuning = settings["tuning_low_to_high"]
    labels = [re.sub(r"-?\d+$", "", n) for n in reversed(tuning)]
    setup = "Standard tuning" if tuning == ["E2","A2","D3","G3","B3","E4"] else " · ".join(tuning)
    if settings["capo"]:
        setup += f" · Capo {settings['capo']}"
    score = dict(title=title, artist=artist, source=source["source"], duration=duration, setup=setup,
                 stringLabels=labels, stringNames=[f"{n} (s{i})" for i,n in enumerate(labels,1)],
                 groupLabel="Passage", sections=sections, measures=measures, events=events, note=note)
    if "sourceStartSeconds" in source:
        score["sourceStartSeconds"] = source["sourceStartSeconds"]
    write(folder / "score.json", score)
    decisions = dict(model=votes["model"], results=results)
    if include_receipts:
        decisions.update(complete=votes["complete"], coverage={"reviewed":len(results), "total":len(raw)})
        if votes.get("primaryReviewEnabled") is False:
            decisions["primaryReviewEnabled"] = False
        if votes.get("secondReview"):
            decisions["secondReview"] = votes["secondReview"]
        if votes.get("notice"):
            decisions["notice"] = votes["notice"]
    write(folder / "decisions.json", decisions)
    published_cost = votes["cost"]["total_usd"]
    ledger = votes.get("run_cost", {})
    total = ledger.get("all_run_usd", billed_usd)
    count = ledger.get("all_run_requests", billed_requests)
    if (total is None) != (count is None):
        raise ValueError("Full billing needs both the total charged and the billed request count")
    if count is not None and (count < len(results) or (published_cost is not None and total < published_cost)):
        raise ValueError("The full billed run cannot be smaller than the published set")
    models = {row.get("model") for row in votes["results"]}
    review_model = next(iter(models)) if len(models) == 1 and None not in models else votes.get("model")
    write(folder / "generation-cost.json", dict(reviewModel=review_model, usd=published_cost if total is None else total,
          requests=len(results), publishedUsd=published_cost, billedRequests=count or len(results)))
    for name in ("performance.mid", "tab.gp5"):
        shutil.copyfile(run / name, folder / name)
    (folder / "tab.txt").write_bytes((run / "tab.txt").read_bytes().rstrip(b'\r\n') + b'\n')


def import_song(run, title, artist, note, billed_usd=None, billed_requests=None):
    track = read(run / "notes.json")["settings"]["id"]
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", track):
        raise ValueError("Invalid YouTube ID")
    folder = PUBLIC / "songs" / track
    export_player_files(run, folder, title, artist, note, billed_usd, billed_requests)
    manifest = PUBLIC / "data" / "songs.json"
    entries = read(manifest)
    base = f"/songs/{track}"
    entry = dict(id=track, title=title, artist=artist, data=base, durationSeconds=read(folder / "score.json")["duration"],
                 video=f"{base}/performance.mp4", poster=f"{base}/poster.jpg")
    if any(e["id"] == track for e in entries):
        entries = [{**e, **entry} if e["id"] == track else e for e in entries]
    else:
        entries.append(entry)
    manifest.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    parser.add_argument("--title", required=True)
    parser.add_argument("--artist", required=True)
    parser.add_argument("--note", default="")
    parser.add_argument("--billed-usd", type=float, help="Total charged, including superseded reviews")
    parser.add_argument("--billed-requests", type=int)
    args = parser.parse_args()
    import_song(args.run, args.title, args.artist, args.note, args.billed_usd, args.billed_requests)
