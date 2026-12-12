import test from 'node:test';
import assert from 'node:assert/strict';
import {stageTimes, totalTime, formatTime} from '../public/generation-time.js';

test('a preview includes preparation, note detection and the selected visual review', () => {
  const stages = stageTimes({seconds:15, preview:true, catalog:false});
  assert.equal(formatTime(stages.prepare), '2–30 sec');
  assert.deepEqual(totalTime(stages, false), [17, 60]);
  assert.deepEqual(totalTime(stages, true), [62, 135]);
  assert.deepEqual(Object.keys(stages), ['prepare','detect','review']);
});

test('full-track preparation accounts for cached media and ignores legacy secondary spend', () => {
  const input = {seconds:140, preview:false, catalog:true};
  const full = stageTimes(input);
  assert.deepEqual(full.prepare, [1, 3]);
  assert.ok(stageTimes({...input, catalog:false}).prepare[1] > full.prepare[1]);
  assert.deepEqual(stageTimes({...input, budget:5, disputedGroups:120}), full);
});

test('Astra estimates use one review allowance per started 15-second block', () => {
  for (const [seconds,blocks] of [[1,1],[15,1],[15.01,2],[30,2],[31,3]]) {
    const stages = stageTimes({seconds, preview:seconds <= 15, catalog:true, reviewEngine:'astra'});
    assert.deepEqual(stages.review,[120 * blocks,420 * blocks]);
  }
});

test('mixed-unit time ranges round each endpoint once', () => {
  assert.equal(formatTime([38 * 60 + 35.5, 8100]), '38 min–2.5 hr');
  assert.equal(formatTime([35.7, 158]), '35 sec–3 min');
  assert.equal(formatTime([119.3, 7350]), '1 min–2.5 hr');
});
