// A single wash gathers behind the chord, then splits into shafts of light
// in the wake of the played strings. All motion follows the audio clock.
export function drawChordLight(ctx, style, x, ys, hues, size, age, impact) {
  if (ys.length < 2 || age < 0 || age >= 0.54) return;
  const rise = 1 - Math.max(0, 1 - age / 0.07) ** 2;
  const decay = Math.min(1, (0.54 - age) / 0.47) ** 2;
  const power = ctx.globalAlpha * (0.3 + 0.7 * impact) * (0.32 + 0.68 * rise) * decay;
  const spread = 1 - (1 - age / 0.54) ** 3;
  const reach = size * (1.6 + (4 + 5 * impact) * spread);
  const span = ys.at(-1) - ys[0];
  const lift = style === 'snowfall' ? 0.21 : 0.07;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < ys.length; i++) {
    const position = (ys[i] - ys[0]) / span;
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, `hsl(${hues[i]}, 100%, 87%)`);
    wash.addColorStop(0.22, `hsla(${hues[i]}, 100%, 66%, .74)`);
    wash.addColorStop(0.56, `hsla(${hues[i]}, 100%, 55%, .27)`);
    wash.addColorStop(1, `hsla(${hues[i]}, 100%, 50%, 0)`);
    ctx.fillStyle = wash;

    // Overlap the soft ends across wider string skips. Bow the middle
    // of the reflection away from the column of frets as it opens.
    const above = Math.max(1.95 * size, 1.14 * (ys[i] - (ys[i - 1] ?? ys[i])));
    const below = Math.max(1.95 * size, 1.14 * ((ys[i + 1] ?? ys[i]) - ys[i]));
    const bow = Math.sin(Math.PI * position) * spread;
    ctx.save();
    const offset = style === 'glimmer' ? 0 : size * (0.48 + 1.65 * bow);
    ctx.translate(x - offset, ys[i] + (below - above) * 0.27);
    ctx.scale(size * (1.45 + 1.6 * spread), (above + below) / 2);
    ctx.globalAlpha = power * 0.58;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    // Glimmer keeps the soft wash centered and skips the shooting rays.
    if (style === 'glimmer') continue;
    const slope = lift + (0.5 - position) * (0.36 + spread * 0.36);
    ctx.save();
    ctx.translate(x, ys[i]);
    ctx.transform(1, slope, 0, 1, 0, 0);
    ctx.translate(-0.42 * reach, 0);
    ctx.scale(0.8 * reach, size * (0.65 + spread * 0.54));
    ctx.globalAlpha = power * 0.5;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.scale(1.14, style === 'spark' ? 0.09 : 0.18);
    ctx.globalAlpha = power * 0.73 * (1 - spread);
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.restore();
}
