"""Reproduce the two-excerpt experiment using only the Python standard library."""
import csv
import json
from pathlib import Path
from collections import defaultdict

from joint import overlap, solve
from phrase import choose


def prepare(rows):
    notes, votes, options = [], {}, []
    for i, row in enumerate(rows):
        string, fret, pitch = (int(row[k]) for k in ('string', 'fret', 'pitch'))
        notes.append(dict(start=float(row['start']), end=float(row['end']), string=string, fret=fret, pitch=pitch))
        options.append([(string, fret, 1.)])
        choice, baseline = row['winner'], row['baseline']
        if not choice or choice == 'unclear' or fret == 0:
            continue
        positions = json.loads(row['options'])
        probs = json.loads(row['probabilities'])
        assert positions[baseline] == [string, fret]
        target_string, target_fret = positions[choice]
        if not target_fret:
            continue
        options[i] = [(s, f, probs[k]) for k, (s, f) in positions.items() if f and probs[k] > 0]
        lead = probs[choice] - max(p for k, p in probs.items() if k != choice)
        if choice != baseline and lead > 0:
            votes[i] = dict(string=target_string, fret=target_fret,
                            strength='strong' if probs[choice] >= .5 and lead >= .10 else 'weak',
                            margin=probs[choice] - probs[baseline])
    return notes, votes, options


def replay(rows):
    notes, votes, options = prepare(rows)
    baseline = {i: (n['string'], n['fret']) for i, n in enumerate(notes)}
    arms = {'audio': baseline}
    for mode in ('greedy', 'strict', 'linked'):
        moves = solve(notes, votes, mode)
        arms[mode] = baseline | {i: (votes[i]['string'], votes[i]['fret']) for i in moves}
    for mode in ('chronological', 'joint'):
        arms['all-' + mode] = choose(notes, options, mode == 'joint')
    # Consult authored string and fret only after every arm has selected positions.
    truth = {i: (int(r['reference_string']), int(r['reference_fret']))
             for i, r in enumerate(rows) if r['reference_string']}
    for mode, positions in arms.items():
        assert positions.keys() == baseline.keys()
        for i, (s, f) in positions.items():
            assert (64, 59, 55, 50, 45, 40)[s-1] + f == notes[i]['pitch']
            assert all(s != positions[j][0] or not overlap(notes[i], notes[j]) for j in range(i))
        correct = sum(positions[i] == ref for i, ref in truth.items())
        gains = sum(positions[i] == ref != baseline[i] for i, ref in truth.items())
        losses = sum(positions[i] != ref == baseline[i] for i, ref in truth.items())
        yield mode, len(truth), correct, gains, losses


if __name__ == '__main__':
    songs = defaultdict(list)
    with Path(__file__).with_name('attacks.csv').open() as f:
        for row in csv.DictReader(f):
            songs[row['excerpt']].append(row)
    print('excerpt,mode,aligned,exact,gains,losses')
    for name, rows in songs.items():
        for result in replay(rows):
            print(name, *result, sep=',')
