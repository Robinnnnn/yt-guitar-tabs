"""Score locked ASCII exports against independently timed reference tablature."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[2]
ALIGN = runpy.run_path(str(ROOT / 'scripts/benchmark-guitarset.py'))['align']


def read_tab(folder, score):
    blocks = [block for block in (folder / 'tab.txt').read_text().strip().split('\n\n')
              if block.startswith('sec  ')]
    decoded = []
    for block in blocks:
        clocks, *lines = block.splitlines()
        assert len(lines) == 6
        timestamps = clocks.split()[1:]
        notes = [[] for _ in timestamps]
        for string, line in enumerate(lines, 1):
            body = line.split('|')[1]
            for j, clock in enumerate(timestamps):
                cell, body = body[:len(clock)+1], body[len(clock)+1:]
                if cell[0] != '-':
                    notes[j].append((string, int(cell.rstrip('-'))))
            assert not body
        decoded.extend(zip(timestamps, notes))
    actual = {}
    for (clock, notes), event in zip(decoded, score, strict=True):
        assert clock == f"{event['time']:.2f}"
        assert sorted(notes) == sorted((n['string'], n['fret']) for n in event['notes'])
        by_string = dict(notes)
        for slot, note in enumerate(event['notes']):
            actual[event['id'], slot] = (note['string'], by_string[note['string']])
    return actual


def metrics(folder, refs, positions):
    lock = json.loads((folder / 'lock.json').read_text())
    modes = ('none', 'video', 'swapped')
    positions_by_mode = {}
    for mode in modes:
        path = folder / mode
        for name, sha in lock[mode].items():
            assert hashlib.sha256((path / name).read_bytes()).hexdigest() == sha
        events = json.loads((path / 'score.json').read_text())
        stub = [(e['id'], n['pitch'], n['start'], n['end']) for e in events for n in e['notes']]
        if mode == 'none':
            frozen = stub
        else:
            assert frozen == stub
        positions_by_mode[mode] = read_tab(path, events)
    pred, target = defaultdict(list), defaultdict(list)
    for e in events:
        for j,n in enumerate(e['notes']):
            pred[n['pitch']].append((n['start'], (e['id'], j)))
    for j,r in enumerate(refs):
        target[r['pitch']].append((r['start'], j))
    pairs = {key:refs[j] for p in pred for (_,j),(_,key) in ALIGN(target[p], pred[p])}
    counts = Counter(detected=len(frozen), aligned=len(pairs), references=len(refs), attacks=len(events),
                     clear=sum(p['choice']!='unclear' for p in positions))
    for key in positions_by_mode['none']:
        base = positions_by_mode['none'][key]
        note = pairs.get(key)
        for mode in ('video','swapped'):
            new = positions_by_mode[mode][key]
            counts[mode+'Changed'] += base != new
            if note is None:
                counts[mode+'UnalignedChanges'] += base != new
                continue
            ref = note['string'], note['fret']
            correct_base, correct_new = base == ref, new == ref
            counts[mode+'Correct'] += correct_new
            counts[mode+'Fixes'] += correct_new and not correct_base
            counts[mode+'Spoils'] += correct_base and not correct_new
            if mode == 'video':
                counts['baselineCorrect'] += correct_base
                counts['referenceOpen'] += ref[1] == 0
                counts['openCorrectBefore'] += ref[1] == 0 and correct_base
                counts['openCorrectAfter'] += ref[1] == 0 and correct_new
    for mode in ('video', 'swapped'):
        for field in ('Changed', 'UnalignedChanges', 'Correct', 'Fixes', 'Spoils'):
            counts.setdefault(mode + field, 0)
    for field in ('baselineCorrect', 'referenceOpen', 'openCorrectBefore', 'openCorrectAfter'):
        counts.setdefault(field, 0)
    return dict(counts)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('predictions', type=Path)
    ap.add_argument('annotations', type=Path, help='JSON mapping song IDs to lists of start, pitch, string, fret')
    ap.add_argument('positions', type=Path)
    ap.add_argument('output', type=Path)
    args = ap.parse_args()
    refs = json.loads(args.annotations.read_text())['songs']
    results = {}
    for key, notes in refs.items():
        visual = json.loads((args.positions / key / 'positions.json').read_text())
        results[key] = metrics(args.predictions / key, notes, visual)
    args.output.write_text(json.dumps(results, indent=2) + '\n')


if __name__ == '__main__':
    main()
