import { glowFrame, light, noteEnergy, soundingNotes, texture } from './glow.js';

export const bandHues = [354, 27, 49, 148, 193, 263, 326];

// Stretch a single fading strip per hue. Bake the fine wire and its
// two offset reflections into the soft wash so a chord costs seven strips.
function ribbon(hue) {
  return texture(128, (pen) => {
    const wash = pen.createLinearGradient(0, -1, 0, 1);
    for (const [stop, alpha] of [[0, 0], [0.32, 0.3], [0.5, 0.8], [0.68, 0.3], [1, 0]]) {
      wash.addColorStop(stop, `hsla(${hue}, 100%, 56%, ${alpha})`);
    }
    pen.fillStyle = wash;
    pen.fillRect(-1, -1, 2, 2);
    pen.fillStyle = `hsl(${hue}, 100%, 78%)`;
    pen.fillRect(-1, -0.03125, 2, 0.0625);
    pen.globalAlpha = 0.32;
    pen.fillRect(-0.79, -0.1875, 1.58, 0.03125);
    pen.fillRect(-0.44, 0.125, 0.88, 0.03125);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-in';
    const fade = pen.createLinearGradient(-1, 0, 1, 0);
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(0.335, '#fffd');
    fade.addColorStop(0.5, '#fff');
    fade.addColorStop(0.665, '#fffd');
    fade.addColorStop(1, '#fff0');
    pen.fillStyle = fade;
    pen.fillRect(-1, -1, 2, 2);
  });
}

export function createBands(ctx) {
  const tiles = new Map();
  function draw(t, events, layout, cy, step, size, w, hueFor, reduced) {
    const { active, lightPositions, head } = layout;
    if (active < 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const opacity = ctx.globalAlpha;
    for (const { index, x, note } of soundingNotes(events, lightPositions, active)) {
      const start = events[index].time;
      const frame = glowFrame(t - start, note.end - start, index === active, reduced);
      if (!frame) continue;
      const hue = hueFor(note);
      if (!tiles.has(hue)) tiles.set(hue, { strip: ribbon(hue), shine: light(hue) });
      const { strip, shine } = tiles.get(hue);
      const y = cy(note.string);
      const energy = noteEnergy(note);
      const edge = x < 0 ? Math.max(0, 1 + x / (0.24 * w)) : 1;
      const power = opacity * edge * frame.level * (0.32 + 0.66 * energy);
      const breath = reduced ? 0 : Math.sin(frame.age * 6 - note.string * 0.36);
      const radius = step * (0.61 + 0.13 * energy + 0.04 * breath);
      // Center one strip on the cursor so the two fades never add together.
      const reach = size * (5 + 4 * frame.travel) + w * 0.32 * energy ** 2;
      ctx.globalAlpha = power;
      ctx.drawImage(strip, head - reach, y - radius, reach * 2, radius * 2);

      // Twin glints travel out along the upper reflection.
      if (reduced || frame.travel >= 1) continue;
      const width = size * (1.3 + energy);
      const offset = reach * 0.62 * frame.travel;
      ctx.globalAlpha = power * (1 - frame.travel ** 3);
      const top = y - radius * 0.17 - 2;
      ctx.drawImage(shine, head - offset - width, top, width, 4);
      ctx.drawImage(shine, head + offset, top, width, 4);
    }
    ctx.restore();
  }
  return { draw };
}
