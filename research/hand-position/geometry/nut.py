"""Identify an absolute nut using fret spacing, material contrast and ridge width."""

import cv2 as cv
import numpy as np


def fret_lattice(wires):
    centers = wires.mean(axis=1).astype(float)
    _, _, vt = np.linalg.svd(centers - centers.mean(axis=0), full_matrices=False)
    u = vt[0]
    n = np.array([-u[1], u[0]])
    v = wires[:, 1] - wires[:, 0]
    v = v / np.linalg.norm(v, axis=1)[:, None]
    lateral = (centers - centers.mean(axis=0)) @ n
    corrected = centers - v * (lateral / (v @ n))[:, None]
    x = corrected @ u
    ix = np.argsort(x)
    x = x[ix]
    wires = wires[ix]
    # Orient from larger spacings toward the bridge.
    third = max(3, len(x) // 3)
    if np.median(np.diff(x[:third])) < np.median(np.diff(x[-third:])):
        x = (-x)[::-1]
        u = -u
        wires = wires[::-1]
    best = None
    n = np.arange(30)
    for start in range(min(4, len(x))):
        for j in range(start + 1, min(start + 5, len(x))):
            for multiple in (1, 2):
                for q in np.arange(0.920, 0.982, 0.002):
                    d = (x[j] - x[start]) / (sum(q**s for s in range(multiple)))
                    if d < 9 or d > 120:
                        continue
                    pred = x[start] + d * (1 - q**n) / (1 - q)
                    idx = np.abs(pred[:, None] - x[None, :]).argmin(axis=1)
                    error = np.abs(pred - x[idx])
                    matched = (error < np.maximum(1.7, 0.12 * d * q**n)) & (
                        pred <= x[-1] + 2
                    )
                    quality = np.sum(
                        np.where(
                            matched,
                            1 - 0.15 * error / np.maximum(1, d * q**n * 0.12),
                            0,
                        )
                    )
                    if best is None or quality > best[0]:
                        best = (
                            quality,
                            wires[idx[matched]],
                            n[matched],
                            u,
                            float(pred[0] - d / q),
                            q,
                            d,
                        )
    if best is None or len(best[1]) < 7:
        return None
    return best


def ridge_width(im, center, v, u, span):
    offsets = np.arange(-6, 6.01, 0.25)
    pts = (
        center
        + offsets[:, None, None] * u
        + np.linspace(-0.28, 0.28, 21)[None, :, None] * span * v
    )
    px = cv.remap(
        im, pts[:, :, 0].astype("f"), pts[:, :, 1].astype("f"), cv.INTER_LINEAR
    ).min(2)
    z = np.quantile(px, 0.20, axis=1)
    peak = np.argmax(z)
    if z[peak] - z.min() < 32:
        return 0
    above = z > np.min(z) + (z[peak] - np.min(z)) * 0.50
    indices = np.flatnonzero(above)
    groups = np.split(indices, np.flatnonzero(np.diff(indices) > 1) + 1)
    return next((len(g) * 0.25 for g in groups if peak in g), 0)


def nut_candidate(im, wires, indices, u, target):
    # Test the first wire and the immediately preceding one against an independent
    # material change between the headstock and the fretboard. Geometry alone
    # cannot tell whether the first recovered wire is the nut.
    a, b = wires[0].astype(float)
    middle = (a + b) / 2
    v = (b - a) / np.linalg.norm(b - a)
    width = np.percentile(np.linalg.norm(wires[:, 1] - wires[:, 0], axis=1), 70)
    d = middle @ u - target
    if np.linalg.norm(b - a) < width * 0.66:
        return None
    for back in (0, 1, 2):
        center = middle - d * back * u
        offsets = np.linspace(-0.65 * d, 0.65 * d, max(31, round(2.6 * d)))
        lateral = np.linspace(-0.32 * width, 0.32 * width, 23)
        coords = center + offsets[:, None, None] * u + lateral[None, :, None] * v
        if np.any(
            (coords[:, :, 0] < 0)
            | (coords[:, :, 0] >= im.shape[1] - 1)
            | (coords[:, :, 1] < 0)
            | (coords[:, :, 1] >= im.shape[0] - 1)
        ):
            continue
        px = cv.remap(
            im,
            coords[:, :, 0].astype("f"),
            coords[:, :, 1].astype("f"),
            cv.INTER_LINEAR,
        ).astype(float)
        pale = px.min(axis=2)
        lum = px.mean(axis=2)
        region = np.abs(offsets) < 0.14 * d
        score = np.quantile(pale, 0.2, axis=1)
        k = np.flatnonzero(region)[np.argmax(score[region])]
        inward = np.median(lum[(offsets > 0.20 * d) & (offsets < 0.55 * d)])
        outward = np.median(lum[(offsets < -0.20 * d) & (offsets > -0.55 * d)])
        if (
            score[k] > 155
            and score[k] > max(inward, outward) + 42
            and abs(inward - outward) > 24
        ):
            tip = center + offsets[k] * u
            typical = []
            for c, e in wires[1:9]:
                length = np.linalg.norm(e - c)
                width_i = ridge_width(im, (c + e) / 2, (e - c) / length, u, length)
                if width_i:
                    typical.append(width_i)
            if len(typical) >= 3 and ridge_width(
                im, tip, v, u, width
            ) > 1.45 * np.median(typical):
                return dict(center=tip.tolist(), firstWireNumber=back)
    return None
