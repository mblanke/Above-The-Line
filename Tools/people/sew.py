"""Everything sewn, buttoned or strapped on: collars, fronts, pockets, straps, belts, caps. Each piece follows the cloth under it."""

from __future__ import annotations

import bpy  # noqa: F401  (brings mathutils)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter1d, grey_opening

EDGE = [(-1.0, -0.35), (-1.0, 0.5), (-0.985, 0.87), (-0.955, 1.0)]


def rows(n: int) -> list[tuple[float, float]]:
    return EDGE + [(-0.955 + 1.91 * (i + 1) / (n + 1), 1.0) for i in range(n)] + [(-a, b) for a, b in reversed(EDGE)]


class Cloth:
    """A surface that can be asked where a line meets it."""

    def __init__(self, p: np.ndarray, f: list):
        self.p, self.f = p, f
        self.t = BVHTree.FromPolygons([tuple(q) for q in p], [tuple(q) for q in f])

    def hit(self, o: np.ndarray, d: np.ndarray, far: float = 1.0) -> tuple[np.ndarray, np.ndarray] | None:
        at, n, _, _ = self.t.ray_cast(Vector(o), Vector(d), far)
        if at is None:
            return None
        n = np.array(n)
        return np.array(at), n if n @ d < 0 else -n

    def near(self, p: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        at, n, _, _ = self.t.find_nearest(Vector(p))
        return np.array(at), np.array(n)


def grid(p: np.ndarray, loop: bool = False) -> list[list[int]]:
    nu, nv = p.shape[:2]
    out = []
    for i in range(nu if loop else nu - 1):
        for j in range(nv - 1):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j
            out.append([a, b, b + 1, a + 1])
    return out


def piece(material: str, p: np.ndarray, f: list, uv: np.ndarray | None = None) -> dict:
    p = np.asarray(p, float).reshape(-1, 3)
    return {"m": material, "p": p, "f": f, "uv": np.zeros((len(p), 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2)}


def soften(h: np.ndarray, times: int, loop: bool = False) -> np.ndarray:
    """Evens the depth of a sheet, so that it bridges small creases as stiff cloth does."""
    for _ in range(times):
        q = h.copy()
        q[1:-1] += h[:-2] + h[2:]
        n = np.full(h.shape, 1.0)
        n[1:-1] += 2
        if loop:
            q[0] += h[-1] + h[1]
            q[-1] += h[-2] + h[0]
            n[0] += 2
            n[-1] += 2
        r = q / n
        q = r.copy()
        q[:, 1:-1] += r[:, :-2] + r[:, 2:]
        n = np.full(h.shape, 1.0)
        n[:, 1:-1] += 2
        h = q / n
    return h


def sheet(on: Cloth, material: str, where, lift: float, nu: int = 12, nv: int = 12, loop: bool = False, stiff: int = 6, taut: int = 0) -> dict:
    """taut: a fold narrower than this many places is spanned, not followed. where(u, v), each from -1 to 1, gives a point outside the cloth and the direction to come in from."""
    us = [(i / nu * 2 - 1, 1.0) for i in range(nu)] if loop else rows(nu)
    vs = rows(nv)
    o = np.zeros((len(us), len(vs), 3))
    d = np.zeros_like(o)
    t = np.zeros(o.shape[:2])
    up = np.zeros_like(t)
    for i, (u, a) in enumerate(us):
        for j, (v, b) in enumerate(vs):
            o[i, j], q = where(u, v)
            d[i, j] = np.asarray(q, float) / np.linalg.norm(q)
            h = on.hit(o[i, j], d[i, j])
            t[i, j] = np.linalg.norm(h[0] - o[i, j]) if h else np.nan
            up[i, j] = lift * min(a, b)
    bad = np.isnan(t)
    while bad.any():  # over an opening: carry on from the nearest cloth
        q = np.pad(t, 1, constant_values=np.nan)
        near = np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
        ok = bad & ~np.isnan(near).all(0)
        if not ok.any():
            raise ValueError(f"{material}: nothing under it")
        t[ok] = np.nanmean(near[:, ok], 0)
        bad = np.isnan(t)
    if taut:
        t = np.minimum(t, grey_opening(t, taut, mode="nearest"))
    s = np.minimum(soften(t, stiff, loop), t + 0.0005)
    p = o + d * (s - up)[..., None]
    uv = np.stack(np.meshgrid([u * 0.5 + 0.5 for u, _ in us], [v * 0.5 + 0.5 for v, _ in vs], indexing="ij"), -1)
    f = grid(p, loop)
    side = np.cross(p[1:, :-1] - p[:-1, :-1], p[:-1, 1:] - p[:-1, :-1])
    if (side * d[:-1, :-1]).sum() > 0:
        f = [q[::-1] for q in f]
    return piece(material, p, f, uv)


def flat(on: Cloth, material: str, x: float, y: float, w: float, h: float, lift: float = 0.0035, turn: float = 0, shape=None, n: int = 12, stiff: int = 6, back: bool = False, taut: int = 0) -> dict:
    """A piece laid on the front. shape(u, v) moves the outline: it returns offsets in metres."""
    c, s = np.cos(turn), np.sin(turn)
    k = -1 if back else 1

    def where(u: float, v: float) -> tuple[list[float], list[float]]:
        a, b = u * w / 2, v * h / 2
        if shape:
            q = shape(u, v)
            a, b = a + q[0], b + q[1]
        return [x + a * c - b * s, y + a * s + b * c, 0.4 * k], [0, 0, -k]

    return sheet(on, material, where, lift, n, n, stiff=stiff, taut=taut)


def band(on: Cloth, material: str, y: float, h: float, lift: float, tilt: float = 0.0, stiff: int = 10) -> dict:
    """A belt."""

    def where(u: float, v: float) -> tuple[list[float], list[float]]:
        a = u * np.pi
        return [np.sin(a) * 0.4, y + v * h / 2 + tilt * np.cos(a), np.cos(a) * 0.4], [-np.sin(a), 0, -np.cos(a)]

    return sheet(on, material, where, lift, 110, 3, True, stiff)


def lathe(material: str, prof: list, n: int = 40, rx: float = 1, rz: float = 1, at: tuple = (0, 0, 0), bend=None) -> dict:
    p = np.zeros((n, len(prof), 3))
    for i in range(n):
        a = i / n * 2 * np.pi
        for j, (r, y) in enumerate(prof):
            p[i, j] = [np.sin(a) * r * rx, y, np.cos(a) * r * rz]
            if bend:
                p[i, j] += bend(a, j / (len(prof) - 1), p[i, j])
    p += np.array(at)
    uv = np.stack(np.meshgrid(np.arange(n) / n, np.linspace(0, 1, len(prof)), indexing="ij"), -1)
    return piece(material, p, grid(p, True), uv)


def tube(material: str, path: np.ndarray, r: float, n: int = 8, loop: bool = False) -> dict:
    path = np.asarray(path, float)
    d = np.roll(path, -1, 0) - np.roll(path, 1, 0)
    if not loop:
        d[0], d[-1] = path[1] - path[0], path[-1] - path[-2]
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
    e = np.array([0.0, 1, 0]) if abs(d[0][1]) < 0.9 else np.array([1.0, 0, 0])
    p = np.zeros((len(path), n + 1, 3))
    for i, q in enumerate(path):
        e = e - (e @ d[i]) * d[i]
        e /= np.linalg.norm(e)
        g = np.cross(d[i], e)
        for j in range(n + 1):
            a = -j / n * 2 * np.pi
            p[i, j] = q + r * (np.cos(a) * e + np.sin(a) * g)
    return piece(material, p, grid(p, loop))


def lay(on: Cloth, path: list, lift: float, d: tuple = (0, 0, -1)) -> np.ndarray:
    """Drops a line of points on to the cloth."""
    out = []
    for q in path:
        h = on.hit(np.array(q, float) - np.array(d) * 0.4, np.array(d, float))
        if h:
            out.append(h[0] + h[1] * lift)
    out = np.array(out)
    for _ in range(3):
        out[1:-1] = (out[:-2] + out[1:-1] * 2 + out[2:]) / 4
    return out


def stud(on: Cloth, material: str, x: float, y: float, r: float, lift: float = 0.004, d: tuple = (0, 0, -1), o: np.ndarray | None = None) -> dict:
    """A domed button."""
    h = on.hit(np.array([x, y, 0.4]) if o is None else o, np.array(d, float))
    at, n = h
    prof = [(0, 1.0), (0.2, 0.98), (0.4, 0.92), (0.58, 0.82), (0.74, 0.68), (0.87, 0.5), (0.96, 0.3), (1.0, 0.1), (0.95, -0.08), (0.3, -0.2)]
    s = 36
    e = np.cross(n, [0, 1, 0.01])
    e /= np.linalg.norm(e)
    g = np.cross(n, e)
    p = np.array([[at + n * (lift + b * r * 0.42) + (np.sin(i / s * 2 * np.pi) * e + np.cos(i / s * 2 * np.pi) * g) * a * r for a, b in prof] for i in range(s)])
    f = grid(p, True)
    return piece(material, p, [q[::-1] for q in f] if np.cross(p[1, 1] - p[0, 1], p[0, 2] - p[0, 1]) @ n < 0 else f)


def ring_at(on: Cloth, rx: float, rz: float, zc: float, n: int) -> np.ndarray:
    """Where the neck seam lies on the shoulders."""
    out = []
    for i in range(n):
        a = i / n * 2 * np.pi
        x, z = np.sin(a) * rx, np.cos(a) * rz + zc
        h = None
        k = 1.0
        while h is None and k < 1.6:
            h = on.hit(np.array([x * k, 1.62, (z - zc) * k + zc]), np.array([0.0, -1, 0]))
            k += 0.03
        out.append([x, h[0][1], z])
    out = np.array(out)
    for _ in range(14):
        out[:, 1] = (np.roll(out[:, 1], 1) + out[:, 1] * 2 + np.roll(out[:, 1], -1)) / 4
    return out


def folded_collar(on: Cloth, material: str, trim: str | None, *, fall: float = 0.05, point: float = 0.022, gap: float = 0.05, neck: tuple = (0.067, 0.071, 0.016), top: tuple = (0.0605, 0.064, 0.014), high: tuple = (1.486, 1.522, 1.528), spread: float = 0.012, rest: float = 1.0, clear: float = 0.0085, stand: float = 0.055) -> list[dict]:
    """A collar that stands and turns over, hooked at the throat. gap: half the opening at the front, radians.
    top: half width, half depth and place of the fold; high: how high it is in front, at the sides and behind. rest: how much of it, from the front, lies on the cloth; clear: how far above it, to pass over shoulder straps. stand: how far its inside goes down at most; less than fall, or it looks out below."""
    n = 72
    seam = ring_at(on, neck[0] + 0.012, neck[1] + 0.012, neck[2], 180)
    prof_n = 13
    p = np.zeros((n, prof_n * 2, 3))
    edge, lines, outs = [], [], []
    for i in range(n):
        a = gap + (2 * np.pi - 2 * gap) * i / (n - 1)
        s = seam[round(a / (2 * np.pi) * 180) % 180]
        front = max(0.0, np.cos(a))
        out = np.array([np.sin(a) * neck[0], 0, np.cos(a) * neck[1]])
        out /= np.linalg.norm(out)
        base = np.array([np.sin(a) * neck[0], s[1] - 0.012, np.cos(a) * neck[1] + neck[2]])
        near = min(i, n - 1 - i) / (n - 1)
        tip = np.exp(-((near / 0.045) ** 2))
        back = max(0.0, -np.cos(a))
        crest = np.array([np.sin(a) * top[0], high[1] + (high[0] - high[1]) * front**1.3 + (high[2] - high[1]) * back, np.cos(a) * top[1] + top[2]])
        base[1] = max(base[1], crest[1] - stand)  # a hollow in the back must not pull the stand down through the coat
        pts = [base + (crest - base) * t + out * 0.004 * np.sin(np.pi * t) for t in np.linspace(0, 1, 6)]
        crown = pts[-1]
        fl = fall * (1 - 0.1 * front) + point * tip
        if rest < 1:  # worn under another collar: only the front turns over
            fl *= 0.12 + 0.88 * np.clip((np.cos(a) - 0.15) / 0.5, 0, 1)
        for t in np.linspace(0, 1, prof_n - 6 + 1)[1:]:  # over and down
            y = -fl * t
            r = 0.0045 * np.sin(np.pi * min(1, t * 4) / 2) + (0.17 * fl * t + 0.012 * t * t) * (1 if rest >= 1 else 0.25)
            q = crown + out * r + np.array([0, y + 0.0035 * np.sin(np.pi * min(1, t * 5)), 0])
            q[0] += np.sign(np.sin(a)) * tip * spread * t
            c, m = on.near(q)
            m = m if m[1] + (m @ out) > 0 else -m
            dist = (q - c) @ m
            if dist < clear and (1 - np.cos(a)) / 2 <= rest:
                q = q + m * (clear - dist)
            pts.append(q)
        lines.append(pts)
        outs.append(out)
    soft = gaussian_filter1d(np.array(lines), 1.6, axis=0, mode="nearest")  # no kinks round the neck
    keep = np.exp(-((np.minimum(np.arange(n), n - 1 - np.arange(n)) / 1.5) ** 2))[:, None, None]
    soft = soft * (1 - keep) + np.array(lines) * keep
    for i in range(n):
        pts, out = soft[i], outs[i]
        d = np.gradient(pts, axis=0)
        nrm = np.cross(d, np.cross(out, [0, 1, 0]))
        nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
        k = np.where((nrm[-1] @ out) < 0, -1, 1)
        thick = 0.0013
        p[i, :prof_n] = pts + nrm * k * thick
        p[i, prof_n:] = (pts - nrm * k * thick)[::-1]
        edge.append(pts[-1] + nrm[-1] * k * 0.0004)
    f = grid(p)
    for i in range(n - 1):  # the edge
        a = i * prof_n * 2
        b = a + prof_n * 2
        f.append([a + prof_n * 2 - 1, b + prof_n * 2 - 1, b, a])
    f += [list(range(prof_n * 2)), list(range((n - 1) * prof_n * 2, n * prof_n * 2))[::-1]]
    mid = p[n // 2]
    if np.cross(p[n // 2 + 1, 9] - mid[9], mid[10] - mid[9]) @ np.array([0, 0.3, -1]) < 0:
        f = [q[::-1] for q in f]
    out = [piece(material, p, f)]
    if trim:
        out.append(tube(trim, np.array(edge), 0.0012, 6))
    return out


def cuffs(arm: Cloth, material: str, rig_at, *, up: float = 0.095, down: float = 0.03, short: float = 0.022, lift: float = 0.0035, trim: str | None = None) -> list[dict]:
    """Deep turned-back cuffs. rig_at(side) gives the wrist and the direction up the forearm. short: how much of the lower end is left off: a cuff ends at the wrist, not on the back of the hand."""
    up, down = up - short, down - short
    out = []
    for s in (".L", ".R"):
        w, d = rig_at(s)
        e = np.cross(d, [0, 0, 1.0])
        e /= np.linalg.norm(e)
        g = np.cross(d, e)

        def where(u: float, v: float, w=w, d=d, e=e, g=g) -> tuple[np.ndarray, np.ndarray]:
            a = u * np.pi
            r = np.sin(a) * e + np.cos(a) * g
            return w + d * ((v * 0.5 + 0.5) * up - down) + r * 0.085, -r

        out.append(sheet(arm, material, where, lift, 40, 6, True, 5))
        if trim:
            q = out[-1]["p"].reshape(40, -1, 3)[:, -4]
            out.append(tube(trim, q, 0.0011, 6, True))
    return out


def seam(on: Cloth, w: np.ndarray, level: float, material: str, r: float = 0.0011, sink: float = 0.0004) -> list[dict]:
    """The line where the sleeve is set in: where w passes `level`."""
    p, f = on.p, on.f
    nxt: dict[tuple, list[tuple]] = {}
    at: dict[tuple, np.ndarray] = {}
    for q in f:
        cross = []
        for i in range(len(q)):
            a, b = q[i - 1], q[i]
            if (w[a] < level) != (w[b] < level):
                k = (min(a, b), max(a, b))
                t = (level - w[k[0]]) / (w[k[1]] - w[k[0]])
                at[k] = p[k[0]] * (1 - t) + p[k[1]] * t
                cross.append(k)
        if len(cross) == 2:
            nxt.setdefault(cross[0], []).append(cross[1])
            nxt.setdefault(cross[1], []).append(cross[0])
    out, seen = [], set()
    for k in at:
        if k in seen:
            continue
        line, q = [], k
        while q is not None and q not in seen:
            seen.add(q)
            line.append(at[q])
            q = next((z for z in nxt.get(q, []) if z not in seen), None)
        if len(line) > 24:
            line = np.array(line)
            for _ in range(60):  # sewn in one sweep, not from thread to thread
                line = (np.roll(line, 1, 0) + line * 2 + np.roll(line, -1, 0)) / 4
            line = np.array([on.near(q)[0] for q in line])
            out.append(tube(material, line, r, 6, True))
    return out
