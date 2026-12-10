"""Print likely camera-cut times in seconds from the first video frame."""
import argparse
import json
from pathlib import Path
import subprocess

def shot_starts(video, threshold):
    if not 0 < threshold <= 100:
        raise ValueError("Threshold must be greater than zero and at most 100")
    filters = (f"setpts=PTS-STARTPTS,scale='min(iw,320)':-2,scdet=threshold={threshold},"
               "metadata=mode=print:key=lavfi.scd.time:file=-")
    process = subprocess.run(
        ["ffmpeg", "-v", "error", "-nostdin", "-i", str(video), "-map", "0:v:0",
         "-an", "-sn", "-dn", "-vf", filters, "-f", "null", "-"],
        stdout=subprocess.PIPE, text=True, check=True,
    )
    prefix = "lavfi.scd.time="
    times = [float(line[len(prefix):]) for line in process.stdout.splitlines() if line.startswith(prefix)]
    return [0.0, *[t for t in times if t > 0]]

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("--threshold", type=float, default=10, help="FFmpeg scdet threshold (default 10)")
    args = parser.parse_args()
    try:
        starts = shot_starts(args.video, args.threshold)
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps({"shotStartsSeconds": starts}))
