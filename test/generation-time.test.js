import test from 'node:test';
import assert from 'node:assert/strict';
import {stageTimes, totalTime, formatTime} from '../public/generation-time.js';

test('preview estimates bracket the three hosted paid runs and preserve the fast preparation case', () => {
  const stages = stageTimes({seconds:15, preview:true, catalog:false, budget:.21});
  assert.equal(formatTime(stages.prepare), '2–30 sec');
  assert.deepEqual(totalTime(stages, false, true), [17, 60]);
  assert.equal(formatTime(stages.glm), '10–50 min');
  assert.ok(totalTime(stages, true, true)[0] > totalTime(stages, true, false)[1]);
});

test('full-track estimates distinguish reusable media and limit paid time by available reviews', () => {
  const input = {seconds:140, preview:false, catalog:true, budget:1};
  const full = stageTimes(input);
  assert.deepEqual(full.prepare, [1, 3]);
  assert.ok(stageTimes({...input, catalog:false}).prepare[1] > full.prepare[1]);
  assert.ok(stageTimes({...input, sampled:true}).glm[1] < full.glm[1]);
  assert.deepEqual(stageTimes({...input, budget:.01}).glm, [0, 0]);
  assert.deepEqual(stageTimes({...input, disputedGroups:1}).glm, [65, 90]);
});
