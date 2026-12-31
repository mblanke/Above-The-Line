"""Presses the hung cloth: a tailored coat lies smooth over the chest, close at the belt, and its skirt falls in one even bell; breeches swell and narrow without a pleat.

The simulation (cloth.py) leaves slack that shows as bunches over the belt, waves in the skirt and gathers in the breeches. Here every part is measured round its own axis, and only the broad shape is kept.
"""

from __future__ import annotations

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix, csr_matrix

PIT = np.array([0.16, 1.25, 0.012])  # where the sleeve meets the side, on his left
BELT, HEM, MID = 1.05, 0.775, 0.012  # heights of belt and hem; how far the middle of the waist lies in front of the spine


def step(a: float, b: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def links(f: list, n: int) -> tuple[csr_matrix, np.ndarray]:
    """Mean of the neighbours of each corner; on an open edge only of those along the edge. Also which corners lie on an edge."""
    e = np.sort(np.array([(a, b) for q in f for a, b in zip(q, list(q[1:]) + [q[0]])], int), 1)
    u, many = np.unique(e, axis=0, return_counts=True)
    rim = np.zeros(n, bool)
    rim[u[many == 1]] = True
    side = many == 1
    keep = lambda a: ~rim[a] | side  # a corner on the edge listens to the edge alone
    a, b = np.concatenate([u[:, 0][keep(u[:, 0])], u[:, 1][keep(u[:, 1])]]), np.concatenate([u[:, 1][keep(u[:, 0])], u[:, 0][keep(u[:, 1])]])
    m = coo_matrix((np.ones(len(a)), (a, b)), (n, n)).tocsr()
    k = np.asarray(m.sum(1)).ravel()
    m = m + coo_matrix((np.where(k == 0, 1.0, 0.0), (np.arange(n), np.arange(n))), (n, n)).tocsr()
    return (coo_matrix((1 / np.maximum(k, 1), (np.arange(n), np.arange(n))), (n, n)).tocsr() @ m).tocsr(), rim


def spread(m: csr_matrix, v: np.ndarray, times: int) -> np.ndarray:
    for _ in range(times):
        v = 0.4 * v + 0.6 * (m @ v)
    return v


def iron(p: np.ndarray, f: list, m: csr_matrix, on: np.ndarray, times: int, normal: callable) -> np.ndarray:
    """Takes out what is narrower than about a hand and keeps the girth. on: how much, for each corner."""
    q = spread(m, p, times)
    n = normal(q, f)
    far = spread(m, ((p - q) * n).sum(1), times)
    return p + (q + n * far[:, None] - p) * on[:, None]


def girth(a: np.ndarray, r: np.ndarray, waves: int) -> np.ndarray:
    """The broad shape of one ring of cloth: r(angle) in a few waves, fitted evenly whatever the corners' places."""
    base = lambda a: np.stack([np.ones_like(a)] + [g(k * a) for k in range(1, waves + 1) for g in (np.cos, np.sin)], 1)
    bins = np.floor((a + np.pi) / (2 * np.pi) * 36).astype(int) % 36
    w = 1 / np.bincount(bins, minlength=36).clip(1)[bins]
    x = base(a) * w[:, None] ** 0.5
    return np.linalg.solve(x.T @ x + 1e-6 * np.eye(x.shape[1]), x.T @ (r * w**0.5))


def value(c: np.ndarray, a: np.ndarray) -> np.ndarray:
    """c: for each corner its own row of waves."""
    out = c[:, 0].copy()
    for k in range(1, (c.shape[1] - 1) // 2 + 1):
        out += c[:, 2 * k - 1] * np.cos(k * a) + c[:, 2 * k] * np.sin(k * a)
    return out


def coat(g: dict, normal: callable) -> dict:
    p, f, sleeve = g["p"].astype(float), [list(q) for q in g["f"]], g["sleeve"]
    m, rim = links(f, len(p))
    trunk = 1 - step(0.15, 0.6, sleeve)
    q = iron(p, f, m, 1 - step(1.42, 1.47, p[:, 1]), 60, normal)
    # in the armpit cloth meets cloth: pressed as hard as the rest, a web would grow there from the sleeve to the side
    less = iron(p, f, m, np.ones(len(p)), 8, normal)
    pit = np.exp(-(np.linalg.norm((np.abs(p) - PIT) / [0.05, 0.085, 0.09], axis=1) ** 2))[:, None]
    q = q * (1 - pit) + less * pit
    # the rings of the trunk
    body = trunk > 0.95
    a, r = np.arctan2(p[:, 0], p[:, 2] - MID), np.hypot(p[:, 0], p[:, 2] - MID)
    at = [HEM + 0.012, 0.87, 0.96, BELT, 1.20, 1.25, 1.30]
    rows = []
    for y in at:
        i = body & (np.abs(p[:, 1] - y) < 0.014)
        rows.append(girth(a[i], r[i], 5))
    rows = np.array(rows)
    half = rows.copy()  # left and right alike: the simulation is not
    half[:, 2::2] = 0
    half[:3, 5:] = 0  # the skirt hangs free of what is under it
    half[0] = half[1]
    half[0, 0] += 0.012
    ring = PchipInterpolator(at, half)
    y, qa = q[:, 1], np.arctan2(q[:, 0], q[:, 2] - MID)
    want = value(ring(np.clip(y, at[0], at[-1])), qa)
    want *= 1 - 0.028 * np.exp(-(((y - 1.125) / 0.05) ** 2)) * np.sin(qa) ** 2  # taken in at the sides above the belt, clear of the elbow beside it
    now = np.hypot(q[:, 0], q[:, 2] - MID)
    k = trunk * (1 - step(1.20, 1.29, y))
    s = (want / now - 1) * k + 1
    q[:, 0] *= s
    q[:, 2] = MID + (q[:, 2] - MID) * s
    # one straight hem
    low = rim & (y < 0.9) & (sleeve < 0.4)  # a sleeve ends as low as that too
    o = np.argsort(qa[low])
    edge = np.interp(qa, qa[low][o], y[low][o], period=2 * np.pi)
    q[:, 1] += (HEM - edge) * (1 - step(HEM, 0.93, y)) * trunk
    q[low, 1] = HEM
    return {**g, "p": q, "f": f}


def breeches(g: dict, normal: callable) -> dict:
    p, f = g["p"].astype(float), [list(q) for q in g["f"]]
    m, _ = links(f, len(p))
    q = iron(p, f, m, np.ones(len(p)), 50, normal)
    at = np.array([0.42, 0.46, 0.49, 0.53, 0.58, 0.63, 0.68, 0.73, 0.775])
    for k in (1, -1):
        mine = q[:, 0] * k > 0
        rows, mids = [], []
        for y in at:
            i = (p[:, 0] * k > 0) & (np.abs(p[:, 1] - y) < 0.012)
            c = (p[i][:, [0, 2]].max(0) + p[i][:, [0, 2]].min(0)) / 2
            d = p[i][:, [0, 2]] - c
            rows.append(girth(np.arctan2(d[:, 0], d[:, 1]), np.hypot(*d.T), 3))
            mids.append(c)
        y = np.clip(q[:, 1], at[0], at[-1])
        c = PchipInterpolator(at, np.array(mids))(y)
        d = q[:, [0, 2]] - c
        want = value(PchipInterpolator(at, np.array(rows))(y), np.arctan2(d[:, 0], d[:, 1]))
        turn = np.arctan2(d[:, 0] * k, d[:, 1])  # a quarter turn on the outside of the thigh: there riding breeches stand out
        want += 0.021 * np.exp(-(((y - 0.675) / 0.062) ** 2)) * np.clip(np.sin(turn + 0.25), 0, 1) ** 2
        want *= 1 - 0.19 * np.exp(-(((y - 0.525) / 0.07) ** 2))  # and close at the knee, where the simulated cloth had slid down into a bag
        t = mine * (1 - step(0.735, 0.785, q[:, 1]))
        q[:, [0, 2]] = q[:, [0, 2]] + d * ((want / np.hypot(*d.T) - 1) * t)[:, None]
    return {**g, "p": q, "f": f}
