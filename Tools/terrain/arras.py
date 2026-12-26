"""Real ground for the Arras front: downloads it from IGN and turns it into tiles the game streams from disk.

    python Tools/terrain/arras.py plan                 what will be downloaded, and how big
    python Tools/terrain/arras.py probe                ask the server for one tile over Vimy and check its height
    python Tools/terrain/arras.py fetch [layer ...]    download (stop and restart whenever you like)
    python Tools/terrain/arras.py check                look for missing or damaged tiles
    python Tools/terrain/arras.py build                write the tiles the game reads

Data goes to ATL_TERRAIN (default: a folder "atl-terrain" beside the repo), never into git.
Needs Python 3.10+, numpy and Pillow. Source: IGN, Licence Ouverte 2.0. Credit "IGN" in the game.
"""

import argparse
import io
import concurrent.futures as cf
import json
import math
import os
import shutil
import sys
import threading
import time
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
DATA = Path(os.environ.get("ATL_TERRAIN", REPO.parent / "atl-terrain"))
WMS = os.environ.get("ATL_WMS", "https://data.geopf.fr/wms-r/wms")
VIMY = (50.3795, 2.7735)
ORIGIN = (50.32, 2.8)  # the game's map is flat, in metres north and east of this point (country.js uses the same numbers)
KN, KE = 111230.0, 111320 * math.cos(math.radians(ORIGIN[0]))
CELLS = 256  # quads across a tile; a tile file holds 257 x 257 heights, north-west first
# Tile ranges as (west, east, south, north): the core in level 4 tiles (2048 m), the strip in level 1 tiles (256 m).
# ROOT is the coarsest level: 65.5 km tiles, four of them make the world.
CORE_TILES, STRIP_TILES, ROOT = (-9, 9, -9, 9), (-20, 44, -72, 72), 9


def l93(lat, lon):
    """Latitude and longitude to Lambert-93 (EPSG:2154), metres."""
    e, n, c, xs, ys = (
        0.0818191910428158,
        0.7256077650532670,
        11754255.4260960,
        700000.0,
        12655612.0498760,
    )
    lat, lon = np.radians(lat), np.radians(lon)
    iso = np.arctanh(np.sin(lat)) - e * np.arctanh(e * np.sin(lat))
    r, g = c * np.exp(-n * iso), n * (lon - math.radians(3))
    return xs + r * np.sin(g), ys - r * np.cos(g)


def around(lat, lon, w, h, snap):
    x, y = l93(lat, lon)
    x, y = round((x - w / 2) / snap) * snap, round((y - h / 2) / snap) * snap
    return x, y, x + w, y + h


CORE = around(*ORIGIN, 38760, 38760, 10)  # 60 Squadron's field to La Brayelle, Lens to Bullecourt
STRIP = (CORE[0] + 13800, CORE[1], CORE[0] + 30800, CORE[1] + 39000)  # the shelled ground, front and rear lines
FAR = around(*ORIGIN, 140000, 140000, 10)  # what you see on the horizon

# step in metres, tile in pixels, bytes per pixel used only for the size estimate
LAYERS = {
    "core": dict(
        what="Bare ground, 1 m",
        box=CORE,
        step=1.0,
        px=2040,
        kind="height",
        names=[
            "RGEALTI-MNT_PYR-ZIP_FXX_LAMB93_WMS",
            "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES",
        ],
        bpp=4,
    ),
    "far": dict(
        what="Bare ground to the horizon, 10 m",
        box=FAR,
        step=10.0,
        px=2000,
        kind="height",
        names=[
            "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES",
            "RGEALTI-MNT_PYR-ZIP_FXX_LAMB93_WMS",
        ],
        bpp=4,
    ),
    "strip": dict(
        what="Laser survey of the battlefield, 0.5 m",
        box=STRIP,
        step=0.5,
        px=2000,
        kind="height",
        names=["IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93"],
        bpp=4,
    ),
    "photo": dict(
        what="Air photos from 1950 to 1965, 0.5 m",
        box=CORE,
        step=0.5,
        px=4080,
        kind="photo",
        names=["ORTHOIMAGERY.ORTHOPHOTOS.1950-1965"],
        bpp=0.45,
    ),
}


def tiles(layer):
    x0, y0, x1, y1 = layer["box"]
    size = layer["step"] * layer["px"]
    for j in range(math.ceil((y1 - y0) / size)):
        for i in range(math.ceil((x1 - x0) / size)):
            yield i, j, x0 + i * size, y1 - (j + 1) * size  # row 0 is the north edge


def path_of(name, i, j):
    return DATA / "raw" / name / f"{name}_x{i:03d}_y{j:03d}.{'jpg' if LAYERS[name]['kind'] == 'photo' else 'f32'}"


def request(server_name, layer, x, y, style):
    px, size, half = layer["px"], layer["step"] * layer["px"], layer["step"] / 2
    height = layer["kind"] == "height"
    if height:  # heights belong to points, so put the points, not the pixel edges, on whole steps (north-west point = tile corner)
        x, y = x - half, y + half
    q = dict(
        SERVICE="WMS",
        VERSION="1.3.0",
        REQUEST="GetMap",
        LAYERS=server_name,
        STYLES=style,
        CRS="EPSG:2154",
        BBOX=f"{x},{y},{x + size},{y + size}",
        WIDTH=px,
        HEIGHT=px,
        FORMAT="image/x-bil;bits=32" if height else "image/png",
    )
    req = urllib.request.Request(
        f"{WMS}?{urllib.parse.urlencode(q)}",
        headers={"User-Agent": "above-the-lines-terrain/1"},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        data = r.read()
    return data if height else as_jpeg(data)


def as_jpeg(data):
    """The server will not write its one-band grey photos as JPEG, so ask for PNG and keep them as JPEG here."""
    from PIL import Image

    if data[:4] != b"\x89PNG":
        raise ValueError("not a PNG: " + repr(data[:300]))
    out = io.BytesIO()
    Image.open(io.BytesIO(data)).convert("L").save(out, "JPEG", quality=92)
    return out.getvalue()


def problem(layer, data):
    """Why these bytes are not a good tile, or None."""
    if layer["kind"] == "photo":
        return None if data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9" else "not a whole JPEG: " + repr(data[:120])
    want = layer["px"] ** 2 * 4
    if len(data) != want:
        return f"{len(data)} bytes, expected {want}: {data[:160]!r}"
    a = np.frombuffer(data, "<f4")
    good = a[(a > -50) & (a < 1000)]
    return None if good.size else "no heights in it"


def chosen():
    f = DATA / "layers.json"
    return json.loads(f.read_text()) if f.exists() else {}


def probe(_):
    """Find which of the server's layers gives true heights, by asking for Hill 145."""
    DATA.mkdir(parents=True, exist_ok=True)
    picks, bad = {}, 0
    vx, vy = l93(*VIMY)
    for key, layer in LAYERS.items():
        small = dict(layer, px=200)
        size = small["px"] * small["step"]
        for name in layer["names"]:
            for style in ("normal", ""):
                try:
                    data = request(name, small, vx - size / 2, vy - size / 2, style)
                    why = problem(small, data)
                    if not why and layer["kind"] == "height":
                        a = np.frombuffer(data, "<f4")
                        top = float(a[(a > -50) & (a < 1000)].max())
                        why = None if 135 < top < 155 else f"highest ground near Hill 145 reads {top:.1f} m, expected about 145"
                        note = f"highest ground {top:.1f} m"
                    else:
                        note = "photo received"
                except Exception as e:  # noqa: BLE001 - any failure means: try the next name
                    why = str(e)
                if not why:
                    break
                print(f"  {key}: {name} style '{style}': {why}")
            if not why:
                picks[key] = [name, style]
                print(f"OK {key}: {name} ({note})")
                break
        else:
            bad += 1
            print(f"FAIL {key}: no layer worked")
    (DATA / "layers.json").write_text(json.dumps(picks, indent=1))
    return bad


def sizes(key):
    layer = LAYERS[key]
    n = sum(1 for _ in tiles(layer))
    return n, n * layer["px"] ** 2 * layer["bpp"]


def plan(_):
    total = 0
    for key, layer in LAYERS.items():
        n, b = sizes(key)
        total += b
        x0, y0, x1, y1 = layer["box"]
        print(f"{key:6} {layer['what']:42} {(x1 - x0) / 1000:5.1f} x {(y1 - y0) / 1000:5.1f} km  {n:5} tiles  {b / 1e9:5.1f} GB")
    print(f"{'total':6} {'':42} {'':16}  {'':5}        {total / 1e9:5.1f} GB, into {DATA}")
    return 0


def fetch(args):
    picks = chosen()
    keys = args.layer or list(LAYERS)
    missing = [k for k in keys if k not in picks]
    if missing:
        print(f"No working layer recorded for: {', '.join(missing)}. Run 'probe' first.")
        return 1
    jobs = [(k, i, j, x, y) for k in keys for i, j, x, y in tiles(LAYERS[k]) if not path_of(k, i, j).exists()]
    if args.limit:
        jobs = jobs[: args.limit]
    need = sum(LAYERS[k]["px"] ** 2 * LAYERS[k]["bpp"] for k, *_ in jobs)
    DATA.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(DATA).free < need * 1.1:
        print(f"Not enough room in {DATA}: need {need * 1.1 / 1e9:.0f} GB free.")
        return 1
    print(f"{len(jobs)} tiles to fetch, about {need / 1e9:.1f} GB")
    done, failed, got, t0, lock, stop = (
        0,
        [],
        0,
        time.time(),
        threading.Lock(),
        threading.Event(),
    )

    def one(job):
        nonlocal done, got
        k, i, j, x, y = job
        dest, why = path_of(k, i, j), ""
        dest.parent.mkdir(parents=True, exist_ok=True)
        for attempt in range(5):
            if stop.is_set():
                return
            try:
                data = request(picks[k][0], LAYERS[k], x, y, picks[k][1])
                why = problem(LAYERS[k], data)
                if not why:
                    part = dest.with_suffix(".part")
                    part.write_bytes(data)
                    part.replace(dest)
                    break
            except Exception as e:  # noqa: BLE001 - network trouble of any sort: wait and retry
                why = str(e)
            stop.wait(args.wait * 2**attempt)
        with lock:
            done += 1
            if why:
                failed.append((dest.name, why))
            else:
                got += len(data)
            if done % 20 == 0 or done == len(jobs):
                mb = got / 1e6
                print(
                    f"{done}/{len(jobs)}  {mb / 1000:.2f} GB  {mb / max(time.time() - t0, 0.1):.1f} MB/s  failed {len(failed)}",
                    flush=True,
                )

    with cf.ThreadPoolExecutor(args.jobs) as pool:
        try:
            list(pool.map(one, jobs))
        except KeyboardInterrupt:
            stop.set()
            print("Stopping. Run the same command again to carry on from here.")
            return 1
    for name, why in failed[:20]:
        print("FAILED", name, why[:200])
    return 1 if failed else 0


def check(_):
    bad = 0
    for k, layer in LAYERS.items():
        have = miss = broken = 0
        for i, j, *_ in tiles(layer):
            f = path_of(k, i, j)
            if not f.exists():
                miss += 1
            elif (why := problem(layer, f.read_bytes())) is not None:
                broken += 1
                print("DAMAGED (delete it and fetch again)", f, why[:120])
            else:
                have += 1
        bad += miss + broken
        print(f"{k:6} {have} good, {miss} missing, {broken} damaged")
    return 1 if bad else 0


def load(key):
    """All of a height layer as one array on disk, north at the top. Holes become NaN."""
    layer = LAYERS[key]
    x0, y0, x1, y1 = layer["box"]
    px, step = layer["px"], layer["step"]
    w, h = (
        math.ceil((x1 - x0) / (px * step)) * px,
        math.ceil((y1 - y0) / (px * step)) * px,
    )
    tmp = DATA / "work" / f"{key}.f32"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    out = np.memmap(tmp, "<f4", "w+", shape=(h, w))
    for i, j, *_ in tiles(layer):
        f = path_of(key, i, j)
        a = np.fromfile(f, "<f4").reshape(px, px) if f.exists() else np.full((px, px), np.nan, "<f4")
        out[j * px : (j + 1) * px, i * px : (i + 1) * px] = np.where((a > -50) & (a < 1000), a, np.nan)
    return out


def sample(key, arr, x, y):
    """Height at Lambert-93 points, between the four nearest."""
    layer = LAYERS[key]
    u, v = (x - layer["box"][0]) / layer["step"], (layer["box"][3] - y) / layer["step"]
    i, j = (
        np.clip(np.floor(u).astype(int), 0, arr.shape[1] - 2),
        np.clip(np.floor(v).astype(int), 0, arr.shape[0] - 2),
    )
    p, q = np.clip(u - i, 0, 1), np.clip(v - j, 0, 1)
    return (arr[j, i] * (1 - p) + arr[j, i + 1] * p) * (1 - q) + (arr[j + 1, i] * (1 - p) + arr[j + 1, i + 1] * p) * q


def fill(a, spare, last=0.0):
    """Replace holes with the spare heights, and any still left with `last`."""
    a = np.where(np.isnan(a), spare, a)
    return np.where(np.isnan(a), last, a)


RIM = None  # reads the 10 m ground; set by build


def modern():
    f = REPO / "Data" / "terrain" / "modern.csv"
    rows = [r for r in f.read_text(encoding="utf-8").splitlines()[1:] if r.strip() and not r.startswith("#")] if f.exists() else []
    return [(*l93(float(a), float(b)), float(r)) for a, b, r in (row.split(",")[:3] for row in rows)]


def flatten_modern(a, x, y):
    """Take out ground made after 1917: circles in Data/terrain/modern.csv, filled smoothly from the land just outside them."""
    west, east, south, north = x.min(), x.max(), y.min(), y.max()
    for cx, cy, r in modern():
        if not (west - r * 1.2 < cx < east + r * 1.2 and south - r * 1.2 < cy < north + r * 1.2):
            continue
        X, Y, wide = x - cx, y - cy, r * 1.2
        t = np.clip((r * 1.15 - np.hypot(X, Y)) / (r * 0.15), 0, 1)
        if not (hit := t > 0).any():
            continue
        q = np.linspace(0, 2 * np.pi, 180, endpoint=False)  # the rim comes from the 10 m ground, so every tile agrees on it
        rx, ry = cx + np.cos(q) * wide, cy + np.sin(q) * wide
        rim = flatten_lines(RIM(rx, ry), rx, ry)
        u, v = X[hit] / wide, Y[hit] / wide
        inside, top, below = 1 - u * u - v * v, np.zeros(u.shape), np.zeros(u.shape)
        for cos, sin, z in zip(np.cos(q), np.sin(q), rim):  # Poisson's formula: a stretched skin held at the rim
            w = inside / ((u - cos) ** 2 + (v - sin) ** 2)
            top += w * z
            below += w
        a = a.copy()
        a[hit] = a[hit] * (1 - t[hit]) + top / below * t[hit]
    return a


def modern_lines():
    """Long banks and cuttings made after 1917, from Data/terrain/modern-lines.csv: what,width_m,lat lon,lat lon,..."""
    f = REPO / "Data" / "terrain" / "modern-lines.csv"
    out = []
    for row in f.read_text(encoding="utf-8").splitlines()[1:] if f.exists() else []:
        if row.strip() and not row.startswith("#"):
            _, wide, *pts = row.split(",")
            out.append((float(wide) / 2, np.array([l93(*map(float, p.split())) for p in pts])))
    return out


LINES = None  # modern_lines, read once a build


def flatten_lines(a, x, y):
    """Lay the land straight across motorways and railways: each point takes the height between the two edges of the strip."""
    west, east, south, north = x.min(), x.max(), y.min(), y.max()
    for half, pts in LINES or []:
        gap = half * 1.3
        if east < pts[:, 0].min() - gap or west > pts[:, 0].max() + gap or north < pts[:, 1].min() - gap or south > pts[:, 1].max() + gap:
            continue
        best, near, side_x, side_y = np.full(a.shape, np.inf), None, None, None
        for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
            if east < min(ax, bx) - gap or west > max(ax, bx) + gap or north < min(ay, by) - gap or south > max(ay, by) + gap:
                continue
            ux, uy = bx - ax, by - ay
            long = math.hypot(ux, uy)
            if long < 0.1:
                continue
            ux, uy = ux / long, uy / long
            t = np.clip((x - ax) * ux + (y - ay) * uy, 0, long)
            fx, fy = ax + t * ux, ay + t * uy
            d = np.hypot(x - fx, y - fy)
            if near is None:
                near, side_x, side_y = np.zeros((3, *a.shape)), np.zeros(a.shape), np.zeros(a.shape)
            win = d < best
            across = (x - fx) * -uy + (y - fy) * ux
            best = np.where(win, d, best)
            near = np.where(win, np.array([fx, fy, across]), near)
            side_x, side_y = np.where(win, -uy, side_x), np.where(win, ux, side_y)
        if near is None or not (hit := best < gap).any():
            continue
        fx, fy, across, nx, ny = near[0][hit], near[1][hit], near[2][hit], side_x[hit], side_y[hit]
        left, right = RIM(fx + nx * gap, fy + ny * gap), RIM(fx - nx * gap, fy - ny * gap)
        land = right + (left - right) * np.clip((across + gap) / (2 * gap), 0, 1)
        t = np.clip((gap - best[hit]) / (gap - half), 0, 1)
        a = a.copy()
        a[hit] = a[hit] * (1 - t) + np.where(np.isnan(land), a[hit], land) * t
    return a


def encode(a):
    return np.clip(np.round((a + 100) * 100), 0, 65535).astype("<u2")


def tile_file(k, i, j):
    return DATA / "ground" / str(k) / str(i) / f"{j}.bin"


def build(_):
    """Tiles at 0.5 m, 1 m, 2 m ... Level k has a height every 0.5 * 2^k metres. Column i counts east, row j counts north."""
    if not any((DATA / "raw" / "far").glob("*.f32")) or not any((DATA / "raw" / "core").glob("*.f32")):
        print("Fetch the 'core' and 'far' layers first.")
        return 1
    global RIM, LINES
    LINES = modern_lines()
    RIM = None  # lets go of an earlier build's file: Windows will not open it again while it is in use
    src = {"far": load("far"), "core": load("core")}
    RIM = lambda x, y: sample("far", src["far"], x, y)  # noqa: E731
    span = {k: tuple(v * 2 ** (4 - k) for v in CORE_TILES) for k in range(1, 5)}
    span |= {k: (-(2 ** (ROOT - k)), 2 ** (ROOT - k)) * 2 for k in range(5, ROOT + 1)}
    if any((DATA / "raw" / "strip").glob("*.f32")):
        src["strip"] = load("strip")
        span[0] = tuple(v * 2 for v in STRIP_TILES)
    t0, made, filled = time.time(), 0, 0
    for k in sorted(span):
        step, (w, e, s, n) = 0.5 * 2**k, span[k]
        for i in range(w, e):
            tile_file(k, i, 0).parent.mkdir(parents=True, exist_ok=True)
            for j in range(s, n):
                if 2 <= k <= 4:  # every second height of the four tiles below
                    a, h = np.empty((CELLS + 1, CELLS + 1), "<u2"), CELLS // 2
                    for q, r in ((0, 1), (1, 1), (0, 0), (1, 0)):
                        b = np.fromfile(tile_file(k - 1, i * 2 + q, j * 2 + r), "<u2").reshape(CELLS + 1, CELLS + 1)
                        a[(1 - r) * h : (1 - r) * h + h + 1, q * h : q * h + h + 1] = b[::2, ::2]
                else:
                    east, north = (i * CELLS + np.arange(CELLS + 1)) * step, ((j + 1) * CELLS - np.arange(CELLS + 1)) * step
                    north, east = np.meshgrid(north, east, indexing="ij")
                    x, y = l93(ORIGIN[0] + north / KN, ORIGIN[1] + east / KE)
                    name = {0: "strip", 1: "core"}.get(k, "far")
                    m = sample(name, src[name], x, y)
                    if (hole := np.isnan(m)).any():
                        filled += int(hole.sum())
                        if k == 0:
                            m = fill(m, sample("core", src["core"], x, y), np.nan)
                        m = fill(m, sample("far", src["far"], x, y))
                    a = encode(flatten_modern(flatten_lines(m, x, y), x, y))
                a.tofile(tile_file(k, i, j))
                made += 1
            if k < 2 and (i - w) % 16 == 15:
                print(f"level {k}: {i - w + 1}/{e - w} columns, {made} tiles, {time.time() - t0:.0f} s", flush=True)
    index = dict(cells=CELLS, encoding="uint16, centimetres above -100 m", origin=ORIGIN, root=ROOT)
    index |= dict(levels={k: span[k] for k in sorted(span)}, credit="IGN, Licence Ouverte 2.0")
    if any((DATA / "raw" / "photo").glob("*.jpg")):
        print(photos(), "photo tiles")
        index["photo"] = [v * 2048 for v in CORE_TILES]  # west, east, south, north, metres
    (DATA / "ground" / "index.json").write_text(json.dumps(index))
    vi, vj = int((VIMY[1] - ORIGIN[1]) * KE // 256), int((VIMY[0] - ORIGIN[0]) * KN // 256)
    near = [tile_file(1, i, j) for i in range(vi - 1, vi + 2) for j in range(vj - 1, vj + 2)]
    top = max(np.fromfile(f, "<u2").max() / 100 - 100 for f in near if f.exists())
    print(f"{made} tiles, {made * (CELLS + 1) ** 2 * 2 / 1e9:.1f} GB, {filled} holes filled, in {DATA / 'ground'}")
    print(f"{'OK' if 135 < top < 155 else 'WRONG'}: Hill 145 reads {top:.1f} m")
    return 0 if 135 < top < 155 else 1


def photos():
    """The 1950 to 1965 air photos, evened out and cut to the game's tiles. Returns how many were written."""
    from functools import lru_cache

    from PIL import Image

    layer = LAYERS["photo"]
    x0, y1, px, m = layer["box"][0], layer["box"][3], layer["px"], layer["px"] * layer["step"]
    cols = round((layer["box"][2] - x0) / m)
    small = 128  # pixels across each raw photo in the overview
    whole = np.full((cols * small, cols * small), 128, "f4")
    for i, j, *_ in tiles(layer):
        if path_of("photo", i, j).exists():
            im = Image.open(path_of("photo", i, j)).convert("L").resize((small, small), Image.BOX)
            whole[j * small : (j + 1) * small, i * small : (i + 1) * small] = np.asarray(im)
    # old photos differ in exposure from one flight to the next: measure the local average and spread, about 1.5 km across
    side = max(2, round(cols * m / 1500))
    shrink = lambda a: np.asarray(Image.fromarray(a.astype("f4")).resize((side, side), Image.BOX))  # noqa: E731
    mean = shrink(whole)
    spread = np.sqrt(np.maximum(shrink(whole**2) - mean**2, 36))

    def even(v, x, y):
        u, w = (x - x0) / (cols * m) * side - 0.5, (y1 - y) / (cols * m) * side - 0.5
        i, j = np.clip(np.floor(u).astype(int), 0, side - 2), np.clip(np.floor(w).astype(int), 0, side - 2)
        p, q = np.clip(u - i, 0, 1), np.clip(w - j, 0, 1)
        at = lambda a: (a[j, i] * (1 - p) + a[j, i + 1] * p) * (1 - q) + (a[j + 1, i] * (1 - p) + a[j + 1, i + 1] * p) * q  # noqa: E731
        return np.clip(118 + (v - at(mean)) * 42 / at(spread), 0, 255)

    @lru_cache(maxsize=24)
    def raw(i, j):
        f = path_of("photo", i, j)
        return np.asarray(Image.open(f).convert("L")) if f.exists() else np.full((px, px), 128, "u1")

    def grid(w, n, width, count):
        """Lambert-93 positions of pixel centres for a square whose north-west corner is (n, w) in the game."""
        c = (np.arange(count) + 0.5) * width / count
        north, east = np.meshgrid(n - c, w + c, indexing="ij")
        return l93(ORIGIN[0] + north / KN, ORIGIN[1] + east / KE)

    def pick(x, y):
        c, r = np.floor((x - x0) / layer["step"]).astype(int), np.floor((y1 - y) / layer["step"]).astype(int)
        out = np.full(x.shape, 128, "u1")
        for i in range(max(0, c.min() // px), min(cols - 1, c.max() // px) + 1):
            for j in range(max(0, r.min() // px), min(cols - 1, r.max() // px) + 1):
                k = (c // px == i) & (r // px == j)
                out[k] = raw(i, j)[r[k] - j * px, c[k] - i * px]
        return out

    def save(a, k, i, j):
        f = DATA / "ground" / "photo" / str(k) / str(i) / f"{j}.jpg"
        f.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.asarray(a).astype("u1")).save(f, quality=82)
        return f

    w, e, s, n = CORE_TILES
    made, t0 = 0, time.time()
    for i in range(w * 8, e * 8):
        for j in range(s * 8, n * 8):
            x, y = grid(i * 256, (j + 1) * 256, 256, 512)
            save(even(pick(x, y).astype("f4"), x, y), 1, i, j)
            made += 1
        if (i - w * 8) % 16 == 15:
            print(f"photos: {i - w * 8 + 1}/{(e - w) * 8} columns, {time.time() - t0:.0f} s", flush=True)
    for k in (2, 3, 4):
        q = 2 ** (4 - k)
        for i in range(w * q, e * q):
            for j in range(s * q, n * q):
                big = np.empty((1024, 1024), "u1")
                for a, b in ((0, 1), (1, 1), (0, 0), (1, 0)):
                    f = DATA / "ground" / "photo" / str(k - 1) / str(i * 2 + a) / f"{j * 2 + b}.jpg"
                    big[(1 - b) * 512 : (2 - b) * 512, a * 512 : (a + 1) * 512] = np.asarray(Image.open(f))
                save(Image.fromarray(big).resize((512, 512), Image.BOX), k, i, j)
                made += 1
    size = 4096 // (e - w)  # and one picture of the whole, for far away
    view = np.empty((size * (n - s), size * (e - w)), "u1")
    for i in range(w, e):
        for j in range(s, n):
            im = Image.open(DATA / "ground" / "photo" / "4" / str(i) / f"{j}.jpg").resize((size, size), Image.BOX)
            view[(n - 1 - j) * size : (n - j) * size, (i - w) * size : (i - w + 1) * size] = np.asarray(im)
    Image.fromarray(view).save(DATA / "ground" / "photo" / "all.jpg", quality=88)
    return made + 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    for name, fn in dict(plan=plan, probe=probe, check=check, build=build).items():
        s.add_parser(name).set_defaults(fn=fn)
    f = s.add_parser("fetch")
    f.add_argument("layer", nargs="*", help=", ".join(LAYERS))
    f.add_argument("--jobs", type=int, default=4, help="downloads at once")
    f.add_argument("--limit", type=int, default=0, help="stop after this many tiles")
    f.add_argument("--wait", type=float, default=2.0, help="seconds before the first retry")
    f.set_defaults(fn=fetch)
    a = p.parse_args()
    if a.cmd == "fetch" and (bad := [k for k in a.layer if k not in LAYERS]):
        p.error(f"unknown layer {bad[0]}; choose from {', '.join(LAYERS)}")
    sys.exit(a.fn(a))


if __name__ == "__main__":
    main()
