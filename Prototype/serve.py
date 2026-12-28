"""Runs the game on this computer, with the measured ground if you have built it: python Prototype/serve.py"""

import http.server
import os
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLACES = [HERE.parents[1] / "atl-terrain", *(Path(f"{d}:/atl-terrain") for d in "CDEFGH" if os.name == "nt")]
GROUND = Path(os.environ.get("ATL_TERRAIN") or next((p for p in PLACES if (p / "ground" / "index.json").exists()), PLACES[0])) / "ground"
PORT = int(os.environ.get("PORT", "8080"))


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json"}

    def translate_path(self, path):
        path = path.split("?")[0]
        # Arras in ground/, Flanders in ground-flanders/ beside it
        for name, root in (("/ground/", GROUND), ("/ground-flanders/", GROUND.with_name("ground-flanders"))):
            if path.startswith(name):
                f = (root / path[len(name) :]).resolve()
                return str(f if f.is_relative_to(root.resolve()) else root / "none")
        return super().translate_path(path)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print(f"Measured ground: {'yes, ' + str(GROUND) if (GROUND / 'index.json').exists() else 'not built yet, using modelled ground'}")
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), lambda *a: Handler(*a, directory=str(HERE / "game")))
    print(f"Playing at http://localhost:{PORT}  (Ctrl+C to stop)")
    if not os.environ.get("NO_BROWSER"):
        webbrowser.open(f"http://localhost:{PORT}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
