import assert from 'node:assert/strict';
import test from 'node:test';
import { createScrubAudio } from '../public/nocturne/scrub-audio.js';

function fixture(t, config) {
  const data = Float32Array.from({ length: 24000 }, (_, i) => i);
  const audio = {
    length: data.length, sampleRate: 1000,
    copyFromChannel(samples, channel, start) {
      assert.equal(channel, 0);
      samples.set(data.subarray(start, start + samples.length));
    },
  };
  const sources = [];
  const context = {
    currentTime: 1, state: 'running',
    async close() { this.state = 'closed'; },
    createBuffer(channels, count) {
      assert.equal(channels, 1);
      const samples = new Float32Array(count);
      return { getChannelData: () => samples };
    },
    createBufferSource() {
      const source = {
        connect: (filter) => filter,
        playbackRate: { setTargetAtTime(rate) { this.value = rate; } },
        start(t) { this.started = t; },
        stop(t) { this.stopped = t; },
      };
      sources.push(source);
      return source;
    },
    createBiquadFilter() {
      return { frequency: {}, Q: {}, connect: (gain) => gain };
    },
    createGain() {
      return { connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} } };
    },
  };
  const video = { muted: false, volume: 1 };
  const browser = {
    AudioContext: class {
      constructor() {
        if (context.state === 'closed') context.state = 'running';
        return context;
      }
    },
    OfflineAudioContext: class { async decodeAudioData() { return audio; } },
  };
  Object.assign(globalThis, browser, { window: browser });
  const needTap = t.mock.fn();
  const scrub = createScrubAudio(video, needTap, config);
  t.after(() => {
    scrub.end();
    delete globalThis.AudioContext;
    delete globalThis.OfflineAudioContext;
    delete globalThis.window;
  });
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(5)));
  const ready = async () => {
    scrub.prepare();
    await new Promise(resolve => setImmediate(resolve));
  };
  const move = (time) => {
    context.currentTime += 1 / 60;
    scrub.move(time);
  };
  return { data, sources, context, video, scrub, move, ready, needTap };
}

test('forward and rewind each play one continuous pass, with a crossfade at the turn', async t => {
  const { data, sources, context, scrub, move, ready } = fixture(t);
  await ready();
  scrub.begin(8);
  for (let i = 1; i <= 60; i++) move(8 + i / 40);
  move(9.49); // slight finger jitter
  assert.equal(sources.length, 1);
  assert.deepEqual([...sources[0].buffer.getChannelData(0).slice(0, 3)], [8000, 8001, 8002]);
  move(9.45);
  assert.equal(sources.length, 2);
  assert.ok(sources[0].stopped > sources[1].started);
  assert.deepEqual([...sources[1].buffer.getChannelData(0).slice(0, 3)], [9499, 9498, 9497]);
  assert.equal(data[9499], 9499);
  for (let i = 1; i <= 60; i++) move(9.45 - i / 40);
  assert.equal(sources.length, 2);
  scrub.end();
  assert.ok(sources[1].stopped - context.currentTime < 0.04);
});

test('large slider jumps keep the speed bounded and fade out when the finger rests', async t => {
  const { sources, scrub, move, ready } = fixture(t);
  await ready();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  scrub.begin(0);
  for (let i = 1; i <= 60; i++) move(i / 3);
  assert.ok(sources.length >= 2 && sources.length <= 4);
  for (const source of sources) assert.ok(source.playbackRate.value >= 1 && source.playbackRate.value <= 2);
  assert.equal(sources.at(-1).stopped, undefined);
  t.mock.timers.tick(100);
  assert.ok(sources.at(-1).stopped);
});

test('no stale or muted scrub audio, including when decoding finishes after release', async t => {
  const { sources, video, scrub, move, ready } = fixture(t);
  scrub.begin(0.1);
  move(0.2);
  scrub.end();
  await ready();
  move(0.3);
  assert.equal(sources.length, 0);
  video.muted = true;
  scrub.begin(0.4);
  move(0.6);
  assert.equal(sources.length, 0);
});

test('changing songs closes the previous audio context and cancels its preview', async t => {
  const { context, scrub, move, ready, sources } = fixture(t, { root: './previews/bApQqay1iJA/' });
  await ready();
  const [url, { signal }] = fetch.mock.calls[0].arguments;
  assert.ok(url.pathname.endsWith('/nocturne/previews/bApQqay1iJA/scrub.mp3'));
  scrub.begin(3);
  move(3.1);
  scrub.dispose();
  assert.equal(signal.aborted, true);
  assert.equal(context.state, 'closed');
  assert.equal(context.onstatechange, null);
  assert.ok(sources[0].stopped);
  scrub.setEnabled(true);
  scrub.begin(2);
  move(2.1);
  assert.equal(sources.length, 1);
  assert.equal(fetch.mock.calls.length, 1);
});

test('disabled scrubbing cancels pending audio, hides the tap prompt and blocks new gestures', async t => {
  const { scrub, context, needTap, move, ready, sources } = fixture(t);
  context.state = 'suspended';
  context.resume = t.mock.fn(async () => {});
  scrub.begin(1);
  assert.deepEqual(needTap.mock.calls.at(-1).arguments, [true]);
  scrub.setEnabled(false);
  assert.deepEqual(needTap.mock.calls.at(-1).arguments, [false]);
  assert.ok(fetch.mock.calls[0].arguments[1].signal.aborted);
  await ready();
  scrub.unlock();
  scrub.begin(2);
  move(2.1);
  assert.equal(fetch.mock.calls.length, 1);
  assert.equal(context.state, 'closed');
  assert.equal(needTap.mock.calls.length, 2);
  assert.equal(sources.length, 0);

  scrub.setEnabled(true);
  await ready();
  scrub.unlock();
  assert.equal(fetch.mock.calls.length, 2);
  assert.equal(context.state, 'running');
  move(2.2);
  assert.equal(sources.length, 0);
  scrub.begin(3);
  move(3.1);
  assert.equal(sources.length, 1);
});

test('switching off mid-pass stops only preview audio and preserves video settings', async t => {
  const { scrub, context, video, move, ready, sources } = fixture(t);
  video.volume = 0.4;
  await ready();
  scrub.begin(3);
  move(3.1);
  scrub.setEnabled(false);
  assert.ok(sources[0].stopped);
  assert.equal(context.state, 'closed');
  assert.deepEqual(video, { muted: false, volume: 0.4 });
  scrub.begin(4);
  move(4.1);
  scrub.setEnabled(true);
  scrub.unlock();
  move(4.2);
  assert.equal(sources.length, 1);
  scrub.begin(5);
  move(5.1);
  assert.equal(sources.length, 2);
  assert.equal(fetch.mock.calls.length, 1);
});
