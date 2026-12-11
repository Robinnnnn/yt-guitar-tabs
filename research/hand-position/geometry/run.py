"""Estimate fretting-hand ranges on the frozen, score-free visual manifest."""

import argparse
import bisect
import json
import math
from pathlib import Path
import re
import subprocess
import time

LAUNCH = time.monotonic()
import cv2 as cv
import mediapipe as mp
import numpy as np


def frame_info(path, end):
    raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-read_intervals",
            f"%{end + 1}",
            "-show_entries",
            "stream=width,height,start_time:frame=best_effort_timestamp_time:format=start_time",
            "-of",
            "json",
            str(path),
        ]
    )
    info = json.loads(raw)
    origin = float(info["format"].get("start_time", 0))
    pts = [float(f["best_effort_timestamp_time"]) - origin for f in info["frames"]]
    if not pts or pts != sorted(pts):
        raise ValueError(f"Missing or unordered video frame timestamps in {path}")
    return pts, info["streams"][0]


def detect_cuts(path, start, end):
    report = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-t",
            str(end + 0.1),
            "-i",
            str(path),
            "-map",
            "0:v:0",
            "-an",
            "-vf",
            f"trim=start={start}:end={end},scale=320:-2,scdet=threshold=10",
            "-f",
            "null",
            "-",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return [float(t) for t in re.findall(r"lavfi.scd.time: ([0-9.]+)", report.stderr)]


def read_frames(path, indices, stream):
    """Decode in presentation order; select exact indices, including on VFR videos."""
    if not indices:
        return {}
    h, w = stream["height"], stream["width"]
    select = "+".join(f"eq(n\\,{i})" for i in sorted(indices))
    args = [
        "ffmpeg",
        "-v",
        "error",
        "-nostdin",
        "-i",
        str(path),
        "-map",
        "0:v:0",
        "-vf",
        f"select={select}",
        "-frames:v",
        str(len(indices)),
        "-fps_mode",
        "passthrough",
        "-an",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "bgr24",
        "-",
    ]
    frames = {}
    with subprocess.Popen(args, stdout=subprocess.PIPE) as proc:
        for i in sorted(indices):
            raw = proc.stdout.read(h * w * 3)
            if len(raw) != h * w * 3:
                raise RuntimeError(f"Missing source frame {i} in {path}")
            im = np.frombuffer(raw, np.uint8).reshape(h, w, 3)
            frames[i] = cv.resize(im, (960, round(960 * h / w)))
        if proc.wait() != 0:
            raise RuntimeError(f"Video decode failed for {path}")
    return frames


def hand_band(frame, ruler, width, hands, capo, frets):
    points = np.array(ruler, dtype=float)
    axis = points[-1] - points[0]
    axis /= np.linalg.norm(axis)
    lateral = np.array([-axis[1], axis[0]])
    wire_offsets = (points - points[0]) @ axis
    assert np.all(np.diff(wire_offsets) > 0)
    result = hands.process(cv.cvtColor(frame, cv.COLOR_BGR2RGB))
    choices = []
    h, w = frame.shape[:2]
    for hand in result.multi_hand_landmarks or []:
        tips = np.array(
            [(hand.landmark[f].x * w, hand.landmark[f].y * h) for f in (8, 12, 16, 20)]
        )
        tips -= points[0]
        longitudinal = tips @ axis
        across = np.abs(tips @ lateral)
        keep = (
            (longitudinal > 0)
            & (longitudinal <= wire_offsets[-1])
            & (across <= 1.5 * width)
        )
        stopped = np.searchsorted(wire_offsets, longitudinal[keep])
        playable = stopped[(stopped > capo) & (stopped <= capo + frets)]
        if len(playable) >= 2:
            choices.append(playable)
    diag = {"handsDetected": len(result.multi_hand_landmarks or [])}
    if not choices:
        return {**diag, "band": None, "reason": "no qualifying hand"}
    if len(choices) != 1:
        return {**diag, "band": None, "reason": "ambiguous hands"}
    tips = choices[0] - capo
    diag["tipFrets"] = tips.tolist()
    if np.ptp(tips) > 8:
        return {**diag, "band": None, "reason": "wide envelope"}
    high = min(frets, len(points) - 1 - capo, int(max(tips)) + 1)
    return {**diag, "band": [max(1, int(min(tips)) - 1), high]}


def estimate(song, manifest_dir, ruler, hands):
    cv.setRNGSeed(2026)
    started = time.monotonic()
    path = Path(song["video"])
    if not path.is_absolute():
        path = manifest_dir / path
    start, end = song["start"], song["end"]
    cuts = detect_cuts(path, start, end)
    shot = lambda t: bisect.bisect_right(cuts, t + 1e-7)
    pts, stream = frame_info(path, end)

    def index_at(t):
        return bisect.bisect_right(pts, t + 1e-7) - 1

    scan = {}
    for n in range(math.floor(start), math.ceil(end)):
        t = n + 0.25
        i = index_at(t)
        if start <= t < end and i >= 0 and pts[i] + 1e-7 >= start:
            scan[i] = t
    targets = {e["id"]: index_at(e["time"]) for e in song["events"]}
    frames = read_frames(
        path, set(scan) | {i for i in targets.values() if i >= 0}, stream
    )
    seeds = []
    for i in scan:
        g, _ = ruler.seed(frames[i], pts[i])
        if g is not None:
            seeds.append(g)
    cut_and_acquire = time.monotonic() - started
    per_frame = {}
    for i in sorted(set(targets.values())):
        if i < 0:
            per_frame[i] = {"band": None, "reason": "before first frame", "anchors": []}
            continue
        t = pts[i]
        base = {"frameIndex": i, "frameTime": t, "shot": shot(t), "anchors": []}
        same = [s for s in seeds if shot(s["time"]) == shot(t)]
        if len(same) < 2 or np.ptp([s["time"] for s in same]) < 1.5:
            per_frame[i] = {**base, "band": None, "reason": "insufficient shot anchors"}
            continue
        target = ruler.features(frames[i])
        registered = [
            g for seed in same if (g := ruler.register(seed, target)) is not None
        ]
        agreement = ruler.consensus(registered)
        if agreement is None:
            per_frame[i] = {**base, "band": None, "reason": "no ruler consensus"}
            continue
        support = agreement["times"]
        assert all(shot(s) == shot(t) for s in support)
        width = np.median([g["width"] for g in registered if g["time"] in support])
        band = hand_band(
            frames[i], agreement["points"], width, hands, song["capo"], song["frets"]
        )
        per_frame[i] = {**base, "anchors": support, **band}
    rows = [
        {"id": e["id"], "time": e["time"], **per_frame[targets[e["id"]]]}
        for e in song["events"]
    ]
    details = {
        "cuts": cuts,
        "scannedFrames": len(scan),
        "fittedAnchorTimes": [s["time"] for s in seeds],
        "rulerAttacks": sum(bool(r["anchors"]) for r in rows),
        "usableAttacks": sum(r["band"] is not None for r in rows),
        "attacks": len(rows),
        "seconds": time.monotonic() - started,
        "cutDecodeAcquisitionSeconds": cut_and_acquire,
        "providerCalls": 0,
        "providerCostUsd": 0,
    }
    return rows, details


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    import ruler

    songs = json.loads(args.manifest.read_text())["songs"]
    out = {"songs": {}, "measurements": {}}
    with mp.solutions.hands.Hands(
        static_image_mode=True,
        max_num_hands=2,
        min_detection_confidence=0.4,
        model_complexity=1,
    ) as hands:
        out["startupSeconds"] = time.monotonic() - LAUNCH
        for song in songs:
            rows, info = estimate(song, args.manifest.resolve().parent, ruler, hands)
            song_id = song["id"]
            out["songs"][song_id] = rows
            out["measurements"][song_id] = info
            print(song_id, json.dumps(info), flush=True)
    out["runSeconds"] = time.monotonic() - LAUNCH
    args.output.write_text(json.dumps(out, indent=2) + "\n")


if __name__ == "__main__":
    main()
