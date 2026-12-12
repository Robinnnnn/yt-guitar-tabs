// All motion is sampled from song time. A seek never starts a particle
// simulation, and pausing freezes even the snow between the strings.
import { light, pluckRandom, texture } from './glow.js';

export const iceHues = [187, 195, 203, 211, 192, 201, 215];

function crystal() {
  return texture(144, (pen) => {
    pen.lineCap = pen.lineJoin = 'round';
    pen.lineWidth = 0.048;
    pen.strokeStyle = '#edfcff';
    pen.beginPath();
    for (let i = 0; i < 6; i++) {
      pen.moveTo(0, 0);
      pen.lineTo(0.98, 0);
      for (const x of [0.51, 0.72]) {
        pen.moveTo(x + 0.13, -0.14);
        pen.lineTo(x, 0);
        pen.lineTo(x + 0.13, 0.14);
      }
      pen.rotate(Math.PI / 3);
    }
    pen.stroke();
  });
}

// Spin only the crystal. Its center and the fret stay on the string.
export function crystalMotion(note, session = 0) {
  const random = pluckRandom(note, session);
  return {
    angle: random() * Math.PI / 3,
    turn: (random() < 0.5 ? -1 : 1) * (0.35 + 0.53 * random()),
    duration: 0.29 + random() * 0.22,
    scale: 0.9 + random() * 0.2,
  };
}

// The burst eases into a steady drift, even when a string rings for seconds.
export function crystalSpin({ angle, turn, duration }, { age, reduced }) {
  if (reduced) return angle + turn;
  const burst = 1 - Math.exp(-2 * age / duration);
  return angle + turn * burst + Math.sign(turn) * 0.65 * age;
}

export function createSnowfall(ctx) {
  const flake = crystal();
  const motions = new WeakMap();
  const session = Math.floor(Math.random() * 0x100000000);
  const powder = light(200);
  const lights = new Map();
  function stamp(tile, x, y, rx, ry, opacity) {
    if (opacity < 0.01) return;
    ctx.globalAlpha = Math.min(1, opacity);
    ctx.drawImage(tile, x - rx, y - ry, 2 * rx, 2 * ry);
  }

  function sky(t, w, h) {
    ctx.save();
    stamp(powder, w * 0.43, h * 0.48, w * 0.86, h * 0.67, 0.13);
    for (let i = 0; i < 54; i++) {
      const z = (i * 0.618034) % 1;
      const x = w * ((i * 0.38197 + i * i * 0.003) % 1) + 7 * Math.sin(0.56 * t + i);
      const y = ((i * 0.757 + t * (0.04 + 0.056 * z)) % 1) * h;
      const r = i % 13 === 0 ? 3.6 : 0.7 + z * 1.8;
      const opacity = (0.26 + z * 0.55) * Math.min(1, y / 12, (h - y) / 12);
      stamp(i % 13 === 0 ? flake : powder, x, y, r, r, opacity);
    }
    ctx.restore();
  }

  function line(x, top, step, strings) {
    ctx.save();
    stamp(powder, x, top + (strings - 1) * step / 2, 0.75 * step, (strings / 2 + 0.8) * step, 0.19);
    for (const y of [top - 0.84 * step, top + (strings - 0.16) * step]) {
      stamp(powder, x, y, 15, 15, 0.8);
      stamp(flake, x, y, 0.26 * step, 0.26 * step, 1);
    }
    ctx.restore();
  }

  function hit(x, y, r, hue, note, frame, strength) {
    if (!lights.has(hue)) lights.set(hue, light(hue));
    if (!motions.has(note)) motions.set(note, crystalMotion(note, session));
    const motion = motions.get(note);
    const { angle, duration, scale } = motion;
    const glow = lights.get(hue);
    const { age, level, reduced } = frame;
    const energy = strength * level;
    ctx.save();
    stamp(glow, x, y, 4.3 * r, 4.3 * r, energy);
    stamp(glow, x, y, 6 * r, r * 0.26, energy * 0.9);
    const u = reduced ? 1 : Math.min(1, age / duration);
    const spread = 1 - (1 - u) ** 3;
    const size = r * scale * (1.29 + 1.24 * spread);
    ctx.translate(x, y);
    ctx.rotate(crystalSpin(motion, frame));
    stamp(flake, 0, 0, size, size, level * (1 - 0.65 * u));
    if (!reduced && u < 1) {
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        const dx = size + r * spread * (0.95 + 0.7 * Math.sin(i * 2.4 + angle * 17));
        stamp(powder, dx, 0, r * 0.28, r * 0.28, energy * (1 - u));
      }
    }
    ctx.restore();
  }
  return { sky, line, hit };
}
