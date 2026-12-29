"""The Flanders front, Ypres to the sea: cuts real map data down to the files in Prototype/game/flanders.

    python Tools/terrain/flanders.py fetch     download the sources (about 1 GB of requests, 0.5 GB kept)
    python Tools/terrain/flanders.py build     write places.js, lines.js, ground.js and houses.json

Data goes to ATL_FLANDERS (default: a folder "atl-flanders" beside the repo), never into git.
Needs numpy, scipy, shapely, rasterio, pillow, pyarrow and duckdb.

Sources
  Heights: Copernicus DEM GLO-30, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under
  COPERNICUS by the European Union and ESA; all rights reserved. It measures the tops of trees and roofs, so woods and towns are cut
  out here and filled from the open ground round them.
  Everything else: Overture Maps, release 2026-12-16.0, from OpenStreetMap contributors and others (ODbL 1.0).
The coast, rivers, roads and houses are today's. What was changed for 1917, and what was drawn by hand, is in docs/flanders.md.
"""

import base64
import concurrent.futures as cf
import heapq
import io
import itertools
import json
import math
import os
import re
import sys
import zlib
from collections import defaultdict
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
DATA = Path(os.environ.get("ATL_FLANDERS", REPO.parent / "atl-flanders"))
OUT = REPO / "Prototype" / "game" / "flanders"
ORIGIN, SIZE, CELL = (50.99, 2.83), 60000, 125  # the same numbers are in Prototype/game/region.js
KN, KE = 111230.0, 111320 * math.cos(math.radians(ORIGIN[0]))
BOX = (2.36, 50.70, 3.30, 51.40)  # west, south, east, north
TILES = [(lat, lon) for lat in (50, 51) for lon in (1, 2, 3)]  # of the heights, one a degree
RELEASE = "release/2026-12-16.0/theme="
BUCKET = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
THEMES = {
    "base/type=water": "id,geometry,names,subtype,class",
    "base/type=land": "id,geometry,names,subtype,class",
    "base/type=land_use": "id,geometry,names,subtype,class",
    "transportation/type=segment": "id,geometry,names,subtype,class",
    "divisions/type=division": "id,geometry,names,subtype,class",
    "buildings/type=building": "geometry,height,subtype,class,names",
}


TURN = 0.0  # degrees: how far the map is turned, for a front that runs from west to east (verdun.py). A bearing on the map plus this is the true one


def place(lat, lon):
    n, e = (lat - ORIGIN[0]) * KN, (lon - ORIGIN[1]) * KE
    if not TURN:
        return n, e
    c, s = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))
    return n * c + e * s, e * c - n * s


def metres(c):
    """Points of longitude and latitude as metres east and north on the map."""
    n, e = place(c[:, 1], c[:, 0])
    return np.column_stack([e, n])


# ---------- download ----------
def fetch():
    import pyarrow as pa
    import pyarrow.compute as pc
    import pyarrow.parquet as pq
    import urllib3

    opts = {"maxsize": 48, "retries": urllib3.Retry(6, backoff_factor=0.4, status_forcelist=[500, 502, 503])}
    if ca := os.environ.get("REQUESTS_CA_BUNDLE") or os.environ.get("SSL_CERT_FILE"):
        opts["ca_certs"] = ca
    proxy = os.environ.get("HTTPS_PROXY")
    web = urllib3.ProxyManager(proxy, **opts) if proxy else urllib3.PoolManager(**opts)
    DATA.mkdir(parents=True, exist_ok=True)

    class Remote(io.RawIOBase):
        """A file on the server, read in pieces."""

        def __init__(self, key, size):
            self.key, self.n, self.p = key, size, 0

        def readable(self):
            return True

        def seekable(self):
            return True

        def seek(self, o, whence=0):
            self.p = o + (0, self.p, self.n)[whence]
            return self.p

        def tell(self):
            return self.p

        def size(self):
            return self.n

        def read(self, c=-1):
            c = self.n - self.p if c is None or c < 0 else min(c, self.n - self.p)
            if c <= 0:
                return b""
            r = web.request("GET", BUCKET + self.key, headers={"Range": f"bytes={self.p}-{self.p + c - 1}"})
            if r.status != 206:
                raise OSError(f"{self.key}: {r.status}")
            self.p += c
            return r.data

    west, south, east, north = BOX
    for theme, cols in THEMES.items():
        dest = DATA / (theme.split("=")[1] + ".parquet")
        if dest.exists():
            continue
        listing = web.request("GET", f"{BUCKET}?list-type=2&prefix={RELEASE}{theme}").data.decode()
        files = [(k, int(n)) for k, n in re.findall(r"<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>", listing) if int(n) > 1000]

        def foot(f):
            m = pq.ParquetFile(Remote(*f)).metadata
            ix = {m.row_group(0).column(c).path_in_schema: c for c in range(m.num_columns)}
            keep = []
            for i in range(m.num_row_groups):
                s = {k: m.row_group(i).column(ix["bbox." + k]).statistics for k in ("xmin", "xmax", "ymin", "ymax")}
                if s["xmin"].min <= east and s["xmax"].max >= west and s["ymin"].min <= north and s["ymax"].max >= south:
                    keep.append((f, m, i))
            return keep

        def rows(job, cols=cols):
            f, m, i = job
            t = pq.ParquetFile(Remote(*f), metadata=m, pre_buffer=True).read_row_group(i, columns=cols.split(",") + ["bbox"])
            b = t.column("bbox").combine_chunks()

            def at(side, b=b):
                return pc.struct_field(b, side)

            ns = pc.and_(pc.less_equal(at("ymin"), north), pc.greater_equal(at("ymax"), south))
            return t.filter(pc.and_(ns, pc.and_(pc.less_equal(at("xmin"), east), pc.greater_equal(at("xmax"), west))))

        with cf.ThreadPoolExecutor(32) as pool:
            jobs = [j for hits in pool.map(foot, files) for j in hits]
        with cf.ThreadPoolExecutor(10) as pool:
            table = pa.concat_tables(list(pool.map(rows, jobs)), promote_options="default")
        pq.write_table(table, dest)
        print(dest.name, table.num_rows, flush=True)
    for lat, lon in TILES:
        name = f"Copernicus_DSM_COG_10_N{lat}_00_E{lon:03d}_00_DEM"
        dest = DATA / f"{name}.tif"
        if not dest.exists():
            dest.write_bytes(web.request("GET", f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif").data)
            print(dest.name, flush=True)
    return 0


# ---------- places ----------
# Names an English or German airman of 1917 would have read on his map. The rest keep the name they have today
OLD = dict(
    line.split("=")
    for line in """Ieper=Ypres|Nieuwpoort=Nieuport|Nieuwpoort-Bad=Nieuport-Bains|Oostende=Ostend|Brugge=Bruges|Diksmuide=Dixmude|Veurne=Furnes|Poperinge=Poperinghe
Roeselare=Roulers|Menen=Menin|Wervik=Wervicq|Passendale=Passchendaele|Poelkapelle=Poelcappelle|Langemark=Langemarck|Boezinge=Boesinghe|Zonnebeke=Zonnebeke
Geluveld=Gheluvelt|Geluwe=Gheluwe|Beselare=Becelaere|Wijtschate=Wytschaete|Mesen=Messines|Zillebeke=Zillebeke|Elverdinge=Elverdinghe|Vlamertinge=Vlamertinghe
Bikschote=Bixschoote|Merkem=Merckem|Houthulst=Houthulst|Klerken=Clercken|Staden=Staden|Westrozebeke=Westroosebeke|Torhout=Thourout|Kortemark=Cortemarck
Lichtervelde=Lichtervelde|Gistel=Ghistelles|Koksijde=Coxyde|Oostduinkerke=Oostdunkerke|De Panne=La Panne|Pervijze=Pervyse|Ramskapelle=Ramscappelle|Middelkerke=Middelkerke
Lombardsijde=Lombartzyde|Sint-Joris=Saint-Georges|Mannekensvere=Mannekensvere|Keiem=Keyem|Leke=Leke|Esen=Eessen|Bissegem=Bisseghem|Wevelgem=Wevelghem|Izegem=Iseghem
Ingelmunster=Ingelmunster|Ledegem=Ledeghem|Dadizele=Dadizeele|Moorslede=Moorslede|Sint-Jan=Saint-Jean|Dikkebus=Dickebusch|Kemmel=Kemmel|Reningelst=Reninghelst
Loker=Locre|Dranouter=Dranoutre|Westouter=Westoutre|Nieuwkerke=Neuve-Église|Waasten=Warneton|Hollebeke=Hollebeke|Houthem=Houthem|Zandvoorde=Zandvoorde|Varsenare=Varssenaere
Jabbeke=Jabbeke|Aartrijke=Aertrycke|Zuidschote=Zuydschoote|Noordschote=Noordschoote|Reninge=Reninghe|Woesten=Woesten|Proven=Proven|Oostvleteren=Oostvleteren
Roesbrugge-Haringe=Rousbrugge|Dunkerque=Dunkirk|Alveringem=Alveringhem|Voormezele=Voormezeele|Adinkerke=Adinkerke|Abele=Abeele|Droogland=Droglandt|Houtem=Houthem-lez-Furnes
Koekelare=Couckelaere|Vladslo=Vladsloo|Lauwe=Lauwe|Marke=Marcke|Gullegem=Gulleghem|Oudenburg=Oudenbourg|Slijpe=Slype|Zevekote=Zevecote|Eernegem=Eerneghem|Gits=Gits
Hooglede=Hooglede|Rumbeke=Rumbeke|Werken=Werken|Handzame=Handzaeme|Beerst=Beerst|Schore=Schoore|Woumen=Woumen|Sint-Pieters-Kapelle=Saint-Pierre-Cappelle""".replace("\n", "|").split("|")
)
# How big each was in 1917, by guess, on the scale of places.js at Arras: 1 a village, 1.5 a small town, 5 a city. The rest are 0.7
BIG = {
    "Bruges": 5, "Ostend": 4, "Ypres": 3.2, "Roulers": 3, "Menin": 2.4, "Poperinghe": 2.2, "Bailleul": 2.2, "Iseghem": 2, "Dixmude": 1.7, "Nieuport": 1.7, "Furnes": 1.8,
    "Thourout": 1.8, "Hazebrouck": 2.4, "Wervicq": 1.8, "Halluin": 2, "Bergues": 1.7, "Cassel": 1.5, "Comines": 1.8, "Tourcoing": 4, "Hondschoote": 1.4, "Ingelmunster": 1.5,
    "Ghistelles": 1.3, "Lichtervelde": 1.2, "Warneton": 1.2, "Langemarck": 1.2, "Messines": 1, "Wytschaete": 1, "Staden": 1.2, "Cortemarck": 1.2, "La Panne": 1.3, "Middelkerke": 1.2,
    "Moorslede": 1.2, "Hooglede": 1.2, "Houthulst": 1, "Wevelghem": 1.3, "Heule": 1.2, "Bisseghem": 1.1, "Roncq": 1.5, "Linselles": 1.2, "Neuville-en-Ferrain": 1.2, "Steenvoorde": 1.2,
    "Wormhout": 1.2, "Marcke": 1.1, "Rumbeke": 1.1, "Lauwe": 1.1, "Nieuport-Bains": 1, "Coxyde": 1, "Oostdunkerke": 1, "Westende": 1, "Passchendaele": 1, "Poelcappelle": 1, "Zonnebeke": 1,
    "Gheluvelt": 1, "Becelaere": 1, "Boesinghe": 1, "Vlamertinghe": 1, "Elverdinghe": 1, "Kemmel": 0.9, "Bixschoote": 0.8, "Pervyse": 0.9, "Ramscappelle": 0.8, "Couckelaere": 1.1, "Jabbeke": 0.9,
    "Oudenbourg": 1.1, "Ardooie": 1.3, "Gheluwe": 1.2, "Dadizeele": 1, "Ledeghem": 1.1, "Merckem": 0.9, "Clercken": 0.9, "Neuve-Église": 1, "Watou": 1, "Bray-Dunes": 1, "Adinkerke": 1,
}  # fmt: skip
SKIP = {"Comines-Warneton - Komen-Waasten", "Bredene-Bad", "Emelgem", "Herseaux - Herzeeuw", "Sint-Jozef / De Geite", "Madonna", "Hallebast", "Vosseslag", "Koksijde-Bad", "Bissezeele",
        "Assebroek", "Sint-Kruis", "Sint-Pieters", "Sint-Michiels", "Tourcoing"}  # fmt: skip
EXTRA = ["Abele", "Droogland", "Nieuwpoort-Bad"]  # hamlets that matter here
MORE = [["Messines", 50.7652, 2.8975, 1]]  # in the list of parts of Comines-Warneton under its two names; its church square is well known
MADE_BY = "flanders.py"
APART = False  # rivers that never meet on the map: look for a way within the piece of the network that lies nearest to both ends
# Known heights to compare with: latitude, longitude, metres
HILLS = {"CASSEL": (50.8005, 2.488, 176), "KEMMEL": (50.7797, 2.8127, 156), "PASSCHENDAELE": (50.9003, 3.0208, 50), "HILL60": (50.8239, 2.9292, 60), "DIXMUDE": (51.0333, 2.865, 5)}


def places(db):
    import shapely

    rows = db.execute(f"select names.primary, class, geometry from '{DATA}/division.parquet' where subtype='locality' and class in ('village','town','city','hamlet')").fetchall()
    out, seen = [], set()
    for name, kind, geom in rows:
        p = shapely.from_wkb(bytes(geom))
        n, e = place(p.y, p.x)
        if abs(n) > SIZE / 2 - 300 or abs(e) > SIZE / 2 - 300 or name in SKIP or (kind == "hamlet" and name not in EXTRA):
            continue
        if name == "Comines" and any(o[0] == "Comines" for o in out):
            continue
        t = OLD.get(name, name)
        if t in seen:
            t = f"{t} ({'east' if e > 0 else 'west'})"
        seen.add(t)
        out.append([t, round(p.y, 4), round(p.x, 4), BIG.get(t, 0.7)])
    out += [list(m) for m in MORE if not any(o[0] == m[0] for o in out)]
    return sorted(out, key=lambda o: -o[3])


# ---------- routes over the real network ----------
class Net:
    def __init__(self):
        self.near, self.edges, self.pts = {}, defaultdict(list), None

    def add(self, line, cost):
        ids = [(round(n * 4), round(e * 4)) for n, e in line]
        for a, b in itertools.pairwise(ids):
            if a != b:
                d = math.hypot(a[0] - b[0], a[1] - b[1]) / 4 * cost
                self.edges[a].append((b, d))
                self.edges[b].append((a, d))

    def bridge(self, gap):
        """Joins what runs side by side less than gap metres apart, such as a river and its canal, at a price that makes a crossing rare."""
        from scipy.spatial import cKDTree

        ids = list(self.edges)
        for i, j in cKDTree(np.array(ids) / 4).query_pairs(gap):
            a, b = ids[i], ids[j]
            d = math.dist(a, b) / 4 * 5 + 200
            self.edges[a].append((b, d))
            self.edges[b].append((a, d))

    def route(self, a, b):
        from scipy.spatial import cKDTree

        if self.pts is None:  # only what hangs together: an island of road leads nowhere
            left, main, self.groups = set(self.edges), [], []
            while left if APART else len(left) > len(main):
                group, queue = [], [left.pop()]
                while queue:
                    group.append(u := queue.pop())
                    for v, _ in self.edges[u]:
                        if v in left:
                            left.remove(v)
                            queue.append(v)
                main = max(main, group, key=len)
                if APART and len(group) > 40:
                    self.groups.append((group, cKDTree(np.array(group) / 4)))
            self.pts = main
            self.tree = cKDTree(np.array(self.pts) / 4)
        pts, tree = min(self.groups, key=lambda g: g[1].query(a)[0] + g[1].query(b)[0]) if self.groups else (self.pts, self.tree)
        s, t = (pts[tree.query(p)[1]] for p in (a, b))
        best, prev, heap = {s: 0}, {}, [(0, 0, s)]
        while heap:
            _, d, u = heapq.heappop(heap)
            if u == t:
                break
            if d > best[u]:
                continue
            for v, w in self.edges[u]:
                if (q := d + w) < best.get(v, 1e18):
                    best[v], prev[v] = q, u
                    heapq.heappush(heap, (q + math.hypot(v[0] - t[0], v[1] - t[1]) / 4, q, v))
        if t not in best:
            return None
        path = [t]
        while path[-1] != s:
            path.append(prev[path[-1]])
        return [(n / 4, e / 4) for n, e in path[::-1]]


ROADS = """Ypres,Gheluvelt,Menin|Ypres,Vlamertinghe,Poperinghe,Abeele,Steenvoorde,Cassel|Ypres,Zonnebeke,Moorslede,Roulers|Ypres,Poelcappelle,Westroosebeke,Roulers|Ypres,Boesinghe,Merckem,Woumen,Dixmude
Ypres,Elverdinghe,Woesten,Oostvleteren,Furnes|Ypres,Wytschaete,Messines,Ploegsteert|Ypres,Kemmel,Neuve-Église,Bailleul|Ypres,Voormezeele,Warneton|Dixmude,Pervyse,Furnes|Dixmude,Eessen,Handzaeme,Cortemarck,Thourout
Dixmude,Beerst,Keyem,Leke,Ostend|Nieuport,Furnes|Nieuport,Lombartzyde,Westende,Middelkerke,Ostend|Furnes,Adinkerke,Ghyvelde|Furnes,Hondschoote,Bergues|Ostend,Ghistelles,Thourout,Lichtervelde,Roulers,Menin
Thourout,Bruges|Bruges,Jabbeke,Oudenbourg,Ostend|Menin,Wervicq,Comines,Warneton|Menin,Wevelghem,Bisseghem|Roulers,Iseghem|Poperinghe,Proven,Rousbrugge,Hondschoote
Poperinghe,Reninghelst,Locre,Bailleul|Bailleul,Méteren,Flêtre,Cassel|Dixmude,Clercken,Houthulst,Staden,Roulers|Staden,Hooglede,Gits|Langemarck,Bixschoote|Gheluvelt,Becelaere,Dadizeele,Ledeghem
Langemarck,Poelcappelle|Ypres,Langemarck,Houthulst|Zonnebeke,Passchendaele,Westroosebeke,Staden|Furnes,Coxyde,Oostdunkerke,Nieuport|Bergues,Wormhout,Cassel|Proven,Watou,Abeele|Nieuport,Ramscappelle,Pervyse"""  # fmt: skip
RAILS = """Poperinghe,Ypres|Ypres,Comines,Wervicq,Menin,Wevelghem,Bisseghem|Ypres,Zonnebeke,Roulers|Ypres,Boesinghe,Langemarck,Staden,Cortemarck,Thourout|Adinkerke,Furnes,Dixmude,Cortemarck,Lichtervelde
Dixmude,Pervyse,Ramscappelle,Nieuport|Ostend,Ghistelles,Thourout|Bruges,Thourout,Lichtervelde,Roulers,Iseghem|Ostend,Bruges|Roulers,Ledeghem,Menin"""
# name, width in metres, points it goes through
RIVERS = [
    ("Yser", 18, [(50.9145, 2.612), (50.944, 2.72), (50.968, 2.80), (51.0, 2.845), (51.033, 2.857), (51.07, 2.852), (51.106, 2.83), (51.133, 2.757), (51.152, 2.726)]),
    ("Yser Canal", 16, [(50.8565, 2.878), (50.895, 2.859), (50.918, 2.845), (50.966, 2.812), (50.9615, 2.794)]),
    ("Nieuport Canal", 28, [(51.137, 2.765), (51.158, 2.85), (51.205, 3.01)]),
    ("Bruges Canal", 36, [(51.222, 2.945), (51.205, 3.01), (51.213, 3.12), (51.215, 3.21)]),
    ("Furnes Canal", 16, [(51.133, 2.752), (51.073, 2.664), (51.06, 2.50), (51.04, 2.41)]),
    ("Lys", 26, [(50.722, 2.93), (50.752, 2.955), (50.77, 3.02), (50.782, 3.115), (50.815, 3.235)]),
    ("Comines Canal", 9, [(50.843, 2.892), (50.80, 2.92), (50.768, 2.995)]),
    ("Loo Canal", 14, [(51.0705, 2.6687), (50.9577, 2.7362)]),
    ("Handzaeme Canal", 7, [(51.035, 2.868), (51.028, 2.96)]),
    ("Basse Colme", 14, [(50.968, 2.437), (50.985, 2.575), (51.071, 2.66)]),
]
MOTOR = {"motorway": None, "trunk": 2.5, "primary": 1, "secondary": 1, "tertiary": 1.12, "unclassified": 1.5, "residential": 1.6, "living_street": 1.8, "unknown": 2.5, "pedestrian": 2}


def nets(db):
    import shapely

    road, rail, water, own = Net(), Net(), Net(), {}
    iron = []  # points on real rails
    for kind, cls, name, g in db.execute(f"select subtype, class, names.primary, geometry from '{DATA}/segment.parquet' where subtype in ('road','rail')").fetchall():
        p = [place(y, x) for x, y in shapely.get_coordinates(shapely.from_wkb(bytes(g)))]
        if kind == "road" and MOTOR.get(cls):
            road.add(p, MOTOR[cls])
        if kind == "rail" and cls in ("standard_gauge", "unknown"):
            rail.add(p, 1)
            iron += p
        elif kind == "road" and cls in ("cycleway", "path", "track"):  # closed railways are cycle paths now
            rail.add(p, 1.25 if name and re.search("frontzate|vrijbos|stroroute|groene 62|spoorweg|guldensporen", name, re.IGNORECASE) else 2.2)
        elif kind == "road" and MOTOR.get(cls):
            rail.add(p, 3.2)
    for g, cls, name in db.execute(f"select geometry, class, names.primary from '{DATA}/water.parquet' where subtype in ('river','canal','stream')").fetchall():
        s = shapely.from_wkb(bytes(g))
        for part in getattr(s, "geoms", [s]):
            if part.geom_type == "LineString":
                p = [place(y, x) for x, y in part.coords]
                water.add(p, 1 if cls in ("river", "canal") else 4)
                if APART and name:  # each by its own name, so that no point falls on a ditch beside it
                    for n, _, _ in RIVERS:
                        if n in name:
                            own.setdefault(n, Net()).add(p, 1)
    for n in own.values():
        n.bridge(160)
    water.own, rail.iron = own, np.array(iron)
    return road, rail, water


def thin(p, tol=6):
    import shapely

    return [[round(n), round(e)] for n, e in shapely.LineString(p).simplify(tol).coords]


def whole(net, points):
    out = []
    for a, b in itertools.pairwise(points):
        leg = net.route(a, b)
        if leg is None:
            print("  no way between", a, b)
            leg = [a, b]
        out += leg if not out else leg[1:]
    clean = [out[0]]
    for q in out[1:]:  # no spur into a junction and back out of it
        if len(clean) > 1 and math.dist(q, clean[-2]) < 1:
            clean.pop()
        elif math.dist(q, clean[-1]) > 0.4:
            clean.append(q)
    return clean


# ---------- heights ----------
def heights(db, towns):
    """Bare ground every CELL metres. North edge first, west to east."""
    import rasterio
    import shapely
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from scipy import ndimage as nd

    step, margin = 25, 3000
    m = int((SIZE + 2 * margin) / step) + 1
    N = SIZE / 2 + margin - np.arange(m) * step
    E = -SIZE / 2 - margin + np.arange(m) * step
    lat, lon = ORIGIN[0] + N / KN, ORIGIN[1] + E / KE
    z = np.full((m, m), np.nan, "f4")
    for f in sorted(DATA.glob("Copernicus*.tif")):
        with rasterio.open(f) as t:
            if TURN:  # rows and columns of the map are not those of the survey
                e, n = np.meshgrid(E, N)
                c, s = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))
                gy = (ORIGIN[0] + (n * c - e * s) / KN - t.transform.f) / t.transform.e - 0.5
                gx = (ORIGIN[1] + (n * s + e * c) / KE - t.transform.c) / t.transform.a - 0.5
                here = (gy > -1) & (gy < t.height) & (gx > -1) & (gx < t.width)
                if here.any():
                    z[here] = nd.map_coordinates(t.read(1), [np.clip(gy[here], 0, t.height - 1), np.clip(gx[here], 0, t.width - 1)], order=1)
                continue
            r = [(lat - t.transform.f) / t.transform.e - 0.5, (lon - t.transform.c) / t.transform.a - 0.5]
            iy, ix = np.where((r[0] > -1) & (r[0] < t.height))[0], np.where((r[1] > -1) & (r[1] < t.width))[0]
            if not len(iy) or not len(ix):
                continue
            a = t.read(1)
            gy, gx = np.meshgrid(np.clip(r[0][iy], 0, t.height - 1), np.clip(r[1][ix], 0, t.width - 1), indexing="ij")
            z[np.ix_(iy, ix)] = nd.map_coordinates(a, [gy, gx], order=1)
    grid = from_origin(E[0] - step / 2, N[0] + step / 2, step, step)

    def burn(sql, grow=0):
        g = shapely.from_wkb([bytes(r[0]) for r in db.execute(sql).fetchall()])
        g = g[np.isin(shapely.get_type_id(g), (3, 6))]
        if not len(g):
            return np.zeros((m, m), bool)
        g = shapely.transform(g, metres)
        a = rasterize(g, (m, m), transform=grid, all_touched=True).astype(bool)
        return nd.binary_dilation(a, iterations=grow) if grow else a

    woods = burn(f"select geometry from '{DATA}/land.parquet' where subtype='forest'")
    built = burn(f"select geometry from '{DATA}/building.parquet'")
    sea = burn(f"select geometry from '{DATA}/water.parquet' where subtype='ocean'")
    edge = nd.binary_dilation(woods | built)
    bad = edge | np.isnan(z)
    rough = z - 10.0 * nd.gaussian_filter(woods.astype("f4"), 1) - 5.0 * nd.gaussian_filter(built.astype("f4"), 1)  # a guess at the ground under trees and roofs, for hills with nothing open on them
    print(f"  cut out: woods {woods.mean():.0%}, buildings {built.mean():.0%}, sea {sea.mean():.0%}")
    # low ground in each 125 m square and its neighbours, from open points only; where little is open, from wider round
    a, k = int(margin / step), CELL // step
    open_z = np.where(bad | sea, np.nan, z)[: m // k * k, : m // k * k]
    b = open_z.reshape(m // k, k, m // k, k).transpose(0, 2, 1, 3).reshape(m // k, m // k, k * k)
    n_open = (~np.isnan(b)).sum(2)
    b = np.sort(b, axis=2)  # holes go last
    low = np.take_along_axis(b, np.maximum(0, (n_open * 0.3).astype(int))[..., None], 2)[..., 0]
    high = np.take_along_axis(b, np.maximum(0, (n_open * 0.9).astype(int) - 1)[..., None], 2)[..., 0]
    low = low + 0.45 * np.maximum(0, high - low - 5)  # a hilltop is not its own lower slope
    under = np.where(sea, np.nan, rough)[: m // k * k, : m // k * k].reshape(m // k, k, m // k, k).transpose(0, 2, 1, 3).reshape(m // k, m // k, k * k)
    under = np.nanpercentile(np.where(np.isnan(under).all(2)[..., None], 0, under), 30, axis=2)
    low = np.where(n_open >= 5, low, under)
    flat = nd.median_filter(low, 3)
    low = np.where(flat < 70, flat, low)
    w = np.where(n_open >= 5, np.minimum(n_open, 12), 2).astype("f4")
    out, have = np.zeros_like(low), np.zeros(low.shape, "f4")
    for sigma in (0.5, 1.2):
        ws = nd.gaussian_filter(w, sigma)
        part = nd.gaussian_filter(low * w, sigma) / np.maximum(ws, 1e-6)
        share = np.clip(ws / 5, 0, 1) if sigma < 1 else np.ones_like(ws)
        out, have = out + part * share * (1 - have), have + share * (1 - have)
    # squares are centred two steps past their corner; put the values back on the corners
    out = nd.shift(out, (k - 1) / 2 / k, order=1, mode="nearest")
    i = a // k
    n = SIZE // CELL + 1
    corner = sea[a : a + SIZE // step + 1 : k, a : a + SIZE // step + 1 : k]
    return np.where(corner, 0, np.maximum(out[i : i + n, i : i + n], 0.7)), sea, N, E


# ---------- houses ----------
CAP = [(0.75, 170), (0.95, 230), (1.15, 330), (1.35, 480), (1.6, 700), (1.9, 1050), (2.3, 1500), (2.7, 1900), (3.3, 3000), (4.2, 3800), (9, 5200)]  # houses kept, by size of place


def houses(db, towns):
    import shapely
    from scipy.spatial import cKDTree

    rows = db.execute(f"select geometry, height, subtype, class from '{DATA}/building.parquet'").fetchall()
    shape = shapely.from_wkb([bytes(r[0]) for r in rows])
    shape = shapely.transform(shape, metres)
    area, mid = shapely.area(shape), shapely.get_coordinates(shapely.centroid(shape))
    church = np.array([r[2] == "religious" or r[3] in ("church", "cathedral", "chapel") for r in rows])
    use = np.where((area > 28) & (area < 420) & ~church)[0]
    tree, holy = cKDTree(mid[use]), np.where(church & (area > 150))[0]
    streets = [(shapely.transform(shapely.from_wkb(bytes(g)), metres))
               for (g,) in db.execute(f"select geometry from '{DATA}/segment.parquet' where class in ('primary','secondary','tertiary','residential','living_street','unclassified','pedestrian')").fetchall()]  # fmt: skip
    index = shapely.STRtree(streets)
    out, total, taken = {}, 0, set()

    def rect(s):
        q = shapely.get_coordinates(shapely.minimum_rotated_rectangle(s))[:4]
        a, b = q[1] - q[0], q[2] - q[1]
        la, lb = np.hypot(*a), np.hypot(*b)
        v = a if la >= lb else b
        return max(la, lb), min(la, lb), math.atan2(v[1], v[0]) % math.pi, q.mean(0)

    for name, lat, lon, size in towns:
        n0, e0 = place(lat, lon)
        reach = 130 + size * 170
        near = [i for i in holy if math.hypot(mid[i][0] - e0, mid[i][1] - n0) < max(330, reach * 0.5)]
        c = None
        if near:  # the biggest church by the middle of the place
            i = max(near, key=lambda i: area[i] / (150 + math.hypot(mid[i][0] - e0, mid[i][1] - n0)))
            L, _, turn, q = rect(shape[i])
            c = [round(float(q[1] - n0), 1), round(float(q[0] - e0), 1), round(turn, 3), round(min(130, L), 1)]
        # old houses stand round the church, so count from there
        cn, ce = (n0 + c[0], e0 + c[1]) if c else (n0, e0)
        cap = next(v for s, v in CAP if size <= s)
        got = tree.query_ball_point([ce, cn], reach * 1.45)
        got = sorted((use[j] for j in got if use[j] not in taken), key=lambda i: math.hypot(mid[i][0] - ce, mid[i][1] - cn))[:cap]
        rec, far = [], 0
        for i in got:
            L, D, turn, q = rect(shape[i])
            if D < 3.5 or L > 45:
                continue
            taken.add(i)
            u = (math.sin(i * 12.9898) * 43758.5453) % 1
            tall = (9 + 3.5 * u) if size > 3 else (6 + 3 * u) if size > 1.4 else (3.4 + 2 * u)  # heights today are of rebuilt houses; these are guesses for 1917
            rec.append([round((q[1] - n0) * 10), round((q[0] - e0) * 10), round(L * 10), round(D * 10), round(turn * 1000), round(tall * 10)])
            far = max(far, math.hypot(q[0] - ce, q[1] - cn))
        if len(rec) < 14:
            continue
        rec = [r for r in rec if max(abs(r[0]), abs(r[1])) < 32700]
        spot = shapely.Point(ce, cn).buffer(min(far + 30, reach * 1.45))
        lanes = []
        for j in index.query(spot, predicate="intersects"):
            part = streets[j].intersection(spot)
            for g in getattr(part, "geoms", [part]):
                if g.geom_type == "LineString" and g.length > 25:
                    lanes.append([[round(y - n0), round(x - e0)] for x, y in g.simplify(4).coords])
        out[name] = dict(h=base64.b64encode(np.array(rec, "<i2").tobytes()).decode(), s=lanes, **({"c": c} if c else {}))
        total += len(rec)
    print(f"  {total} houses in {len(out)} places, {sum('c' in v for v in out.values())} with a church")
    return out


def coast(sea, N, E):
    """The shore as one distance north for each 250 m east: this coast never turns back on itself."""
    step, out = 250, []
    for e in np.arange(-SIZE / 2 - 2500, SIZE / 2 + 2501, step):
        col = sea[:, round((e - E[0]) / 25)]
        land = np.where(~col)[0]
        out.append(round(float(N[land[0]]) + 12.5))
    a = np.array(out, float)  # harbour walls and basins built since stand out as spikes
    base = np.array([np.median(a[max(0, i - 6) : i + 7]) for i in range(len(a))])
    a = np.where(np.abs(a - base) > 160, base, a)
    a = np.convolve(np.pad(a, 1, mode="edge"), [0.25, 0.5, 0.25], "valid")
    return {"from_": -SIZE / 2 - 2500, "step": step, "n": [round(v) for v in a]}


def build():
    import duckdb

    db = duckdb.connect()
    OUT.mkdir(parents=True, exist_ok=True)
    towns = places(db)
    at = {t[0]: place(t[1], t[2]) for t in towns}
    print(len(towns), "places")
    head = f"// Written by Tools/terrain/{MADE_BY} from Overture Maps (OpenStreetMap contributors, ODbL 1.0). Don't edit by hand.\n"
    text = head + "// [name of 1917, latitude, longitude, size]. Sizes are guesses.\nexport const PLACES = [\n" + "".join("  " + json.dumps(t, ensure_ascii=False) + ",\n" for t in towns) + "];\n"
    parts = sys.argv[2:] or ["lines", "ground", "houses"]
    (OUT / "places.js").write_text(text, encoding="utf-8")
    if "lines" in parts:
        road, rail, water = nets(db)

        def named(net, spec):
            out = []
            for way in spec.replace("\n", "|").split("|"):
                miss = [t for t in way.split(",") if t not in at]
                if miss:
                    print("  no such place:", miss)
                stops = [at[t] for t in way.split(",") if t in at]
                if APART and hasattr(net, "iron"):  # a station lies on the rails, not in the middle of its village
                    near = [net.iron[np.argmin(np.hypot(*(net.iron - p).T))] for p in stops]
                    stops = [tuple(q) if math.dist(p, q) < 2200 else p for p, q in zip(stops, near)]
                out.append(thin(whole(net, stops)))
            return out

        data = {
            "rivers": [{"name": n, "w": w, "p": thin(whole(water.own.get(n, water), [place(*q) for q in p]), 4)} for n, w, p in RIVERS],
            "roads": named(road, ROADS),
            "rails": named(rail, RAILS),
        }
        js = head + "".join(f"export const {k.upper()} = {json.dumps(v, separators=(',', ':'), ensure_ascii=False)};\n" for k, v in data.items())
        (OUT / "lines.js").write_text(js, encoding="utf-8")
    if "ground" in parts:
        ground, sea, N, E = heights(db, towns)
        line = coast(sea, N, E) if sea.any() else None
        # heights in steps of 0.2 m; each is stored as the change from the one before it, two bytes where one will not do
        q = np.round(ground / 0.2).astype(int)
        d = np.diff(np.concatenate([np.zeros((q.shape[0], 1), int), q], axis=1), axis=1).ravel()
        raw = bytearray()
        for v in d:
            if -127 <= v <= 127:
                raw.append(v & 255)
            else:
                raw += bytes([128, (v + 32768) >> 8, (v + 32768) & 255])
        shore = f'export const COAST = {json.dumps([line["from_"], line["step"], line["n"]], separators=(",", ":"))};\n' if line else ""
        note = f"// Heights every 125 m, in steps of 0.2 m, from Copernicus DEM GLO-30 (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018,\n// provided under COPERNICUS by the European Union and ESA; all rights reserved. Woods and buildings cut out by Tools/terrain/{MADE_BY}.\n"
        (OUT / "ground.js").write_text(note + f'{shore}export const GROUND = "{base64.b64encode(bytes(raw)).decode()}";\n', encoding="utf-8")
        np.save(DATA / "ground125.npy", ground)
        for t, true in HILLS.items():
            n, e = place(*true[:2])
            r, c = round((SIZE / 2 - n) / CELL), round((e + SIZE / 2) / CELL)
            print(f"  {t}: {ground[max(0, r - 1) : r + 2, max(0, c - 1) : c + 2].max():.0f} m, about {true[2]} on the map")
    if "houses" in parts:
        (OUT / "houses.json").write_text(json.dumps({"places": houses(db, towns)}, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    for f in sorted(OUT.iterdir()):
        print(f"  {f.name} {f.stat().st_size / 1e6:.2f} MB, {len(zlib.compress(f.read_bytes())) / 1e6:.2f} zipped")
    return 0


def moat():
    """The water below the ramparts of Ypres, as it is today."""
    import duckdb
    import numpy as np
    import shapely

    n, e = place(50.851, 2.886)
    rows = duckdb.connect().execute(f"select geometry from '{DATA}/water.parquet' where class = 'moat'").fetchall()
    g = shapely.transform(shapely.from_wkb([bytes(r[0]) for r in rows]), lambda c: np.column_stack([(c[:, 0] - ORIGIN[1]) * KE, (c[:, 1] - ORIGIN[0]) * KN]))
    out = []
    for p in g[shapely.distance(g, shapely.Point(e, n)) < 1200]:
        p = p.simplify(1)
        rings = [p.exterior, *[r for r in p.interiors if shapely.Polygon(r).area > 100]]
        out.append([[round(v) for e, n in list(r.coords)[:-1] for v in (n, e)] for r in rings])
    note = "// Written by Tools/terrain/flanders.py from Overture Maps (OpenStreetMap contributors, ODbL 1.0). Don't edit by hand.\n// The moat of Ypres as it is today, in metres: [ring, islands...], each ring north, east, north, east...\n"
    (OUT / "moat.js").write_text(f"{note}export const MOAT = {json.dumps(out, separators=(',', ':'))};\n", encoding="utf-8")
    print(f"  moat.js: {len(out)} waters")
    return 0


if __name__ == "__main__":
    sys.exit({"fetch": fetch, "build": build, "moat": moat}[sys.argv[1]]())
