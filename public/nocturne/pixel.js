import { light, pluckRandom } from './glow.js';
import { positionAt } from './navigation.js';

// Small indexed sprites keep the silhouette sharp at phone scale.
const heart = [
  '..222...222..',
  '.24442.24442.',
  '2455442444442',
  '2454444444432',
  '2444444444332',
  '2344444443332',
  '.23444443332.',
  '..234443332..',
  '...2343332...',
  '....23332....',
  '.....232.....',
  '......2......',
];
const spark = ['..4..', '..5..', '45554', '..5..', '..4..'];

// Five-bit rows of a 5 x 7 font. Paint at double resolution to leave a
// half-block dark keyline around each white digit, even against a flash.
const digits = [
  [14, 17, 17, 17, 17, 17, 14],
  [ 4, 12,  4,  4,  4,  4, 14],
  [14, 17,  1,  2,  4,  8, 31],
  [30,  1,  1, 14,  1,  1, 30],
  [ 2,  6, 10, 18, 31,  2,  2],
  [31, 16, 16, 30,  1,  1, 30],
  [14, 16, 16, 30, 17, 17, 14],
  [31,  1,  2,  4,  8,  8,  8],
  [14, 17, 17, 14, 17, 17, 14],
  [14, 17, 17, 15,  1,  1, 14],
];
const brackets = { '<': [0, 2, 4, 8, 4, 2, 0], '>': [0, 8, 4, 2, 4, 8, 0] };

// A small mixed-case alphabet on the same grid as the frets.
const letters = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  E: [31, 16, 16, 30, 16, 16, 31],
  G: [14, 17, 16, 23, 17, 17, 14],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  P: [30, 17, 17, 30, 16, 16, 16],
  S: [15, 16, 16, 14, 1, 1, 30],
  W: [17, 17, 17, 21, 21, 21, 10],
  Y: [17, 17, 10, 4, 4, 4, 4],
  a: [0, 0, 14, 1, 15, 17, 15],
  c: [0, 0, 15, 16, 16, 16, 15],
  d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 15],
  f: [6, 9, 8, 28, 8, 8, 8],
  g: [0, 0, 15, 17, 17, 15, 1, 14],
  h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21],
  n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 0, 30, 17, 17, 17, 30, 16],
  r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30],
  t: [0, 8, 30, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13],
  v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 17, 21, 21, 10],
  x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 17, 15, 1, 14],
  z: [0, 0, 31, 2, 4, 8, 31],
  '!': [4, 4, 4, 4, 4, 0, 4],
};

function wordTile(word) {
  const rows = Array.from({ length: 8 }, (_, y) => [...word].map(char => {
    const bits = (letters[char][y] ?? 0).toString(2).padStart(5, '0');
    return 'il!'.includes(char) ? bits.slice(1, 4) : bits;
  }).join('0'));
  // Light catches the upper edges. A hot pink shadow stays one block below.
  const pixels = [...rows, '0'.repeat(rows[0].length)].map((row, y) =>
    [...row].map((bit, x) => {
      const above = rows[y - 1]?.[x] === '1';
      if (bit === '0') return above ? '1' : '.';
      return above ? '2' : '3';
    }).join(''));
  const palette = ['', '#a41660', '#ff68b5', '#ffb5df'];
  const tile = document.createElement('canvas');
  tile.width = pixels[0].length * 2 + 2;
  tile.height = pixels.length * 2 + 2;
  const pen = tile.getContext('2d');
  for (const outline of [1, 0]) {
    pixels.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === '.') return;
      pen.fillStyle = outline ? '#250825' : palette[key];
      pen.fillRect(x * 2 + 1 - outline, y * 2 + 1 - outline, 2 + 2 * outline, 2 + 2 * outline);
    }));
  }
  return tile;
}

const lifetime = 0.88;
const choices = [
  ['Nice!', 'Sweet!', 'Cool!', 'Lovely!', 'Yeah!', 'Clean!', 'Smooth!', 'Yay!'],
  ['Great!', 'Wow!', 'Bravo!', 'Magic!', 'Perfect!', 'Awesome!', 'Gorgeous!', 'Stellar!'],
  ['Super!', 'Amazing!', 'Excellent!', 'Wonderful!', 'Beautiful!', 'Brilliant!', 'Epic!', 'Encore!'],
];

// Draw each word once per shuffle. Favor bigger reactions on strong chords,
// and keep the last six out of the next draw even across a reshuffle.
function cheerPicker() {
  const recent = [];
  let remaining = [];
  return (impact, random) => {
    if (!remaining.length) remaining = choices.flat();
    const fresh = remaining.filter(word => !recent.includes(word));
    const tier = choices[impact >= 0.65 ? 2 : impact >= 0.32 ? 1 : 0];
    const matched = fresh.filter(word => tier.includes(word));
    const pool = matched.length && random() < 0.6 ? matched : fresh;
    const word = pool[Math.floor(random() * pool.length)];
    remaining.splice(remaining.indexOf(word), 1);
    recent.push(word);
    if (recent.length > 6) recent.shift();
    return word;
  };
}

// Pick a free gap near the chord, including the space above and below
// the strings. Keep each landing spot for the session, even after seeking.
export function pixelCheers(events, accents, strings, session = 0) {
  const cheers = [];
  const pickWord = cheerPicker();
  const lastUsed = Array(strings + 1).fill(-Infinity);
  for (const [index, { notes, impact }] of accents) {
    // Accents already group rolls and count each string once. Keep dyad hearts quiet.
    if (notes.length < 3) continue;
    const time = events[index].time;
    const random = pluckRandom(notes[0], session);
    const last = cheers.at(-1);
    const middle = (notes[0].string + notes.at(-1).string - 1) / 2;
    const left = random() < (last?.left ? 0.3 : 0.6);
    let gap = 0, best = -Infinity;
    for (let i = 0; i <= strings; i++) {
      // Leave the heart room to rise on the left of the playhead.
      const inHeartPath = left && i >= middle - 1.8 && i <= middle + 0.5;
      const score = random() - Math.abs(middle - i) * 0.14 - (inHeartPath ? 0.7 : 0)
        - (time - lastUsed[i] < lifetime ? 4 : 0) - (last?.gap === i ? 1 : 0);
      if (score > best) { gap = i; best = score; }
    }
    lastUsed[gap] = time;
    const word = pickWord(impact, random);
    cheers.push({ index, time, word, gap, left, offset: random(), drift: random() - 0.5 });
  }
  return cheers;
}

function fretTile(value) {
  const tile = document.createElement('canvas');
  const chars = String(value);
  tile.width = chars.length * 12;
  tile.height = 16;
  const pen = tile.getContext('2d');
  for (const outline of [1, 0]) {
    pen.fillStyle = outline ? '#1d081c' : '#fff';
    const block = 2 + 2 * outline;
    for (let i = 0; i < chars.length; i++) {
      const glyph = digits[chars[i]] ?? brackets[chars[i]];
      glyph.forEach((row, y) => {
        for (let x = 0; x < 5; x++) {
          if (row & (16 >> x)) pen.fillRect(12 * i + 2 * x + 1 - outline, 2 * y + 1 - outline, block, block);
        }
      });
    }
  }
  return tile;
}

function sprite(rows, palette) {
  const tile = document.createElement('canvas');
  tile.width = rows[0].length;
  tile.height = rows.length;
  const pen = tile.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key === '.') return;
    pen.fillStyle = palette[+key];
    pen.fillRect(x, y, 1, 1);
  }));
  return tile;
}

function jewel(colors) {
  const edge = [3, 2, 1, 0, 0, 0, 0, 0, 1, 2, 3];
  return sprite(edge.map((cut, i) => {
    const width = 13 - 2 * cut;
    const side = '.'.repeat(cut);
    const row = i === 0 ? '5'.repeat(width) : i === 10 ? '3'.repeat(width)
      : (i < 5 ? '54' : '43') + '1'.repeat(width - 4) + (i < 5 ? '34' : '23');
    return side + row + side;
  }), colors);
}

export function createPixel(ctx, events = [], accents = new Map(), strings = 6) {
  const frets = new Map();
  const palettes = new Map();
  const cheers = pixelCheers(events, accents, strings, Math.floor(Math.random() * 0x100000000));
  const words = new Map();
  function set(hue) {
    if (palettes.has(hue)) return palettes.get(hue);
    const colors = ['', '#31072d', '#ca126a', `hsl(${hue},100%,57%)`, `hsl(${hue},100%,76%)`, '#fff3ff'];
    const tiles = { haze: light(hue), heart: sprite(heart, colors),
      spark: sprite(spark, colors), jewel: jewel(colors) };
    palettes.set(hue, tiles);
    return tiles;
  }

  function stamp(tile, x, y, unit) {
    const w = tile.width * unit, h = tile.height * unit;
    ctx.drawImage(tile, x - w / 2, y - h / 2, w, h);
  }

  function fret(value, x, y, size, step, scale) {
    if (!frets.has(value)) frets.set(value, fretTile(value));
    // Snap the whole glyph to the device grid. Scrolling and lighting up
    // must never change stroke widths or the spacing between two digits.
    const unit = Math.max(1, Math.round(Math.min(size / 8.4, step * 0.084) * scale));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    stamp(frets.get(value), Math.round(x * scale) / scale, Math.round(y * scale) / scale, unit / (2 * scale));
    ctx.restore();
  }

  function line(x, top, step, strings) {
    const tiles = set(330);
    const unit = Math.min(2, step / 15);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const heartUnit = Math.min(1.5, step * 0.04);
    stamp(tiles.heart, x, top - step * 0.57 - tiles.heart.height * heartUnit / 2, heartUnit);
    stamp(tiles.spark, x, top + step * (strings - 0.16), unit);
    ctx.fillStyle = '#ff99cf';
    ctx.fillRect(x - 0.72, top - step * 0.53, 1.44, step * (strings + 0.06));
    ctx.restore();
  }

  function hit(x, y, size, step, note, frame, strength, hue) {
    const tiles = set(hue);
    const { level, age, reduced } = frame;
    const unit = Math.min(step * 0.084, size * 0.153);
    const r = 5.5 * unit;
    ctx.save();
    ctx.globalAlpha = Math.min(1, strength * level);
    stamp(tiles.haze, x, y, r * 0.084);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = `hsl(${hue},100%,73%)`;
    if (!reduced && age < 0.36) {
      const u = Math.floor(age * 24) / 9;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + note.start * 37 + note.string;
        const reach = r * (1.24 + u * (1.4 + strength));
        const dx = Math.round(Math.cos(a) * reach / unit) * unit;
        const dy = Math.round(Math.sin(a) * reach * 0.8 / unit) * unit;
        ctx.globalAlpha = Math.min(1, (1 - u) * level * strength * 1.4);
        if (i % 3) ctx.fillRect(x + dx, y + dy, unit, unit);
        else stamp(tiles.spark, x + dx, y + dy, unit * 0.76);
      }
    }
    ctx.globalAlpha = level;
    stamp(tiles.jewel, x, y, unit);
    ctx.restore();
  }

  // Float in screen space once released. Only the launch point comes
  // from the chord, so the heart does not move along with the tab.
  function chord(origin, ys, size, step, age, impact, hue, seed) {
    const tiles = set(hue);
    const u = Math.min(1, age / lifetime);
    const open = 1 - Math.max(0, 1 - age / 0.13) ** 3;
    const rise = 1 - (1 - u) ** 1.7;
    // Launch between two strings and drift into the space behind the
    // chord, so the scrolling fret column doesn't catch the heart.
    const gaps = Math.round((ys.at(-1) - ys[0]) / step);
    const mid = ys[0] + (Math.floor((gaps - 1) / 2) + 0.5) * step;
    const dir = Math.sin(seed * 42) < 0 ? -1 : 1;
    const drift = 3.8 * rise + 0.48 * Math.sin(6 * u) * dir;
    const x = origin - size * (3.45 + 0.5 * Math.cos(seed * 82) + drift);
    const y = mid + step * (0.61 - 2.8 * rise);
    const unit = Math.min(step / 15, size / 7) * (0.72 + impact * 0.61) * open;
    if (unit < 0.05) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - u) * 2.1) * open;
    stamp(tiles.haze, x, y, unit * 0.34);
    ctx.imageSmoothingEnabled = false;
    stamp(tiles.heart, x, y, unit);
    stamp(tiles.spark, x + dir * unit * 7, y - 4.5 * unit, unit * 0.63);
    if (impact > 0.36) stamp(tiles.spark, x - dir * unit * 8, y + unit, unit * 0.86);
    ctx.restore();
  }

  function cheer(t, layout, moving, top, step, scale) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = positionAt(cheers, t, cue => cue.time); i >= 0; i--) {
      const cue = cheers[i];
      const u = (t - cue.time) / lifetime;
      if (u >= 1) break;
      const origin = moving ? layout.lightPositions.find(p => p.index === cue.index)?.x : layout.head;
      if (origin == null) continue;
      if (!words.has(cue.word)) words.set(cue.word, wordTile(cue.word));
      const tile = words.get(cue.word);
      const rise = 1 - (1 - u) ** 2;
      const edge = cue.gap === 0 || cue.gap === strings;
      const pixels = Math.min(step * (edge ? 0.055 : 0.043), layout.right / 176, 3);
      const unit = Math.max(1, Math.round(pixels * scale)) / (2 * scale);
      const w = tile.width * unit, h = tile.height * unit;
      // Flip inward near a page edge. Don't switch sides mid-flight.
      const left = origin + w + step * 0.55 > layout.right || (cue.left && origin > w + step * 0.55);
      const room = left ? origin : layout.right - origin;
      const margin = Math.min(step * 0.52, layout.right * 0.06);
      const spread = Math.min(layout.right * 0.14, Math.max(0, room - w - margin - 8));
      const distance = w / 2 + margin + spread * cue.offset;
      const center = origin + (left ? -distance : distance) + step * 0.43 * cue.drift * rise;
      const x = Math.max(4, Math.min(layout.right - w - 4, center - w / 2));
      const middle = top + step * (cue.gap - 0.5);
      const clearance = edge ? (layout.lines.length === 2 ? 0.72 : 1.08) : 0.62;
      const lift = Math.max(step * 0.1, Math.min(step * 0.44, step * clearance - h));
      const y = middle + step * (cue.gap === 0 ? -0.2 : cue.gap === strings ? 0.2 : 0)
        + lift * (0.5 - rise) - h / 2;
      ctx.globalAlpha = Math.min(1, u * 12, (1 - u) * 3.6);
      ctx.drawImage(tile, Math.round(x * scale) / scale, Math.round(y * scale) / scale, w, h);
    }
    ctx.restore();
  }

  return { line, hit, chord, fret, cheer };
}
