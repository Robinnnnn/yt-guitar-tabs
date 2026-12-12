import assert from 'node:assert/strict';
import test from 'node:test';
import { bandHues, createBands } from '../public/nocturne/bands.js';

function renderer(t, events) {
  const gradient = { addColorStop() {} };
  const pen = {
    translate() {}, scale() {}, fillRect() {},
    createLinearGradient: () => gradient, createRadialGradient: () => gradient,
  };
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const bands = createBands({
    globalAlpha: 1,
    save() {},
    restore() { this.globalAlpha = 1; },
    drawImage(tile, x, y, width, height) {
      draws.push({ tile, alpha: this.globalAlpha, x, right: x + width, center: y + height / 2, height });
    },
  });
  const lightPositions = events.map((_, index) => ({ index, x: 35 + index * 40 }));
  return (time, head = 137, reduced = false) => {
    const active = events.findLastIndex(event => event.time <= time);
    bands.draw(time, events, { active, lightPositions, head }, s => s * 36, 36, 14.8, 390,
      note => bandHues[note.string - 1], reduced);
    return draws.splice(0);
  };
}

function centeredAt(strip, head) {
  return strip.x < head && strip.right > head && Math.abs((strip.x + strip.right) / 2 - head) < 0.001;
}

test('a seven-string chord lights every wire on both sides of the cursor and replays identically', t => {
  const notes = bandHues.map((_, i) => ({ string: i + 1, dynamics: i * 16, end: 1 }));
  const draw = renderer(t, [{ time: 0, notes }]);
  assert.ok(draw(0).some(d => d.x < 0));
  const first = draw(0.08);
  const strips = first.filter(d => d.height > 36).sort((a, b) => a.center - b.center);
  assert.equal(new Set(strips.map(d => d.tile)).size, 7);
  strips.forEach(({ center, alpha }, i) => {
    assert.ok(Math.abs(center - 36 * (i + 1)) < 0.001);
    if (i) assert.ok(alpha > strips[i - 1].alpha);
  });
  assert.equal(strips.length, 7);
  assert.ok(strips.every(d => centeredAt(d, 137)));
  const glints = first.filter(d => d.height === 4);
  assert.equal(glints.filter(d => d.right <= 137).length, 7);
  assert.equal(glints.filter(d => d.x >= 137).length, 7);
  const later = draw(0.6, 245);
  assert.equal(later.length, 7);
  assert.ok(later.every(d => centeredAt(d, 245) && d.alpha < first[0].alpha));
  assert.deepEqual(draw(1.1), []);
  assert.deepEqual(draw(0.08), first);
});

test('reduced motion holds steady without shimmer and a re-pluck damps the old string', t => {
  const draw = renderer(t, [
    { time: 0, notes: [{ string: 4, end: 2 }] },
    { time: 1, notes: [{ string: 4, end: 1.2 }] },
  ]);
  const still = draw(0.01, 35, true);
  assert.equal(still.length, 1);
  assert.deepEqual(draw(0.9, 35, true), still);
  assert.deepEqual(draw(1.4), []);
});

test('the ribbon extends inward at either edge without lighting future strings', t => {
  const draw = renderer(t, [
    { time: 1, notes: [{ string: 2, end: 2 }] },
    { time: 2, notes: [{ string: 3, end: 3 }] },
  ]);
  assert.deepEqual(draw(0, 0), []);
  for (const head of [0, 390]) {
    const strips = draw(1.5, head, true);
    assert.equal(strips.length, 1);
    const [strip] = strips;
    assert.equal(strip.center, 72);
    assert.ok(centeredAt(strip, head));
  }
});
