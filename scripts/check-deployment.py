"""Check the public API, exported scores, review frames and seekable video bytes."""

from json import load, loads
from pathlib import Path
import sys
import time
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


def check(base):
    public = Path(__file__).resolve().parents[1] / "public"

    def fetch(path, headers=None):
        identity = {"User-Agent": "YT-Guitar-Tabs-Deploy-Check/1.0"}
        return urlopen(Request(base + path, headers=identity | (headers or {})), timeout=30)

    with fetch("/api/connection") as response:
        assert load(response)["connected"] is False, "Unexpected anonymous session"
    with fetch("/data/songs.json") as response:
        songs = load(response)
    release = public.parent / "worker/runner-release.generated.js"
    expected_revision = loads(release.read_text().removeprefix("export default ").strip().removesuffix(";"))["RUNNER_SHA256"]
    with fetch("/api/video-duration?id=" + songs[0]["id"], {"Cache-Control":"no-cache"}) as response:
        assert response.headers.get("X-Transcription-Runtime") == "cloudflare-container", "Hosted runner did not answer"
        assert response.headers.get("X-Transcription-Revision") == expected_revision, "Runner revision differs from deploy"
        assert abs(load(response)["durationSeconds"] - songs[0]["durationSeconds"]) < 1, "Unexpected recording duration"
    print("Production Cloudflare Container executed runner " + expected_revision[:16])
    for song in songs:
        video = song["video"]
        path = public / urlsplit(video).path.lstrip("/")
        start = path.stat().st_size // 2
        with path.open("rb") as source:
            source.seek(start)
            expected = source.read(64)
        end = start + len(expected) - 1
        with fetch(video, {"Range": f"bytes={start}-{end}", "Accept-Encoding": "identity"}) as response:
            assert response.status == 206, f"{video} did not honor the range ({response.status})"
            assert response.headers["Content-Range"] == f"bytes {start}-{end}/{path.stat().st_size}", video
            assert response.read(len(expected) + 1) == expected, f"{video} returned the wrong bytes"
        with fetch(song["data"].rstrip("/") + "/score.json") as response:
            events = load(response)["events"]
        frames = "/review-frames/" + song["id"] + "/"
        with fetch(frames + "index.json") as response:
            frame_index = load(response)
        assert all(str(event["id"]) in frame_index for event in events), song["id"]
        jpeg = frame_index[str(events[len(events) // 2]["id"])][1]
        with fetch(frames + str(jpeg) + ".jpg") as response:
            assert response.read(2) == b"\xff\xd8", f"Invalid frame for {song['id']}"
        print(f"{song['id']}: {len(events)} indexed attacks, frame and video range OK")


if __name__ == "__main__":
    origin = sys.argv[1].rstrip("/")
    for attempt in range(4):
        try:
            check(origin)
            break
        except (AssertionError, OSError) as err:
            if attempt == 3:
                raise
            print(f"Waiting for the deployment to propagate: {err}", flush=True)
            time.sleep(5)
