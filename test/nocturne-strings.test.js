import assert from 'node:assert/strict';
import test from 'node:test';
import { createStrings } from '../public/nocturne/strings.js';
import { chordAccents, glowFrame } from '../public/nocturne/glow.js';

function renderer(t) {
  const pen = {
    translate() {}, scale() {}, fillRect() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const draw = createStrings({
    globalAlpha: 1,
    save() {},
    restore() { this.globalAlpha = 1; },
    drawImage(tile, x, y, w, h) {
      draws.push({ alpha: this.globalAlpha, tile, x, y, w, h });
    },
  });
  return (hits, accents = new Map()) => {
    draw(137, s => 36 * s, 12, hits, n => n.string * 30, accents);
    return draws.splice(0);
  };
}

test('Strings changes brightness alone through attack, sustain, release and seek', t => {
  const render = renderer(t);
  const note = { string: 2 };
  const sample = (age, strength = 1, reduced = false) =>
    render([{ note, x: 137 - 180 * age, frame: glowFrame(age, 1, true, reduced), strength }]);
  const [peak] = sample(0.04);
  assert.equal(peak.x + peak.w / 2, 137);
  assert.equal(peak.y + peak.h / 2, 72);
  assert.ok(peak.w / 2 > 14 * 12);
  assert.ok(peak.h > 2 * 12 && peak.h < 36);
  for (const frame of [sample(0), sample(0.2), sample(0.89), sample(0.04, 0.4)]) {
    const [{ alpha }] = frame;
    assert.ok(alpha > 0 && alpha < peak.alpha);
    assert.deepEqual(frame, [{ ...peak, alpha }]);
  }
  assert.deepEqual(sample(1.09), []);
  assert.deepEqual(sample(0.04), [peak]);
  assert.deepEqual(sample(0, 1, true), sample(0.77, 1, true));
});

test('a rolled chord lifts only its own strings once the last note sounds', t => {
  const render = renderer(t);
  const notes = [1, 2, 3].map(string => ({ string }));
  const events = notes.map((note, i) => ({ time: [0, 0.3, 0.34][i], notes: [note] }));
  const accents = chordAccents(events);
  const hits = notes.map((note, index) => ({
    index, note, strength: 1, frame: glowFrame(0.4 - events[index].time, 1, true, false),
  }));
  const plain = render(hits);
  assert.deepEqual(render(hits.slice(0, 2), accents), plain.slice(0, 2));
  const chord = render(hits, accents);
  assert.equal(chord.length, 3);
  assert.deepEqual(chord[0], plain[0]);
  for (const i of [1, 2]) {
    assert.ok(chord[i].alpha > plain[i].alpha);
    assert.deepEqual(chord[i], { ...plain[i], alpha: chord[i].alpha });
  }
});
