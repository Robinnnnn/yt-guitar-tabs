"""Acquire absolute fret rulers and require same-shot agreement after registration."""

import ctypes
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from nut import fret_lattice, nut_candidate

lib = ctypes.CDLL(str(Path(__file__).resolve().parent / "search.so"))
arr = np.ctypeslib.ndpointer(dtype=np.float32, flags="C_CONTIGUOUS")
outarg = np.ctypeslib.ndpointer(dtype=np.int32, flags="C_CONTIGUOUS")
lib.choose_wires.argtypes = [
    ctypes.c_int,
    arr,
    arr,
    arr,
    ctypes.c_int,
    arr,
    arr,
    arr,
    outarg,
]
lib.choose_wires.restype = ctypes.c_int


def find_anchor(frame):
    im = cv.resize(frame, (960, round(960 * frame.shape[0] / frame.shape[1])))
    seg = cv.createLineSegmentDetector(cv.LSD_REFINE_STD).detect(
        cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    )[0]
    if seg is None:
        return None
    lines = seg.reshape(-1, 2, 2)
    delta = lines[:, 1] - lines[:, 0]
    lengths = np.linalg.norm(delta, axis=1)
    dirs = delta / np.maximum(0.01, lengths)[:, None]
    mids = lines.mean(axis=1)
    good = (lengths > 12) & (lengths < im.shape[0] * 0.22)
    sizes = lengths[good]
    ix = np.empty(len(sizes), dtype=np.int32)
    count = lib.choose_wires(
        len(sizes), mids[good], dirs[good], sizes, len(lengths), mids, dirs, lengths, ix
    )
    if count == 0:
        return None
    fit = fret_lattice(lines[good][ix[:count]])
    if fit is None:
        return None
    _, wires, indices, u, target, *_ = fit
    anchor = nut_candidate(im, wires, indices, u, target)
    if anchor is not None:
        return wires, indices, u, anchor


cv.setNumThreads(1)
sift = cv.SIFT_create(contrastThreshold=0.015)


def features(im, mask=None):
    kp, d = sift.detectAndCompute(cv.cvtColor(im, cv.COLOR_BGR2GRAY), mask)
    return np.float32([k.pt for k in kp]), d


def unit(v):
    return v / np.linalg.norm(v)


def spacing(points, n):
    return np.linalg.norm(points[n + 1] - points[n])


def grid(wires, indices, u, anchor):
    orig = np.asarray(anchor["center"])
    nums = indices + anchor["firstWireNumber"]
    vs = wires[:, 1] - wires[:, 0]
    widths = np.linalg.norm(vs, axis=1)
    # Project each visible wire onto the midline. A hand covering half a wire
    # displaces the segment midpoint but not the wire intersection.
    cross = np.array([-u[1], u[0]])
    centers = wires.mean(axis=1)
    ws = vs / widths[:, None]
    flat = centers - ws * (((centers - orig) @ cross) / (ws @ cross))[:, None]
    distances = (flat - orig) @ u
    if max(nums) < 10 or min(nums) > 3:
        return

    def fn(pair, n):
        a, b = pair
        frac = 1 - 2 ** (-n / 12.0)
        return a * frac / (1 + b * frac)

    def residual(pair):
        width = np.maximum(2, fn(pair, nums + 1) - fn(pair, nums))
        return (fn(pair, nums) - distances) / width

    scale = np.median(distances[nums > 0] / (1 - 2 ** (-nums[nums > 0] / 12)))
    if scale < 50 or scale > 2000:
        return
    result = least_squares(
        residual,
        [scale, 0],
        bounds=([50, -0.65], [2200, 1]),
        loss="soft_l1",
        f_scale=0.15,
    )
    if np.median(abs(result.fun)) > 0.25 or max(abs(result.fun)) > 0.70:
        return
    pts = orig + fn(result.x, np.arange(25))[:, None] * u
    return {
        "points": pts,
        "max": min(23, int(max(nums)) + 2),
        "width": float(np.percentile(widths, 70)),
        "wireCount": len(nums),
        "resid": round(float(np.median(abs(result.fun))), 3),
    }


def seed(im, t):
    found = find_anchor(im)
    if found is None:
        return None, False
    result = grid(*found)
    if result is None:
        return None, True
    pts = result["points"]
    w = result["width"]
    u = unit(pts[12] - pts[0])
    v = np.array([-u[1], u[0]])
    start = pts[0] - u * w * 2.5
    end = pts[result["max"]]
    mask = np.zeros(im.shape[:2], np.uint8)
    poly = np.array(
        [
            start - w * 0.85 * v,
            start + w * 0.85 * v,
            end + w * 0.85 * v,
            end - w * 0.85 * v,
        ]
    )
    cv.fillConvexPoly(mask, poly.round().astype(np.int32), 255)
    src = features(im, mask)
    return {**result, "time": t, "features": src}, True


def register(g, target):
    a, da = g["features"]
    b, db = target
    if da is None or db is None or len(da) < 14 or len(db) < 2:
        return
    pairs = [
        m
        for m, n in cv.BFMatcher().knnMatch(da, db, k=2)
        if m.distance < 0.73 * n.distance
    ]
    if len(pairs) < 14:
        return
    aa = np.float32([a[m.queryIdx] for m in pairs])
    bb = np.float32([b[m.trainIdx] for m in pairs])
    mat, keep = cv.estimateAffine2D(aa, bb, method=cv.RANSAC, ransacReprojThreshold=1.8)
    if mat is None or keep.sum() < 14 or keep.mean() < 0.5:
        return
    pts = g["points"]
    end = pts[g["max"]]
    base = pts[0]
    u = unit(end - base)
    if np.ptp((aa[keep.ravel() > 0] - base) @ u) < 0.5 * np.linalg.norm(end - base):
        return
    if np.linalg.det(mat[:, :2]) <= 0:
        return
    return {
        "time": g["time"],
        "points": pts @ mat[:, :2].T + mat[:, 2],
        "max": g["max"],
        "width": g["width"] * np.sqrt(np.linalg.det(mat[:, :2])),
        "inliers": int(keep.sum()),
    }


def agree(a, b):
    for n in [0, 5, 12]:
        if n > min(a["max"], b["max"]):
            return False
        pts = a["points"]
        other = b["points"]
        diff = pts[n] - other[n]
        u = unit(pts[12] - pts[0])
        v = np.array([-u[1], u[0]])
        if abs(diff @ u) > 0.32 * min(spacing(pts, n), spacing(other, n)) or abs(
            diff @ v
        ) > 0.25 * min(a["width"], b["width"]):
            return False
    return True


def consensus(regs):
    # A fully connected agree-with-each-other subgroup; greedy search from all
    # seeds prevents a single outlier from growing a false union of neighbors.
    groups = []
    for i, r in enumerate(regs):
        group = [r]
        for other in regs[:i] + regs[i + 1 :]:
            if all(agree(g, other) and agree(other, g) for g in group):
                group.append(other)
        groups.append(group)
    groups.sort(
        key=lambda group: (len(group), sum(g["inliers"] for g in group)), reverse=True
    )
    for group in groups:
        if len(group) <= len(regs) / 2 or np.ptp([g["time"] for g in group]) < 1.5:
            continue
        mx = min(g["max"] for g in group)
        pts = np.median([g["points"][: mx + 1] for g in group], axis=0)
        return {"points": pts.round(3).tolist(), "times": [g["time"] for g in group]}
