import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { songDetails } from '../public/nocturne/details.js';
import { songList, studies } from '../public/nocturne/library.js';

test('the synthetic study has all three exports without fabricated artist links', () => {
  const [demo] = JSON.parse(readFileSync('public/data/songs.json', 'utf8'));
  const info = songDetails(demo);
  assert.equal(info.video, null);
  assert.equal(info.tab, undefined);
  assert.deepEqual(info.profiles, {});
  const file = name => readFileSync('public' + info.downloads + '/' + name);
  assert.equal(file('performance.mid').toString('ascii', 0, 4), 'MThd');
  assert.match(file('tab.gp5').toString('ascii', 0, 32), /FICHIER GUITAR PRO v5/);
  assert.ok(file('tab.txt').includes(demo.title));
});

const songs = songList(['4fuF9uU26X8', 'janKkHWiP38', 'gIrNZxDOYUY', 'qyOFmR5Om-4', 'bApQqay1iJA']
  .map(id => ({id, artist: 'Performer', data: '/songs/' + id, nocturneStudies: true})));

test('recordings link to artist profiles and excerpts preserve the source offset', () => {
  for (const song of [...songs, ...studies]) {
    const info = songDetails(song);
    const original = new URL(info.video);
    assert.equal(original.searchParams.get('v'), song.id.replace(/-(full|195)$/, ''));
    assert.equal(original.searchParams.get('t'), song.sourceStart ? '195s' : null);
    assert.equal(new URL(info.profiles.YouTube).hostname, 'www.youtube.com');
    assert.equal(new URL(info.profiles.Instagram).hostname, 'www.instagram.com');
    for (const url of [...Object.values(info.profiles), ...Object.values(info.more)]) {
      assert.equal(new URL(url).protocol, 'https:');
    }
  }
});

test('only artist-published editions get the support link, including both Autumn Leaves excerpts', () => {
  const editions = {
    janKkHWiP38: 'https://www.musicnotes.com/l/NtLMS',
    gIrNZxDOYUY: 'https://ilonaguitar.gumroad.com/l/chopinnocturne',
    'ej95s3triFs-full': 'https://yennelee.com/product/autumnleavesyennelee2024tab/',
  };
  for (const song of songs) assert.equal(songDetails(song).tab, editions[song.id]);
  const full = songDetails(songs.find(s => s.id === 'ej95s3triFs-full'));
  for (const clip of studies) {
    assert.equal(songDetails(clip).tab, full.tab);
    assert.deepEqual(songDetails(clip).profiles, full.profiles);
    assert.notEqual(songDetails(clip).downloads, full.downloads);
  }
});
