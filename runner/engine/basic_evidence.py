"""Raw Basic Pitch guitar candidates, including attacks rejected by the original filter."""
import hashlib
import io
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import tempfile
from urllib.request import urlopen
import zipfile

import numpy as np
from pretty_midi import note_number_to_hz

# Runner releases also run on snapshots predating Basic Pitch. Keep the official
# wheels as immutable data and unpack them privately for each isolated invocation.
# The Basic Pitch wheel includes Spotify's ICASSP 2022 nmp.onnx model.
_WHEELS = (
    ("99/0e/3a36d22562daeb0ae3c78ac78da3f8dba96543c5576ed57d4acb8ddbab5b/basic_pitch-0.4.0-py2.py3-none-any.whl",
     "738adb503aae7fdfc7d1e1511aa0ce35052315f260a19531ef4c356708425db0"),
    ("1b/5a/69ce896a32ebc8c75deae00b1fba9837567405fa6ef37b377f2e85b856ae/mir_eval-0.8.2-py3-none-any.whl",
     "114cda33d8e17408c170598e0b36ed0d71ff4a2fee8eaf9e165b58ecf1c87170"),
    ("e8/2d/d2a548598be01649e2d46231d151a6c56d10b964d94043a335ae56ea2d92/flatbuffers-25.12.19-py2.py3-none-any.whl",
     "7634f50c427838bb021c2d66a3d1168e9d199b0607e6329399f04846d42e20b4"),
    ("57/bf/2086963c69bdac3d7cff1cc7ff79b8ce5ea0bec6797a017e1be338a46248/protobuf-6.33.5-py3-none-any.whl",
     "69915a973dd0f60f31a08b8318b73eab2bd6a392c79184b3612226b0a3f8ec02"),
)
_RUNTIME = {
    ("linux", "x86_64"): (
        "a3/81/55845186c20cba59f614991f4065dea148e48eeb9749893768c85ce64327/onnxruntime-1.32.0-cp312-cp312-manylinux_2_28_x86_64.whl",
        "99e1074c4b2197accd5073052a465361be17b89c093b8ffb6e6bd8f986c52df8"),
    ("linux", "aarch64"): (
        "4a/8f/1e43fb994513c7c7a9c6965272ef89d963c1bd4080993a6267bf913701d1/onnxruntime-1.32.0-cp312-cp312-manylinux_2_28_aarch64.whl",
        "e36c187006e7a7c8b8d6d57f1a209dd63f52430dca6c282b177718ad6b841054"),
    ("darwin", "arm64"): (
        "6f/a4/480cd367bc135dd9951c89d461cc6af6be9302cd2ce91e231f6cb0e7ee1b/onnxruntime-1.32.0-cp312-cp312-macosx_14_0_arm64.whl",
        "d52510bbbcc880c13b826f7d75cdf33ac5cf0bb864d960000fc29ce73f0cb83e"),
}


def _wheel(cache, relative, digest):
    path = cache / Path(relative).name
    if path.is_file():
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() == digest:
            return data
    with urlopen("https://files.pythonhosted.org/packages/" + relative, timeout=120) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"{path.name} failed SHA-256 verification")
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        source = Path(tmp) / path.name
        source.write_bytes(data)
        os.replace(source, path)
    return data


def _provision(directory):
    runtime = _RUNTIME.get((sys.platform, platform.machine()))
    if sys.version_info[:2] != (3, 12) or not runtime:
        raise RuntimeError("Basic Pitch needs Python 3.12 on Linux x86_64/aarch64 or Apple Silicon")
    models = Path(os.environ.get("TAB_SESSION_MODEL_DIR", Path.home() / ".cache" / "yt-guitar-tabs" / "models"))
    cache = models / "basic-pitch"
    cache.mkdir(parents=True, exist_ok=True)
    for path, digest in (*_WHEELS, runtime):
        with zipfile.ZipFile(io.BytesIO(_wheel(cache, path, digest))) as wheel:
            wheel.extractall(directory)


def _candidates(audio, sr, times, matrix, raw, low, high):
    kernels = {}

    def fundamental(t, pitch):
        if pitch not in kernels:
            frequency = note_number_to_hz(pitch)
            length = round(sr * min(.15, max(.065, 18 / frequency)))
            kernels[pitch] = (np.hanning(length) * np.exp(-2j * np.pi * frequency * np.arange(length) / sr)
                              * 4 / length)
        kernel = kernels[pitch]
        left = round(t * sr) - len(kernel) // 2
        lo, hi = max(0, left), min(len(audio), left + len(kernel))
        if hi <= lo:
            return 0.
        return abs(np.dot(audio[lo:hi], kernel[lo - left:hi - left]))

    rows = []
    for start, end, pitch, amplitude, _ in sorted(raw, key=lambda n: (n[0], n[2])):
        t, end, p, a = float(start), float(end), int(pitch), float(amplitude)
        col = p - 21
        if not (low <= p <= high and 0 <= col < matrix["note"].shape[1]):
            continue
        i = min(len(times) - 1, np.searchsorted(times, t))
        curve = matrix["note"][:, col]
        pre = curve[max(0, i - 6):max(0, i - 2)]
        rise = float(curve[i:i + 8].max()) - (float(pre.min()) if len(pre) else 0)
        onset = float(matrix["onset"][i, col])
        before = np.median([fundamental(t + d, p) for d in (-.077, -.054, -.033)])
        after = np.median([fundamental(t + d, p) for d in (.027, .047, .068)])
        db = 20 * np.log10((after + .0007) / (before + .0007))
        rows.append((t, end, p, a, rise, onset, db))

    starts = np.array([r[0] for r in rows])
    result = []
    for t, end, p, a, rise, onset, db in rows:
        lo, hi = starts.searchsorted((t - .037, t + .037))
        # A weak simultaneous octave/fifth may be part of the bass note's spectrum.
        harmonic = any(p - low_pitch in (12, 19, 24, 28, 31) and amp > a + .14 and growth > .2
                       for _, _, low_pitch, amp, growth, _, _ in rows[lo:hi])
        plucked = (rise > .18 and onset > .54) or (rise > .10 and db > 3) or (onset > .55 and db > 8)
        audible = a >= .37 or (a >= .25 and rise > .20 and onset > .64 and db > 4)
        kept = bool(plucked and audible and (not harmonic or a >= .46))
        # Keep the original boundaries even for weak continuations of a prior attack.
        start, end = round(max(0, t), 5), round(end, 5)
        if start < end:
            result.append(dict(start=start, end=end, pitch=p, strength=round(a, 3), onset=round(onset, 3), kept=kept))
    return result


def _infer(video, low, high, directory):
    import soundfile as sf

    wav = directory / "mono.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(video), "-vn",
                    "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", "22050", str(wav)], check=True)
    audio, sr = sf.read(wav)
    if len(audio) < sr * .072:
        return []
    runtime = directory / "runtime"
    _provision(runtime)
    sys.path.insert(0, str(runtime))
    from basic_pitch.inference import predict
    from basic_pitch.note_creation import model_frames_to_time

    model = runtime / "basic_pitch/saved_models/icassp_2022/nmp.onnx"
    matrix, _, raw = predict(wav, model, onset_threshold=.46, frame_threshold=.28, minimum_note_length=72,
                             minimum_frequency=note_number_to_hz(low - .5), maximum_frequency=note_number_to_hz(high + .5))
    return _candidates(audio, sr, model_frames_to_time(len(matrix["note"])), matrix, raw, low, high)


def detect_raw(video: Path, tuning: list[int], frets: int, cache: Path) -> list[dict]:
    stat = video.stat()
    key = hashlib.sha256(repr((video.name, stat.st_size, stat.st_mtime_ns, tuning, frets)).encode())
    key.update(Path(__file__).read_bytes())
    cached = cache / ("detection-basic-raw-" + key.hexdigest()[:16] + ".json")
    if not cached.exists():
        # Keep the provider key and runner bearer out of the detector, downloads and ffmpeg.
        env = {k: os.environ[k] for k in ("PATH", "HOME", "TMPDIR", "LANG", "TAB_SESSION_MODEL_DIR",
                                         "SSL_CERT_FILE", "XDG_CACHE_HOME", "OPENBLAS_NUM_THREADS") if k in os.environ}
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            subprocess.run([sys.executable, "-I", "-B", str(Path(__file__).resolve()), str(video),
                            str(min(tuning)), str(max(tuning) + frets), tmp],
                           check=True, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
            os.replace(Path(tmp) / "result.json", cached)
    return json.loads(cached.read_text())


if __name__ == "__main__":
    _, source, minimum, maximum, workspace = sys.argv
    notes = _infer(Path(source), int(minimum), int(maximum), Path(workspace))
    (Path(workspace) / "result.json").write_text(json.dumps(notes, allow_nan=False))
