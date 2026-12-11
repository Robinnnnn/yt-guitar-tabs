"""Plan independent video questions and expand only selected responses within camera shots."""

import re
import subprocess
from bisect import bisect_right
from collections import defaultdict


# A shot cut is estimated on unmarked video. The detector can miss subtle transitions.
def cut_times(video):
    args = [
        "ffmpeg",
        "-hide_banner",
        "-nostdin",
        "-i",
        str(video),
        "-an",
        "-sn",
        "-vf",
        "fps=6,scale=128:-2,select='gt(scene,0.30)',showinfo",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(
        args, stderr=subprocess.PIPE, stdout=subprocess.DEVNULL, check=True, text=True
    )
    return [float(t) for t in re.findall(r"pts_time:([\d.]+)", proc.stderr)]


def segments(events, cuts):
    output = []
    for event in events:
        t = event["time"]
        if (
            not output
            or t - output[-1][-1]["time"] > 2.0
            or bisect_right(cuts, t) != bisect_right(cuts, output[-1][-1]["time"])
        ):
            output.append([])
        output[-1].append(event)
    return output


def schedule(events, cuts, width):
    selected = []
    for group in segments(events, cuts):
        start = group[0]["time"]
        bins = defaultdict(list)
        for event in group:
            bins[int((event["time"] - start) // width)].append(event)
        for members in bins.values():
            center = (members[0]["time"] + members[-1]["time"]) * 0.5
            selected.append(min(members, key=lambda e: abs(e["time"] - center)))
    return [{"id": e["id"], "time": e["time"]} for e in selected]


def interpolate(events, cuts, readings, width, method):
    evidence = {r["id"]: r for r in readings}
    output = []
    for group in segments(events, cuts):
        rows = [evidence[e["id"]] for e in group if e["id"] in evidence]
        times = [r["time"] for r in rows]
        for event in group:
            t = event["time"]
            idx = bisect_right(times, t)
            nearby = rows[max(0, idx - 1) : idx + 1]
            if not nearby:
                continue
            nearest = min(nearby, key=lambda r: abs(r["time"] - t))
            if abs(nearest["time"] - t) > width or nearest["choice"] == "unclear":
                continue
            p = nearest["probabilities"]
            if (
                method == "linear"
                and len(nearby) == 2
                and all(r["choice"] != "unclear" for r in nearby)
            ):
                a, b = nearby
                f = (t - a["time"]) / (b["time"] - a["time"])
                if 0 < f < 1:
                    p = {
                        k: (1 - f) * v + f * b["probabilities"][k]
                        for k, v in a["probabilities"].items()
                    }
            # Derived evidence has no request ID or billing metadata.
            output.append(
                {
                    "id": event["id"],
                    "time": t,
                    "choice": nearest["choice"],
                    "probabilities": p,
                }
            )
    return output
