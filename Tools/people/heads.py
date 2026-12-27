"""The faces: shapes, skin pictures, eyes, brows, hair and moustaches. python heads.py <assets of ara3d-data> <work folder> <name>"""

from __future__ import annotations

import pickle
import sys
from pathlib import Path

import numpy as np
import skin
from dress import CAP, HEAD
from men import REST, Man, stand
from mh import Human, turn
from PIL import Image
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

# None of these is meant to look like a real person. years: how old he looks. skin: its colour in the light. mood: how he holds his face
LOOKS = {
    "aldous": {
        "years": 24,
        "skin": (0.80, 0.60, 0.49),
        "brow": "eyebrow001",
        "eyes": "blue",
        "tint": (0.17, 0.115, 0.07),
        "shape": {"age": 0.06, "weight": -0.3},
        "detail": {"head/head-oval": 0.5, "chin/chin-width-incr": 0.35, "nose/nose-scale-vert-incr": 0.25, "cheek/cheek-bones-incr": 0.4, "mouth/mouth-lowerlip-volume-decr": 0.5, "eyebrows/eyebrows-trans-down": 0.3},
        "beard": 0.22,
        "ruddy": 0.6,
        "freckles": 0.05,
        "mood": {"mouth-corner-puller": 0.12, "eye-slit": 0.18, "mouth-compression": 0.15},
    },
    "bern": {
        "years": 41,
        "skin": (0.76, 0.55, 0.44),
        "brow": "eyebrow009",
        "eyes": "grey",
        "tint": (0.115, 0.075, 0.05),
        "shape": {"age": 0.36, "muscle": 0.2, "weight": 0.05},
        "detail": {"head/head-rectangular": 0.6, "nose/nose-hump-incr": 0.6, "chin/chin-prominent-incr": 0.4, "nose/nose-scale-depth-incr": 0.4, "mouth/mouth-lowerlip-volume-decr": 0.6, "mouth/mouth-upperlip-volume-decr": 0.4, "eyes/eye-bag-incr": 0.5},
        "beard": 0.42,
        "ruddy": 0.75,
        "tired": 1.0,
        "grey": 0.55,
        "lip": "full",
        "mood": {"eye-slit": 0.34, "eyebrows-down": 0.3},
    },
    "carl": {
        "years": 20,
        "skin": (0.84, 0.63, 0.53),
        "brow": "eyebrow001",
        "eyes": "lightblue",
        "tint": (0.40, 0.275, 0.15),
        "shape": {"age": 0.0, "muscle": -0.1, "weight": -0.5},
        "detail": {"head/head-triangular": 0.5, "nose/nose-point-up": 0.35, "ears/ear-wing-incr": 0.5, "mouth/mouth-scale-horiz-incr": 0.3, "forehead/forehead-scale-vert-incr": 0.3, "mouth/mouth-lowerlip-volume-decr": 0.3},
        "beard": 0.06,
        "ruddy": 0.7,
        "freckles": 0.6,
        "mood": {"mouth-corner-puller": 0.28, "eye-slit": 0.22, "eyebrows-inner-up": 0.15},
    },
    "dirk": {
        "years": 46,
        "skin": (0.77, 0.54, 0.44),
        "brow": "eyebrow008",
        "eyes": "brown",
        "tint": (0.15, 0.095, 0.06),
        "shape": {"age": 0.44, "weight": 0.45},
        "detail": {"head/head-square": 0.7, "nose/nose-width2-incr": 0.5, "nose/nose-volume-incr": 0.4, "neck/neck-double-incr": 0.5, "eyes/eye-bag-incr": 0.6, "cheek/cheek-volume-incr": 0.4, "mouth/mouth-lowerlip-volume-decr": 0.4},
        "beard": 0.36,
        "ruddy": 1.1,
        "tired": 0.9,
        "grey": 0.4,
        "lip": "clipped",
        "mood": {"eye-slit": 0.38, "mouth-depression": 0.12, "eyebrows-down": 0.15},
    },
    "emil": {
        "years": 28,
        "skin": (0.74, 0.54, 0.42),
        "brow": "eyebrow009",
        "eyes": "brownlight",
        "tint": (0.075, 0.053, 0.04),
        "shape": {"age": 0.16, "muscle": 0.1, "weight": -0.45},
        "detail": {"head/head-diamond": 0.6, "nose/nose-hump-incr": 0.35, "nose/nose-scale-vert-incr": 0.4, "cheek/cheek-bones-incr": 0.6, "chin/chin-height-incr": 0.3, "mouth/mouth-lowerlip-volume-decr": 0.4, "ears/ear-scale-incr": 0.3},
        "beard": 0.5,
        "ruddy": 0.4,
        "tired": 0.9,
        "mood": {"eye-slit": 0.28, "mouth-compression": 0.25, "eyebrows-down": 0.2},
    },
    "fenn": {
        "years": 34,
        "skin": (0.79, 0.57, 0.45),
        "brow": "eyebrow010",
        "eyes": "green",
        "tint": (0.27, 0.135, 0.07),
        "shape": {"age": 0.24, "muscle": 0.25, "weight": 0.2},
        "detail": {"head/head-round": 0.5, "nose/nose-scale-horiz-incr": 0.4, "nose/nose-point-width-incr": 0.4, "chin/chin-cleft-incr": 0.5, "chin/chin-jaw-drop-incr": 0.3, "mouth/mouth-scale-horiz-incr": 0.4, "ears/ear-lobe-incr": 0.5, "mouth/mouth-lowerlip-volume-decr": 0.4},
        "beard": 0.28,
        "ruddy": 1.2,
        "freckles": 0.9,
        "mood": {"mouth-corner-puller": 0.4, "eye-slit": 0.35, "eyebrows-extern-up": 0.12},
    },
    "gus": {
        "years": 52,
        "skin": (0.73, 0.52, 0.41),
        "brow": "eyebrow012",
        "eyes": "deepblue",
        "tint": (0.21, 0.165, 0.125),
        "shape": {"age": 0.52, "muscle": 0.0, "weight": -0.35},
        "detail": {"head/head-rectangular": 0.5, "nose/nose-curve-convex": 0.6, "nose/nose-scale-depth-incr": 0.5, "cheek/cheek-inner-decr": 0.5, "cheek/cheek-volume-decr": 0.5, "ears/ear-scale-incr": 0.6, "eyes/eye-bag-incr": 0.7, "mouth/mouth-upperlip-volume-decr": 0.5, "neck/neck-scale-horiz-decr": 0.3},
        "beard": 0.4,
        "ruddy": 0.9,
        "tired": 1.1,
        "grey": 0.75,
        "lip": "full",
        "mood": {"eye-slit": 0.42, "eyebrows-inner-up": 0.2},
    },
    "hob": {
        "years": 22,
        "skin": (0.78, 0.58, 0.47),
        "brow": "eyebrow002",
        "eyes": "blackbrown",
        "tint": (0.12, 0.08, 0.052),
        "shape": {"age": 0.03, "muscle": 0.1, "weight": 0.35},
        "detail": {"head/head-round": 0.6, "cheek/cheek-volume-incr": 0.5, "nose/nose-hump-decr": 0.4, "nose/nose-width3-incr": 0.4, "chin/chin-height-decr": 0.3, "head/head-scale-vert-decr": 0.3, "ears/ear-wing-incr": 0.35, "mouth/mouth-lowerlip-volume-decr": 0.3},
        "beard": 0.2,
        "ruddy": 0.85,
        "mood": {"eye-slit": 0.25, "mouth-corner-puller": 0.05, "eyebrows-extern-up": 0.1},
    },
}
# What a face can do while the game runs. Every one is a set of steps from the face at rest: how far each corner moves
MOVES = {
    "blink": {"eye-closure": 1.0},
    "smile": {"mouth-corner-puller": 1.0, "eye-slit": 0.45, "nose-elevation": 0.15},
    "raise": {"eyebrows-up": 0.8, "eyebrows-inner-up": 0.2, "eye-opened-up": 0.25},
    "frown": {"eyebrows-down": 0.9, "eye-slit": 0.35, "nose-compression": 0.2},
    "speak": {"mouth-parling": 0.7, "mouth-open": 0.12},
}
GAZE = 20  # degrees his eyes turn at 1, to his left and up
TILT = turn([1, 0, 0], -5)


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


def split(p: np.ndarray, f: list, uv: np.ndarray, ft: list, w: np.ndarray, move: dict[str, np.ndarray]) -> tuple:
    """One corner for each pair of place and picture place."""
    key: dict[tuple[int, int], int] = {}
    out = []
    for q, t in zip(f, ft):
        out.append([key.setdefault((int(a), int(b)), len(key)) for a, b in zip(q, t)])
    k = np.array(list(key))
    return (p[k[:, 0]], out, uv[k[:, 1]], w[k[:, 0]], {n: d[k[:, 0]] for n, d in move.items()})


def strands(root: np.ndarray, out: np.ndarray, way: np.ndarray, long: np.ndarray, thick: np.ndarray, rng: np.random.Generator, lift: float = 0.25, sag: float = 0.35, parts: int = 3) -> tuple[np.ndarray, list]:
    """Hairs, each a narrow ribbon that leaves the skin and lies down along it. way: where they point; out: away from the skin; lengths in metres."""
    way = way - out * (way * out).sum(1, keepdims=True)
    way /= np.linalg.norm(way, axis=1, keepdims=True) + 1e-9
    side = np.cross(way, out)
    turned = rng.normal(0, 0.5, len(root))[:, None]
    side = side * np.cos(turned) + out * np.sin(turned)
    rows = []
    for j in range(parts + 1):
        t = j / parts
        c = root + (way * (t - 0.1 * t * t) + out * (lift * (t - 0.75 * t * t) * 1.6)) * long[:, None] + np.array([0, -1, 0]) * (sag * t * t * long)[:, None] * 0.3
        k = (thick * (1 - 0.8 * t**1.5))[:, None] / 2
        rows += [c - side * k, c + side * k]
    P = np.stack(rows, 1).reshape(-1, 3)
    n = 2 * (parts + 1)
    a = np.arange(len(root)) * n
    F = np.concatenate([np.stack([a + 2 * j, a + 2 * j + 1, a + 2 * j + 3, a + 2 * j + 2], 1) for j in range(parts)]) if len(root) else np.zeros((0, 4), int)
    return P, F.tolist()


def scatter(p: np.ndarray, q: np.ndarray, n: np.ndarray, count: int, rng: np.random.Generator, keep: callable) -> tuple[np.ndarray, np.ndarray]:
    """Places spread evenly over faces with four corners, thinned by keep(places)."""
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    a = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    i = rng.choice(len(t), count, p=a / a.sum())
    u, v = rng.uniform(size=(2, count))
    u, v = np.where(u + v > 1, 1 - u, u), np.where(u + v > 1, 1 - v, v)
    w = np.stack([1 - u - v, u, v], 1)
    at = (p[t[i]] * w[..., None]).sum(1)
    m = (n[t[i]] * w[..., None]).sum(1)
    ok = rng.uniform(size=count) < keep(at)
    return at[ok], m[ok] / np.linalg.norm(m[ok], axis=1, keepdims=True)


def moustache(p: np.ndarray, n: np.ndarray, mid: np.ndarray, style: str, rng: np.random.Generator) -> tuple:
    full = style == "full"
    count, half = (3400, 0.029) if full else (2500, 0.025)
    tree = cKDTree(p)
    u = rng.uniform(-1, 1, count)
    u = u[(np.abs(u) > 0.012) & (rng.uniform(size=count) < 1 - 0.6 * np.abs(u) ** 3)]
    h = rng.uniform(0, 1, len(u))
    at = np.array([0, mid[1], 0.17]) + np.stack([u * half, 0.0085 + 0.0085 * h * (1 - 0.45 * np.abs(u)) - (0.0068 if full else 0.0046) * np.abs(u) ** 1.7, 0 * u], 1)
    i = tree.query(np.c_[at[:, :2], 0.148 - 0.012 * np.abs(u)])[1]
    root, out = np.c_[at[:, :2], p[i, 2]] - n[i] * 0.0006, n[i]
    way = np.stack([np.sign(u) * (0.25 + 0.95 * np.abs(u)) + rng.normal(0, 0.2, len(u)), -0.9 + rng.normal(0, 0.14, len(u)), np.zeros(len(u))], 1)
    long = rng.uniform(0.006, 0.0115, len(u)) if full else rng.uniform(0.0035, 0.0068, len(u))
    return strands(root, out, way, long, rng.uniform(0.00016, 0.0003, len(u)), rng, 0.45, 0.6)


def lashes(root: Path, p: np.ndarray, f: list, uv: np.ndarray, rng: np.random.Generator) -> tuple:
    """MakeHuman hangs a picture of lashes on each lid. Here each lash is a hair of its own, from where the picture has its root to its tip."""
    a = np.asarray(Image.open(root / "textures/eyelashes_eyelashes02.png").convert("RGBA"))[..., 3] > 90
    n, group = connected_components(coo_matrix((np.ones(len(f) * 3), (np.repeat([q[0] for q in f], 3), np.concatenate([q[1:4] for q in f]))), (len(p), len(p))), False)
    R, T, W, C = [], [], [], []
    size = np.array([a.shape[1], a.shape[0]])
    for g in range(n):
        k = group == g
        to = LinearNDInterpolator(uv[k], p[k])
        lo, hi = uv[k].min(0), uv[k].max(0)
        upper = p[k][:, 1].mean() > np.median(p[np.sign(p[:, 0]) == np.sign(p[k][0, 0]), 1])
        for u in np.linspace(lo[0] + 0.02 * (hi[0] - lo[0]), hi[0], 46 if upper else 34):
            u += rng.normal(0, 0.003)
            col = a[int((1 - hi[1]) * size[1]) : int((1 - lo[1]) * size[1]), int(np.clip(u, 0, 0.999) * size[0])]
            on = np.flatnonzero(col)
            if len(on) < 4:
                continue
            v = 1 - (int((1 - hi[1]) * size[1]) + on[[-1, 0] if upper else [0, -1]]) / size[1]
            x, y = to([u, v[0]])[0], to([u, v[1]])[0]
            if np.isnan(x).any() or np.isnan(y).any() or np.linalg.norm(y - x) < 0.0015:
                continue
            (R.append(x), T.append(y), W.append(0.00017 if upper else 0.0001), C.append(1.0 if upper else 1.8))
    R, T = np.array(R), np.array(T)
    way = T - R
    long = np.linalg.norm(way, axis=1) * rng.uniform(0.8, 1.05, len(R))
    P, F = strands(R, np.tile([0, 0.35, 0.94], (len(R), 1)), way + rng.normal(0, 0.0012, way.shape), long, np.array(W), rng, 0.6, 0, 2)
    return P, F, R, np.array(C)


def ball(c: np.ndarray, r: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """The front of an eyeball, with the bulge of the clear part over the iris."""
    rows, cols = 20, 32
    P = [[0, 0, 1.0]]
    for i in range(1, rows + 1):
        a = np.radians(100) * (i / rows) ** 1.15
        for j in range(cols):
            b = 2 * np.pi * j / cols
            P.append([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)])
    P = np.array(P)
    s = np.hypot(P[:, 0], P[:, 1])
    q = P * (r + 0.0007 * np.clip(1 - (s / 0.47) ** 2, 0, 1) * (P[:, 2] > 0))[:, None]
    F = [[0, 0, 1 + j, 1 + (j + 1) % cols] for j in range(cols)]
    F += [[1 + i * cols + j, 1 + (i + 1) * cols + j, 1 + (i + 1) * cols + (j + 1) % cols, 1 + i * cols + (j + 1) % cols] for i in range(rows - 1) for j in range(cols)]
    return (q + c, np.array(F), np.where(P[:, 2:3] > 0, P[:, :2], P[:, :2] / np.maximum(s, 1e-6)[:, None]))


def unit(h: Human, moves: dict[str, float]) -> np.ndarray:
    """The steps, for every corner of the man, of one or more of MakeHuman's units of expression."""
    d = np.zeros_like(h.base)
    root = "expression/units/caucasian/"
    for name, k in moves.items():
        part, _, rest = name.partition("-")
        for full in [root + name] if root + name in h.tmeta["targets"] else [f"{root}{part}-{s}-{rest}" for s in ("left", "right")]:
            i, q = h.target(full)
            np.add.at(d, i, q * k)
    return d


def main() -> None:
    root, work, name = sys.argv[1:4]
    look, rng = LOOKS[name], np.random.default_rng(sum(map(ord, name)))
    h = Human(Path(root))
    plain = Man(h)
    neck = plain.joint(REST, "neck01")
    m = Man(h, **look["shape"], detail=look["detail"])
    m.v = m.v + unit(h, look["mood"]) * 0.1
    # no face is the same on both sides
    up = np.clip((m.v[:, 1] - 1.45) / 0.08, 0, 1)
    wave = [(rng.normal(0, 1, 3), rng.uniform(0, 6.28), rng.normal(0, 0.00075, 3)) for _ in range(14)]
    for d, at, k in wave:
        m.v = m.v + (np.sin(m.v @ (d * 42) + at) * up)[:, None] * k
    b = m.pose(REST)
    shift = neck - m.joint(REST, "neck01")
    b = b + shift
    r = h.a["regions"]
    rig = m.rig
    headw = np.eye(len(rig.names))[rig.at["head"]]
    rs, ts = stand(h, rig, m.v, **REST)
    moves = {k: rig.skin(m.v + unit(h, q) * 0.1, rig.w, rs, ts) + shift - b for k, q in MOVES.items()}

    def posed(name2: str) -> dict:
        g = h.fit(name2, m.v * 10)
        w = (rig.w[g["ref"]] * np.abs(g["w"])[..., None]).sum(1)
        w /= w.sum(1, keepdims=True)
        # follow the skin: move by what the skin below moved
        base = (m.v[g["ref"]] * g["w"][..., None]).sum(1)
        now = (b[g["ref"]] * g["w"][..., None]).sum(1)
        g["p"] = now + (g["v"] * 0.1 - base) @ turn([1, 0, 0], -1.1).T
        g["b"] = np.tile(headw, (len(w), 1)) if name2.startswith(("eyes", "hair")) else w
        g["move"] = {k: (d[g["ref"]] * g["w"][..., None]).sum(1) for k, d in moves.items()}
        return g

    f = h.faces
    ok = (r[f] != 255).all(1)
    y = b[f][:, :, 1]
    ok &= y.min(1) > 1.452
    ok &= np.abs(b[f][:, :, 0]).max(1) < 0.1
    ok &= ~(((y < 1.5) & (np.hypot(b[f][:, :, 0], b[f][:, :, 2] - 0.015) > 0.078)).any(1))
    P, Q, T, QT, W = subdivide(b, f[ok], h.uvs.astype(float), h.face_uvs[ok], rig.w)
    step = {k: subdivide(b + d, f[ok], h.uvs.astype(float), h.face_uvs[ok], rig.w)[0] - P for k, d in moves.items()}
    under = (P - HEAD) @ TILT  # in the cap's own axes
    hidden = (under[:, 1] > 0.045) & (np.hypot(under[:, 0] / CAP[0], under[:, 2] / CAP[1]) < 1.02)
    keep = ~hidden[Q].all(1)
    Q, QT = Q[keep], QT[keep]
    p, q, uv, w, mv = split(P, Q.tolist(), T, QT.tolist(), W, step)
    q = np.array(q)
    dots = skin.place(uv)

    e = posed("eyes_high-poly")["p"]
    eyes = []
    for s in (1, -1):  # MakeHuman's eye tells where it is and how large
        k = e[e[:, 0] * s > 0]
        lo, hi = k.min(0), k.max(0)
        c = (lo + hi) / 2
        # as far forward as the lids allow: they lie on it
        size = 0.0150
        far = np.hypot(*(p[:, :2] - c[:2]).T)
        rim = p[(far < 0.0135) & (p[:, 2] > hi[2] - 0.012)]
        cell = np.round(rim[:, :2] / 0.0012).astype(int)
        top = np.array([rim[(cell == q2).all(1), 2].max() - np.sqrt(size**2 - ((rim[(cell == q2).all(1), :2].mean(0) - c[:2]) ** 2).sum()) for q2 in np.unique(cell, axis=0)])
        c[2] = np.percentile(top, 12) - 0.0002
        eyes.append((c, float(size)))
    centre, radius = ((eyes[0][0] * [1, 1, 1] + eyes[1][0] * [-1, 1, 1]) / 2, (eyes[0][1] + eyes[1][1]) / 2)
    ex, ey, ez = centre
    tuv = h.uvs[h.face_uvs.ravel()]
    k = f.ravel()[(np.abs(tuv[:, 1] - skin.MID) < 0.005) & (tuv[:, 0] > 0.9055) & (tuv[:, 0] < 0.912)]
    lips = float(b[k, 1].mean()), float(b[k, 2].max())  # where they meet
    lobes = b[ears(h)]
    mark = {"eye": (ex, ey, ez + radius), "mouth": lips, "ear": lambda pos: near_ear(lobes, pos)}
    colour, relief = skin.picture(Path(root), look, dots, p, mark, rng)

    # the skull stays inside the band of the cap
    p0, u = p.copy(), (p - HEAD) @ TILT
    back = np.clip((-u[:, 2] - 0.02) / 0.025, 0, 1) * np.clip((u[:, 1] + 0.055) / 0.04, 0, 1)
    pull = np.maximum(back, np.clip((u[:, 1] + 0.002) / 0.012, 0, 1))
    rad = np.hypot(u[:, 0] / (CAP[0] * 0.93), u[:, 2] / (CAP[1] * 0.93))
    u[:, [0, 2]] *= (1 - pull * (1 - np.where(rad > 1, 1 / np.maximum(rad, 1e-6), 1)))[:, None]
    p = u @ TILT.T + HEAD
    parts = [{"m": "face", "p": p, "p0": p0, "f": q.tolist(), "uv": dots, "w": w, "move": mv}]
    n = np.zeros_like(p)
    np.add.at(n, q.ravel(), np.repeat(np.cross(p[q[:, 2]] - p[q[:, 0]], p[q[:, 3]] - p[q[:, 1]]), 4, 0))
    _, same = np.unique(np.round(p * 1e5).astype(int), axis=0, return_inverse=True)
    s = np.zeros((same.max() + 1, 3))
    np.add.at(s, same.ravel(), n)
    n = s[same.ravel()] / (np.linalg.norm(s[same.ravel()], axis=1, keepdims=True) + 1e-12)
    tree = cKDTree(p)

    # eyes: they turn about their middle
    x0, y0, w0, h0 = skin.STRIP["eyes"]
    for (c, _), s in zip(eyes, (1, -1)):
        ep, ef, eu = ball(c, radius)
        turns = {"left": (ep - c) @ turn([0, 1, 0], GAZE).T - (ep - c), "up": (ep - c) @ turn([1, 0, 0], -GAZE).T - (ep - c)}
        parts.append({"m": "eyes", "p": ep, "f": ef.tolist(), "uv": np.stack([x0 + (eu[:, 0] * 0.97 + 1) / 2 * w0, y0 + (1 - eu[:, 1] * 0.97) / 2 * h0], 1), "w": np.tile(headw, (len(ep), 1)), "move": turns})
    mv["up"] = mv["blink"] * -0.28 * (p0[:, 1] > ey - 0.002)[:, None]  # the upper lid goes with the eye
    g = posed("eyelashes_eyelashes02")
    pp, qq, uu, ww, mm = split(g["p"], g["f"], g["uv"].astype(float), g["ft"], g["b"], g["move"])
    mm["up"] = mm["blink"] * -0.28 * (pp[:, 1] > ey)[:, None]
    P2, F2, at, fine = lashes(Path(root), pp, qq, uu, rng)
    i = cKDTree(pp).query(at)[1].repeat(6)
    parts.append({"m": "lash", "p": P2, "f": F2, "each": 6, "c": np.tile(np.array(look["tint"]) ** (1 / 1.35) * 0.4, (len(P2), 1)) * fine.repeat(6)[:, None], "w": ww[i], "move": {k: d[i] for k, d in mm.items()}})

    # hairs grow one by one, and go where the skin under them goes
    def grown(kind: str, P2: np.ndarray, F2: list, each: int, tone: np.ndarray) -> None:
        i = tree.query(P2.reshape(-1, each, 3)[:, 0])[1].repeat(each)
        parts.append({"m": kind, "p": P2, "f": F2, "each": each, "c": tone.repeat(each, 0), "w": w[i] if kind == "hair" else np.tile(headw, (len(P2), 1)), "move": {} if kind == "hair" else {k: d[i] for k, d in mv.items() if k != "up"}})

    def tones(k: int, grey: float) -> np.ndarray:
        t = (rng.uniform(0.62, 1.12, k)[:, None] * np.array(look["tint"]) ** (1 / 1.35)) * rng.normal(1, 0.04, (k, 3))
        white = rng.uniform(size=k) < grey * 0.5
        t[white] = np.array([0.60, 0.59, 0.57]) * rng.uniform(0.75, 1.1, white.sum())[:, None]
        return t.clip(0, 1)

    grey = look.get("grey", 0)
    ear = lambda at: near_ear(lobes, np.repeat(np.repeat(at[:, None], 4, 0), 4, 1))[::4, 0]
    at, out = scatter(p, q, n, 62000, rng, lambda v: skin.grows(v, ey, 0.0014 * np.sin(v[:, 0] * 900 + 7 * np.sin(v[:, 2] * 500))) ** 1.6 * (ear(v) < 0.05) * (((v - HEAD) @ TILT)[:, 1] < 0.02) * 0.75)
    thick = skin.grows(at, ey)
    long = (0.0022 + 0.010 * step2(ey - 0.045, ey + 0.012, at[:, 1]) * thick) * rng.uniform(0.75, 1.2, len(at))
    P2, F2 = strands(at - out * 0.0004, out, skin.flow(at) + rng.normal(0, 0.13, (len(at), 3)), long, rng.uniform(0.0004, 0.0008, len(at)), rng, 0.2, 0.2, 2)
    u = (P2 - HEAD) @ TILT  # tucked under the cap
    pull = np.clip((u[:, 1] + 0.018) / 0.014, 0, 1)
    rad = np.hypot(u[:, 0] / (CAP[0] * 0.955), u[:, 2] / (CAP[1] * 0.955))
    u[:, [0, 2]] *= (1 - pull * (1 - np.where(rad > 1, 1 / np.maximum(rad, 1e-6), 1)))[:, None]
    grown("hair", u @ TILT.T + HEAD, F2, 6, tones(len(at), grey))

    g = posed(f"eyebrows_{look['brow']}")
    alpha = np.asarray(Image.open(Path(root) / f"textures/eyebrows_{look['brow']}.png").convert("RGBA"))[..., 3] / 255
    pp, qq, uu, _, _ = split(g["p"], g["f"], g["uv"].astype(float), g["ft"], g["b"], {})
    bt, bu, soft = cKDTree(pp), uu, gaussian_filter(alpha, 2)
    qa = np.array(qq)

    def there(v: np.ndarray) -> np.ndarray:
        d, i = bt.query(v, k=3)
        k = 1 / (d + 1e-5)
        t = (bu[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
        return soft[((1 - t[:, 1]) * alpha.shape[0]).astype(int).clip(0, alpha.shape[0] - 1), (t[:, 0] * alpha.shape[1]).astype(int).clip(0, alpha.shape[1] - 1)]

    at, _ = scatter(pp, qa, np.tile([0, 0, 1.0], (len(pp), 1)), 5200, rng, lambda v: there(v) ** 1.3)
    i = tree.query(at)[1]
    s = np.sign(at[:, 0])
    t = np.clip((np.abs(at[:, 0]) - 0.012) / 0.035, 0, 1)
    way = np.stack([s * (0.35 + 0.65 * t), 0.9 * (1 - t) ** 1.5 - 0.35 * t, -0.35 * t], 1) + rng.normal(0, 0.12, (len(at), 3))
    P2, F2 = strands(p[i] + (at - p[i]) - n[i] * ((at - p[i]) * n[i]).sum(1, keepdims=True) - n[i] * 0.0002, n[i], way, rng.uniform(0.0045, 0.0085, len(at)), rng.uniform(0.00013, 0.00024, len(at)), rng, 0.22, 0.0)
    grown("brow", P2, F2, 8, tones(len(at), grey) * 0.85)
    if look.get("lip"):
        P2, F2 = moustache(p, n, np.array([0, *lips]), look["lip"], rng)
        grown("whisker", P2, F2, 8, tones(len(P2) // 8, grey) * 1.05)
    out2 = Path(work) / "tex"
    out2.mkdir(exist_ok=True)
    np.savez_compressed(out2 / f"face_{name}.npz", colour=(colour * 255).astype(np.uint8), relief=relief.astype(np.float32), eye=(skin.eye(Path(root), look["eyes"], rng) * 255).astype(np.uint8))
    (Path(work) / f"head_{name}.pkl").write_bytes(pickle.dumps({"parts": parts, "look": look, "eye": [float(ex), float(ey)], "mouth": np.array([0, *lips])}))
    print(name, {q2["m"]: len(q2["p"]) for q2 in parts}, "mouth", np.round(lips, 3), "eyes", np.round([ex, ey, ez, radius], 4), "relief mm", np.round(np.percentile(relief, [0.1, 50, 99.9]) * 1e3, 3))


def step2(a: float, b: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ears(h: Human) -> np.ndarray:
    """Which corners of the man are his ears: those that move when MakeHuman makes them stand out."""
    on = np.zeros(len(h.base), bool)
    for s in "lr":
        i, d = h.target(f"ears/{s}-ear-wing-incr")
        far = np.linalg.norm(d, axis=1)
        on[i[far > 0.2 * far.max()]] = True
    return on


def near_ear(q: np.ndarray, pos: np.ndarray) -> np.ndarray:
    small = pos[::4, ::4]
    d = cKDTree(np.abs(q)).query(np.abs(small).reshape(-1, 3))[0].reshape(small.shape[:2])
    e = np.clip(1 - (d - 0.002) / 0.004, 0, 1).astype(np.float32)
    return np.asarray(Image.fromarray(e).resize(pos.shape[1::-1], Image.BILINEAR))


if __name__ == "__main__":
    main()
