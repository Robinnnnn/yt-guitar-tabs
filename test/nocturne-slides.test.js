import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutScore, makeLines, slideColumns } from '../public/nocturne/navigation.js';

test('a fast four-string slide has room for four strokes, even at double-digit frets', () => {
  const chord = (time, fret, mark) => ({
    time,
    notes: [1, 2, 4, 6].map(string => ({string, fret, ...(mark && {slide_to_fret: fret + 1})})),
  });
  const events = [chord(1, 9, true), chord(1.05, 10), chord(1.4, 11)];
  for (const [width, size] of [[320, 12], [390, 15], [1280, 26]]) {
    const slides = slideColumns(events, width, size, false);
    assert.equal(slides.size, 1);
    assert.deepEqual(slides.get(0).marks.map(m => m.string), [1, 2, 4, 6]);
    const frame = t => layoutScore(events, makeLines(events), 0, t, 1, false, width, null, slides);
    assert.equal(frame(1).active, 0);
    const { head, lines, active } = frame(1.05);
    assert.equal(active, 1);
    const [start, end] = lines[0];
    assert.equal(end.x, head);
    assert.ok(end.x - start.x >= 1.79 * size);
    for (const mark of slides.get(0).marks) {
      assert.equal(mark.direction, 1);
      assert.ok(mark.center > size * 0.65 && end.x - start.x - mark.center > size * 0.91);
    }
  }
});

test('a slide follows its own string with no guessing across a reattack', () => {
  const events = [
    {time: 1, notes: [{string: 1, fret: 7, slide_to_fret: 5}, {string: 2, fret: 7, slide_to_fret: 5}]},
    {time: 1.1, notes: [{string: 2, fret: 6}]},
    {time: 1.5, notes: [{string: 1, fret: 5}, {string: 2, fret: 5}, {string: 3, fret: 3, slide_to_fret: 4}]},
  ];
  const slides = slideColumns(events, 390, 15, false);
  assert.equal(slides.size, 1);
  assert.equal(slides.get(0).offset, 0);
  assert.deepEqual(slides.get(0).marks.map(m => [m.string, m.direction]), [[1, -1]]);
});
