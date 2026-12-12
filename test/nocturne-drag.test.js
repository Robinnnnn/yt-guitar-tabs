import assert from 'node:assert/strict';
import test from 'node:test';
import { mountTabGestures } from '../public/nocturne/navigation.js';

test('tab drags use the loaded song length after startup and subsequent song changes', () => {
  const handlers = {};
  let width = 312.5, moving = false;
  const canvas = {
    addEventListener(type, listener) { handlers[type] = listener; },
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width }),
  };
  let time = 0, max = 1;
  const previews = [];
  mountTabGestures(canvas, {
    currentTime: () => time,
    get duration() { return max; },
    get moving() { return moving; },
    hitTest: () => null,
    begin() {},
    preview: (at, offset) => previews.push([at, offset]),
    finish: at => { time = at; },
    tap: () => assert.fail('drag treated as a tap'),
  });

  // At this width 103 CSS pixels span one second of music.
  function drag(pointerType, dx, expected) {
    const send = (type, x, y) => handlers[type]({
      type, pointerType, pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y,
    });
    const origin = time;
    send('pointerdown', 150, 50);
    send('pointermove', 150 + dx, 105);
    assert.deepEqual(previews.pop(), [expected, expected - origin]);
    send('pointerup', 150 + dx, 20);
    assert.equal(time, expected);
  }

  max = 283;
  time = 64;
  drag('touch', -103, 65);
  drag('mouse', 103, 64);
  max = 30;
  time = 29.5;
  drag('touch', -103, 30);
  max = 440.32;
  time = 400;
  drag('mouse', -103, 401);

  width = 1250;
  drag('mouse', -262, 402);
  moving = true;
  drag('mouse', 412, 401);
});
