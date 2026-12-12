import { texture } from './glow.js';

// One uninterrupted wire. Its white center, colored falloff and feathered
// ends are baked together so attack and release can only change opacity.
function wire(hue) {
  return texture(128, (pen) => {
    const cross = pen.createLinearGradient(0, -0.68, 0, 0.68);
    for (const [stop, lightness, alpha] of [
      [0, 54, 0], [0.25, 55, 0.12], [0.41, 60, 0.49], [0.465, 73, 0.9], [0.48, 94, 1],
    ]) {
      const color = `hsla(${hue}, 100%, ${lightness}%, ${alpha})`;
      cross.addColorStop(stop, color);
      cross.addColorStop(1 - stop, color);
    }
    pen.fillStyle = cross;
    pen.fillRect(-1, -1, 2, 2);

    pen.globalCompositeOperation = 'destination-in';
    const fade = pen.createLinearGradient(-1, 0, 1, 0);
    for (const [stop, alpha] of [[0, 0], [0.08, 0.04], [0.25, 0.36], [0.41, 0.86]]) {
      const color = `rgba(255,255,255,${alpha})`;
      fade.addColorStop(stop, color);
      fade.addColorStop(1 - stop, color);
    }
    fade.addColorStop(0.5, '#fff');
    pen.fillStyle = fade;
    pen.fillRect(-1, -1, 2, 2);

    // Widen the glow just around the playhead. The continuous white
    // thread stays the same thickness all the way through the swell.
    pen.globalCompositeOperation = 'destination-over';
    pen.scale(0.34, 1);
    const center = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    center.addColorStop(0, `hsla(${hue}, 100%, 81%, 0.94)`);
    center.addColorStop(0.23, `hsla(${hue}, 100%, 65%, 0.51)`);
    center.addColorStop(0.55, `hsla(${hue}, 100%, 56%, 0.14)`);
    center.addColorStop(1, `hsla(${hue}, 100%, 50%, 0)`);
    pen.fillStyle = center;
    pen.fillRect(-1, -1, 2, 2);
  });
}

export function createStrings(ctx) {
  const wires = new Map();
  return function drawStrings(head, cy, radius, sounding, hueFor, accents) {
    const reach = radius * 16;
    const height = radius * 1.05;
    const opacity = ctx.globalAlpha;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const { note, frame, strength } of sounding) {
      if (!frame) continue;
      const hue = hueFor(note);
      if (!wires.has(hue)) {
        if (wires.size >= 48) wires.clear();
        wires.set(hue, wire(hue));
      }
      // A rolled chord receives one gentle lift when its final string lands.
      let lift = 0;
      for (const hit of sounding) {
        const chord = accents.get(hit.index);
        if (chord?.notes.includes(note)) {
          lift = chord.impact;
          break;
        }
      }
      const attack = frame.reduced ? 1 : 1 - 0.28 * Math.max(0, 1 - frame.age / 0.035) ** 2;
      const power = (0.33 + 0.42 * strength) * (1 + 0.3 * lift);
      ctx.globalAlpha = opacity * frame.level * attack * Math.min(1, power);
      ctx.drawImage(wires.get(hue), head - reach, cy(note.string) - height, reach * 2, height * 2);
    }
    ctx.restore();
  };
}
