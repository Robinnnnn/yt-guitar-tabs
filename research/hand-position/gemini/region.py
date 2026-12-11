"""Estimate the fretting-hand region from the display frame at one attack."""

import base64
from bisect import bisect_right
from decimal import Decimal
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile
import time

import requests

MODEL = "google/gemini-decision-1"
ENDPOINT = "https://openrouter.ai/api/alpha/decisions"
RECEIPTS = "https://openrouter.ai/api/v1/generation"
PROMPT = (
    "One frame from a guitar performance, displayed at the attack. Locate the hand that "
    "stops strings against the fretboard. Ignore the picking hand. Identify the region "
    "under the middle of the group of its active fingertips. Use visible neck direction "
    "and landmarks such as the nut, capo, countable fret wires or recognizable inlays. "
    "Report unclear if the hand, neck or numbering cannot be located with confidence, "
    "including a distant, cutaway or obstructed view. Do not predict a note, string, "
    "fingering, or whether a string is open."
)
QUESTION = "Where on the neck is the center of the fretting fingertips? "
MIN_PROB = 0.5
MIN_LEAD = 0.1


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as handle:
        json.dump(value, handle, indent=2, allow_nan=False)
        handle.write("\n")
    os.replace(handle.name, path)


def display_times(video, end=None):
    """Return each frame PTS relative to the container origin shared with audio."""
    intervals = ["-read_intervals", f"%+{end + 1:.6f}"] if end is not None else []
    raw = subprocess.check_output([
        "ffprobe", "-v", "error", *intervals, "-select_streams", "v:0", "-show_frames",
        "-show_entries", "frame=best_effort_timestamp_time:format=start_time", "-of", "json", str(video),
    ])
    meta = json.loads(raw)
    times = [float(f["best_effort_timestamp_time"]) for f in meta["frames"]]
    if not times or times != sorted(times):
        raise ValueError("Missing or unordered display timestamps")
    origin = float(meta["format"].get("start_time", 0))
    return [t - origin for t in times]


def frame_index(times, at):
    if at < times[0] - 1e-7 or (len(times) > 1 and at >= times[-1] + times[-1] - times[-2] + 1e-6):
        raise ValueError(f"Attack time {at} outside the visual media")
    return max(0, bisect_right(times, at + 1e-7) - 1)


def extract_images(video, indices, directory):
    """Decode in presentation order and emit the exact display frames once."""
    which = "+".join(f"eq(n,{i})" for i in indices)
    vf = f"select='{which}',scale='min(1280,iw)':-2"
    subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-threads", "2", "-i", str(video),
        "-map", "0:v:0", "-an", "-frames:v", str(len(indices)), "-vf", vf,
        "-fps_mode", "passthrough", "-threads", "1", "-c:v", "mjpeg", "-q:v", "3",
        "-start_number", "0", str(directory / "%06d.jpg"),
    ], check=True)
    images = sorted(directory.glob("*.jpg"))
    if len(images) != len(indices):
        raise ValueError("Not all requested display frames were extracted")
    return dict(zip(indices, images))


def options(frets):
    return {
        f"f{lo}_{min(lo + 3, frets)}": [lo, min(lo + 3, frets)]
        for lo in range(1, frets + 1, 4)
    }


def prompt(capo, bands):
    labels = [f"{k} = frets {lo} through {hi}" for k, (lo, hi) in bands.items()]
    labels.append("unclear = hand or fret numbering unclear")
    origin = f"Count frets relative to the capo on fret {capo}." if capo else "Count frets from the nut."
    return PROMPT + " " + origin, QUESTION + " | ".join(labels)


def interpret(reply, bands):
    answer = reply["answers"]["region"]
    probs = answer["probabilities"]
    choice = answer["choice"]
    if set(probs) != set(bands) | {"unclear"} or choice not in probs:
        raise ValueError("Inconsistent Decisions choices")
    if not all(isinstance(x, (float, int)) and 0 <= x <= 1 for x in probs.values()):
        raise ValueError("Invalid probability")
    if not math.isclose(sum(probs.values()), 1, abs_tol=.002):
        raise ValueError("Invalid probability sum")
    lead = probs[choice] - max(p for k, p in probs.items() if k != choice)
    if choice == "unclear":
        return None, "unclear"
    if probs[choice] < MIN_PROB or lead < MIN_LEAD:
        return None, "low-confidence"
    return bands[choice], "usable"


def headers():
    return {"Authorization": "Bearer " + os.environ["OPENROUTER_API_KEY"]}


def make_request(image, bands, context, question):
    payload = {
        "model": MODEL,
        "state": [context, {"type": "image_url", "image_url": {
            "url": "data:image/jpeg;base64," + base64.b64encode(image).decode()
        }}],
        "questions": {"region": {"type": "choice", "instructions": question,
                                    "criteria": dict.fromkeys([*bands, "unclear"])}},
    }
    for attempt in range(4):
        response = requests.post(ENDPOINT, headers=headers(), json=payload,
                                 timeout=(20, 180), allow_redirects=False)
        if response.status_code != 429 or attempt == 3:
            response.raise_for_status()
            return response.json()
        retry = response.headers.get("Retry-After", "")
        time.sleep(float(retry) if retry.isdigit() else 2**(attempt+1))


def infer(image_path, frets, capo, cache):
    image = image_path.read_bytes()
    image_hash = hashlib.sha256(image).hexdigest()
    bands = options(frets)
    context, question = prompt(capo, bands)
    digest = hashlib.sha256(json.dumps(
        [MODEL, "region", context, question, image_hash]
    ).encode()).hexdigest()
    path = cache / f"{digest}.json"
    cached = path.is_file()
    if cached:
        reply = json.loads(path.read_text())
    else:
        reply = make_request(image, bands, context, question)
        save(path, reply)  # Keep billed responses even if local validation fails.
    region, reason = interpret(reply, bands)
    if not reply.get("id"):
        raise ValueError("Missing Decisions request ID")
    return dict(range=region, reason=reason, request_id=reply["id"],
                reply_cost_usd=(reply.get("usage") or {}).get("cost"),
                cache_hit=cached, sha256=image_hash, model=reply.get("model") or MODEL,
                answer=reply["answers"]["region"])


def receipt(request_id):
    response = requests.get(RECEIPTS, headers=headers(), params={"id": request_id},
                            timeout=(15, 45), allow_redirects=False)
    if response.status_code == 404:
        return None
    response.raise_for_status()
    data = response.json(parse_float=Decimal)["data"]
    if data["id"] != request_id or data["total_cost"] is None:
        return None
    return {"request_id": request_id, "usd": str(data["total_cost"]), "model": data["model"]}
