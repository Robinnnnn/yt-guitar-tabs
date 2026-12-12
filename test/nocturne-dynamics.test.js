import assert from 'node:assert/strict';
import test from 'node:test';
import { noteDynamics } from '../scripts/nocturne-dynamics.mjs';

const rate = 12000;
const audio = () => new Float32Array(rate);
function tone(samples, time, hz, amplitude, duration = 0.1) {
  for (let i = 0; i < duration * rate; i++) {
    samples[Math.round(time * rate) + i] += amplitude * Math.sin(2 * Math.PI * hz * i / rate);
  }
}

test('relative attack levels follow recorded amplitude and replay identically', () => {
  const samples = audio();
  const events = [0, 0.3, 0.6].map(time => ({ time, notes: [{ pitch: 69 }] }));
  tone(samples, 0, 440, 0.3);
  tone(samples, 0.3, 440, 0.03);
  tone(samples, 0.6, 440, 0.01);
  const levels = noteDynamics(events, samples, rate);
  assert.deepEqual(levels, [100, 44, 18]);
  assert.deepEqual(noteDynamics(events, samples, rate), levels);
});

test('chord notes stay in score order and a loud octave does not swamp the bass', () => {
  const samples = audio();
  tone(samples, 0.2, 220, 0.05);
  tone(samples, 0.2, 440, 0.5);
  const events = [{ time: 0.2, notes: [{ pitch: 57 }, { pitch: 69 }] }];
  assert.deepEqual(noteDynamics(events, samples, rate), [44, 100]);
});

test('sustain gets less credit than a fresh attack and partials contribute', () => {
  const samples = audio();
  tone(samples, 0.1, 660, 0.2, 0.6);
  tone(samples, 0.8, 220, 0.2);
  const events = [0.1, 0.4, 0.8].map(start => ({ notes: [{ start, pitch: 57 }] }));
  const [attack, sustain, fundamental] = noteDynamics(events, samples, rate);
  assert.equal(fundamental, 100);
  assert.ok(attack > 80);
  assert.ok(sustain < attack);
});

test('silence and empty scores yield zero and no values respectively', () => {
  assert.deepEqual(noteDynamics([{ time: 0, notes: [{ pitch: 69 }] }], audio(), rate), [0]);
  assert.deepEqual(noteDynamics([], audio(), rate), []);
});
