"""Review a local GAPS score with clip-batched Gemini Decisions fretting-hand observations."""

import argparse
import base64
import hashlib
import json
import os
import runpy
import subprocess
import tempfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import pairwise
from pathlib import Path
from time import monotonic, sleep

import requests


def sha(value):
    return hashlib.sha256(value).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as out:
        json.dump(value, out, ensure_ascii=False, separators=(",", ":"))
        out.write("\n")
    Path(out.name).replace(path)


def batches(events, mode):
    buckets = defaultdict(list)
    for e in events:
        buckets[int(e["time"] // 6) * 6].append(e)
    for b, group in buckets.items():
        if mode == "dense":
            for i in range(0, len(group), 12):
                yield b, [(e, [e]) for e in group[i : i + 12]]
        else:
            width = 2 if mode == "three" else 6
            windows = defaultdict(list)
            for e in group:
                windows[int((e["time"] - b) // width)].append(e)
            yield (
                b,
                [
                    (
                        min(
                            es,
                            key=lambda e: (
                                abs(e["time"] - (b + (j + 0.5) * width)),
                                e["time"],
                            ),
                        ),
                        es,
                    )
                    for j, es in windows.items()
                ],
            )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ("video", "score", "output"):
        ap.add_argument(name, type=Path)
    ap.add_argument("--mode", choices=("dense", "three", "one"), default="dense")
    ap.add_argument(
        "--research", type=Path, default=Path(__file__).resolve().parents[1]
    )
    ap.add_argument(
        "--engine",
        type=Path,
        default=Path(__file__).resolve().parents[3] / "runner/engine",
    )
    ap.add_argument(
        "--cache", type=Path, required=True, help="Shared media and request cache."
    )
    ap.add_argument(
        "--exporter",
        type=Path,
        help="Module with write_outputs supporting the score tuning.",
    )
    ap.add_argument(
        "--score-only",
        action="store_true",
        help="Write the score, observations and receipts for an external exporter.",
    )
    args = ap.parse_args()
    started = monotonic()
    os.environ["GUITAR_ENGINE"] = str(args.engine)
    blind = runpy.run_path(str(args.research / "blind.py"))
    rule = runpy.run_path(str(args.research / "phrase_rule.py"))
    score = read(args.score)
    tune, capo, frets = (
        score.get("tuning", [64, 59, 55, 50, 45, 40]),
        score.get("capo", 0),
        score.get("frets", 22),
    )
    assert all(
        tune[n["string"] - 1] + n["fret"] == n["pitch"]
        for e in score["events"]
        for n in e["notes"]
    )
    work = list(batches(score["events"], args.mode))
    if not work:
        raise ValueError("The score has no attacks.")
    args.output.mkdir(parents=True, exist_ok=True)
    source_sha = sha(args.video.read_bytes())
    media = args.cache / "clips-v1" / source_sha
    api = args.cache / "receipts-v1"
    media.mkdir(parents=True, exist_ok=True)
    api.mkdir(parents=True, exist_ok=True)
    labels = dict.fromkeys(blind["LABELS"])
    state, template = blind["STATE"], blind["QUESTION"]
    if args.mode == "dense":
        state += " " + template.replace(
            "At {offset:.3f} seconds from the start of this clip",
            "At each time specified in the questions",
        )
        template = "Target: {offset:.3f} seconds from the beginning of this clip. Choose its fretting-hand position."

    def prepare(b):
        path = media / f"{b}.mp4"
        if path.exists():
            return False
        with tempfile.NamedTemporaryFile(
            suffix=".mp4", dir=media, delete=False
        ) as temporary:
            part = Path(temporary.name)
        subprocess.run(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-nostdin",
                "-y",
                "-ss",
                str(max(0, b - 0.5)),
                "-i",
                str(args.video),
                "-t",
                "7",
                "-map",
                "0:v:0",
                "-an",
                "-sn",
                "-vf",
                "fps=20,scale='min(1120,iw)':-2",
                "-c:v",
                "libx264",
                "-threads",
                "2",
                "-preset",
                "veryfast",
                "-crf",
                "19",
                str(part),
            ],
            check=True,
        )
        part.replace(path)
        return True

    def query(job):
        b, selected = job
        questions = {
            f"t{e['id']}": {
                "type": "choice",
                "instructions": template.format(offset=e["time"] - max(0, b - 0.5)),
                "criteria": labels,
            }
            for e, _ in selected
        }
        raw = (media / f"{b}.mp4").read_bytes()
        model = blind["MODEL"]
        fingerprint = {
            "state": state,
            "questions": questions,
            "mediaSha256": sha(raw),
            "model": model,
        }
        key = sha(json.dumps(fingerprint, sort_keys=True).encode())
        path = api / f"{key}.json"
        cached = path.exists()
        requested = monotonic()
        if cached:
            rec = read(path)
            assert rec["fingerprint"] == fingerprint
        else:
            body = {
                "model": model,
                "state": [
                    state,
                    {
                        "type": "video_url",
                        "video_url": {
                            "url": "data:video/mp4;base64,"
                            + base64.b64encode(raw).decode()
                        },
                    },
                ],
                "questions": questions,
            }
            errors = []
            for attempt in range(8):
                try:
                    r = requests.post(
                        blind["ENDPOINT"],
                        json=body,
                        headers={
                            "Authorization": "Bearer "
                            + os.environ["OPENROUTER_API_KEY"]
                        },
                        timeout=150,
                    )
                    if r.ok:
                        break
                    errors.append({"http": r.status_code, "message": r.text[:400]})
                    save(api / f"{key}.errors", errors)
                    if r.status_code not in (408, 429, 500, 502, 503, 504):
                        r.raise_for_status()
                except (requests.Timeout, requests.ConnectionError) as exc:
                    errors.append({"exception": type(exc).__name__})
                    save(api / f"{key}.errors", errors)
                if attempt == 7:
                    raise RuntimeError(errors)
                sleep(min(2**attempt, 20))
            response = r.json()
            rec = {
                "fingerprint": fingerprint,
                "response": response,
                "errors": errors,
                "requestSeconds": monotonic() - requested,
            }
            save(path, rec)
        r = rec["response"]
        assert set(r["answers"]) == set(questions) and r["usage"]["cost"] is not None
        positions = []
        for e, group in selected:
            ans = r["answers"][f"t{e['id']}"]
            assert (
                set(ans["probabilities"]) == set(labels)
                and abs(1 - sum(ans["probabilities"].values())) < 0.001
            )
            positions.extend(
                {
                    "id": s["id"],
                    "time": s["time"],
                    "observedId": e["id"],
                    "choice": ans["choice"],
                    "confidence": ans["confidence"],
                    "probabilities": ans["probabilities"],
                }
                for s in group
            )
        return positions, {
            "bucket": b,
            "cacheKey": key,
            "requestId": r["id"],
            "usd": r["usage"]["cost"],
            "questions": len(questions),
            "cached": cached,
            "errors": len(rec["errors"]),
            "requestSeconds": rec["requestSeconds"],
        }

    clock = monotonic()
    with ThreadPoolExecutor(3) as pool:
        new_clips = sum(pool.map(prepare, sorted({b for b, _ in work})))
    prep = monotonic() - clock
    clock = monotonic()
    with ThreadPoolExecutor(12) as pool:
        result = list(pool.map(query, work))
    network = monotonic() - clock
    clock = monotonic()
    pos = [row for rows, _ in result for row in rows]
    receipts = [r for _, r in result]
    ids = [p["id"] for p in pos]
    assert len(set(ids)) == len(ids) and set(ids) == {e["id"] for e in score["events"]}
    save(args.output / "positions.json", pos)
    save(args.output / "requests.json", receipts)
    grips = rule["predict"](score["events"], pos, tune, capo, frets)
    for e, grip in zip(score["events"], grips, strict=True):
        assert grip in rule["shapes"](e["notes"], tune, frets)
        for n, (s, f) in zip(e["notes"], grip, strict=True):
            assert tune[s - 1] + f == n["pitch"]
            n.update(string=s, fret=f)
    spans = defaultdict(list)
    for e in score["events"]:
        for n in e["notes"]:
            spans[n["string"]].append((n["start"], n["end"]))
    for notes in spans.values():
        notes.sort()
        assert all(a[1] <= b[0] + 1e-6 for a, b in pairwise(notes))
    score["note"] = (
        "Automatic clip-level hand-position review using Gemini Decisions 1."
    )
    score["review"] = {
        "method": "clip-batched-" + args.mode,
        "model": blind["MODEL"],
        "fullSong": True,
        "sourceScoreSha256": sha(args.score.read_bytes()),
        "sourceVideoSha256": source_sha,
    }
    save(args.output / "score.json", score)
    files = ["score.json", "positions.json", "requests.json"]
    if not args.score_only:
        engine = runpy.run_path(str(args.exporter or args.engine / "export_tab.py"))
        if len(tune) == 6 or args.exporter:
            engine["write_outputs"](
                args.output,
                score["title"],
                score["artist"],
                score["source"],
                score["events"],
                tune,
                capo,
                frets,
            )
        else:
            from multistring import write_outputs

            write_outputs(args.output, score, tune, capo, frets, engine["write_gp5"])
        files += ["performance.mid", "tab.gp5", "tab.txt"]
    save(
        args.output / "lock.json",
        {name: sha((args.output / name).read_bytes()) for name in files},
    )
    timing = {
        "mediaSeconds": prep,
        "queryWallSeconds": network,
        "solveAndExportSeconds": monotonic() - clock,
        "wallSeconds": monotonic() - started,
        "freshClips": new_clips,
        "cachedRequests": sum(r["cached"] for r in receipts),
        "actualUSD": sum(r["usd"] for r in receipts),
        "requests": len(receipts),
        "questions": sum(r["questions"] for r in receipts),
        "retryErrors": sum(r["errors"] for r in receipts),
    }
    save(args.output / "timing.json", timing)
    print(json.dumps(timing), flush=True)


if __name__ == "__main__":
    main()
