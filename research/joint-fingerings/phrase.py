"""Choose fretted positions under frozen note durations, with the same score in both modes."""
from math import log

from joint import overlap


def choose(notes, choices, joint):
    if not joint:
        strings = [note["string"] for note in notes]
        chosen = {}
        for i, note in enumerate(notes):
            ordered = sorted(choices[i], key=lambda opt: (-opt[2], opt[0] != note["string"], opt[0]))
            for string, fret, _ in ordered:
                if all(j == i or string != strings[j] or not overlap(note, other)
                       for j, other in enumerate(notes)):
                    strings[i] = string
                    chosen[i] = (string, fret)
                    break
        return chosen

    # Two histories with the same string release times have the same legal futures.
    # For equal log scores, prefer fewer edits and use the path as a stable tiebreak.
    states = {(0,) * 6: (0., 0, ())}
    for i, note in enumerate(notes):
        next_states = {}
        for ends, (score, negative_edits, path) in states.items():
            active = tuple(end if end > note["start"] else 0 for end in ends)
            for string, fret, probability in choices[i]:
                if active[string - 1]:
                    continue
                new_ends = list(active)
                new_ends[string - 1] = note["end"]
                key = tuple(new_ends)
                value = (score + log(probability), negative_edits - (string != note["string"]),
                         path + ((string, fret),))
                if key not in next_states or value > next_states[key]:
                    next_states[key] = value
        states = next_states
    return dict(enumerate(max(states.values())[2]))
