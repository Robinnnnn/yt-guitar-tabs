import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mountExternalLinks, mountSheet, setCuratedLink } from '../public/nocturne/sheets.js';

test('the player sheets focus a neutral header and use one close icon', () => {
  const html = readFileSync('public/nocturne/index.html', 'utf8');
  const sheets = [...html.matchAll(/<dialog\b[^>]*>([\s\S]*?)<\/dialog>/g)];
  assert.equal(sheets.length, 3);
  for (const [, sheet] of sheets) {
    const focused = sheet.match(/<[^>]+\bautofocus\b[^>]*>/g);
    assert.equal(focused.length, 1);
    assert.match(focused[0], /^<header\b.*tabindex="-1"/);
    assert.match(sheet, /<button[^>]+class="sheet-close"[^>]+aria-label="Close [^"]+">\s*<svg[^>]*><use href="#sheet-x"/);
  }
});

test('the shared close control and backdrop dismiss the sheet while content stays interactive', () => {
  const trigger = { setAttribute(key, value) { this[key] = value; } };
  const closeButton = {};
  const dialog = {
    scrollTop: 75,
    querySelector: selector => selector === '.sheet-close' && closeButton,
    showModal() { this.open = true; },
    close() { this.open = false; this.onclose(); },
  };
  mountSheet(trigger, dialog);
  for (const dismiss of [() => closeButton.onclick(), () => dialog.onclick({target: dialog})]) {
    trigger.onclick();
    assert.equal(dialog.scrollTop, 0);
    assert.equal(trigger['aria-expanded'], 'true');
    dialog.onclick({target: {}});
    assert.equal(dialog.open, true);
    dismiss();
    assert.equal(dialog.open, false);
    assert.equal(trigger['aria-expanded'], 'false');
  }
});

test('known links open directly and changing the destination requires a fresh confirmation', t => {
  const origin = 'https://player.example';
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', {configurable:true, value:{origin}});
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'location', previous);
    else delete globalThis.location;
  });
  const sheet = new EventTarget();
  const link = {protocol:'https:', origin:'https://music.example', closest:() => sheet};
  const handlers = {};
  const view = {
    querySelectorAll: () => [],
    addEventListener: (name, callback) => { handlers[name] = callback; },
  };
  const nodes = {'.sheet-close':{}, '#confirm-url':{}, '#confirm-cancel':{}, '#confirm-open':{}};
  const dialog = {
    open: false,
    querySelector: name => nodes[name],
    contains: node => node === nodes['#confirm-open'],
    showModal() { this.open = true; },
    close() { this.open = false; this.onclose(); },
  };
  mountExternalLinks(view, dialog);
  function click(target) {
    const event = new Event('click', {cancelable:true});
    Object.defineProperty(event, 'target', {value:{closest:() => target}});
    handlers.click(event);
    return event.defaultPrevented;
  }

  setCuratedLink(link, 'https://music.example/artist');
  assert.equal(link.target, '_blank');
  assert.equal(link.rel, 'noopener noreferrer');
  assert.equal(click(link), false);
  assert.equal(dialog.open, false);
  link.href = 'https://music.example/other?artist=a&song=b';
  assert.equal(click(link), true);
  assert.equal(dialog.open, true);
  assert.equal(nodes['#confirm-url'].textContent, link.href);
  assert.equal(nodes['#confirm-open'].href, link.href);
  assert.equal(click(nodes['#confirm-open']), false);
  nodes['#confirm-cancel'].onclick();
  assert.equal(dialog.open, false);
  assert.equal(click(link), true);
  sheet.dispatchEvent(new Event('close'));
  assert.equal(dialog.open, false);
  assert.equal(click({origin}), false);
});
