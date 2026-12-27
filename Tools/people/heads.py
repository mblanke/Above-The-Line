"""The faces: shapes, skin pictures, eyes, brows, hair and moustaches. python heads.py <assets of ara3d-data> <work folder> <name>"""

from __future__ import annotations

import pickle
import sys
from pathlib import Path

import numpy as np
from dress import CAP, HEAD
from men import REST, Man
from mh import Human, turn
from PIL import Image
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

# None of these is meant to look like a real person
LOOKS = {
    "aldous": {"skin": "young_caucasian_male", "hair": "short02", "brow": "eyebrow001", "eyes": "blue", "tint": (0.20, 0.135, 0.085), "shape": {"age": 0.08, "weight": -0.3}, "detail": {"head/head-oval": 0.5, "chin/chin-width-incr": 0.35, "nose/nose-scale-vert-incr": 0.25, "cheek/cheek-bones-incr": 0.4, "mouth/mouth-lowerlip-volume-decr": 0.5, "eyebrows/eyebrows-trans-down": 0.3}, "beard": 0.16},
    "bern": {"skin": "middleage_caucasian_male", "hair": "short02", "brow": "eyebrow009", "eyes": "grey", "tint": (0.13, 0.085, 0.055), "shape": {"age": 0.28, "muscle": 0.2, "weight": 0.05}, "detail": {"head/head-rectangular": 0.6, "nose/nose-hump-incr": 0.6, "chin/chin-prominent-incr": 0.4, "nose/nose-scale-depth-incr": 0.4, "mouth/mouth-lowerlip-volume-decr": 0.6, "mouth/mouth-upperlip-volume-decr": 0.4, "eyes/eye-bag-incr": 0.4}, "beard": 0.34, "lip": "full"},
    "carl": {"skin": "young_caucasian_male2", "hair": "short02", "brow": "eyebrow001", "eyes": "lightblue", "tint": (0.42, 0.29, 0.16), "shape": {"age": 0.0, "muscle": -0.1, "weight": -0.5}, "detail": {"head/head-triangular": 0.5, "nose/nose-point-up": 0.35, "ears/ear-wing-incr": 0.5, "mouth/mouth-scale-horiz-incr": 0.3, "forehead/forehead-scale-vert-incr": 0.3}, "beard": 0.06},
    "dirk": {"skin": "middleage_caucasian_male", "hair": "short02", "brow": "eyebrow008", "eyes": "brown", "tint": (0.17, 0.11, 0.07), "shape": {"age": 0.4, "weight": 0.35}, "detail": {"head/head-square": 0.7, "nose/nose-width2-incr": 0.5, "nose/nose-volume-incr": 0.4, "neck/neck-double-incr": 0.3, "eyes/eye-bag-incr": 0.5, "cheek/cheek-volume-incr": 0.3, "mouth/mouth-lowerlip-volume-decr": 0.4}, "beard": 0.3, "lip": "clipped"},
    "emil": {"skin": "young_caucasian_male", "hair": "short02", "brow": "eyebrow009", "eyes": "brownlight", "tint": (0.09, 0.065, 0.05), "shape": {"age": 0.14, "muscle": 0.1, "weight": -0.45}, "detail": {"head/head-diamond": 0.6, "nose/nose-hump-incr": 0.35, "nose/nose-scale-vert-incr": 0.4, "cheek/cheek-bones-incr": 0.6, "chin/chin-height-incr": 0.3, "mouth/mouth-lowerlip-volume-decr": 0.4, "ears/ear-scale-incr": 0.3}, "beard": 0.36},
}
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


def split(p: np.ndarray, f: list, uv: np.ndarray, ft: list, w: np.ndarray) -> tuple:
    """One corner for each pair of place and picture place."""
    key: dict[tuple[int, int], int] = {}
    out = []
    for q, t in zip(f, ft):
        out.append([key.setdefault((int(a), int(b)), len(key)) for a, b in zip(q, t)])
    k = np.array(list(key))
    return p[k[:, 0]], out, uv[k[:, 1]], w[k[:, 0]]


def whiskers(p: np.ndarray, n: np.ndarray, tree: cKDTree, mid: np.ndarray, style: str, rng: np.random.Generator) -> tuple:
    """A moustache, hair by hair: narrow ribbons rooted on the lip."""
    P, F = [], []
    count = 2600 if style == "full" else 1900
    half = 0.032 if style == "full" else 0.029
    for _ in range(count):
        u = rng.uniform(-1, 1)
        s = np.sign(u) or 1
        h = rng.uniform(0, 1)
        root = mid + [u * half, 0.0035 + 0.0075 * h - (0.007 if style == "full" else 0.005) * abs(u) ** 1.6, 0]
        i = tree.query(root)[1]
        q, m = p[i] + (root - p[i]) * [1, 1, 0], n[i]
        q = q - m * 0.0006
        d = np.array([s * (0.35 + 0.8 * abs(u)) + rng.normal(0, 0.16), -0.95 + rng.normal(0, 0.12), 0.0]) + m * 0.55
        d /= np.linalg.norm(d)
        L = rng.uniform(0.007, 0.0125) if style == "full" else rng.uniform(0.004, 0.0075)
        side = np.cross(d, m)
        side /= np.linalg.norm(side)
        r = rng.uniform(0.00012, 0.00024)
        a = len(P)
        for j in range(4):
            t = j / 3
            c = q + d * L * t - m * 0.0052 * t * t * (L / 0.01) + np.array([0, -0.0018 * t * t, 0])
            k = r * (1 - 0.75 * t)
            P += [c - side * k, c + side * k]
        F += [[a + 2 * j, a + 2 * j + 1, a + 2 * j + 3, a + 2 * j + 2] for j in range(3)]
    return np.array(P), F


def noise(shape: tuple, size: tuple, rng: np.random.Generator) -> np.ndarray:
    q = gaussian_filter(rng.normal(size=shape), size, mode="wrap")
    return q / q.std()


def main() -> None:
    root, work, name = sys.argv[1:4]
    look, rng = LOOKS[name], np.random.default_rng(sum(map(ord, name)))
    h = Human(Path(root))
    plain = Man(h)
    neck = plain.joint(REST, "neck01")
    m = Man(h, **look["shape"], detail=look["detail"])
    b = m.pose(REST)
    b = b + (neck - m.joint(REST, "neck01"))
    r = h.a["regions"]
    rig = m.rig
    headw = np.eye(len(rig.names))[rig.at["head"]]

    def posed(name2: str) -> dict:
        g = h.fit(name2, m.v * 10)
        w = (rig.w[g["ref"]] * np.abs(g["w"])[..., None]).sum(1)
        w /= w.sum(1, keepdims=True)
        # follow the skin: move by what the skin below moved
        base = (m.v[g["ref"]] * g["w"][..., None]).sum(1)
        now = (b[g["ref"]] * g["w"][..., None]).sum(1)
        g["p"] = now + (g["v"] * 0.1 - base) @ turn([1, 0, 0], -1.1).T
        g["b"] = np.tile(headw, (len(w), 1)) if name2.startswith(("eyes", "hair")) else w
        return g

    f = h.faces
    ok = (r[f] != 255).all(1)
    y = b[f][:, :, 1]
    ok &= y.min(1) > 1.452
    ok &= np.abs(b[f][:, :, 0]).max(1) < 0.1
    ok &= ~(((y < 1.5) & (np.hypot(b[f][:, :, 0], b[f][:, :, 2] - 0.015) > 0.078)).any(1))
    P, Q, T, QT, W = subdivide(b, f[ok], h.uvs.astype(float), h.face_uvs[ok], rig.w)
    under = (P - HEAD) @ TILT  # in the cap's own axes
    hidden = (under[:, 1] > 0.045) & (np.hypot(under[:, 0] / CAP[0], under[:, 2] / CAP[1]) < 1.02)
    keep = ~hidden[Q].all(1)
    Q, QT = Q[keep], QT[keep]
    used = np.unique(QT)
    lo, hi = T[used].min(0) - 0.004, T[used].max(0) + 0.004
    parts = []
    p, q, uv, w = split(P, Q.tolist(), T, QT.tolist(), W)
    parts.append({"m": "face", "p": p, "f": q, "uv": (uv - lo) / (hi - lo), "w": w})

    # the picture of the skin, cut out, enlarged and given what a photograph this small has lost
    size = (1024, 2048)
    im = Image.open(Path(root) / f"textures/skin_{look['skin']}_bare.jpg").convert("RGB")
    X, Y = im.size
    im = im.crop((int(lo[0] * X), int((1 - hi[1]) * Y), int(hi[0] * X), int((1 - lo[1]) * Y))).resize(size, Image.LANCZOS)
    c = np.asarray(im).astype(np.float32) / 255
    gu, gv = np.meshgrid((np.arange(256) + 0.5) / 256, 1 - (np.arange(512) + 0.5) / 512)
    pts = parts[0]["uv"]
    near = cKDTree(pts).query(np.stack([gu, gv], -1).reshape(-1, 2))[1]
    pos = LinearNDInterpolator(pts, p)(np.stack([gu, gv], -1)).reshape(-1, 3)
    pos = np.where(np.isnan(pos), p[near], pos).reshape(512, 256, 3)
    pos = np.stack([np.asarray(Image.fromarray(pos[..., k].astype(np.float32)).resize(size, Image.BICUBIC)) for k in range(3)], -1)
    x, yy, z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]
    st = lambda a, b2, v: np.clip((v - a) / (b2 - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b2 - a), 0, 1))
    shp = c.shape[:2]
    lips = b[np.argmax(np.where((np.abs(b[:, 0]) < 0.004) & (r != 255) & (b[:, 1] > 1.56) & (b[:, 1] < 1.61), b[:, 2], -9))]
    mouth = np.array([0, *LIP(b, r)])
    eye = posed("eyes_high-poly")
    ey = eye["p"][:, 1].mean()
    ex = np.abs(eye["p"][:, 0]).mean()
    # beard: jaw, chin and upper lip; hair: above and behind the ears down to the nape
    jaw = st(ey - 0.038, ey - 0.062, yy) * st(0.0, 0.03, z) * st(1.505, 1.535, yy)
    lipz = np.exp(-(((yy - mouth[1]) / 0.0065) ** 2)) * st(0.03, 0.024, x) * (z > mouth[2] - 0.02)
    jaw = np.clip(jaw * (1 - lipz), 0, 1) * (1 - 0.6 * st(0.02, 0.03, x) * st(mouth[1] - 0.01, mouth[1] + 0.02, yy) * (z > 0.07))
    dots = np.clip(noise(shp, (0.8, 0.8), rng) - 0.6, 0, 1.6) / 1.6
    c *= (1 - jaw * look["beard"] * (0.72 + 0.3 * dots + 0.1 * noise(shp, (30, 30), rng)))[..., None] ** np.array([0.95, 1.0, 0.92])
    scalp = st(0.03, 0.012, z) * st(ey - 0.062 - 0.02 * st(0.0, -0.05, z), ey - 0.03 - 0.02 * st(0, -0.05, z), yy)
    side = st(0.052, 0.034, z) * st(ey - 0.012, ey + 0.004, yy) * (x > 0.05)
    temple = st(ey + 0.03, ey + 0.045, yy)
    scalp = np.clip(np.maximum(np.maximum(scalp * (x > 0.0), side), temple * st(0.075, 0.06, z)), 0, 1)
    ear = near_ear(b, r, pos)
    if look.get("lip"):  # the skin under a moustache is dark with it
        lip = np.exp(-(((yy - mouth[1] - 0.0085 + 0.16 * np.clip(x - 0.012, 0, 1)) / 0.0045) ** 2)) * st(0.031, 0.02, x) * (z > 0.09)
        c = c * (1 - 0.75 * lip[..., None]) + np.array(look["tint"], np.float32) ** (1 / 1.35) * 0.75 * lip[..., None]
    scalp *= 1 - ear
    grain = 0.75 + 0.18 * noise(shp, (0.7, 3.2), rng) + 0.12 * noise(shp, (2, 9), rng)
    scalp = np.clip(scalp * 1.15 + 0.1 * scalp * noise(shp, (1.0, 1.5), rng), 0, 1)[..., None] * 0.9
    c = c * (1 - scalp) + np.array(look["tint"], np.float32) ** (1 / 1.35) * np.clip(grain, 0.3, 1.5)[..., None] * scalp
    # weather: wind-burned cheeks, nose and ears, blotches, pores
    red = (np.exp(-(((x - 0.036) / 0.018) ** 2) - ((yy - (ey - 0.03)) / 0.018) ** 2) * 0.6 + np.exp(-((x / 0.014) ** 2) - ((yy - (ey - 0.035)) / 0.016) ** 2) * 0.7) * (z > 0.05) + ear * 0.5
    c *= 1 - np.clip(red, 0, 1)[..., None] * np.array([0.02, 0.15, 0.17])
    fine = 1 + (0.012 * noise(shp, (1.1, 1.1), rng) + 0.014 * noise(shp, (5, 5), rng) + 0.02 * noise(shp, (22, 22), rng)) * (1 - scalp[..., 0])
    c = np.clip(c * fine[..., None] * np.array([0.93, 0.87, 0.83]), 0, 1)
    out = Path(work) / "tex"
    out.mkdir(exist_ok=True)
    Image.fromarray((c * 255).astype(np.uint8)).save(out / f"face_{name}.jpg", quality=88)

    for kind, n2 in (("eyes", "eyes_high-poly"), ("lash", "eyelashes_eyelashes02"), ("brow", f"eyebrows_{look['brow']}"), ("hair", f"hair_{look['hair']}")):
        g = eye if kind == "eyes" else posed(n2)
        fs, ts = g["f"], g["ft"]
        if kind == "hair":
            u = (g["p"] - HEAD) @ TILT
            inside = u[:, 1] > 0.036
            sel = [i for i, q2 in enumerate(fs) if not inside[q2].all()]
            fs, ts = [fs[i] for i in sel], [ts[i] for i in sel]
            pull = np.clip((u[:, 1] + 0.05) / 0.05, 0, 1)[:, None]  # pressed flat by the cap
            rad = np.hypot(u[:, 0] / (CAP[0] * 0.955), u[:, 2] / (CAP[1] * 0.955))
            rad *= 1 + 0.06 * np.clip((u[:, 1] - 0.004) / 0.03, 0, 1)
            k = np.where(rad > 1, 1 / rad, 1)
            u2 = u.copy()
            u2[:, 0] *= 1 - pull[:, 0] * (1 - k)
            u2[:, 2] *= 1 - pull[:, 0] * (1 - k)
            g["p"] = u2 @ TILT.T + HEAD
        pp, qq, uu, ww = split(g["p"], fs, g["uv"].astype(float), ts, g["b"])
        parts.append({"m": kind, "p": pp, "f": qq, "uv": uu, "w": ww})
    for q2 in parts:  # the skull stays inside its hair, and both inside the band of the cap
        if q2["m"] == "face":
            q2["p0"] = q2["p"].copy()  # as it grew: the hair takes its light from this
            u = (q2["p"] - HEAD) @ TILT
            back = np.clip((-u[:, 2] - 0.02) / 0.025, 0, 1) * np.clip((u[:, 1] + 0.055) / 0.04, 0, 1)
            pull = np.maximum(back, np.clip((u[:, 1] + 0.002) / 0.012, 0, 1))
            rad = np.hypot(u[:, 0] / (CAP[0] * 0.915), u[:, 2] / (CAP[1] * 0.915))
            u[:, [0, 2]] *= (1 - pull * (1 - np.where(rad > 1, 1 / np.maximum(rad, 1e-6), 1)))[:, None]
            q2["p"] = u @ TILT.T + HEAD
    if look.get("lip"):
        nrm = np.zeros_like(p)
        tri = np.array(q)
        nn = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 3]] - p[tri[:, 0]])
        np.add.at(nrm, tri.ravel(), np.repeat(nn, 4, 0))
        nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
        wp, wf = whiskers(p, nrm, cKDTree(p), mouth + [0, 0.0055, 0], look["lip"], rng)
        parts.append({"m": "whisker", "p": wp, "f": wf, "uv": np.zeros((len(wp), 2)), "w": np.tile(headw, (len(wp), 1))})
    (Path(work) / f"head_{name}.pkl").write_bytes(pickle.dumps({"parts": parts, "look": look, "eye": [float(ex), float(ey)], "mouth": mouth, "lips": lips}))
    print(name, {q2["m"]: len(q2["p"]) for q2 in parts}, "mouth", mouth.round(3), "eyes", round(float(ey), 3))


def LIP(b: np.ndarray, r: np.ndarray) -> tuple[float, float]:
    """Height and depth of the line between the lips: the hollow between the two bulges of the profile."""
    k = (np.abs(b[:, 0]) < 0.0035) & (r != 255) & (b[:, 1] > 1.545) & (b[:, 1] < 1.62) & (b[:, 2] > 0.1)
    y, z = b[k, 1], b[k, 2]
    ys = np.linspace(1.552, 1.615, 64)
    prof = np.array([z[np.abs(y - a) < 0.004].max() if (np.abs(y - a) < 0.004).any() else 0 for a in ys])
    prof = gaussian_filter(prof, 1.2)
    lows = [i for i in range(2, 62) if prof[i] < prof[i - 1] and prof[i] <= prof[i + 1]]
    i = max(lows, key=lambda j: min(prof[max(0, j - 14) : j].max(), prof[j : j + 14].max()) - prof[j]) if lows else 30
    return float(ys[i]), float(prof[i])


def near_ear(b: np.ndarray, r: np.ndarray, pos: np.ndarray) -> np.ndarray:
    k = (r != 255) & (np.abs(b[:, 0]) > 0.0745) & (b[:, 1] > 1.57) & (b[:, 1] < 1.7) & (b[:, 2] > -0.02) & (b[:, 2] < 0.06)
    if not k.any():
        return np.zeros(pos.shape[:2], np.float32)
    q = b[k] * [1, 1, 1]
    small = pos[::4, ::4]
    d = cKDTree(np.abs(q)).query(np.abs(small).reshape(-1, 3))[0].reshape(small.shape[:2])
    e = np.clip(1 - (d - 0.002) / 0.004, 0, 1).astype(np.float32)
    return np.asarray(Image.fromarray(e).resize(pos.shape[1::-1], Image.BILINEAR))


if __name__ == "__main__":
    main()
