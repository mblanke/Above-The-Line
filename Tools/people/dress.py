"""Puts whole uniforms together from the hung cloth and the sewn pieces.

python dress.py <assets of ara3d-data> <work folder> <name>
"""

from __future__ import annotations

import sys
from pathlib import Path

import folds
import french as F
import german as G
import numpy as np
import sew as S
import tailor
from garments import NECK
from men import REST, Man
from mh import Human, turn
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree


def smooth(w: np.ndarray, f: list, times: int) -> np.ndarray:
    """Spreads the pull of each bone over the cloth round it, so that a joint bends in a curve."""
    e = np.unique(np.sort(np.concatenate([np.stack([q, np.roll(q, -1)], 1) for q in (np.asarray(q, int) for q in f)]), 1), axis=0)
    e = np.concatenate([e, e[:, ::-1]])
    n = len(w)
    a = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr()
    k = np.asarray(a.sum(1)).clip(1)
    for _ in range(times):
        w = w * 0.4 + 0.6 * (a @ w) / k
    return w


def nape(t: dict, up: float = 1.492) -> dict:
    """The neck of the coat is cut low behind. Sews in the missing cloth, up to where the collar covers it."""
    p, f = t["p"], [list(q) for q in t["f"]]
    seen = {(a, b) for q in f for a, b in zip(q, q[1:] + q[:1])}
    edge = [(b, a) for a, b in seen if (b, a) not in seen and p[[a, b], 1].min() > 1.38 and p[[a, b], 2].max() < -0.01]
    low = sorted({i for e in edge for i in e})
    rows, n = 4, len(p)
    place = {v: i for i, v in enumerate(low)}
    a = p[low]
    after = dict(edge)  # the cut edge runs to and fro: the new cloth is spread evenly along it, or it would fold over itself
    chain = [next(v for v in after if v not in set(after.values()))]
    while chain[-1] in after:
        chain.append(after[chain[-1]])
    even = np.empty(len(low))
    even[[place[v] for v in chain]] = np.linspace(p[chain[0], 0], p[chain[-1], 0], len(chain))
    x = np.clip(even / (NECK[0] + 0.004), -0.98, 0.98)
    top = np.c_[even, np.maximum(a[:, 1], up), NECK[2] - (NECK[1] + 0.002) * np.sqrt(1 - x * x)]
    new = np.concatenate([a + (top - a) * k / rows for k in range(1, rows + 1)])
    at = lambda v, k: v if k == 0 else n + (k - 1) * len(low) + place[v]
    f += [[at(a, k), at(b, k), at(b, k + 1), at(a, k + 1)] for a, b in edge for k in range(rows)]
    out = {k: np.concatenate([t[k]] + [t[k][low]] * rows) for k in ("w", "sleeve")}
    q = np.concatenate([p, new]).astype(float)
    pairs = np.array([e for c in f for e in zip(c, c[1:] + c[:1])])
    pairs = np.concatenate([pairs, pairs[:, ::-1]])
    many = np.maximum(np.bincount(pairs[:, 0], minlength=len(q)), 1)[:, None]
    loose = np.zeros(len(q))
    loose[low] = loose[n : n + (rows - 1) * len(low)] = 1
    for _ in range(3):  # fading out over the old cloth below the seam
        loose = np.maximum(loose, 0.7 * np.bincount(pairs[:, 0], loose[pairs[:, 1]] > 0.3, len(q)).clip(0, 1) * (np.arange(len(q)) < n))
    loose[n + (rows - 1) * len(low) :] = 0
    for _ in range(30):
        mean = np.stack([np.bincount(pairs[:, 0], q[pairs[:, 1], k], len(q)) for k in range(3)], 1) / many
        q += (mean - q) * (0.6 * loose)[:, None]
    return {**out, "p": q.astype(p.dtype), "f": f}


class Work:
    def __init__(self, root: str, work: str):
        self.m = Man(Human(Path(root)))
        self.g = {n: np.load(Path(work) / f"{n}.npz", allow_pickle=True) for n in ("tunic", "breeches", "boots")}
        joint = lambda n: self.m.joint(REST, n)
        t = self.g["tunic"] = folds.coat(nape(self.g["tunic"]), joint)
        self.g["breeches"], self.g["boots"] = (folds.breeches(self.g["breeches"], joint), folds.boots(self.g["boots"], joint))
        self.narrow()
        self.p, self.f = t["p"], [list(q) for q in t["f"]]
        arm = t["sleeve"] > 0.45
        self.chest = S.Cloth(self.p, [q for q in self.f if not arm[q].any()])
        self.all = S.Cloth(self.p, self.f)
        self.arm = S.Cloth(self.p, [q for q in self.f if (t["sleeve"][q] > 0.6).all()])
        self.body = self.m.pose(REST)
        # near the neck the coat stays with the back, or a raised arm would pull the collar and the straps apart
        names = self.m.rig.names
        pull = np.array([n.startswith(("shoulder", "upperarm")) for n in names])
        near = np.clip((0.165 - np.abs(self.p[:, 0])) / 0.05, 0, 1) * (t["sleeve"] < 0.5)
        # nor does the side of the coat hang on the arm beside it, or on the hand: from the ribs down it is the trunk's
        limb = np.array([n.startswith(("shoulder", "upperarm", "lowerarm", "wrist", "finger", "meta")) for n in names])
        w = t["w"].copy()
        low = tailor.step(1.19, 1.11, self.p[:, 1]) * (t["sleeve"] < 0.5)
        gone = (w[:, limb] * low[:, None]).sum(1)
        w[:, limb] *= 1 - low[:, None]
        w[:, names.index("spine03" if "spine03" in names else "spine01")] += gone
        gone = (w[:, pull] * near[:, None]).sum(1)
        w[:, pull] *= 1 - near[:, None]
        w[:, names.index("spine01")] += gone
        # as wide a curve as at the shoulder would make a hose of the arm: at the elbow it bends within a hand's breadth
        tight = smooth(w, self.f, 90)
        self.soft = smooth(tight, self.f, 40)
        for s in (".L", ".R"):
            a, b = joint("upperarm01" + s), joint("lowerarm01" + s)
            along = (self.p - a) @ (b - a) / ((b - a) @ (b - a))  # 0 at the shoulder, 1 at the elbow
            k = np.clip((along - 0.42) / 0.3, 0, 1) * np.clip((t["sleeve"] - 0.6) / 0.3, 0, 1) * (self.p[:, 0] * a[0] > 0)
            k = (k * k * (3 - 2 * k))[:, None]
            self.soft = self.soft * (1 - k) + tight * k
        # a sleeve belongs to the forearm: pulled along by the hand, its end would gape on one side as soon as the wrist bends
        for s in (".L", ".R"):
            hand = np.array([n.startswith(("wrist", "finger", "meta")) and n.endswith(s) for n in names])
            self.soft[:, names.index("lowerarm02" + s)] += 0.8 * self.soft[:, hand].sum(1)
            self.soft[:, hand] *= 0.2
        # The skirt goes with both legs, in front and behind with each by half: no jump in the middle, where the buttons are. And it hangs on four bones only, all that the game keeps for a corner:
        # from more than four it would drop now one, now another, and the front would jump sideways where it does
        trunk = (t["sleeve"] < 0.42) & (self.p[:, 1] < 1.2)
        give = lambda n, to: self._hand(trunk, np.array([q.startswith(n) for q in names]), names.index(to))
        give("pelvis", "spine05")
        legs = np.array([n.startswith(("upperleg", "lowerleg")) for n in names])
        both, side = self.soft[:, legs].sum(1), tailor.step(-0.16, 0.16, self.p[:, 0])
        self.soft[np.ix_(trunk, legs)] = 0
        for n, k in (("upperleg01.L", side), ("upperleg01.R", 1 - side)):
            self.soft[trunk, names.index(n)] = (both * k)[trunk]
        low = trunk & (self.p[:, 1] < tailor.BELT - 0.05)
        self._hand(low, np.array([n in ("spine01", "spine02", "spine03") for n in names]), names.index("spine04"))
        self.parts: list[dict] = []

    def _hand(self, where: np.ndarray, bones: np.ndarray, to: int) -> None:
        """Gives one bone what others pull."""
        gone = self.soft[:, bones].sum(1) * where
        self.soft[np.ix_(where, bones)] = 0
        self.soft[:, to] += gone

    def narrow(self) -> None:
        """The sleeve closes in towards the wrist and ends there, inside its cuff. As it was hung it ran on over the back of the hand."""
        t = self.g["tunic"]
        p, gone = t["p"].astype(float).copy(), np.zeros(len(t["p"]), bool)
        for s, k in ((".L", 1), (".R", -1)):
            at, d = self.wrist(s)
            mine = (t["sleeve"] > 0.6) & (p[:, 0] * k > 0)
            q = p - at
            far = -(q @ d)  # beyond the wrist
            u = np.clip((far + 0.085) / 0.08, 0, 1)
            out = q + far[:, None] * d
            p = np.where(mine[:, None], p - out * (0.17 * u * u * (3 - 2 * u))[:, None], p)
            gone |= mine & (far > -0.022)
        t["p"] = p
        self.shown = [list(q) for q in t["f"] if not gone[list(q)].any()]  # the rest stays for what is laid on it: the cuff is cut along the whole sleeve

    def wrist(self, s: str) -> tuple[np.ndarray, np.ndarray]:
        a, b = self.m.joint(REST, "wrist" + s), self.m.joint(REST, "lowerarm01" + s)
        return a, (b - a) / np.linalg.norm(b - a)

    def add(self, *q: dict | list) -> None:
        for x in q:
            self.parts += x if isinstance(x, list) else [x]

    def under(self, p: np.ndarray, room: float = 0.007) -> np.ndarray:
        """Keeps the breeches inside the skirt of the coat: the two were hung apart, and the wide thighs would show through."""
        p = p.copy()
        for i in np.flatnonzero(p[:, 1] > 0.735):
            c, m = self.chest.near(p[i])
            m = m if m @ (c - [np.clip(c[0], -0.07, 0.07), c[1], 0]) > 0 else -m
            deep = room * np.clip((p[i, 1] - 0.735) / 0.03, 0, 1) + 0.016 * tailor.step(0.785, 0.85, p[i, 1])  # well inside where nobody sees it: the seat of a leaning man came through his coat
            over = (p[i] - c) @ m + deep
            if 0 < over < 0.06:
                p[i] -= m * over * np.clip((p[i, 1] - 0.735) / 0.03, 0, 1)
        return p

    def tuck(self) -> None:
        """The legs of the breeches go down into the boots and move with them: hung outside, their hem stood open behind a bent knee."""
        g, b = self.g["breeches"], self.g["boots"]
        p, q = g["p"].astype(float), b["p"]
        i = np.flatnonzero(p[:, 1] < 0.52)
        shaft = np.flatnonzero(q[:, 1] > 0.36)
        _, k = cKDTree(q[shaft]).query(p[i], k=8)
        near = shaft[k]
        t = np.clip((0.515 - p[i, 1]) / 0.045, 0, 1)
        t = (t * t * (3 - 2 * t))[:, None]
        mid = np.array([[np.sign(x) * q[shaft][np.sign(q[shaft][:, 0]) == np.sign(x), 0].__abs__().mean(), 0, q[shaft][:, 2].mean()] for x in p[i, 0]])
        out = (p[i] - mid) * [1, 0, 1]
        far = np.linalg.norm(out, axis=1, keepdims=True)
        rim = np.linalg.norm((q[near] - mid[:, None]) * [1, 0, 1], axis=2).min(1)[:, None] - 0.005
        g["p"] = p.copy()
        g["p"][i] = p[i] + out / far * (np.minimum(far, rim) - far) * t
        g["w"] = g["w"].copy()
        g["w"][i] = g["w"][i] * (1 - t) + b["w"][near].mean(1) * t

    def base(self, coat: str, legs: str, boot: str) -> None:
        self.g["breeches"] = {**self.g["breeches"], "p": self.under(self.g["breeches"]["p"])}
        self.tuck()
        for n, mat in (("tunic", coat), ("breeches", legs), ("boots", boot)):
            g = self.g[n]
            self.add({**S.piece(mat, g["p"], self.shown if n == "tunic" else [list(q) for q in g["f"]]), "whole": True, "w": self.soft if n == "tunic" else smooth(g["w"], g["f"], 48 if n == "breeches" else 12)})
        t = self.g["tunic"]
        for q in S.seam(self.all, t["sleeve"], 0.42, coat):  # not under the arm: there it would hang torn as soon as the arm is raised
            low = q["p"][:, 1].min() + 0.15  # nor far down the back: under a raised arm the line looked like a patch
            ring = q["p"].reshape(-1, 7, 3)  # it runs out thin: a seam that stops short looks like a tear
            mid = ring.mean(1, keepdims=True)
            thin = np.clip((mid[..., 1:2] - low) / 0.06, 0, 1)
            q["p"] = (mid + (ring - mid) * thin).reshape(-1, 3)
            self.add({**q, "f": [k for k in q["f"] if q["p"][list(k), 1].min() > low], "on": "seam"})
        back = S.lay(self.chest, [[0, y, -0.4] for y in np.linspace(1.47, tailor.HEM + 0.004, 70)], -0.0002, (0, 0, 1))  # the seam down the middle of the back
        self.add({**S.tube(coat, back, 0.0010, 6), "back": True})
        a = np.linspace(-np.pi, np.pi, 120, endpoint=False)  # the hem is turned in: it has a thickness, and a shadow of its own
        ring = [self.chest.hit(np.array([np.sin(b) * 0.4, tailor.HEM + 0.004, np.cos(b) * 0.4]), np.array([-np.sin(b), 0, -np.cos(b)])) for b in a]
        self.add(S.tube(coat, np.array([h[0] - [0, 0.003, 0] for h in ring if h]), 0.0021, 6, True))
        g = self.g["boots"]
        self.add({**S.piece("sole", g["sp"], [list(q) for q in g["sf"]]), "w": g["sw"]})

    def weights(self) -> None:
        """What is sewn on moves with the cloth below it. A sleeve hangs close to the side, so each piece is told which of the two it is on."""
        t = self.g["tunic"]
        s = t["sleeve"]
        where = {k: np.flatnonzero(m) for k, m in (("body", s < 0.42), ("arm", s > 0.6), ("seam", s > -1))}
        tree = {k: cKDTree(t["p"][i]) for k, i in where.items()}
        for q in self.parts:
            if "w" not in q:
                on = q.get("on", "body")
                d, i = tree[on].query(q["p"], k=14)
                k = np.exp(-(((d - d[:, :1]) / 0.016) ** 2))
                q["w"] = (self.soft[where[on][i]] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)


def hands_and_head(w: Work) -> None:
    m, f = w.m, w.m.faces
    hand = m.rig.w[:, [i for i, n in enumerate(m.rig.names) if n.startswith(("wrist", "finger", "meta"))]].sum(1)
    k = (hand[f] > 0.02).any(1)
    w.add({**S.piece("skin", w.body, f[k].tolist()), "w": m.rig.w})


BELT = 1.05


def pocket(w: Work, mat: str, x: float, y: float, wide: float, high: float, flap: float, button: str | None, pleat: bool = True, tilt: float = 0.0) -> None:
    """On the skirt x + wide / 2 has to stay under 0.145: beyond that the coat turns away to the side and the pocket would be torn over its folds."""
    c = w.chest
    w.add(S.flat(c, mat, x + np.sin(tilt) * flap * 0.34, y - flap * 0.34, wide, high - flap * 0.68, 0.0048, tilt, n=16, stiff=16, taut=7))  # it ends just under the flap, or it would come through it
    if pleat:
        w.add(S.flat(c, mat, x, y - 0.004, wide * 0.3, high * 0.96, 0.0066, tilt, n=8, stiff=12))

    def point(u: float, v: float) -> tuple[float, float]:
        return 0, -0.012 * (1 - abs(u)) * (0.5 - v * 0.5)

    w.add(S.flat(c, mat, x, y + high / 2 - flap * 0.28, wide * 1.06, flap, 0.0082, tilt, point, n=16, stiff=16, taut=7))
    if button:
        w.add(S.stud(c, button, x + 0.0 + np.sin(tilt) * 0.03, y + high / 2 - flap * 0.72, 0.0078, 0.0092))


def german_officer(w: Work) -> None:
    w.base("coat", "legs", "boot")
    c = w.chest
    w.add(S.folded_collar(c, "coat", "piping", fall=0.046, point=0.016, gap=0.012))
    top, foot, x0 = 1.452, 0.777, -0.03

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        y = foot + (top - foot) * (v * 0.5 + 0.5)
        return [x0 + (0.052 + 0.004 * np.sin(y * 9)) * (u * 0.5 + 0.5), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "coat", front, 0.0036, 8, 90, stiff=4))
    q = w.parts[-1]["p"].reshape(-1, 98, 3)
    w.add(S.tube("piping", q[3, 4:-4] + [0, 0, 0.0004], 0.00125, 6))  # a man's coat closes left over right
    for y in np.linspace(1.425, 1.09, 6).tolist() + [1.0, 0.925]:
        w.add(S.stud(c, "button", -0.004, y, 0.0098, 0.0046))
    for s in (-1, 1):

        def slant(u: float, v: float, s: int = s) -> tuple[float, float]:
            return 0, 0.007 * np.cos(u * np.pi) * (v < 0)

        w.add(S.flat(c, "coat", s * 0.088, 0.955, 0.112, 0.056, 0.0046, s * 0.12, slant, n=12, stiff=14))

        officer_strap(w, s)
    w.add(S.band(c, "belt", BELT, 0.045, 0.0085, 0.006))
    buckle(w, "button", 0.0, BELT + 0.006, 0.03, 0.026)
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.125, lift=0.0042, trim="piping")])


def officer_strap(w: Work, s: int) -> None:
    def strap(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
        r = 1 - 0.55 * max(0, -u - 0.72) / 0.28
        return [s * (0.128 + u * 0.05), 1.7, 0.017 - s * v * 0.0215 * r], [0, -1, 0]

    w.add(S.sheet(w.all, "board", strap, 0.0052, 16, 10, stiff=16))

    def under(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
        r = 1 - 0.5 * max(0, -u - 0.72) / 0.28
        return [s * (0.128 + u * 0.0525), 1.7, 0.017 - s * v * 0.0245 * r], [0, -1, 0]

    w.add(S.sheet(w.all, "piping", under, 0.003, 16, 10, stiff=16))
    w.add(S.stud(w.chest, "button", 0, 0, 0.0075, 0.0078, (0, -1, 0), np.array([s * 0.09, 1.7, 0.017])))
    w.add(cords(w.parts[-3], s))


def cords(board: dict, s: int) -> list[dict]:
    """The flat silver cords of a company officer's strap: laid side by side from the shoulder seam, round the button and back, with dark flecks."""
    on, out = S.Cloth(board["p"], board["f"]), []
    x0, x1, r = 0.1765, 0.0965, 0.00205
    for k in range(4):
        h = 0.0024 + k * 0.0049
        a = np.linspace(-np.pi / 2, np.pi / 2, 9 + 4 * k)
        line = [(x, -h) for x in np.linspace(x0, x1, 26)] + [(x1 - 0.55 * h * np.cos(b), h * np.sin(b)) for b in a[1:-1]] + [(x, h) for x in np.linspace(x1, x0, 26)]
        p = S.lay(on, [[s * x, 1.7, 0.017 + z] for x, z in line], 0.0011, (0, -1, 0))
        out.append(S.tube("cord", p, r, 7))
        far = np.r_[0, np.linalg.norm(np.diff(p, axis=0), axis=1).cumsum()]
        for j, t in enumerate(np.arange(0.003 + 0.0016 * (k % 2), far[-1] - 0.003, 0.0048)):  # the twist of the cord, and every fourth turn a dark thread
            stuff = "fleck" if j % 4 == k % 2 * 2 else "twist"
            out.append(S.tube(stuff, np.stack([np.interp([t, t + 0.0005, t + 0.001], far, p[:, i]) for i in range(3)], 1), r + 0.00008, 7))
    return out


def buckle(w: Work, mat: str, x: float, y: float, a: float, b: float) -> None:
    h, _ = w.chest.hit(np.array([x, y, 0.4]), np.array([0, 0, -1.0]))
    path = []
    for t in np.linspace(0, 2 * np.pi, 44, endpoint=False):
        c, s = np.cos(t), np.sin(t)
        k = (abs(c) ** 7 + abs(s) ** 7) ** (-1 / 7)
        path.append([x + a * c * k, y + b * s * k, h[2] + 0.0145])
    w.add(S.tube(mat, path, 0.0024, 8, True), S.tube(mat, [[x, y, h[2] + 0.0155], [x + a * 0.5, y, h[2] + 0.0165], [x + a, y, h[2] + 0.0165]], 0.002, 8))


def british_officer(w: Work) -> None:
    w.base("coat", "legs", "boot")
    c = w.chest
    low = 1.285  # where the lapels meet
    under_collar(next(q for q in w.parts if q["m"] == "coat" and q.get("whole")))

    def opening(y: float) -> float:
        return max(0.0, (y - low) / (1.47 - low)) * 0.062

    def shirt(u: float, v: float) -> tuple[list[float], list[float]]:
        y = low + (1.475 - low) * (v * 0.5 + 0.5)
        return [u * min(0.05, opening(y) + 0.008), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "shirt", shirt, 0.0022, 14, 22, stiff=8))
    w.add([{**q, "whole": True} for q in S.folded_collar(c, "shirt", None, fall=0.027, point=0.024, gap=0.05, neck=(0.0635, 0.068, 0.017), top=(0.0615, 0.065, 0.014), high=(1.482, 1.53, 1.536), spread=0.012, rest=0.13, clear=0.004)])

    def tie(u: float, v: float) -> tuple[list[float], list[float]]:
        y = low - 0.012 + (1.468 - low + 0.012) * (v * 0.5 + 0.5)
        return [u * (0.0165 + 0.015 * (1 - (v * 0.5 + 0.5))), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "tie", tie, 0.0105, 10, 20, stiff=10))
    h, _ = c.near(np.array([0, 1.452, 0.12]))
    knot = S.lathe("tie", [(0.0003, -0.0155), (0.0085, -0.015), (0.0098, -0.012), (0.0125, 0.0), (0.0148, 0.0095), (0.0142, 0.0135), (0.0003, 0.0145)], 24, 1, 0.55)
    knot["p"] = knot["p"] @ np.array([[1, 0, 0], [0, 0.94, 0.34], [0, -0.34, 0.94]]).T.T + h + [0, 0.013, 0.0095]
    w.add(knot)
    for s in (1, -1):

        def edge(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:  # the lapel: from its fold line out to its point
            t = v * 0.5 + 0.5
            y = low - 0.012 + (1.452 - low + 0.012) * t
            wide = 0.012 + 0.066 * np.clip(t / 0.74, 0, 1) ** 0.85 * (1 - 0.35 * np.clip((t - 0.86) / 0.14, 0, 1))
            k = u * 0.5 + 0.5
            return [s * (opening(y) + 0.002 + wide * k), y + 0.016 * k * np.clip((t - 0.4) / 0.5, 0, 1), 0.4], [0, 0, -1]

        w.add(S.sheet(c, "coat", edge, 0.0078, 14, 26, stiff=8))
    w.add({**yoke(), "whole": True})
    collar = turned_collar(w)
    w.add(collar)

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        y = 0.777 + (low + 0.012 - 0.777) * (v * 0.5 + 0.5)
        return [-0.03 + 0.055 * (u * 0.5 + 0.5), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "coat", front, 0.0038, 8, 60, stiff=4))
    for y in (1.262, 1.19, 1.118, 0.985):
        w.add(S.stud(c, "button", -0.002, y, 0.0105, 0.0052))
    for s in (-1, 1):
        pocket(w, "coat", s * 0.090, 1.243, 0.104, 0.125, 0.05, "button", tilt=s * 0.04)
        pocket(w, "coat", s * 0.087, 0.9, 0.112, 0.165, 0.062, "button", False, tilt=s * 0.05)

        def strap(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
            r = 1 - 0.6 * max(0, -u - 0.75) / 0.25
            return [s * (0.135 + u * 0.047), 1.7, 0.015 - s * v * 0.0215 * r], [0, -1, 0]

        w.add(S.sheet(w.all, "coat", strap, 0.0045, 16, 8, stiff=16))
        w.add(S.stud(c, "button", 0, 0, 0.0075, 0.0052, (0, -1, 0), np.array([s * 0.104, 1.7, 0.015])))
    w.add(S.band(c, "belt", BELT, 0.054, 0.0095, 0.006))
    buckle(w, "brass", 0.0, BELT + 0.006, 0.03, 0.033)
    w.add(S.stud(c, "brass", 0.052, BELT + 0.004, 0.005, 0.0108))
    w.add(cross_strap(w))
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.105, lift=0.004)])


OPEN = {"neck": (0.079, 0.082, 0.012), "top": (0.076, 0.079, 0.0105), "high": (1.462, 1.513, 1.518)}  # the collar of an open coat


def under_collar(q: dict, down: float = 0.009) -> None:
    """An open coat ends below the fold of its collar: left as high as the closed coats have it, its raw edge would look out over the collar."""
    p = q["p"]
    (rx, rz, mid), high = OPEN["neck"], OPEN["high"]
    far = np.hypot(p[:, 0] / rx, (p[:, 2] - mid) / rz)
    ahead = (p[:, 2] - mid) / rz / np.maximum(far, 1e-6)
    crest = high[1] + (high[0] - high[1]) * np.maximum(ahead, 0) ** 1.3 + (high[2] - high[1]) * np.maximum(-ahead, 0)
    over = np.maximum(p[:, 1] - (crest - down), 0) * np.clip((1.3 - far) / 0.15, 0, 1)
    q["p"] = p - np.outer(over, [0, 1, 0])


def yoke() -> dict:
    """The shirt between its own collar and that of the coat, over the slope of the neck."""
    n, m = 72, 6
    a = np.arange(n) / n * 2 * np.pi
    ahead, behind = np.maximum(np.cos(a), 0), np.maximum(-np.cos(a), 0)

    def ring(rx: float, rz: float, mid: float, y: tuple) -> np.ndarray:
        return np.stack([np.sin(a) * rx, y[1] + (y[0] - y[1]) * ahead**1.3 + (y[2] - y[1]) * behind, np.cos(a) * rz + mid], 1)

    high = OPEN["high"]
    inner, outer = ring(0.0632, 0.0667, 0.0145, (1.464, 1.5265, 1.532)), ring(0.0775, 0.0805, 0.011, tuple(y + 0.0015 for y in high))
    t = np.linspace(0, 1, m)[None, :, None]
    p = inner[:, None] * (1 - t) + outer[:, None] * t + np.array([0, 0.005, 0]) * np.sin(np.pi * t)
    return S.piece("shirt", p, S.grid(p, True))


def turned_collar(w: Work) -> list[dict]:
    """The collar of an open coat: round the neck, meeting the lapels below the throat."""
    q = S.folded_collar(w.chest, "coat", None, fall=0.05, point=0.012, gap=0.62, stand=0.04, **OPEN)
    return q


def cross_strap(w: Work) -> dict:
    """Sam Browne: over the right shoulder, down to the belt at the left hip, front and back. It ends there."""
    n = np.array([0.845, 0.535, 0.0])  # across the strap
    d1, d2 = np.array([0, 0, 1.0]), np.cross([0, 0, 1.0], n)

    mid = np.array([0.02, 1.255, 0.01])

    def where(u: float, v: float) -> tuple[np.ndarray, np.ndarray]:
        a = u * np.pi
        r = np.cos(a) * d1 + np.sin(a) * d2
        return mid + r * 0.5 + n * v * 0.0125, -r

    q = S.sheet(w.all, "belt", where, 0.0195, 140, 3, True, stiff=14)
    p = q["p"]
    out = (p - [0, 0, tailor.MID]) * [1, 0, 1]
    deep = 0.0125 * tailor.step(BELT + 0.07, BELT + 0.03, p[:, 1])  # its ends go in behind the belt
    for i in np.flatnonzero(deep > 0):  # but not into the coat
        deep[i] = min(deep[i], max(0, np.linalg.norm(p[i] - w.chest.near(p[i])[0]) - 0.002))
    q["p"] = p - out / np.linalg.norm(out, axis=1, keepdims=True) * deep[:, None]
    return {**q, "f": [f for f in q["f"] if p[list(f), 1].min() > BELT + 0.012]}


def crossed(w: Work, edge: list, foot: float = 0.777) -> None:
    """The front of a jacket that wraps over to the man's right, its buttons hidden. edge: (height, how far across) from the throat down."""
    y, x = np.array(edge)[::-1].T

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        h = foot + (y[-1] - foot) * (v * 0.5 + 0.5)
        far = np.interp(h, y, x)
        return [far + (0.07 - far) * (u * 0.5 + 0.5), h, 0.4], [0, 0, -1]

    q = S.sheet(w.chest, "coat", front, 0.0062, 26, 90, stiff=4)
    k = tailor.step(-0.035, 0.065, q["p"][:, 0])  # the near side runs into the coat without a step, and takes the light as the coat does
    q["p"] = q["p"] - np.outer(0.0082 * k, [0, 0, 1])
    q["melt"] = tailor.step(-0.045, 0.02, q["p"][:, 0])
    w.add(q)


MATERNITY = [(1.462, -0.02), (1.44, -0.05), (1.41, -0.078), (1.37, -0.094), (1.30, -0.1), (1.22, -0.096), (1.13, -0.078), (1.05, -0.055), (0.95, -0.046), (0.785, -0.042)]


def straps_plain(w: Work) -> None:
    for s in (-1, 1):

        def strap(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
            r = 1 - 0.6 * max(0, -u - 0.75) / 0.25
            return [s * (0.135 + u * 0.045), 1.7, 0.015 - s * v * 0.02 * r], [0, -1, 0]

        w.add(S.sheet(w.all, "coat", strap, 0.0042, 14, 8, stiff=16))
        w.add(S.stud(w.chest, "button", 0, 0, 0.0068, 0.0048, (0, -1, 0), np.array([s * 0.104, 1.7, 0.015])))


def mechanic_coat(w: Work) -> None:
    """The jacket of the Royal Flying Corps, wrapped over to one side with its buttons hidden, and called the maternity jacket: a high collar, no pockets on the chest, two below."""
    w.base("coat", "legs", "puttee")
    c = w.chest
    w.add(S.folded_collar(c, "coat", None, fall=0.04, point=0.018, gap=0.012))
    crossed(w, MATERNITY)
    for s in (-1, 1):
        pocket(w, "coat", s * 0.087, 0.91, 0.112, 0.15, 0.052, "button", False, tilt=s * 0.05)
    straps_plain(w)
    w.add(S.band(c, "belt", BELT, 0.046, 0.0085, 0.006))
    buckle(w, "brass", 0.0, BELT + 0.006, 0.026, 0.03)
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.1, lift=0.0035)])
    laces(w)


def british_early(w: Work) -> None:
    """An officer in the same jacket, with cap, Sam Browne belt and high boots."""
    w.base("coat", "legs", "boot")
    c = w.chest
    w.add(S.folded_collar(c, "coat", None, fall=0.043, point=0.02, gap=0.012))
    crossed(w, MATERNITY)
    for s in (-1, 1):
        pocket(w, "coat", s * 0.087, 0.905, 0.112, 0.155, 0.055, "button", False, tilt=s * 0.05)
    straps_plain(w)
    w.add(S.band(c, "belt", BELT, 0.054, 0.0095, 0.006))
    buckle(w, "brass", 0.0, BELT + 0.006, 0.03, 0.033)
    w.add(S.stud(c, "brass", 0.052, BELT + 0.004, 0.005, 0.0108))
    w.add(cross_strap(w))
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.1, lift=0.0035)])


def german_bluse(w: Work) -> None:
    """An officer in the blouse of 1915: buttons hidden under the edge of the front, a collar of green cloth, two slanting pockets below, plain cuffs."""
    w.base("coat", "legs", "boot")
    c = w.chest
    w.add(S.folded_collar(c, "green", None, fall=0.046, point=0.01, gap=0.012))

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        y = 0.777 + 0.673 * (v * 0.5 + 0.5)
        return [-0.034 + 0.058 * (u * 0.5 + 0.5), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "coat", front, 0.0042, 10, 90, stiff=4))
    for s in (-1, 1):

        def slant(u: float, v: float, s: int = s) -> tuple[float, float]:
            return 0, 0.007 * np.cos(u * np.pi) * (v < 0)

        w.add(S.flat(c, "coat", s * 0.1, 0.955, 0.128, 0.058, 0.0046, s * 0.14, slant, n=12, stiff=14))
        w.add(S.stud(c, "button", s * 0.1, 0.94, 0.0085, 0.0062))
        officer_strap(w, s)
    w.add(S.band(c, "belt", BELT, 0.045, 0.0085, 0.006))
    buckle(w, "button", 0.0, BELT + 0.006, 0.03, 0.026)
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.125, lift=0.0042)])


def laces(w: Work) -> None:
    """The ankle boot below the puttee: the two flaps over the instep and the laces across them."""
    g = w.g["boots"]
    on = S.Cloth(g["p"], [list(q) for q in g["f"]])
    for s, k in ((".L", 1), (".R", -1)):
        a = w.m.joint(REST, "foot" + s)
        way = turn([0, 1, 0], k * REST["foot"]) @ np.array([0, 0, 1.0])
        side = np.cross([0, 1.0, 0], way)

        def lie(y: float, x: float, high: float, a: np.ndarray = a, way: np.ndarray = way, side: np.ndarray = side) -> np.ndarray | None:
            h = on.hit(np.array([a[0], y + 0.12, a[2]]) + way * 0.3 + side * x, -way * 0.93 - np.array([0, 0.37, 0]))
            return None if h is None else h[0] + (h[1] if h[1] @ way > 0 else -h[1]) * high

        first = len(w.parts)
        for i in range(5):
            line = [lie(0.07 + 0.0115 * i, x, 0.0011) for x in np.linspace(-0.0155, 0.0155, 9)]
            if all(q is not None for q in line):
                w.add(S.tube("sole", line, 0.0013, 5))
        for x in (-0.019, 0.019):
            line = [q for q in (lie(y, x, 0.0002) for y in np.linspace(0.058, 0.122, 12)) if q is not None]
            if len(line) > 3:
                w.add(S.tube("sole", line, 0.0009, 5))
        foot = np.eye(len(w.m.rig.names))[w.m.rig.at["foot" + s]]
        for q in w.parts[first:]:
            q["w"] = np.tile(foot, (len(q["p"]), 1))


def german_mechanic(w: Work) -> None:
    w.base("coat", "legs", "boot")
    c = w.chest
    w.add(S.folded_collar(c, "coat", None, fall=0.048, point=0.02, gap=0.012))

    def front(u: float, v: float) -> tuple[list[float], list[float]]:
        y = 0.777 + 0.673 * (v * 0.5 + 0.5)
        return [-0.03 + 0.054 * (u * 0.5 + 0.5), y, 0.4], [0, 0, -1]

    w.add(S.sheet(c, "coat", front, 0.0036, 8, 80, stiff=4))
    for y in np.linspace(1.42, 1.095, 5).tolist() + [0.98]:
        w.add(S.stud(c, "button", -0.003, y, 0.0095, 0.0046))
    for s in (-1, 1):
        w.add(S.flat(c, "coat", s * 0.1, 0.95, 0.12, 0.056, 0.0044, s * 0.12, n=12))

        def strap(u: float, v: float, s: int = s) -> tuple[list[float], list[float]]:
            r = 1 - 0.6 * max(0, -u - 0.75) / 0.25
            return [s * (0.135 + u * 0.045), 1.7, 0.015 - s * v * 0.02 * r], [0, -1, 0]

        w.add(S.sheet(w.all, "coat", strap, 0.0042, 14, 8, stiff=16))
    w.add(S.band(c, "belt", BELT, 0.046, 0.0085, 0.006))
    w.add(S.flat(c, "button", 0, BELT + 0.006, 0.062, 0.047, 0.0125, stiff=30))
    w.add([{**q, "on": "arm"} for q in S.cuffs(w.arm, "coat", w.wrist, up=0.115, lift=0.004)])


def crown(material: str, prof, n: int = 72, m: int = 22, at: np.ndarray | None = None) -> dict:
    """The soft top of a cap. prof(a, t): radius and height at angle a (0 is the front), t from the band to the middle."""
    p = np.zeros((n, m, 3))
    for i in range(n):
        a = i / n * 2 * np.pi
        for j in range(m):
            r, y = prof(a, j / (m - 1))
            p[i, j] = [np.sin(a) * r * CAP[0], y, np.cos(a) * r * CAP[1]]
    return S.piece(material, p + HEAD, S.grid(p, True))


HEAD = np.array([0.0, 1.672, 0.045])  # the middle of the cap's rim
CAP = (0.0865, 0.106)  # half width and half depth of a head with its hair


def ruffle(a: float, k: float = 1.0) -> float:
    return k * (0.5 * np.sin(5 * a + 0.6) + 0.35 * np.sin(9 * a + 2) + 0.25 * np.sin(14 * a + 4))


def peak(material: str, reach: float, drop: float, wide: float = 1.18, y: float = 0.002) -> dict:
    n, m = 34, 9
    lay = []
    for k in (1, -1):
        p = np.zeros((n, m, 3))
        for i in range(n):
            u = i / (n - 1) * 2 - 1
            a = u * wide
            e = max(0.0, 1 - abs(u) ** 2.6) ** 0.62
            for j in range(m):
                t = j / (m - 1)
                r = np.array([np.sin(a) * (CAP[0] + 0.001), 0, np.cos(a) * (CAP[1] + 0.001)])
                f = np.array([np.sin(a) * 0.35, 0, np.cos(a) ** 0.5 if np.cos(a) > 0 else 0])
                q = r + f * reach * e * t
                q[1] = y - drop * e * t - 0.011 * abs(np.sin(a)) ** 2 * t * e * 1.6 + 0.004 * np.sin(np.pi * t) * e
                q[1] += k * 0.0012 * (1 if t < 0.93 else 0.35)
                p[i, j] = q
        lay.append(p)
    f = [q[::-1] for q in S.grid(lay[0])]
    N = n * m
    f += [[N + i for i in q] for q in S.grid(lay[1])]
    f += [[i * m + m - 1, N + i * m + m - 1, N + (i + 1) * m + m - 1, (i + 1) * m + m - 1] for i in range(n - 1)]
    return S.piece(material, np.concatenate([q.reshape(-1, 3) for q in lay]) + HEAD, f)


def badge(material: str, y: float, z: float, r: float, inner: str | None = None, squash: float = 1.0) -> list[dict]:
    """A round cockade: a domed ring with a boss in another colour."""
    out = []
    for mat, k, h in ((material, 1.0, 0.0), (inner, 0.62, 0.0011), ("red", 0.28, 0.002)):
        if not mat:
            continue
        q = S.lathe(mat, [(0.0, 0.0032), (r * k * 0.55, 0.0029), (r * k * 0.88, 0.0018), (r * k, 0.0)], 24)
        p = q["p"]
        q["p"] = np.stack([p[:, 0], p[:, 2] * squash, p[:, 1] + h], 1) + HEAD + [0, y, z]
        out.append(q)
    return out


def rim(material: str, low: float, high: float, out: float = 0.0) -> dict:
    prof = [(0.965, low), (1.0 + out, low), (1.012 + out, low + 0.002), (1.016 + out, (low + high) / 2), (1.012 + out, high - 0.002), (0.99, high)]
    return S.lathe(material, prof, 72, CAP[0], CAP[1], tuple(HEAD))


def cap_german(w: Work) -> None:
    """Officer's peaked cap: red band and piping, field grey top, leather peak, two cockades."""

    def top(a: float, t: float) -> tuple[float, float]:
        f = np.cos(a)
        k = np.sin(min(1.0, t * 2.2) * np.pi / 2)
        if t < 0.42:
            r = 1.0 + 0.235 * k + ruffle(a, 0.004) * k
            y = 0.036 + 0.034 * (t / 0.42) ** 1.25 + 0.012 * f * k
        else:
            u = (t - 0.42) / 0.58
            k = max(0.0, np.cos(u * np.pi / 2)) ** 0.62
            r = (1.235 + ruffle(a, 0.004)) * k
            y = 0.070 + 0.012 * f * k + 0.007 * (1 - k * k)  # stretched over a ring of wire: flat, a little higher in the middle
        return r, y

    w.add(rim("piping", 0.0, 0.038), crown("cap", top), peak("peak", 0.046, 0.026))
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    for t, r in ((0.42, 0.0014), (0.0, 0.0013)):
        q = np.array([[np.sin(b) * top(b, t)[0] * CAP[0], top(b, t)[1], np.cos(b) * top(b, t)[0] * CAP[1]] for b in a]) + HEAD
        w.add(S.tube("piping", q, r, 6, True))
    w.add(badge("black", 0.0185, CAP[1] * 1.016, 0.0105, "silver", 0.8), badge("black", 0.0585, CAP[1] * 1.165, 0.0088, "silver", 0.95))


def cap_british(w: Work) -> None:
    """Service dress cap, a little out of shape, as at the front."""

    def top(a: float, t: float) -> tuple[float, float]:
        f, s = np.cos(a), np.sin(a)
        k = np.sin(min(1.0, t * 2.2) * np.pi / 2)
        sag = -0.012 * max(0, -f) - 0.006 * abs(s)
        if t < 0.42:
            r = 1.0 + 0.215 * k + ruffle(a, 0.013) * k
            y = 0.038 + 0.032 * (t / 0.42) ** 1.2 + (0.013 * f + sag) * k
        else:
            u = (t - 0.42) / 0.58
            k = max(0.0, np.cos(u * np.pi / 2)) ** 0.62
            r = (1.215 + ruffle(a, 0.013)) * k
            y = 0.070 + (0.013 * f + sag) * k + 0.008 * (1 - k * k) + ruffle(a + 1, 0.003) * u * (1 - u) * 4
        return r, y

    w.add(rim("cap", 0.0, 0.04), crown("cap", top), peak("cap", 0.047, 0.027))
    q = np.array([[np.sin(b) * CAP[0] * 1.03, 0.006 + 0.004 * np.cos(b), np.cos(b) * CAP[1] * 1.026] for b in np.linspace(-1.35, 1.35, 40)]) + HEAD
    for dy in (-0.0035, 0.0, 0.0035):
        w.add(S.tube("belt", q + [0, dy, 0], 0.0022, 6))
    for s in (-1, 1):
        b = S.lathe("brass", [(0, 0.004), (0.004, 0.0034), (0.006, 0.0)], 16)
        b["p"] = np.stack([b["p"][:, 1] * s, b["p"][:, 0], b["p"][:, 2]], 1) + HEAD + [s * CAP[0] * 1.012, 0.007, 0.024]
        w.add(b)
    # the corps badge: letters in a wreath under a crown; at this size a ring, a crown and a bar
    z = CAP[1] * 1.02
    ring = np.array([[np.sin(b) * 0.0125, 0.0215 + np.cos(b) * 0.0115, z + 0.002] for b in np.linspace(0, 2 * np.pi, 30, endpoint=False)]) + HEAD
    w.add(S.tube("brass", ring, 0.0021, 6, True), badge("brass", 0.038, z - 0.0005, 0.0062))
    for x in (-0.005, 0, 0.005):
        w.add(S.tube("brass", np.array([[x, 0.0165, z + 0.0015], [x, 0.027, z + 0.0015]]) + HEAD, 0.0013, 5))


def cap_monteur(w: Work) -> None:
    """The soldier's round cap without a peak."""

    def top(a: float, t: float) -> tuple[float, float]:
        f = np.cos(a)
        k = np.sin(min(1.0, t * 2.4) * np.pi / 2)
        if t < 0.42:
            return 1.0 + 0.085 * k + ruffle(a, 0.007) * k, 0.034 + 0.026 * (t / 0.42) + 0.006 * f * k
        u = (t - 0.42) / 0.58
        return (1.085 + ruffle(a, 0.007)) * max(0.0, np.cos(u * np.pi / 2)) ** 0.6, 0.060 + 0.006 * f * (1 - u) + 0.006 * np.sin(u * np.pi) + ruffle(a + 2, 0.0014) * u * (1 - u) * 4

    w.add(rim("piping", 0.0, 0.036), crown("cap", top))
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    w.add(S.tube("piping", np.array([[np.sin(b) * top(b, 0.42)[0] * CAP[0], top(b, 0.42)[1], np.cos(b) * top(b, 0.42)[0] * CAP[1]] for b in a]) + HEAD, 0.0013, 6, True))
    w.add(badge("black", 0.018, CAP[1] * 1.016, 0.0095, "silver"), badge("black", 0.048, CAP[1] * 1.075, 0.0085, "silver"))


def cap_side(w: Work) -> None:
    """The folding cap of the Royal Flying Corps, worn over the right ear."""
    n, m = 72, 20
    p = np.zeros((n, m, 3))
    for i in range(n):
        a = i / n * 2 * np.pi
        for j in range(m):
            t = j / (m - 1)
            pinch = max(0.0, np.cos(t * np.pi / 2)) ** 0.75
            z = np.cos(a) * CAP[1] * (1.02 + 0.10 * np.sin(np.pi * min(t * 1.2, 1)))
            x = np.sin(a) * CAP[0] * (1.015 + 0.03 * np.sin(np.pi * t)) * pinch
            y = 0.004 + 0.088 * t - 0.018 * t * (z / CAP[1]) ** 2 + 0.006 * abs(np.cos(a)) * (1 - t)
            p[i, j] = [x, y, z * (1 - 0.25 * t**3)]
    w.add(S.piece("cap", p + HEAD, S.grid(p, True)))

    def flap(t: float, a: float) -> np.ndarray:
        f = np.cos(a)
        y = 0.002 + t * (0.044 - 0.012 * abs(f) ** 3)
        return np.array([np.sin(a) * CAP[0] * (1.05 + 0.02 * t), y, np.cos(a) * CAP[1] * (1.045 + 0.07 * t)])

    q = np.array([[flap(t, i / n * 2 * np.pi) for t in (0, 0.25, 0.5, 0.75, 1.0)] + [flap(1.0, i / n * 2 * np.pi) * [0.965, 1, 0.97]] for i in range(n)])
    w.add(S.piece("cap", q + HEAD, S.grid(q, True)), S.tube("cap", q[:, 4] + HEAD, 0.0011, 6, True))
    for y in (0.012, 0.026):
        b = S.lathe("brass", [(0, 0.0036), (0.004, 0.003), (0.0058, 0.0)], 16)
        b["p"] = np.stack([b["p"][:, 0], b["p"][:, 2], b["p"][:, 1]], 1) + HEAD + [0, y, CAP[1] * (1.052 + y)]
        w.add(b)


KIT = {"british_early": british_early, "german_bluse": german_bluse, "german_officer": german_officer, "british_officer": british_officer, "british_mechanic": mechanic_coat, "german_mechanic": german_mechanic, "french_officer": F.officer, "french_mechanic": F.mechanic}


HAT = {"british_early": cap_british, "german_bluse": cap_german, "german_officer": cap_german, "british_officer": cap_british, "british_mechanic": cap_side, "german_mechanic": cap_monteur, "french_officer": F.kepi, "french_mechanic": F.kepi}


def build(root: str, work: str, name: str) -> Work:
    w = Work(root, work)
    only = name.startswith("galon")  # stripes alone, worn over a uniform as an extra mesh
    if not only:
        KIT[name](w)
    first = len(w.parts)
    (G if name.split("_")[1] in G.RANKS else F).galon(w, name) if only else HAT[name](w)
    head = np.zeros(len(w.m.rig.names))
    head[w.m.rig.at["head"]] = 1
    lean, side = (-5, 0) if name != "british_mechanic" else (-3, -13)
    r = turn([1, 0, 0], lean) @ turn([0, 0, 1], side)
    for q in w.parts[first:]:
        if "on" in q:
            continue
        q["p"] = (q["p"] - HEAD) @ r.T + HEAD + ([0.006, 0.004, 0] if side else [0, 0, 0])
        q["w"] = np.tile(head, (len(q["p"]), 1))
        q["hat"] = True
    if not only:
        hands_and_head(w)
    w.weights()
    return w


if __name__ == "__main__":
    import pickle

    w = build(*sys.argv[1:4])
    (Path(sys.argv[2]) / f"{sys.argv[3]}.pkl").write_bytes(pickle.dumps({"parts": w.parts, "body": w.body}))
    print(sys.argv[3], sum(len(q["p"]) for q in w.parts), "corners", sum(len(f) - 2 for q in w.parts for f in q["f"]), "triangles")
