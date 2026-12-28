"""Reads the MakeHuman data (CC0) in the packs of the npm package ara3d-data 1.4.0.

Fetch it once:  npm pack ara3d-data@1.4.0  and unpack; pass .../package/assets as `root`.
"""

from __future__ import annotations

import gzip
import json
from pathlib import Path

import numpy as np

TYPES = {"Uint32Array": "<u4", "Float32Array": "<f4", "Uint8Array": "u1", "Uint16Array": "<u2", "Int16Array": "<i2", "Int32Array": "<i4", "Int8Array": "i1"}


def pack(path: Path) -> tuple[dict, dict[str, np.ndarray]]:
    with gzip.open(path) as z:
        raw = z.read()
    if raw[:4] != b"MHP1":
        raise ValueError(f"{path} is not a pack")
    n = int.from_bytes(raw[4:8], "little")
    head = json.loads(raw[8 : 8 + n])
    at = 8 + n
    at += -at % 4 if head.get("aligned", True) else 0
    out = {a["name"]: np.frombuffer(raw, TYPES[a["type"]], a["length"], at + a["offset"]) for a in head["arrays"]}
    return head["meta"], out


class Human:
    """The base man, and everything that is fitted to him."""

    def __init__(self, root: Path):
        self.root = Path(root)
        self.meta, self.a = pack(self.root / "base.pack")
        self.base = self.a["positions"].reshape(-1, 3).astype(float)
        self.faces = self.a["faceVerts"].reshape(-1, 4).astype(int)
        self.face_uvs = self.a["faceUVs"].reshape(-1, 4).astype(int)
        self.uvs = self.a["uvs"].reshape(-1, 2)
        self.tmeta, self.t = pack(self.root / "targets.pack")

    def target(self, name: str) -> tuple[np.ndarray, np.ndarray]:
        at, n, k = self.tmeta["targets"][name]
        s = slice(at, at + n)
        idx = np.cumsum(self.t["idx"][s].astype(np.int64))
        raw = [(self.t[c + "lo"][s].astype(np.int64) | self.t[c + "hi"][s].astype(np.int64) << 8) for c in "xyz"]
        xyz = [(np.cumsum(q) & 65535).astype(np.uint16).astype(np.int16) * k for q in raw]  # each value is stored as the step from the one before
        return idx, np.stack(xyz, 1)

    def shape(self, age: float = 0.0, muscle: float = 0.0, weight: float = 0.0, height: float = 0.0, detail: dict | None = None) -> np.ndarray:
        """age 0 is 25 and 1 is 90; muscle, weight and height run from -1 to 1 with 0 as average. In decimetres, y up, facing +z."""
        v = self.base.copy()

        def add(name: str, k: float) -> None:
            if abs(k) > 1e-6:
                i, d = self.target(name)
                np.add.at(v, i, d * k)

        def split(k: float, word: str) -> list[tuple[str, float]]:
            return [(f"average{word}", 1 - abs(k)), (f"{'max' if k > 0 else 'min'}{word}", abs(k))]

        for a, ka in (("young", 1 - age), ("old", age)):
            add(f"macrodetails/caucasian-male-{a}", ka)
            for m, km in split(muscle, "muscle"):
                for w, kw in split(weight, "weight"):
                    add(f"macrodetails/universal-male-{a}-{m}-{w}", ka * km * kw)
                    if height:
                        add(f"macrodetails/height/male-{a}-{m}-{w}-{'max' if height > 0 else 'min'}height", ka * km * kw * abs(height))
        for name, k in (detail or {}).items():
            for full in [name] if name in self.tmeta["targets"] else [name.replace("/", "/l-", 1), name.replace("/", "/r-", 1)]:
                add(full, k)
        return v

    def fit(self, name: str, v: np.ndarray) -> dict:
        """Hair, eyes, brows and lashes: placed on the skin of a given man."""
        m, a = pack(self.root / "proxies" / f"{name}.pack")
        ref, w, off = (a[k].reshape(-1, 3) for k in ("refs", "weights", "offsets"))
        scale = np.array([abs(v[i, k] - v[j, k]) / d for k, (i, j, d) in enumerate(m["scale"])])
        p = (v[ref.astype(int)] * w[..., None]).sum(1) + off * scale
        sizes, at, fv, ft = a["faceSizes"], 0, [], []
        for n in sizes.astype(int):
            fv.append(a["faceVerts"][at : at + n].astype(int).tolist())
            ft.append(a["faceUVs"][at : at + n].astype(int).tolist())
            at += n
        return {"v": p, "f": fv, "ft": ft, "uv": a["uvs"].reshape(-1, 2), "ref": ref.astype(int), "w": w, "material": m.get("material")}


def subdivide(v: np.ndarray, f: np.ndarray, uv: np.ndarray, ft: np.ndarray, w: np.ndarray) -> tuple:
    """One Catmull-Clark step, corners and picture together."""
    n = len(v)
    e = np.sort(np.stack([f, np.roll(f, -1, 1)], -1).reshape(-1, 2), 1)
    ue, inv = np.unique(e, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    fp, fw = v[f].mean(1), w[f].mean(1)
    cnt = np.bincount(inv)
    s = np.zeros((len(ue), 3))
    np.add.at(s, inv, np.repeat(fp, 4, 0))
    mid = v[ue].mean(1)
    ep = np.where((cnt == 2)[:, None], (mid * 2 + s) / 4, mid)
    F, E, ne = np.zeros_like(v), np.zeros_like(v), np.zeros(n)
    nf = np.bincount(f.ravel(), minlength=n).astype(float)
    np.add.at(F, f.ravel(), np.repeat(fp, 4, 0))
    np.add.at(E, ue.ravel(), np.repeat(mid, 2, 0))
    np.add.at(ne, ue.ravel(), 1)
    edge = np.zeros(n, bool)
    edge[ue[cnt == 1].ravel()] = True
    k = np.maximum(nf, 1)[:, None]
    vp = np.where((edge | (nf == 0))[:, None], v, (F / k + 2 * E / np.maximum(ne, 1)[:, None] + (k - 3) * v) / k)
    te = np.stack([ft, np.roll(ft, -1, 1)], -1).reshape(-1, 2)
    ts = np.sort(te, 1)
    ut, tinv = np.unique(ts, axis=0, return_inverse=True)
    tinv = tinv.reshape(-1)
    nt = len(uv)
    P, W = np.concatenate([vp, ep, fp]), np.concatenate([w, w[ue].mean(1), fw])
    T = np.concatenate([uv, uv[ut].mean(1), uv[ft].mean(1)])
    q, qt = [], []
    ei, ti = inv.reshape(-1, 4) + n, tinv.reshape(-1, 4) + nt
    c, ct = np.arange(len(f)) + n + len(ue), np.arange(len(f)) + nt + len(ut)
    for i in range(4):
        q.append(np.stack([f[:, i], ei[:, i], c, ei[:, i - 1]], 1))
        qt.append(np.stack([ft[:, i], ti[:, i], ct, ti[:, i - 1]], 1))
    return P, np.concatenate(q), T, np.concatenate(qt), W


def turn(axis: list[float], deg: float) -> np.ndarray:
    a = np.asarray(axis, float)
    a = a / np.linalg.norm(a)
    t = np.radians(deg)
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k


def between(a: np.ndarray, b: list[float]) -> np.ndarray:
    """The smallest turn that takes direction a to direction b."""
    a = np.asarray(a, float) / np.linalg.norm(a)
    b = np.asarray(b, float) / np.linalg.norm(b)
    x = np.cross(a, b)
    s = np.linalg.norm(x)
    return np.eye(3) if s < 1e-9 else turn(x, np.degrees(np.arctan2(s, a @ b)))


class Rig:
    """The bones a dressed man needs. Bones of the face, tongue and toes are folded into their parents."""

    DROP = ("breast", "levator", "oculi", "orbicularis", "oris", "risorius", "special", "temporalis", "tongue", "toe", "jaw", "eye")

    def __init__(self, h: Human):
        self.h = h
        bones = h.meta["bones"]
        parent = {b["name"]: b["parent"] for b in bones}
        self.tail = {b["name"]: b["tail"] for b in bones}
        self.headj = {b["name"]: b["head"] for b in bones}
        order: list[str] = []

        def visit(n: str) -> None:
            if n in order:
                return
            if parent[n]:
                visit(parent[n])
            order.append(n)

        for b in bones:
            visit(b["name"])
        self.names = [n for n in order if not n.startswith(self.DROP)]

        def up(n: str) -> str:
            while n.startswith(self.DROP):
                n = parent[n]
            return n

        at = {n: i for i, n in enumerate(self.names)}
        self.parent = [at[up(parent[n])] if parent[n] else -1 for n in self.names]
        w = np.zeros((h.meta["vertexCount"], len(self.names)))
        off = h.a["wOff"].astype(int)
        rows = np.repeat(np.arange(len(off) - 1), np.diff(off))
        np.add.at(w, (rows, np.array([at[up(b["name"])] for b in bones])[h.a["wBone"].astype(int)]), h.a["wVal"])
        s = w.sum(1, keepdims=True)
        self.w = np.where(s > 0, w / np.where(s > 0, s, 1), 0)
        self.at = at

    def joints(self, v: np.ndarray) -> np.ndarray:
        return np.array([v[self.h.meta["joints"][self.headj[n]]].mean(0) for n in self.names])

    def tails(self, v: np.ndarray) -> np.ndarray:
        return np.array([v[self.h.meta["joints"][self.tail[n]]].mean(0) for n in self.names])

    def pose(self, joints: np.ndarray, turns: dict[str, np.ndarray]) -> tuple[np.ndarray, np.ndarray]:
        """turns: a rotation in the axes of the whole man, for each bone, on top of its parent's. Gives matrices per bone: x -> R x + t."""
        rs, ts = [], []
        for i, n in enumerate(self.names):
            r = turns.get(n, np.eye(3))
            p = self.parent[i]
            pr, pt = (rs[p], ts[p]) if p >= 0 else (np.eye(3), np.zeros(3))
            t = joints[i] - r @ joints[i]
            rs.append(pr @ r)
            ts.append(pr @ t + pt)
        return np.array(rs), np.array(ts)

    def aim(self, v: np.ndarray, dirs: dict[str, list[float]], twist: dict[str, float] | None = None, swing: dict[str, np.ndarray] | None = None) -> tuple[np.ndarray, np.ndarray]:
        """Points bones in given directions (in the axes of the whole man); every other bone follows its parent. twist: degrees about the bone."""
        j, e = self.joints(v), self.tails(v)
        for a, b in (("upperarm01", "lowerarm01"), ("lowerarm01", "wrist"), ("upperleg01", "lowerleg01"), ("lowerleg01", "foot"), ("wrist", "finger3-1")):
            for s in (".L", ".R"):
                e[self.at[a + s]] = j[self.at[b + s]]  # the whole limb, not its first half
        rs, ts = [], []
        for i, n in enumerate(self.names):
            p = self.parent[i]
            pr, pt = (rs[p], ts[p]) if p >= 0 else (np.eye(3), np.zeros(3))
            r = pr
            if n in dirs:
                a = e[i] - j[i]
                if n.startswith(("finger", "metacarpal")):
                    a = pr @ a
                    r = between(a, dirs[n]) @ pr
                else:
                    r = between(a, dirs[n])
            if swing and n in swing:
                r = swing[n] @ pr
            if twist and n in twist:
                r = turn(r @ (e[i] - j[i]), twist[n]) @ r
            rs.append(r)
            ts.append(pr @ j[i] + pt - r @ j[i])
        return np.array(rs), np.array(ts)

    @staticmethod
    def skin(v: np.ndarray, w: np.ndarray, rs: np.ndarray, ts: np.ndarray) -> np.ndarray:
        return np.einsum("vb,bij,vj->vi", w, rs, v, optimize=True) + w @ ts
