import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mountSheet } from '../public/nocturne/sheets.js';

test('the player sheets focus a neutral header and use one close icon', () => {
  const html = readFileSync('public/nocturne/index.html', 'utf8');
  const sheets = [...html.matchAll(/<dialog\b[^>]*>([\s\S]*?)<\/dialog>/g)];
  assert.equal(sheets.length, 2);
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
