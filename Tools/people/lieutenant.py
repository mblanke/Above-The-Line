"""A lieutenant's two stripes, cut out of the captain's three: french.py lays the parts one after the other, stripe by stripe.

python lieutenant.py ../../Prototype/game/people
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

SHEET, RING = 704, 504  # corners in one stripe on a cuff, and in one of the two cords of a stripe on the képi


def main(folder: Path) -> None:
    raw = (folder / "galon_captain.bin").read_bytes()
    n = int(np.frombuffer(raw, np.uint32, 1)[0])
    head, base = json.loads(raw[4 : 4 + n]), 4 + n
    a = {k: np.frombuffer(raw, t, c, base + at).reshape(-1, w) for k, (t, w, at, c) in head.items()}
    kind = np.r_[np.repeat([0, 1, 2, 0, 1, 2], SHEET), np.repeat([0, 0, 1, 1, 2, 2], RING)]
    if len(kind) != len(a["position"]):
        raise ValueError("the captain's stripes are not laid out as expected")
    keep = kind < 2
    new = np.cumsum(keep) - 1
    t = a["index"].reshape(-1, 3)
    out = {k: v if k == "box" else v[keep] for k, v in a.items() if k != "index"}
    out["index"] = new[t[keep[t].all(1)]].astype(a["index"].dtype).ravel()
    head, blobs, at = {}, [], 0
    for k, v in out.items():
        b = v.tobytes()
        b += b"\0" * (-len(b) % 4)
        head[k] = [str(v.dtype), int(v.shape[1]) if v.ndim > 1 and k != "box" else 1, at, int(v.size)]
        blobs.append(b)
        at += len(b)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-(len(h) + 4) % 4)
    (folder / "galon_lieutenant.bin").write_bytes(np.uint32(len(h)).tobytes() + h + b"".join(blobs))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
