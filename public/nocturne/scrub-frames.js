import { previewConfig } from './strip-config.js';

const defaultConfig = previewConfig();
export function frameAt(time, { fps, frameCount, rows, columns } = defaultConfig) {
  const framesPerSheet = columns * rows;
  const index = Math.max(0, Math.min(frameCount - 1, Math.floor(time * fps)));
  return { index, sheet: Math.floor(index / framesPerSheet), cell: index % framesPerSheet };
}

// Only decode the current neighborhood. Jumping across the full song uses a
// single sparse sheet, so a slider sweep doesn't download the whole recording.
export function createScrubFrames(canvas, config = defaultConfig) {
  const { root, columns, rows, width, height, fps, frameCount, overview } = config;
  const framesPerSheet = columns * rows;
  let disposed = false;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { alpha: false });
  const nearby = new Map();
  let coarse, requested, drawn, previous;

  function load(id) {
    const image = new Image();
    image.decoding = 'async';
    image.src = new URL(root + 'strips/' + id + '.jpg', import.meta.url);
    const asset = { image, ready: false };
    image.decode().then(() => {
      asset.ready = true;
      paint();
    }).catch(() => {
      if (nearby.get(id) === asset) nearby.delete(id);
      if (coarse === asset) coarse = null;
    });
    return asset;
  }

  function warm(time) {
    if (disposed) return;
    const { sheet } = frameAt(time, config);
    for (const [id, asset] of nearby) {
      if (Math.abs(id - sheet) <= 1) continue;
      if (!asset.ready) asset.image.removeAttribute('src');
      nearby.delete(id);
    }
    for (const id of [sheet, sheet + 1, sheet - 1]) {
      if (id >= 0 && id * framesPerSheet < frameCount && !nearby.has(id)) nearby.set(id, load(id));
    }
  }

  function paint() {
    if (!requested) return;
    const { index, sheet, cell } = requested;
    let tile = nearby.get(sheet);
    let frame = cell;
    let key = index;
    let w = width, h = height, stride = columns;
    if (!tile?.ready) {
      if (!coarse?.ready) return;
      tile = coarse;
      // FFmpeg rounds the last partial two-second interval to a whole tile.
      frame = Math.min(overview.count - 1, Math.floor(index / fps / overview.seconds));
      key = 'coarse' + frame;
      ({ width: w, height: h, columns: stride } = overview);
    }
    if (key === drawn) return;
    context.drawImage(tile.image, (frame % stride) * w, Math.floor(frame / stride) * h,
      w, h, 0, 0, width, height);
    drawn = key;
    canvas.hidden = false;
  }

  return {
    warm,
    prepareSlider() { if (!disposed) coarse ??= load('overview'); },
    preview(time, slider) {
      if (disposed) return;
      requested = frameAt(time, config);
      if (!slider && previous !== requested.sheet) warm(time);
      previous = requested.sheet;
      paint();
    },
    dispose() {
      disposed = true;
      requested = null;
      canvas.hidden = true;
      for (const asset of nearby.values()) asset.image.removeAttribute('src');
      nearby.clear();
      coarse?.image.removeAttribute('src');
      coarse = null;
    },
    finish() {
      // The overlay stays in place until the full resolution video catches up.
      requested = previous = null;
    },
    reveal() {
      if (disposed || requested) return;
      drawn = null;
      canvas.hidden = true;
    },
  };
}
