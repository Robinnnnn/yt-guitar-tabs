"""Prepare seekable byte ranges for recordings served by Workers Static Assets."""
import json
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC = Path(__file__).resolve().parents[1] / "public"
PART_SIZE = 1024 * 1024


def build():
    catalog = json.loads((PUBLIC / "data/songs.json").read_text())
    videos = {PUBLIC / urlsplit(song["video"]).path.lstrip("/") for song in catalog}
    # Nocturne also uses recordings outside the classic song picker.
    videos.update((PUBLIC / "songs").glob("*/performance.mp4"))
    videos.update((PUBLIC / "gaps/data").glob("*/performance.mp4"))
    videos.update((PUBLIC / "studies").glob("*/*.mp4"))
    videos.update((PUBLIC / "nocturne").glob("*/performance.mp4"))
    for video in sorted(videos):
        folder = video.with_suffix(".mp4.parts")
        folder.mkdir(exist_ok=True)
        with video.open("rb") as source:
            part = 0
            while data := source.read(PART_SIZE):
                (folder / f"{part}.bin").write_bytes(data)
                part += 1
        for path in folder.glob("*.bin"):
            if int(path.stem) >= part:
                path.unlink()
        metadata = {"size": video.stat().st_size, "partSize": PART_SIZE}
        (folder / "index.json").write_text(json.dumps(metadata) + "\n")


if __name__ == "__main__":
    build()
