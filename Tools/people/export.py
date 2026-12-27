"""Packs the dressed men and their faces for the game. python export.py <assets of ara3d-data> <work folder> <out> <name>

name is a uniform (german_officer ...), a face (aldous ...), british_flyer, german_flyer or "bones". See Prototype/game/people.js for the reader.
"""

from __future__ import annotations

import json
import pickle
import sys
from pathlib import Path

import bpy  # isort: skip  (bmesh and mathutils only exist once this is loaded)
import bmesh
import numpy as np
from dress import BELT, HEAD
from french import BLUE, PAINT as FRENCH
from heads import LOOKS, subdivide
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from men import REST, Man
from mh import Human, turn
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

# colour (as seen on a screen), roughness, metal, weave (0 none, .2 skin, .5 fine cloth, 1 cloth)
GERMAN = {"coat": ("#6b7061", 0.94, 0, 1), "legs": ("#62655c", 0.95, 0, 1), "cap": ("#6b7061", 0.94, 0, 1), "piping": ("#8c2422", 0.92, 0, 0.6), "board": ("#a9a698", 0.6, 0.25, 0.8), "boot": ("#1c1611", 0.4, 0, 0), "belt": ("#33200f", 0.42, 0, 0), "button": ("#a38a55", 0.36, 1, 0), "black": ("#141416", 0.5, 0, 0), "red": ("#8c2020", 0.5, 0, 0), "silver": ("#bdbcb6", 0.36, 1, 0), "peak": ("#101012", 0.2, 0, 0), "sole": ("#17120d", 0.8, 0, 0)}
BRITISH = {"coat": ("#77664a", 0.94, 0, 1), "legs": ("#8c7b5c", 0.95, 0, 1), "cap": ("#77664a", 0.94, 0, 1), "shirt": ("#a99a78", 0.85, 0, 0.5), "tie": ("#584a32", 0.8, 0, 0.5), "boot": ("#4c2c18", 0.36, 0, 0), "belt": ("#5a3117", 0.36, 0, 0), "button": ("#8a6a36", 0.4, 1, 0), "brass": ("#a98545", 0.32, 1, 0), "puttee": ("#6f6249", 0.96, 0, 1), "sole": ("#17120d", 0.8, 0, 0), "red": ("#77664a", 0.9, 0, 1)}
PAINT = {
    "german_officer": GERMAN,
    "british_officer": BRITISH,
    "british_mechanic": {**BRITISH, "legs": ("#77664a", 0.95, 0, 1), "coat": ("#726246", 0.95, 0, 1)},
    "german_mechanic": {**GERMAN, "coat": ("#5f6459", 0.95, 0, 1), "legs": ("#575a53", 0.95, 0, 1), "belt": ("#1d150e", 0.45, 0, 0)},
    **FRENCH,
}
WANT = {0: 72000, 1: 11000, 2: 1900}  # triangles, by distance


def rgb(h: str) -> np.ndarray:
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def tris(f: list) -> np.ndarray:
    return np.array([[q[0], q[i], q[i + 1]] for q in f for i in range(1, len(q) - 1)], int)


def normals(p: np.ndarray, t: np.ndarray) -> np.ndarray:
    n = np.zeros_like(p)
    c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-15)


def rays(n: int) -> np.ndarray:
    k = np.arange(n) + 0.5
    r, a = np.sqrt(k / n), k * 2.399963
    return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)


def shade(p: np.ndarray, n: np.ndarray, tree: BVHTree, far: float = 0.14, count: int = 22) -> tuple[np.ndarray, np.ndarray]:
    """How open each point is to the sky (0 to 1), and whether it is shut in on every side."""
    R = rays(count)
    a = np.where(np.abs(n[:, :1]) > 0.7, [[0, 1.0, 0]], [[1.0, 0, 0]])
    u = np.cross(a, n)
    u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-12
    v = np.cross(n, u)
    out, shut = np.zeros(len(p)), np.ones(len(p), bool)
    cast = tree.ray_cast
    for i in range(len(p)):
        o = Vector(p[i] + n[i] * 0.0006)
        s = 0.0
        for r in R:
            h = cast(o, Vector(u[i] * r[0] + v[i] * r[1] + n[i] * r[2]), far)[3]
            if h is None:
                s += 1
                shut[i] = False
            else:
                s += (h / far) ** 0.8
                if h > 0.03:
                    shut[i] = False
        out[i] = s / count
    return out, shut


def thin(p: np.ndarray, t: np.ndarray, want: int) -> tuple[np.ndarray, np.ndarray]:
    """Fewer triangles, same shape."""
    if want >= len(t):
        return p, t
    me = bpy.data.meshes.new("a")
    me.from_pydata(p.tolist(), [], t.tolist())
    o = bpy.data.objects.new("a", me)
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("d", "DECIMATE")
    m.ratio = want / len(t)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    b = bmesh.new()
    b.from_mesh(ev)
    bmesh.ops.triangulate(b, faces=b.faces)
    P = np.array([q.co for q in b.verts]).reshape(-1, 3)
    b.verts.index_update()
    T = np.array([[q.index for q in f.verts] for f in b.faces], int).reshape(-1, 3)
    b.free()
    bpy.data.objects.remove(o)
    return P, T


def carry(src: np.ndarray, vals: list[np.ndarray], p: np.ndarray, n: np.ndarray | None = None) -> list[np.ndarray]:
    """Takes values from the nearest points of the finer mesh, looking only at points that face the same way."""
    k = min(8 if n is not None else 3, len(src))
    d, i = cKDTree(src).query(p, k=k)
    d, i = d.reshape(len(p), -1), i.reshape(len(p), -1)
    w = 1 / (d + 1e-4) ** 2
    if n is not None:
        w = w * (np.clip(np.einsum("ijk,ik->ij", vals[0][i], n), 0, 1) ** 2 + 1e-6)
    w /= w.sum(1, keepdims=True)
    return [(v[i] * w.reshape(w.shape + (1,) * (v.ndim - 1))).sum(1) for v in vals]


def top4(w: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    i = np.argsort(-w, 1)[:, :4]
    v = np.take_along_axis(w, i, 1)
    v = v / v.sum(1, keepdims=True)
    q = np.round(v * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    return i.astype(np.uint8), q.astype(np.uint8)


def write(path: Path, a: dict[str, np.ndarray]) -> None:
    """Sizes and places in a line of JSON, then the numbers themselves, each on a multiple of four bytes."""
    head, blobs, at = {}, [], 0
    for k, v in a.items():
        b = v.tobytes()
        b += b"\0" * (-len(b) % 4)
        head[k] = [str(v.dtype), int(v.shape[1]) if v.ndim > 1 else 1, at, int(v.size)]
        blobs.append(b)
        at += len(b)
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-(len(h) + 4) % 4)
    path.write_bytes(np.uint32(len(h)).tobytes() + h + b"".join(blobs))


def order(t: np.ndarray, n: int) -> np.ndarray:
    return t.astype(np.uint16 if n < 65536 else np.uint32).ravel()


def pack(path: Path, parts: list[dict]) -> int:
    """parts: p, t, n, c (colour), l (roughness, metal, weave, openness), w, and uv for a face"""
    off, T = 0, []
    for q in parts:
        T.append(q["t"] + off)
        off += len(q["p"])
    g = {k: np.concatenate([q[k] for q in parts]) for k in ("p", "n", "c", "l", "w")}
    t = np.concatenate(T)
    i, w = top4(g["w"])
    lo, hi = g["p"].min(0), g["p"].max(0)
    a = {"box": np.concatenate([lo, hi]).astype(np.float32), "position": np.round((g["p"] - lo) / (hi - lo) * 65535).astype(np.uint16), "normal": np.round(np.clip(g["n"], -1, 1) * 32767).astype(np.int16), "color": np.round(np.clip(g["c"], 0, 1) * 255).astype(np.uint8), "look": np.round(np.clip(g["l"], 0, 1) * 255).astype(np.uint8), "skinIndex": i, "skinWeight": w, "index": order(t, off)}
    if "uv" in parts[0]:
        a["uv"] = np.round(np.clip(np.concatenate([q["uv"] for q in parts]), 0, 1) * 65535).astype(np.uint16)
    write(path, a)
    return len(t)


def share(src: list[dict], want: int, lod: int) -> list[dict]:
    """Thins every piece so that together they come to about `want` triangles."""
    area = np.array([(np.linalg.norm(np.cross(q["p"][q["t"][:, 1]] - q["p"][q["t"][:, 0]], q["p"][q["t"][:, 2]] - q["p"][q["t"][:, 0]]), axis=1).sum()) for q in src])
    have = np.array([len(q["t"]) for q in src])
    # small pieces keep more for their size; hands most of all
    need = area ** (0.55 if lod == 0 else 0.7 if lod == 1 else 0.85) * np.array([{"skin": 2.4, "face": 1.6, "black": 3, "silver": 3, "red": 3, "brass": 1.6, "button": 1.6}.get(q["m"], 1) for q in src])
    if lod == 0:  # buttons stay round: the camera comes within a hand's breadth
        need[[q["m"] == "button" for q in src]] *= 1e4
    give = np.zeros(len(src))
    left = want
    open_ = np.ones(len(src), bool)
    for _ in range(12):
        g = need * open_ / max(1e-9, (need * open_).sum()) * left
        full_up = open_ & (g >= have)
        if not full_up.any():
            give[open_] = g[open_]
            break
        give[full_up] = have[full_up]
        left -= have[full_up].sum()
        open_ &= ~full_up
    made = []
    for q, g in zip(src, give):
        p, t = thin(q["p"], q["t"], max(4 if lod == 2 else 8, int(g)))
        used = np.unique(t)
        at = np.full(len(p), -1)
        at[used] = np.arange(len(used))
        p, t = p[used], at[t]
        if len(t) == 0:
            continue
        n, c, look, w = carry(q["p"], [q["n"], q["c"], q["l"], q["w"]], p, normals(p, t))
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        made.append({"p": p, "t": t, "n": n, "c": c, "l": look, "w": w})
    return made


def tree_of(P: list[np.ndarray], T: list[np.ndarray]) -> BVHTree:
    off, F = 0, []
    for p, t in zip(P, T):
        F.append(t + off)
        off += len(p)
    return BVHTree.FromPolygons(np.concatenate(P).tolist(), np.concatenate(F).tolist())


def hands(root: Path, body: np.ndarray, h: Human, w: np.ndarray, names: list[str]) -> dict:
    """Both hands, made finer, with the colours of their picture taken into the corners."""
    k = [i for i, n in enumerate(names) if n.startswith(("wrist", "finger", "meta", "lowerarm02"))]
    f = h.faces
    s = w[:, k].sum(1)
    sel = (s[f] > 0.3).all(1) & (h.a["regions"][f] != 255).all(1)
    p, q, t, qt, ww = subdivide(body, f[sel], h.uvs.astype(float), h.face_uvs[sel], w)
    im = np.asarray(Image.open(root / "textures/skin_middleage_caucasian_male_bare.jpg").convert("RGB")).astype(np.float32) / 255
    im = np.stack([gaussian_filter(im[..., c], 1.0) for c in range(3)], -1)
    place = np.zeros((len(p), 2))
    place[q.ravel()] = t[qt.ravel()]
    x, y = (place[:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1), ((1 - place[:, 1]) * im.shape[0]).astype(int).clip(0, im.shape[0] - 1)
    c = im[y, x]
    m = c[np.unique(q)].mean(0)
    c = np.clip((m + (c - m) * 1.35) * np.array([0.93, 0.84, 0.79]), 0, 1)
    used = np.unique(q)
    at = np.full(len(p), -1)
    at[used] = np.arange(len(used))
    return {"p": p[used], "f": at[q].tolist(), "w": ww[used], "c": c[used], "m": "skin"}


def uniform(root: Path, work: Path, out: Path, name: str) -> None:
    d = pickle.loads((work / f"{name}.pkl").read_bytes())
    head = pickle.loads((work / "head_aldous.pkl").read_bytes())
    h = Human(root)
    man = Man(h)
    parts = [q for q in d["parts"] if q["m"] != "skin"] + [hands(root, d["body"], h, man.rig.w, man.rig.names)]
    face = next(q for q in head["parts"] if q["m"] == "face")
    paint = PAINT[name]
    P, T = [q["p"] for q in parts], [tris(q["f"]) for q in parts]
    tree = tree_of(P + [face["p"]], T + [tris(face["f"])])
    # The arms move: what they shade on the trunk, and it on them, would stay behind like a stain when they are raised
    limb = [k for k, b in enumerate(man.rig.names) if b.startswith(("upperarm", "lowerarm", "wrist", "metacarpal", "finger"))]
    arm = [q["w"][:, limb].sum(1) > 0.5 for q in parts]
    apart = [tree_of(P, [t[a[t].any(1) == side] for t, a in zip(T, arm)]) for side in (False, True)]
    full = []
    for q, p, t, a in zip(parts, P, T, arm):
        n = normals(p, t)
        o, shut = shade(p, n, tree)
        own = np.zeros(len(p))
        for side in (False, True):
            k = a == side
            if k.any():
                own[k], hid = shade(p[k], n[k], apart[side])
                shut[k] &= hid
        o = 0.2 * o + 0.8 * own
        if q["m"] == "skin":
            c, look = q["c"], np.tile([0.62, 0, 0.2], (len(p), 1))
        else:
            hexa, r, me, we = paint.get(q["m"], ("#808080", 0.8, 0, 0))
            c, look = np.tile(rgb(hexa), (len(p), 1)), np.tile([r, me, we], (len(p), 1))
        if q["m"] == "puttee":  # wound from the ankle up, over an ankle boot
            leg = np.sign(p[:, 0])
            turns = p[:, 1] / 0.047 + np.arctan2(p[:, 2] - 0.0, (p[:, 0] - leg * 0.11) * leg) / (2 * np.pi)
            u = turns % 1
            wound = np.clip((p[:, 1] - 0.125) / 0.008, 0, 1)
            p = p + n * ((0.0032 * (1 - u) - 0.001) * wound)[:, None]
            n = normals(p, t)
            c = c * (1 - 0.35 * wound * np.clip(1 - np.minimum(u, 1 - u) / 0.09, 0, 1))[:, None]
            low = wound < 0.5
            c[low], look[low] = rgb("#3a2415"), [0.5, 0, 0]
        if q["m"] in ("boot", "puttee"):  # dust low down
            k = np.clip(1 - p[:, 1:2] / 0.09, 0, 1) * 0.4
            c = c * (1 - k) + rgb("#4a4129") * k
            look[:, 0] += k[:, 0] * 0.9
        keep = ~shut[t].all(1) | q.get("whole", False)  # the clothes themselves stay whole: more of them shows when a limb is raised
        full.append({"m": q["m"], "p": p, "t": t[keep], "n": n, "c": c, "l": np.concatenate([look, o[:, None]], 1), "w": q["w"], "hat": q.get("hat", False)})
    # the plain head for men far away
    fp, ft = face["p"], tris(face["f"])
    fn = normals(fp, ft)
    im = np.asarray(Image.open(work / "tex/face_aldous.jpg")).astype(np.float32) / 255
    fc = im[((1 - face["uv"][:, 1]) * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (face["uv"][:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)]
    fo, _ = shade(fp, fn, tree, count=12)
    far_head = {"m": "face", "p": fp, "t": ft, "n": fn, "c": fc, "l": np.concatenate([np.tile([0.62, 0, 0.2], (len(fp), 1)), fo[:, None]], 1), "w": face["w"], "hat": False}
    say = []
    for lod, want in WANT.items():
        src = [q for q in full if len(q["t"])] + ([far_head] if lod == 2 else [])
        if lod == 2:  # nothing smaller than a hand can be seen from there
            src = [q for q in src if np.ptp(q["p"], axis=0).max() > 0.09 and q["m"] not in ("tie",)]
        made = share(src, want, lod)
        say.append(pack(out / f"{name}_{lod}.bin", made))
    print(name, say, [round((out / f"{name}_{k}.bin").stat().st_size / 1e6, 2) for k in WANT], "MB")


def flyer(root: Path, work: Path, out: Path, theirs: bool) -> None:
    """The man in the cockpit: leather coat, fur collar, helmet, goggles and scarf. Trunk, head and arms only."""
    import sew as S

    h = Human(root)
    man = Man(h)
    names = man.rig.names
    d = pickle.loads((work / "british_mechanic.pkl").read_bytes())
    coat, dark = ("#2b221b", 0.5) if theirs else ("#4d311e", 0.5), "#1d1713" if theirs else "#3a2417"
    parts = [{**q, "m": "coat"} for q in d["parts"] if q["m"] == "coat" and not q.get("hat")]
    head = np.eye(len(names))[names.index("head")]
    neck = np.eye(len(names))[names.index("neck01")]
    f = h.faces
    body = d["body"]
    ok = (h.a["regions"][f] != 255).all(1) & (body[f][:, :, 1].min(1) > 1.47) & (np.abs(body[f][:, :, 0]).max(1) < 0.11)
    p, q, uv, qt, w = subdivide(body, f[ok], h.uvs.astype(float), h.face_uvs[ok], man.rig.w)
    im = np.asarray(Image.open(root / "textures/skin_middleage_caucasian_male_bare.jpg").convert("RGB")).astype(np.float32) / 255
    place = np.zeros((len(p), 2))
    place[q.ravel()] = uv[qt.ravel()]
    c = im[((1 - place[:, 1]) * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (place[:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)] * np.array([0.74, 0.66, 0.61])  # out in full sun all day
    t = tris(q.tolist())
    # the helmet: the head itself, eased off the ears, open round the face
    eye = 1.642
    opening = ((np.abs(p[:, 0]) / 0.064) ** 2.6 + (np.abs(p[:, 1] - 1.628) / 0.062) ** 2.6 < 1) & (p[:, 2] > 0.055)
    e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
    e = np.concatenate([e, e[:, ::-1]])
    n0 = np.bincount(e[:, 0], minlength=len(p)).clip(1)[:, None]
    ps = p.copy()
    ears = (np.abs(p[:, 0]) > 0.062) & (np.abs(p[:, 1] - 1.63) < 0.05)
    for _ in range(40):
        a = np.zeros_like(ps)
        np.add.at(a, e[:, 0], ps[e[:, 1]])
        a /= n0
        k = np.where(ears, 0.9, 0.0)[:, None]
        ps = ps * (1 - k) + a * k
    nn = normals(ps, t)
    hp = ps + nn * 0.0075
    cap = t[~opening[t].any(1) & (p[t][:, :, 1].min(1) > 1.53)]
    parts.append({"m": "helmet", "p": hp, "f": cap.tolist(), "w": np.tile(head, (len(p), 1))})
    parts.append({"m": "face", "p": p, "f": t[(opening | (p[:, 1] < 1.56))[t].any(1)].tolist(), "w": w, "c": c})
    # goggles, and their strap
    zf = np.max(p[(np.abs(np.abs(p[:, 0]) - 0.032) < 0.012) & (np.abs(p[:, 1] - eye) < 0.02), 2])
    for s in (-1, 1):
        yaw = turn([0, 1, 0], s * 17)
        for m, prof in (("metal", [(0.0215, 0.0), (0.0275, 0.001), (0.0285, 0.006), (0.0255, 0.0125), (0.0215, 0.0118)]), ("glass", [(0.0002, 0.0112), (0.014, 0.0108), (0.0222, 0.009)]), ("pad", [(0.02, -0.012), (0.031, -0.008), (0.031, 0.002), (0.024, 0.004)])):
            g = S.lathe(m, prof, 28)
            g["p"] = np.stack([g["p"][:, 0], g["p"][:, 2] * 0.86, g["p"][:, 1]], 1) @ yaw.T + [s * 0.0335, eye + 0.002, zf - 0.013]
            parts.append({**g, "w": np.tile(head, (len(g["p"]), 1))})
    a = np.linspace(0.42, 2 * np.pi - 0.42, 60)
    back = hp[(np.abs(p[:, 1] - eye) < 0.02)]
    hx, z0, z1 = np.abs(back[:, 0]).max() + 0.001, back[:, 2].min(), zf
    ring = np.stack([np.sin(a) * hx, eye + 0.012 * (1 - np.cos(a)) / 2, (z0 + z1) / 2 + np.cos(a) * ((z1 - z0) / 2 + 0.002)], 1)
    for dy in (-0.007, 0, 0.007):
        g = S.tube("pad", ring + [0, dy, 0], 0.0048, 6)
        parts.append({**g, "w": np.tile(head, (len(g["p"]), 1))})
    rng = np.random.default_rng(3)
    b = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    for r, y, k, m in ((0.075, 1.497, 0.019, "scarf"), (0.0735, 1.52, 0.016, "scarf"), (0.094, 1.482, 0.027, "fur")):
        line = np.stack([np.sin(b) * r, y - 0.022 * np.cos(b) + 0.004 * np.sin(3 * b + r * 90), np.cos(b) * r * 1.02 + 0.016], 1)
        g = S.tube(m, line, k, 14, True)
        if m == "fur":
            g["p"] = g["p"] + rng.normal(0, 0.0028, g["p"].shape)
        parts.append({**g, "w": np.tile(neck, (len(g["p"]), 1)) if m == "scarf" else np.tile(np.eye(len(names))[names.index("spine01")], (len(g["p"]), 1))})
    hnd = hands(root, body, h, man.rig.w, names)
    hn = normals(hnd["p"], tris(hnd["f"]))
    parts.append({"m": "glove", "p": hnd["p"] + hn * 0.003, "f": hnd["f"], "w": hnd["w"]})
    LOOK = {"coat": (*coat, 0, 0), "helmet": (dark, 0.4, 0, 0), "metal": ("#6f6a5c", 0.4, 1, 0), "glass": ("#26302f", 0.06, 0.2, 0), "pad": ("#2a1f17", 0.7, 0, 0), "scarf": ("#a59d8a", 0.85, 0, 0.5), "fur": ("#6d5236" if not theirs else "#4a3a2b", 1.0, 0, 1), "glove": ("#3a2718", 0.55, 0, 0)}
    P, T = [x["p"] for x in parts], [tris(x["f"]) for x in parts]
    tree = tree_of(P, T)
    full = []
    for x, p1, t1 in zip(parts, P, T):
        n1 = normals(p1, t1)
        o, _ = shade(p1, n1, tree, count=14)
        if x["m"] == "face":
            col, look = x["c"], np.tile([0.55, 0, 0.2], (len(p1), 1))
        else:
            hexa, r, me, we = LOOK[x["m"]]
            col, look = np.tile(rgb(hexa), (len(p1), 1)), np.tile([r, me, we], (len(p1), 1))
        full.append({"m": x["m"], "p": p1, "t": t1, "n": n1, "c": col, "l": np.concatenate([look, o[:, None]], 1), "w": x["w"]})
    name = "german_flyer" if theirs else "british_flyer"
    say = [pack(out / f"{name}_{lod}.bin", share(full, want, lod)) for lod, want in ((1, 15000), (2, 2200))]
    print(name, say)


ATLAS = {"face": (0, 0, 1024, 2048), "hair": (1024, 0, 1024, 1024), "eyes": (1024, 1024, 512, 512), "brow": (1536, 1024, 512, 256), "lash": (1536, 1280, 512, 256), "whisker": (1024, 1536, 256, 256)}


def face(root: Path, work: Path, out: Path, name: str) -> None:
    d = pickle.loads((work / f"head_{name}.pkl").read_bytes())
    look, tex = d["look"], root / "textures"
    tint = np.array(look["tint"], np.float32)
    sheet = np.zeros((2048, 2048, 4), np.uint8)
    pics = {"face": work / f"tex/face_{name}.jpg", "hair": tex / f"hair_{look['hair']}.png", "eyes": tex / f"eyes_{look['eyes']}.png", "brow": tex / f"eyebrows_{look['brow']}.png", "lash": tex / "eyelashes_eyelashes02.png"}
    for k, (x, y, w, hh) in ATLAS.items():
        if k == "whisker":
            sheet[y : y + hh, x : x + w] = [*(255 * (tint * 1.35) ** 0.95).clip(0, 255).astype(int), 255]
            continue
        im = np.asarray(Image.open(pics[k]).convert("RGBA").resize((w, hh), Image.LANCZOS)).astype(np.float32) / 255
        c, a = im[..., :3], im[..., 3:]
        if k in ("hair", "brow", "lash"):
            g = c.mean(-1, keepdims=True)
            m = (g * a).sum() / max(1e-6, a.sum())
            t = tint * {"hair": 1.0, "brow": 0.9, "lash": 0.35}[k]
            c = t ** (1 / 1.35) * (1 + (np.clip(g / m, 0.3, 1.5) - 1) * 0.8 * np.clip(a * 2 - 0.6, 0, 1))
        if k == "eyes":
            g = c.mean(-1, keepdims=True)
            c = (g + (c - g) * 0.62) * np.array([0.86, 0.85, 0.84])
        sheet[y : y + hh, x : x + w] = (np.concatenate([c.clip(0, 1), a if k != "face" else np.ones_like(a)], -1) * 255).astype(np.uint8)
    Image.fromarray(sheet).save(out / f"face_{name}.webp", quality=86, alpha_quality=90, method=6, exact=True)
    src = []
    f0 = next(q for q in d["parts"] if q["m"] == "face")
    solid = [q for q in d["parts"] if q["m"] in ("face", "eyes")]
    tree = tree_of([q["p"] for q in solid], [tris(q["f"]) for q in solid])
    for q in d["parts"]:
        p, t = q["p"], tris(q["f"])
        n = normals(p, t)
        k = q["m"]
        if k == "face":  # seams of the picture: one normal for one place
            _, inv = np.unique(np.round(p * 1e5).astype(int), axis=0, return_inverse=True)
            inv = inv.ravel()
            s = np.zeros((inv.max() + 1, 3))
            np.add.at(s, inv, n)
            n = s[inv] / (np.linalg.norm(s[inv], axis=1, keepdims=True) + 1e-12)
        o = shade(p, n, tree, 0.05, 20)[0] if k == "face" else np.full(len(p), 0.9)
        if k in ("hair", "brow", "lash", "whisker"):  # hairs take the light of the skin they grow from
            fn = normals(f0["p0"], tris(f0["f"]))
            i = cKDTree(f0["p0"]).query(p)[1]
            grow = fn[i]
            if k == "hair":  # the folds of the ear would darken what lies beside it
                grow = p - [0, 1.64, 0.04]
                grow /= np.linalg.norm(grow, axis=1, keepdims=True)
            n = grow * (0.75 if k != "hair" else 0.6) + n * np.sign((n * grow).sum(1, keepdims=True) + 1e-9) * (0.25 if k != "hair" else 0.4)
            n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        x, y, w, hh = ATLAS[k]
        uv = np.full((len(p), 2), 0.5) if k == "whisker" else np.clip(q["uv"], 0.001, 0.999)
        uv = np.stack([(x + uv[:, 0] * w) / 2048, (y + (1 - uv[:, 1]) * hh) / 2048], 1)
        r = {"face": 0.56, "eyes": 0.08, "hair": 0.6, "brow": 0.75, "lash": 0.8, "whisker": 0.65}[k]
        kind = {"face": 0.0, "eyes": 0.5}.get(k, 1.0)
        src.append({"m": k, "p": p, "t": t, "n": n, "uv": uv, "c": np.ones((len(p), 3)), "l": np.stack([np.full(len(p), r), np.zeros(len(p)), np.full(len(p), kind), o], 1), "w": q["w"]})
    say = [pack(out / f"head_{name}_0.bin", src)]
    # further off: a third of the corners, no lashes, and one moustache hair in four, thicker
    made = []
    for q in src:
        if q["m"] == "lash":
            continue
        if q["m"] == "whisker":
            k = len(q["p"]) // 8
            pick = np.arange(0, k, 5)
            v = (pick[:, None] * 8 + np.arange(8)).ravel()
            p = q["p"][v].reshape(-1, 4, 2, 3)
            mid = p.mean(2, keepdims=True)
            p = (mid + (p - mid) * 3.5).reshape(-1, 3)
            one = q["t"][: 6]
            made.append({**{a: q[a][v] for a in ("n", "uv", "c", "l", "w")}, "p": p, "t": (one[None] + np.arange(len(pick))[:, None, None] * 8).reshape(-1, 3)})
            continue
        p, t = (q["p"], q["t"]) if q["m"] not in ("face", "eyes") else thin(q["p"], q["t"], 5200 if q["m"] == "face" else 500)
        n, uv, c, look2, w = carry(q["p"], [q["n"], q["uv"], q["c"], q["l"], q["w"]], p) if len(p) != len(q["p"]) else [q[a] for a in ("n", "uv", "c", "l", "w")]
        if len(p) != len(q["p"]):  # the picture must not be averaged across its seams
            uv = q["uv"][cKDTree(q["p"]).query(p)[1]]
        made.append({"p": p, "t": t, "n": n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12), "uv": uv, "c": c, "l": look2, "w": w})
    say.append(pack(out / f"head_{name}_1.bin", made))
    print(name, say, round((out / f"face_{name}.webp").stat().st_size / 1e3), "kB picture")


def bones(root: Path, out: Path) -> None:
    from men import stand

    m = Man(Human(root))
    r = m.rig
    rs, ts = stand(m.h, r, m.v, **REST)
    j, e = r.joints(m.v), r.tails(m.v)
    J = np.einsum("bij,bj->bi", rs, j) + ts
    E = np.einsum("bij,bj->bi", rs, e) + ts
    d = {"source": "MakeHuman base mesh and targets, CC0, by way of ara3d-data 1.4.0", "names": r.names, "parent": r.parent, "at": J.round(5).tolist(), "end": E.round(5).tolist(), "head": HEAD.tolist(), "belt": BELT, "faces": list(LOOKS)}
    (out / "bones.json").write_text(json.dumps(d, separators=(",", ":")), encoding="utf-8")


def galon(work: Path, out: Path, name: str) -> None:
    """Stripes for the cuffs, thin enough to keep whole at every distance."""
    made = []
    for q in pickle.loads((work / f"{name}.pkl").read_bytes())["parts"]:
        p, t = q["p"], tris(q["f"])
        hexa, r, me, we = BLUE[q["m"]]
        made.append({"p": p, "t": t, "n": normals(p, t), "c": np.tile(rgb(hexa), (len(p), 1)), "l": np.tile([r, me, we, 1.0], (len(p), 1)), "w": q["w"]})
    print(name, pack(out / f"{name}.bin", made), "triangles", round((out / f"{name}.bin").stat().st_size / 1e3), "kB")


if __name__ == "__main__":
    root, work, out, what = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4]
    out.mkdir(parents=True, exist_ok=True)
    if what == "bones":
        bones(root, out)
    elif what.startswith("galon"):
        galon(work, out, what)
    elif what.endswith("flyer"):
        flyer(root, work, out, what.startswith("german"))
    elif what in LOOKS:
        face(root, work, out, what)
    else:
        uniform(root, work, out, what)
