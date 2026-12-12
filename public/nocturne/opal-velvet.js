import { texture } from './glow.js';

// A continuous gradient avoids fine strands flickering as the row scrolls.
function ribbon() {
  return texture(256, (pen) => {
    const silk = pen.createLinearGradient(-0.4, -0.23, 0.4, 0.23);
    silk.addColorStop(0, '#77bfff00');
    silk.addColorStop(0.3, '#89d8ff55');
    silk.addColorStop(0.48, '#acfff1aa');
    silk.addColorStop(0.62, '#ffdab787');
    silk.addColorStop(0.77, '#c49aff66');
    silk.addColorStop(1, '#b59aff00');
    pen.fillStyle = silk;
    pen.fillRect(-1, -1, 2, 2);
    const fade = pen.createLinearGradient(0, -1, 0, 1);
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(0.14, '#fff');
    fade.addColorStop(0.86, '#fff');
    fade.addColorStop(1, '#fff0');
    pen.globalCompositeOperation = 'destination-in';
    pen.fillStyle = fade;
    pen.fillRect(-1, -1, 2, 2);
  });
}

// Keep the brightest point on the line, with a short, soft falloff ahead.
const trail = 130;
const lead = 18;
function pool(outer, inner) {
  return texture(192, (pen) => {
    const radius = 2 * trail / (trail + lead);
    pen.translate(radius - 1, 0);
    pen.scale(radius, 1);
    const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, inner);
    glow.addColorStop(0.25, inner + 'c0');
    glow.addColorStop(0.63, outer + '64');
    glow.addColorStop(1, outer + '00');
    pen.fillStyle = glow;
    pen.fillRect(-1, -1, 2, 2);
    const fade = pen.createLinearGradient(0, 0, lead / trail, 0);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.25, '#fffd');
    fade.addColorStop(0.75, '#fff2');
    fade.addColorStop(1, '#fff0');
    pen.globalCompositeOperation = 'destination-in';
    pen.fillStyle = fade;
    pen.fillRect(-1, -1, 2, 2);
  });
}

function ring(light, color) {
  return texture(96, (pen) => {
    const rim = pen.createLinearGradient(-0.7, -1, 0.63, 1);
    rim.addColorStop(0, '#fff');
    rim.addColorStop(0.28, light);
    rim.addColorStop(0.57, color);
    rim.addColorStop(0.92, light);
    rim.addColorStop(1, '#fff');
    const fill = pen.createRadialGradient(0, 0, 0, 0, 0, 0.92);
    fill.addColorStop(0, '#090912');
    fill.addColorStop(0.52, color + '54');
    fill.addColorStop(0.88, light + 'a5');
    fill.addColorStop(1, color + '88');
    pen.beginPath();
    pen.arc(0, 0, 0.92, 0, 2 * Math.PI);
    pen.fillStyle = '#090912';
    pen.fill();
    pen.fillStyle = fill;
    pen.fill();
    pen.lineWidth = 0.115;
    pen.strokeStyle = rim;
    pen.stroke();
  });
}

const opal = ['#abfff0', '#cd96ff', '#bee1ff'];
const velvet = ['#b0001c', '#e30047'];
const pink = ['#ffc4e6', '#ff3593', '#fa2082'];
const blue = ['#bcfaff', '#309fff', '#087fde'];

export function createOpalVelvet(ctx) {
  const rings = new Map();
  const halos = new Map();
  const pools = new Map();
  let veil, head, top, rowHeight, scale;

  function backdrop(effect, playhead, rowTop, height, width, intensity) {
    head = playhead;
    top = rowTop;
    rowHeight = height;
    scale = Math.min(width / 390, height / 214);
    if (effect !== 'opal' || !intensity) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.45 * intensity ** 2;
    veil ??= ribbon();
    ctx.drawImage(veil, head - 131 * scale, top, 224 * scale, height);
    ctx.restore();
  }

  // Only brightness follows the envelope. Geometry stays fixed during
  // attacks, scrubbing and reduced-motion playback alike.
  function hit(effect, x, y, r, frame, strength, overrideHue) {
    const opacity = ctx.globalAlpha;
    const power = opacity * frame.level * strength;
    if (!power) return;
    const override = overrideHue === 203 ? blue : overrideHue === 332 ? pink : null;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (effect === 'velvet') {
      const palette = override ?? velvet;
      if (!pools.has(palette)) pools.set(palette, pool(...palette.slice(-2)));
      const spread = Math.min(36 * scale, y - top, top + rowHeight - y);
      ctx.globalAlpha = Math.min(1, power * 0.96);
      ctx.drawImage(pools.get(palette), head - trail * scale, y - spread, (trail + lead) * scale, 2 * spread);
    } else {
      const palette = override ?? opal;
      const [light, color, halo] = palette;
      if (!rings.has(palette)) {
        rings.set(palette, ring(light, color));
        halos.set(palette, texture(96, (pen) => {
          const fill = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
          fill.addColorStop(0, halo);
          fill.addColorStop(1, halo + '00');
          pen.fillStyle = fill;
          pen.fillRect(-1, -1, 2, 2);
        }));
      }
      ctx.globalAlpha = Math.min(1, power * 0.42);
      ctx.drawImage(halos.get(palette), x - 32 * scale, y - 27 * scale, 64 * scale, 54 * scale);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = opacity * frame.level ** 0.65;
      ctx.drawImage(rings.get(palette), x - r, y - r, 2 * r, 2 * r);
    }
    ctx.restore();
  }
  return { backdrop, hit };
}
