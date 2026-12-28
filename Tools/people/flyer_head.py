"""Puts a proper head on the man in the cockpit: a leather helmet with a clean rolled edge, ear pads, straps and round goggles.

python flyer_head.py <assets of ara3d-data> <people folder of the game>

Works on british_flyer_1.bin and german_flyer_1.bin as export.py leaves them (coat, collar and gloves are kept) and needs no Blender.
Run it again after export.py has remade them. Needs numpy, scipy, pillow, trimesh, embreex and fast-simplification.
The cut of the helmet is ours, after the general look of the time: UNSOURCED.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh
from men import REST, Man
from mh import Human, subdivide, turn
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

KIND = {"uint8": np.uint8, "uint16": np.uint16, "uint32": np.uint32, "int16": np.int16, "float32": np.float32}
MID = np.array([0.0, 1.645, 0.018])  # the middle of the head, metres above the ground
EYE = 1.642


def read(path: Path) -> dict[str, np.ndarray]:
    raw = path.read_bytes()
    n = int(np.frombuffer(raw, np.uint32, 1)[0])
    out = {}
    for k, (kind, wide, at, count) in json.loads(raw[4 : 4 + n]).items():
        a = np.frombuffer(raw, KIND[kind], count, 4 + n + at)
        out[k] = a.reshape(-1, wide) if wide > 1 else a
    return out


def write(path: Path, a: dict[str, np.ndarray]) -> None:
    """The same layout as export.py: a line of JSON, then the numbers, each on a multiple of four bytes."""
    head, blobs, at = {}, [], 0
    for k, v in a.items():
        b = v.tobytes()
        b += b"\0" * (-len(b) % 4)
        head[k] = [str(v.dtype), int(v.shape[1]) if v.ndim > 1 else 1, at, int(v.size)]
        blobs.append(b)
        at += len(b)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-(len(h) + 4) % 4)
    path.write_bytes(np.uint32(len(h)).tobytes() + h + b"".join(blobs))


def rgb(h: str) -> np.ndarray:
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def normals(p: np.ndarray, t: np.ndarray) -> np.ndarray:
    n = np.zeros_like(p)
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-15)


def unit(v: np.ndarray) -> np.ndarray:
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def even(v: np.ndarray) -> np.ndarray:
    return v / v.std()


def grid(nu: int, nv: int, loop_u: bool = False, loop_v: bool = False) -> np.ndarray:
    i, j = np.meshgrid(np.arange(nu if loop_u else nu - 1), np.arange(nv if loop_v else nv - 1), indexing="ij")
    a, b = i * nv + j, ((i + 1) % nu) * nv + j
    c, d = ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv
    return np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])


def outward(p: np.ndarray, t: np.ndarray, mid: np.ndarray) -> np.ndarray:
    """Turns the triangles so that the surface faces away from mid (one point, or one for each corner)."""
    n = normals(p, t)
    return t[:, ::-1] if ((p - mid) * n).sum(1).mean() < 0 else t


def sweep(path: np.ndarray, out: np.ndarray, wide: float, thick: float, loop: bool = False, n: int = 10) -> tuple[np.ndarray, np.ndarray]:
    """A band with round edges along a path; out: which way its face looks at each point."""
    d = np.roll(path, -1, 0) - np.roll(path, 1, 0)
    if not loop:
        d[0], d[-1] = path[1] - path[0], path[-1] - path[-2]
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    out = out - (out * d).sum(1, keepdims=True) * d
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    side = np.cross(d, out)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    x, y = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.6 * wide / 2, np.sin(a) * thick / 2
    p = path[:, None] + side[:, None] * x[None, :, None] + out[:, None] * y[None, :, None]
    p = p.reshape(-1, 3)
    return p, outward(p, grid(len(path), n, loop, True), np.repeat(path, n, 0))


class Head:
    """The head as a distance from its middle in every direction, smoothed until it is the shape of soft leather."""

    def __init__(self, p: np.ndarray, t: np.ndarray):
        self.ray = trimesh.Trimesh(p, t, process=False).ray
        self.na, self.nb = 360, 181
        a, b = np.meshgrid(np.arange(self.na) * 2 * np.pi / self.na, np.linspace(0, np.pi, self.nb), indexing="ij")
        d = self.way(a, b).reshape(-1, 3)
        hit, who, _ = self.ray.intersects_location(np.tile(MID, (len(d), 1)), d, multiple_hits=True)
        r = np.zeros(len(d))
        np.maximum.at(r, who, np.linalg.norm(hit - MID, axis=1))
        r = r.reshape(self.na, self.nb)
        r[r == 0] = 0.09
        r = np.minimum(r, 0.128)  # below the chin the neck goes on for ever
        weight = np.sin(np.linspace(0, np.pi, self.nb)).clip(0.05)[None]
        self.r = gaussian_filter(r * weight, (7, 6), mode=("wrap", "nearest")) / gaussian_filter(np.repeat(weight, self.na, 0), (7, 6), mode=("wrap", "nearest"))

    @staticmethod
    def way(a: np.ndarray, b: np.ndarray) -> np.ndarray:
        """a round the head from the front, b down from the crown."""
        return np.stack([np.sin(a) * np.sin(b), np.cos(b), np.cos(a) * np.sin(b)], -1)

    def on(self, d: np.ndarray, lift: float = 0.0) -> np.ndarray:
        d = d / np.linalg.norm(d, axis=-1, keepdims=True)
        a, b = np.arctan2(d[..., 0], d[..., 2]) % (2 * np.pi) * self.na / 2 / np.pi, np.arccos(d[..., 1].clip(-1, 1)) * (self.nb - 1) / np.pi
        i, j = np.floor(a).astype(int), np.floor(b).astype(int).clip(0, self.nb - 2)
        f, g = a - i, b - j
        at = lambda x, y: self.r[x % self.na, y]
        r = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
        return MID + d * (r + lift)[..., None]


# The edge of the helmet, seen from its middle, for one side: over the brow, down before the ear, round the jaw and across the nape
EDGE = [(0.0, 0.041, 0.088), (0.034, 0.038, 0.08), (0.062, 0.02, 0.054), (0.068, -0.012, 0.036), (0.062, -0.05, 0.036), (0.05, -0.085, 0.03), (0.052, -0.1, -0.012), (0.04, -0.096, -0.055), (0.0, -0.092, -0.078)]
POLE = np.array([0.0, 0.62, -0.78]) / np.hypot(0.62, 0.78)


def edge() -> CubicSpline:
    """How far the edge is from the back of the crown, for every way round."""
    u, v = np.array([1.0, 0, 0]), np.cross(POLE, [1.0, 0, 0])
    pts = np.array(EDGE + [(-x, y, z) for x, y, z in EDGE[-2:0:-1]])
    d = pts / np.linalg.norm(pts, axis=1, keepdims=True)
    turned = np.unwrap(np.arctan2(d @ v, d @ u))
    far = np.arccos(d @ POLE)
    if turned[-1] < turned[0]:
        turned, far = turned[::-1], far[::-1]
    return CubicSpline(np.append(turned, turned[0] + 2 * np.pi), np.append(far, far[0]), bc_type="periodic")


def make(root: Path, out: Path, theirs: bool) -> None:
    path = out / f"{'german' if theirs else 'british'}_flyer_1.bin"
    old = read(path)
    h = Human(root)
    man = Man(h)
    names, body = man.rig.names, man.pose(REST)
    bone = lambda n: np.eye(len(names))[names.index(n)]
    f = h.faces
    ok = (h.a["regions"][f] != 255).all(1) & (body[f][:, :, 1].min(1) > 1.47) & (np.abs(body[f][:, :, 0]).max(1) < 0.11)
    p, q, uv, qt, w = subdivide(body, f[ok], h.uvs.astype(float), h.face_uvs[ok], man.rig.w)
    im = np.asarray(Image.open(root / "textures/skin_middleage_caucasian_male_bare.jpg").convert("RGB")).astype(np.float32) / 255
    place = np.zeros((len(p), 2))
    place[q.ravel()] = uv[qt.ravel()]
    skin = im[((1 - place[:, 1]) * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (place[:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)] * np.array([0.74, 0.66, 0.61])
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    used = np.unique(t)
    small = np.full(len(p), -1)
    small[used] = np.arange(len(used))
    p, w, skin, t = p[used], w[used], skin[used], small[t]
    head, cut = Head(p, t), edge()
    u, v = np.array([1.0, 0, 0]), np.cross(POLE, [1.0, 0, 0])
    parts: list[dict] = []
    leather, strap = ("#1f1813", "#2c2119") if theirs else ("#432a1a", "#2a1c12")

    def add(m: tuple, p: np.ndarray, t: np.ndarray, w: np.ndarray | None = None, c: np.ndarray | None = None, n: np.ndarray | None = None) -> None:
        colour, *look = m
        parts.append({"p": p, "t": t, "n": normals(p, t) if n is None else n, "c": np.tile(rgb(colour), (len(p), 1)) if c is None else c, "l": np.tile(look, (len(p), 1)), "w": np.tile(bone("head"), (len(p), 1)) if w is None else w})

    LEATHER, STRAP, METAL, GLASS, PAD, SKIN = (leather, 0.46, 0, 0), (strap, 0.62, 0, 0), ("#7d7563", 0.34, 1, 0), ("#3a4a4a", 0.05, 0.35, 0), ("#33261c", 0.75, 0, 0), ("#ffffff", 0.55, 0, 0.2)

    def dome(a: np.ndarray, k: np.ndarray) -> np.ndarray:
        """Directions: a round the pole, k from the pole (0) to the edge (1)."""
        b = k * cut(a)
        return POLE * np.cos(b)[..., None] + (u * np.cos(a)[..., None] + v * np.sin(a)[..., None]) * np.sin(b)[..., None]

    # the shell: a little fuller between the seams, drawn in at the edge
    na, nk = 112, 34
    a = np.linspace(0, 2 * np.pi, na, endpoint=False)
    k = np.linspace(0.0002, 1, nk) ** 0.85
    A, K = np.meshgrid(a, k, indexing="ij")
    d = dome(A, K)
    ripple = 0.0005 * np.sin(d[..., 1] * 13 + d[..., 2] * 7 + 2 * np.sin(d[..., 0] * 5)) * np.sin(d[..., 2] * 11 + d[..., 0] * 9 + 1.5 * np.sin(d[..., 1] * 8))
    lift = 0.0078 + ripple + 0.0014 * (1 - np.exp(-(((np.abs(d[..., 0]) - 0.36) / 0.1) ** 2))) - 0.002 * np.clip((K - 0.9) / 0.1, 0, 1)
    shell = head.on(d, lift)
    sp = shell.reshape(-1, 3)
    st = outward(sp, grid(na, nk, True), MID)
    add(LEATHER, sp, st)
    # its rolled edge
    rim = np.linspace(0, 2 * np.pi, 130, endpoint=False)
    line = head.on(dome(rim, np.ones_like(rim)), 0.0058)
    add(LEATHER, *sweep(line, line - MID, 0.0062, 0.0056, True, 8))
    # seams over the crown, front to back, and the row of stitches beside the edge
    for s in (-1, 1):
        y = np.linspace(np.radians(27), np.radians(207), 90)
        way = np.stack([np.full_like(y, s * 0.36), np.sin(y), np.cos(y)], 1)
        way = way / np.linalg.norm(way, axis=1, keepdims=True)
        b, turned = np.arccos(way @ POLE), np.arctan2(way @ v, way @ u)
        way = way[b < cut(turned) * 0.985]
        for off in (-0.0021, 0.0021):
            on = head.on(way, 0.0083)
            on[:, 0] += off
            add(LEATHER, *sweep(on, on - MID, 0.0017, 0.0017, False, 6))
    # ear pads: a round cushion each side, with its ring of stitching
    for s in (-1, 1):
        way = np.array([s * 0.99, -0.12, -0.13])
        way /= np.linalg.norm(way)
        e1 = np.cross([0.0, 1, 0], way)
        e1 /= np.linalg.norm(e1)
        e2 = np.cross(way, e1)
        ring = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        prof = [(0.0005, 0.0012), (0.009, 0.0021), (0.0165, 0.003), (0.0225, 0.0024), (0.0262, 0.0002), (0.0272, -0.003)]
        pts = np.stack([head.on(way * 0.08 + (e1 * np.cos(ring)[:, None] * 0.92 + e2 * np.sin(ring)[:, None] * 1.12) * r, 0.0085 + z) for r, z in prof], 1).reshape(-1, 3)
        add(LEATHER, pts, outward(pts, grid(40, len(prof), True), MID))
        on = head.on(way * 0.08 + (e1 * np.cos(ring)[:, None] * 0.92 + e2 * np.sin(ring)[:, None] * 1.12) * 0.0285, 0.0088)
        add(LEATHER, *sweep(on, on - MID, 0.0019, 0.0019, True, 6))
    # the chin strap, with a buckle at the left
    y = np.linspace(-1, 1, 44)
    way = np.stack([0.064 * np.sin(y * np.pi / 2), -0.058 - 0.026 * np.cos(y * np.pi / 2), 0.03 + 0.03 * np.cos(y * np.pi / 2)], 1)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    hit, i, _x = head.ray.intersects_location(np.tile(MID, (44, 1)), way, multiple_hits=True)
    skin_at = np.zeros(44)
    np.maximum.at(skin_at, i, np.minimum(np.linalg.norm(hit - MID, axis=1), 0.125))
    chin = MID + way * skin_at[:, None]
    chin += way * 0.0012
    for _ in range(6):  # pulled tight, it does not follow every hollow
        chin[1:-1] = np.where((np.linalg.norm((chin[:-2] + chin[2:]) / 2 - MID, axis=1) > np.linalg.norm(chin[1:-1] - MID, axis=1))[:, None], (chin[:-2] + chin[2:]) / 2, chin[1:-1])
    chin += way * 0.0018
    add(STRAP, *sweep(chin, chin - MID, 0.0125, 0.0028, False, 10))
    for at in (6,):
        c0, o0 = chin[at], (chin[at] - MID) / np.linalg.norm(chin[at] - MID)
        d0 = chin[at + 1] - chin[at - 1]
        d0 /= np.linalg.norm(d0)
        e0 = np.cross(o0, d0)
        q0 = np.linspace(0, 2 * np.pi, 32, endpoint=False)
        box = lambda x: np.sign(x) * np.abs(x) ** 0.35
        on = c0 + o0 * 0.0024 + d0 * (box(np.cos(q0)) * 0.0068)[:, None] + e0 * (box(np.sin(q0)) * 0.0088)[:, None]
        add(METAL, *sweep(on, np.tile(o0, (32, 1)), 0.0018, 0.0018, True, 6))
    # the face, as far as it can be seen, and a little under the edge
    b = p - MID
    b /= np.linalg.norm(b, axis=1, keepdims=True)
    seen = np.arccos((b @ POLE).clip(-1, 1)) > cut(np.arctan2(b @ v, b @ u)) - 0.11
    keep = t[seen[t].any(1)]
    # his skin must not come through the leather
    depth = np.linalg.norm(p - MID, axis=1)
    inside = ~seen | (np.arccos((b @ POLE).clip(-1, 1)) < cut(np.arctan2(b @ v, b @ u)) + 0.01)
    lim = np.linalg.norm(head.on(b, 0.003) - MID, axis=1)
    fp = np.where((inside & (depth > lim))[:, None], MID + b * lim[:, None], p)
    who = np.unique(keep)
    small = np.full(len(p), -1)
    small[who] = np.arange(len(who))
    ft = small[keep]
    less, lt = fast_simplification.simplify(fp[who].astype(np.float32), ft, target_count=12000, agg=3)
    like = cKDTree(fp[who]).query(less)[1]
    add(SKIN, less.astype(float), lt, w[who][like], skin[who][like])
    # goggles: a padded cup, a metal rim and a domed glass for each eye
    front = np.max(p[(np.abs(np.abs(p[:, 0]) - 0.032) < 0.012) & (np.abs(p[:, 1] - EYE) < 0.02), 2])
    spin = np.linspace(0, 2 * np.pi, 44, endpoint=False)
    for s in (-1, 1):
        yaw = turn([0, 1, 0], s * 15)

        def cup(prof: list, m: tuple, sharp: bool = False, s: int = s, yaw: np.ndarray = yaw) -> None:
            r, z = np.array(prof).T
            x = np.sin(spin)[:, None] * r * 1.1
            y = np.cos(spin)[:, None] * r * (0.93 - 0.05 * np.sin(spin)[:, None] * s)
            pts = np.stack([x, y, np.broadcast_to(z, x.shape)], -1).reshape(-1, 3) @ yaw.T + [s * 0.0335, EYE + 0.001, front - 0.012]
            add(m, pts, outward(pts, grid(44, len(prof), True), np.array([s * 0.0335, EYE, front - 0.03])))

        r = np.linspace(0.0002, 0.0218, 6)
        cup([(x, 0.0128 - 7.5 * x * x) for x in r], GLASS)
        q1 = np.linspace(-0.6, np.pi + 0.4, 8)
        cup([(0.0236 + 0.0024 * -np.cos(x), 0.0098 + 0.0024 * np.sin(x)) for x in q1], METAL)
        cup([(0.0246, 0.0085), (0.0272, 0.0078), (0.0293, 0.0052), (0.0304, 0.001), (0.0312, -0.005), (0.0322, -0.012), (0.0325, -0.02)], PAD)
    # over the nose, and the strap round the helmet
    x = np.linspace(-1, 1, 9)
    on = np.stack([x * 0.0098, EYE + 0.004 + 0.003 * (1 - x * x), front - 0.0045 + 0.0045 * (1 - x * x)], 1)
    add(METAL, *sweep(on, np.tile([0.0, 0.3, 1.0], (9, 1)), 0.0042, 0.0022, False, 8))
    a = np.linspace(0.70, 2 * np.pi - 0.70, 100)
    way = np.stack([np.sin(a), -0.03 + 0.10 * (1 - np.cos(a)), np.cos(a)], 1)
    band = head.on(way, 0.0115)
    for s, i in ((1, 0), (-1, -1)):  # where it reaches the cups
        near = np.array([s * 0.0655, EYE + 0.001, front - 0.026])
        k = np.linspace(1, 0, 14)[:, None] ** 1.6
        at = slice(0, 14) if i == 0 else slice(None, -15, -1)
        band[at] = band[at] * (1 - k) + (near + (band[at] - band[at][0])) * k
    add(STRAP, *sweep(band, band - MID, 0.0165, 0.0026, False, 12))
    # the scarf, wound twice, with its folds
    ring, r1 = np.linspace(0, 2 * np.pi, 120, endpoint=False), np.linspace(0, 2 * np.pi, 22, endpoint=False)
    for r, y, thick, seed in ((0.0745, 1.497, 0.019, 0.0), (0.0725, 1.519, 0.0155, 2.1)):
        c = np.stack([np.sin(ring) * r, y - 0.022 * np.cos(ring) + 0.003 * np.sin(3 * ring + seed), np.cos(ring) * r * 1.02 + 0.016], 1)
        o = np.stack([np.sin(ring), 0 * ring, np.cos(ring)], 1)
        fold = 1 + 0.13 * np.sin(4 * r1[None] + 3 * ring[:, None] + seed) + 0.09 * np.sin(7 * r1[None] - 5 * ring[:, None] + 1.3 * np.sin(2 * ring[:, None] + seed))
        pts = (c[:, None] + (o[:, None] * np.cos(r1)[None, :, None] + np.array([0, 1.0, 0]) * np.sin(r1)[None, :, None]) * (fold * thick)[..., None]).reshape(-1, 3)
        add(("#8f8571" if theirs else "#a1917a", 0.9, 0, 0.5), pts, outward(pts, grid(120, 22, True, True), np.repeat(c, 22, 0)), np.tile(bone("neck01"), (len(pts), 1)))

    # the fur collar: tufts, large and small
    ring, r1 = np.linspace(0, 2 * np.pi, 170, endpoint=False), np.linspace(0, 2 * np.pi, 26, endpoint=False)
    c = np.stack([np.sin(ring) * 0.094, 1.482 - 0.022 * np.cos(ring) + 0.003 * np.sin(3 * ring), np.cos(ring) * 0.096 + 0.016], 1)
    o = np.stack([np.sin(ring), 0 * ring, np.cos(ring)], 1)
    rough = np.random.default_rng(3).normal(size=(170, 26))
    tuft = sum(k * even(gaussian_filter(rough, z, mode="wrap")) for k, z in ((0.055, 3.5), (0.05, 1.5), (0.025, 0.7)))
    pts = (c[:, None] + (o[:, None] * np.cos(r1)[None, :, None] + np.array([0, 1.0, 0]) * np.sin(r1)[None, :, None]) * (0.028 * (1 + tuft))[..., None]).reshape(-1, 3)
    shade = (0.92 + 1.6 * tuft).clip(0.55, 1.25).reshape(-1, 1)
    add(("#4a3a2b" if theirs else "#6d5236", 1.0, 0, 1.0), pts, outward(pts, grid(170, 26, True, True), np.repeat(c, 26, 0)), np.tile(bone("spine01"), (len(pts), 1)), rgb("#4a3a2b" if theirs else "#6d5236") * shade)

    # what is kept of the man: everything but the old helmet, face, goggles and scarf
    rough, metal, weave = (old["look"][:, i].astype(int) for i in range(3))
    flesh, scarf = (weave > 26) & (weave < 77), np.abs(weave - 128) < 3
    fur = (weave > 250) & (rough > 250)
    gone = fur | flesh | scarf | (metal > 20) | ((weave == 0) & ((np.abs(rough - 102) < 3) | (np.abs(rough - 178) < 3)))
    lo, hi = old["box"][:3], old["box"][3:]
    op = old["position"] / 65535 * (hi - lo) + lo
    gone &= op[:, 1] > 1.40
    ot = old["index"].reshape(-1, 3).astype(int)
    ot = ot[~gone[ot].any(1)]
    who = np.unique(ot)
    small = np.full(len(op), -1)
    small[who] = np.arange(len(who))
    ot = small[ot]
    # how much sky each new point sees
    P = np.concatenate([op[who]] + [x["p"] for x in parts])
    at = np.cumsum([0, len(who)] + [len(x["p"]) for x in parts])
    T = np.concatenate([ot] + [x["t"] + o for x, o in zip(parts, at[1:], strict=False)])
    sky = trimesh.Trimesh(P, T, process=False).ray
    N = np.concatenate([x["n"] for x in parts])
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    Q = P[len(who) :]
    rng = np.random.default_rng(1)
    count, far, openness = 48, 0.14, np.zeros(len(Q))
    for _ in range(count):
        d = N + 0.98 * unit(rng.normal(size=N.shape))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        hit, i, _x = sky.intersects_location(Q + N * 0.0008, d, multiple_hits=False)
        s = np.ones(len(Q))
        s[i] = np.minimum(1, np.linalg.norm(hit - Q[i], axis=1) / far) ** 0.8
        openness += s / count
    # neighbours agree about the light, or the few rays would show as spots
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]) - len(who)
    e = e[(e >= 0).all(1)]
    for _ in range(3):
        a1, n1 = openness.copy(), np.ones(len(Q))
        for x, y in ((0, 1), (1, 0)):
            np.add.at(a1, e[:, x], openness[e[:, y]])
            np.add.at(n1, e[:, x], 1)
        openness = a1 / n1
    W = np.concatenate([x["w"] for x in parts])
    top = np.argsort(-W, 1)[:, :4]
    k = np.take_along_axis(W, top, 1)
    kind = old["skinWeight"].dtype
    most = np.iinfo(kind).max if kind.kind == "u" else 1
    k = k / k.sum(1, keepdims=True) * most
    k = np.round(k).astype(kind) if kind.kind == "u" else k.astype(kind)
    lo, hi = P.min(0), P.max(0)
    new = {
        "box": np.concatenate([lo, hi]).astype(np.float32),
        "position": np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16),
        "normal": np.concatenate([old["normal"][who], np.round(N * 32767).astype(np.int16)]),
        "color": np.concatenate([old["color"][who], np.round(np.concatenate([x["c"] for x in parts]).clip(0, 1) * 255).astype(np.uint8)]),
        "look": np.concatenate([old["look"][who], np.round(np.concatenate([np.concatenate([x["l"] for x in parts]), openness[:, None]], 1).clip(0, 1) * 255).astype(np.uint8)]),
        "skinIndex": np.concatenate([old["skinIndex"][who], top.astype(old["skinIndex"].dtype)]),
        "skinWeight": np.concatenate([old["skinWeight"][who], k]),
        "index": T.astype(np.uint16 if len(P) < 65536 else np.uint32).ravel(),
    }
    write(path, new)
    print(path.name, len(old["index"]) // 3, "->", len(T), "triangles,", len(P), "points,", round(path.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    for side in (False, True):
        make(Path(sys.argv[1]), Path(sys.argv[2]), side)
