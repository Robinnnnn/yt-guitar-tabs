import assert from 'node:assert/strict';
import test from 'node:test';
import { crystalSpin } from '../public/nocturne/snowfall.js';

test('Snowfall slows in either direction and keeps turning through a long fade', () => {
  for (const turn of [-0.6, 0.6]) {
    const motion = { angle: 0.3, turn, duration: 0.4 };
    const at = (age, reduced = false) => crystalSpin(motion, { age, reduced });
    const rotation = age => Math.sign(turn) * (at(age + 0.1) - at(age));
    assert.equal(at(0), motion.angle);
    assert.ok(rotation(0) > rotation(0.4));
    assert.ok(rotation(0.4) > rotation(3.9));
    assert.ok(rotation(3.9) > 0.04);
    assert.equal(at(0, true), at(4, true));
  }
});
