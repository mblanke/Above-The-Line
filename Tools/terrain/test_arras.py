"""Runs the whole terrain chain against a pretend map server with a known landscape, errors and damaged tiles."""

import io
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import arras
import numpy as np
import pytest
from PIL import Image


def truth(x, y):
    vx, vy = arras.l93(*arras.VIMY)
    return 60 + (x - vx) / 400 + (y - vy) / 900 + 85 * np.exp(-(((x - vx) / 300) ** 2 + ((y - vy) / 500) ** 2))


def fields(x, y):
    """A chessboard of light and dark fields, 64 m across, fixed to the map."""
    return ((np.floor(x / 64) + np.floor(y / 64)) % 2) * 100


class Server(BaseHTTPRequestHandler):
    seen, lock = {}, threading.Lock()

    def do_GET(self):
        q = {k: v[0] for k, v in parse_qs(urlparse(self.path).query, keep_blank_values=True).items()}
        with self.lock:
            n = self.seen[self.path] = self.seen.get(self.path, 0) + 1
            busy = len(self.seen) % 3 == 0 and n == 1
        if q["LAYERS"].startswith("RGEALTI"):  # a layer that answers with an error page
            return self.reply(200, b"<ServiceException>LayerNotDefined</ServiceException>")
        if busy and int(q["WIDTH"]) != 200:
            return self.reply(500, b"busy")
        if q["FORMAT"] == "image/png":
            x0, y0, x1, y1 = (float(v) for v in q["BBOX"].split(","))
            c = (np.arange(int(q["WIDTH"])) + 0.5) / int(q["WIDTH"])
            X, Y = np.meshgrid(x0 + (x1 - x0) * c, y1 - (y1 - y0) * c)
            dull = 60 if int(x0 // 510) % 2 else 0  # every other photo is darker
            f = io.BytesIO()
            Image.fromarray((fields(X, Y) * 0.6 + 80 - dull).astype("u1")).save(f, "PNG")
            return self.reply(200, f.getvalue())
        x0, y0, x1, y1 = (float(v) for v in q["BBOX"].split(","))
        w, h = int(q["WIDTH"]), int(q["HEIGHT"])
        step = (x1 - x0) / w
        X, Y = np.meshgrid(x0 + (np.arange(w) + 0.5) * step, y1 - (np.arange(h) + 0.5) * step)
        a = truth(X, Y).astype("<f4")
        if "LIDAR" in q["LAYERS"] or step == 1:
            a[5:9, 5:9] = -9999
        body = a.tobytes()
        return self.reply(200, body[:-40] if n == 2 and step == 1 else body)

    def reply(self, code, body):
        self.send_response(code)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


@pytest.fixture
def world(tmp_path, monkeypatch):
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Server)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    monkeypatch.setattr(arras, "WMS", f"http://127.0.0.1:{srv.server_port}/")
    monkeypatch.setattr(arras, "DATA", tmp_path / "data")
    monkeypatch.setattr(arras, "REPO", tmp_path / "repo")
    monkeypatch.setattr(arras, "ORIGIN", arras.VIMY)  # put the ridge in the middle of a small world
    monkeypatch.setattr(arras, "KE", 111320 * np.cos(np.radians(arras.VIMY[0])))
    monkeypatch.setattr(arras, "CORE_TILES", (-1, 1, -1, 1))
    monkeypatch.setattr(arras, "STRIP_TILES", (-1, 1, -2, 2))
    monkeypatch.setattr(arras, "ROOT", 6)
    at = lambda size: arras.around(*arras.VIMY, size, size, 10)  # noqa: E731
    small = {"core": (at(4590), 510), "far": (at(40000), 1000), "strip": (at(1200), 400), "photo": (at(4080), 1020)}
    monkeypatch.setattr(arras, "LAYERS", {k: dict(v, box=small[k][0], px=small[k][1]) for k, v in arras.LAYERS.items()})
    yield tmp_path
    srv.shutdown()


class Args:
    layer, jobs, limit, wait = [], 4, 0, 0.01


def test_whole_chain(world):
    assert arras.probe(None) == 0
    assert arras.chosen()["core"][0] == "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES"  # it skipped the one that gives errors
    assert arras.fetch(Args) == 0
    assert arras.check(None) == 0
    # a damaged tile is noticed, and only that tile is fetched again
    f = arras.path_of("core", 1, 1)
    f.write_bytes(b"rubbish")
    assert arras.check(None) == 1
    f.unlink()
    assert arras.fetch(Args) == 0 and arras.check(None) == 0
    assert arras.build(None) == 0
    index = json.loads((arras.DATA / "ground/index.json").read_text())
    assert index["levels"]["0"] == [-2, 2, -4, 4]
    for k, i, j, worst in ((0, 1, -2, 0.02), (1, -3, 2, 0.02), (3, 0, -1, 0.02), (5, 0, 0, 0.6), (6, -1, 0, 0.6)):
        a, n, e = tile(k, i, j)
        err = np.abs(a - truth(*arras.l93(arras.ORIGIN[0] + n / arras.KN, arras.ORIGIN[1] + e / arras.KE)))
        assert np.median(err) < worst and err.max() < 1.5, (k, np.median(err), err.max())
    assert (tile(1, 0, 0)[0][:, -1] == tile(1, 1, 0)[0][:, 0]).all()  # neighbours share their edge, so there are no cracks
    im = np.asarray(Image.open(arras.DATA / "ground/photo/1/2/-3.jpg")).astype(float)
    c = (np.arange(512) + 0.5) / 2
    n, e = np.meshgrid(-2 * 256 - c, 2 * 256 + c, indexing="ij")
    want = fields(*arras.l93(arras.ORIGIN[0] + n / arras.KN, arras.ORIGIN[1] + e / arras.KE))
    assert np.corrcoef(im.ravel(), want.ravel())[0, 1] > 0.9  # the photo lies where it should
    view = np.asarray(Image.open(arras.DATA / "ground/photo/all.jpg"))
    assert view.shape == (4096, 4096) and index["photo"] == [-2048, 2048, -2048, 2048]
    # a heap from after 1917 is taken out, on every level
    (world / "repo/Data/terrain").mkdir(parents=True)
    (world / "repo/Data/terrain/modern.csv").write_text("lat,lon,radius_m,what\n# note\n{},{},700,the ridge itself\n".format(*arras.VIMY))
    arras.build(None)
    assert abs(tile(1, 0, 0)[0][-1, 0] - 60) < 6 and abs(tile(5, 0, 0)[0][-1, 0] - 60) < 6


def tile(k, i, j):
    a = np.fromfile(arras.tile_file(k, i, j), "<u2").reshape(257, 257) / 100 - 100
    step = 0.5 * 2**k
    n, e = np.meshgrid(((j + 1) * 256 - np.arange(257)) * step, (i * 256 + np.arange(257)) * step, indexing="ij")
    return a, n, e


def test_projection():
    assert np.allclose(arras.l93(46.5, 3.0), (700000, 6600000), atol=0.01)


def test_motorway_bank_is_levelled(monkeypatch):
    east, north = np.meshgrid(np.arange(0, 400, 2.0), np.arange(400, 0, -2.0))
    land = lambda x, y: 50 + 0.05 * x + 0.02 * y  # noqa: E731
    monkeypatch.setattr(arras, "RIM", land)
    monkeypatch.setattr(arras, "LINES", [(40.0, np.array([[0.0, 200.0], [200.0, 220.0], [400.0, 200.0]]))])
    bank = land(east, north) + np.where(abs(north - 210) < 28, 8.0, 0)
    assert abs(arras.flatten_lines(bank, east, north) - land(east, north)).max() < 0.5
