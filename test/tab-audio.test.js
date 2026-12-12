import assert from 'node:assert/strict';
import test from 'node:test';
import {mountTabAudio} from '../public/gaps/tab-audio.js';

test('rendered takes share playback position and speed, with Web Audio only for other scores', async t => {
  globalThis.window = new EventTarget();
  t.after(() => { delete globalThis.window; delete globalThis.AudioContext; });
  let contexts = 0;
  globalThis.AudioContext = class {
    constructor() { contexts++; }
    async resume() { this.state = 'running'; }
  };
  const video = new class extends EventTarget {
    getAttribute(name) { return this[name]; }
    get src() { return this.path; }
    set src(path) {
      this.path = path;
      this.currentTime = this.readyState = 0;
      this.playbackRate = 1;
      this.paused = true;
    }
    async play() { this.paused = false; }
    loaded() {
      this.duration = 120;
      this.readyState = 1;
      this.dispatchEvent(new Event('loadedmetadata'));
    }
  }();
  const audio = mountTabAudio(video);
  const score = {events: []};
  video.src = '/recording.mp4';
  audio.setScore(score, '/first.mp4');
  video.loaded();
  video.currentTime = 51.5;
  video.playbackRate = 0.75;
  await audio.select(true);
  assert.equal(video.src, '/first.mp4');
  await audio.setScore(score, '/published.mp4');
  video.loaded();
  assert.equal(video.src, '/published.mp4');
  assert.equal(video.currentTime, 51.5);
  assert.equal(video.paused, true);
  assert.equal(video.muted, false);
  assert.equal(contexts, 0);

  await video.play();
  video.currentTime = 65;
  await audio.setScore(score, '/first.mp4');
  await audio.select(false);
  video.loaded();
  assert.equal(video.src, '/recording.mp4');
  assert.equal(video.currentTime, 65);
  assert.equal(video.paused, false);
  assert.equal(video.playbackRate, 0.75);
  assert.equal(video.muted, false);

  await audio.select(true);
  await audio.setScore(score);
  video.loaded();
  assert.equal(video.src, '/recording.mp4');
  assert.equal(video.muted, true);
  assert.equal(contexts, 1);
  await audio.setScore(score, '/published.mp4');
  video.loaded();
  assert.equal(video.src, '/published.mp4');
  assert.equal(video.muted, false);
  assert.equal(video.currentTime, 65);
});
