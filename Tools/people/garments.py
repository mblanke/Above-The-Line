"""Cuts and hangs the clothes, and saves them: python garments.py <assets of ara3d-data> <work folder> [tunic|maternity|breeches|boots ...]"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy
import cloth as C
import men
import numpy as np
from men import CUT, HALF, REST, Man
from mh import Human
from numpy.linalg import inv


NECK = (0.072, 0.071, 0.012)  # the hole for the neck: half width, half depth, how far forward


def ell(x: np.ndarray, z: np.ndarray, w: np.ndarray, q: np.ndarray, zc: float, n: float = 2.4) -> np.ndarray:
    k = ((np.abs(x) / w) ** n + (np.abs(z - zc) / q) ** n) ** (1 / n)
    return (k - 1) * np.minimum(w, q)


def weights(m: Man, body: np.ndarray, p: np.ndarray) -> np.ndarray:
    """Bone weights for points near the body, from the nearest places on it."""
    from scipy.spatial import cKDTree

    use = np.unique(m.faces)
    d, i = cKDTree(body[use]).query(p, k=6)
    k = 1 / (d + 0.004) ** 2
    return (m.rig.w[use[i]] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)


def step(a: float, b: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def tunic(m: Man, *, hem: float = 0.775, ease: float = 0.011, belt: float = 1.05, flare: float = 1.0) -> dict:
    a = m.pose(CUT)
    g = C.Field(a, m.faces, [-0.64, 0.66, -0.24], [0.64, 1.6, 0.3])
    x, y, z = g.x, g.y, g.z
    arm = step(0.2, 0.3, np.abs(x) + (y - 1.2) * 0.35)
    d = g.smooth(0.013) - ease - 0.002 * arm
    u = np.clip((belt - y) / 0.27, 0, 1)
    skirt = np.maximum(ell(x, z, 0.15 + 0.047 * flare * u, 0.112 + 0.034 * flare * u, 0.012), y - belt - 0.005)
    d = C.smin(d, skirt, 0.04) + 0.004 * np.exp(-(((y - belt) / 0.028) ** 2)) * (np.abs(x) < 0.24)
    o = C.even("tunic", *g.surface(np.maximum(d, hem - 0.07 - y)), 15000)
    C.cut(o, [0, hem, 0], [0, -1, 0])
    C.cut(o, [0, 1.53, 0], [0, 1, 0.55])
    C.neck(o, NECK[0], NECK[1], NECK[2], 1.38)
    for s, k in ((".L", 1), (".R", -1)):
        n = np.array([k * CUT["low"][0], -1, CUT["low"][2]])
        n /= np.linalg.norm(n)
        C.cut(o, m.joint(CUT, "wrist" + s) - n * 0.006, n, 0.25)
    p, f = C.verts(o), C.polys(o)
    w = weights(m, a, p)
    sleeve = w[:, [i for i, n in enumerate(m.rig.names) if n.startswith(("upperarm", "lowerarm", "wrist", "finger", "meta"))]].sum(1)
    pin = ((np.abs(p[:, 1] - belt) < 0.018) & (sleeve < 0.3)) | ((np.hypot(p[:, 0] / NECK[0], (p[:, 2] - NECK[2]) / NECK[1]) < 1.12) & (p[:, 1] > 1.38))
    slack = 0.004 + 0.02 * step(0.3, 0.9, sleeve)
    q = C.hang(p, f, m.faces, [a, m.pose(HALF), m.pose(REST)], pin.astype(float), slack=slack, frames=48, move=30, bend=0.1)
    return {"p": q, "f": f, "w": w, "sleeve": sleeve, "p0": p}


def breeches(m: Man) -> dict:
    a = m.pose(CUT)
    g = C.Field(a, m.faces, [-0.34, 0.36, -0.22], [0.34, 1.12, 0.24])
    x, y, z = g.x, g.y, g.z
    d = g.smooth(0.014) - 0.002 - 0.008 * step(0.49, 0.6, y)
    c = 0.095 + (0.93 - y) * 0.1  # the middle of each thigh
    puff = np.exp(-(((y - 0.7) / 0.11) ** 2))
    side = np.clip((np.abs(x) - c) / 0.08, -0.2, 1)
    d = d - puff * (0.012 + 0.034 * np.clip(side, 0, 1))
    o = C.even("breeches", *g.surface(np.maximum(np.maximum(d, y - 1.09), 0.39 - y)), 9000)
    C.cut(o, [0, 1.06, 0], [0, 1, 0])
    C.cut(o, [0, 0.41, 0], [0, -1, 0])
    p, f = C.verts(o), C.polys(o)
    pin = (p[:, 1] > 1.03) | (p[:, 1] < 0.475)
    q = C.hang(p, f, m.faces, [a, m.pose(HALF), m.pose(REST)], pin.astype(float), slack=0.016, frames=44, move=26, bend=0.08)
    return {"p": q, "f": f, "w": weights(m, a, p)}


def boots(m: Man) -> dict:
    """Cut on the standing man: leather does not hang."""
    how = {**REST, "foot": 0}
    a = m.pose(how)
    g = C.Field(a, m.faces, [-0.24, -0.06, -0.2], [0.24, 0.56, 0.32], 0.005)
    x, y, z = np.abs(g.x), g.y, g.z
    foot = step(0.15, 0.075, y)
    j = m.joint(how, "foot.L")
    cx, cz = j[0], j[2]
    # the last: how wide and how high the boot is from heel (0) to toe (1)
    t = np.clip((z - cz + 0.064) / 0.272, 0, 1)
    at = [0, 0.12, 0.3, 0.45, 0.62, 0.78, 0.9, 1]
    end = np.clip(1 - np.abs(2 * t - 1) ** 9, 1e-4, 1) ** 0.4
    wide = (np.interp(t, at, [0.031, 0.035, 0.034, 0.037, 0.046, 0.0475, 0.043, 0.036])) * end
    high = np.interp(t, at, [0.1, 0.11, 0.115, 0.1, 0.075, 0.058, 0.052, 0.046]) * (0.35 + 0.65 * end)
    mid = cx + np.interp(t, at, [0, 0, -0.001, 0.001, 0.005, 0.007, 0.006, 0.003])
    r = ((np.abs(x - mid) / wide) ** 2.5 + (np.abs(y - 0.012) / high) ** 2.5) ** 0.4
    last = np.maximum((r - 1) * np.minimum(wide, high) * 0.9, np.abs(z - cz - 0.072) - 0.136)
    d = np.where(foot >= 1, 1.0, g.smooth(0.009) - 0.0075 + foot * 0.03)
    d = C.smin(d, last, 0.035)
    crease = np.sin(y * 110 + np.arctan2(x - cx, z - cz) * 1.3) * 0.0022 * np.exp(-(((y - 0.135) / 0.045) ** 2)) + np.sin(y * 60 + np.sin(x * 50)) * 0.0012 * step(0.18, 0.26, y)
    d = C.gaussian_filter(np.maximum(np.maximum(d + crease, 0.012 - y), y - 0.5), 1.0)
    o = C.even("boots", *g.surface(d), 11000)
    C.cut(o, [0, 0.468, 0], [0, 1, -0.12])
    p, f = C.verts(o), C.polys(o)
    w = weights(m, a, p)
    # sole and heel, a little wider than the boot
    e = d
    waist = (z > cz - 0.004) & (z < cz + 0.05)
    gv, gf = g.surface(np.maximum(np.maximum(np.minimum.reduce([np.roll(e, k, 1) for k in (0, -1, -2, -3)]) - 0.004, y - 0.0165), np.where(waist, 0.008 - y, 0.0005 - y)))
    s = C.obj("sole", gv, gf)
    r0, t0 = men.stand(m.h, m.rig, m.v, **how)
    r1, t1 = men.stand(m.h, m.rig, m.v, **REST)

    def out(p: np.ndarray, w: np.ndarray) -> np.ndarray:
        rs = np.array([b @ inv(a) for a, b in zip(r0, r1)])
        ts = np.array([tb - r @ ta for ta, tb, r in zip(t0, t1, rs)])
        return m.rig.skin(p, w, rs, ts)

    sp = C.verts(s)
    sw = np.zeros((len(sp), len(m.rig.names)))
    sw[sp[:, 0] > 0, m.rig.at["foot.L"]] = 1
    sw[sp[:, 0] <= 0, m.rig.at["foot.R"]] = 1
    return {"p": out(p, w), "f": f, "w": w, "sp": out(sp, sw), "sf": C.polys(s), "sw": sw}


def main() -> None:
    root, work, *which = sys.argv[1:]
    Path(work).mkdir(parents=True, exist_ok=True)
    m = Man(Human(Path(root)))
    for name in which or ["tunic", "breeches", "boots"]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        r = {"tunic": tunic, "breeches": breeches, "boots": boots}[name](m)
        r = {k: np.array(v, dtype=object) if k in ("f", "sf") else v for k, v in r.items()}
        np.savez(Path(work) / f"{name}.npz", **r)
        print(name, len(r["p"]), "corners")


if __name__ == "__main__":
    main()
