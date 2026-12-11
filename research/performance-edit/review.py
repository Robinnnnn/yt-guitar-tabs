"""Blind phrase editor. Input is only a manifest of videos, draft scores, windows and tuning."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFont
import requests
from scipy.io import wavfile
from scipy.ndimage import median_filter
from scipy.optimize import nnls
from scipy.signal import find_peaks

MODEL = 'google/gemini-4-neon'
ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'
ROOT = Path('/tmp/performance-edit')
PROMPT = """Edit a solo acoustic-guitar tab against the original recorded performance. Work through the entire indicated window. You have the synchronized video, the same audio alone, and eight frames per second in timestamped contact sheets. Look and listen at each attack and across adjacent attacks. Frame labels, draft and edit timestamps are seconds on the LOCAL SOURCE clock. The AV and WAV extracts themselves begin at media_start. First trace the sounding bass, upper voices, ringing tails and each physical attack. Map left-hand finger contacts against the nut, capo and fret wires and the actual strings the picking hand strikes. Use recognizable chord shapes and transitions as corroboration. Then compare your independent reading with the GAPS draft.

Repair any confident discrepancies: (a) same pitch on the wrong string/fret, including gratuitous shifts, open strings mistaken for stopped or vice versa; (b) a performed note missing from the draft, including quiet simultaneous inner/bass voices; (c) a spurious attack from an overtone, ringing bass, noise or a doubled onset; (d) a natural or artificial harmonic mistaken for an ordinary fretted note. A sounding pitch can have multiple fingerings. Test them against the visible attack, sounding timbre, other fingers and still-ringing notes. In particular compare a bright high note to the player's actual left-hand span and look for the right hand touching a node while plucking. Natural harmonics have stopped fret 0; artificial harmonics retain the stopped fret of the finger that establishes the vibrating length. Mark touch as the touched wire measured from the capo, not the interval above the stopped fret. A capo is already included in the effective tuning. For ordinary notes pitch = effective open pitch + stopped fret.

The local spectral measurements are noisy independent clues. Each t is a draft attack or a spectral-flux peak. fit contains pitches and relative amplitudes of sparse harmonic templates; peaks contains frequencies expressed as decimal MIDI and relative dB in a short post-attack window. Harmonic partials, sustained notes, percussion, spectral leakage and spectral-flux peaks are not themselves new note attacks. The edited notes may have any pitch regardless of this list. Require positive performance evidence for each edit; leave genuinely indistinguishable choices unchanged. Do not assume any particular number or kind of errors in this window. Your evidence must describe the concrete observations for that string/pitch/attack, acknowledging occlusion. Reuse existing exact draft event times for move/remove/harmonic. For add use measured local attack time and plausible release, retaining separate simultaneous notes. For wrong sounding pitch use remove plus add. Move/harmonic fields describe the destination, remove fields describe the original. String #1 is highest; all fret numbers relative to capo.

Return a JSON object containing only "edits", an array of objects with "op" (move/remove/add/harmonic), "time" (number), "pitch" (integer sounding MIDI), "string" (integer), "fret" (integer stopped fret), "touch" (integer for a harmonic, else null), "end" (number for add, else null), "evidence" (concise observations from recording). Return an empty array when appropriate. Do not edit outside the review window. Do not use external knowledge of the piece, title or any published transcription."""
SAMPLE_RATE = 22050


def read(path):
    return json.loads(Path(path).read_text())


def save(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    stage = path.with_suffix('.tmp')
    stage.write_text(json.dumps(obj, indent=2, allow_nan=False) + '\n')
    stage.replace(path)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def ffmpeg(*args):
    return subprocess.check_output(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', *map(str, args)])


def slice_draft(events, start, end):
    rows = []
    for event in events:
        if start <= event['time'] <= end:
            notes = [[int(n['pitch']), int(n['string']), int(n['fret']),
                      round(n.get('start', event['time']), 3), round(n.get('end', event['time']), 3)]
                     for n in event['notes']]
            rows.append([event['time'], notes])
    return rows


def spectrum(samples, start, count=2205):
    first = max(0, round(start * SAMPLE_RATE))
    frame = samples[first:first + count]
    padded = np.pad(frame, (0, count - len(frame)))
    return np.abs(np.fft.rfft(padded * np.hanning(count), 8192))


def onset_times(samples):
    frames = np.lib.stride_tricks.sliding_window_view(samples, 512)[::110]
    spec = np.abs(np.fft.rfft(frames * np.hanning(512), axis=1))
    flux = np.maximum(0, np.diff(np.log1p(250 * spec), axis=0)).mean(axis=1)
    baseline = median_filter(flux, size=31)
    excess = np.maximum(0, flux - baseline)
    peaks, _ = find_peaks(excess, distance=12, prominence=max(0.009, np.quantile(excess, .83)))
    return (peaks * 110 + 256) / SAMPLE_RATE


def measurements(samples, origin, rows, tuning, start, end):
    # Fit multiple guitar spectral slopes over the full playable pitch range.
    frequencies = np.fft.rfftfreq(8192, 1 / SAMPLE_RATE)
    use = (frequencies >= 55) & (frequencies < 4200)
    hz = frequencies[use]
    pitches = np.arange(min(tuning) - 1, max(tuning) + 27)
    templates = []
    for pitch in pitches:
        freq = 440 * 2 ** ((float(pitch) - 69) / 12)
        for slope in (0.8, 1.8):
            curve = np.zeros_like(hz)
            for harmonic in range(1, 10):
                center = harmonic * freq
                width = np.hypot(6.5, center * .007)
                curve += harmonic ** -slope * np.exp(-.5 * ((hz - center) / width) ** 2)
            templates.append(curve)
    bank = np.array(templates).T
    times = [t for t, _ in rows if start <= t <= end]
    for t in onset_times(samples) + origin:
        if start <= t <= end and all(abs(t - existing) > .055 for existing in times):
            times.append(float(t))
    data = []
    for t in sorted(times):
        post = spectrum(samples, t - origin + .012)[use]
        weights = (median_filter(post, size=63) + .014 * post.max() + 1e-8) ** -.55
        design = bank * weights[:, None]
        norms = np.linalg.norm(design, axis=0) + 1e-10
        coeff, _ = nnls(design / norms, post * weights)
        fit = coeff.reshape(-1, 2).sum(axis=1)
        strongest = [int(i) for i in np.argsort(fit)[::-1][:6] if fit[i] > .11 * fit.max()]
        peak, _ = find_peaks(post)
        peak = sorted(peak, key=lambda i: -post[i])[:7]
        data.append(dict(t=round(t, 3), fit=[[int(pitches[i]), round(float(fit[i] / fit.max()), 2)]
                                               for i in strongest],
                         peaks=[[round(float(69 + 12 * np.log2(hz[i] / 440)), 1),
                                 round(float(20 * np.log10(post[i] / (post.max() + 1e-12) + 1e-12)))]
                                for i in peak]))
    return data


def image_sheets(video, origin, folder):
    pattern = folder / 'frame-%05d.jpg'
    ffmpeg('-i', video, '-an', '-vf', 'fps=8:start_time=0,scale=640:-2', '-q:v', 2, pattern)
    paths = sorted(folder.glob('frame-*.jpg'))
    font = ImageFont.load_default(size=20)
    for offset in range(0, len(paths), 8):
        frames = paths[offset:offset + 8]
        with Image.open(frames[0]) as sample:
            width, height = sample.size
        sheet = Image.new('RGB', (width * 2, (height + 26) * ((len(frames) + 1) // 2)))
        pen = ImageDraw.Draw(sheet)
        for index, path in enumerate(frames):
            x, y = (index % 2) * width, (index // 2) * (height + 26)
            with Image.open(path) as im:
                sheet.paste(im, (x, y + 26))
            pen.text((x + 4, y), f'{origin + (offset + index) / 8:.3f} s', fill='white', font=font)
            path.unlink()
        buf = io.BytesIO()
        sheet.save(buf, format='JPEG', quality=85)
        yield buf.getvalue()


def b64(b):
    return base64.b64encode(b).decode()


def media_parts(m, work):
    a, b = m['start'], m['end']
    origin = max(0., a - .45)
    duration = b + .45 - origin
    local_video = work / 'performance.mp4'
    ffmpeg('-ss', origin, '-i', m['video'], '-t', duration, '-map', '0:v:0', '-map',
           '0:a:0', '-map_metadata', '-1', '-vf', "scale='min(1280,iw)':-2",
           '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast', '-crf', '19',
           '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', local_video)
    wav = work / 'performance.wav'
    ffmpeg('-ss', origin, '-i', m['video'], '-t', duration, '-vn', '-ac', 1, '-ar', SAMPLE_RATE,
           '-c:a', 'pcm_s16le', wav)
    _, pcm = wavfile.read(wav)
    score = read(m['score'])
    draft = slice_draft(score['events'], origin, origin + duration)
    facts = dict(media_start=origin, review_window=[a, b], tuning_high_to_low=m['tuning'],
                 capo=score.get('capo') or 0,
                 draft_columns=['event time', ['sounding MIDI', 'string', 'relative fret', 'start', 'end']],
                 draft=draft, measurements=measurements(pcm / 32768., origin, draft, m['tuning'], a, b))
    save(work / 'inputs.json', facts)
    parts = [dict(type='text', text=PROMPT + '\n' + json.dumps(facts, separators=(',', ':'))),
             dict(type='video_url', video_url=dict(url='data:video/mp4;base64,' + b64(local_video.read_bytes()))),
             dict(type='input_audio', input_audio=dict(data=b64(wav.read_bytes()), format='wav'))]
    for data in image_sheets(local_video, origin, work):
        parts.append(dict(type='image_url', image_url=dict(url='data:image/jpeg;base64,' + b64(data))))
    return parts, facts


def valid_edits(result, m, facts):
    if not isinstance(result['edits'], list):
        raise ValueError('Expected edits array')
    allowed, rejected = [], []
    for e in result['edits']:
        try:
            op, t, pitch, string, fret = [e[k] for k in ('op', 'time', 'pitch', 'string', 'fret')]
            if op not in {'add', 'remove', 'move', 'harmonic'}:
                raise ValueError('unknown operation')
            if not (m['start'] <= t <= m['end'] and isinstance(pitch, int) and 0 <= pitch <= 127 and
                    isinstance(string, int) and 1 <= string <= len(m['tuning']) and
                    isinstance(fret, int) and 0 <= fret <= 36 and e.get('evidence')):
                raise ValueError('invalid position, time, or missing evidence')
            if op != 'add':
                matches = [at for at, notes in facts['draft'] if abs(at - t) <= .010 and
                           any(n[0] == pitch for n in notes)]
                if len(matches) != 1:
                    raise ValueError('no unique existing draft note at time and pitch')
                e = dict(e, time=matches[0])
            if op == 'add' and not isinstance(e.get('end'), (int, float)):
                raise ValueError('missing release')
            if op == 'add' and e['end'] <= t:
                raise ValueError('nonpositive duration')
            if op == 'harmonic' and e.get('touch') is None:
                raise ValueError('missing harmonic touch')
            if e.get('touch') is not None:
                if not isinstance(e['touch'], int) or not fret < e['touch'] <= 36:
                    raise ValueError('invalid harmonic touch')
            elif op in {'move', 'add'} and m['tuning'][string - 1] + fret != pitch:
                raise ValueError('ordinary pitch and position disagree')
            allowed.append(e)
        except (TypeError, KeyError, ValueError) as exc:
            rejected.append(dict(proposal=e, reason=str(exc)))
    return allowed, rejected


def run(m, output):
    started = time.monotonic()
    file = output / (m['id'] + '.json')
    work = output.parent / 'media' / m['id']
    work.mkdir(parents=True, exist_ok=True)
    protocol = digest(Path(__file__).read_bytes())
    source_hash = digest(Path(m['video']).read_bytes())
    score_hash = digest(Path(m['score']).read_bytes())
    key = digest(json.dumps([m, protocol, source_hash, score_hash], sort_keys=True).encode())
    if file.exists() and read(file).get('key') == key:
        return f"{m['id']} cached"
    parts, facts = media_parts(m, work)
    payload = dict(model=MODEL, messages=[dict(role='user', content=parts)], reasoning=dict(effort='high'),
                   response_format=dict(type='json_object'), temperature=0)
    request_hash = digest(json.dumps(payload, separators=(',', ':')).encode())
    rawfile = work / (request_hash + '.response.json')
    if not rawfile.exists():
        print(f"{m['id']} submitted", flush=True)
        api_start = time.monotonic()
        for attempt in range(3):
            r = requests.post(ENDPOINT, json=payload, headers={
                'Authorization': 'Bearer ' + os.environ['OPENROUTER_API_KEY']}, timeout=(30, 1200))
            if r.status_code in {429, 502, 503} and attempt < 2:
                time.sleep(4 * (attempt + 1))
                continue
            if not r.ok:
                raise RuntimeError(f'HTTP {r.status_code}: {r.text[:700]}')
            break
        reply = r.json()
        msg = reply.get('choices', [{}])[0].get('message', {})
        if 'content' not in msg:
            raise RuntimeError(str(reply.get('error', 'No completion content'))[:700])
        save(rawfile, dict(id=reply.get('id'), model=reply.get('model'), provider=reply.get('provider'),
                           finish=reply['choices'][0].get('finish_reason'), usage=reply.get('usage'),
                           api_seconds=time.monotonic() - api_start, content=msg['content']))
    receipt = read(rawfile)
    proposed = json.loads(receipt['content'].strip().removeprefix('```json').removesuffix('```').strip())
    edits, rejected = valid_edits(proposed, m, facts)
    save(file, dict(edits=edits, rejected=rejected, key=key, protocol_sha256=protocol,
                    request_sha256=request_hash, video_sha256=source_hash, score_sha256=score_hash,
                    seconds=time.monotonic() - started, **{k:v for k,v in receipt.items() if k != 'content'}))
    return f"{m['id']} {len(edits)} edits, {len(rejected)} rejected; " + str(receipt.get('usage', {}).get('cost'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT/'runs')
    parser.add_argument('--workers', type=int, default=5)
    args = parser.parse_args()
    failed = False
    with ThreadPoolExecutor(args.workers) as pool:
        pending = {pool.submit(run, m, args.output): m['id'] for m in read(args.manifest)}
        for f in as_completed(pending):
            try:
                print(f.result(), flush=True)
            except Exception as exc:
                failed = True
                print(f'{pending[f]} failed: {type(exc).__name__}: {exc}', flush=True)
    if failed:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
