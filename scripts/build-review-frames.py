"""Extract timestamped, same-clock review frames once per performance using FFmpeg."""
import json
import math
from pathlib import Path
import subprocess
import shutil
import tempfile
from urllib.parse import urlsplit

PUBLIC = Path(__file__).resolve().parents[1] / "public"
FPS = 12
OFFSETS = (-0.13, 0.04, 0.20)


def frames(pipe):
    """Read FFmpeg's MJPEG stream as individual, complete JPEG frames."""
    remaining = bytearray()
    while chunk := pipe.read(65536):
        remaining.extend(chunk)
        while (end := remaining.find(b"\xff\xd9")) >= 0:
            frame = bytes(remaining[:end + 2])
            del remaining[:end + 2]
            if not frame.startswith(b"\xff\xd8"):
                raise ValueError("Invalid MJPEG frame from FFmpeg")
            yield frame
    if remaining:
        raise ValueError("Truncated MJPEG output from FFmpeg")


def build(song, ffmpeg):
    folder = PUBLIC / "review-frames" / song["id"]
    folder.mkdir(parents=True, exist_ok=True)
    video = PUBLIC / urlsplit(song["video"]).path.lstrip("/")
    score = json.loads((PUBLIC / song["data"].lstrip("/") / "score.json").read_text())
    events = {str(e["id"]): [max(0, math.floor((e["time"] + offset) * FPS + 0.5))
                            for offset in OFFSETS] for e in score["events"]}
    needed = set(i for indices in events.values() for i in indices)
    filt = f"fps={FPS},scale='min(1024,iw)':-2:flags=lanczos"
    command = [ffmpeg, "-v", "error", "-nostdin", "-i", str(video), "-an",
               "-vf", filt, "-threads", "2", "-c:v", "mjpeg", "-q:v", "4",
               "-f", "image2pipe", "pipe:1"]
    with tempfile.TemporaryDirectory(dir=folder) as scratch:
        staging = Path(scratch)
        last_index, last = -1, None
        with subprocess.Popen(command, stdout=subprocess.PIPE) as proc:
            for last_index, last in enumerate(frames(proc.stdout)):
                if last_index in needed:
                    (staging / f"{last_index}.jpg").write_bytes(last)
            if proc.wait() or last is None:
                raise RuntimeError(f"FFmpeg could not decode {video.name}")
        for index in needed:
            if index > last_index:
                (staging / f"{index}.jpg").write_bytes(last)
        for frame in staging.glob("*.jpg"):
            frame.replace(folder / frame.name)
        keep = {f"{i}.jpg" for i in needed}
        for path in folder.glob("*.jpg"):
            if path.name not in keep:
                path.unlink()
        (staging / "index.json").write_text(json.dumps(events, separators=(",", ":")) + "\n")
        (staging / "index.json").replace(folder / "index.json")
    print(f"{song['id']}: {len(events)} reviewable attacks, {len(needed)} frames", flush=True)


if __name__ == "__main__":
    ffmpeg = shutil.which("ffmpeg") or subprocess.check_output(
        ["node", "-p", "require('@ffmpeg-installer/ffmpeg').path"], cwd=PUBLIC.parent, text=True).strip()
    for performance in json.loads((PUBLIC / "data" / "songs.json").read_text()):
        build(performance, ffmpeg)
