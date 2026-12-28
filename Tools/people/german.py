"""German badges of rank that a non-commissioned officer wears as an extra mesh over german_mechanic: braid (Tresse) on the edge of the collar and on the cuffs,
the large button on the collar, and for the Offizierstellvertreter braid round the shoulder straps. Names: galon_unteroffizier, galon_vizefeldwebel, galon_stellvertreter.

What is sourced and what is general knowledge is in docs/insignia.md.
"""

from __future__ import annotations

import numpy as np
import sew as S
from scipy.ndimage import map_coordinates

LACE = {"tresse": ("#b9a878", 0.55, 0.35, 0.6), "tressedge": ("#6f6446", 0.8, 0, 0.8), "knopf": ("#a3854a", 0.4, 1, 0)}
RANKS = {"unteroffizier": (False, False), "vizefeldwebel": (True, False), "stellvertreter": (True, True)}  # button, straps
WIDE = 0.0092


def strip(face: np.ndarray, a: np.ndarray, b: np.ndarray, lift: float, stuff: str) -> dict:
    """A band on a surface given as a grid of points. a, b: its two edges, as places in the grid (row, column)."""
    at = lambda q: np.stack([map_coordinates(face[..., k], q.T, order=1, mode="nearest") for k in range(3)], 1)
    t = np.linspace(0, 1, 5)[:, None, None]
    q = a[None] * (1 - t) + b[None] * t
    p = np.stack([at(r) for r in q], 1)
    du, dv = np.gradient(p, axis=0), np.gradient(p, axis=1)
    n = np.cross(du, dv)
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-12
    out = p - np.array([0, p[..., 1].mean(), 0.014])
    n *= np.where((n * out).sum(2, keepdims=True) < 0, -1, 1)
    high = lift * np.array([0.2, 1, 1, 1, 0.2])[None, :, None]
    p = p + n * high
    f = S.grid(p)
    if np.cross(p[1, 1] - p[0, 1], p[0, 2] - p[0, 1]) @ n[0, 1] < 0:
        f = [c[::-1] for c in f]
    return {**S.piece(stuff, p, f), "on": "body"}


def galon(w, name: str) -> None:
    button, straps = RANKS[name.split("_")[1]]
    collar = S.folded_collar(w.chest, "coat", None, fall=0.048, point=0.02, gap=0.012)[0]["p"].reshape(72, 26, 3)
    a, b = collar[:, :13], collar[:, 13:][:, ::-1]
    face = a if np.linalg.norm(a[10:60, 9, ::2], axis=1).mean() > np.linalg.norm(b[10:60, 9, ::2], axis=1).mean() else b
    face = face[:, 5:]  # from the fold down to the edge
    n, m = face.shape[:2]
    run = np.concatenate([np.zeros((n, 1)), np.linalg.norm(np.diff(face, axis=1), axis=2).cumsum(1)], 1)
    row = np.linspace(0, n - 1, 260)

    def deep(i: float, up: float) -> float:  # the column that lies `up` metres above the edge
        r = np.array([np.interp(i, np.arange(n), run[:, j]) for j in range(m)])
        return float(np.interp(r[-1] - up, r, np.arange(m)))

    for wide, lift, stuff, off in ((WIDE + 0.0016, 0.0009, "tressedge", 0.0002), (WIDE, 0.0014, "tresse", 0.001)):
        w.add(strip(face, np.array([[i, deep(i, off)] for i in row]), np.array([[i, deep(i, off + wide)] for i in row]), lift, stuff))
        # up the two ends at the throat
        long = np.linalg.norm(np.diff(face[:, m // 2], axis=0), axis=1).cumsum()
        k0, k1 = np.interp([off, off + wide], np.r_[0, long], np.arange(n))
        for s in (0, 1):
            col = np.linspace(0.6, m - 1.1, 24)
            e = [np.array([[(n - 1 - k) if s else k, c] for c in col]) for k in (k0, k1)]
            w.add(strip(face, e[0], e[1], lift + 0.0002, stuff))
    if button:
        for s in (0, 1):
            i = np.interp(0.036, np.r_[0, long], np.arange(n))
            i = n - 1 - i if s else i
            c = deep(i, 0.0235)
            p = np.array([map_coordinates(face[..., k], [[i], [c]], order=1)[0] for k in range(3)])
            e = np.array([map_coordinates(face[..., k], [[i + 0.5, i - 0.5, i, i], [c, c, c + 0.5, c - 0.5]], order=1) for k in range(3)]).T
            d = np.cross(e[0] - e[1], e[2] - e[3])
            d /= np.linalg.norm(d)
            d *= np.sign(d @ (p - [0, p[1], 0.014]))
            u = np.cross([0, 1.0, 0], d)
            u /= np.linalg.norm(u)
            q = S.lathe("knopf", [(0, 0.0042), (0.006, 0.0038), (0.0105, 0.0024), (0.0122, 0.0022), (0.0128, 0.0012), (0.0128, -0.001)], 32)
            q["p"] = q["p"][:, [0]] * u + q["p"][:, [1]] * d + q["p"][:, [2]] * np.cross(u, d) + p
            w.add({**q, "on": "body"})
    lie = S.cuffs(w.arm, "coat", w.wrist, up=0.115, lift=0.004)
    on = S.Cloth(np.concatenate([q["p"] for q in lie]), [[i + k for i in f] for q, k in zip(lie, np.cumsum([0] + [len(q["p"]) for q in lie])) for f in q["f"]])
    for s in (".L", ".R"):
        at, d = w.wrist(s)
        e = np.cross(d, [0, 0, 1.0])
        e /= np.linalg.norm(e)
        g = np.cross(d, e)
        for wide, lift, stuff in ((WIDE + 0.0016, 0.0009, "tressedge"), (WIDE, 0.0014, "tresse")):

            def ring(u: float, v: float, wide: float = wide, e: np.ndarray = e, g: np.ndarray = g, at: np.ndarray = at, d: np.ndarray = d) -> tuple[np.ndarray, np.ndarray]:
                r = np.sin(u * np.pi) * e + np.cos(u * np.pi) * g
                return at + d * (0.076 + v * wide / 2) + r * 0.085, -r

            w.add({**S.sheet(on, stuff, ring, lift, 64, 3, True, 0), "on": "arm"})
    if straps:
        lay = []
        for s in (-1, 1):

            def strap(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
                r = 1 - 0.6 * max(0, -u - 0.75) / 0.25
                return [s * (0.135 + u * 0.045), 1.7, 0.015 - s * v * 0.02 * r], [0, -1, 0]

            lay.append(S.sheet(w.all, "coat", strap, 0.0042, 14, 8, stiff=16))
        for s, q in zip((-1, 1), lay):
            on = S.Cloth(q["p"], q["f"])
            for wide, lift, stuff in ((0.0076, 0.0009, "tressedge"), (0.0062, 0.0014, "tresse")):

                def edge(u: float, v: float, s: int = s, wide: float = wide) -> tuple[list[float], list[float]]:
                    # from the shoulder seam along one side, round the end at the button, and back
                    k, h = u * 1.42, 0.0158 + v * wide / 2
                    if abs(k) > 0.42:
                        return [s * (0.1035 + 0.073 * (abs(k) - 0.42)), 1.7, 0.015 + np.sign(k) * h], [0, -1, 0]
                    b = k / 0.42 * np.pi / 2
                    return [s * (0.1035 - 0.62 * h * np.cos(b)), 1.7, 0.015 + h * np.sin(b)], [0, -1, 0]

                w.add({**S.sheet(on, stuff, edge, lift, 80, 3, False, 0), "on": "body"})
