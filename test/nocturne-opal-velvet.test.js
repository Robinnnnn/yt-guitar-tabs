import assert from 'node:assert/strict';
import test from 'node:test';
import { createOpalVelvet } from '../public/nocturne/opal-velvet.js';

function renderer(t) {
  const gradient = { addColorStop() {} };
  globalThis.document = {
    createElement() {
      const tile = { arcs: 0 };
      tile.getContext = () => ({
        translate() {}, scale() {}, fillRect() {}, beginPath() {}, fill() {}, stroke() {},
        arc() { tile.arcs++; },
        createLinearGradient: () => gradient, createRadialGradient: () => gradient,
      });
      return tile;
    },
  };
  t.after(() => { delete globalThis.document; });
  const draws = [];
  const renderer = createOpalVelvet({
    globalAlpha: 1,
    save() {},
    restore() { this.globalAlpha = 1; },
    drawImage(tile, x, y, width, height) {
      draws.push({ tile, x, right: x + width, y, height, alpha: this.globalAlpha });
    },
  });
  return (effect, level, hue, travel = 0, reduced = false, noteX = 112) => {
    renderer.backdrop(effect, 137, 214, 214, 390, level, reduced);
    renderer.hit(effect, noteX, 321, 10, { level, travel, reduced }, 1, hue);
    return draws.splice(0);
  };
}

test('Velvet extends a short distance past the playhead, independent of the fret and attack travel', t => {
  const draw = renderer(t);
  const tiles = new Set();
  for (const hue of [null, 332, 203]) {
    const peak = draw('velvet', 1, hue);
    assert.equal(peak.length, 1);
    const [pool] = peak;
    tiles.add(pool.tile);
    assert.equal(pool.tile.arcs, 0);
    assert.ok(pool.x < 112 && pool.right > 137 && pool.right <= 157);
    assert.equal(pool.y + pool.height / 2, 321);
    assert.deepEqual(draw('velvet', 1, hue, 1, false, 37), peak);
    assert.deepEqual(draw('velvet', 1, hue, 1, true), peak);
    const [tail] = draw('velvet', 0.2, hue);
    assert.ok(tail.alpha > 0 && tail.alpha < pool.alpha);
    assert.equal(tail.tile, pool.tile);
    assert.deepEqual(draw('velvet', 0, hue), []);
  }
  assert.equal(tiles.size, 3);
});

test('Opal keeps a quiet, steady halo and a single centered ring under the chord ribbon', t => {
  const draw = renderer(t);
  const chord = draw('opal', 1);
  assert.equal(chord.length, 3);
  const [ribbon, halo, ring] = chord;
  assert.equal(ribbon.y, 214);
  assert.equal(ribbon.height, 214);
  assert.equal(ring.tile.arcs, 1);
  assert.equal(ring.right - ring.x, ring.height);
  assert.ok(halo.alpha < ring.alpha);
  for (const tile of [halo, ring]) {
    assert.equal((tile.x + tile.right) / 2, 112);
    assert.equal(tile.y + tile.height / 2, 321);
  }
  assert.deepEqual(draw('opal', 1, null, 1, true), chord);
  const [quiet] = draw('opal', 0.33);
  assert.ok(quiet.alpha < ribbon.alpha / 5);
  assert.equal(quiet.tile, ribbon.tile);
  assert.deepEqual(draw('opal', 0), []);
});
