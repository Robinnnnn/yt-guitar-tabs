// Seek-independent previews. Normal playback uses the original video and audio.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { noteDynamics } from './nocturne-dynamics.mjs';
import { previewConfig } from '../public/nocturne/strip-config.js';
import { songList, availableStudies } from '../public/nocturne/library.js';

const base = new URL('../public/', import.meta.url);
const player = new URL('nocturne/', base);
const catalog = new URL('data/songs.json', base);

function build(song) {
  const { root, columns, rows, width, height, fps, fillGaps, frameCount, overview } = previewConfig(song);
  const directory = new URL(root, player);
  const video = new URL(song.video.slice(1), base);
  video.search = '';
  const source = fileURLToPath(video);
  const sheets = Array.from({ length: Math.ceil(frameCount / (columns * rows)) }, (_, i) => `strips/${i}.jpg`);
  const inputs = [video, new URL('strip-config.js', player), new URL(import.meta.url)];
  const modified = Math.max(...inputs.map(file => statSync(file).mtimeMs));

  function current(name) {
    const file = statSync(new URL(name, directory), { throwIfNoEntry: false });
    return file?.size > 0 && file.mtimeMs >= modified;
  }

  const outputs = ['scrub.mp3', 'strips/overview.jpg', ...sheets];
  if (!outputs.every(current)) {
    console.log(`Building Nocturne previews for ${song.id}`);
    mkdirSync(new URL('strips/', directory), { recursive: true });
    // Hold the previous frame across any missing video timestamps so scrubbing
    // stays on the audio clock. Constant-rate sources can be tiled directly.
    const timing = fillGaps ? `fps=${fps},` : '';
    execFileSync(ffmpeg.path, [
      '-nostdin', '-v', 'error', '-y', '-i', source,
      '-map', '0:a:0', '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '48k', 'scrub.mp3',
      '-map', '0:v:0', '-vf', `${timing}scale=${width}:${height},tile=${columns}x${rows}`,
      '-vsync', '0', '-q:v', '5', '-start_number', '0', 'strips/%d.jpg',
      '-map', '0:v:0', '-vf',
      `fps=1/${overview.seconds},scale=${overview.width}:${overview.height},tile=${overview.columns}x${overview.rows}`,
      '-frames:v', '1', '-q:v', '6', 'strips/overview.jpg',
    ], { cwd: fileURLToPath(directory) });
    if (!outputs.every(current)) throw new Error('Incomplete Nocturne preview sheets');
  }

  // Measure each pluck once at build time. The phone only downloads the
  // levels, in score order. Audio playback and the exported tab are untouched.
  const score = new URL(song.data.slice(1) + '/score.json', base);
  const dynamics = new URL('dynamics.json', directory);
  const algorithm = new URL('./nocturne-dynamics.mjs', import.meta.url);
  const dynamicsInputs = Math.max(statSync(score).mtimeMs, statSync(algorithm).mtimeMs);
  if (!current('dynamics.json') || statSync(dynamics).mtimeMs < dynamicsInputs) {
    const rate = 12000;
    const pcm = execFileSync(ffmpeg.path, [
      '-nostdin', '-v', 'error', '-i', source, '-map', '0:a:0', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-',
    ], { cwd: fileURLToPath(directory), maxBuffer: 32 * 1024 * 1024 });
    const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
    const { events } = JSON.parse(readFileSync(score, 'utf8'));
    const levels = noteDynamics(events, samples, rate);
    if (!levels.length || !levels.every(Number.isFinite)) throw new Error('Invalid Nocturne dynamics');
    writeFileSync(dynamics, JSON.stringify(levels));
  }
}

const songs = songList(JSON.parse(readFileSync(catalog, 'utf8')));
for (const song of [...songs, ...availableStudies(songs)]) build(song);
