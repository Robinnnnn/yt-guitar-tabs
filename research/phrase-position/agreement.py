"""Accept a shared whole-chord correction only if every ringing note stays playable."""
from map_positions import apply


def agreed(events, conservative, phrase):
    baseline = [tuple((n['string'], n['fret']) for n in event['notes']) for event in events]
    options = [(grip, None) for grip in baseline]
    shared = []
    for i, (left, right, base) in enumerate(zip(conservative, phrase, baseline, strict=True)):
        left = tuple(map(tuple, left))
        right = tuple(map(tuple, right))
        if left == right and left != base:
            shared.append((0, 0, i, left))
    return apply(events, options, shared)
