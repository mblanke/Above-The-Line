"""The Somme front, Amiens to Bapaume and Péronne: cuts real map data down to the files in Prototype/game/somme.

    python Tools/terrain/somme.py fetch     download the sources (about 1 GB of requests, 0.4 GB kept)
    python Tools/terrain/somme.py build     write places.js, lines.js, ground.js, houses.json and marsh.js

It is flanders.py with another map: same sources, same rules, same credits. Only what differs is written here.
Data goes to ATL_SOMME (default: a folder "atl-somme" beside the repo), never into git.
Rivers, roads, railways and houses are today's. What was drawn by hand is in docs/somme.md.
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import flanders as F  # noqa: E402

F.DATA = Path(os.environ.get("ATL_SOMME", F.REPO.parent / "atl-somme"))
F.OUT = F.REPO / "Prototype" / "game" / "somme"
F.ORIGIN, F.SIZE = (50.0, 2.66), 60000  # the same numbers are in Prototype/game/somme/land.js
F.KE = 111320 * F.math.cos(F.math.radians(F.ORIGIN[0]))
F.BOX = (2.19, 49.69, 3.13, 50.31)
F.TILES = ((49, 2), (49, 3), (50, 2), (50, 3))
F.MADE_BY = "somme.py"
F.APART = True
# Villages that were joined or renamed since. The rest keep the name they have today
F.OLD = dict(
    line.split("=")
    for line in """Bazentin=Bazentin-le-Petit|Bouchavesnes-Bergen=Bouchavesnes|Montauban-de-Picardie=Montauban|Ovillers-la-Boisselle=Ovillers|Warlencourt-Eaucourt=Warlencourt|Lagnicourt-Marcel=Lagnicourt
Lamotte-Warfusée=Warfusée-Abancourt|Bray-sur-Somme=Bray|Cléry-sur-Somme=Cléry|Le Hamel=Hamel|Lesbœufs=Les Bœufs|Beaucourt-sur-l'Ancre=Beaucourt|Hardecourt-aux-Bois=Hardecourt|Hem-Monacu=Hem
Ablaincourt-Pressoir=Ablaincourt|Framerville-Rainecourt=Framerville|Dompierre-Becquincourt=Dompierre|Éclusier-Vaux=Éclusier|Bécordel-Bécourt=Bécordel|Mesnil-Martinsart=Mesnil
Étricourt-Manancourt=Étricourt|Estrées-Deniécourt=Estrées|Rosières-en-Santerre=Rosières|Villers-au-Flos=Villers-au-Flos""".replace("\n", "|").split("|")
)
F.SKIP = {"Y", "Fonches-Fonchettes"}
F.EXTRA = ["Serre-lès-Puisieux"]
F.OLD["Serre-lès-Puisieux"] = "Serre"
F.MORE = [["La Boisselle", 50.0205, 2.6925, 0.7], ["Hamel (north)", 50.0665, 2.6605, 0.7], ["Bazentin-le-Grand", 50.0275, 2.7735, 0.5]]  # by hand, to within about 300 m
# How big each was then, by guess, on the scale of places.js at Arras: 1 a village, 1.5 a small town, 5 a city. The rest are 0.7
F.BIG = {
    "Amiens": 5, "Albert": 2.4, "Péronne": 2.1, "Bapaume": 2, "Doullens": 2, "Corbie": 1.9, "Ham": 1.7, "Moreuil": 1.6, "Villers-Bretonneux": 1.9, "Nesle": 1.5, "Bray": 1.3, "Rosières": 1.4, "Chaulnes": 1.3,
    "Longueau": 1.1, "Rivery": 1.2, "Camon": 1.1, "Fouilloy": 1, "Combles": 1.2, "Beauval": 1.3, "Villers-Bocage": 1, "Bertincourt": 1, "Hermies": 1.1, "Harbonnières": 1.2, "Caix": 1, "Proyart": 1, "Cappy": 0.9,
    "Méaulte": 1, "Bucquoy": 1, "Mailly-Maillet": 1, "Acheux-en-Amiénois": 0.9, "Hébuterne": 0.9, "Boves": 1.1, "Pozières": 0.9, "Longueval": 0.9, "Flers": 0.9, "Miraumont": 1, "Vaulx-Vraucourt": 1, "Moislains": 1.1,
    "Croisilles": 1, "Daours": 0.9, "Warloy-Baillon": 1, "Maricourt": 0.9, "Bouzincourt": 0.9, "Ytres": 0.8, "Beaumetz-lès-Cambrai": 0.9, "Hangest-en-Santerre": 1, "Marcelcave": 0.9, "Morlancourt": 0.9,
}  # fmt: skip
F.HILLS = {"POZIERES MILL": (50.0436, 2.7365, 160), "ALBERT": (50.002, 2.652, 65), "PERONNE": (49.929, 2.932, 52), "AMIENS": (49.8945, 2.302, 30), "BAPAUME": (50.1038, 2.8497, 120)}  # from memory, only to see that nothing is upside down
F.ROADS = """Amiens,Pont-Noyelles,Albert,Pozières,Le Sars,Bapaume|Amiens,Villers-Bretonneux,Warfusée-Abancourt,Foucaucourt-en-Santerre,Estrées,Villers-Carbonnel,Brie|Albert,Fricourt,Mametz,Maricourt,Cléry,Péronne
Bapaume,Beaulencourt,Le Transloy,Sailly-Saillisel,Rancourt,Bouchavesnes,Péronne|Amiens,Boves,Moreuil|Amiens,Camon,Daours,Corbie,Vaux-sur-Somme,Sailly-Laurette,Bray|Corbie,Bonnay,Méricourt-l'Abbé,Ville-sur-Ancre,Albert
Amiens,Villers-Bocage,Talmas,Beauval,Doullens|Albert,Bouzincourt,Hédauville,Acheux-en-Amiénois|Albert,Aveluy,Hamel (north),Beaucourt,Miraumont,Achiet-le-Grand|Doullens,Pas-en-Artois,Foncquevillers,Bucquoy,Bapaume
Bapaume,Frémicourt,Beugny,Boursies|Bapaume,Ervillers,Boyelles|Bapaume,Bancourt,Bertincourt,Hermies|Péronne,Doingt,Cartigny,Hancourt|Péronne,Moislains,Nurlu,Fins,Metz-en-Couture|Bray,Cappy,Dompierre,Assevillers
Bray,Fricourt,Contalmaison,Pozières,Thiepval|Combles,Guillemont,Longueval,Bazentin-le-Petit,Martinpuich|Combles,Maurepas,Curlu,Suzanne,Bray|Longueval,Flers,Ligny-Thilloy,Bapaume|Chaulnes,Lihons,Rosières,Caix,Moreuil
Villers-Bretonneux,Marcelcave,Harbonnières,Vauvillers,Chaulnes,Marchélepot|Villers-Bretonneux,Domart-sur-la-Luce,Moreuil|Corbie,Villers-Bretonneux|Corbie,Hamel,Warfusée-Abancourt|Mailly-Maillet,Serre,Puisieux,Bucquoy
Mailly-Maillet,Beaumont-Hamel,Beaucourt|Péronne,Villers-Carbonnel,Marchélepot,Nesle,Ham|Talmas,Rubempré,Contay,Warloy-Baillon,Bouzincourt|Amiens,Bertangles,Villers-Bocage"""  # fmt: skip
F.RAILS = """Amiens,Daours,Corbie,Méricourt-l'Abbé,Dernancourt,Albert,Beaucourt,Miraumont,Achiet-le-Grand|Amiens,Longueau,Villers-Bretonneux,Marcelcave,Guillaucourt,Rosières,Chaulnes|Chaulnes,Marchélepot,Péronne
Péronne,Moislains,Étricourt,Ytres,Bertincourt,Vélu|Achiet-le-Grand,Bapaume,Frémicourt,Vélu,Hermies|Chaulnes,Nesle,Ham|Longueau,Boves,Moreuil"""
F.RIVERS = [
    ("Somme", 34, [(49.748, 3.07), (49.758, 2.99), (49.79, 2.955), (49.87, 2.935), (49.926, 2.93), (49.946, 2.887), (49.952, 2.80), (49.925, 2.762), (49.93, 2.70), (49.90, 2.647), (49.92, 2.55), (49.906, 2.50), (49.898, 2.44), (49.893, 2.35), (49.9005, 2.295), (49.92, 2.25)]),
    ("Ancre", 9, [(50.093, 2.735), (50.081, 2.688), (50.054, 2.656), (50.02, 2.65), (49.998, 2.645), (49.963, 2.60), (49.93, 2.53), (49.908, 2.505)]),
    ("Avre", 11, [(49.735, 2.52), (49.774, 2.485), (49.82, 2.44), (49.845, 2.40), (49.885, 2.34)]),
    ("Luce", 6, [(49.812, 2.64), (49.82, 2.55), (49.82, 2.46)]),
    ("Hallue", 6, [(50.0, 2.47), (49.95, 2.44), (49.905, 2.44)]),
    ("Tortille", 5, [(50.03, 2.99), (49.99, 2.955), (49.945, 2.925)]),
    ("Cologne", 6, [(49.935, 3.06), (49.925, 2.99), (49.925, 2.935)]),
    ("Authie", 8, [(50.10, 2.50), (50.125, 2.43), (50.16, 2.35)]),
]  # fmt: skip



def marsh():
    """The ponds and arms of the Somme, Avre and Ancre valleys, as they are today. Some are gravel pits dug since 1918; most are the old peat diggings."""
    import json
    import re

    import duckdb
    import numpy as np
    import shapely

    lines = (F.OUT / "lines.js").read_text(encoding="utf-8")
    rivers = json.loads(re.search(r"RIVERS = (.*);", lines)[1])
    valley = shapely.union_all([shapely.LineString([(e, n) for n, e in r["p"]]).buffer(w) for r in rivers for w in [{"Somme": 1100, "Avre": 700, "Ancre": 500}.get(r["name"], 0)] if w])
    rows = duckdb.connect().execute(f"select geometry from '{F.DATA}/water.parquet' where subtype in ('water','pond','lake','river','canal','human_made') and class not in ('swimming_pool','wastewater')").fetchall()
    g = shapely.from_wkb([bytes(r[0]) for r in rows])
    g = g[np.isin(shapely.get_type_id(g), (3, 6))]
    g = shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - F.ORIGIN[1]) * F.KE, (c[:, 1] - F.ORIGIN[0]) * F.KN]))
    g = shapely.union_all(g[shapely.intersects(g, valley)].tolist()).buffer(3).buffer(-3).intersection(shapely.box(-F.SIZE / 2, -F.SIZE / 2, F.SIZE / 2, F.SIZE / 2))
    out = []
    for p in shapely.get_parts(g):
        if p.geom_type != "Polygon" or p.area < 1500:
            continue
        p = p.simplify(4)
        for one in shapely.get_parts(p):
            rings = [one.exterior, *[r for r in one.interiors if shapely.Polygon(r).area > 800]]
            out.append([[round(v) for e, n in list(r.coords)[:-1] for v in (n, e)] for r in rings])
    note = "// Written by Tools/terrain/somme.py from Overture Maps (OpenStreetMap contributors, ODbL 1.0). Don't edit by hand.\n// Ponds and river arms of today, in metres: [ring, islands...], each ring north, east, north, east...\n"
    (F.OUT / "marsh.js").write_text(f"{note}export const PONDS = {json.dumps(out, separators=(',', ':'))};\n", encoding="utf-8")
    print(f"  marsh.js: {len(out)} waters, {(F.OUT / 'marsh.js').stat().st_size / 1e6:.2f} MB, {g.area / 1e6:.1f} km2")
    return 0


if __name__ == "__main__":
    sys.exit({"fetch": F.fetch, "build": lambda: F.build() or marsh(), "marsh": marsh}[sys.argv[1]]())
