"""Real ground for the Arras front: downloads it from IGN and turns it into landscapes for Unreal and the prototype.

    python Tools/terrain/arras.py plan                 what will be downloaded, and how big
    python Tools/terrain/arras.py probe                ask the server for one tile over Vimy and check its height
    python Tools/terrain/arras.py fetch [layer ...]    download (stop and restart whenever you like)
    python Tools/terrain/arras.py check                look for missing or damaged tiles
    python Tools/terrain/arras.py build                write the landscapes

Data goes to ATL_TERRAIN (default: a folder "atl-terrain" beside the repo), never into git.
Needs Python 3.10+ and numpy. Source: IGN, Licence Ouverte 2.0. Credit "IGN" in the game.
"""

import argparse
import base64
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
N_QUADS, FAR_QUADS, STRIP_QUADS = (
    510 * 72,
    510 * 19,
    (510 * 62, 510 * 144),
)  # Unreal World Partition wants 510 x N + 1 points across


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


CORE = around(
    50.325, 2.786, N_QUADS, N_QUADS, 10
)  # 60 Squadron's field to La Brayelle, Lens to Bullecourt
STRIP = (
    CORE[0] + 13500,
    CORE[1],
    CORE[0] + 29500,
    CORE[3],
)  # the shelled ground, front and rear lines
FAR = around(50.325, 2.786, 100000, 100000, 10)  # what you see on the horizon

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
    return (
        DATA
        / "raw"
        / name
        / f"{name}_x{i:03d}_y{j:03d}.{'jpg' if LAYERS[name]['kind'] == 'photo' else 'f32'}"
    )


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
        FORMAT="image/x-bil;bits=32" if height else "image/jpeg",
    )
    req = urllib.request.Request(
        f"{WMS}?{urllib.parse.urlencode(q)}",
        headers={"User-Agent": "above-the-lines-terrain/1"},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read()


def problem(layer, data):
    """Why these bytes are not a good tile, or None."""
    if layer["kind"] == "photo":
        return (
            None
            if data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9"
            else "not a whole JPEG: " + repr(data[:120])
        )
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
                        why = (
                            None
                            if 135 < top < 155
                            else f"highest ground near Hill 145 reads {top:.1f} m, expected about 145"
                        )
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
        print(
            f"{key:6} {layer['what']:42} {(x1 - x0) / 1000:5.1f} x {(y1 - y0) / 1000:5.1f} km  {n:5} tiles  {b / 1e9:5.1f} GB"
        )
    print(
        f"{'total':6} {'':42} {'':16}  {'':5}        {total / 1e9:5.1f} GB, into {DATA}"
    )
    return 0


def fetch(args):
    picks = chosen()
    keys = args.layer or list(LAYERS)
    missing = [k for k in keys if k not in picks]
    if missing:
        print(
            f"No working layer recorded for: {', '.join(missing)}. Run 'probe' first."
        )
        return 1
    jobs = [
        (k, i, j, x, y)
        for k in keys
        for i, j, x, y in tiles(LAYERS[k])
        if not path_of(k, i, j).exists()
    ]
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
        a = (
            np.fromfile(f, "<f4").reshape(px, px)
            if f.exists()
            else np.full((px, px), np.nan, "<f4")
        )
        out[j * px : (j + 1) * px, i * px : (i + 1) * px] = np.where(
            (a > -50) & (a < 1000), a, np.nan
        )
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
    return (arr[j, i] * (1 - p) + arr[j, i + 1] * p) * (1 - q) + (
        arr[j + 1, i] * (1 - p) + arr[j + 1, i + 1] * p
    ) * q


def fill(a, spare):
    """Replace holes with the spare heights."""
    hole = np.isnan(a)
    if hole.any():
        a = np.where(hole, spare, a)
    return np.nan_to_num(a, nan=0.0)


def flatten_modern(a, x, y):
    """Take out ground made after 1917: circles listed in Data/terrain/modern.csv, blended to the land around them."""
    f = REPO / "Data" / "terrain" / "modern.csv"
    for line in f.read_text(encoding="utf-8").splitlines()[1:] if f.exists() else []:
        if not line.strip() or line.startswith("#"):
            continue
        lat, lon, r = (float(v) for v in line.split(",")[:3])
        cx, cy = l93(lat, lon)
        cols, rows = (
            np.flatnonzero(np.abs(x - cx) < r * 1.3),
            np.flatnonzero(np.abs(y - cy) < r * 1.3),
        )
        if not cols.size or not rows.size:
            continue
        box = np.s_[rows[0] : rows[-1] + 1, cols[0] : cols[-1] + 1]
        X, Y = np.meshgrid(
            x[cols[0] : cols[-1] + 1] - cx, y[rows[0] : rows[-1] + 1] - cy
        )
        d, part = np.hypot(X, Y), a[box]
        rim = (d > r) & (d < r * 1.3)
        if rim.sum() < 10:
            continue
        fit, *_ = np.linalg.lstsq(
            np.c_[X[rim], Y[rim], np.ones(rim.sum())], part[rim], rcond=None
        )
        t = np.clip((r * 1.15 - d) / (r * 0.15), 0, 1)
        a[box] = part * (1 - t) + (fit[0] * X + fit[1] * Y + fit[2]) * t
    return a


def build(_):
    if not any((DATA / "raw" / "far").glob("*.f32")) or not any(
        (DATA / "raw" / "core").glob("*.f32")
    ):
        print("Fetch the 'core' and 'far' layers first.")
        return 1
    out = DATA / "unreal"
    out.mkdir(parents=True, exist_ok=True)
    far, core = load("far"), load("core")
    info = {
        "crs": "EPSG:2154",
        "encoding": "uint16 = 32768 + metres * 128 (Unreal Z scale 100)",
        "landscapes": {},
    }

    def landscape(name, key, arr, points, spacing):
        x0, y1 = LAYERS[key]["box"][0], LAYERS[key]["box"][3]
        f = out / f"{name}.r16"
        dst, lo, hi, holes = (
            np.memmap(f, "<u2", "w+", shape=(points[1], points[0])),
            1e9,
            -1e9,
            0,
        )
        x = x0 + np.arange(points[0]) * spacing
        for r in range(0, points[1], 2048):
            y = y1 - np.arange(r, min(r + 2048, points[1])) * spacing
            X, Y = np.meshgrid(x, y)
            if key == "far":
                a = np.nan_to_num(sample("far", far, X, Y))
            else:
                k = np.minimum(np.arange(r, r + len(y)), arr.shape[0] - 1)
                a = np.array(
                    arr[k][:, np.minimum(np.arange(points[0]), arr.shape[1] - 1)]
                )
                bad = np.isnan(a)
                holes += int(bad.sum())
                if bad.any():
                    a = fill(a, sample("far", far, X, Y))
            a = flatten_modern(a, x, y)
            lo, hi = min(lo, float(a.min())), max(hi, float(a.max()))
            dst[r : r + len(y)] = np.clip(np.round(32768 + a * 128), 0, 65535).astype(
                "<u2"
            )
        dst.flush()
        info["landscapes"][name] = dict(
            points=points,
            spacing_m=spacing,
            west=x0,
            north=y1,
            lowest=round(lo, 2),
            highest=round(hi, 2),
            holes_filled=holes,
        )
        print(
            f"{f.name}: {points[0]} x {points[1]} at {spacing} m, {lo:.1f} to {hi:.1f} m, {holes} holes filled, {f.stat().st_size / 1e9:.2f} GB"
        )

    landscape("arras_core", "core", core, [N_QUADS + 1, N_QUADS + 1], 1.0)
    landscape("arras_far", "far", far, [FAR_QUADS + 1, FAR_QUADS + 1], 10.0)
    if any((DATA / "raw" / "strip").glob("*.f32")):
        landscape(
            "arras_strip",
            "strip",
            load("strip"),
            [STRIP_QUADS[0] + 1, STRIP_QUADS[1] + 1],
            0.5,
        )
    (out / "arras.json").write_text(json.dumps(info, indent=1))
    # the prototype's own small grid: 401 x 401 heights, 125 m apart, on its flat map
    kn, ke = 111230.0, 111320 * math.cos(math.radians(50.32))
    n, e = np.meshgrid(
        25000 - np.arange(401) * 125.0, np.arange(401) * 125.0 - 25000, indexing="ij"
    )
    x, y = l93(50.32 + n / kn, 2.8 + e / ke)
    small = np.nan_to_num(sample("far", far, x, y))
    data = base64.b64encode(np.round(small * 10).astype("<i2").tobytes()).decode()
    (REPO / "Prototype" / "game" / "heights.js").write_text(
        f"// Measured heights from IGN (Licence Ouverte 2.0), written by Tools/terrain/arras.py\nexport const MEASURED = '{data}';\n"
    )
    print("Prototype/game/heights.js written: the prototype now uses measured ground")
    vx, vy = l93(*VIMY)
    k = 200
    c, r = int(vx - CORE[0]), int(CORE[3] - vy)
    top = float(np.nanmax(core[r - k : r + k, c - k : c + k]))
    print(f"{'OK' if 135 < top < 155 else 'WRONG'}: Hill 145 reads {top:.1f} m")
    return 0 if 135 < top < 155 else 1


def main():
    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    s = p.add_subparsers(dest="cmd", required=True)
    for name, fn in dict(plan=plan, probe=probe, check=check, build=build).items():
        s.add_parser(name).set_defaults(fn=fn)
    f = s.add_parser("fetch")
    f.add_argument("layer", nargs="*", help=", ".join(LAYERS))
    f.add_argument("--jobs", type=int, default=4, help="downloads at once")
    f.add_argument("--limit", type=int, default=0, help="stop after this many tiles")
    f.add_argument(
        "--wait", type=float, default=2.0, help="seconds before the first retry"
    )
    f.set_defaults(fn=fetch)
    a = p.parse_args()
    if a.cmd == "fetch" and (bad := [k for k in a.layer if k not in LAYERS]):
        p.error(f"unknown layer {bad[0]}; choose from {', '.join(LAYERS)}")
    sys.exit(a.fn(a))


if __name__ == "__main__":
    main()
