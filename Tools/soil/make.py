"""Makes the close-up ground: six tiling pictures, 5 m across, grown blade by blade and clod by clod.

Nothing is photographed or copied, so there is no licence to carry. Run: python Tools/soil/make.py
Writes Prototype/game/ground-skin/: relief.jpg (red, green: slope; blue: brightness) and leaf.jpg (how much is plant, not soil).
Each holds the layers one above the other: grass, young wheat, plough, stubble, churned mud, chalk.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

N, SPAN = 1024, 5.0
PX = N / SPAN
rng = np.random.default_rng(1917)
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


def grass() -> Bed:
    b, thick = soil(0.05), fbm(7, 5)
    b.clods(5000, 0.004, 0.015)
    b.blades(*spots(150000, 0.25 + 0.75 * thick), 0.07, 0.035, 1.0)
    b.blades(*spots(60000, np.clip(thick * 2 - 0.8, 0, 1)), 0.11, 0.07, 1.0, (0.7, 1.3))
    b.blades(*spots(9000, 0.3 + 0.7 * fbm(9, 3)), 0.13, 0.06, 0.45, (1.2, 1.7), 1)
    return b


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


def mud() -> Bed:
    lumps = fbm(7, 7, 0.6)
    b = Bed(lumps**1.3 * 0.24, 0.62 + 0.42 * lumps)
    b.clods(26000, 0.006, 0.11, (0.72, 1.14), 0.4, np.clip(lumps * 1.6 - 0.2, 0.08, 1))
    b.blades(*spots(6000, np.clip(fbm(5, 4) * 2.4 - 1.3, 0, 1)), 0.09, 0.04, 0.9, (0.7, 1.1))
    flat = gaussian_filter(np.percentile(b.h, 22) * np.ones((N, N)), 1)
    pool = b.h < flat
    b.h, b.light = np.maximum(b.h, flat), np.where(pool, 0.5, b.light)
    return b


def chalk() -> Bed:
    b = soil(0.03)
    b.light += 0.1
    b.clods(60000, 0.004, 0.05, (0.86, 1.3), 0.45)
    return b


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    relief, leaf = [], []
    for make in (grass, wheat, plough, stubble, mud, chalk):
        b = make()
        h = gaussian_filter(b.h, 0.7, mode="wrap")
        hollow = np.clip((h - gaussian_filter(h, 9, mode="wrap")) / 0.035, -1, 1) * 0.3 + np.clip((h - gaussian_filter(h, 40, mode="wrap")) / 0.08, -1, 1) * 0.16
        light = gaussian_filter(b.light, 0.45, mode="wrap") * (1 + hollow)
        light /= gaussian_filter(light, 70, mode="wrap") ** 0.8  # nothing broad may stand out, or the repeats show
        light *= 0.5 / light.mean()
        dx, dy = ((np.roll(h, -1, a) - np.roll(h, 1, a)) * PX / 2 for a in (1, 0))
        soft = 1 - 0.6 * gaussian_filter(b.leaf, 0.6, mode="wrap")
        dx, dy = dx * soft, dy * soft
        k = 1 / np.sqrt(1 + dx**2 + dy**2)
        relief.append(np.stack([0.5 - dx * k * 0.5, 0.5 + dy * k * 0.5, light], -1))
        leaf.append(gaussian_filter(b.leaf, 0.6, mode="wrap"))
        print(make.__name__, "leaf", round(float(b.leaf.mean()), 2), "slope", round(float(np.hypot(dx, dy).mean()), 2))
    for name, layers in (("relief", relief), ("leaf", leaf)):
        a = (np.clip(np.concatenate(layers), 0, 1) * 255 + 0.5).astype(np.uint8)
        Image.fromarray(a).save(OUT / f"{name}.jpg", quality=86, subsampling=0)


if __name__ == "__main__":
    main()
