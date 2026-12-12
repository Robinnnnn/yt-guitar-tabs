import { chordAccents, glint, light, pluckRandom, texture } from './glow.js';
import { attackAt } from './navigation.js';

// Ivory through champagne. The cool light belongs to the sky.
export const starHues = [52, 49, 46, 43, 40, 37, 34];

// A pinched pair in the middle of a sweep can split one roll into two
// accents. Join adjacent groups of ringing strings at the final pluck.
function starAccents(events) {
  const chords = [];
  for (const [index, accent] of chordAccents(events)) {
    const [previous, first] = chords.at(-1) ?? [];
    const time = events[index].time;
    // Dyads already have their own spacing rules below.
    if (first && first.notes.length >= 3 && accent.notes.length >= 3
        && time - events[previous].time < 0.18
        && events[previous + 1].notes.some(n => accent.notes.includes(n))) {
      const a = first.notes, b = accent.notes;
      const notes = a[0].string < b[0].string ? [...a, ...b] : [...b, ...a];
      if (notes.every((n, i) => n.string === notes[0].string + i && (n.end ?? Infinity) > time)) {
        const energy = (first.energy * a.length + accent.energy * b.length) / notes.length;
        chords.pop();
        chords.push([index, { notes, energy }]);
        continue;
      }
    }
    chords.push([index, accent]);
  }
  return chords;
}

// Every chord gets a star, even when it's quiet. Also catch two-note accents,
// but avoid several launches from the pairs inside a single sweeping strum.
export function shootingStars(events, session = 0) {
  const flights = [];
  const chords = starAccents(events);
  for (const [i, [index, { notes, energy }]] of chords.entries()) {
    const time = events[index].time;
    if (notes.length === 2) {
      const next = chords[i + 1];
      if (time - (flights.at(-1)?.time ?? -Infinity) < 0.55) continue;
      if (next && next[1].notes.length >= 3 && events[next[0]].time - time < 0.18) continue;
    }
    const large = notes.length >= 4;
    const random = pluckRandom(notes[0], session);
    // Vary the launch edge, height and angle, but avoid long runs from one side.
    const inset = 0.04 + 0.15 * random() ** 2;
    const startY = 0.06 + 0.42 * random();
    const endY = startY + 0.24 + (0.69 - startY) * random();
    const previous = flights.at(-1)?.fromLeft;
    const fromLeft = flights.length >= 2 && previous === flights.at(-2).fromLeft ? !previous : random() < 0.5;
    flights.push({
      time, index, fromLeft, inset, startY, endY,
      // Use the whole attack's mean dynamics, independent of string count.
      scale: 0.52 + 0.82 * energy,
      brightness: 0.28 + 0.72 * energy,
      tail: 0.16 + 0.35 * energy,
      dust: Array.from({ length: large ? 58 : 32 }, () => ({
        along: random(), offset: (random() - 0.5) * random(), size: 0.055 + 0.21 * random(),
      })),
    });
  }
  return flights;
}

const crossing = 0.82;
const lifetime = crossing * 1.5;

// Bake the distant, uneven band of stars once. Only foreground stars twinkle.
function skyTexture(random) {
  return texture(512, (pen) => {
    const sky = pen.createRadialGradient(0.21, -0.19, 0, 0.21, -0.19, 1.22);
    sky.addColorStop(0, '#121d39');
    sky.addColorStop(0.54, '#090e20');
    sky.addColorStop(1, '#050505');
    pen.fillStyle = sky;
    pen.fillRect(-1, -1, 2, 2);
    for (let i = 0; i < 1100; i++) {
      const x = 2 * random() - 1;
      const y = i % 3 ? -0.21 - 0.48 * x + (random() + random() - 1) * 0.68 : 2 * random() - 1;
      pen.fillStyle = i % 4 ? '#bad4ff' : '#ffe4af';
      pen.globalAlpha = 0.07 + 0.44 * random() ** 3;
      const d = 0.002 + 0.004 * random();
      pen.fillRect(x, y, d, d);
    }
  });
}

export function createStarlight(ctx, events) {
  const session = Math.floor(Math.random() * 0x100000000);
  const paths = shootingStars(events, session);
  const marked = new Set(paths.map(({ index }) => index));
  const random = pluckRandom(events[0].notes[0], session);
  const star = glint();
  const sky = skyTexture(random);
  const blue = light(220);
  const gold = light(42);
  const twinkles = Array.from({ length: 46 }, () => ({
    x: random(), y: random(), phase: random() * 6.28, speed: 0.48 + random(), radius: 0.8 + 3.7 * random() ** 3,
  }));
  const stamp = (tile, x, y, r, opacity) => {
    if (opacity <= 0.01 || r <= 0) return;
    ctx.globalAlpha = Math.min(1, opacity);
    ctx.drawImage(tile, x - r, y - r, 2 * r, 2 * r);
  };

  // Put a little gold star above the chord. It follows the same column
  // as the frets, then flashes on the very frame the meteor appears.
  function cues(t, positions, y, step, still) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const { index, x } of positions) {
      if (!marked.has(index)) continue;
      const age = t - events[index].time;
      if (age >= 0.24) continue;
      const pulse = still || age < 0 ? 0 : (1 - age / 0.24) ** 2;
      const alpha = age < 0 ? 0.9 : 1 - age / 0.24;
      const r = Math.min(7.5, step * 0.32) * (1 + pulse);
      stamp(gold, x, y, r * 2, alpha * (0.7 + pulse));
      stamp(star, x, y, r, alpha);
    }
    ctx.restore();
  }

  // The head starts inside the score at peak brightness on the attack.
  // The normalized endpoints keep a given flight intact across resizes and seeks.
  function meteor(path, w, h, age) {
    if (age < 0) return;
    const u = age / crossing;
    const travel = path.inset + u;
    const rise = h * (path.endY - path.startY);
    const length = Math.hypot(w, rise);
    const dx = length * travel;
    const tail = length * path.tail;
    const r = Math.min(w, h * 1.5) * 0.041 * path.scale;
    const fade = path.brightness * Math.min(1, (1.5 - u) * 2);
    ctx.save();
    ctx.translate(path.fromLeft ? 0 : w, h * path.startY);
    if (!path.fromLeft) ctx.scale(-1, 1);
    const angle = Math.atan2(rise, w);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'lighter';
    const streak = ctx.createLinearGradient(dx, 0, dx - tail, 0);
    streak.addColorStop(0, '#fffef7');
    streak.addColorStop(0.16, '#ffe1a6');
    streak.addColorStop(0.47, '#92b5ffd1');
    streak.addColorStop(1, '#6883ff00');
    ctx.fillStyle = streak;
    for (const width of [0.48, 0.19, 0.054]) {
      ctx.globalAlpha = fade * (width > 0.2 ? 0.08 : width > 0.1 ? 0.23 : 0.98);
      ctx.beginPath();
      ctx.moveTo(dx, -r * width);
      ctx.lineTo(dx - tail, 0);
      ctx.lineTo(dx, r * width);
      ctx.fill();
    }
    for (const mote of path.dust) {
      const since = travel - mote.along;
      if (since < 0 || since > path.tail) continue;
      const power = Math.sin(since * Math.PI / path.tail) ** 2;
      stamp(star, length * mote.along, mote.offset * r * (0.3 + 5 * since), r * mote.size, fade * power);
    }
    stamp(blue, dx, 0, r * 4, fade * 0.54);
    stamp(gold, dx, 0, r * 1.8, fade);
    ctx.translate(dx, 0);
    ctx.rotate(-angle - 0.23 + u * 0.56);
    stamp(star, 0, 0, r * 1.36, fade);
    ctx.rotate(Math.PI / 4);
    stamp(star, 0, 0, r * 0.58, fade);
    ctx.restore();
  }

  function draw(t, w, h, still) {
    ctx.save();
    ctx.drawImage(sky, 0, 0, w, h);
    for (const s of twinkles) {
      const flicker = Math.sin(s.phase + (still ? 0 : t * s.speed)) ** 8;
      stamp(star, w * s.x, h * s.y, s.radius * (0.85 + flicker), 0.36 + 0.58 * flicker);
    }
    if (!still) {
      // Let a tail finish fading when two accented chords arrive together.
      for (let i = attackAt(paths, t); i >= 0 && t - paths[i].time < lifetime; i--) {
        meteor(paths[i], w, h, t - paths[i].time);
      }
    }
    ctx.restore();
  }
  return { draw, cues };
}
