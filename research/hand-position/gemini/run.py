"""Run the region-only Decisions comparison on a frozen, reference-free manifest."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import tempfile
import time

import region
from region import display_times, extract_images, frame_index, infer, receipt, save


def song_ranges(song, out, workers):
    begin = time.monotonic()
    times = display_times(song["video"], song["end"])
    event_frames = [frame_index(times, row["time"]) for row in song["events"]]
    indices = sorted(set(event_frames))
    with tempfile.TemporaryDirectory() as work:
        images = extract_images(song["video"], indices, Path(work))
        by_digest = {}
        key_for_index = {}
        for index, path in images.items():
            key = sha256(path.read_bytes()).hexdigest()
            by_digest[key] = path
            key_for_index[index] = key
        preprocess_s = time.monotonic() - begin

        def one(item):
            key, path = item
            return key, infer(path, song["frets"], song["capo"], out / "cache")

        keyed = list(by_digest.items())
        # First verify that the route accepts these inputs before launching a batch.
        first_key, first_result = one(keyed[0])
        result = {first_key: first_result}
        with ThreadPoolExecutor(workers) as pool:
            for key, row in pool.map(one, keyed[1:]):
                result[key] = row
    emitted = []
    for event, index in zip(song["events"], event_frames, strict=True):
        row = result[key_for_index[index]]
        emitted.append({
            "id": event["id"], "time": event["time"], "pts": times[index], "display_frame": index,
            "band": row["range"], **{k: v for k, v in row.items() if k != "range"}
        })
    return emitted, dict(wall_s=time.monotonic()-begin, preprocessing_s=preprocess_s,
                         unique_inputs=len(by_digest),
                         requests=sum(not r["cache_hit"] for r in result.values()))


def audit(data, out, workers):
    path = out / "receipts.json"
    receipts = json.loads(path.read_text()) if path.exists() else {}
    ids = {e["request_id"] for rows in data["songs"].values() for e in rows}
    missing = sorted(ids - receipts.keys())
    with ThreadPoolExecutor(workers) as pool:
        futures = {pool.submit(receipt, k): k for k in missing}
        for future in as_completed(futures):
            resolved = future.result()
            if resolved:
                receipts[futures[future]] = resolved
    save(path, receipts)
    report = {}
    for song, rows in data["songs"].items():
        distinct = {r["request_id"]: r for r in rows}
        actual = []
        differences = []
        for key, row in distinct.items():
            usd = receipts.get(key, {}).get("usd")
            response_cost = row.get("reply_cost_usd")
            if usd is not None:
                actual.append(Decimal(usd))
                if response_cost is not None:
                    differences.append(abs(Decimal(usd) - Decimal(str(response_cost))))
            elif response_cost is not None:
                actual.append(Decimal(str(response_cost)))
        report[song] = {
            "attacks": len(rows), "usable": sum(r["band"] is not None for r in rows),
            "requests": len(distinct), "indexed_receipts": len(receipts.keys() & distinct.keys()),
            "missing_prices": len(distinct) - len(actual), "usd": str(sum(actual, Decimal(0))),
            "largest_receipt_difference_usd": str(max(differences, default=Decimal(0))),
        }
    save(out / "summary.json", report)
    return report


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("manifest", type=Path)
    ap.add_argument("--output", type=Path, default=Path(__file__).resolve().parent)
    ap.add_argument("--workers", type=int, default=6)
    ap.add_argument("--audit-only", action="store_true")
    args = ap.parse_args()
    out = args.output
    path = out / "ranges.json"
    if not args.audit_only:
        manifest_bytes = args.manifest.read_bytes()
        songs = json.loads(manifest_bytes)["songs"]
        code_hash = sha256(Path(__file__).read_bytes() + Path(region.__file__).read_bytes()).hexdigest()
        data = {"manifest_sha256": sha256(manifest_bytes).hexdigest(),
                "code_sha256": code_hash, "songs": {}, "timings": {}}
        if path.exists():
            data = json.loads(path.read_text())
            if data["manifest_sha256"] != sha256(manifest_bytes).hexdigest():
                raise ValueError("Changed manifest; select a fresh output directory")
            if data.get("code_sha256") != code_hash:
                raise ValueError("Changed estimator or display clock; select a fresh output directory")
        for song in songs:
            if song["id"] in data["songs"]:
                continue
            rows, timing = song_ranges(song, out, args.workers)
            data["songs"][song["id"]] = rows
            data["timings"][song["id"]] = timing
            save(path, data)
            print(song["id"], len(rows), timing, flush=True)
    data = json.loads(path.read_text())
    print(json.dumps(audit(data, out, args.workers), indent=2), flush=True)


if __name__ == "__main__":
    main()
