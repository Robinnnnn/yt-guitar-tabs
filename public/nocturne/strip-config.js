// Native constant-rate video tracks. Catalog durations include the longer
// audio tail, so they would sometimes address a padded cell in the last sheet.
const autumnClip = { fps: 24, frameCount: 720, height: 180 };
const tracks = {
  practice001: { fps: 24, frameCount: 288, height: 180 },
  'qyOFmR5Om-4': { fps: 25, frameCount: 7067, height: 240 },
  '4fuF9uU26X8': { fps: 30, frameCount: 2871, height: 154 },
  janKkHWiP38: { fps: 30000 / 1001, frameCount: 4187, height: 180 },
  gIrNZxDOYUY: { fps: 25, frameCount: 6874, height: 146 },
  bApQqay1iJA: { fps: 25, frameCount: 5380, height: 180 },
  // One frame is held for two ticks at 2:39.18. Repeat it in the scrub sheets.
  'ej95s3triFs-full': { fps: 24075 / 1004, frameCount: 10557, height: 180, fillGaps: true },
  ej95s3triFs: autumnClip,
  'ej95s3triFs-195': autumnClip,
};

export function previewConfig({ id, timing } = { id: 'qyOFmR5Om-4' }) {
  const track = timing ?? (Object.hasOwn(tracks, id) && tracks[id]);
  if (!/^[a-zA-Z0-9_-]+$/.test(id) || !Number.isFinite(track?.fps) || track.fps <= 0 ||
      !Number.isSafeInteger(track.frameCount) || track.frameCount <= 0 ||
      !Number.isSafeInteger(track.height) || track.height <= 0) throw new Error(`Missing preview timing for ${id}`);
  const { fps, frameCount, height, fillGaps = false } = track;
  const seconds = 2;
  const count = Math.max(1, Math.round(frameCount / fps / seconds));
  return {
    root: id === 'qyOFmR5Om-4' ? './' : `./previews/${id}/`,
    fps, frameCount, fillGaps, columns: 8, rows: 4, width: 320, height,
    overview: { columns: 12, rows: Math.ceil(count / 12), seconds, count, width: 160, height: height / 2 },
  };
}
