import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { songList, studies } from '../public/nocturne/library.js';

const css = readFileSync('public/nocturne/player.css', 'utf8');
const songs = songList(JSON.parse(readFileSync('public/data/songs.json', 'utf8')));
const [mobile, desktop] = css.split(/@media\s*\(min-width:\s*721px\) and \(min-height:\s*541px\)/);

test('Cinema opts into desktop score sizing only above both mobile breakpoints', () => {
  assert.doesNotMatch(mobile, /--cinema\s*:/);
  assert.match(desktop, /#view\s*\{[^}]*--cinema:\s*1;/);
  assert.match(desktop, /#film,\s*#scrub-frame\s*\{[^}]*object-position:\s*50% var\(--focus\)/);
});

test('Cinema keeps the playing area in frame at the widest crop, including excerpts', () => {
  // Top and bottom of the playing area as fractions of the source frame.
  // Narrower layouts reduce the crop, so the zoom limit is the worst case.
  const subjects = {
    ej95s3triFs: [0.36, 0.63],
    'qyOFmR5Om-4': [0.30, 0.74],
    '4fuF9uU26X8': [0.20, 0.67],
    bApQqay1iJA: [0.05, 0.81],
  };
  const crops = [...desktop.matchAll(/#view\[data-song(\^?=)"([^"]+)"\] #movie\s*\{([^}]+)\}/g)];
  for (const { id } of [...songs, ...studies]) {
    const area = subjects[id.startsWith('ej95s3triFs') ? 'ej95s3triFs' : id];
    const crop = crops.find(([, op, name]) => op === '=' ? id === name : id.startsWith(name));
    if (!area) {
      assert.ok(!crop, id + ' needs the full frame');
      continue;
    }
    assert.ok(crop, id);
    const value = key => Number(crop[3].match(new RegExp('--' + key + ':\\s*([\\d.]+)'))[1]);
    const zoom = value('zoom');
    const top = (1 - 1 / zoom) * value('focus') / 100;
    assert.ok(top <= area[0], id + ' cropped at the top');
    assert.ok(top + value('fade') / 100 / zoom >= area[1], id + ' faded over the hands');
  }
});
