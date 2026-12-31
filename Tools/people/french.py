"""French uniforms: the horizon blue tunic, the képi, and stripes for the cuffs that a man wears as an extra mesh.

Cut, collar patches, stripes and képi are general knowledge, not checked against a source (UNSOURCED, see docs/lafayette.md).
Built by dress.py and export.py like the others: french_officer, french_mechanic, and galon_caporal, _sergent, _adjudant, _adjudantchef, _officer, _captain.
"""

from __future__ import annotations

import numpy as np
import sew as S

BLUE = {"coat": ("#7d8ea1", 0.95, 0, 1), "legs": ("#76879b", 0.95, 0, 1), "cap": ("#7d8ea1", 0.95, 0, 1), "patch": ("#3d4a63", 0.93, 0, 0.8), "boot": ("#3a2113", 0.38, 0, 0), "belt": ("#57321a", 0.4, 0, 0), "button": ("#8f8a76", 0.42, 1, 0), "brass": ("#a98545", 0.34, 1, 0), "gold": ("#c39a48", 0.42, 0.85, 0), "silver": ("#c4c3bd", 0.4, 0.85, 0), "red": ("#9c2320", 0.7, 0, 0.6), "wool": ("#27304a", 0.95, 0, 0.8), "peak": ("#1f1710", 0.55, 0, 0), "puttee": ("#76879b", 0.96, 0, 1), "sole": ("#17120d", 0.8, 0, 0)}
PAINT = {"french_officer": BLUE, "french_mechanic": {**BLUE, "coat": ("#66768a", 0.95, 0, 1), "legs": ("#5f6e82", 0.95, 0, 1), "puttee": ("#5f6e82", 0.96, 0, 1), "belt": ("#33200f", 0.5, 0, 0)}}
# stuff, how many stripes, how wide each is, and how far it climbs from one side of the arm to the other (metres)
GALONS = {"caporal": ("wool", 2, 0.0085, 0.03), "sergent": ("gold", 1, 0.0095, 0.03), "adjudant": ("silver", 1, 0.0058, 0.0), "adjudantchef": ("gold", 1, 0.0058, 0.0), "officer": ("gold", 1, 0.0058, 0.0), "captain": ("gold", 3, 0.0058, 0.0)}


def coat(w, legs: str) -> None:
    import dress as D

    w.base("coat", "legs", legs)
    c = w.chest
    w.add(S.folded_collar(c, "coat", None, fall=0.044, point=0.014, gap=0.012))

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        y = 0.777 + 0.673 * (v * 0.5 + 0.5)
        return [-0.03 + 0.054 * (u * 0.5 + 0.5), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "coat", front, 0.0036, 8, 80, stiff=4))
    for y in (1.425, 1.36, 1.295, 1.23, 1.165, 1.1, 0.985):
        w.add(S.stud(c, "button", -0.003, y, 0.0095, 0.0046))
    for s in (-1, 1):
        D.pocket(w, "coat", s * 0.087, 0.905, 0.112, 0.15, 0.058, "button", False, tilt=s * 0.05)
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.12, lift=0.004)])


def patches(w) -> None:
    """The darker cloth on the points of the collar. Laid on the collar itself."""
    collar = max((q for q in w.parts if q["m"] == "coat" and "on" not in q and not q.get("whole") and q["p"][:, 1].min() > 1.4), key=lambda q: len(q["p"]))
    on = S.Cloth(collar["p"], collar["f"])
    for s in (-1, 1):
        def where(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
            k = u * 0.5 + 0.5
            return [s * (0.016 + 0.034 * k), 1.468 + 0.0125 * v + 0.012 * k, 0.4], [0, 0, -1]

        w.add(S.sheet(on, "patch", where, 0.0016, 12, 8, stiff=1))
        lie = S.Cloth(w.parts[-1]["p"], w.parts[-1]["f"])
        w.add(mark(lie, s, [(np.sin(k * np.pi / 5) * r - 10, np.cos(k * np.pi / 5) * r) for k, r in enumerate([4.8, 1.9] * 5)], (-10, 0), 0.0013))
        for i in range(4):  # half a wing, pointing back
            y, long = 4.2 - i * 2.4, 13.5 - i * 2.6
            w.add(mark(lie, s, [(-3.5, y - 1), (2 + long * 0.4, y - 0.7), (long, y + 0.8), (2 + long * 0.4, y + 1.2), (-3.5, y + 1)], (0, y), 0.001))


def mark(on: S.Cloth, s: int, rim: list, mid: tuple, lift: float) -> dict:
    """A small flat shape of gold wire on the patch, given in thousandths of a metre from its middle: across and up."""
    p = []
    for high, ring in ((0.0001, rim), (lift, rim), (lift * 1.6, [mid])):
        for x, y in ring:
            k = (x + 17) / 34
            h = on.hit(np.array([s * (0.016 + 0.034 * k), 1.468 + y / 1000 + 0.012 * k, 0.4]), np.array([0, 0, -1.0]))
            p.append(h[0] + h[1] * high)
    n = len(rim)
    f = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [[n + i, n + (i + 1) % n, 2 * n] for i in range(n)]
    p = np.array(p)
    turn = np.cross(p[n + 1] - p[n], p[2 * n] - p[n])[2]
    return S.piece("gold", p, f if turn > 0 else [q[::-1] for q in f])


def officer(w) -> None:
    import dress as D

    coat(w, "boot")
    patches(w)
    c = w.chest
    for s in (-1, 1):
        D.pocket(w, "coat", s * 0.090, 1.243, 0.104, 0.12, 0.048, "button", False, tilt=s * 0.04)
    w.add(S.band(c, "belt", D.BELT, 0.05, 0.0095, 0.006))
    D.buckle(w, "brass", 0.0, D.BELT + 0.006, 0.03, 0.031)
    w.add(D.cross_strap(w))


def mechanic(w) -> None:
    import dress as D

    coat(w, "puttee")
    w.add(S.band(w.chest, "belt", D.BELT, 0.044, 0.0085, 0.006))
    D.buckle(w, "button", 0.0, D.BELT + 0.006, 0.026, 0.027)


def kepi(w) -> None:
    """Straight-sided, a little lower and narrower at the top and leaning forward, with a leather peak and a strap over it."""
    import dress as D

    high, back = 0.088, 0.016

    def top(a: float, t: float) -> tuple[float, float]:
        f = np.cos(a)
        rim = high + back * -f * 0.5
        if t < 0.55:
            k = t / 0.55
            return 1.012 - 0.115 * k + D.ruffle(a, 0.008) * np.sin(np.pi * k), 0.028 + (rim - 0.028) * k
        u = (t - 0.55) / 0.45  # the flat top, sunk a little inside its welt
        return 0.897 * (1 - u) + 0.0, rim - 0.0045 * np.sin(min(1, u * 5) * np.pi / 2) + 0.002 * np.sin(2 * a) * u * (1 - u) * 4

    w.add(D.rim("cap", 0.0, 0.031), D.crown("cap", top, 72, 30), D.peak("peak", 0.044, 0.024))
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    ring = lambda t, k=1.0: np.array([[np.sin(b) * top(b, t)[0] * D.CAP[0] * k, top(b, t)[1], np.cos(b) * top(b, t)[0] * D.CAP[1] * k] for b in a]) + D.HEAD
    w.add(S.tube("cap", ring(0.55), 0.0017, 6, True), S.tube("cap", ring(0.02, 1.004), 0.0011, 6, True))
    q = np.array([[np.sin(b) * D.CAP[0] * 1.03, 0.007 + 0.003 * np.cos(b), np.cos(b) * D.CAP[1] * 1.028] for b in np.linspace(-1.35, 1.35, 40)]) + D.HEAD
    for dy in (-0.0028, 0.0, 0.0028):
        w.add(S.tube("belt", q + [0, dy, 0], 0.0018, 6))
    for s in (-1, 1):
        b = S.lathe("brass", [(0, 0.004), (0.004, 0.0034), (0.0058, 0.0)], 16)
        b["p"] = np.stack([b["p"][:, 1] * s, b["p"][:, 0], b["p"][:, 2]], 1) + D.HEAD + [s * D.CAP[0] * 1.012, 0.008, 0.024]
        w.add(b)


def galon(w, name: str) -> None:
    """Stripes round both cuffs, and for an officer round the képi as well."""
    import dress as D

    stuff, count, wide, climb = GALONS[name.split("_")[1]]
    lie = [q for q in S.cuffs(w.arm, "coat", w.wrist, up=0.12, lift=0.004)]
    on = S.Cloth(np.concatenate([q["p"] for q in lie]), [[i + k for i in f] for q, k in zip(lie, np.cumsum([0] + [len(q["p"]) for q in lie])) for f in q["f"]])
    for s, side in ((".L", 1), (".R", -1)):
        at, d = w.wrist(s)
        e = np.cross(d, [0, 0, 1.0])
        e /= np.linalg.norm(e)
        g = np.cross(d, e)
        for i in range(count):
            def where(u: float, v: float, i: int = i, e: np.ndarray = e, g: np.ndarray = g, at: np.ndarray = at, d: np.ndarray = d, side: int = side) -> tuple[np.ndarray, np.ndarray]:
                a = u * np.pi
                r = np.sin(a) * e + np.cos(a) * g
                return at + d * (0.034 + i * wide * 1.65 + v * wide / 2 + climb * r[0] * side * 0.5) + r * 0.085, -r

            w.add({**S.sheet(on, stuff, where, 0.0014, 64, 3, True, 0), "on": "arm"})
            if "adjudant" in name:  # a line of red silk along the middle: neither a sergeant's stripe nor an officer's
                w.add({**S.sheet(on, "red", lambda u, v, where=where: where(u, v * 0.3), 0.0019, 64, 3, True, 0), "on": "arm"})
    if name.endswith(("officer", "captain")):
        a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
        for i in range(count):
            for dy in (-0.0011, 0.0011):
                k = 0.1 + i * 0.13
                q = np.array([[np.sin(b) * (1.017 - 0.115 * k) * D.CAP[0], 0.028 + 0.06 * k - 0.008 * np.cos(b) * k + dy, np.cos(b) * (1.017 - 0.115 * k) * D.CAP[1]] for b in a]) + D.HEAD
                w.add(S.tube(stuff, q, 0.0013, 6, True))
