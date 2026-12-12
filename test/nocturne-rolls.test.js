import assert from 'node:assert/strict';
import test from 'node:test';
import { chordAccents } from '../public/nocturne/glow.js';
import { pixelCheers } from '../public/nocturne/pixel.js';
import { shootingStars } from '../public/nocturne/starlight.js';

const pluck = (time, string, end = 1) => ({ time, notes: [{ string, start: time, end }] });

test('a four-string roll triggers one Pixel heart, word and star on the last pluck', () => {
  const events = [5, 4, 3, 2].map((string, i) => pluck(i / 10, string));
  const accents = chordAccents(events);
  assert.deepEqual([...accents.keys()], [3]);
  assert.deepEqual(accents.get(3).notes.map(n => n.start), [0.3, 0.2, 0.1, 0]);
  for (const cues of [pixelCheers(events, accents, 6), shootingStars(events)]) {
    assert.deepEqual(cues.map(c => c.time), [0.3]);
  }
});

test('Starlight uses the dynamics of the entire roll even when the last pluck is quiet', () => {
  const roll = dynamics => {
    const events = [pluck(0, 1), pluck(0.1, 2), pluck(0.2, 3), pluck(0.3, 4)];
    events.forEach(({ notes }, i) => { notes[0].dynamics = dynamics[i]; });
    return shootingStars(events, 23)[0];
  };
  const soft = roll([0, 0, 0, 0]);
  const mixed = roll([100, 100, 100, 0]);
  const loud = roll([100, 100, 100, 100]);
  assert.deepEqual(mixed, roll([75, 75, 75, 75]));
  for (const key of ['scale', 'brightness', 'tail']) {
    assert.ok(soft[key] > 0 && soft[key] < mixed[key] && mixed[key] < loud[key]);
  }
});

test('a reverse roll combines two close pairs without changing the score', () => {
  const events = [pluck(0, 1), pluck(0.04, 2), pluck(0.15, 3), pluck(0.2, 4)];
  const before = structuredClone(events);
  assert.deepEqual([...chordAccents(events).keys()], [3]);
  assert.deepEqual(shootingStars(events).map(c => c.time), [0.2]);
  assert.deepEqual(events, before);
});

test('the wider roll window excludes dyads, turns, skips, slow arpeggios and released notes', () => {
  for (const events of [
    [pluck(0, 4), pluck(0.1, 3)],
    [pluck(0, 4), pluck(0.1, 3), pluck(0.2, 4)],
    [pluck(0, 5), pluck(0.1, 3), pluck(0.2, 2)],
    [pluck(0, 4), pluck(0.2, 3), pluck(0.4, 2)],
    [pluck(0, 4, 0.15), pluck(0.1, 3), pluck(0.2, 2)],
  ]) assert.equal(chordAccents(events).size, 0);
});

test('Starlight joins ringing groups in either direction but keeps distinct fast attacks', () => {
  const group = (time, strings, dynamics, end = 1) => ({
    time, notes: strings.map(string => ({ string, start: time, dynamics, end })),
  });
  const first = group(0, [1, 2, 3], 0);
  const last = group(0.13, [4, 5, 6, 7], 100);
  last.notes.forEach(n => { n.start += 0.001; });
  const [star] = shootingStars([first, last]);
  assert.equal(star.time, last.time);
  const [full] = shootingStars([group(0, [1, 2, 3, 4, 5, 6, 7], 400 / 7)]);
  assert.ok(Math.abs(star.brightness - full.brightness) < 1e-9);
  const interrupted = [first, pluck(0.08, 7), group(0.16, [4, 5, 6], 100)];
  assert.deepEqual(shootingStars(interrupted).map(s => s.index), [0, 2]);
  for (const events of [
    [first, group(0.13, [1, 2, 3], 100)],
    [first, group(0.13, [5, 6, 7], 100)],
    [group(0, [1, 2, 3], 0, 0.1), last],
    [first, group(0.21, [4, 5, 6], 100)],
  ]) assert.deepEqual(shootingStars(events).map(s => s.index), [0, 1]);
});
