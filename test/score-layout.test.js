import assert from 'node:assert/strict';
import test from 'node:test';
import { createScoreCursor, systemsFor } from '../public/score.js';

function passage(number, length, fret = 12) {
  return { number, events: Array.from({ length }, (_, i) => {
    const time = number * 10 + i / 4;
    const notes = [1, 2, 3].map(string => ({string, fret, end: time + 0.15}));
    return {id: number * 100 + i, time, notes};
  }) };
}
const section = [passage(1, 20), passage(2, 10), passage(3, 24)];
const events = section.flatMap(bar => bar.events);
const count = row => row.reduce((total, part) => total + part.events.length, 0);

test('a wrapped passage shares its last row with the next passage', () => {
  const [first, second] = systemsFor(section, 397);
  assert.deepEqual(second.map(part => [part.number, part.continued]), [[1, true], [2, false]]);
  assert.ok(Math.abs(count(first) - count(second)) <= 1);
  assert.equal(second[0].events.at(-1), section[0].events.at(-1));
  assert.equal(second[1].events[0], section[1].events[0]);
});

test('a passage on its own breaks evenly, using narrower columns for single digits', () => {
  for (const [fret, fits] of [[9, 427], [10, 487]]) {
    const bar = passage(1, 20, fret);
    assert.equal(systemsFor([bar], fits).length, 1);
    const rows = systemsFor([bar], fits - 1);
    assert.equal(rows.length, 2);
    assert.ok(Math.abs(count(rows[0]) - count(rows[1])) <= 1);
  }
});

test('wrapping preserves order, whole chords, and one number per passage across screen widths', () => {
  for (const width of [277, 332, 347, 350, 387, 397, 486, 487, 510, 511, 532, 535, 559, 810]) {
    const rows = systemsFor(section, width);
    const parts = rows.flat();
    assert.deepEqual(parts.flatMap(p => p.events), section.flatMap(p => p.events));
    assert.deepEqual(parts.filter(p => !p.continued).map(p => p.number), section.map(b => b.number));
    for (const row of rows) {
      assert.ok(count(row) * 24 + row.length * 7 <= width);
      assert.ok(row.every(part => part.events.length >= 3));
      assert.ok(row.slice(1).every(part => !part.continued));
    }
  }
});

test('empty measures and sections survive reflow', () => {
  assert.deepEqual(systemsFor([], 347), []);
  const empty = { number: 1, events: [] };
  assert.deepEqual(systemsFor([empty], 347), [[{ ...empty, continued: false }]]);
});

test('a rest clears the highlight without moving playback back to the start of a wrapped passage', () => {
  for (const width of [347, 397]) {
    const buttons = new Map();
    systemsFor(section, width).forEach((row, index) => {
      for (const event of row.flatMap(part => part.events)) {
        const classes = new Set();
        buttons.set(event.id, {
          row: index,
          classes,
          classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
          attributes: new Map(),
          setAttribute(name, value) { this.attributes.set(name, value); },
          removeAttribute(name) { this.attributes.delete(name); }
        });
      }
    });
    const cursor = createScoreCursor(buttons);
    const at = time => {
      const event = events.findLast(e => e.time <= time);
      return cursor.setActive(event.id, event.notes.some(note => note.end >= time));
    };

    assert.equal(at(35.01), true);
    const chord = cursor.position;
    const first = section[2].events[0];
    assert.ok(chord.row > buttons.get(first.id).row);
    assert.ok(chord.classes.has('active'));
    assert.equal(at(35.2), false);
    assert.equal(cursor.position, chord);
    assert.ok(!chord.classes.has('active'));
    assert.ok(!chord.attributes.has('aria-current'));
    assert.equal(at(35.25), true);
    assert.equal(cursor.position.row, chord.row);
    assert.equal(cursor.position.attributes.get('aria-current'), 'true');

    // Seeking directly into the gap and back into the same note must
    // restore its highlight without changing the row.
    assert.equal(at(35.2), true);
    assert.equal(cursor.position, chord);
    assert.equal(at(35.1), false);
    assert.ok(chord.classes.has('active'));
    assert.equal(cursor.setActive(null), true);
    assert.equal(cursor.position, null);
    assert.ok(!chord.classes.has('active'));
  }
});
