import assert from 'node:assert/strict';
import test from 'node:test';
import { createGlowRenderer } from '../public/nocturne/glow.js';

test('Bloom fades to clear inside both score edges without shrinking the fret orb', t => {
  const pen = {
    translate() {}, scale() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const { drawGlow: draw } = createGlowRenderer({
    globalAlpha: 1, save() {}, restore() {},
    drawImage(tile, x, y, w, h) { draws.push({ x, y, w, h }); },
  });
  for (const [width, height, strings] of [[390, 224, 7], [320, 174, 6], [430, 420, 7]]) {
    const step = height / (strings + 1.55);
    const radius = Math.min(step * 0.47, width * 0.038 * 0.86);
    for (const y of [step * 1.275, height / 2, height - step * 1.275]) {
      draws.length = 0;
      draw('bloom', 137, y, radius, 274, { fret: 4 }, { level: 1, travel: 1 }, 1, [], height);
      const halo = draws[0], core = draws.at(-1);
      assert.ok(halo.y > 0 && halo.y + halo.h < height);
      assert.equal(halo.w, halo.h);
      assert.ok(Math.abs(halo.y + halo.h / 2 - y) < 1e-6);
      assert.equal(core.w, radius * 2);
      assert.equal(core.h, radius * 2);
      if (y === height / 2) assert.equal(halo.w, 11 * radius);
    }
  }
});
