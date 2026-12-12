import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { previewConfig } from '../public/nocturne/strip-config.js';
import { songList } from '../public/nocturne/library.js';
import { createScrubFrames, frameAt } from '../public/nocturne/scrub-frames.js';

const practice = previewConfig({ id: 'practice001' });

test('the preview addresses source video frames, never the padded cells or audio tail', () => {
  assert.deepEqual(frameAt(0, practice), { index: 0, sheet: 0, cell: 0 });
  assert.deepEqual(frameAt(1.333, practice), { index: 31, sheet: 0, cell: 31 });
  assert.deepEqual(frameAt(32 / 24, practice), { index: 32, sheet: 1, cell: 0 });
  assert.deepEqual(frameAt(12, practice), { index: 287, sheet: 8, cell: 31 });
});

test('scrubbing reuses nearby frames, limits requests on big jumps and ignores late loads', async t => {
  const tiles = [];
  const draws = [];
  globalThis.Image = class {
    constructor() { tiles.push(this); }
    decode() { return new Promise(resolve => { this.complete = resolve; }); }
    removeAttribute() { this.cancelled = true; }
  };
  t.after(() => { delete globalThis.Image; });
  const canvas = { hidden: true, getContext: () => ({ drawImage: (...args) => draws.push(args) }) };
  const frames = createScrubFrames(canvas, practice);
  frames.warm(2);
  assert.equal(tiles.length, 3);
  frames.preview(2, false);
  assert.equal(canvas.hidden, true);
  tiles[0].complete();
  await Promise.resolve();
  assert.equal(canvas.hidden, false);
  assert.deepEqual(draws.at(-1).slice(1, 5), [0, 360, 320, 180]);
  frames.preview(2.01, false);
  assert.equal(draws.length, 1);
  frames.preview(1.92, false);
  assert.equal(draws.length, 2);
  frames.preview(3, false);
  assert.equal(tiles.length, 4);
  assert.ok(tiles[2].cancelled);
  frames.prepareSlider();
  frames.prepareSlider();
  for (let i = 5; i <= 12; i += 0.125) frames.preview(i, true);
  assert.equal(tiles.length, 5);
  tiles[4].complete();
  await Promise.resolve();
  assert.equal(draws.at(-1)[0], tiles[4]);
  assert.deepEqual(draws.at(-1).slice(1, 5), [800, 0, 160, 90]);
  frames.reveal();
  assert.equal(canvas.hidden, false);
  frames.finish();
  frames.reveal();
  tiles[1].complete();
  await Promise.resolve();
  assert.equal(canvas.hidden, true);
  assert.equal(draws.length, 3);
});

test('each catalog preview ends on its last native video frame', () => {
  const songs = JSON.parse(readFileSync(new URL('../public/data/songs.json', import.meta.url)));
  for (const song of songList(songs)) {
    const config = previewConfig(song);
    const { fps, frameCount, overview } = config;
    assert.ok(frameCount / fps <= song.durationSeconds);
    assert.ok(frameCount / fps > song.durationSeconds - 0.2);
    assert.equal(frameAt(song.durationSeconds, config).index, frameCount - 1);
    assert.ok(overview.count <= overview.rows * overview.columns);
  }
  const partial = { ...practice, frameCount: 278 };
  assert.deepEqual(frameAt(12, partial), { index: 277, sheet: 8, cell: 21 });
});

test('a late sheet from the previous song cannot cover the new video', async t => {
  const tiles = [];
  globalThis.Image = class {
    constructor() { tiles.push(this); }
    decode() { return new Promise(resolve => { this.complete = resolve; }); }
    removeAttribute() { this.cancelled = true; }
  };
  t.after(() => { delete globalThis.Image; });
  const canvas = { hidden: true, getContext: () => ({ drawImage: assert.fail }) };
  const frames = createScrubFrames(canvas, practice);
  frames.prepareSlider();
  frames.preview(12, false);
  assert.equal(canvas.height, 180);
  assert.ok(tiles[1].src.pathname.endsWith('/previews/practice001/strips/8.jpg'));
  frames.dispose();
  for (const image of tiles) {
    assert.ok(image.cancelled);
    image.complete();
  }
  await Promise.resolve();
  assert.equal(canvas.hidden, true);
});
