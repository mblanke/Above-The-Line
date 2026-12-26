"""Runs the whole terrain chain against a pretend map server with a known landscape, errors and damaged tiles."""

import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import arras
import numpy as np
import pytest


def truth(x, y):
    vx, vy = arras.l93(*arras.VIMY)
    return (
        60
        + (x - vx) / 400
        + (y - vy) / 900
        + 85 * np.exp(-(((x - vx) / 300) ** 2 + ((y - vy) / 500) ** 2))
    )


class Server(BaseHTTPRequestHandler):
    seen, lock = {}, threading.Lock()

    def do_GET(self):
        q = {
            k: v[0]
            for k, v in parse_qs(
                urlparse(self.path).query, keep_blank_values=True
            ).items()
        }
        with self.lock:
            n = self.seen[self.path] = self.seen.get(self.path, 0) + 1
            busy = len(self.seen) % 3 == 0 and n == 1
        if q["LAYERS"].startswith("RGEALTI"):  # a layer that answers with an error page
            return self.reply(
                200, b"<ServiceException>LayerNotDefined</ServiceException>"
            )
        if busy and int(q["WIDTH"]) != 200:
            return self.reply(500, b"busy")
        if q["FORMAT"] == "image/jpeg":
            return self.reply(200, b"\xff\xd8" + b"0" * 5000 + b"\xff\xd9")
        x0, y0, x1, y1 = (float(v) for v in q["BBOX"].split(","))
        w, h = int(q["WIDTH"]), int(q["HEIGHT"])
        step = (x1 - x0) / w
        X, Y = np.meshgrid(
            x0 + (np.arange(w) + 0.5) * step, y1 - (np.arange(h) + 0.5) * step
        )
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
    (tmp_path / "repo/Prototype/game").mkdir(parents=True)
    monkeypatch.setattr(arras, "WMS", f"http://127.0.0.1:{srv.server_port}/")
    monkeypatch.setattr(arras, "DATA", tmp_path / "data")
    monkeypatch.setattr(arras, "REPO", tmp_path / "repo")
    monkeypatch.setattr(arras, "N_QUADS", 2040)
    monkeypatch.setattr(arras, "FAR_QUADS", 510)
    monkeypatch.setattr(arras, "STRIP_QUADS", (510, 1020))
    core = arras.around(*arras.VIMY, 2040, 2040, 10)
    monkeypatch.setattr(arras, "CORE", core)
    boxes = {
        "core": (core, 510),
        "far": (arras.around(50.32, 2.8, 60000, 60000, 10), 1000),
        "strip": ((core[0], core[1], core[0] + 600, core[3]), 400),
        "photo": (core, 1020),
    }
    monkeypatch.setattr(
        arras,
        "LAYERS",
        {k: dict(v, box=boxes[k][0], px=boxes[k][1]) for k, v in arras.LAYERS.items()},
    )
    yield tmp_path
    srv.shutdown()


class Args:
    layer, jobs, limit, wait = [], 4, 0, 0.01


def test_whole_chain(world):
    assert arras.probe(None) == 0
    assert (
        arras.chosen()["core"][0] == "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES"
    )  # it skipped the one that gives errors
    assert arras.fetch(Args) == 0
    assert arras.check(None) == 0
    # a damaged tile is noticed, and only that tile is fetched again
    f = arras.path_of("core", 1, 1)
    f.write_bytes(b"rubbish")
    assert arras.check(None) == 1
    f.unlink()
    assert arras.fetch(Args) == 0 and arras.check(None) == 0
    (world / "repo/Data/terrain").mkdir(parents=True)
    assert arras.build(None) == 0
    x0, _, _, y1 = arras.CORE
    a = np.fromfile(arras.DATA / "unreal/arras_core.r16", "<u2").reshape(2041, 2041)
    x, y = np.meshgrid(x0 + np.arange(2041), y1 - np.arange(2041))
    err = np.abs((a.astype(float) - 32768) / 128 - truth(x, y))
    assert (
        err[20:2030, 20:2030].max() < 0.3
    )  # includes the holes, filled from the 10 m ground
    assert np.median(err) < 0.01  # half a metre sideways would show here
    s = np.fromfile(arras.DATA / "unreal/arras_strip.r16", "<u2").reshape(1021, 511)
    x, y = np.meshgrid(x0 + np.arange(511) / 2, y1 - np.arange(1021) / 2)
    assert np.median(np.abs((s.astype(float) - 32768) / 128 - truth(x, y))) < 0.01
    assert "MEASURED = '" in (world / "repo/Prototype/game/heights.js").read_text()


def test_modern_heap_is_removed(world):
    (world / "repo/Data/terrain").mkdir(parents=True)
    lat, lon = arras.VIMY
    (world / "repo/Data/terrain/modern.csv").write_text(
        f"lat,lon,radius_m,what\n# note\n{lat},{lon},100,test heap\n"
    )
    cx, cy = arras.l93(lat, lon)
    x, y = cx + np.arange(-300, 301.0), cy - np.arange(-300, 301.0)
    X, Y = np.meshgrid(x, y)
    flat = 60 + (X - cx) / 50
    out = arras.flatten_modern(flat + 50 * (np.hypot(X - cx, Y - cy) < 90), x, y)
    assert np.abs(out - flat).max() < 0.1


def test_projection():
    assert np.allclose(arras.l93(46.5, 3.0), (700000, 6600000), atol=0.01)
    for size in (arras.N_QUADS, arras.FAR_QUADS, *arras.STRIP_QUADS):
        assert size % 510 == 0
