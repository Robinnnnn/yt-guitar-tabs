import assert from 'node:assert/strict';
import test from 'node:test';
import { chordAccents } from '../public/nocturne/glow.js';
import { createPixel, pixelCheers } from '../public/nocturne/pixel.js';

// Leave the first chord isolated, then play five attacks per animation lifetime.
const events = Array.from({length: 72}, (_, i) => {
  const time = i ? 1 + (i - 1) * 0.18 : 0;
  return { time, notes: [1, 2, 3].map(string => ({ string: string + i % 4, start: time })) };
});
const accents = chordAccents(events);

test('Pixel keeps two-note hearts but saves words for three or more strings', () => {
  const hits = [[1, 2], [1, 2, 3], [1, 1, 2], [1, 3, 5, 6]].map((strings, time) => ({
    time, notes: strings.map(string => ({ string, start: time, end: time + 0.3 })),
  }));
  const hearts = chordAccents(hits);
  assert.deepEqual([...hearts.keys()], [0, 1, 2, 3]);
  assert.deepEqual(pixelCheers(hits, hearts, 6).map(c => c.index), [1, 3]);
});

test('Pixel cheers follow three-string chords, spread across nearby gaps and replay consistently', () => {
  const cues = pixelCheers(events, accents, 6, 32);
  assert.deepEqual(cues, pixelCheers(events, accents, 6, 32));
  assert.notDeepEqual(cues, pixelCheers(events, accents, 6, 84));
  assert.deepEqual(cues.map(c => c.index), [...accents.keys()]);
  assert.deepEqual(new Set(cues.map(c => c.gap)), new Set([0, 1, 2, 3, 4, 5, 6]));
  assert.equal(new Set(cues.map(c => c.left)).size, 2);
  const used = new Map();
  for (const [i, cue] of cues.entries()) {
    assert.equal(cue.time, events[cue.index].time);
    assert.ok(!cues.slice(Math.max(0, i - 6), i).some(c => c.word === cue.word));
    assert.ok(cue.time - (used.get(cue.gap) ?? -Infinity) >= 0.88);
    used.set(cue.gap, cue.time);
  }
  assert.equal(cues.filter(c => c.time >= 1 && c.time < 1.82).length, 5);
});

test('Pixel draws every reaction once per shuffle and fits the entire alphabet on a small phone', t => {
  const words = pixelCheers(events, accents, 6, 32).map(c => c.word);
  const set = new Set(words.slice(0, 24));
  assert.equal(set.size, 24);
  for (const word of ['Nice!', 'Great!', 'Super!', 'Wow!', 'Amazing!', 'Excellent!', 'Wonderful!', 'Beautiful!']) {
    assert.ok(set.has(word));
  }
  for (let i = 24; i + 24 <= words.length; i += 24) {
    assert.deepEqual(new Set(words.slice(i, i + 24)), set);
  }

  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  t.after(() => { delete globalThis.document; });
  const tiles = new Set();
  const pixel = createPixel({
    save() {}, restore() {},
    drawImage(tile, x, y, w, h) {
      assert.ok(x >= 0 && x + w <= 320 && y >= 0 && y + h <= 300);
      assert.ok(w > 0 && h > 0);
      tiles.add(tile);
    },
  }, events, accents, 6);
  for (const index of [...accents.keys()].slice(0, 48)) {
    pixel.cheer(events[index].time + 0.17, { head: 112, right: 320, lines: [[]] }, false, 50, 40, 3);
  }
  assert.equal(tiles.size, set.size);
});

test('Pixel words rise, clear the canvas edges, and expire on the recording clock', t => {
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const pixel = createPixel({
    save() {}, restore() {},
    drawImage(tile, x, y, w, h) {
      assert.equal(this.imageSmoothingEnabled, false);
      draws.push({ tile, x, y, w, h });
    },
  }, events, accents, 6);
  const first = accents.keys().next().value;
  const start = events[first].time;
  for (const x of [12, 112, 305]) {
    const layout = { head: x, right: 320, lines: [[]], lightPositions: [{ index: first, x }] };
    const frame = age => {
      pixel.cheer(start + age, layout, true, 51, 40, 2);
      return draws.pop();
    };
    assert.equal(frame(-0.01), undefined);
    const a = frame(0.10), b = frame(0.56);
    assert.ok(b.y < a.y);
    assert.equal(a.tile, b.tile);
    assert.ok(a.x >= 0 && a.x + a.w <= 320 && b.x >= 0 && b.x + b.w <= 320);
    assert.deepEqual(frame(0.10), a);
    assert.equal(frame(0.90), undefined);
  }
  pixel.cheer(1.82, { head: 112, right: 320, lines: [[]] }, false, 51, 40, 2);
  assert.equal(draws.length, 5);
});
