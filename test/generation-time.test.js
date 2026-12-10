import test from 'node:test';
import assert from 'node:assert/strict';
import {stageTimes, totalTime, formatTime} from '../public/generation-time.js';

test('a preview includes preparation, note detection and the selected visual review', () => {
  const stages = stageTimes({seconds:15, preview:true, catalog:false});
  assert.equal(formatTime(stages.prepare), '2–30 sec');
  assert.deepEqual(totalTime(stages, false), [17, 60]);
  assert.deepEqual(totalTime(stages, true), [62, 135]);
  assert.deepEqual(Object.keys(stages), ['prepare','detect','gemini']);
});

test('full-track preparation accounts for cached media and ignores legacy secondary spend', () => {
  const input = {seconds:140, preview:false, catalog:true};
  const full = stageTimes(input);
  assert.deepEqual(full.prepare, [1, 3]);
  assert.ok(stageTimes({...input, catalog:false}).prepare[1] > full.prepare[1]);
  assert.deepEqual(stageTimes({...input, budget:5, disputedGroups:120}), full);
});
