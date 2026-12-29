"""What wearing does to cloth and leather: folds at the elbow, above the cuff, out from the armpit, over the belt and at the ankle.

The hung cloth is smooth: its threads lie 11 mm apart. It is made finer here, then creased. Every size below is in metres and judged by eye.
"""

from __future__ import annotations

import numpy as np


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
    """joint(name) gives where a joint of the standing man is."""
    g = refine(g)
    p = g["p"].astype(float)
    n = normal(p, g["f"])
    h = 0.0009 * drift(p, 0.075, seed) + 0.0004 * drift(p, 0.034, seed + 1)
    on = np.clip((g["sleeve"] - 0.4) / 0.3, 0, 1)
    for s, k in ((".L", 1), (".R", -1)):
        a, e, w = joint("upperarm01" + s), joint("lowerarm01" + s), joint("wrist" + s)
        mine = on * (p[:, 0] * k > 0)
        up, low = np.linalg.norm(e - a), np.linalg.norm(w - e)
        d = (w - a) / np.linalg.norm(w - a)
        along = (p - e) @ d
        mid = np.where((along < 0)[:, None], a + (e - a) * np.clip(1 + along / up, 0, 1)[:, None], e + (w - e) * np.clip(along / low, 0, 1)[:, None])
        q = p - mid
        turn = np.arctan2(q[:, 0] * k, q[:, 2])  # 0 in front, a quarter turn on the outside
        inside = 0.5 + 0.5 * np.cos(turn + 0.5)
        far = drift(p, 0.06, seed + 2 + k)
        h += mine * 0.0062 * bell(along + 0.004, 0.052) * (0.25 + 0.75 * inside) * pleat(along / 0.027 + 0.55 * np.cos(turn) + 0.35 * far)
        h += mine * 0.0046 * bell(along - low + 0.145, 0.034) * pleat(along / 0.024 - 0.5 * np.sin(turn) + 0.4 * far)
        h += mine * 0.0034 * bell(along + up * 0.55, 0.075) * pleat(turn / 2.1 + along / 0.11 + 0.5 * far)
        # from the armpit across the chest and the back
        pit = a + np.array([-k * 0.022, -0.075, 0])
        q = p - pit
        r = np.hypot(q[:, 0], q[:, 1])
        fan = np.arctan2(-q[:, 1], -q[:, 0] * k)
        h += (1 - on) * (p[:, 0] * k > 0) * 0.0034 * bell(r - 0.05, 0.062) * np.clip(r / 0.03, 0, 1) * pleat(fan / 0.34 + 0.35 * far)
    y = p[:, 1]
    round_ = np.arctan2(p[:, 0], p[:, 2]) * 0.14
    body = (1 - on) * (0.35 + 0.65 * np.clip((np.abs(p[:, 0]) - 0.02) / 0.03, 0, 1))
    far = drift(p, 0.10, seed + 7)
    h += body * 0.0036 * bell(y - 1.105, 0.042) * pleat(round_ / 0.036 + 0.6 * far + (y - 1.1) * 4)
    h += body * 0.0020 * bell(y - 1.17, 0.05) * pleat(y / 0.045 + 0.8 * far + 0.6 * np.cos(round_ * 20))
    h += body * 0.0022 * np.clip((1.01 - y) / 0.04, 0, 1) * pleat(round_ / 0.062 + 0.5 * far)
    collar = np.clip((1.475 - y) / 0.03, 0, 1)
    # under the arm the cloth stays smooth: what is creased there would tear when he lifts it
    for s, k in ((".L", 1), (".R", -1)):
        q = p - (joint("upperarm01" + s) + np.array([-k * 0.02, -0.075, 0]))
        collar = collar * (1 - 0.9 * np.exp(-((np.linalg.norm(q * [1, 1, 0.8], axis=1) / 0.05) ** 2)))
    g["p"] = p + n * (h * collar)[:, None]
    return g


def breeches(g: dict, joint: callable, seed: int = 11) -> dict:
    g = refine(g, ("p", "w"))
    p = g["p"].astype(float)
    n = normal(p, g["f"])
    y = p[:, 1]
    far = drift(p, 0.08, seed)
    knee = joint("lowerleg01.L")
    turn = np.arctan2(np.abs(p[:, 0]) - knee[0], p[:, 2])
    h = 0.0012 * drift(p, 0.09, seed + 1) + 0.0004 * drift(p, 0.035, seed + 2)
    h += 0.0040 * bell(y - knee[1] - 0.045, 0.045) * pleat(turn / 0.55 + 0.5 * far)
    h += 0.0032 * bell(y - knee[1] - 0.10, 0.05) * pleat(y / 0.034 + 0.7 * far + 0.5 * np.cos(turn))
    fork = np.hypot(np.abs(p[:, 0]) - 0.03, y - 0.80)
    h += 0.0036 * bell(fork - 0.05, 0.06) * pleat(np.arctan2(y - 0.80, np.abs(p[:, 0]) - 0.03) / 0.42 + 0.4 * far)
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
