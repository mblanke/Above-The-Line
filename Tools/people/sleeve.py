"""Bends an arm in a wool sleeve and keeps the shape of the cloth at every angle: python sleeve.py <work file .npz> Prototype/game/people/sleeve.bin

Two bones cannot bend a sleeve: the cloth ends in a point or a hose. So a sleeve is hung on an arm here, as threads that hardly stretch, resist bending and may not pass through the arm or through
themselves, and the arm is folded slowly from straight to 150 degrees. The game draws the elbow from the shapes kept on the way (Prototype/game/sleeve.js, packed by pack() below).

Everything is in metres. The upper arm comes along x and ends at the joint, in the origin; the forearm bends towards y; z is the hinge. Sizes of the arm and the cut of the sleeve are judged by eye: UNSOURCED.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from numba import njit
from scipy.spatial import cKDTree

NS, NP = 97, 96  # threads round the arm, one every 3.75 mm along it; threads along it
BACK, FORE = -0.20, 0.16  # how far the piece reaches up and down from the joint
SHIFT = 0.010  # the middle of the sleeve lies this far on the inside of the bone
SIZE = 0.2  # places are kept in this measure
ANGLES = np.arange(0, 151, 10.0)
S = np.linspace(BACK, FORE, NS)
PHI = np.arange(NP) / NP * 2 * np.pi  # 0 on the inside of the arm, half a turn on the elbow


def step(a: float, b: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def width(s: np.ndarray) -> np.ndarray:
    return np.interp(s, [BACK, -0.10, 0.0, 0.06, FORE], [0.0595, 0.0575, 0.0535, 0.0540, 0.0500])


@njit(cache=True)
def _links(p, w, a, b, rest, soft, push):
    for i in range(len(a)):
        i0, i1 = a[i], b[i]
        s = w[i0] + w[i1]
        if s == 0:
            continue
        d0, d1, d2 = p[i1, 0] - p[i0, 0], p[i1, 1] - p[i0, 1], p[i1, 2] - p[i0, 2]
        n = np.sqrt(d0 * d0 + d1 * d1 + d2 * d2) + 1e-12
        c = n - rest[i]
        k = (soft[i] if c > 0 else soft[i] * push[i]) * c / n / s
        p[i0, 0] += w[i0] * k * d0
        p[i0, 1] += w[i0] * k * d1
        p[i0, 2] += w[i0] * k * d2
        p[i1, 0] -= w[i1] * k * d0
        p[i1, 1] -= w[i1] * k * d1
        p[i1, 2] -= w[i1] * k * d2


def cone(p: np.ndarray, a: np.ndarray, b: np.ndarray, ra: float, rb: float) -> np.ndarray:
    d = b - a
    t = np.clip((p - a) @ d / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)


def arm(p: np.ndarray, ang: float) -> np.ndarray:
    """How far each place is from the skin. The flesh of the two halves gives way where they press together."""
    c, s = np.cos(ang), np.sin(ang)
    d, i = np.array([c, s, 0]), np.array([-s, c, 0])
    up, mid, side = np.eye(3)
    e = 0.006 * (mid + i) / max(np.linalg.norm(mid + i), 0.3)
    g = float(step(np.radians(75), np.radians(145), np.array(ang)))  # how hard the two halves press together
    thin, off = 1 - 0.24 * g, 0.016 * g
    parts = [
        cone(p, up * -0.24 + mid * (0.012 - off), up * -0.06 + mid * (0.009 - off * 0.7), 0.046 * thin, 0.040 * thin),
        cone(p, up * -0.06 + mid * (0.009 - off * 0.7), e * (1 - g), 0.040 * thin, 0.034 * (1 - 0.1 * g)),
        cone(p, e * (1 - g), d * 0.06 + i * (0.008 - off * 0.7), 0.034 * (1 - 0.1 * g), 0.041 * thin),
        cone(p, d * 0.06 + i * (0.008 - off * 0.7), d * 0.20 + i * (0.010 - off), 0.041 * thin, 0.031 * thin),
        cone(p, -i * 0.016 - d * 0.004, -i * 0.014 + d * 0.10, 0.024, 0.025),  # the bone of the elbow, at the head of the forearm
        cone(p, side * 0.016 - 0.004 * i, side * -0.016 - 0.004 * i, 0.027, 0.027),  # and the knobs to either side of it
    ]
    if g > 0:  # the flesh that is pressed out to either side of the crook, or the cloth would sink into a hole there
        m = (d - up) / np.linalg.norm(d - up)
        for z in (-1, 1):
            parts.append(cone(p, m * 0.036 + side * 0.018 * z, m * 0.072 + side * 0.020 * z, 0.016 * g, 0.020 * g))
    k = 0.012
    out = parts[0]
    for q in parts[1:]:
        h = np.clip(0.5 + 0.5 * (out - q) / k, 0, 1)
        out = out * (1 - h) + q * h - k * h * (1 - h)
    return out


def turned(q: np.ndarray, a: np.ndarray) -> np.ndarray:
    c, s = np.cos(a), np.sin(a)
    return np.stack([q[..., 0] * c - q[..., 1] * s, q[..., 0] * s + q[..., 1] * c, q[..., 2]], -1)


def run(log: bool = True) -> np.ndarray:
    rng = np.random.default_rng(4)
    s, f = np.meshgrid(S, PHI, indexing="ij")
    r = width(s)
    p = np.stack([s, SHIFT + r * np.cos(f), r * np.sin(f)], -1).reshape(-1, 3)
    idx = np.arange(NS * NP).reshape(NS, NP)
    # a sleeve is cut in two pieces with room for the elbow: there the threads that run along it are longer than the arm is when straight, and on the inside shorter
    outer = np.clip(-np.cos(PHI), 0, 1) ** 0.8
    inner = np.clip(np.cos(PHI), 0, 1)
    near = np.exp(-((S[:, None] / 0.085) ** 2))
    links = []

    def add(a: np.ndarray, b: np.ndarray, soft: float, push: float, k: int = 0, part: float = 1.0) -> None:
        """k: over how many rows a link runs along the arm; part: how much of the cut it feels"""
        a, b = a.ravel(), b.ravel()
        far = np.linalg.norm(p[a] - p[b], axis=1)
        for_cut = [np.ones(len(a)), np.ones(len(a))]
        if k:
            # as the arm folds the sleeve rides up, and more cloth comes round the elbow than was there
            for i, (out, back) in enumerate(((0.12, 0.10), (0.46, 0.24))):
                room = 1 + (out * outer - back * inner)[None] * near
                for_cut[i] = 1 + part * (np.stack([room[q : NS - k + q] for q in range(k + 1)]).mean(0).ravel() - 1)
        links.append((a, b, far * for_cut[0], np.full(len(a), soft), np.full(len(a), push), far * for_cut[1]))

    ring = np.roll(idx, -1, 1)
    add(idx[:-1], idx[1:], 0.9, 0.55, 1)
    add(idx, ring, 0.9, 0.8)
    add(idx[:-1], ring[1:], 0.25, 0.2, 1, 0.5)
    add(ring[:-1], idx[1:], 0.25, 0.2, 1, 0.5)
    for k, soft in ((2, 0.14), (4, 0.10), (6, 0.05)):  # wool is stiff: links over several threads keep the folds few and round
        add(idx[:-k], idx[k:], soft, 1.0, k)
        add(idx, np.roll(idx, -k, 1), soft, 1.0)
    a, b, rest0, soft, push, rest1 = (np.concatenate([q[i] for q in links]) for i in range(6))
    o = rng.permutation(len(a))
    a, b, rest0, soft, push, rest1 = a[o].astype(np.int64), b[o].astype(np.int64), rest0[o], soft[o], push[o], rest1[o]
    # the ends go with the arm
    w = np.ones(NS * NP)
    w[idx[:4]] = 0
    w[idx[-4:]] = 0
    home = p.copy()
    fore = (s > 0).ravel()
    far = home + 0
    p = p + rng.normal(size=p.shape) * 0.0006 * w[:, None]
    vel = np.zeros_like(p)
    out = []
    own = 0.0052
    per = 14  # steps for each degree
    settle = 220
    ang = 0.0
    for goal in ANGLES:
        todo = round((goal - ang) * per)
        for n in range(todo + settle):
            if n < todo:
                ang += 1 / per
            t = np.radians(ang)
            rest = rest0 + (rest1 - rest0) * ang / 150
            old = p.copy()
            p = p + vel
            fix = w == 0
            p[fix] = np.where(fore[fix, None], turned(home[fix], np.full(fix.sum(), t)), home[fix])
            if n % 4 == 0:
                pr = cKDTree(p).query_pairs(own * 1.5, output_type="ndarray")
                if len(pr):
                    pr = pr[np.linalg.norm(far[pr[:, 0]] - far[pr[:, 1]], axis=1) > own * 2.4].astype(np.int64)
            for _ in range(5):
                _links(p, w, a, b, rest, soft, push)
                if len(pr):
                    d = np.linalg.norm(p[pr[:, 0]] - p[pr[:, 1]], axis=1) < own
                    if d.any():
                        z = np.ones(int(d.sum()))
                        _links(p, w, pr[d, 0].copy(), pr[d, 1].copy(), own * z, 0.5 * z, z)
            d = arm(p, t)
            hit = (d < 0.003) & (w > 0)
            if hit.any():
                q, h = p[hit], 1e-4
                g = np.stack([arm(q + h * e, t) - arm(q - h * e, t) for e in np.eye(3)], 1)
                g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
                m = (0.003 - d[hit])[:, None] * g
                p[hit] += np.clip(m, -0.004, 0.004)
                slide = p[hit] - old[hit]
                p[hit] -= 0.15 * (slide - (slide * g).sum(1, keepdims=True) * g)
            vel = np.clip((p - old) * 0.90, -0.004, 0.004)
        out.append(p.reshape(NS, NP, 3).copy())
        if log:
            e = np.linalg.norm(p[a] - p[b], axis=1) / rest
            print(int(goal), "still moving mm", round(float(np.abs(vel).max()) * 1000, 3), "stretch", np.percentile(e[soft > 0.8], [1, 50, 99]).round(3), flush=True)
    return np.array(out)


def bent(s: np.ndarray, ang: float) -> np.ndarray:
    """How far the cloth at s has turned with the elbow. Shapes are kept in axes that turn like this, so that the game can go from one angle to the next without the forearm growing shorter on the way."""
    return ang * step(-0.05, 0.05, s)


def ironed(p: np.ndarray, ang: float) -> np.ndarray:
    """The coats' own triangles are 6 mm wide, so a sharper lip than that tears into teeth on them. The tighter the arm is folded, the sharper the lips and the more they are rounded off here."""
    for _ in range(2 + round(8 * float(step(60, 130, np.array(ang))))):
        q = p.copy()
        q[1:-1] = p[1:-1] * 0.5 + (p[2:] + p[:-2]) * 0.125 + (np.roll(p, 1, 1) + np.roll(p, -1, 1))[1:-1] * 0.125
        p = q
    return p


def pack(shapes: np.ndarray, path: Path) -> None:
    """For each angle and thread: where it is, which way it faces and how open it lies to the sky."""
    import bpy  # noqa: F401  (mathutils only exists once this is loaded)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    idx = np.arange(NS * NP).reshape(NS, NP)
    ring = np.roll(idx, -1, 1)
    quads = np.stack([idx[:-1], ring[:-1], ring[1:], idx[1:]], -1).reshape(-1, 4)
    n = 40
    z = np.sqrt((np.arange(n) + 0.5) / n)
    f = np.arange(n) * 2.39996
    rays = np.stack([np.sqrt(1 - z * z) * np.cos(f), np.sqrt(1 - z * z) * np.sin(f), z], 1)
    place, face = [], []
    for ang, p in zip(np.radians(ANGLES), shapes):
        p = ironed(p, np.degrees(ang))
        ds = np.gradient(p, axis=0)
        df = (np.roll(p, -1, 1) - np.roll(p, 1, 1)) / 2
        nor = np.cross(df, ds)
        nor /= np.linalg.norm(nor, axis=-1, keepdims=True) + 1e-12
        if (nor[NS // 4, :] * (p[NS // 4] - p[NS // 4].mean(0))).sum() < 0:
            nor = -nor
        tree = BVHTree.FromPolygons(p.reshape(-1, 3).tolist(), quads.tolist())
        light = np.zeros(NS * NP)
        for i, (o, m) in enumerate(zip(p.reshape(-1, 3), nor.reshape(-1, 3))):
            u = np.cross(m, [0, 0, 1.0] if abs(m[2]) < 0.8 else [1.0, 0, 0])
            u /= np.linalg.norm(u)
            v = np.cross(m, u)
            start = Vector(o + m * 0.0015)
            for d in rays @ np.stack([u, v, m]):
                t = tree.ray_cast(start, Vector(d), 0.12)[3]
                light[i] += 1 if t is None else min(1, t / 0.12)
        light = light.reshape(NS, NP) / n
        light = np.minimum(1, (light + np.roll(light, 1, 1) + np.roll(light, -1, 1)) / 3 / 0.97)
        back = -bent(S, ang)[:, None]
        q = turned(p, back)
        q[..., 0] -= S[:, None] * 1.0
        place.append(np.concatenate([q / SIZE, light[..., None]], -1))
        face.append(turned(nor, back))
    a, b = np.array(place, "<f2"), np.array(face, "<f2")  # half floats, which go to the graphics card as they are
    b = np.concatenate([b, np.zeros((*b.shape[:-1], 1), "<f2")], -1)
    path.write_bytes(np.array([NP, NS, len(ANGLES), 0], "<u4").tobytes() + a.tobytes() + b.tobytes())
    print(path, path.stat().st_size, "bytes; furthest", float(np.abs(np.array(place)[..., :3]).max()) * SIZE)


if __name__ == "__main__":
    kept = Path(sys.argv[1])
    if not kept.exists():
        np.savez_compressed(kept, p=run())
    pack(np.load(kept)["p"], Path(sys.argv[2]))
