import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkoutPath, playerReturn, rememberPlayer } from '../public/nocturne/checkout.js';
import { libraryEntries } from '../public/song-picker.js';

test('only checkout, sign-in and private job routes carry the return to Nocturne', () => {
  const source = '?add=1&from=nocturne';
  for (const path of ['/?job=123', '/?add=1&library=1', '/?add=1&action=preview', '/?add=1&action=full']) {
    assert.equal(checkoutPath(path, source), path + '&from=nocturne');
    assert.equal(checkoutPath(path, '?add=1'), path);
  }
  assert.equal(checkoutPath('/?song=abc', source), '/?song=abc');
  assert.equal(playerReturn(new URLSearchParams('add=1')), null);
  assert.equal(playerReturn(new URLSearchParams('from=nocturne&song=abc')), null);
});

test('the back link restores only public playback state in this tab', t => {
  const store = new Map();
  t.mock.method(globalThis, 'fetch', () => assert.fail('saving a position must stay local'));
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {configurable:true, value:store});
  store.setItem = store.set;
  store.getItem = store.get;
  let browserBack;
  globalThis.history = {replaceState: (state, title, url) => { browserBack = url; }};
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'sessionStorage', storage);
    else delete globalThis.sessionStorage;
    delete globalThis.history;
  });
  const form = new URLSearchParams('from=nocturne&add=1');
  assert.equal(playerReturn(form), '/nocturne/');
  rememberPlayer('ej95s3triFs-full', 125.75, 'pixel', 'studio');
  assert.equal(browserBack, '/nocturne/?song=ej95s3triFs-full&t=125.750&glow=pixel&theme=studio');
  assert.equal(playerReturn(form), browserBack);
  assert.equal(playerReturn(new URLSearchParams('from=nocturne&job=123')), browserBack);
  store.setItem('tab-session/nocturne-return', '//example.com?job=private&action=full&from=nocturne');
  assert.equal(playerReturn(form), '/nocturne/');
  store.getItem = () => { throw new Error('Storage disabled'); };
  assert.equal(playerReturn(form), '/nocturne/');
});

test('both menus use the active library and suppress signed-out and failed jobs', async t => {
  const jobs = ['queued', 'processing', 'ready', 'failed'].map((status, id) => ({ id, status, mode:'full' }));
  let scope = 'signed-out';
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/library');
    assert.equal(options.cache, 'no-store');
    return Response.json({scope, jobs});
  });
  assert.deepEqual(await libraryEntries(), []);
  scope = 'account';
  const [caption, ...entries] = await libraryEntries();
  assert.equal(caption.title, 'Your tabs');
  assert.deepEqual(entries.map(e => e.detail), ['Queued', 'Transcribing…', 'Full track']);
  assert.equal(entries[2].value, '/?job=2');
  scope = 'session';
  assert.equal((await libraryEntries())[0].title, 'Saved for this session');
});

test('Nocturne places checkout last in keyboard order and draws its plus without a text glyph', () => {
  const player = readFileSync('public/nocturne/player.js', 'utf8');
  assert.match(player, /\[\.\.\.performances,\s*\.\.\.personal,\s*add\]/);
  const css = readFileSync('public/nocturne/song-menu.css', 'utf8');
  const icon = css.match(/\.picker-divider button::before\s*\{([^}]+)\}/)[1];
  assert.match(icon, /content:\s*''/);
  assert.match(icon, /place-self:\s*center/);
  assert.doesNotMatch(icon, /border/);
});
