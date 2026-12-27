"""Makes the close-up ground: nine tiling pictures.

Grass, mud, broken earth and the three seen from the air are photographs from Poly Haven (polyhaven.com, CC0: free for any
use, no credit needed). Wheat, plough and stubble are grown here row by row, over the grain of a photograph.
Run: python Tools/soil/make.py. Writes Prototype/game/ground-skin/: relief.jpg (red, green: slope; blue: how much is plant,
not soil) and tone.jpg (colour against the picture's own average; half is average). The layers lie one above the other: grass, wheat,
plough, stubble, mud, broken earth; then from the air grassland, bare field and churned ground.
"""

import tempfile
import urllib.request
from collections.abc import Callable
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

N, SPAN = 1024, 5.0
PX = N / SPAN
rng = np.random.default_rng(1917)
KEPT = Path(tempfile.gettempdir()) / "ph2k"
OUT = Path(__file__).parents[2] / "Prototype/game/ground-skin"


def fbm(cells: int, octaves: int, fall: float = 0.55) -> np.ndarray:
    """Tiling noise, 0 to 1."""
    total, amp = np.zeros((N, N)), 1.0
    y, x = np.mgrid[0:N, 0:N] / N
    for _ in range(octaves):
        g = rng.random((cells, cells))
        total += amp * map_coordinates(g, [y * cells, x * cells], order=3, mode="grid-wrap")
        cells, amp = cells * 2, amp * fall
        if cells > N // 2:
            break
    lo, hi = np.percentile(total, [0.5, 99.5])
    return np.clip((total - lo) / (hi - lo), 0, 1)


class Bed:
    """Height in metres, brightness and leaf cover, built up by dropping things on it; the highest thing shows."""

    def __init__(self, height: np.ndarray, light: np.ndarray) -> None:
        self.h, self.light, self.leaf = height.copy(), light.copy(), np.zeros((N, N))

    def drop(self, x: np.ndarray, y: np.ndarray, h: np.ndarray, light: np.ndarray, leaf: float) -> None:
        x, y = np.floor(x * PX).astype(int) % N, np.floor(y * PX).astype(int) % N
        h = h + self.h[y, x] * 0.8
        order = np.argsort(h, axis=None)
        i = (y * N + x).ravel()[order]
        h, light = h.ravel()[order], np.broadcast_to(light, h.shape).ravel()[order]
        keep = h > self.h.ravel()[i]
        self.h.ravel()[i[keep]], self.light.ravel()[i[keep]], self.leaf.ravel()[i[keep]] = h[keep], light[keep], leaf

    def blades(self, x: np.ndarray, y: np.ndarray, long: float, tall: float, leaf: float, tone: tuple = (0.75, 1.15), wide: int = 2) -> None:
        n, t = len(x), np.linspace(0, 1, 36)[None, :]
        a, size = rng.random(n)[:, None] * 6.283, (0.5 + rng.random(n))[:, None]
        bend = (rng.random(n)[:, None] - 0.5) * 1.4
        lit = rng.uniform(*tone, n)[:, None] * (0.62 + 0.45 * t)
        for k in range(wide):
            o = (k - (wide - 1) / 2) / PX * (1 - t * 0.6)
            q = a + bend * t
            self.drop(x[:, None] + np.cos(q) * long * size * t - np.sin(a) * o, y[:, None] + np.sin(q) * long * size * t + np.cos(a) * o, tall * size * np.sin(t * 2.2), lit, leaf)

    def clods(self, n: int, small: float, big: float, tone: tuple = (0.8, 1.12), sink: float = 0.5, where: np.ndarray | None = None) -> None:
        x, y, r = rng.random(n) * SPAN, rng.random(n) * SPAN, small * (big / small) ** (rng.random(n) ** 2.2)
        if where is not None:
            keep = rng.random(n) < where[(y * PX).astype(int) % N, (x * PX).astype(int) % N]
            x, y, r = x[keep], y[keep], r[keep]
        for lo, hi, m in [(0, 0.012, 7), (0.012, 0.03, 15), (0.03, 0.2, 63)]:
            s = (r >= lo) & (r < hi)
            if not s.any():
                continue
            u, v = (g.ravel()[None, :] for g in np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, m)))
            c, R, a = int(s.sum()), r[s][:, None], rng.random(s.sum())[:, None] * 6.283
            lump = 1 + 0.13 * np.sin(2 * np.arctan2(v, u) + a * 3) + 0.08 * np.sin(3 * np.arctan2(v, u) - a * 2)
            d = np.hypot(u, v) * 1.25 / lump
            face = np.clip(1 - d**2.6, 0, 1) ** 0.6 * (1 + 0.35 * (u * np.cos(a) + v * np.sin(a)))
            h = np.where(d < 1, R * face * (1 - sink) * 1.3, -9)
            self.drop(x[s][:, None] + u * R, y[s][:, None] + v * R, h, rng.uniform(*tone, c)[:, None] * (0.9 + 0.12 * face), 0.0)


def spots(n: int, where: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    x, y = rng.random(n) * SPAN, rng.random(n) * SPAN
    keep = rng.random(n) < where[(y * PX).astype(int) % N, (x * PX).astype(int) % N]
    return x[keep], y[keep]


def soil(rough: float) -> Bed:
    return Bed(fbm(5, 7) * rough, 0.72 + 0.3 * fbm(24, 6, 0.8))


def rows(gap: float) -> tuple[np.ndarray, np.ndarray]:
    """Rows run along y. Phase 0 to 1 across each row, and the number of the row."""
    x = np.mgrid[0:N, 0:N][1] / N * SPAN + (fbm(6, 3) - 0.5) * 0.06
    return (x / gap) % 1, np.floor(x / gap)


def wheat() -> Bed:
    b = soil(0.03)
    phase, _ = rows(SPAN / 28)
    b.clods(26000, 0.004, 0.022)
    row = np.exp(-(((phase - 0.5) / 0.13) ** 2)) * (0.45 + 0.55 * fbm(14, 4))
    b.blades(*spots(330000, row), 0.075, 0.05, 1.0, (0.75, 1.25))
    return b


def plough() -> Bed:
    phase, _ = rows(SPAN / 16)
    ridge = 0.5 - 0.5 * np.cos(6.283 * phase**1.5)
    ridge = ridge * (0.6 + 0.4 * fbm(10, 4))
    b = Bed(ridge * 0.09 + fbm(12, 7, 0.7) * 0.09, 0.7 + 0.2 * ridge + 0.14 * fbm(30, 5, 0.8))
    b.clods(60000, 0.005, 0.085, sink=0.4, where=0.3 + 0.7 * ridge)
    b.blades(*spots(1500, 1 - ridge), 0.09, 0.012, 0.6, (1.1, 1.5), 1)
    return b


def stubble() -> Bed:
    b = soil(0.035)
    phase, _ = rows(SPAN / 25)
    b.clods(30000, 0.004, 0.03)
    row = np.exp(-(((phase - 0.5) / 0.12) ** 2))
    b.blades(*spots(70000, row), 0.022, 0.09, 0.55, (1.0, 1.5))
    b.blades(*spots(22000, 0.2 + fbm(8, 4) * 0.8), 0.13, 0.012, 0.55, (1.0, 1.6), 1)
    b.blades(*spots(30000, np.clip(fbm(6, 4) * 2.6 - 1.4, 0, 1)), 0.06, 0.03, 1.0, (0.7, 1.1))
    return b


def photo(name: str, kind: str) -> np.ndarray:
    """A picture from Poly Haven (CC0: free for any use). Fetched once and kept out of the repository."""
    KEPT.mkdir(parents=True, exist_ok=True)
    f = KEPT / f"{name}_{kind}_2k.jpg"
    if not f.exists():
        ask = urllib.request.Request(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{name}/{f.name}", headers={"User-Agent": "soil-maker"})
        with urllib.request.urlopen(ask, timeout=120) as r:
            f.write_bytes(r.read())
    return np.asarray(Image.open(f).convert("RGB").resize((N, N), Image.LANCZOS), np.float32) / 255


def even(c: np.ndarray, broad: float, keep: float, hue: float) -> np.ndarray:
    """Colour against its own average, 0.5 = average. What is broader than `broad` pixels is held back, or the repeats show."""
    c = c**2.2
    wide = np.stack([gaussian_filter(c[..., k], broad, mode="wrap") for k in range(3)], -1)
    c = c / (wide / wide.mean((0, 1))) ** (1 - keep)
    c /= c.mean((0, 1))
    grey = (c @ np.array([0.3, 0.59, 0.11]))[..., None]
    return (grey + (c - grey) * hue) * 0.5


def from_photo(name: str, broad: float = 60, keep: float = 0.25, tilt: float = 1.0, hue: float = 0.7, green: bool = False) -> tuple[np.ndarray, np.ndarray]:
    c, n = photo(name, "diff"), photo(name, "nor_gl")
    leaf = np.clip((c[..., 1] - c[..., 0]) * 9 + 0.35, 0, 1) if green else np.zeros((N, N))
    slope = np.clip((n[..., :2] - 0.5) * tilt + 0.5, 0, 1)
    return np.concatenate([slope, gaussian_filter(leaf, 0.8, mode="wrap")[..., None]], -1), even(c, broad, keep, hue)


def grown(make: Callable[[], Bed], skin: str) -> tuple[np.ndarray, np.ndarray]:
    """Rows are grown, because no free photograph has them; the earth between them takes its grain from a photograph."""
    b, (bump, grain) = make(), from_photo(skin)
    h = gaussian_filter(b.h, 0.7, mode="wrap")
    hollow = np.clip((h - gaussian_filter(h, 9, mode="wrap")) / 0.035, -1, 1) * 0.3 + np.clip((h - gaussian_filter(h, 40, mode="wrap")) / 0.08, -1, 1) * 0.16
    light = gaussian_filter(b.light, 0.45, mode="wrap") * (1 + hollow)
    light /= gaussian_filter(light, 70, mode="wrap") ** 0.8
    light /= light.mean()
    leaf = gaussian_filter(b.leaf, 0.6, mode="wrap")
    dx, dy = ((np.roll(h, -1, a) - np.roll(h, 1, a)) * PX / 2 * (1 - 0.6 * leaf) for a in (1, 0))
    k = 1 / np.sqrt(1 + dx**2 + dy**2)
    slope = np.stack([0.5 - dx * k * 0.5, 0.5 + dy * k * 0.5], -1) + (bump[..., :2] - 0.5) * 0.6 * (1 - leaf[..., None])
    colour = 0.5 * light[..., None] * (1 + (grain * 2 - 1) * 0.8 * (1 - leaf[..., None]))
    return np.concatenate([slope, leaf[..., None]], -1), colour / colour.mean((0, 1)) * 0.5


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    layers = [
        from_photo("grass_ground", green=True, tilt=1.2),
        grown(wheat, "farm_soil"),
        grown(plough, "brown_mud_02"),
        grown(stubble, "withered_grass"),
        from_photo("brown_mud_03"),
        from_photo("brown_mud_02"),
        # seen from the air: 15 to 20 m across
        from_photo("aerial_grass_rock", 160, 0.55, 1.5, 0.25),
        from_photo("dirt_aerial_02", 160, 0.55, 1.5, 0.25),
        from_photo("aerial_ground_rock", 160, 0.55, 1.5, 0.25),
    ]
    for name, part in (("relief", 0), ("tone", 1)):
        a = (np.clip(np.concatenate([x[part] for x in layers]), 0, 1) * 255 + 0.5).astype(np.uint8)
        Image.fromarray(a).save(OUT / f"{name}.jpg", quality=84, subsampling=0 if name == "relief" else 2)
        print(name, a.shape, (OUT / f"{name}.jpg").stat().st_size // 1024, "kB")


if __name__ == "__main__":
    main()
