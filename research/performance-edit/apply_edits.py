"""Apply proposed edits to an audio draft, export each full score and independently read it back."""
import argparse
from collections import Counter, defaultdict
from copy import deepcopy
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import re
import sys
import tempfile

import guitarpro
from guitarpro import models as gp
import pretty_midi

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "runner/engine"))
from export_tab import write_gp5

MATCH = .010         # Time rounded by a reviewer. More than one match is ambiguous.
CHORD = .035         # Grouping window used by the audio draft.
TOUCH = "harmonic_touch_fret"
NATURAL = {5: 24, 7: 19, 12: 12, 19: 19, 24: 24}


def read(path):
    return json.loads(Path(path).read_bytes())


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False) + "\n")


def digest(path):
    return sha256(Path(path).read_bytes()).hexdigest()


def number(value, name):
    if type(value) not in (float, int) or not isfinite(value):
        raise ValueError(f"missing or invalid {name}")
    return value


def integer(value, name):
    if int(number(value, name)) != value:
        raise ValueError(f"fractional {name}")
    return int(value)


def placement(edit, tuning, frets, pitch):
    string = integer(edit.get("string"), "string")
    fret = integer(edit.get("fret"), "fret")
    if not 1 <= string <= len(tuning) or not 0 <= fret <= frets:
        raise ValueError("string or fret outside instrument")
    stopped = tuning[string - 1] + fret
    touch = edit.get("touch")
    if touch is None and edit["op"] != "harmonic":
        if pitch != stopped:
            raise ValueError("stopped fret does not produce sounding pitch")
        return {"string": string, "fret": fret}
    touch = integer(touch, "harmonic touch")
    if fret == 0 and NATURAL.get(touch) == pitch - stopped:
        return {"string": string, "fret": fret, TOUCH: touch}
    if fret == 0 or touch != fret + 12 or pitch != stopped + 12:
        raise ValueError("unsupported harmonic node or mismatched sounding pitch")
    return {"string": string, "fret": fret, TOUCH: touch}


def apply(score, row, edits):
    events = score["events"]
    if score.get("tuning", row["tuning"]) != row["tuning"]:
        raise ValueError("draft tuning disagrees with manifest")
    tuning, frets = row["tuning"], score.get("frets", 22)
    lo, hi = row["start"], row["end"]
    # Matched events and note indices always refer to the immutable draft.
    originals = {(i, j): n for i, e in enumerate(events) for j, n in enumerate(e["notes"])}
    times = [e["time"] for e in events]
    new_times = []
    actions, suspects = {}, defaultdict(list)
    audit = [{"proposal": x} for x in edits]

    def reject(k, why):
        audit[k].update(status="rejected", reason=why)
        actions.pop(k, None)

    for k, edit in enumerate(edits):
        try:
            if not isinstance(edit, dict) or edit.get("op") not in {"add", "move", "harmonic", "remove"}:
                raise ValueError("unknown operation")
            if not isinstance(edit.get("evidence"), str) or not edit["evidence"].strip():
                raise ValueError("missing performance evidence")
            op = edit["op"]
            t, pitch = number(edit.get("time"), "attack time"), integer(edit.get("pitch"), "sounding pitch")
            if not lo <= t < hi or not 0 <= pitch <= 127:
                raise ValueError("time outside edit window or pitch outside MIDI")
            if op == "add":
                nearby = [i for i, et in enumerate(times + new_times) if abs(t - et) <= CHORD]
                if len(nearby) > 1:
                    raise ValueError("ambiguous chord for addition")
                end = number(edit.get("end"), "end of added note")
                if not t + .001 <= end <= min(hi, score["duration"]) + 1e-7:
                    raise ValueError("added note duration outside reviewed window")
                pos = placement(edit, tuning, frets, pitch)
                if nearby:
                    i = nearby[0]
                    if i < len(events) and not lo <= times[i] < hi:
                        raise ValueError("addition touches an event outside window")
                else:
                    i = len(events) + len(new_times)
                    new_times.append(t)
                # Any remove+add addressing the same pitch/event is ambiguous,
                # including a no-op substitute. Ask the reviewer to encode a move.
                if (i < len(events)
                    and any(n["pitch"] == pitch for n in events[i]["notes"])):
                    suspects[i, pitch].append(k)
                    raise ValueError("pitch already in draft chord")
                key = (i, -1-k)
                n = {"start": t, "end": end, "pitch": pitch, "velocity": 80, **pos}
            else:
                hits = [key for key, n in originals.items() if lo <= times[key[0]] < hi
                        and abs(times[key[0]] - t) <= MATCH and n["pitch"] == pitch]
                if len(hits) > 1:
                    exact = [key for key in hits if abs(times[key[0]] - t) <= .001]
                    if len(exact) == 1:
                        hits = exact
                if len(hits) != 1:
                    raise ValueError("no unique draft attack for time and pitch")
                key, = hits
                i = key[0]
                old = originals[key]
                if not lo <= old["start"] < hi:
                    raise ValueError("note attack outside edit window")
                if op == "remove":
                    if any(edit.get(k) != old[k] for k in ("string", "fret")):
                        raise ValueError("removal does not identify the original string and fret")
                    n = None
                else:
                    pos = placement(edit, tuning, frets, pitch)
                    n = dict(old)
                    n.pop(TOUCH, None)
                    n.update(pos)
                    if n == old:
                        raise ValueError("proposal leaves note unchanged")
            suspects[i, pitch].append(k)
            actions[k] = (key, n)
        except (KeyError, ValueError) as err:
            reject(k, str(err))
    for group in suspects.values():
        if len(group) > 1:
            for k in group:
                reject(k, "conflicting proposals for one event and pitch")

    # Resolve complete sets of moves simultaneously, so a valid string swap can pass.
    # Recheck after each rollback because a reverted note can occupy another destination.
    while True:
        notes = dict(originals)
        changes = {}
        for k, (key, n) in actions.items():
            if n is None:
                del notes[key]
            else:
                notes[key], changes[key] = n, k
        by_string = defaultdict(list)
        for key, n in notes.items():
            by_string[n["string"]].append((n["start"], n["end"], key))
        conflicts = set()
        for intervals in by_string.values():
            intervals.sort()
            for j, (a, b, key) in enumerate(intervals):
                for c, _, other in intervals[j+1:]:
                    if c >= b - 1e-7:
                        break
                    conflicts.update(changes[q] for q in (key, other) if q in changes)
        # A chord cannot reuse a string even when two strummed attacks do not overlap.
        occupied = defaultdict(list)
        for key, n in notes.items():
            occupied[key[0], n["string"]].append(key)
        for keys in occupied.values():
            if len(keys) > 1:
                conflicts.update(changes[q] for q in keys if q in changes)
        if not conflicts:
            break
        for k in conflicts:
            reject(k, "string already occupied by a chord or ringing note")

    grouped = defaultdict(list)
    for (i, j), n in notes.items():
        grouped[i].append(n)
    result = deepcopy(score)
    result["events"] = []
    next_id = max((e["id"] for e in events), default=-1) + 1
    for i, et in enumerate(times + new_times):
        if not grouped[i]:
            continue
        if i < len(events):
            event = dict(events[i])
        else:
            measure = next((m["number"] for m in score.get("measures", [])
                            if m["start"] <= et < m["end"]), None)
            event = {"id": next_id, "time": et}
            if measure is not None:
                event["measure"] = measure
            next_id += 1
        event["notes"] = grouped[i]
        result["events"].append(event)
    result["events"].sort(key=lambda e: e["time"])
    for k, (key, n) in actions.items():
        audit[k].update(status="applied", before=originals.get(key), after=n)
    return result, audit


def tab_token(n):
    return str(n["fret"]) + (f"<{n[TOUCH]}>" if TOUCH in n else "")


def ascii_tab(path, events, title, tuning, capo):
    labels = [pretty_midi.note_number_to_name(p - capo) for p in tuning]
    lines = [title, "Open strings, low to high: " + " ".join(reversed(labels)),
             f"Capo {capo}. Frets and harmonic touches are relative to the capo.",
             "Attack times in seconds. 8<20> means stop fret 8 and touch fret 20.", ""]
    for j in range(0, len(events), 12):
        block = events[j:j+12]
        times = [f"{e['time']:.3f}" for e in block]
        widths = [1 + max(len(t), *(len(tab_token(n)) for n in e["notes"])) for e, t in zip(block, times)]
        lines.append("sec  " + "".join(t.ljust(w) for t, w in zip(times, widths)))
        for s, label in enumerate(labels, 1):
            cells = [next((tab_token(n) for n in e["notes"] if n["string"] == s), "") for e in block]
            lines.append(f"{label:3} |" + "".join(v.ljust(w, "-") for v, w in zip(cells, widths)) + "|")
        lines.append("")
    path.write_text("\n".join(lines) + "\n")

    reread = path.read_text().splitlines()
    recovered = []
    for j, line in enumerate(reread):
        if not line.startswith("sec  "):
            continue
        offsets = list(re.finditer(r"\d+\.\d+", line[5:]))
        for i, match in enumerate(offsets):
            stop = offsets[i+1].start() if i+1 < len(offsets) else len(line)-5
            notes = []
            for s in range(1, len(labels)+1):
                cell = reread[j+s][5+match.start():5+stop].rstrip("-")
                if cell:
                    notes.append((s, cell))
            recovered.append((float(match.group()), notes))
    expected = [(round(e["time"], 3), sorted((n["string"], tab_token(n)) for n in e["notes"])) for e in events]
    if recovered != expected:
        raise ValueError("ASCII attack/string/fret/touch readback differs")


def midi_export(path, events):
    midi = pretty_midi.PrettyMIDI(resolution=960)
    expected = []
    instruments = {}
    for e in events:
        for n in e["notes"]:
            s = n["string"]
            if s not in instruments:
                instruments[s] = pretty_midi.Instrument(25, name=f"Guitar string {s}")
            instruments[s].notes.append(pretty_midi.Note(n["velocity"], n["pitch"], n["start"], n["end"]))
            expected.append((s, n["pitch"], n["velocity"], n["start"], n["end"]))
    midi.instruments = [instruments[s] for s in sorted(instruments)]
    midi.write(str(path))
    actual = sorted((int(i.name.split()[-1]), n.pitch, n.velocity, n.start, n.end)
                    for i in pretty_midi.PrettyMIDI(str(path)).instruments for n in i.notes)
    if len(expected) != len(actual):
        raise ValueError("MIDI attack count differs")
    error = 0.
    for a, b in zip(actual, sorted(expected)):
        if a[:3] != b[:3]:
            raise ValueError("MIDI sounding pitch, channel assignment or velocity differs")
        error = max(error, abs(a[3]-b[3]), abs(a[4]-b[4]))
    if error > .001:
        raise ValueError("MIDI source-clock timing differs by more than 1 ms")
    return error


def gp_export(path, score, tuning):
    events, capo, frets = score["events"], score.get("capo", 0), score.get("frets", 22)
    title, artist, source = (score.get(k, "") for k in ("title", "artist", "source"))
    first = events[0]["time"] if events else 0.
    if events:
        write_gp5(path, title, artist, source, events, tuning, capo, frets)
        song = guitarpro.parse(str(path))
    else:
        song = gp.Song(title=title, tempo=120)
        track = song.tracks[0]
        track.strings = [gp.GuitarString(i, p-capo) for i, p in enumerate(tuning, 1)]
        track.offset, track.fretCount = capo, frets
        voice = track.measures[0].voices[0]
        voice.beats = [gp.Beat(voice, start=960, duration=gp.Duration(1), status=gp.BeatStatus.rest)]
    track = song.tracks[0]
    expected = {}
    last = -1
    for e in events:
        slot = max(last+1, round((e["time"]-first)*32))
        for n in e["notes"]:
            expected[slot, n["string"]] = n
        last = slot
    has_harmonics = False
    for m in track.measures:
        for b in m.voices[0].beats:
            slot = (b.start-960)//60
            texts = []
            for note in b.notes:
                if note.type != gp.NoteType.normal:
                    continue
                n = expected[slot, note.string]
                if TOUCH in n:
                    has_harmonics = True
                    if n["fret"] == 0:
                        note.value = n[TOUCH]
                        note.effect.harmonic = gp.NaturalHarmonic()
                    else:
                        note.effect.harmonic = gp.ArtificialHarmonic(gp.PitchClass(n["pitch"] % 12), gp.Octave.ottava)
                    texts.append(f"S{note.string} touch {n[TOUCH]}")
            if texts:
                b.text = ", ".join(texts)
    if has_harmonics or not events:
        guitarpro.write(song, str(path), version=(5,1,0), encoding="cp1252")

    song = guitarpro.parse(str(path))
    track = song.tracks[0]
    if ([s.value + track.offset for s in track.strings] != tuning or track.offset != capo
        or song.tempo != 120 or track.fretCount != frets):
        raise ValueError("GP5 instrument setup or tempo differs")
    actual, last_keys, ends = {}, {}, {}
    for m in track.measures:
        beats = m.voices[0].beats
        if sum(b.duration.time for b in beats) != m.header.length:
            raise ValueError("invalid GP5 measure length")
        for b in beats:
            slot, rem = divmod(b.start-960, 60)
            if rem:
                raise ValueError("GP5 beat off grid")
            for note in b.notes:
                s = note.string
                if note.type == gp.NoteType.normal:
                    key = (slot, s)
                    if key in actual:
                        raise ValueError("duplicate GP5 attack")
                    last_keys[s] = key
                    pitch = tuning[s-1] + note.value
                    fret, touch = note.value, None
                    harm = note.effect.harmonic
                    if harm is not None:
                        matches = re.findall(rf"(?:^|, )S{s} touch (\d+)(?:$|(?=,))", b.text or "")
                        if len(matches) != 1:
                            raise ValueError("missing/ambiguous harmonic touch in GP5")
                        touch = int(matches[0])
                        if isinstance(harm, gp.NaturalHarmonic) and fret == touch and touch in NATURAL:
                            fret, pitch = 0, tuning[s-1] + NATURAL[touch]
                        elif (isinstance(harm, gp.ArtificialHarmonic) and harm.octave == gp.Octave.ottava
                              and harm.pitch.value == pitch % 12 and touch == fret+12):
                            pitch += 12
                        else:
                            raise ValueError("GP5 harmonic type, node or sounding pitch differs")
                    actual[key] = (fret, touch, pitch)
                elif note.type != gp.NoteType.tie or s not in last_keys:
                    raise ValueError("unmatched GP5 tie")
                ends[last_keys[s]] = slot + b.duration.time // 60
    signature = {key: (n["fret"], n.get(TOUCH), n["pitch"]) for key, n in expected.items()}
    if signature != actual:
        raise ValueError("GP5 relative attack clock, string, fret, touch or sounding pitch differs")
    # Quantizing a re-articulation can shorten the preceding note by one slot.
    next_slot = {}
    onset_error = release_error = 0.
    for (slot, s), n in sorted(expected.items(), reverse=True):
        target = min(next_slot.get(s, float("inf")), max(slot+1, round((n["end"]-first)*32)))
        if ends[slot, s] != target:
            raise ValueError("GP5 tied duration differs from export grid")
        onset_error = max(onset_error, abs(first + slot/32 - n["start"]))
        release_error = max(release_error, abs(first + target/32 - n["end"]))
        next_slot[s] = slot
    return {"firstAttackSeconds": first, "gridSeconds": 1/32, "maxIndividualOnsetErrorSeconds": onset_error,
            "maxReleaseErrorSeconds": release_error}


def export(row, run_path, destination):
    original = read(row["score"])
    edits = read(run_path)["edits"]
    if not isinstance(edits, list):
        raise ValueError("proposals must be a list")
    result, actions = apply(original, row, edits)
    lo, hi = row["start"], row["end"]
    outside = lambda score: [e for e in score["events"] if not lo <= e["time"] < hi]
    if outside(original) != outside(result):
        raise ValueError("edited event outside reviewed window")
    destination.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        folder = Path(tmp)
        save(folder / "score.json", result)
        if read(folder / "score.json") != result:
            raise ValueError("edited JSON readback differs")
        events = result["events"]
        ascii_tab(folder / "tab.txt", events, result.get("title", ""), row["tuning"], result.get("capo", 0))
        midi_error = midi_export(folder / "performance.mid", events)
        gp_result = gp_export(folder / "tab.gp5", result, row["tuning"])
        audit = {"id": row["id"], "draftSha256": digest(row["score"]), "proposalSha256": digest(run_path),
                 "rulesSha256": digest(__file__), "engineSha256": digest(Path(sys.modules["export_tab"].__file__)),
                 "window": [lo, hi], "edits": actions, "counts": dict(Counter(a["status"] for a in actions)),
                 "verified": {"events": len(events), "notes": sum(len(e["notes"]) for e in events),
                              "unchangedOutsideWindowEvents": len(outside(result)),
                              "midiMaxTimingErrorSeconds": midi_error, "gp5": gp_result},
                 "files": {p.name: digest(p) for p in folder.iterdir()}}
        save(folder / "audit.json", audit)
        destination.mkdir(exist_ok=True)
        for name in ("score.json", "tab.txt", "performance.mid", "tab.gp5", "audit.json"):
            (folder / name).replace(destination / name)
    return audit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    root = Path("/tmp/performance-edit")
    parser.add_argument("--manifest", type=Path, default=root/"manifest.json")
    parser.add_argument("--runs", type=Path, default=root/"runs")
    parser.add_argument("--output", type=Path, default=root/"exports")
    parser.add_argument("--id", action="append")
    args = parser.parse_args()
    rows = read(args.manifest)
    if args.id and set(args.id) - {r["id"] for r in rows}:
        parser.error("unknown clip ID")
    for row in rows:
        if not args.id or row["id"] in args.id:
            audit = export(row, args.runs / (row["id"] + ".json"), args.output / row["id"])
            print(row["id"], audit["counts"], audit["verified"], flush=True)


if __name__ == "__main__":
    main()
