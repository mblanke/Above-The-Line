"""Cuts garments round a body and lets them hang: a tunic, breeches, boots. Needs bpy (Blender as a module)."""

from __future__ import annotations

import bpy  # isort: skip  (bmesh and mathutils only exist once this is loaded)
import bmesh
import numpy as np
from mathutils import Vector
from numba import njit
from scipy.ndimage import binary_fill_holes, gaussian_filter, label
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

# Blender has z up; the man has y up and faces +z
TO = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)


def to_blender(v: np.ndarray) -> np.ndarray:
    return v @ TO.T


def from_blender(v: np.ndarray) -> np.ndarray:
    return v @ TO


def obj(name: str, v: np.ndarray, f: list) -> bpy.types.Object:
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_blender(np.asarray(v, float)).tolist(), [], [[int(i) for i in q] for q in f])
    me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def verts(o: bpy.types.Object, evaluated: bool = False) -> np.ndarray:
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if evaluated else o.data
    c = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", c)
    return from_blender(c.reshape(-1, 3))


def polys(o: bpy.types.Object) -> list[list[int]]:
    return [list(p.vertices) for p in o.data.polygons]


class Field:
    """Distance to a body on a grid, negative inside."""

    def __init__(self, v: np.ndarray, f: np.ndarray, lo: list[float], hi: list[float], step: float = 0.006):
        self.lo, self.step = np.array(lo, float), step
        self.n = np.ceil((np.array(hi) - lo) / step).astype(int) + 1
        t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        nrm = np.cross(b - a, c - a)
        size = np.linalg.norm(nrm, axis=1)
        ok = size > 1e-10
        a, b, c, nrm = a[ok], b[ok], c[ok], nrm[ok] / size[ok][:, None]
        pts, nor = [], []
        for u, w in [(1 / 3, 1 / 3), (0.6, 0.2), (0.2, 0.6), (0.2, 0.2), (0.05, 0.48), (0.48, 0.05), (0.48, 0.48)]:
            pts.append(a * (1 - u - w) + b * u + c * w)
            nor.append(nrm)
        self.tree, self.nor, self.pts = cKDTree(np.concatenate(pts)), np.concatenate(nor), np.concatenate(pts)
        ax = [self.lo[k] + np.arange(self.n[k]) * step for k in range(3)]
        self.x, self.y, self.z = np.meshgrid(*ax, indexing="ij")
        q = np.stack([self.x, self.y, self.z], -1).reshape(-1, 3)
        d, i = self.tree.query(q, k=4, workers=-1)
        s = np.einsum("nkj,nkj->nk", q[:, None] - self.pts[i], self.nor[i]).mean(1)
        self.d = np.where(s < 0, -d[:, 0], d[:, 0]).reshape(self.n)

    def smooth(self, sigma: float) -> np.ndarray:
        return gaussian_filter(self.d, sigma / self.step, mode="nearest")

    def surface(self, d: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        d = np.pad(d[1:-1, 1:-1, 1:-1], 1, constant_values=self.step)  # closed where it leaves the grid
        solid, k = label(d < 0)
        big = np.bincount(solid.ravel())[1:]
        for i in range(k):  # crumbs
            if big[i] < big.max() * 0.05:
                d[solid == i + 1] = self.step
        d[binary_fill_holes(d < 0) & (d >= 0)] = -self.step  # hollows, such as the mouth
        v, f, _, _ = marching_cubes(d, 0.0, spacing=(self.step,) * 3)
        return v + self.lo, f[:, ::-1]


def smin(a: np.ndarray, b: np.ndarray, k: float) -> np.ndarray:
    h = np.clip(k - np.abs(a - b), 0, None) / k
    return np.minimum(a, b) - h * h * k * 0.25


def even(name: str, v: np.ndarray, f: np.ndarray, count: int) -> bpy.types.Object:
    """An even mesh of about `count` corners over a closed surface."""
    import pyacvd
    import pyvista as pv

    raw = pv.PolyData(v, np.c_[np.full(len(f), 3), f].astype(np.int64)).clean(tolerance=1e-5, absolute=True)
    tri = [q for q in raw.irregular_faces if len(q) == 3 and len(set(q)) == 3]
    c = pyacvd.Clustering(pv.PolyData(np.asarray(raw.points), np.c_[np.full(len(tri), 3), tri].astype(np.int64)))
    c.cluster(count)
    m = c.create_mesh()
    o = obj(name, np.asarray(m.points), m.faces.reshape(-1, 4)[:, 1:])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def cut(o: bpy.types.Object, at: np.ndarray, normal: np.ndarray, near: float = 9) -> None:
    """Cuts away what lies on the side the normal points to, within `near` of the point."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    p, n = Vector(TO @ np.asarray(at, float)), Vector(TO @ np.asarray(normal, float)).normalized()
    geom = [g for g in [*bm.verts, *bm.edges, *bm.faces] if ((g.co if isinstance(g, bmesh.types.BMVert) else sum((x.co for x in g.verts), Vector()) / len(g.verts)) - p).length < near]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=p, plane_no=n, clear_outer=True)
    parts, seen = [], set()
    for s in bm.verts:
        if s in seen:
            continue
        q, part = [s], []
        seen.add(s)
        while q:
            x = q.pop()
            part.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y not in seen:
                    seen.add(y)
                    q.append(y)
        parts.append(part)
    big = max(len(q) for q in parts)
    bmesh.ops.delete(bm, geom=[x for q in parts if len(q) < big * 0.2 for x in q], context="VERTS")
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
    bm.to_mesh(o.data)
    bm.free()


@njit(cache=True)
def _links(p: np.ndarray, w: np.ndarray, a: np.ndarray, b: np.ndarray, rest: np.ndarray, soft: np.ndarray, push: np.ndarray) -> None:
    for i in range(len(a)):
        i0, i1 = a[i], b[i]
        s = w[i0] + w[i1]
        if s == 0:
            continue
        d0, d1, d2 = p[i1, 0] - p[i0, 0], p[i1, 1] - p[i0, 1], p[i1, 2] - p[i0, 2]
        n = np.sqrt(d0 * d0 + d1 * d1 + d2 * d2) + 1e-12
        c = n - rest[i]
        k = (soft[i] if c > 0 else soft[i] * push[i]) * c / n / s
        for q, d in ((0, d0), (1, d1), (2, d2)):
            p[i0, q] += w[i0] * k * d
            p[i1, q] -= w[i1] * k * d


@njit(cache=True)
def _touch(p: np.ndarray, old: np.ndarray, w: np.ndarray, at: np.ndarray, nor: np.ndarray, gap: float, grip: float) -> None:
    for i in range(len(p)):
        if w[i] == 0:
            continue
        d = 0.0
        for q in range(3):
            d += (p[i, q] - at[i, q]) * nor[i, q]
        if d < gap:
            m = 0.0
            for q in range(3):
                p[i, q] += (gap - d) * nor[i, q]
            for q in range(3):
                m += (p[i, q] - old[i, q]) * nor[i, q]
            for q in range(3):
                p[i, q] -= grip * (p[i, q] - old[i, q] - m * nor[i, q])


def _edges(f: list[list[int]]) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """The threads of the cloth, its diagonals, and links across two faces that resist bending."""
    e, x, side = set(), set(), {}
    for q in f:
        for i in range(len(q)):
            k = (min(q[i], q[i - 1]), max(q[i], q[i - 1]))
            e.add(k)
            side.setdefault(k, []).append([c for c in q if c not in k])
        if len(q) == 4:
            x |= {tuple(sorted((q[0], q[2]))), tuple(sorted((q[1], q[3])))}
    near: dict[int, list[int]] = {}
    for i, j in e:
        near.setdefault(i, []).append(j)
        near.setdefault(j, []).append(i)
    return np.array(sorted(e)), np.array(sorted(x - e)), near


def neck(o: bpy.types.Object, rx: float, rz: float, zc: float, low: float) -> None:
    """Opens an oval hole for the neck and evens its edge."""
    bm = bmesh.new()
    bm.from_mesh(o.data)

    def r(v: bmesh.types.BMVert) -> float:
        x, y, z = from_blender(np.array(v.co))
        return np.hypot(x / rx, (z - zc) / rz) if y > low else 9

    bmesh.ops.delete(bm, geom=[f for f in bm.faces if sum(r(v) for v in f.verts) / len(f.verts) < 1], context="FACES")
    for v in bm.verts:
        if v.is_boundary and v.link_edges and r(v) < 2:
            x, y, z = from_blender(np.array(v.co))
            k = r(v)
            v.co = Vector(to_blender(np.array([x / k, y, (z - zc) / k + zc])))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()


def hang(p0: np.ndarray, f: list[list[int]], faces: np.ndarray, path: list[np.ndarray], pin: np.ndarray, *, slack: np.ndarray | float = 0.05, frames: int = 60, move: int = 35, bend: float = 0.02, gap: float = 0.005, sub: int = 8, own: float = 0.007, damp: float = 0.985, log: bool = False) -> np.ndarray:
    """Runs the cloth while the body goes through the shapes in `path`. pin: 1 for a corner that is sewn to the body, 0 for free. slack: how much longer the threads are than the pattern."""
    e, x, near = _edges(f)
    v = p0
    straight = []
    for i, ns in near.items():  # the threads that run on through each corner
        done = set()
        for a in ns:
            if a in done:
                continue
            da = v[a] - v[i]
            best = min(((da @ (v[b] - v[i])) / (np.linalg.norm(da) * np.linalg.norm(v[b] - v[i]) + 1e-12), b) for b in ns if b != a) if len(ns) > 1 else (0, a)
            if best[0] < -0.8:
                done |= {a, best[1]}
                straight.append((a, best[1]))
    b = np.array(straight)
    rng = np.random.default_rng(1)
    s = np.broadcast_to(np.asarray(slack, float), (len(v),))
    parts = []
    for k, (q, soft, push) in enumerate([(e, 0.9, 0.7), (x, 0.35, 0.25), (b, bend, 1.0)]):
        rest = np.linalg.norm(v[q[:, 0]] - v[q[:, 1]], axis=1) * (1 + (s[q[:, 0]] + s[q[:, 1]]) / 2)
        o = rng.permutation(len(q))
        parts.append((q[o], rest[o], np.full(len(q), soft), np.full(len(q), push)))
    q = np.concatenate([u[0] for u in parts]).astype(np.int64)
    rest, soft, push = (np.concatenate([u[k] for u in parts]) for k in (1, 2, 3))
    a, b = q[:, 0].copy(), q[:, 1].copy()
    w = np.where(pin > 0.5, 0.0, 1.0)
    tri = np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]])
    mix = np.array([(1 / 3, 1 / 3), (0.6, 0.2), (0.2, 0.6), (0.2, 0.2)])

    def skin(t: float) -> tuple[np.ndarray, np.ndarray]:
        u = min(max(t, 0), 1) * (len(path) - 1)
        i = min(int(u), len(path) - 2) if len(path) > 1 else 0
        g = path[i] * (1 - (u - i)) + path[min(i + 1, len(path) - 1)] * (u - i)
        A, B, C = g[tri[:, 0]], g[tri[:, 1]], g[tri[:, 2]]
        n = np.cross(B - A, C - A)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        return np.concatenate([A * (1 - m[0] - m[1]) + B * m[0] + C * m[1] for m in mix]), np.concatenate([n] * len(mix))

    p, vel = v.copy(), np.zeros_like(v)
    s0, _ = skin(0)
    _, stick = cKDTree(s0).query(v)
    hold = v - s0[stick]
    dt = 1 / 24 / sub
    for fr in range(frames):
        pts, nor = skin(fr / move)
        prev, _ = skin((fr - 1) / move)
        tree = cKDTree(pts)
        for k in range(sub):
            h = (k + 1) / sub
            now = prev * (1 - h) + pts * h
            old = p.copy()
            p = p + vel * dt
            p[:, 1] -= 9.81 * dt * dt
            fix = w == 0
            p[fix] = now[stick[fix]] + hold[fix]
            if k % 2 == 0:
                _, i = tree.query(p, workers=-1)
                if own:  # the cloth must not pass through itself
                    t2 = cKDTree(p)
                    pr = t2.query_pairs(own, output_type="ndarray")
                    if len(pr):
                        far = np.linalg.norm(v[pr[:, 0]] - v[pr[:, 1]], axis=1) > own * 2.2
                        pr = pr[far].astype(np.int64)
            for _ in range(6):
                _links(p, w, a, b, rest, soft, push)
                if own and len(pr):
                    d = np.linalg.norm(p[pr[:, 0]] - p[pr[:, 1]], axis=1)
                    c = d < own
                    if c.any():
                        z = np.ones(c.sum())
                        _links(p, w, pr[c, 0].copy(), pr[c, 1].copy(), own * z, z * 0.5, z)
                _touch(p, old, w, now[i], nor[i], gap, 0.12)
            vel = (p - old) / dt * damp
        if log:
            print(fr, round(float(np.abs(vel).mean()), 4), flush=True)
    return p
