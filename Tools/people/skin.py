"""The picture of a man's skin, and the relief that goes with it. Drawn at about eight dots to the millimetre.

The MakeHuman pictures give a face 500 dots across. They supply the broad colour and the real folds; pores, the lines of the lips,
stubble, clipped hair, veins and moles are drawn here, each at its true size, from the place on the head that every dot belongs to.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.interpolate import LinearNDInterpolator, PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

SHEET = 2048
WIDE = 1536  # the head; what is left of it on the right holds the eyes, the lashes, the neck and the mouth
STRIP = {"eyes": (1536, 0, 512, 512), "lash": (1536, 512, 512, 256), "neck": (1536, 768, 512, 384), "mouth": (1536, 1152, 256, 256), "socket": (1792, 1152, 256, 256), "strand": (1536, 1408, 512, 256)}
MID = 0.4835
ACROSS = PchipInterpolator([-0.3355, -0.118, 0, 0.118, 0.3355], [6, 190, 768, 1346, 1530])
DOWN = PchipInterpolator([0.640, 0.765, 0.965, 0.995], [4, 300, 1890, 2044])
RELIEF = 0.0016  # metres from the lowest to the highest value of the relief


def step(a: float, b: float, v: np.ndarray) -> np.ndarray:
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def place(uv: np.ndarray) -> np.ndarray:
    """From MakeHuman's own picture places to dots on this sheet. The face gets by far the largest share."""
    u, v = uv[:, 0], uv[:, 1]
    out = np.stack([ACROSS(np.clip(v - MID, -0.3355, 0.3355)), DOWN(np.clip(u, 0.640, 0.995))], 1)
    for name, (u0, u1, v0, v1), sel in (("neck", (0.24, 0.522, 0.853, 0.977), v > 0.84), ("mouth", (0.755, 0.927, 0.01, 0.139), (v < 0.145) & (u > 0.6)), ("socket", (0.01, 0.153, 0.545, 0.635), u < 0.2)):
        x, y, w, h = STRIP[name]
        out[sel] = np.stack([x + 3 + (u[sel] - u0) / (u1 - u0) * (w - 6), y + 3 + (v1 - v[sel]) / (v1 - v0) * (h - 6)], 1)
    return out


def sources() -> tuple[np.ndarray, np.ndarray]:
    """For every dot of the sheet, where it lies in MakeHuman's picture."""
    g = np.linspace(0.640, 0.995, 4000)
    row = np.interp(np.arange(SHEET) + 0.5, DOWN(g), g)
    g = np.linspace(-0.3355, 0.3355, 4000)
    col = np.interp(np.arange(WIDE) + 0.5, ACROSS(g), g) + MID
    U, Vv = np.zeros((SHEET, SHEET), np.float32), np.zeros((SHEET, SHEET), np.float32)
    U[:, :WIDE], Vv[:, :WIDE] = row[:, None], col[None]
    for name, (u0, u1, v0, v1) in (("neck", (0.24, 0.522, 0.853, 0.977)), ("mouth", (0.755, 0.927, 0.01, 0.139)), ("socket", (0.01, 0.153, 0.545, 0.635))):
        x, y, w, h = STRIP[name]
        U[y : y + h, x : x + w] = u0 + (np.arange(w) - 2.5) / (w - 6) * (u1 - u0)
        Vv[y : y + h, x : x + w] = (v1 - (np.arange(h) - 2.5) / (h - 6) * (v1 - v0))[:, None]
    return U, Vv


def sample(path: Path, U: np.ndarray, Vv: np.ndarray) -> np.ndarray:
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255
    q = np.stack([(1 - Vv) * im.shape[0] - 0.5, U * im.shape[1] - 0.5])
    return np.stack([map_coordinates(im[..., k], q, order=3, mode="nearest") for k in range(3)], -1).clip(0, 1)


def where(dots: np.ndarray, p: np.ndarray) -> np.ndarray:
    """The place on the head, in metres, of every dot of the head and of the neck."""
    n = SHEET // 4
    gx, gy = np.meshgrid((np.arange(n) + 0.5) * 4, (np.arange(n) + 0.5) * 4)
    q = np.stack([gx, gy], -1).reshape(-1, 2)
    pos = LinearNDInterpolator(dots, p)(q)
    gone = np.isnan(pos[:, 0])
    pos[gone] = p[cKDTree(dots).query(q[gone])[1]]
    pos = pos.reshape(n, n, 3).astype(np.float32)
    return np.stack([np.asarray(Image.fromarray(pos[..., k]).resize((SHEET, SHEET), Image.BICUBIC)) for k in range(3)], -1)


def noise(shape: tuple, size: tuple | float, rng: np.random.Generator) -> np.ndarray:
    """Even grain of a given width in dots, with a spread of one. Wide grain is worked out small and enlarged."""
    s = np.array([size, size] if np.isscalar(size) else size, float)
    k = int(max(1, s.min() // 2))
    small = (shape[0] // k + 1, shape[1] // k + 1)
    q = gaussian_filter(rng.normal(size=small).astype(np.float32), s / k, mode="wrap")
    q /= q.std()
    return q if k == 1 and q.shape == shape else np.asarray(Image.fromarray(q).resize((small[1] * k, small[0] * k), Image.BICUBIC))[: shape[0], : shape[1]]


class Pen:
    """Draws short strokes that follow a direction given on the head, not on the sheet."""

    def __init__(self, pos: np.ndarray):
        self.pos = pos
        self.gx, self.gy = (np.gradient(gaussian_filter(pos, (3, 3, 0)), axis=1), np.gradient(gaussian_filter(pos, (3, 3, 0)), axis=0))

    def dots(self, density: np.ndarray, count: int, rng: np.random.Generator) -> np.ndarray:
        """Places drawn at random, evenly over the skin itself, thinned by density. count: as many as there would be on the whole head."""
        area = np.linalg.norm(np.cross(self.gx[::4, ::4], self.gy[::4, ::4]), axis=-1)
        w = (area * density[::4, ::4])[:, : WIDE // 4].ravel()
        i = rng.choice(len(w), int(count * w.sum() / area[:, : WIDE // 4].sum()), p=w / w.sum())
        return np.stack([i % (WIDE // 4), i // (WIDE // 4)], 1) * 4 + rng.uniform(0, 4, (len(i), 2))

    def blots(self, at: np.ndarray, size: np.ndarray, dark: np.ndarray) -> np.ndarray:
        """Round marks. size: metres across."""
        out = np.zeros((SHEET, SHEET), np.float32)
        for (x, y), r, k in zip(at.astype(int), size / 2, dark):
            x, y = int(np.clip(x, 24, SHEET - 25)), int(np.clip(y, 24, SHEET - 25))
            w = self.pos[y - 24 : y + 25, x - 24 : x + 25]
            d = ((w - self.pos[y, x]) ** 2).sum(-1) / r**2
            s = out[y - 24 : y + 25, x - 24 : x + 25]
            np.maximum(s, k * np.exp(-(d**1.5)), out=s)
        return out

    def stroke(self, at: np.ndarray, way: np.ndarray, long: np.ndarray, thick: float, rng: np.random.Generator, fade: float = 0.5) -> np.ndarray:
        """way: 3D directions; long, thick: metres. Gives how far each dot is covered, 0 to 1."""
        ix, iy = (at[:, 0].astype(int).clip(0, SHEET - 1), at[:, 1].astype(int).clip(0, SHEET - 1))
        a, b = self.gx[iy, ix], self.gy[iy, ix]
        aa, bb, ab = (a * a).sum(1), (b * b).sum(1), (a * b).sum(1)
        det = np.maximum(aa * bb - ab * ab, 1e-14)
        da, db = (way * a).sum(1), (way * b).sum(1)
        d = np.stack([(bb * da - ab * db) / det, (aa * db - ab * da) / det], 1)
        d = d / np.maximum(np.linalg.norm(a * d[:, :1] + b * d[:, 1:], axis=1), 1e-9)[:, None] * long[:, None]
        n = int(np.clip(np.linalg.norm(d, axis=1).max(), 3, 60))
        out = np.zeros((SHEET, SHEET), np.float32)
        cover = np.clip(thick / np.sqrt(np.sqrt(det)), 0, 1) * rng.uniform(0.6, 1, len(at))
        bow = rng.normal(0, 0.12, len(at))[:, None] * np.stack([-d[:, 1], d[:, 0]], 1)
        each = np.maximum(1, np.linalg.norm(d, axis=1) / n)
        for k in range(n):
            t = k / (n - 1)
            q = at + d * t + bow * t * t
            x, y = np.floor(q[:, 0]).astype(int), np.floor(q[:, 1]).astype(int)
            fx, fy = q[:, 0] - x, q[:, 1] - y
            c = cover * (1 - t * fade) * np.minimum(1, each) * min(1.0, 2.4 * float(np.median(np.linalg.norm(d, axis=1))) / n)
            for i, j, w in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
                ok = (x + i >= 0) & (x + i < SHEET) & (y + j >= 0) & (y + j < SHEET)
                np.add.at(out, (y[ok] + j, x[ok] + i), (c * w)[ok])
        return 1 - np.exp(-out)


def flow(p: np.ndarray) -> np.ndarray:
    """Which way the hair lies: down, and back over the ears; at the nape towards the middle."""
    back = step(-0.02, 0.05, p[:, 2])
    d = np.stack([-np.sign(p[:, 0]) * 0.25 * (1 - back), np.full(len(p), -1.0), -0.75 * back - 0.05], 1)
    return d / np.linalg.norm(d, axis=1, keepdims=True)


def grows(p: np.ndarray, ey: float, wave: np.ndarray | float = 0.0) -> np.ndarray:
    """How thickly the hair of the head grows, 0 to 1: short back and sides, fading out at the neck and before the ears. wave: metres the edge wanders."""
    x, y, z = np.abs(p[..., 0]), p[..., 1] + wave, p[..., 2] + wave
    nape = step(ey - 0.074, ey - 0.03, y - 0.012 * step(0.0, -0.05, z)) * step(0.022, 0.006, z)
    over = step(ey - 0.004, ey + 0.014, y) * step(0.052, 0.046, z)
    burn = step(ey - 0.03, ey - 0.014, y) * step(0.047, 0.043, z) * step(0.022, 0.026, z) * (x > 0.055)
    temple = step(ey + 0.018, ey + 0.036, y) * step(0.068 - 0.2 * np.clip(ey + 0.05 - y, 0, 0.05), 0.060 - 0.2 * np.clip(ey + 0.05 - y, 0, 0.05), z)
    return np.clip(np.maximum.reduce([nape, over, burn, temple]), 0, 1)


def picture(root: Path, look: dict, dots: np.ndarray, p: np.ndarray, mark: dict, rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    """dots, p: the corners of the head on the sheet and in space. mark: eye (x, y, z), mouth (y, z), ear (function). Gives colour and relief (metres)."""
    U, Vv = sources()
    shape = (SHEET, SHEET)
    age = look["years"]
    old = np.clip((age - 22) / 38, 0, 1)
    tex = root / "textures"
    a, b, c3 = (sample(tex / f"skin_{n}_caucasian_male_bare.jpg", U, Vv) for n in ("young", "middleage", "old"))
    t = np.clip((age - 18) / 17, 0, 1)
    c = a * (1 - t) + b * t
    lum = lambda q: q @ np.array([0.3, 0.55, 0.15], np.float32)
    # the folds of the old man's picture, by age, and those of the middle-aged one: colour and relief
    fold = lambda q, s: lum(q) - gaussian_filter(lum(q), s)
    lines = np.clip(fold(c3, 14), -0.16, 0.09) * (0.08 + 0.85 * old) + np.clip(fold(b, 14), -0.12, 0.08) * 0.6
    pos = where(dots, p)
    x, y, z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]
    ex, ey, _ = mark["eye"]
    my, _ = mark["mouth"]
    front = step(0.02, 0.06, z)
    ear = mark["ear"](pos)
    head = np.zeros(shape, bool)
    head[:, :WIDE] = True
    calm = 1 - np.exp(-(((x - ex) / 0.021) ** 2) - ((y - ey) / 0.012) ** 2) * (z > 0.05)  # the lids keep their own fine lines
    lines *= 0.35 + 0.65 * calm
    lines[~head] *= 0.3

    # ---- colour ----
    even = np.stack([gaussian_filter(c[..., k], 60) for k in range(3)], -1)
    skin = np.array(look["skin"], np.float32)
    middle = c[(front > 0.9) & (np.abs(y - ey + 0.03) < 0.05) & head].mean(0)
    c = c - (even - middle) * 0.55  # MakeHuman's own shading of the cheeks, half taken out
    c = middle + (c - middle) * np.array([1.0, 0.95, 0.9])
    c *= skin / middle
    c = c * (1 + lines[..., None] * np.array([1.0, 1.25, 1.35]))
    # lips: a man's, dry, hardly redder than the skin; the line between them dark
    across = np.abs(Vv - MID) / 0.0215
    lip = step(0.8925, 0.8965, U - 0.011 * across**2.2 - 0.0012 * np.exp(-((across / 0.14) ** 2))) * step(0.9285, 0.9225, U + 0.0135 * across**2.4) * step(1.02, 0.9, across) * head
    lipc = skin * np.array([0.86, 0.66, 0.66]) * (0.9 + 0.1 * noise(shape, (9, 1.3), rng)[..., None])
    c = c * (1 - lip[..., None] * 0.72) + lipc * lip[..., None] * 0.72
    seam = np.exp(-(((U - 0.9098) / 0.0021) ** 2)) * step(1.04, 0.9, across) * head
    c *= 1 - seam[..., None] * np.array([0.5, 0.62, 0.62])
    # the bands every painter knows: yellower above, redder through the middle, bluer where the beard is
    cheek = np.exp(-(((x - 0.041) / 0.02) ** 2) - ((y - (ey - 0.031)) / 0.019) ** 2) * front
    tip = np.exp(-((x / 0.0135) ** 2) - ((y - (ey - 0.038)) / 0.014) ** 2) * step(0.105, 0.125, z)
    wind = np.clip(cheek * 0.75 + tip * 0.85 + ear * 0.6, 0, 1) * look.get("ruddy", 0.6)
    blotch = 1 + 0.35 * noise(shape, 38, rng) + 0.25 * noise(shape, 14, rng)
    c *= 1 - (wind * np.clip(blotch, 0.2, 2))[..., None] * np.array([0.03, 0.2, 0.2])
    brow = step(ey + 0.02, ey + 0.045, y) * front  # the cap has kept the sun off it
    c *= 1 + brow[..., None] * np.array([0.035, 0.05, 0.05])
    under = np.exp(-(((x - ex + 0.004) / 0.013) ** 2) - ((y - (ey - 0.0135)) / 0.006) ** 2) * front  # short of sleep
    c *= 1 - under[..., None] * np.array([0.10, 0.13, 0.08]) * look.get("tired", 0.7)
    lid = np.exp(-(((x - ex) / 0.018) ** 2) - ((y - ey) / 0.0085) ** 2) * front
    c *= 1 - lid[..., None] * np.array([0.05, 0.16, 0.13])
    # veins: threads of red on nose and cheeks
    vein = np.exp(-((noise(shape, 7, rng) / 0.09) ** 2)) * step(0.3, 1.2, noise(shape, 26, rng)) * np.clip(cheek + tip, 0, 1)
    c *= 1 - vein[..., None] * np.array([0.02, 0.16, 0.14]) * (0.3 + old)
    c *= 1 + (0.021 * noise(shape, 26, rng) + 0.016 * noise(shape, 9, rng) + 0.022 * noise(shape, 3, rng))[..., None] * np.array([0.8, 1.1, 1.2])
    pen = Pen(pos)
    far = 1 - np.clip(lip + lid * 0.7, 0, 1)
    spots = pen.dots(front * far + 0.05, int(look.get("freckles", 0) * 9000 + 260 * old + 40), rng)
    s = pen.blots(spots, rng.uniform(0.0003, 0.0009, len(spots)), rng.uniform(0.2, 0.9, len(spots))) * (0.75 + 0.25 * noise(shape, 2, rng))
    c *= 1 - s[..., None] * np.array([0.10, 0.20, 0.27]) * 0.85
    moles = pen.dots(front * far * step(0.012, 0.03, x), 40, rng)[:3]
    m = pen.blots(moles, rng.uniform(0.0008, 0.0013, len(moles)), np.ones(len(moles)))
    c *= 1 - m[..., None] * np.array([0.38, 0.5, 0.55])

    # ---- relief ----
    n1 = noise(shape, 1.0, rng)
    oily = np.clip(np.exp(-((x / 0.022) ** 2) - ((y - (ey - 0.03)) / 0.022) ** 2) + 0.75 * cheek + 0.35 * brow + 0.3 * np.exp(-((x / 0.02) ** 2) - ((y - (my - 0.028)) / 0.012) ** 2), 0, 1) * front * far
    pit = noise(shape, 2.7, rng)
    pores = np.clip(pit - 0.95, 0, 1.6)
    h = -pores * 0.0001 * (0.25 + oily) * (0.8 + 0.5 * old)
    h += (noise(shape, 1.8, rng) * 0.000008 + n1 * 0.000004 + noise(shape, (1.4, 5), rng) * 0.000006 + noise(shape, (5, 1.4), rng) * 0.000006) * far
    h += lines * 0.0030
    h += lip * (-np.abs(noise(shape, (16, 2.2), rng)) * 0.00010 + 0.00005 * noise(shape, (5, 3), rng))
    h -= seam * 0.0003
    c *= 1 - (pores * (0.1 + 0.2 * oily))[..., None] * np.array([0.35, 0.5, 0.5])
    h += m * 0.00025

    # ---- beard, clipped hair ----
    tint = np.array(look["tint"], np.float32) ** (1 / 1.35)
    jaw = step(ey - 0.036, ey - 0.066, y + 0.35 * np.clip(x - 0.03, 0, 1)) * step(0.0, 0.028, z) * step(1.500, 1.535, y)
    jaw *= 1 - 0.75 * step(0.017, 0.028, x) * step(my - 0.006, my + 0.02, y) * (z > 0.06)  # less high on the cheek
    jaw = np.clip(jaw * (1 - np.clip(lip * 1.6, 0, 1)) * (1 - ear) * (0.75 + 0.18 * noise(shape, 60, rng)), 0, 1) * (z > 0.0)
    lipless = np.exp(-(((y - my - 0.0125) / 0.0042) ** 2)) * step(0.027, 0.02, x) * step(0.08, 0.1, z) * step(0.0008, 0.0035, x)
    jaw = np.maximum(jaw, lipless)
    beard = look["beard"]
    c *= 1 - (jaw * beard)[..., None] * np.array([0.30, 0.24, 0.17])  # the roots, seen through the skin
    at = pen.dots(jaw, int(70000 * (0.35 + 0.65 * beard)), rng)
    way = np.stack([rng.normal(0, 0.35, len(at)), np.full(len(at), -1.0), rng.normal(0, 0.3, len(at))], 1)
    st = pen.stroke(at, way, rng.uniform(0.0003, 0.0011, len(at)) * (0.6 + beard), 0.00009, rng, 0.3)
    c = c * (1 - st[..., None] * 0.85 * (0.3 + 0.7 * beard)) + tint * 0.75 * st[..., None] * 0.85 * (0.3 + 0.7 * beard)
    h += st * 0.00004 * beard
    if look.get("lip"):  # under a moustache the skin is in its shade
        ls = np.exp(-(((y - my - 0.0115 + 0.16 * np.clip(x - 0.012, 0, 1)) / 0.0048) ** 2)) * step(0.031, 0.02, x) * (z > 0.08)
        c = c * (1 - 0.6 * ls[..., None]) + tint * 0.7 * 0.6 * ls[..., None]
    wave = 0.0016 * noise(shape, 30, rng) + 0.0011 * noise(shape, 9, rng)
    g = grows(pos, ey, wave) * (ear < 0.03) * head
    c = c * (1 - 0.62 * g[..., None] ** 1.5) + tint * 0.9 * 0.62 * g[..., None] ** 1.5
    at = pen.dots(g**0.8, 60000, rng)
    q = pos[at[:, 1].astype(int).clip(0, SHEET - 1), at[:, 0].astype(int).clip(0, SHEET - 1)]
    way = flow(q) + rng.normal(0, 0.16, (len(q), 3))
    for k in range(3):
        sel = np.arange(len(at)) % 3 == k
        thick = g[at[sel, 1].astype(int).clip(0, SHEET - 1), at[sel, 0].astype(int).clip(0, SHEET - 1)]
        st = pen.stroke(at[sel], way[sel], 0.0012 + 0.005 * thick, 0.00011, rng, 0.6)[..., None]
        shade = tint * (0.62 + 0.34 * k)
        if look.get("grey") and k == 2:
            shade = shade * (1 - look["grey"]) + np.array([0.62, 0.61, 0.59]) * look["grey"]
        c = c * (1 - st * 0.8) + shade * st * 0.8
        h += st[..., 0] * 0.00005
    x0, y0, w0, h0 = STRIP["mouth"]
    c[y0 : y0 + h0, x0 : x0 + w0] = [0.30, 0.13, 0.12]
    return np.clip(c, 0, 1), h


def eye(root: Path, colour: str, rng: np.random.Generator) -> np.ndarray:
    """The front half of an eyeball seen from before: 512 dots for 2 radii. The iris is MakeHuman's; its dark rim, the depth and the veins are drawn."""
    im = np.asarray(Image.open(root / f"textures/eyes_{colour}.png").convert("RGB")).astype(np.float32) / 255
    k = im.shape[0] / 512
    n = 512
    gy, gx = np.mgrid[:n, :n]
    X, Y = (gx + 0.5) / 256 - 1, (gy + 0.5) / 256 - 1
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    iris = 0.395
    src = np.where(r < iris, r / iris * 58, 58 + (r - iris) / (1 - iris) * 84)
    q = np.stack([(359 + np.sin(a) * src) * k, (150 + np.cos(a) * src) * k])
    c = np.stack([map_coordinates(im[..., j], q, order=1) for j in range(3)], -1)
    g = c.mean(-1, keepdims=True)
    white = r >= iris
    c = np.where(white[..., None], (g + (c - g) * 0.8) * np.array([0.90, 0.87, 0.83]), (g + (c - g) * 0.7) * 0.82)
    rim = np.exp(-(((r - iris * 0.985) / 0.035) ** 2))
    c *= 1 - rim[..., None] * np.array([0.78, 0.74, 0.7])
    pupil = step(iris * 0.34, iris * 0.29, r)
    c *= 1 - 0.95 * pupil[..., None]
    top = step(-0.05, -0.40, Y) * (r < iris)  # the lid's shade
    c *= 1 - 0.45 * top[..., None]
    red = np.exp(-((noise((n, n), 5, rng) / 0.10) ** 2)) * step(0.55, 0.9, np.abs(X)) * white * step(-0.2, 0.9, noise((n, n), 20, rng))
    c *= 1 - red[..., None] * np.array([0.05, 0.28, 0.26])
    inner = step(0.55, 1.0, np.abs(X)) * white
    c *= 1 - inner[..., None] * np.array([0.06, 0.2, 0.2])
    return c.clip(0, 1)
