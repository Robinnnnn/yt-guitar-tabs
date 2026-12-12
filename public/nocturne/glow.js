// Motion follows the recording clock across pauses, speed changes and seeks.
export const effects = ['bloom', 'glimmer', 'strings', 'snowfall', 'starlight', 'pixel', 'velvet'];

export function nextGlow(current) {
  return effects[(effects.indexOf(current) + 1) % effects.length];
}

const songLighting = new Map([
  ['gIrNZxDOYUY', 'pixel'],      // Nocturne, Op. 9 No. 2
  ['ej95s3triFs-full', 'starlight'],
  ['ej95s3triFs', 'starlight'], // Autumn Leaves studies
  ['ej95s3triFs-195', 'starlight'],
  ['4fuF9uU26X8', 'snowfall'],  // I'll Be Home for Christmas
  ['janKkHWiP38', 'snowfall'],  // Have Yourself a Merry Little Christmas
]);

// Explicit shared links take precedence, including the retired effects.
export function resolveGlow(name, songId) {
  if (name === 'echo') return 'strings';
  if (name === 'original') return null;
  if (effects.includes(name) || ['halo', 'glass', 'spark', 'opal', 'bands'].includes(name)) return name;
  return songLighting.get(songId) ?? 'glimmer';
}

export const spotlightHues = [274, 333, 187, 25, 148, 48, 215];

// A fresh attack on a string damps its preceding note, even if the
// transcribed intervals overlap. Other strings can keep ringing.
export function soundingNotes(events, positions, active) {
  const seen = new Set();
  const result = [];
  for (let i = positions.length - 1; i >= 0; i--) {
    const { index, x } = positions[i];
    if (index > active) continue;
    for (const note of events[index].notes) {
      if (seen.has(note.string)) continue;
      seen.add(note.string);
      result.push({ index, x, note });
    }
    if (seen.size === 7) break;
  }
  return result.reverse();
}

export function glowFrame(age, duration, current, reduced) {
  if (age < 0) return null;
  const release = Math.max(0.13, duration);
  if (reduced) {
    return age <= release ? { age: 0.06, level: current ? 1 : 0.4, travel: 1, reduced: true } : null;
  }
  // The halo belongs to the ringing string. A new attack on another
  // string must not step its brightness down. Only the accent is brief.
  const lifetime = release + 0.08;
  if (age >= lifetime) return null;
  // Keep the initial impact bright, then let the decay ease into silence.
  const peak = Math.min(0.055, lifetime * 0.12);
  const remaining = Math.min(1, (lifetime - age) / (lifetime - peak));
  return {
    age,
    level: remaining ** 1.55,
    travel: 1 - Math.max(0, 1 - age / 0.31) ** 2,
  };
}

const tint = (h, l, a = 1) => `hsla(${h}, 100%, ${l}%, ${a})`;

// The same small radial texture supplies the halo, string reflections and
// spark trails. Keep the cost independent of the size of the video.
export function texture(size, paint) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const pen = tile.getContext('2d');
  pen.translate(size / 2, size / 2);
  pen.scale(size / 2, size / 2);
  paint(pen);
  return tile;
}

export function light(hue, fit = 1) {
  return texture(96, (pen) => {
    const fill = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    // Preserve the bright center when a short margin compresses the falloff.
    const stop = value => value / (fit + (1 - fit) * value);
    fill.addColorStop(0, tint(hue, 95));
    fill.addColorStop(stop(0.13), tint(hue, 72, 0.9));
    fill.addColorStop(stop(0.31), tint(hue, 63, 0.53));
    fill.addColorStop(stop(0.58), tint(hue, 52, 0.15));
    fill.addColorStop(1, tint(hue, 47, 0));
    pen.fillStyle = fill;
    pen.fillRect(-1, -1, 2, 2);
  });
}

// A pinpoint reflection with long, tapered rays. Cache the white shape
// once and tint the softer light behind it with the string color.
export function glint() {
  return texture(96, (pen) => {
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.moveTo(1, 0);
    for (let i = 0; i < 4; i++) {
      pen.bezierCurveTo(0.12, 0.05, 0.05, 0.12, 0, 1);
      pen.rotate(Math.PI / 2);
    }
    pen.fill();
  });
}

export function noteEnergy(note) {
  const amount = note.dynamics ?? 50 + 3 * ((note.velocity ?? 75) - 75);
  return Math.min(1, Math.max(0, amount / 100));
}

// A wider finger roll can start with a pinched pair. Require a continuous
// sweep in one direction, with earlier strings still ringing at the last hit.
function rollEnd(events, first) {
  const start = events[first];
  if (!start.notes.length || start.notes.length > 2 || events[first + 1]?.notes.length !== 1) return first;
  const strings = start.notes.map(note => note.string);
  const low = Math.min(...strings), high = Math.max(...strings);
  if (high - low !== strings.length - 1) return first;
  const direction = events[first + 1].notes[0].string > high ? 1 : -1;
  let previous = direction === 1 ? high : low;
  let ringingUntil = Math.min(...start.notes.map(note => note.end ?? Infinity));
  let last = first;
  for (let i = first + 1; i < events.length; i++) {
    const { time, notes } = events[i];
    if (time - start.time > 0.45 || time - events[i - 1].time > 0.18 || time >= ringingUntil) break;
    if (notes.length !== 1 || notes[0].string !== previous + direction) break;
    previous = notes[0].string;
    ringingUntil = Math.min(ringingUntil, notes[0].end ?? Infinity);
    last = i;
  }
  return last - first + start.notes.length >= 3 ? last : first;
}

// Some strums are split across adjacent events. Keep individual attacks
// exactly where they are, then bloom once at the final attack of the group.
export function chordAccents(events) {
  const accents = new Map();
  for (let i = 0; i < events.length; i++) {
    const strings = new Map();
    const start = events[i].time;
    const end = rollEnd(events, i);
    for (;;) {
      for (const note of events[i].notes) strings.set(note.string, note);
      if (i >= end && (!events[i + 1] || events[i + 1].time - start > 0.065)) break;
      i++;
    }
    if (strings.size < 2) continue;
    const notes = [...strings.values()].sort((a, b) => a.string - b.string);
    const energy = notes.reduce((sum, note) => sum + noteEnergy(note), 0) / notes.length;
    const impact = Math.min(1, (notes.length - 1) ** 1.4 * (0.075 + 0.17 * energy));
    accents.set(i, { notes, energy, impact });
  }
  return accents;
}

// One random seed per player. Pausing and rewinding keep the same
// pattern, even though the next visit has a different one.
export function pluckRandom(note, session) {
  let seed = session ^ Math.imul(Math.round(note.start * 1000) + 1, 0x9e3779b1) ^ (note.string << 16) ^ note.fret;
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

export function glimmerPattern(note, chord = [note], session = 0) {
  const random = pluckRandom(note, session);
  const rank = chord.filter((n) => n.string > note.string).length;
  const energy = noteEnergy(note);
  const sparkCount = 3 + Math.floor((5 + energy * 11) * random());
  // The softer half of the recording gets only the reflection. Add a
  // few points of light on accents, with the widest spread at the peak.
  const accent = Math.max(0, (energy - 0.64) / 0.36);
  const glimmerCount = Math.floor(accent * (2 + 3 * accent) + random());
  const bias = 0.12 + random() * 0.76;
  const wind = random() * 2.5 - 1.25;
  return {
    delay: rank * Math.min(0.04, 0.16 / chord.length),
    tilt: 0.7 * random() - 0.28,
    side: random() < 0.5 ? -1 : 1,
    speed: 0.38 + random() * 0.32,
    sparkCount,
    glimmerCount,
    energy,
    flecks: Array.from({ length: Math.max(sparkCount, glimmerCount) }, () => ({
      side: random() < bias ? -1 : 1,
      reach: (0.42 + random() * 3.25) * (0.75 + energy * 0.65),
      lift: wind + 2.8 * random() - 1.4,
      peak: 0.02 + 0.32 * random() ** 1.65,
      rise: 0.12 + random() * 0.09,
      fade: 0.36 + random() * 0.22,
      size: 0.14 + random() ** 3 * 0.53,
      spin: random() * Math.PI * 2,
    })),
  };
}

// A soft reflection turns slowly around the rim. Its brightness still
// follows the sounding note, independently of the tiny points around it.
function rimLight(r, { age, reduced }, { tilt, side, speed }, shine) {
  if (reduced) {
    shine(r * 0.65, -r * 0.75, r * 0.52, r * 0.28, 0.66);
    return;
  }
  const spread = 1 - Math.max(0, 1 - age / speed) ** 2;
  const angle = -1.29 + tilt + 0.64 * spread;
  const x = side * r * Math.cos(angle), y = r * Math.sin(angle);
  const gleam = 0.18 + 0.27 * (1 - spread) + 0.52 * Math.max(0, 1 - (age / 0.3) ** 2) ** 2;
  shine(x, y, 1.22 * r, r * 0.25, gleam);
  shine(x, y, r * 0.46, r * 0.36, gleam);
}

export function glimmerPower(age, { rise, fade }) {
  if (age <= 0 || age >= rise + fade) return 0;
  const u = age < rise ? age / rise : 1 - (age - rise) / fade;
  return u * u * (3 - 2 * u);
}

function lens(hue, shade, style) {
  return texture(96, (pen) => {
    const ring = style === 'halo';
    const glass = style === 'glass';
    const fill = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    fill.addColorStop(0, tint(hue, ring ? 4 : 18 + shade * 3));
    fill.addColorStop(0.61, tint(hue, ring ? 7 : 28 + shade * 4));
    fill.addColorStop(0.83, tint(hue, ring ? 14 : 60 + shade * 4));
    fill.addColorStop(0.94, tint(hue, ring ? 72 : 91));
    fill.addColorStop(1, tint(hue, 68, 0.8));
    pen.fillStyle = fill;
    pen.beginPath();
    pen.arc(0, 0, 1, 0, Math.PI * 2);
    pen.fill();
    if (glass) {
      pen.strokeStyle = '#fffffff2';
      pen.lineWidth = 0.09;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.arc(0, 0, 0.77, 3.6, 4.65);
      pen.stroke();
      pen.strokeStyle = tint(hue, 87);
      pen.beginPath();
      pen.arc(0, 0, 0.8, 0.42, 1.5);
      pen.stroke();
    }
  });
}

export function createGlowRenderer(ctx) {
  const cache = new Map();
  const patterns = new WeakMap();
  const session = Math.floor(Math.random() * 0x100000000);
  function cached(key, make) {
    if (!cache.has(key)) {
      if (cache.size >= 48) cache.clear();
      cache.set(key, make());
    }
    return cache.get(key);
  }
  function patternFor(note, chord) {
    if (!patterns.has(note)) patterns.set(note, glimmerPattern(note, chord, session));
    return patterns.get(note);
  }

  // Keep reflections attached to their fret through a release or reattack.
  // A seek reconstructs exactly the same frame.
  function drawGlimmers(t, events, positions, cy, r, hueFor) {
    const star = cached('glint', glint);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = positions.length - 1; i >= 0; i--) {
      const { index, x } = positions[i];
      const { time, notes } = events[index];
      const age = t - time;
      if (age < 0) continue;
      if (age >= 1.1) break;
      for (const note of notes) {
        const { delay, energy, glimmerCount, flecks } = patternFor(note, notes);
        if (!glimmerCount) continue;
        const hue = hueFor(note);
        const flare = cached(hue, () => light(hue));
        for (let j = 0; j < glimmerCount; j++) {
          const f = flecks[j];
          // The leading glint is already at its peak on the attack. Only
          // softer reflections brighten gradually and sweep up the chord.
          const elapsed = j === 0 ? age : age - delay * 0.25 - f.peak * 0.3;
          const power = j === 0 ? glimmerPower(age + f.rise, f) : glimmerPower(elapsed, f) * 0.75;
          if (!power) continue;
          const cx = x + f.side * r * (1.05 + f.reach * 0.34);
          const cyStar = cy(note.string) + r * (0.62 * f.lift - 0.26 * elapsed);
          const size = r * (0.26 + f.size * 0.87) * (0.52 + 0.48 * power);
          const haze = size * 1.8;
          ctx.globalAlpha = power * energy * 0.58;
          ctx.drawImage(flare, cx - haze, cyStar - haze, haze * 2, haze * 2);
          ctx.globalAlpha = power * energy;
          ctx.drawImage(star, cx - size, cyStar - size, size * 2, size * 2);
        }
      }
    }
    ctx.restore();
  }

  function drawGlow(style, x, y, r, hue, note, frame, strength, chord, height) {
    const { level, travel } = frame;
    const shade = Math.min(3, Math.floor(note.fret / 5));
    const flare = cached(hue, () => light(hue));
    const lensStyle = style === 'glimmer' ? 'spark' : style;
    const core = cached([hue, shade, lensStyle].join('/'), () => lens(hue, shade, lensStyle));
    const alpha = ctx.globalAlpha * level;
    const shine = (cx, cy, w, h, intensity, tile = flare) => {
      ctx.globalAlpha = Math.min(1, alpha * intensity * strength);
      ctx.drawImage(tile, cx - w, cy - h, 2 * w, 2 * h);
    };
    ctx.save();
    const halo = style === 'bloom' ? 5.2 : style === 'halo' ? 2.1 : 3.1;
    // Fit the full circle inside the score. Only the outer light changes,
    // leaving the fret, orb and horizontal glint at their original sizes.
    const full = r * (halo + 0.3);
    const radius = style === 'bloom' && height
      ? Math.min(full, Math.max(r, Math.min(y, height - y) - 1)) : full;
    const fit = radius / full;
    const glow = radius < full ? cached(hue + '/bloom/' + fit, () => light(hue, fit)) : flare;
    shine(x, y, radius, radius, 0.94, glow);
    const reach = r * 4.5;
    shine(x, y, reach, r * 0.6, 0.58);
    shine(x, y, reach, 1.4, 0.8);
    if (travel < 1) {
      const tail = 1 - travel;
      if (style === 'spark') {
        const { flecks, sparkCount } = patternFor(note, chord);
        for (let i = 0; i < sparkCount; i++) {
          const f = flecks[i];
          const angle = f.spin + 0.28 * travel;
          const distance = r * (1.12 + travel * f.reach);
          const dx = Math.cos(angle) * distance;
          const dy = Math.sin(angle) * distance * 0.78;
          const size = r * (0.12 + f.size * 0.54);
          shine(x + dx, y + dy, size, size * 0.83, tail ** (0.42 + f.peak * 2) * 1.8);
        }
      } else if (style === 'halo') {
        ctx.globalAlpha = alpha * tail * 0.75;
        ctx.lineWidth = 1;
        ctx.strokeStyle = tint(hue, 80);
        ctx.beginPath();
        ctx.arc(x, y, r * (1.1 + 0.95 * travel), 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(core, x - r, y - r, 2 * r, 2 * r);
    if (style === 'glimmer') {
      ctx.translate(x, y);
      rimLight(r, frame, patternFor(note, chord), shine);
    }
    if (style === 'glass') {
      const angle = 3.63 + 0.88 * travel;
      shine(x + Math.cos(angle) * r * 0.78, y + Math.sin(angle) * r * 0.78, r * 0.48, r * 0.32, 1);
    }
    ctx.restore();
  }
  return { drawGlow, drawGlimmers };
}
