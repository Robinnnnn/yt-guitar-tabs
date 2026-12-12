"""Detect guitar note attacks with the published GAPS 12,200-iteration model."""
import hashlib
from importlib.metadata import version
import json
from pathlib import Path
import subprocess

import numpy as np

from gaps_weights import DECODER_REVISION, MODEL_REVISION, MODEL_SHA256
from review import save_json


def detector_info():
    return {"detector": "GAPS", "modelRevision": MODEL_REVISION, "modelCheckpointSha256": MODEL_SHA256,
            "decoderRevision": DECODER_REVISION, "torchVersion": version("torch")}


def detect(video, tuning, frets, cache):
    stat = video.stat()
    key = hashlib.sha256(repr((video.name, stat.st_size, stat.st_mtime_ns, tuning, frets,
                               MODEL_SHA256, DECODER_REVISION)).encode())
    for name in ("transcribe.py", "gaps_model.py"):
        key.update(Path(__file__).with_name(name).read_bytes())
    cached = cache / ("detection-gaps-" + key.hexdigest()[:16] + ".json")
    if cached.exists():
        return json.loads(cached.read_text())

    from gaps_model import GuitarTranscription
    import torch
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-nostdin", "-i", str(video), "-vn",
                                   "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", "16000",
                                   "-f", "f32le", "pipe:1"])
    audio = np.frombuffer(pcm, dtype="<f4")
    duration = len(audio) / 16_000
    notes = []
    if len(audio):
        with torch.inference_mode():
            events = GuitarTranscription().transcribe(audio, midi_path=None)["est_note_events"]
        low, high = min(tuning), max(tuning) + frets
        for event in events:
            pitch = int(event["midi_note"])
            start = float(event["onset_time"])
            end = min(float(event["offset_time"]), duration)
            if low <= pitch <= high and 0 <= start < end:
                velocity = min(127, max(1, int(event["velocity"])))
                notes.append(dict(start=start, end=end, pitch=pitch, velocity=velocity,
                                  strength=velocity / 127))
    notes.sort(key=lambda n: (n["start"], n["pitch"]))
    save_json(cached, notes)
    return notes
