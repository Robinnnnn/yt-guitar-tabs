"""Write the engine's text, MIDI and GP5 formats for a guitar of another string count."""

import pretty_midi


def write_outputs(folder, score, tuning, capo, frets, write_gp5):
    labels = [pretty_midi.note_number_to_name(p - capo) for p in tuning]
    title, artist, source = (score[k] for k in ("title", "artist", "source"))
    lines = [
        title,
        artist,
        source,
        "Tuning, low to high: " + " ".join(reversed(labels)),
        f"Capo: {capo}; fret numbers are relative to the capo.",
        "Times are seconds from the start of the source. Stacked numbers sound together.",
        "",
    ]
    events = score["events"]
    tracks = [
        pretty_midi.Instrument(25, name=f"Guitar string {i + 1}")
        for i in range(len(tuning))
    ]
    for start in range(0, len(events), 12):
        block = events[start : start + 12]
        times = [f"{e['time']:.2f}" for e in block]
        lines.append("sec  " + " ".join(times))
        frets_by_string = []
        for e in block:
            frets_by_string.append({n["string"]: str(n["fret"]) for n in e["notes"]})
            for n in e["notes"]:
                tracks[n["string"] - 1].notes.append(
                    pretty_midi.Note(n["velocity"], n["pitch"], n["start"], n["end"])
                )
        for s, name in enumerate(labels, 1):
            cells = [
                row.get(s, "-").ljust(len(t) + 1, "-")
                for row, t in zip(frets_by_string, times, strict=True)
            ]
            lines.append(f"{name:3} |{''.join(cells)}|")
        lines.append("")
    (folder / "tab.txt").write_text("\n".join(lines) + "\n")
    midi = pretty_midi.PrettyMIDI(resolution=960)
    midi.instruments.extend(t for t in tracks if t.notes)
    midi.write(str(folder / "performance.mid"))
    restored = pretty_midi.PrettyMIDI(str(folder / "performance.mid"))

    def signature(instruments):
        return sorted(
            (t.name, n.pitch, n.start, n.end) for t in instruments for n in t.notes
        )

    for a, b in zip(signature(tracks), signature(restored.instruments), strict=True):
        if a[:2] != b[:2] or abs(a[2] - b[2]) > 0.001 or abs(a[3] - b[3]) > 0.001:
            raise ValueError("Exported MIDI differs from the predicted note or timing")
    write_gp5(folder / "tab.gp5", title, artist, source, events, tuning, capo, frets)
