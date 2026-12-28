"""The finer Flanders ground against a pretend server with a known landscape: two surveys, a gap between them, a motorway and a bad answer."""

import importlib
import json
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import numpy as np
import pytest

pyproj = pytest.importorskip("pyproj")
pytest.importorskip("scipy")


def truth(lat, lon):
    """Metres above mean sea level: slopes and rolling hills, about 20 m high."""
    n, e = (lat - 50.99) * 111230, (lon - 2.83) * 70000
    return 12 + n / 900 + e / 1500 + 5 * np.sin(n / 210) * np.cos(e / 170)


def tiff(a, x, y):
    """A float picture in 256 x 256 blocks with its place on the map, written by hand as the real server does."""
    n, b = a.shape[0], 256
    k = -(-n // b)
    full = np.full((k * b, k * b), -9999, "<f4")
    full[:n, :n] = a
    blocks = [full[r * b : r * b + b, c * b : c * b + b] for r in range(k) for c in range(k)]
    kept = [(q > -9999).any() for q in blocks]  # the real server leaves out the empty ones
    after = np.cumsum([0, *kept]) * b * b * 4
    tags = [(256, 3, [n]), (257, 3, [n]), (258, 3, [32]), (259, 3, [1]), (262, 3, [1]), (277, 3, [1]), (322, 3, [b]), (323, 3, [b])]
    tags += [(324, 4, None), (325, 4, [b * b * 4 * int(q) for q in kept]), (339, 3, [3]), (33550, 12, [1.0, 1.0, 0.0]), (33922, 12, [0.0, 0, 0, x, y, 0])]
    extra, first = b"", 8 + 2 + len(tags) * 12 + 4
    size = {3: "H", 4: "I", 12: "d"}
    room = first + k * k * 8 + 200
    body = b""
    for t, kind, v in tags:
        v = [int(room + after[q]) if kept[q] else 0 for q in range(k * k)] if v is None else v
        d = struct.pack(f"<{len(v)}{size[kind]}", *v)
        if len(d) <= 4:
            body += struct.pack("<HHI", t, kind, len(v)) + d.ljust(4, b"\0")
        else:
            body += struct.pack("<HHII", t, kind, len(v), first + len(extra))
            extra += d
    head = b"II*\0" + struct.pack("<IH", 8, len(tags)) + body + b"\0" * 4 + extra
    return head.ljust(room, b"\0") + b"".join(q.tobytes() for q, on in zip(blocks, kept, strict=True) if on)


class Server(BaseHTTPRequestHandler):
    asked, lock = 0, threading.Lock()

    def do_GET(self):
        q = {k.lower(): v for k, v in parse_qs(urlparse(self.path).query).items()}
        with self.lock:
            Server.asked += 1
            n = Server.asked
        if n == 2:
            return self.reply(500, b"busy")
        c = np.arange(1000) + 0.5
        if q["service"] == ["WCS"]:
            x0, y0 = (float(s.split("(")[1].split(",")[0]) for s in q["subset"])
            x, y = np.meshgrid(x0 + c, y0 + 1000 - c)
            lon, lat = pyproj.Transformer.from_crs("EPSG:31370", "EPSG:4326", always_xy=True).transform(x, y)
            z = np.where(lon > 2.83, truth(lat, lon) + 2.33, -9999)
            return self.reply(200, b"--wcs\r\nContent-Type: text/xml\r\n\r\n<step>9</step>\r\n--wcs\r\n\r\n" + tiff(z.astype("<f4"), x0, y0 + 1000) + b"\r\n--wcs--")
        x0, y0, *_ = (float(v) for v in q["bbox"][0].split(","))
        x, y = np.meshgrid(x0 + c, y0 + 1000 - c)
        lon, lat = pyproj.Transformer.from_crs("EPSG:2154", "EPSG:4326", always_xy=True).transform(x, y)
        return self.reply(200, np.where(lon < 2.825, truth(lat, lon) + 0.75, -99999).astype("<f4").tobytes())

    def reply(self, code, body):
        self.send_response(code)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_):
        pass


def test_chain(tmp_path, monkeypatch):
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Server)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_port}/"
    for k, v in {"ATL_WCS": url, "ATL_WMS": url, "ATL_FLANDERS": tmp_path / "raw", "ATL_TERRAIN": tmp_path / "out", "ATL_HALF": 1, "no_proxy": "127.0.0.1"}.items():
        monkeypatch.setenv(k, str(v))
    import arras
    import flanders_fine

    importlib.reload(arras)
    ff = importlib.reload(flanders_fine)
    monkeypatch.setattr(ff.time, "sleep", lambda s: None)
    (tmp_path / "none.json").write_text('{"ways": [], "areas": []}')  # the made-up hills would be taken for banks
    monkeypatch.setattr(ff, "MODERN", tmp_path / "none.json")
    monkeypatch.setattr("sys.argv", ["x", "fetch"])
    assert ff.main() == 0
    monkeypatch.setattr("sys.argv", ["x", "build"])
    assert ff.main() == 0
    index = json.loads((ff.OUT / "index.json").read_text())
    assert index["levels"]["1"] == [-8, 8, -8, 8] and index["split"]

    def tile(k, i, j):
        return np.fromfile(ff.tile_file(k, i, j), "<u2").reshape(257, 257) / 100 - 100

    def want(k, i, j):
        step = 0.5 * 2**k
        n, e = np.meshgrid((j + 1) * 256 * step - np.arange(257) * step, i * 256 * step + np.arange(257) * step, indexing="ij")
        return truth(50.99 + n / ff.KN, 2.83 + e / ff.KE)

    for at in ((1, 4, 3), (1, 7, -8), (1, -5, 2), (1, -8, -8), (2, 2, 1), (4, 0, -1)):  # Flemish, then French, then coarser
        assert np.abs(tile(*at) - want(*at))[:, 1:].max() < 0.06, at  # the first column of the last one lies on the edge of the gap
    gap = np.abs(tile(1, -1, 2) - want(1, -1, 2))  # 350 m that neither survey has: no step at its edges, and near enough within
    assert gap.max() < 9 and np.abs(np.diff(tile(1, -1, 2), axis=1)).max() < 1.2
    a, b = tile(1, 3, 3), tile(1, 4, 3)
    assert np.array_equal(a[:, 256], b[:, 0])
    # ask again: everything is there already
    n = Server.asked
    monkeypatch.setattr("sys.argv", ["x", "fetch"])
    assert ff.main() == 0 and Server.asked == n
    srv.shutdown()


def test_modern_works_are_found(tmp_path, monkeypatch):
    import flanders_fine as ff

    f = tmp_path / "m.json"
    ways = [{"half": 35, "near": 250, "p": [[0, -900], [0, 900]]}]
    f.write_text(json.dumps({"ways": ways, "areas": [{"all": 1, "p": [[-700, -700], [-700, -500], [-500, -500], [-500, -700]]}]}))
    monkeypatch.setattr(ff, "MODERN", f)
    row, col = np.meshgrid(np.arange(257), np.arange(257), indexing="ij")
    z = row * 0.05 + 0.0  # an even slope is not a bank
    z[(abs(col - 200) < 5) & (row > 100)] += 6  # a slip road's bank, across the motorway and on beyond its surroundings
    z[(abs(col - 60) < 5) & (row < 90)] += 6  # an old rampart 300 m from it
    on, share = ff.modern(257, 1024, z, np.zeros_like(z, bool))
    assert share[128, 128] == 1 and share[128 + 12, 128] < 0.01 and 7 <= on[:, 128].sum() <= 12
    assert on[110:155, 197:203].all() and not on[190:, 200].any()
    assert not on[:85, 60].any() and on[128 + 75, 128 - 75]


def test_picture_reads_back():
    import flanders_fine as ff

    a = np.random.default_rng(1).random((1000, 1000)).astype("f4")
    a[:512, 256:] = -9999
    for q in (a, np.full_like(a, -9999)):  # some blocks left out, and all of them
        z, tie, _ = ff.picture(tiff(q, 3000.0, 5000.0))
        assert np.array_equal(z, q) and tuple(tie[3:5]) == (3000.0, 5000.0)
