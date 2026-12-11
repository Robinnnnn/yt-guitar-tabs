"""Compare edited exports and their drafts on the same reference notes, offline."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[2]
align = runpy.run_path(str(ROOT / 'scripts/benchmark-guitarset.py'))['align']


def read(path):
    return json.loads(Path(path).read_bytes())


def positions(note):
    return note['string'], note['fret']


def compare(reference, events, start, end):
    draft = [n for e in events for n in e['notes'] if start <= n['start'] < end]
    truth_by_pitch, output_by_pitch = defaultdict(list), defaultdict(list)
    for i, note in enumerate(reference):
        truth_by_pitch[note['pitch']].append((note['start'], i))
    for i, note in enumerate(draft):
        output_by_pitch[note['pitch']].append((note['start'], i))
    pairs = {i: draft[j] for pitch, refs in truth_by_pitch.items()
             for (_, i), (_, j) in align(refs, output_by_pitch[pitch])}
    exact = {i for i, n in pairs.items() if 'string' in reference[i] and positions(n) == positions(reference[i])}
    touch = {i for i in exact if reference[i].get('harmonic_touch_fret') is not None
             and reference[i]['harmonic_touch_fret'] == pairs[i].get('harmonic_touch_fret')}
    return {'notes': len(draft), 'pitchMatches': len(pairs), 'missingFromExport': len(reference) - len(pairs),
            'unmatchedInExport': len(draft) - len(pairs), 'stringFretMatches': len(exact),
            'touchMatches': len(touch)}, set(pairs), exact


def evaluate(manifest, ref_dir, export_dir):
    result = []
    for row in manifest:
        ident, lo, hi = row['id'], row['start'], row['end']
        target = [n for n in read(ref_dir / (ident + '.json'))
                  if lo <= n['start'] < hi and n.get('eligible', True)]
        if not target:
            raise ValueError(f'{ident} has no scorable reference notes')
        before_events = read(row['score'])['events']
        after_events = read(export_dir / ident / 'score.json')['events']
        before, _, prior = compare(target, before_events, lo, hi)
        after, _, new = compare(target, after_events, lo, hi)
        # Performance-aligned MIDI can cover notes without an unambiguous TAB position.
        midi_path = ref_dir / 'source' / ident / 'timed-pitch-reference.json'
        pitches = [n for n in read(midi_path) if lo <= n['start'] < hi] if midi_path.exists() else target
        before_pitch, prior_pitches, _ = compare(pitches, before_events, lo, hi)
        after_pitch, new_pitches, _ = compare(pitches, after_events, lo, hi)
        for key in ('pitchMatches', 'missingFromExport', 'unmatchedInExport'):
            before[key], after[key] = before_pitch[key], after_pitch[key]
        result.append({'id': ident, 'referencePitchNotes': len(pitches), 'referencePositionNotes': len(target),
                       'labeledTouches': sum(n.get('harmonic_touch_fret') is not None for n in target),
                       'before': before, 'after': after, 'pitchRecovered': len(new_pitches-prior_pitches),
                       'pitchLost': len(prior_pitches-new_pitches), 'placementsFixed': len(new-prior),
                       'placementsSpoiled': len(prior-new)})
    return result


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('manifest', 'reference_dir', 'exports', 'out'):
        p.add_argument(arg,type=Path)
    args=p.parse_args()
    out=evaluate(read(args.manifest),args.reference_dir,args.exports)
    args.out.write_text(json.dumps(out,indent=2)+'\n')
