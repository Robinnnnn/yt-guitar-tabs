"""Write research exports for six- and seven-string scores."""

import pretty_midi
from export_tab import write_gp5


def write_outputs(folder, title, artist, url, events, tuning, capo, frets):
    labels = [pretty_midi.note_number_to_name(p - capo) for p in tuning]
    lines = [
        title,
        artist,
        url,
        "Tuning, low to high: " + " ".join(reversed(labels)),
        f"Capo: {capo}; fret numbers are relative to the capo.",
        "Times are seconds from the start of the source. Stacked numbers sound together.",
        "",
    ]
    for start in range(0, len(events), 12):
        block = events[start : start + 12]
        times = [f"{e['time']:.2f}" for e in block]
        lines.append("sec  " + " ".join(times))
        for string, label in enumerate(labels, 1):
            values = [
                next((str(n["fret"]) for n in e["notes"] if n["string"] == string), "-")
                for e in block
            ]
            lines.append(
                f"{label:3} |"
                + "".join(v.ljust(len(t) + 1, "-") for t, v in zip(times, values))
                + "|"
            )
        lines.append("")
    (folder / "tab.txt").write_text("\n".join(lines) + "\n")
    midi = pretty_midi.PrettyMIDI(resolution=960)
    strings = [
        pretty_midi.Instrument(25, name=f"Guitar string {i}")
        for i in range(1, len(tuning) + 1)
    ]
    for e in events:
        for n in e["notes"]:
            strings[n["string"] - 1].notes.append(
                pretty_midi.Note(n["velocity"], n["pitch"], n["start"], n["end"])
            )
    midi.instruments.extend(g for g in strings if g.notes)
    midi.write(str(folder / "performance.mid"))
    reloaded = pretty_midi.PrettyMIDI(str(folder / "performance.mid"))
    actual = sorted(
        (g.name, n.pitch, n.start, n.end) for g in reloaded.instruments for n in g.notes
    )
    expected = sorted(
        (g.name, n.pitch, n.start, n.end) for g in strings for n in g.notes
    )
    if len(actual) != len(expected) or any(
        a[:2] != b[:2] or abs(a[2] - b[2]) > 0.001 or abs(a[3] - b[3]) > 0.001
        for a, b in zip(actual, expected)
    ):
        raise ValueError("MIDI pitch or timing verification failed")
    write_gp5(folder / "tab.gp5", title, artist, url, events, tuning, capo, frets)
