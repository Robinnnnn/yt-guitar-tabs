"""Export both picking-hand research tabs before opening any reference."""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import sys
from time import perf_counter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "research" / "hand-position"))
from replay import conflicts, replay
from export_tab import write_outputs
from review import save_json


def protected_tab(song, answers):
    restricted = deepcopy(song)
    for e in restricted["events"]:
        e["candidates"] = [g for g in e["candidates"]
                           if all(base[1] != 0 or pos == base for base, pos in zip(e["baseline"], g, strict=True))]
    return replay(restricted, [], {k: row["band"] for k, row in answers.items()})[0]


def apply_picks(song, original, answers):
    chosen, actions = dict(original), {}
    for e in song["events"]:
        idx = e["id"]
        vote = answers[idx]["picked_string"]
        if len(e["notes"]) != 1:
            assert vote is None
            actions[idx] = "chord"
            continue
        if vote is None:
            actions[idx] = "unclear"
            continue
        assert type(vote) is int and 1 <= vote <= 6
        fret = e["notes"][0]["pitch"] - song["tuning"][vote - 1]
        if [vote, fret] not in e["playable"]:
            actions[idx] = "unplayable"
        elif (vote, fret) == original[idx][0]:
            actions[idx] = "agreed"
        else:
            chosen[idx] = ((vote, fret),)
            if conflicts(song["events"], chosen):
                chosen[idx] = original[idx]
                actions[idx] = "ringing"
            else:
                actions[idx] = "changed"
    assert not conflicts(song["events"], chosen)
    return chosen, actions


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("manifest", type=Path)
    ap.add_argument("vision", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    vision = json.loads(args.vision.read_text())["songs"]
    results = {}
    for song in json.loads(args.manifest.read_text())["songs"]:
        key = song["id"]
        start = perf_counter()
        events = song["events"]
        rows = vision[key]
        assert [(e["id"], e["time"]) for e in events] == [(r["id"], r["time"]) for r in rows]
        answers = {r["id"]: r for r in rows}
        base = protected_tab(song, answers)
        picked, actions = apply_picks(song, base, answers)
        for method, positions in (("protected", base), ("picking", picked)):
            exported = deepcopy(events)
            for e in exported:
                for note, (s, f) in zip(e["notes"], positions[e["id"]], strict=True):
                    assert song["tuning"][s-1] + f == note["pitch"]
                    note.update(string=s, fret=f)
            folder = args.output / "exports" / method / key
            folder.mkdir(parents=True, exist_ok=True)
            write_outputs(folder, song["title"], song["player"], song.get("sourceUrl", ""),
                          exported, song["tuning"], song["capo"], song["frets"])
        results[key] = dict(events=[dict(id=e["id"], time=e["time"], protected=base[e["id"]],
                                         picking=picked[e["id"]], action=actions[e["id"]],
                                         vote=answers[e["id"]]["picked_string"])
                                    for e in events], mapAndExportSeconds=perf_counter()-start)
    save_json(args.output / "outputs.json", {"songs": results})


if __name__ == "__main__":
    main()
