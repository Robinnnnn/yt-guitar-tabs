import assert from 'node:assert/strict';
import test from 'node:test';
import { createGlowRenderer, glimmerPattern, glimmerPower } from '../public/nocturne/glow.js';

test('secondary glints brighten gradually, then take longer to fade back to zero', () => {
  const note = { string: 1, start: 0, fret: 5, dynamics: 100 };
  for (let seed = 1; seed <= 48; seed++) {
    const pattern = glimmerPattern(note, [note], seed);
    for (const f of pattern.flecks.slice(0, pattern.glimmerCount)) {
      assert.ok(f.rise >= 0.12 && f.fade >= 0.36 && f.fade > f.rise);
      assert.equal(glimmerPower(-0.01, f), 0);
      assert.equal(glimmerPower(0, f), 0);
      assert.equal(glimmerPower(f.rise / 2, f), 0.5);
      assert.equal(glimmerPower(f.rise, f), 1);
      assert.ok(glimmerPower(f.rise + 0.2, f) > 0.4);
      assert.equal(glimmerPower(f.rise + f.fade, f), 0);
    }
  }
});

function renderer(t) {
  const pen = {
    translate() {}, scale() {}, fillRect() {}, beginPath() {}, moveTo() {}, fill() {}, arc() {},
    rotate() {}, bezierCurveTo() {}, createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const context = {
    globalAlpha: 1, save() {}, restore() { this.globalAlpha = 1; }, translate() {},
    drawImage(tile, x, y, w, h) { draws.push({ x: x + w / 2, y: y + h / 2, alpha: this.globalAlpha }); },
  };
  return { draws, ...createGlowRenderer(context) };
}

test('all accented strings glint on the attack, with a softer staggered shimmer afterward', t => {
  const { draws, drawGlimmers } = renderer(t);
  const notes = [100, 86, 64, 100].map((dynamics, i) => ({ string: i + 1, fret: 3, start: 1, dynamics }));
  const frame = age => {
    draws.length = 0;
    drawGlimmers(1 + age, [{ time: 1, notes }], [{ index: 0, x: 100 }], string => string * 50, 10, () => 214);
    // Each sparkle is a diffuse halo and a white point.
    return draws.filter((_, i) => i % 2);
  };
  assert.deepEqual(frame(-0.001), []);
  const onset = frame(0);
  assert.deepEqual(onset.map(d => d.alpha), [1, 0.86, 1]);
  assert.deepEqual(onset.map(d => Math.round(d.y / 50)), [1, 2, 4]);
  assert.ok(frame(1 / 30).some(d => d.alpha > 0.96));
  const later = frame(0.24);
  assert.ok(later.length > onset.length);
  assert.ok(later.every(d => d.alpha <= 0.75));
  assert.deepEqual(frame(0), onset);
});

test('soft notes get the rim reflection at onset without a delayed brightness peak', t => {
  const { draws, drawGlow } = renderer(t);
  const notes = [1, 2, 3, 4].map(string => ({ string, fret: 3, start: 0, dynamics: 40 }));
  const rim = age => {
    draws.length = 0;
    drawGlow('glimmer', 100, 100, 10, 214, notes[0], { level: 1, travel: 1, age }, 0.6, notes, 200);
    return draws.at(-1).alpha;
  };
  assert.ok(rim(0) > rim(0.09) && rim(0.09) > rim(0.21));
});

test('sparkles stay near their fret through a reattack and retrace the fade on seek', t => {
  const { draws, drawGlimmers } = renderer(t);
  const events = [100, 30].map((dynamics, i) => ({
    time: i * 0.12, notes: [{ string: 3, fret: 2, start: i * 0.12, end: i * 0.12 + 0.1, dynamics }],
  }));
  const frame = age => {
    draws.length = 0;
    drawGlimmers(age, events, [{ index: 0, x: 65 }, { index: 1, x: 115 }], () => 80, 10, () => 214);
    return draws.slice();
  };
  assert.deepEqual(frame(-0.01), []);
  const early = frame(0.23), late = frame(0.46);
  assert.ok(early.length && late.length);
  for (const d of late) {
    assert.ok(Math.abs(d.x - 65) < 29);
    assert.ok(early.some(e => Math.abs(e.x - d.x) < 0.001 && Math.abs(e.y - d.y) < 1));
  }
  assert.deepEqual(frame(1.12), []);
  assert.deepEqual(frame(0.23), early);
});
