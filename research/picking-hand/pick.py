"""Two independent visual decisions on a frozen manifest of guitar attacks."""

import argparse
import base64
import hashlib
import io
import json
import sys
import tempfile
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from pathlib import Path

import requests

DEFAULT_REGION = Path(__file__).resolve().parents[1] / "hand-position" / "gemini"
STRINGS = {f"string_{n}": n for n in range(1, 7)}
PICK_PROMPT = (
    "Five consecutive frames show one guitar performance in time order. The third frame "
    "is the instant a note sounds. Watch the picking hand just before, at, and after "
    "that instant. Trace the pick or plucking fingertip through its contact and release. "
    "Which individual string visibly receives the pluck for the target note? "
    "String 1 is the thinnest/highest sounding open string; string 6 is the thickest/lowest. "
    "Determine orientation from the instrument itself, allowing for a reversed camera. "
    "Respond unclear if the string paths or orientation cannot be distinguished, the hand "
    "or contact is hidden, there is a cut that prevents following the pluck, more than one "
    "string is struck together, or no distinct pluck is visible. Do not infer the answer "
    "from the fretting hand, fretboard position, pitch, or playing habits."
)
PICK_QUESTION = (
    "Which string did the picking hand visibly pluck at the third frame, or unclear?"
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text())


def pick_infer(region, images, cache):
    hashes = [digest(data) for data in images]
    spec = [region.MODEL, PICK_PROMPT, PICK_QUESTION, list(STRINGS), hashes]
    key = digest(json.dumps(spec, separators=(",", ":")).encode())
    path = cache / f"{key}.json"
    cached = path.exists()
    if cached:
        reply = read(path)
    else:
        state = [PICK_PROMPT]
        for frame in images:
            url = "data:image/jpeg;base64," + base64.b64encode(frame).decode("ascii")
            state.append({"type": "image_url", "image_url": {"url": url}})
        payload = {
            "model": region.MODEL,
            "state": state,
            "questions": {
                "picked_string": {
                    "type": "choice",
                    "instructions": PICK_QUESTION,
                    "criteria": dict.fromkeys([*STRINGS, "unclear"]),
                }
            },
        }
        for attempt in range(4):
            response = requests.post(
                region.ENDPOINT,
                headers=region.headers(),
                json=payload,
                timeout=(20, 180),
                allow_redirects=False,
            )
            if response.status_code != 429 or attempt == 3:
                response.raise_for_status()
                break
            wait = response.headers.get("Retry-After", "")
            time.sleep(float(wait) if wait.isdigit() else 2 ** (attempt + 1))
        reply = response.json()
        region.save(path, reply)
    answer = reply["answers"]["picked_string"]
    string, reason = region.interpret({"answers": {"region": answer}}, STRINGS)
    if string is not None and answer["probabilities"][answer["choice"]] != max(
        answer["probabilities"].values()
    ):
        raise ValueError("Picked string answer did not select the highest probability")
    return {
        "string": string,
        "reason": reason,
        "request_id": reply["id"],
        "model": reply["model"],
        "sha256": hashes,
        "cache_hit": cached,
        "reply_cost_usd": (reply.get("usage") or {}).get("cost"),
        "answer": answer,
    }


def timed_jobs(items, func, workers):
    """Submit one live call first and deduplicate equal frame inputs before scheduling."""
    start = time.monotonic()
    keys = list(items)
    if not keys:
        return {}, time.monotonic() - start
    results = {keys[0]: func(keys[0])}
    with ThreadPoolExecutor(workers) as pool:
        for key, value in zip(keys[1:], pool.map(func, keys[1:]), strict=True):
            results[key] = value
    return results, time.monotonic() - start


def song_predictions(region, song, out, workers, verify=None):
    start = time.monotonic()
    video = song["video"]
    pts = region.display_times(video, song["end"] + 1)
    if any(
        not song["start"] <= event["time"] < song["end"] for event in song["events"]
    ):
        raise ValueError("Event is outside the frozen excerpt")
    if len({e["id"] for e in song["events"]}) != len(song["events"]):
        raise ValueError("Duplicate event ID")
    targets = [region.frame_index(pts, event["time"]) for event in song["events"]]
    spans = [
        tuple(range(i - 2, i + 3))
        if len(event["notes"]) == 1 and i >= 2 and i + 2 < len(pts)
        else ()
        for i, event in zip(targets, song["events"], strict=True)
    ]
    indices = sorted(set(targets).union(*spans))
    if not indices:
        return [], {
            "wall_s": time.monotonic() - start,
            "preprocess_s": 0,
            "region_s": 0,
            "pick_s": 0,
        }
    with tempfile.TemporaryDirectory() as tmp:
        paths = region.extract_images(video, indices, Path(tmp))
        hashes = {i: digest(path.read_bytes()) for i, path in paths.items()}
        region_keys = {hashes[i]: i for i in targets}
        pick_keys = {tuple(hashes[i] for i in span): span for span in spans if span}
        preprocess_s = time.monotonic() - start
        if verify is None:

            def one_region(key):
                return region.infer(
                    paths[region_keys[key]],
                    song["frets"],
                    song["capo"],
                    out / "region-cache",
                )

            def one_pick(key):
                return pick_infer(
                    region,
                    [paths[i].read_bytes() for i in pick_keys[key]],
                    out / "pick-cache",
                )

            by_region, region_s = timed_jobs(region_keys, one_region, workers)
            by_pick, pick_s = timed_jobs(pick_keys, one_pick, workers)
        else:
            assert len(verify) == len(targets)
        rows = []
        for j, (event, i, span) in enumerate(
            zip(song["events"], targets, spans, strict=True)
        ):
            region_key = hashes[i]
            pick_key = tuple(hashes[k] for k in span)
            if verify is not None:
                row = verify[j]
                assert (event["id"], event["time"]) == (row["id"], row["time"])
                assert pts[i] <= event["time"] + 1e-7
                if i + 1 < len(pts):
                    assert event["time"] < pts[i + 1] + 1e-7
                assert (i, pts[i], hashes[i]) == (
                    row["frame"],
                    row["pts"],
                    row["region"]["sha256"],
                )
                assert (
                    list(span) == row["pick_frames"]
                    and [pts[k] for k in span] == row["pick_pts"]
                )
                assert list(pick_key) == row["pick"]["sha256"]
                band, reason = region.interpret(
                    {"answers": {"region": row["region"]["answer"]}},
                    region.options(song["frets"]),
                )
                assert (band, reason) == (row["band"], row["region"]["reason"])
                if span:
                    choice, reason = region.interpret(
                        {"answers": {"region": row["pick"]["answer"]}}, STRINGS
                    )
                    assert (choice, reason) == (
                        row["picked_string"],
                        row["pick_reason"],
                    )
                continue
            reason = "multiple-notes" if len(event["notes"]) != 1 else "media-boundary"
            picked = (
                by_pick[pick_key]
                if span
                else {"string": None, "reason": reason, "sha256": []}
            )
            reg = by_region[region_key]
            rows.append(
                {
                    "id": event["id"],
                    "time": event["time"],
                    "frame": i,
                    "pts": pts[i],
                    "band": reg["range"],
                    "picked_string": picked["string"],
                    "pick_reason": picked["reason"],
                    "pick_frames": list(span),
                    "pick_pts": [pts[k] for k in span],
                    "region": reg,
                    "pick": picked,
                }
            )
    if verify is None:
        return rows, {
            "wall_s": time.monotonic() - start,
            "preprocess_s": preprocess_s,
            "region_s": region_s,
            "pick_s": pick_s,
        }


def controls(region, out, manifest):
    from PIL import Image

    outputs = {}
    for song in manifest["songs"]:
        if not song["events"]:
            continue
        times = region.display_times(song["video"], song["end"] + 1)
        index = region.frame_index(times, song["events"][0]["time"])
        with tempfile.TemporaryDirectory() as tmp:
            path = region.extract_images(song["video"], [index], Path(tmp))[index]
            with Image.open(path) as image:
                size = image.size
        key = f"{size[0]}x{size[1]}"
        if key not in outputs:
            stream = io.BytesIO()
            Image.new("RGB", size).save(stream, format="JPEG", quality=94)
            black = stream.getvalue()
            outputs[key] = pick_infer(region, [black] * 5, out / "control-cache")
    region.save(out / "controls.json", outputs)
    print({k: v["reason"] for k, v in outputs.items()}, flush=True)


def audit(region, out, data, workers):
    started = time.monotonic()
    path = out / "receipts.json"
    receipts = read(path) if path.exists() else {}
    result = {}
    recorded = {}
    for arm in ["region", "pick", "control"]:
        for path_in in sorted((out / (arm + "-cache")).glob("*.json")):
            reply = read(path_in)
            recorded[reply["id"]] = (reply.get("usage") or {}).get("cost")
    missing = sorted(recorded.keys() - receipts.keys())
    with ThreadPoolExecutor(workers) as pool:
        for key, value in zip(missing, pool.map(region.receipt, missing), strict=True):
            if value:
                receipts[key] = value
    region.save(path, receipts)
    for arm in ["region", "pick"]:
        result[arm] = {}
        for song, rows in data["songs"].items():
            unique = {r[arm]["request_id"] for r in rows if r[arm].get("request_id")}
            usable = sum(r[arm]["reason"] == "usable" for r in rows)
            prices = [
                receipts.get(k, {}).get("usd") if k in receipts else recorded[k]
                for k in unique
            ]
            result[arm][song] = {
                "available": usable,
                "total": len(rows),
                "requests": len(unique),
                "indexed": sum(k in receipts for k in unique),
                "priced": sum(x is not None for x in prices),
                "usd": str(
                    sum((Decimal(str(x)) for x in prices if x is not None), Decimal(0))
                ),
                "reasons": dict(Counter(r[arm]["reason"] for r in rows)),
            }
    control_path = out / "controls.json"
    control_ids = (
        {r["request_id"] for r in read(control_path).values()}
        if control_path.exists()
        else set()
    )
    control_prices = [
        receipts[k]["usd"] if k in receipts else recorded[k] for k in control_ids
    ]
    result["controls"] = {
        "requests": len(control_ids),
        "indexed": sum(k in receipts for k in control_ids),
        "usd": str(
            sum((Decimal(str(x)) for x in control_prices if x is not None), Decimal(0))
        ),
    }
    all_price = [
        receipts.get(k, {}).get("usd") if k in receipts else v
        for k, v in recorded.items()
    ]
    retained = {
        r[a]["request_id"]
        for rows in data["songs"].values()
        for r in rows
        for a in ("region", "pick")
        if r[a].get("request_id")
    }
    differences = [
        abs(Decimal(str(recorded[k])) - Decimal(receipts[k]["usd"]))
        for k in receipts.keys() & recorded.keys()
        if recorded[k] is not None
    ]
    result["overall"] = {
        "requests": len(recorded),
        "retained_requests": len(retained),
        "indexed": len(receipts.keys() & recorded.keys()),
        "unpriced": sum(v is None for v in all_price),
        "usd": str(
            sum((Decimal(str(x)) for x in all_price if x is not None), Decimal(0))
        ),
        "largest_receipt_difference_usd": str(max(differences, default=Decimal(0))),
        "audit_s": time.monotonic() - started,
    }
    region.save(out / "summary.json", result)
    print(json.dumps(result), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--region-code", type=Path, default=DEFAULT_REGION)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument(
        "--mode", choices=["run", "verify", "audit", "controls"], default="run"
    )
    args = parser.parse_args()
    sys.path.insert(0, str(args.region_code.resolve()))
    import region

    manifest = read(args.manifest)
    version = {
        "manifest_sha256": digest(args.manifest.read_bytes()),
        "code_sha256": digest(
            Path(__file__).read_bytes() + Path(region.__file__).read_bytes()
        ),
    }
    out = args.output
    path = out / "predictions.json"
    data = read(path) if path.exists() else {**version, "songs": {}, "timings": {}}
    if data["manifest_sha256"] != version["manifest_sha256"]:
        raise ValueError("Manifest hash changed; choose a fresh output")
    if args.mode == "run" and data["code_sha256"] != version["code_sha256"]:
        raise ValueError("Estimator hash changed; choose a fresh output")
    if args.mode == "controls":
        controls(region, out, manifest)
        return
    if args.mode == "audit":
        audit(region, out, data, args.workers)
        return
    for song in manifest["songs"]:
        key = song["id"]
        if args.mode == "verify":
            song_predictions(region, song, out, args.workers, verify=data["songs"][key])
            print(f"{key} exact image hashes and event decisions verified")
        elif key not in data["songs"]:
            rows, seconds = song_predictions(region, song, out, args.workers)
            data["songs"][key], data["timings"][key] = rows, seconds
            region.save(path, data)
            print(key, len(rows), seconds, flush=True)


if __name__ == "__main__":
    main()
