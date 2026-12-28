"""Finer ground for Flanders: downloads the 1 m survey and turns it into tiles the game streams from disk.

    python Tools/terrain/flanders_fine.py fetch [--limit N]   download, about 6 GB kept (stop and restart whenever you like)
    python Tools/terrain/flanders_fine.py build               write the tiles the game reads, about 10 GB

Data goes to ATL_FLANDERS (default: a folder "atl-flanders" beside the repo), the finished tiles to
"ground-flanders" beside Arras's "ground" in ATL_TERRAIN. None of it goes into git.
Needs numpy, scipy, Pillow and pyproj. Sources: Digitaal Vlaanderen (DHMV II, flown 2013 to 2015) and, in France, IGN.
"""

import argparse
import concurrent.futures as cf
import functools
import io
import json
import math
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

import arras
import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
DATA = Path(os.environ.get("ATL_FLANDERS", REPO.parent / "atl-flanders"))
OUT = Path(os.environ.get("ATL_TERRAIN", REPO.parent / "atl-terrain")) / "ground-flanders"
GAME = REPO / "Prototype" / "game" / "flanders"
MODERN = REPO / "Data" / "terrain" / "flanders-modern.json"
WCS = os.environ.get("ATL_WCS", "https://geo.api.vlaanderen.be/dhmv/wcs")
ORIGIN, SIZE, CELL = (50.99, 2.83), 60000, 125  # the same numbers are in Prototype/game/flanders/land.js
KN, KE = 111230.0, 111320 * math.cos(math.radians(ORIGIN[0]))
HALF = int(os.environ.get("ATL_HALF", "15"))  # level 4 tiles (2048 m) from the middle to each edge: 15 make 61.4 km. Fewer for a trial
CELLS, ROOT, RAW = 256, 9, 1000  # quads across a tile; the coarsest level; metres across a downloaded square
TAW = 2.33  # Belgian heights count from low water at Ostend, about this far below the mean sea level the game counts from. From memory: build prints checks
COARSE = 8  # metres between points of the picture of the whole, used for gaps and for the horizon
NGF = 0.75  # French heights read this much higher than the Belgian ones less TAW: the median at 4,051 places along the border that both surveys hold
# name: (coordinate system, metres to take off its heights)
SURVEYS = {"dhmv": ("EPSG:31370", TAW), "ign": ("EPSG:2154", NGF)}


# ---------- places ----------
@functools.lru_cache
def turner(crs):
    import pyproj

    return pyproj.Transformer.from_crs("EPSG:4326", crs, always_xy=True)


def project(crs, north, east):
    return turner(crs).transform(ORIGIN[1] + np.asarray(east) / KE, ORIGIN[0] + np.asarray(north) / KN)


def tile_points(crs, west, north, step, n=CELLS + 1):
    """Survey coordinates of a square of n x n points. Worked out at nine points and evened between them: under a centimetre off over 2 km."""
    at = np.array([0, (n - 1) / 2, n - 1])
    x, y = project(crs, *np.meshgrid(north - at * step, west + at * step, indexing="ij"))
    f = np.arange(n) / ((n - 1) / 2)
    i = np.minimum(f.astype(int), 1)
    t = f - i

    def spread(a):
        rows = a[i] * (1 - t)[:, None] + a[i + 1] * t[:, None]
        return rows[:, i] * (1 - t) + rows[:, i + 1] * t

    return spread(x), spread(y)


# ---------- the light version's own heights and shore ----------
@functools.lru_cache
def light():
    """The 125 m grid of the light version, and its shore: [first east, step, norths]."""
    text = (GAME / "ground.js").read_text(encoding="utf-8")
    import base64

    raw = base64.b64decode(re.search(r'GROUND = "([^"]+)"', text)[1])
    m = SIZE // CELL + 1
    out, i = np.empty((m, m), "f4"), 0
    for j in range(m):
        z = 0
        for k in range(m):
            v = raw[i]
            i += 1
            if v == 128:
                v = raw[i] * 256 + raw[i + 1] - 32768
                i += 2
            elif v > 127:
                v -= 256
            z += v
            out[j, k] = z * 0.2
    return out, json.loads(re.search(r"COAST = (\[.*?\]);", text)[1])


def grid_at(north, east):
    from scipy.ndimage import map_coordinates

    return map_coordinates(light()[0], [(SIZE / 2 - north) / CELL, (east + SIZE / 2) / CELL], order=1, mode="nearest")


def at_sea(north, east, beyond=0):
    first, step, norths = light()[1]
    return north > np.interp(east, first + step * np.arange(len(norths)), norths) + beyond


# ---------- download ----------
def raw_file(name, i, j):
    return DATA / "fine" / name / str(i) / f"{j}.npy"


def pack(z):
    """Centimetres above -100 m; 0 where there is no height."""
    ok = np.isfinite(z) & (z > -50) & (z < 1000)
    return np.where(ok, np.round((np.where(ok, z, 0) + 100) * 100), 0).astype("<u2")


def picture(data):
    """Heights, corner and step of an uncompressed picture in blocks. The server leaves out blocks with nothing in them (length 0), which Pillow takes for a cut-off file."""
    tags = Image.open(io.BytesIO(data)).tag_v2
    w, h, bw, bh = (tags[t] for t in (256, 257, 322, 323))
    if tags.get(259, 1) != 1 or tags[258] != (32,) or tags[339] != (3,):
        raise ValueError(f"packed in a way this does not read: {tags.get(259)}, {tags[258]}, {tags[339]}")
    wide = -(-w // bw)
    out = np.full((-(-h // bh) * bh, wide * bw), -9999, "f4")
    for k, (at, size) in enumerate(zip(tags[324], tags[325], strict=True)):
        if size:
            y, x = k // wide * bh, k % wide * bw
            out[y : y + bh, x : x + bw] = np.frombuffer(data[at : at + size], "<f4" if data[:2] == b"II" else ">f4").reshape(bh, bw)
    return out[:h, :w], tags[33922], tags[33550]


def from_wcs(i, j):
    """One square kilometre of bare ground, north row first. The answer is a letter in two parts, with the picture in the second."""
    x, y = i * RAW, j * RAW
    q = f"service=WCS&version=2.0.1&request=GetCoverage&coverageId=DHMVII_DTM_1m&subset=x({x},{x + RAW})&subset=y({y},{y + RAW})&format=image/tiff"
    r = urllib.request.Request(f"{WCS}?{q}", headers={"User-Agent": "above-the-lines-terrain/1"})
    with urllib.request.urlopen(r, timeout=180) as f:
        data = f.read()
    start = min((p for p in (data.find(b"II*\0"), data.find(b"MM\0*")) if p >= 0), default=-1)
    if start < 0:
        raise ValueError(f"no picture in the answer: {data[:300]!r}")
    a, tie, cell = picture(data[start:])
    if a.shape != (RAW, RAW) or abs(tie[3] - x) > 0.01 or abs(tie[4] - y - RAW) > 0.01 or abs(cell[0] - 1) > 1e-6:
        raise ValueError(f"not the square asked for: {a.shape}, corner {tie[3:5]}, step {cell[0]}")
    return a


def from_ign(i, j):
    """The same in Lambert-93, centred on half metres like the Flemish one."""
    layer = {"kind": "height", "px": RAW, "step": 1.0}
    said = []
    for name in arras.LAYERS["core"]["names"]:
        for style in ("normal", ""):
            try:
                data = arras.request(name, layer, i * RAW + 0.5, j * RAW - 0.5, style)  # arras.py puts points on whole metres
            except urllib.error.HTTPError as e:
                if e.code in (400, 404):  # not this name; anything else is worth another try
                    said.append(f"{name}: {e}")
                    continue
                raise
            if len(data) == RAW * RAW * 4:
                return np.frombuffer(data, "<f4").reshape(RAW, RAW)
            said.append(f"{name}: {data[:160]!r}")
    raise ValueError("; ".join(said))


def squares(name):
    """The kilometre squares of a survey that touch the map and are not all sea."""
    edge = HALF * 2048
    c = np.linspace(-edge, edge, HALF * 16 + 1)  # every 256 m
    n, e = np.meshgrid(c, c, indexing="ij")
    dry = ~at_sea(n, e, 700)
    x, y = project(SURVEYS[name][0], n[dry], e[dry])
    return sorted({(int(i), int(j)) for i, j in zip(x // RAW, y // RAW, strict=True)})


def download(name, get, jobs, workers):
    jobs = [q for q in jobs if not raw_file(name, *q).exists()]
    print(f"{name}: {len(jobs)} squares to fetch", flush=True)
    t0, lock, count, failed = time.time(), threading.Lock(), [0], []

    def one(q):
        for wait in (2, 5, 15, 40, None):
            try:
                a = pack(get(*q))
                break
            except Exception as e:  # noqa: BLE001 - any trouble: wait and ask again
                if wait is None:
                    failed.append((q, str(e)))
                    if len(failed) in (1, 10, 100):
                        print(f"{name}: {len(failed)} failed, the last {q}: {str(e)[:200]}", flush=True)
                    return
                time.sleep(wait)
        f = raw_file(name, *q)
        f.parent.mkdir(parents=True, exist_ok=True)
        part = f.with_suffix(".part")
        with open(part, "wb") as o:
            np.save(o, a if a.any() else np.zeros((0, 0), "<u2"))  # a square with nothing in it is kept as an empty one
        part.replace(f)
        with lock:
            count[0] += 1
            if count[0] % 50 == 0:
                print(f"{name}: {count[0]}/{len(jobs)}, {time.time() - t0:.0f} s, failed {len(failed)}", flush=True)

    with cf.ThreadPoolExecutor(workers) as pool:
        list(pool.map(one, jobs))
    print(f"{name}: {count[0]} fetched, failed {len(failed)}, {time.time() - t0:.0f} s", flush=True)
    for q, why in failed[:10]:
        print("  FAILED", q, why[:300])
    return len(failed)


def fetch(a):
    cut = slice(a.limit or None)
    west = turner("EPSG:31370")  # the Flemish survey begins at x 17000 and y 148000
    jobs = [q for q in squares("dhmv") if q[0] >= 17 and q[1] >= 148][cut]
    bad = download("dhmv", from_wcs, jobs, a.jobs)
    # in France, and only where the Flemish one has nothing
    need = []
    back = turner("EPSG:2154")
    for i, j in squares("ign"):
        x, y = np.meshgrid((i + np.linspace(0.02, 0.98, 9)) * RAW, (j + np.linspace(0.02, 0.98, 9)) * RAW)
        lon, lat = back.transform(x, y, direction="INVERSE")
        n, e = (lat - ORIGIN[0]) * KN, (lon - ORIGIN[1]) * KE
        if (np.isnan(survey("dhmv", *west.transform(lon, lat))) & ~at_sea(n, e)).any():
            need.append((i, j))
    return 1 if bad + download("ign", from_ign, need[cut], a.jobs) else 0


# ---------- reading it back ----------
@functools.lru_cache(maxsize=300)
def raw(name, i, j):
    f = raw_file(name, i, j)
    a = np.load(f) if f.exists() else None
    return a if a is not None and a.size else None


def survey(name, x, y):
    """Heights above mean sea level at survey coordinates, between the four nearest; NaN where there is none."""
    x, y = np.asarray(x, "f8"), np.asarray(y, "f8")
    c, r = np.floor(x - 0.5).astype(int), np.floor(y - 0.5).astype(int)  # points lie in the middle of their square metre
    p, q = x - 0.5 - c, y - 0.5 - r

    def at(c, r):
        out, i, j = np.zeros(c.shape, "f8"), c // RAW, r // RAW
        for a in np.unique(i):
            for b in np.unique(j[i == a]):
                k = (i == a) & (j == b)
                t = raw(name, int(a), int(b))
                if t is not None:
                    out[k] = t[RAW - 1 - (r[k] - b * RAW), c[k] - a * RAW]
        return np.where(out > 0, out / 100 - 100, np.nan)

    z = (at(c, r) * (1 - p) + at(c + 1, r) * p) * (1 - q) + (at(c, r + 1) * (1 - p) + at(c + 1, r + 1) * p) * q
    return z - SURVEYS[name][1]


def measured(west, north, step, n=CELLS + 1):
    z = np.full((n, n), np.nan)
    for name, (crs, _) in SURVEYS.items():
        hole = np.isnan(z)
        if hole.any():
            x, y = tile_points(crs, west, north, step, n)
            z[hole] = survey(name, x[hole], y[hole])
    return z


# ---------- build ----------
def coarse_block(job):
    i, j, n = job
    edge = HALF * 2048
    return i, j, measured(-edge + i * n * COARSE, edge - j * n * COARSE, COARSE, n).astype("f4")


WIDE = 25  # points: a bank or a cutting narrower than this, 200 m, is found


def modern(m, edge, z, spare):
    """Which coarse points are newer than 1917, and the share to replace round them, 0 to 1. z: heights, spare: points where no bank may be called modern."""
    from PIL import ImageDraw
    from scipy.ndimage import (
        binary_dilation,
        gaussian_filter,
        grey_closing,
        grey_opening,
    )

    whole, near = Image.new("L", (m, m)), Image.new("L", (m, m))
    one, two = ImageDraw.Draw(whole), ImageDraw.Draw(near)
    what = json.loads(MODERN.read_text(encoding="utf-8"))

    def points(way):
        return [((e + edge) / COARSE, (edge - n) / COARSE) for n, e in way["p"]]

    for way in what["ways"]:
        for d, half in ((one, way["half"]), (two, way["near"])):
            w = half * 2 / COARSE
            d.line(points(way), fill=255, width=round(w), joint="curve")
            for x, y in points(way):
                d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
    for a in what["areas"]:
        (one if a["all"] else two).polygon(points(a), fill=255)
    # near a big road or in a works, whatever stands out by a metre from the ground 100 m to each side was thrown up or dug
    bank = (z - grey_opening(z, WIDE) > 1) | (grey_closing(z, WIDE) - z > 1)
    bank &= (np.asarray(near) > 0) & ~spare
    on = (np.asarray(whole) > 0) | binary_dilation(bank, iterations=2)
    return on, np.clip(gaussian_filter(on.astype("f4"), 1.5) * 2, 0, 1)


def coarse(pool):
    """The whole map every COARSE metres without gaps or modern works, and the share of those. What is missing follows the light version, shifted to meet the survey at its edge."""
    from scipy.ndimage import gaussian_filter

    edge = HALF * 2048
    m, n = 2 * edge // COARSE + 1, 128
    z = np.full((m, m), np.nan, "f4")
    blocks = [(i, j, n) for i in range(-(-m // n)) for j in range(-(-m // n))]
    for i, j, b in pool.map(coarse_block, blocks, chunksize=16):
        part = z[j * n : (j + 1) * n, i * n : (i + 1) * n]
        part[:] = b[: part.shape[0], : part.shape[1]]
    c = np.arange(m) * COARSE - edge
    north, east = np.meshgrid(-c, c, indexing="ij")
    base = grid_at(north, east).astype("f4")
    sea = at_sea(north, east)
    on, share = modern(m, edge, np.where(np.isnan(z), base, z), at_sea(north, east, -1500))  # the dunes are left alone
    known = np.isfinite(z) & ~on & ~sea
    diff = np.where(known, z - base, 0)
    off = z[known & (np.abs(z - base) < 15)] - base[known & (np.abs(z - base) < 15)]
    print(f"survey minus light version: median {np.median(off):+.2f} m, middle half {np.percentile(off, 25):+.2f} to {np.percentile(off, 75):+.2f}")
    print(f"measured {np.isfinite(z)[~sea].mean():.1%} of the land; modern works taken out {on[~sea].mean():.2%}")
    shift, have = np.zeros_like(z), np.zeros_like(z)
    for sigma in (3, 12, 40, 120):  # points
        w = gaussian_filter(known.astype("f4"), sigma, truncate=3)
        s = np.clip(w * 4, 0, 1) * (1 - have)
        shift += s * gaussian_filter(diff, sigma, truncate=3) / np.maximum(w, 1e-6)
        have += s
    even = base + shift
    return np.where(sea, 0, np.where(known, z, even)).astype("f4"), even.astype("f4"), share.astype("f4")


def look(a, west, north, step, n=CELLS + 1):
    """Heights from a picture of the whole; past its edge the last one goes on."""
    from scipy.ndimage import map_coordinates

    edge = HALF * 2048
    r, c = np.meshgrid((edge - north + np.arange(n) * step) / COARSE, (west + np.arange(n) * step + edge) / COARSE, indexing="ij")
    return map_coordinates(a, [r, c], order=1, mode="nearest")


def tile_file(k, i, j):
    return OUT / str(k) / str(i) / f"{j}.bin"


def encode(z):
    return np.clip(np.round((z + 100) * 100), 0, 65535).astype("<u2")


def start():  # each worker reads the pictures of the whole from disk, shared between them
    global EVEN, SHARE
    if (DATA / "work" / "even.npy").exists():
        EVEN, SHARE = (np.load(DATA / "work" / f"{q}.npy", mmap_mode="r") for q in ("even", "share"))


def column(i):
    """Every 1 m tile in one column of the map."""
    tile_file(1, i, 0).parent.mkdir(parents=True, exist_ok=True)
    for j in range(-HALF * 8, HALF * 8):
        west, north = i * 256, (j + 1) * 256
        z = measured(west, north, 1.0)
        s = look(SHARE, west, north, 1.0)
        hole = np.isnan(z)
        if hole.any() or s.any():
            e = look(EVEN, west, north, 1.0)
            z = np.where(hole, e, z * (1 - s) + e * s)
        encode(z).tofile(tile_file(1, i, j))
    return i


def build(_):
    t0 = time.time()
    (DATA / "work").mkdir(parents=True, exist_ok=True)
    for q in ("even", "share"):
        (DATA / "work" / f"{q}.npy").unlink(missing_ok=True)
    workers = min(12, os.cpu_count() or 1)
    with cf.ProcessPoolExecutor(workers) as pool:
        whole, even, share = coarse(pool)
    np.save(DATA / "work" / "even.npy", even)
    np.save(DATA / "work" / "share.npy", share)
    print(f"picture of the whole: {time.time() - t0:.0f} s", flush=True)
    cols, h = range(-HALF * 8, HALF * 8), CELLS // 2
    with cf.ProcessPoolExecutor(workers, initializer=start) as pool:
        for n, _ in enumerate(pool.map(column, cols), 1):
            if n % 16 == 0:
                print(f"1 m: {n}/{len(cols)} columns, {time.time() - t0:.0f} s", flush=True)
    span = {k: [-HALF * 2 ** (4 - k), HALF * 2 ** (4 - k)] * 2 for k in range(1, 5)}
    for k in (2, 3, 4):  # every second height of the four tiles below
        for i in range(*span[k][:2]):
            tile_file(k, i, 0).parent.mkdir(parents=True, exist_ok=True)
            for j in range(*span[k][2:]):
                a = np.empty((CELLS + 1, CELLS + 1), "<u2")
                for q, r in ((0, 1), (1, 1), (0, 0), (1, 0)):
                    b = np.fromfile(tile_file(k - 1, i * 2 + q, j * 2 + r), "<u2").reshape(CELLS + 1, CELLS + 1)
                    a[(1 - r) * h : (1 - r) * h + h + 1, q * h : q * h + h + 1] = b[::2, ::2]
                a.tofile(tile_file(k, i, j))
    for k in range(5, ROOT + 1):
        r, size = 2 ** (ROOT - k), 128 * 2**k
        span[k] = [-r, r, -r, r]
        for i in range(-r, r):
            tile_file(k, i, 0).parent.mkdir(parents=True, exist_ok=True)
            for j in range(-r, r):
                encode(look(whole, i * size, (j + 1) * size, size / 256)).tofile(tile_file(k, i, j))
    index = {"cells": CELLS, "encoding": "uint16, centimetres above -100 m", "origin": ORIGIN, "root": ROOT, "levels": span}
    index |= {"split": True, "credit": "Bron: Digitaal Vlaanderen (DHMV II); IGN, Licence Ouverte 2.0"}  # split: the game halves the 1 m tiles itself where trenches need it
    (OUT / "index.json").write_text(json.dumps(index), encoding="utf-8")
    n = sum(2 * r * 2 * r for r in (s[1] for s in span.values()))
    print(f"{n} tiles, {n * (CELLS + 1) ** 2 * 2 / 1e9:.1f} GB, in {OUT}, {time.time() - t0:.0f} s")
    return check()


def check(_=None):
    """Kemmelberg against the survey itself: 153.78 m in Belgian heights at the highest point of the square kilometre round it."""
    n, e = (50.779 - ORIGIN[0]) * KN, (2.813 - ORIGIN[1]) * KE
    if max(abs(n), abs(e)) > HALF * 2048:
        return 0
    near = [tile_file(1, int(e // 256) + a, int(n // 256) + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    top = max(np.fromfile(f, "<u2").max() for f in near) / 100 - 100
    ok = abs(top - (153.78 - TAW)) < 0.3
    print(f"{'OK' if ok else 'WRONG'}: Kemmelberg reads {top:.2f} m, expected {153.78 - TAW:.2f}")
    return 0 if ok else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    f = s.add_parser("fetch")
    f.add_argument("--jobs", type=int, default=3, help="downloads at once")
    f.add_argument("--limit", type=int, default=0, help="stop after this many squares of each survey")
    f.set_defaults(fn=fetch)
    s.add_parser("build").set_defaults(fn=build)
    s.add_parser("check").set_defaults(fn=check)
    a = p.parse_args()
    return a.fn(a)


if __name__ == "__main__":
    sys.exit(main())
