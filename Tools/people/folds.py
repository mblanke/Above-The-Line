"""What wearing does to cloth and leather: a pressed uniform (tailor.py) with a little unevenness, a soft crease above the cuff and the knee, and boots broken at the ankle.

The hung cloth is made finer here: its threads lie 11 mm apart. Every size below is in metres and judged by eye. More folds than this spoil the uniform.
"""

from __future__ import annotations

import numpy as np
import tailor


def refine(g: dict, keys: tuple = ("p", "w", "sleeve")) -> dict:
    """Every triangle into four."""
    f = [[q[0], q[i], q[i + 1]] for q in g["f"] for i in range(1, len(q) - 1)]
    t = np.array(f, int)
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    u, i = np.unique(e, axis=0, return_inverse=True)
    n, m = len(g["p"]), len(t)
    a, b, c = (i.reshape(-1)[k * m : (k + 1) * m] + n for k in range(3))
    out = {k: g[k] for k in g}
    for k in keys:
        if k in g:
            out[k] = np.concatenate([g[k], g[k][u].mean(1)])
    out["f"] = np.concatenate([np.stack(q, 1) for q in ((t[:, 0], a, c), (a, t[:, 1], b), (c, b, t[:, 2]), (a, b, c))]).tolist()
    return out


def normal(p: np.ndarray, f: list) -> np.ndarray:
    t = np.array([[q[0], q[i], q[i + 1]] for q in f for i in range(1, len(q) - 1)], int)
    n = np.zeros_like(p)
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-15)


def drift(p: np.ndarray, size: float, seed: int) -> np.ndarray:
    """A smooth, irregular field from about -1 to 1; size: from one hill to the next."""
    r = np.random.default_rng(seed)
    out = np.zeros(len(p))
    for _ in range(9):
        d = r.normal(size=3)
        out += np.sin(p @ (d / np.linalg.norm(d)) * 2 * np.pi / size * r.uniform(0.6, 1.5) + r.uniform(0, 6.3))
    return out / 2.6


def pleat(x: np.ndarray) -> np.ndarray:
    """Round tops and narrow valleys, one to each whole number."""
    return np.sqrt(np.abs(np.sin(np.pi * x)) + 0.07) - 0.76


def bell(x: np.ndarray, wide: float) -> np.ndarray:
    return np.exp(-((x / wide) ** 2))


def coat(g: dict, joint: callable, seed: int = 1) -> dict:
    """A pressed coat: broad, shallow unevenness, and a few soft creases where the sleeve meets the shoulder and above the cuff. The elbow has its own cloth (sleeve.py). joint(name) gives where a joint of the standing man is."""
    g = refine(tailor.coat(g, normal))
    p = g["p"].astype(float)
    n = normal(p, g["f"])
    h = 0.0009 * drift(p, 0.17, seed) + 0.00025 * drift(p, 0.06, seed + 1)
    on = np.clip((g["sleeve"] - 0.4) / 0.3, 0, 1)
    for s, k in ((".L", 1), (".R", -1)):
        e, w = joint("lowerarm01" + s), joint("wrist" + s)
        along = (p - e) @ (w - e) / np.linalg.norm(w - e)
        turn = np.arctan2(p[:, 0] * k - e[0] * k, p[:, 2] - e[2])
        h += on * (p[:, 0] * k > 0) * 0.0016 * bell(along - np.linalg.norm(w - e) + 0.15, 0.03) * np.cos(along / 0.034 * 2 * np.pi - 1.2 * np.sin(turn) + drift(p, 0.09, seed + 2 + k))
    g["p"] = p + n * (h * np.clip((1.475 - p[:, 1]) / 0.03, 0, 1) * np.clip((p[:, 1] - tailor.HEM) / 0.03, 0.3, 1))[:, None]
    return g


def breeches(g: dict, joint: callable, seed: int = 11) -> dict:
    """Broad and even; a little fullness breaks just above the knee."""
    g = refine(tailor.breeches(g, normal), ("p", "w"))
    p = g["p"].astype(float)
    n = normal(p, g["f"])
    y = p[:, 1]
    knee = joint("lowerleg01.L")
    turn = np.arctan2(np.abs(p[:, 0]) - knee[0], p[:, 2])
    h = 0.0014 * drift(p, 0.16, seed + 1) + 0.0003 * drift(p, 0.06, seed + 2)
    h += 0.0006 * bell(y - knee[1] - 0.075, 0.04) * np.cos(y / 0.042 * 2 * np.pi + 0.8 * np.cos(turn) + drift(p, 0.12, seed))
    g["p"] = p + n * (h * np.clip((y - 0.40) / 0.03, 0, 1))[:, None]
    return g


def boots(g: dict, joint: callable, seed: int = 21) -> dict:
    """Leather breaks where the foot bends: at the ankle and across the toes. Goes for the high boot; an ankle boot keeps the lower part of it."""
    p = g["p"].astype(float).copy()
    n = normal(p, g["f"])
    y, z = p[:, 1], p[:, 2]
    ankle = joint("foot.L")
    front = np.clip(0.55 + (z - ankle[2]) / 0.09, 0.25, 1)
    far = drift(p, 0.05, seed)
    h = 0.0044 * bell(y - ankle[1] - 0.045, 0.045) * front * pleat((y + 0.25 * (z - ankle[2])) / 0.021 + 0.5 * far)
    h += 0.0012 * bell(y - 0.30, 0.09) * drift(p, 0.07, seed + 1)
    h += 0.0011 * bell(z - 0.085, 0.014) * (y > 0.035) * pleat(z / 0.009 + 0.3 * far)
    return {**{k: g[k] for k in g}, "p": p + n * h[:, None]}
