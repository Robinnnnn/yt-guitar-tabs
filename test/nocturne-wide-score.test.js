import assert from 'node:assert/strict';
import test from 'node:test';
import { fretSize, layoutScore, makeLines, scrubTime } from '../public/nocturne/navigation.js';

test('Cinema caps the fret size and leaves space between adjacent strings', () => {
  for (const width of [649, 900, 1296, 1600]) {
    for (const height of [190, 270, 320]) {
      for (const strings of [6, 7]) {
        const step = height / (strings + 1.55);
        const size = fretSize(step, width, 1, true);
        assert.ok(size <= 26 && size <= step * 0.8 && size >= 17);
      }
    }
  }
  assert.equal(fretSize(40, 390, 1, false), 390 * 0.038);
});

test('a wider tab gains lookahead and stays under the pointer through a drag', () => {
  const events = Array.from({ length: 61 }, (_, i) => ({ time: i / 10 }));
  const starts = makeLines(events);
  for (const width of [390, 649, 1296, 1600]) {
    for (const moving of [false, true]) {
      const layout = time => layoutScore(events, starts, 0, time, 1, moving, width, moving ? time - 1 : null);
      const view = layout(1);
      const x = v => v.lines[0].find(p => p.index === 10).x;
      if (!moving && width >= 1296) {
        assert.ok(events[view.lines[0].at(-1).index].time >= 4.2);
        assert.equal(scrubTime(1, -262, width, 6), 2);
      }
      const after = layout(scrubTime(1, -40, width, 6, moving));
      assert.ok(Math.abs(x(after) - x(view) + 40) < 0.001);
    }
  }
});
