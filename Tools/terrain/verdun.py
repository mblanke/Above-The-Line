"""The Verdun front, the Argonne to the Woëvre plain: cuts real map data down to the files in Prototype/game/verdun.

    python Tools/terrain/verdun.py fetch     download the sources
    python Tools/terrain/verdun.py build     write places.js, lines.js, ground.js, woods.js and houses.json

It is flanders.py with another map: same sources, same rules, same credits. Only what differs is written here.
Data goes to ATL_VERDUN (default: a folder "atl-verdun" beside the repo), never into git.

The front at Verdun ran from west to east, with the French to the south. The game wants every front to run from north to south, with the
French to the west. So this map is turned: up on it is not north but west-north-west (TURN). The game turns the sun, the compass and
the words for directions back again, see Prototype/game/region.js.
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import flanders as F  # noqa: E402

F.DATA = Path(os.environ.get("ATL_VERDUN", F.REPO.parent / "atl-verdun"))
F.OUT = F.REPO / "Prototype" / "game" / "verdun"
F.ORIGIN, F.SIZE, F.TURN = (49.19, 5.4), 60000, -66.0  # the same numbers are in Prototype/game/verdun/land.js and region.js
F.KE = 111320 * F.math.cos(F.math.radians(F.ORIGIN[0]))
F.BOX = (4.79, 48.79, 6.01, 49.59)
F.TILES = tuple((a, b) for a in (48, 49) for b in (4, 5, 6))
F.MADE_BY = "verdun.py"
F.APART = True
F.SKIP = {"Xivry", "Messines", "Lixières", "Le Claon", "Le Neufour"}
F.EXTRA = []
F.MORE = [
    ["Douaumont", 49.2195, 5.4375, 0.6], ["Haucourt", 49.2335, 5.1955, 0.5], ["Fort Douaumont", 49.2166, 5.4390, 0.3], ["Fort Vaux", 49.2000, 5.4700, 0.3],
]  # razed and never built again, by hand, to within about 300 m
# The short names an airman of 1916 used. The rest keep the name they have today
F.OLD = dict(
    line.split("=")
    for line in """Fleury-devant-Douaumont=Fleury|Vaux-devant-Damloup=Vaux|Beaumont-en-Verdunois=Beaumont|Louvemont-Côte-du-Poivre=Louvemont|Cumières-le-Mort-Homme=Cumières|Haumont-près-Samogneux=Haumont
Montfaucon-d'Argonne=Montfaucon|Varennes-en-Argonne=Varennes|Romagne-sous-Montfaucon=Romagne|Brabant-sur-Meuse=Brabant|Bras-sur-Meuse=Bras|Charny-sur-Meuse=Charny|Sivry-sur-Meuse=Sivry
Dun-sur-Meuse=Dun|Brieulles-sur-Meuse=Brieulles|Forges-sur-Meuse=Forges|Regnéville-sur-Meuse=Regnéville|Esnes-en-Argonne=Esnes|Clermont-en-Argonne=Clermont|Dieue-sur-Meuse=Dieue
Dieppe-sous-Douaumont=Dieppe|Maucourt-sur-Orne=Maucourt|Azannes-et-Soumazannes=Azannes|Ville-devant-Chaumont=Ville|Abaucourt-Hautecourt=Abaucourt|Foameix-Ornel=Foameix|Amel-sur-l'Étang=Amel
Buzy=Buzy-en-Woëvre|Fresnes-en-Woëvre=Fresnes|Gercourt-et-Drillancourt=Gercourt|Combres-sous-les-Côtes=Combres|Belleville-sur-Meuse=Belleville|Thierville-sur-Meuse=Thierville
Fromeréville-les-Vallons=Fromeréville|Dombasle-en-Argonne=Dombasle|Senoncourt-les-Maujouy=Senoncourt|Vigneulles-lès-Hattonchâtel=Vigneulles|Lempire-aux-Bois=Lempire
Autrécourt-sur-Aire=Autrécourt|Souhesmes-la-Grande=Souhesmes|Laneuville-sur-Meuse=Laneuville|Dugny-sur-Meuse=Dugny|Génicourt-sur-Meuse=Génicourt""".replace("\n", "|").split("|")
)
# How big each was then, by guess, on the scale of places.js at Arras: 1 a village, 1.5 a small town, 5 a city. The rest are 0.7
F.BIG = {
    "Verdun": 3, "Saint-Mihiel": 2.1, "Stenay": 1.8, "Étain": 1.7, "Sainte-Menehould": 1.9, "Clermont": 1.2, "Dun": 1.2, "Varennes": 1.2, "Montfaucon": 1.1, "Damvillers": 1, "Belleville": 1, "Thierville": 0.9,
    "Dugny": 0.9, "Dieue": 1, "Ancemont": 0.8, "Souilly": 0.9, "Marville": 1, "Jametz": 0.8, "Spincourt": 1, "Fresnes": 1.1, "Vigneulles": 1, "Bouligny": 1.3, "Piennes": 1.3, "Trieux": 1.1, "Tucquegnieux": 1.2,
    "Hannonville-sous-les-Côtes": 0.9, "Vacherauville": 0.7, "Bras": 0.8, "Charny": 0.8, "Malancourt": 0.8, "Romagne": 0.8, "Consenvoye": 0.8, "Sivry": 0.9, "Les Islettes": 1, "Mouzay": 0.8, "Brieulles": 0.8,
    "Ornes": 0.9, "Fleury": 0.7, "Vaux": 0.6, "Mangiennes": 0.8, "Buzy-en-Woëvre": 0.8, "Florent-en-Argonne": 0.8, "Mancieulles": 1.1, "Troyon": 0.8, "Lacroix-sur-Meuse": 0.8,
}  # fmt: skip
# Heights from today's maps, only to see that nothing is upside down
F.HILLS = {"VERDUN": (49.1606, 5.3850, 200), "DOUAUMONT": (49.2166, 5.4390, 388), "MORT-HOMME": (49.2293, 5.2510, 295), "HILL 304": (49.2220, 5.2060, 304), "MONTFAUCON": (49.2720, 5.1420, 336), "ETAIN": (49.2130, 5.6360, 209)}
F.ROADS = """Verdun,Belleray,Dugny,Ancemont,Les Monthairons,Villers-sur-Meuse|Verdun,Belleville,Bras,Vacherauville,Samogneux,Brabant,Consenvoye,Sivry,Vilosnes,Liny-devant-Dun,Dun,Milly-sur-Bradon,Mouzay,Stenay
Verdun,Lempire,Lemmes,Souilly,Heippes,Issoncourt|Verdun,Fromeréville,Béthelainville,Montzéville,Esnes|Verdun,Thierville,Charny,Marre,Chattancourt,Cumières,Forges,Gercourt,Dannevoux,Brieulles,Dun|Verdun,Haudainville,Dieue,Génicourt,Ambly-sur-Meuse,Troyon,Lacroix-sur-Meuse,Saint-Mihiel
Verdun,Moulainville,Eix,Abaucourt,Étain,Rouvres-en-Woëvre|Verdun,Haudiomont,Manheulles,Fresnes,Pintheville,Harville|Verdun,Sivry-la-Perche,Dombasle,Récicourt,Parois,Clermont,Les Islettes,Sainte-Menehould|Bras,Louvemont,Beaumont,Ville
Vacherauville,Beaumont,Ville,Azannes,Mangiennes,Pillon|Vaux,Damloup,Dieppe,Maucourt,Ornes|Étain,Foameix,Gincrey,Azannes,Damvillers,Peuvillers,Jametz,Stenay|Étain,Amel,Senon,Spincourt,Nouillonpont,Pillon,Marville|Étain,Buzy-en-Woëvre,Olley,Jeandelize
Étain,Warcq,Boinville-en-Woëvre,Saint-Jean-lès-Buzy|Clermont,Neuvilly-en-Argonne,Boureuilles,Varennes,Charpentry,Cierges-sous-Montfaucon|Avocourt,Malancourt,Cuisy,Montfaucon,Romagne,Cunel,Doulcon,Dun|Récicourt,Avocourt|Malancourt,Béthincourt,Forges
Montfaucon,Septsarges,Dannevoux|Varennes,Cheppy,Véry,Montfaucon|Clermont,Froidos,Waly,Beauzée-sur-Aire|Clermont,Rarécourt,Autrécourt,Nubécourt|Souilly,Osches,Ippécourt,Julvécourt,Ville-sur-Cousances|Lemmes,Vadelaincourt,Souhesmes,Ippécourt|Ancemont,Senoncourt,Souilly
Fresnes,Hannonville-sous-les-Côtes,Vigneulles|Saint-Mihiel,Chaillon,Vigneulles|Sivry,Réville-aux-Bois,Damvillers,Romagne-sous-les-Côtes,Mangiennes,Spincourt|Stenay,Laneuville,Villers-devant-Dun|Fresnes,Marchéville-en-Woëvre,Saint-Hilaire-en-Woëvre"""  # fmt: skip
F.RAILS = """Sainte-Menehould,Les Islettes,Clermont,Dombasle,Verdun|Verdun,Dugny,Ancemont,Villers-sur-Meuse,Bannoncourt,Saint-Mihiel|Verdun,Eix,Abaucourt,Étain,Buzy-en-Woëvre|Verdun,Charny,Regnéville,Consenvoye,Vilosnes,Brieulles,Dun,Stenay
Étain,Spincourt,Nouillonpont|Clermont,Neuvilly-en-Argonne,Varennes"""
F.RIVERS = [
    ("Meuse", 42, [(48.893, 5.538), (48.955, 5.495), (49.004, 5.459), (49.068, 5.412), (49.11, 5.392), (49.16, 5.386), (49.207, 5.358), (49.24, 5.335), (49.268, 5.305), (49.325, 5.255), (49.336, 5.187), (49.387, 5.182), (49.44, 5.19), (49.49, 5.18)]),
    ("Aire", 14, [(48.97, 5.19), (49.035, 5.135), (49.10, 5.09), (49.16, 5.055), (49.228, 5.03), (49.27, 5.01)]),
    ("Orne", 9, [(49.243, 5.51), (49.215, 5.63), (49.175, 5.71), (49.165, 5.80)]),
    ("Loison", 8, [(49.31, 5.61), (49.355, 5.525), (49.42, 5.40), (49.48, 5.33)]),
    ("Othain", 8, [(49.36, 5.64), (49.395, 5.53), (49.455, 5.455)]),
    ("Biesme", 6, [(49.08, 5.00), (49.14, 4.975), (49.18, 4.95)]),
]  # fmt: skip



def heights(db, towns):
    """Bare ground every CELL metres. Nearly two thirds of this map is forest, planted over the battlefield since, so it cannot be cut out and filled in as
    in Flanders. What the trees add is measured instead, across the edges of the woods, and taken off; so hills keep their tops."""
    import numpy as np
    import rasterio
    import shapely
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from scipy import ndimage as nd

    step, margin, k = 25, 3000, F.CELL // 25
    m = int((F.SIZE + 2 * margin) / step) + 1
    N, E = F.SIZE / 2 + margin - np.arange(m) * step, -F.SIZE / 2 - margin + np.arange(m) * step
    e, n = np.meshgrid(E, N)
    c, s = F.math.cos(F.math.radians(F.TURN)), F.math.sin(F.math.radians(F.TURN))
    lat, lon, z = F.ORIGIN[0] + (n * c - e * s) / F.KN, F.ORIGIN[1] + (n * s + e * c) / F.KE, np.full((m, m), np.nan, "f4")
    for f in sorted(F.DATA.glob("Copernicus*.tif")):
        with rasterio.open(f) as t:
            gy, gx = (lat - t.transform.f) / t.transform.e - 0.5, (lon - t.transform.c) / t.transform.a - 0.5
            here = (gy > -1) & (gy < t.height) & (gx > -1) & (gx < t.width)
            if here.any():
                z[here] = nd.map_coordinates(t.read(1), [np.clip(gy[here], 0, t.height - 1), np.clip(gx[here], 0, t.width - 1)], order=1)
    grid = from_origin(E[0] - step / 2, N[0] + step / 2, step, step)

    def burn(sql):
        g = shapely.from_wkb([bytes(r[0]) for r in db.execute(sql).fetchall()])
        g = shapely.transform(g[np.isin(shapely.get_type_id(g), (3, 6))], F.metres)
        return rasterize(g, (m, m), transform=grid).astype(bool)

    woods = burn(f"select geometry from '{F.DATA}/land.parquet' where subtype='forest'")
    built = burn(f"select geometry from '{F.DATA}/building.parquet'")
    # 75 m inside an edge against 75 m outside it, the slope between them taken out with the next step outwards
    inside, outside = nd.distance_transform_edt(woods), nd.distance_transform_edt(~woods)
    steps = []
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        a, b, d = (np.roll(z, (q * dy, q * dx), (0, 1)) for q in (-3, 3, 9))
        ok = (inside == 1) & np.roll(inside > 2, (-3 * dy, -3 * dx), (0, 1)) & np.roll(outside > 2, (3 * dy, 3 * dx), (0, 1)) & np.roll(outside > 2, (9 * dy, 9 * dx), (0, 1))
        steps.append((a - b - (b - d))[ok])
    tall = float(np.nanmedian(np.concatenate(steps)))
    print(f"  woods {woods.mean():.0%} of the map; their trees stand {tall:.1f} m above the ground beside them, from {sum(map(len, steps))} places")
    g = z - tall * nd.gaussian_filter(woods.astype("f4"), 0.8) - 4.0 * nd.gaussian_filter(built.astype("f4"), 1)
    g = nd.gaussian_filter(nd.median_filter(g, 3), 1.6)
    a = margin // step
    sea = np.zeros((m, m), bool)
    return g[a : a + F.SIZE // step + 1 : k, a : a + F.SIZE // step + 1 : k], sea, N, E


F.heights = heights

# The battlefield was cleared by shells and planted with firs after the war, and so was the belt of forts round Verdun, so there today's forest says nothing. Its woods are drawn by hand in verdun/front.js
BATTLE = [(49.20, 5.13), (49.245, 5.16), (49.275, 5.26), (49.295, 5.33), (49.295, 5.40), (49.28, 5.47), (49.255, 5.53), (49.20, 5.52), (49.150, 5.505), (49.125, 5.47), (49.12, 5.38), (49.18, 5.36), (49.20, 5.30), (49.195, 5.20)]


def woods(most=320):
    """Today's forests outside the battlefield as ovals, which is how the game knows a wood: the biggest gaps are filled first."""
    import json

    import duckdb
    import numpy as np
    import shapely
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from scipy import ndimage as nd

    step, half = 100, F.SIZE // 2
    m = F.SIZE // step
    grid = from_origin(-half, half, step, step)
    g = shapely.from_wkb([bytes(r[0]) for r in duckdb.connect().execute(f"select geometry from '{F.DATA}/land.parquet' where subtype='forest'").fetchall()])
    g = shapely.transform(g[np.isin(shapely.get_type_id(g), (3, 6))], F.metres)
    wood = rasterize(g, (m, m), transform=grid).astype(bool)
    wood &= ~rasterize([shapely.Polygon([F.place(*p)[::-1] for p in BATTLE])], (m, m), transform=grid).astype(bool)
    N, E = half - step / 2 - np.arange(m) * step, -half + step / 2 + np.arange(m) * step
    left, out, c, s = wood.copy(), [], F.math.cos(F.math.radians(F.TURN)), F.math.sin(F.math.radians(F.TURN))
    for _ in range(most):
        far = nd.distance_transform_edt(left)
        r, q = np.unravel_index(far.argmax(), far.shape)
        d = far[r, q] * step
        if d < 330:
            break
        k = 24
        rows, cols = slice(max(0, r - k), r + k + 1), slice(max(0, q - k), q + k + 1)
        nn, ee, best = N[rows][:, None] - N[r], E[cols][None, :] - E[q], None
        for w in (min(1200, 1.05 * d), min(1200, 1.3 * d)):
            for ratio in (1.1, 1.5, 2.0):
                for t in np.arange(0, np.pi, np.pi / 10):
                    x, y = nn * np.sin(t) + ee * np.cos(t), nn * np.cos(t) - ee * np.sin(t)
                    inn = (x / (w * ratio)) ** 2 + (y / w) ** 2 < 1
                    score = (inn & left[rows, cols]).sum() - 2.2 * (inn & ~wood[rows, cols]).sum()
                    if best is None or score > best[0]:
                        best = (score, w, w * ratio, t, inn)
        _, w, l, t, inn = best
        left[rows, cols] &= ~inn
        lat, lon = F.ORIGIN[0] + (N[r] * c - E[q] * s) / F.KN, F.ORIGIN[1] + (N[r] * s + E[q] * c) / F.KE
        out.append([round(float(lat), 4), round(float(lon), 4), round(float(l)), round(float(w)), round(float(t), 2)])
    print(f"  {len(out)} woods hold {1 - left.sum() / wood.sum():.0%} of today's forest outside the battlefield")
    head = f"// Forests outside the battlefield as ovals: latitude, longitude, half length, half width, turn on the map. Made by Tools/terrain/{F.MADE_BY} from today's forests\n// (c) OpenStreetMap contributors, Overture Maps Foundation, ODbL. That they stood there in 1916 is likely, not checked.\n"
    (F.OUT / "woods.js").write_text(head + f"export const FORESTS = {json.dumps(out, separators=(',', ':'))};\n", encoding="utf-8")


if __name__ == "__main__":
    if sys.argv[1:] == ["build", "woods"]:
        sys.exit(woods())
    code = {"fetch": F.fetch, "build": F.build}[sys.argv[1]]()
    if sys.argv[1:] == ["build"]:
        woods()
    sys.exit(code)
