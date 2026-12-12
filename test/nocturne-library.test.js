import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { availableStudies, loadPerformance, openingTime, songForId, songList, songURL, studies } from '../public/nocturne/library.js';
import { previewConfig } from '../public/nocturne/strip-config.js';
import { effects, resolveGlow } from '../public/nocturne/glow.js';

const read = path => JSON.parse(readFileSync('public' + path));
const catalog = read('/data/songs.json');

test('standalone catalogs never request hosted recordings or studies', async t => {
  const songs = songList(catalog);
  assert.deepEqual(songs, catalog);
  assert.deepEqual(availableStudies(songs), []);
  const song = songs[0];
  for (const id of ['missing', null, ...studies.map(s => s.id)]) assert.equal(songForId(songs, id), song);
  const score = read(song.data + '/score.json');
  const n = score.events.flatMap(e => e.notes).length;
  t.mock.method(globalThis, 'fetch', async path => {
    if (path === song.data + '/score.json') return Response.json(score);
    assert.ok(path.pathname.endsWith('/nocturne/previews/practice001/dynamics.json'));
    return Response.json(Array(n).fill(68));
  });
  const { events, strings } = await loadPerformance(song);
  assert.equal(strings, 6);
  assert.equal(events[0].notes[0].dynamics, 68);
  assert.equal(openingTime(song, events, new URLSearchParams()), 0);
  assert.equal(openingTime(song, events, new URLSearchParams('t=5.5')), 5.5);
  assert.equal(openingTime(song, events, new URLSearchParams('t=999')), 0);
});

test('a catalog can supply its own native preview timing', () => {
  const timing = { fps: 25, frameCount: 300, height: 180 };
  const config = previewConfig({ id: 'original001', timing });
  assert.equal(config.root, './previews/original001/');
  assert.equal(config.overview.count, 6);
  assert.throws(() => previewConfig({ id: '../', timing }));
  assert.throws(() => previewConfig({ id: 'original001', timing: { ...timing, fps: 0 } }));
});

test('the hosted catalog can opt in to the full arrangement and excerpt links', () => {
  const songs = songList([{ id: 'qyOFmR5Om-4', nocturneStudies: true }]);
  assert.deepEqual(songs.map(s => s.id), ['ej95s3triFs-full', 'qyOFmR5Om-4']);
  assert.equal(songForId(songs, null), songs[1]);
  for (const clip of studies) assert.equal(songForId(songs, clip.id), clip);
});

test('the homepage opens at the first phrase and only old demo URLs start mid-song', () => {
  const song = { id:'qyOFmR5Om-4', durationSeconds:283 };
  const events = [{ time:2.45 }];
  const params = new URLSearchParams();
  assert.equal(openingTime(song, events, params), 2);
  assert.equal(openingTime(song, events, params, true), 64.01);
  params.set('glow', 'pixel');
  assert.equal(openingTime(song, events, params, true), 66.69);
  assert.equal(openingTime(song, events, params), 2);
  params.set('t', '14.15');
  assert.equal(openingTime(song, events, params, true), 14.15);
  assert.equal(openingTime(song, events, params), 14.15);
});

test('switching songs clears the timestamp and lighting override but preserves theme', () => {
  const url = songURL('https://example.org/nocturne/?glow=opal&t=3.405&theme=studio', 'practice001');
  assert.equal(url.pathname, '/');
  assert.equal(url.searchParams.get('song'), 'practice001');
  assert.equal(url.searchParams.has('glow'), false);
  assert.equal(url.searchParams.get('theme'), 'studio');
  assert.equal(url.searchParams.has('t'), false);
});
test('lighting follows the song unless a shared link requests a specific effect', () => {
  for (const song of [...catalog, ...studies]) {
    const expected = song.title === 'Autumn Leaves' ? 'starlight'
      : song.title.includes('Christmas') ? 'snowfall'
      : song.title.startsWith('Nocturne') ? 'pixel' : 'glimmer';
    assert.equal(resolveGlow(null, song.id), expected, song.title);
    assert.equal(resolveGlow('unknown', song.id), expected);
    assert.equal(resolveGlow('velvet', song.id), 'velvet');
    assert.equal(resolveGlow('opal', song.id), 'opal');
  }
});

test('menu icons share lighting offsets and the current song inherits the live glow', () => {
  const css = readFileSync('public/nocturne/player.css', 'utf8');
  for (const effect of effects) {
    assert.ok(css.includes(`#lighting[value="${effect}"], [data-glow="${effect}"]:not([aria-current])`));
  }
  assert.ok(css.includes('#lighting::before, #song-list button[data-glow]::after'));
});
