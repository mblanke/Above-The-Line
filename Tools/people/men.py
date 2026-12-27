"""The man every uniform is cut for, and the ways he stands."""

from __future__ import annotations

import numpy as np
from mh import Human, Rig, between, turn

BODY = {"age": 0.06, "muscle": 0.1, "weight": -0.25}


def ground(h: Human, v: np.ndarray) -> np.ndarray:
    v = v * 0.1
    v[:, 1] -= v[h.a["regions"] != 255][:, 1].min()
    return v


def stand(h: Human, rig: Rig, v: np.ndarray, up: tuple, low: tuple, hand: tuple, leg: float, foot: float = 0.0, curl: float = 0.0, twist: float = 0.0, drop: float = 0.0, chin: float = 0.0) -> tuple[np.ndarray, np.ndarray]:
    """Directions for the left side; the right side mirrors them. foot: how far the toes point out, degrees."""
    dirs, tw = {}, {}
    for s, k in ((".L", 1), (".R", -1)):
        dirs["upperarm01" + s] = [k * up[0], up[1], up[2]]
        dirs["lowerarm01" + s] = [k * low[0], low[1], low[2]]
        dirs["wrist" + s] = [k * hand[0], hand[1], hand[2]]
        dirs["upperleg01" + s] = [k * leg, -1, 0.0]
        dirs["lowerleg01" + s] = [k * leg, -1, -0.03]
        tw["lowerarm01" + s] = k * twist
    rs, ts = rig.aim(v, dirs, tw, {"clavicle" + s: turn([0, 0, 1], -k * drop) for s, k in ((".L", 1), (".R", -1))} | {"neck01": turn([1, 0, 0], -chin), "head": turn([1, 0, 0], chin * 0.9)})
    j = rig.joints(v)
    fix = {}
    for s, k in ((".L", 1), (".R", -1)):
        i = rig.at["foot" + s]
        p = rig.parent[i]
        fix["foot" + s] = turn([0, 1, 0], k * foot)
        at = rs[p] @ j[i] + ts[p]
        rs[i] = fix["foot" + s]
        ts[i] = at - rs[i] @ j[i]
    if curl:
        for s in (".L", ".R"):
            for f in range(1, 6):
                r0 = None
                for b in range(1, 4):
                    i = rig.at[f"finger{f}-{b}{s}"]
                    p = rig.parent[i]
                    if r0 is None:
                        a = rs[rig.at["wrist" + s]] @ (j[rig.at["finger2-1" + s]] - j[rig.at["finger5-1" + s]])
                        r0 = a if s == ".L" else -a
                    r = turn(r0, (curl if f > 1 else curl * 0.5) * (1.0 if b > 1 else 0.7) * (0.8 + 0.12 * f)) @ rs[p]
                    at = rs[p] @ j[i] + ts[p]
                    rs[i], ts[i] = r, at - r @ j[i]
    return rs, ts


CUT = {"up": (0.75, -1, 0), "low": (0.75, -1, 0.1), "hand": (0.75, -1, 0.12), "leg": 0.1}
HALF = {"up": (0.4, -1, 0), "low": (0.36, -1, 0.1), "hand": (0.36, -1, 0.1), "leg": 0.05, "foot": 12}
REST = {"up": (0.155, -1, -0.02), "low": (0.045, -1, 0.13), "hand": (0.02, -1, 0.1), "leg": 0.0, "foot": 22, "curl": 14, "drop": 7, "chin": 11}


class Man:
    def __init__(self, h: Human, **k: float):
        self.h, self.rig = h, Rig(h)
        self.v = ground(h, h.shape(**{**BODY, **k}))
        self.faces = h.faces[(h.a["regions"][h.faces] != 255).all(1)]

    def pose(self, how: dict) -> np.ndarray:
        return self.rig.skin(self.v, self.rig.w, *stand(self.h, self.rig, self.v, **how))

    def joint(self, how: dict, name: str) -> np.ndarray:
        rs, ts = stand(self.h, self.rig, self.v, **how)
        i = self.rig.at[name]
        return rs[i] @ self.rig.joints(self.v)[i] + ts[i]
