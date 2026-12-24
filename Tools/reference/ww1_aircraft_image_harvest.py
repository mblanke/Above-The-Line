#!/usr/bin/env python3
"""
BLOODY APRIL reference harvester.
Pulls every image in the Wikimedia Commons category for each aircraft type,
downloads the original file, and records licence, author and source URL per image.

Where to run:  workstation with Python 3.10+ and internet access.
Install:       pip install requests
Run:           python ww1_aircraft_image_harvest.py --out ./ref --max-per-type 400
Dry run:       python ww1_aircraft_image_harvest.py --dry-run
Expected:      ./ref/<Type>/<file>.jpg plus ./ref/manifest.csv and ./ref/missing.txt
Rollback:      delete ./ref; nothing else is written.

Commons API terms: identify yourself in User-Agent, stay under ~1 req/s, no parallel hammering.
"""

import argparse
import csv
import os
import re
import sys
import time
from urllib.parse import quote

import requests

API = "https://commons.wikimedia.org/w/api.php"
UA = "BloodyAprilRefHarvester/0.1 (WW1 flight-sim reference; contact: you@example.com)"
S = requests.Session()
S.headers.update({"User-Agent": UA})

# Aircraft -> Commons category name (without "Category:").
# Verified names are common types; the rest are best guesses and fall back to a file search.
AIRCRAFT = {
    # Britain
    "Sopwith Tabloid": "Sopwith Tabloid",
    "Bristol Scout": "Bristol Scout",
    "Martinsyde S.1": "Martinsyde S.1",
    "Airco DH.2": "Airco DH.2",
    "Royal Aircraft Factory F.E.8": "Royal Aircraft Factory F.E.8",
    "Royal Aircraft Factory B.E.12": "Royal Aircraft Factory B.E.12",
    "Sopwith Pup": "Sopwith Pup",
    "Sopwith Triplane": "Sopwith Triplane",
    "Airco DH.5": "Airco DH.5",
    "Martinsyde G.100 Elephant": "Martinsyde G.100",
    "Royal Aircraft Factory S.E.5": "Royal Aircraft Factory S.E.5",
    "Sopwith Camel": "Sopwith Camel",
    "Sopwith Dolphin": "Sopwith Dolphin",
    "Sopwith Snipe": "Sopwith Snipe",
    "Bristol M.1": "Bristol M.1",
    "Vickers F.B.5 Gunbus": "Vickers F.B.5",
    "Royal Aircraft Factory F.E.2": "Royal Aircraft Factory F.E.2",
    "Sopwith 1½ Strutter": "Sopwith 1½ Strutter",
    "Bristol F.2 Fighter": "Bristol F.2 Fighter",
    "Royal Aircraft Factory B.E.2": "Royal Aircraft Factory B.E.2",
    "Avro 504": "Avro 504",
    "Royal Aircraft Factory R.E.7": "Royal Aircraft Factory R.E.7",
    "Armstrong Whitworth F.K.3": "Armstrong Whitworth F.K.3",
    "Armstrong Whitworth F.K.8": "Armstrong Whitworth F.K.8",
    "Royal Aircraft Factory R.E.8": "Royal Aircraft Factory R.E.8",
    "Airco DH.1": "Airco DH.1",
    "Airco DH.4": "Airco DH.4",
    "Airco DH.9": "Airco DH.9",
    "Airco DH.9A": "Airco DH.9A",
    "Handley Page O/100": "Handley Page O/100",
    "Handley Page O/400": "Handley Page O/400",
    "Blackburn Kangaroo": "Blackburn Kangaroo",
    "Sopwith Baby": "Sopwith Baby",
    "Sopwith Schneider": "Sopwith Schneider",
    "Short 184": "Short Type 184",
    "Short 320": "Short Type 320",
    "Fairey Campania": "Fairey Campania",
    "Felixstowe F.2": "Felixstowe F.2",
    "Felixstowe F.3": "Felixstowe F.3",
    "Curtiss H-12": "Curtiss Model H",
    "Beardmore W.B.III": "Beardmore W.B.III",
    "Sopwith Cuckoo": "Sopwith Cuckoo",
    # France
    "Morane-Saulnier L": "Morane-Saulnier L",
    "Morane-Saulnier N": "Morane-Saulnier N",
    "Morane-Saulnier P": "Morane-Saulnier P",
    "Morane-Saulnier AI": "Morane-Saulnier AI",
    "Nieuport 10": "Nieuport 10",
    "Nieuport 11": "Nieuport 11",
    "Nieuport 12": "Nieuport 12",
    "Nieuport 16": "Nieuport 16",
    "Nieuport 17": "Nieuport 17",
    "Nieuport 21": "Nieuport 21",
    "Nieuport 23": "Nieuport 23",
    "Nieuport 24": "Nieuport 24",
    "Nieuport 27": "Nieuport 27",
    "Nieuport 28": "Nieuport 28",
    "SPAD VII": "SPAD S.VII",
    "SPAD XII": "SPAD S.XII",
    "SPAD XIII": "SPAD S.XIII",
    "SPAD XVII": "SPAD S.XVII",
    "Hanriot HD.1": "Hanriot HD.1",
    "Blériot XI": "Blériot XI",
    "Morane-Saulnier BB": "Morane-Saulnier BB",
    "Caudron G.3": "Caudron G.3",
    "Caudron G.4": "Caudron G.4",
    "Caudron G.6": "Caudron G.6",
    "Caudron R.4": "Caudron R.4",
    "Caudron R.11": "Caudron R.11",
    "Farman MF.7": "Maurice Farman MF.7",
    "Farman MF.11": "Maurice Farman MF.11",
    "Farman HF.20": "Henri Farman HF.20",
    "Farman F.40": "Farman F.40",
    "Dorand AR.1": "Dorand AR.1",
    "SPAD XI": "SPAD S.XI",
    "Salmson 2": "Salmson 2",
    "Breguet 14": "Breguet 14",
    "Voisin III": "Voisin III",
    "Voisin V": "Voisin V",
    "Voisin VIII": "Voisin VIII",
    "Voisin X": "Voisin X",
    "Breguet-Michelin BM.IV": "Breguet-Michelin BM.IV",
    "Paul Schmitt 7": "Paul Schmitt 7",
    "Letord Let.1": "Letord Let.1",
    "Farman F.50": "Farman F.50",
    # Germany
    "Fokker Eindecker": "Fokker Eindecker",
    "Fokker E.III": "Fokker E.III",
    "Pfalz E.I": "Pfalz E.I",
    "Halberstadt D.II": "Halberstadt D.II",
    "Halberstadt D.V": "Halberstadt D.V",
    "Albatros D.I": "Albatros D.I",
    "Albatros D.II": "Albatros D.II",
    "Albatros D.III": "Albatros D.III",
    "Albatros D.V": "Albatros D.V",
    "Fokker D.I": "Fokker D.I",
    "Fokker D.II": "Fokker D.II",
    "Fokker D.III": "Fokker D.III",
    "Roland D.II": "LFG Roland D.II",
    "Roland D.VI": "LFG Roland D.VI",
    "Fokker Dr.I": "Fokker Dr.I",
    "Pfalz D.III": "Pfalz D.III",
    "Siemens-Schuckert D.I": "Siemens-Schuckert D.I",
    "Siemens-Schuckert D.III": "Siemens-Schuckert D.III",
    "Siemens-Schuckert D.IV": "Siemens-Schuckert D.IV",
    "Fokker D.VI": "Fokker D.VI",
    "Fokker D.VII": "Fokker D.VII",
    "Pfalz D.VIII": "Pfalz D.VIII",
    "Pfalz D.XII": "Pfalz D.XII",
    "Fokker D.VIII": "Fokker D.VIII",
    "Junkers D.I": "Junkers D.I",
    "Rumpler D.I": "Rumpler D.I",
    "Halberstadt CL.II": "Halberstadt CL.II",
    "Halberstadt CL.IV": "Halberstadt CL.IV",
    "Hannover CL.II": "Hannover CL.II",
    "Hannover CL.III": "Hannover CL.III",
    "Junkers J.I": "Junkers J.I",
    "Junkers CL.I": "Junkers CL.I",
    "AEG J.I": "AEG J.I",
    "Albatros J.I": "Albatros J.I",
    "Albatros B.II": "Albatros B.II",
    "Albatros C.I": "Albatros C.I",
    "Albatros C.III": "Albatros C.III",
    "Albatros C.V": "Albatros C.V",
    "Albatros C.VII": "Albatros C.VII",
    "Albatros C.X": "Albatros C.X",
    "Albatros C.XII": "Albatros C.XII",
    "Aviatik B.I": "Aviatik B.I",
    "Aviatik C.I": "Aviatik C.I",
    "AGO C.IV": "AGO C.IV",
    "LVG B.I": "LVG B.I",
    "LVG C.II": "LVG C.II",
    "LVG C.V": "LVG C.V",
    "LVG C.VI": "LVG C.VI",
    "DFW C.V": "DFW C.V",
    "Rumpler C.I": "Rumpler C.I",
    "Rumpler C.IV": "Rumpler C.IV",
    "Rumpler C.VII": "Rumpler C.VII",
    "Roland C.II": "LFG Roland C.II",
    "Halberstadt C.V": "Halberstadt C.V",
    "AEG G.IV": "AEG G.IV",
    "Gotha G.II": "Gotha G.II",
    "Gotha G.IV": "Gotha G.IV",
    "Gotha G.V": "Gotha G.V",
    "Friedrichshafen G.III": "Friedrichshafen G.III",
    "Zeppelin-Staaken R.VI": "Zeppelin-Staaken R.VI",
    "Albatros W.4": "Albatros W.4",
    "Hansa-Brandenburg W.12": "Hansa-Brandenburg W.12",
    "Hansa-Brandenburg W.29": "Hansa-Brandenburg W.29",
    "Hansa-Brandenburg W.33": "Hansa-Brandenburg W.33",
    "Friedrichshafen FF.33": "Friedrichshafen FF.33",
    "Friedrichshafen FF.49": "Friedrichshafen FF.49",
    # Austria-Hungary
    "Hansa-Brandenburg D.I": "Hansa-Brandenburg D.I",
    "Aviatik D.I": "Aviatik D.I",
    "Albatros D.III (Oeffag)": "Oeffag D.III",
    "Phönix D.I": "Phönix D.I",
    "Phönix D.II": "Phönix D.II",
    "Phönix D.III": "Phönix D.III",
    "Hansa-Brandenburg C.I": "Hansa-Brandenburg C.I",
    "Lloyd C.II": "Lloyd C.II",
    "Lohner B.VII": "Lohner B.VII",
    "Ufag C.I": "Ufag C.I",
    "Phönix C.I": "Phönix C.I",
    "Lohner L": "Lohner L",
    # Italy
    "Ansaldo A.1 Balilla": "Ansaldo A.1 Balilla",
    "Ansaldo SVA": "Ansaldo SVA",
    "SAML S.2": "SAML S.2",
    "Pomilio PE": "Pomilio PE",
    "SIA 7": "SIA 7",
    "Caproni Ca.3": "Caproni Ca.3",
    "Caproni Ca.4": "Caproni Ca.4",
    "Caproni Ca.5": "Caproni Ca.5",
    "Macchi L.3": "Macchi L.3",
    "Macchi M.5": "Macchi M.5",
    "Macchi M.7": "Macchi M.7",
    # Russia
    "Sikorsky Ilya Muromets": "Sikorsky Ilya Muromets",
    "Anatra DS": "Anatra DS",
    "Lebed XII": "Lebed XII",
    "Grigorovich M-5": "Grigorovich M-5",
    "Grigorovich M-9": "Grigorovich M-9",
    # USA
    "Dayton-Wright DH-4": "Dayton-Wright DH-4",
    "Curtiss JN-4": "Curtiss JN-4",
    "Curtiss HS": "Curtiss HS",
    "Curtiss H-16": "Curtiss H-16",
    "Curtiss F-5L": "Curtiss F5L",
}

IMG_EXT = re.compile(r"\.(jpe?g|png|tiff?|gif)$", re.IGNORECASE)


def api(params):
    params.update({"format": "json", "formatversion": "2"})
    for attempt in range(4):
        r = S.get(API, params=params, timeout=60)
        if r.status_code == 200:
            return r.json()
        time.sleep(2**attempt)
    r.raise_for_status()


def category_files(cat):
    """Yield file pages in a category (non-recursive), with imageinfo."""
    cont = {}
    while True:
        data = api(
            {
                "action": "query",
                "generator": "categorymembers",
                "gcmtitle": f"Category:{cat}",
                "gcmtype": "file",
                "gcmlimit": "50",
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
                **cont,
            }
        )
        yield from data.get("query", {}).get("pages", [])
        if "continue" in data:
            cont = data["continue"]
        else:
            return


def search_files(term):
    """Fallback: full-text search in File namespace."""
    data = api(
        {
            "action": "query",
            "generator": "search",
            "gsrsearch": term,
            "gsrnamespace": "6",
            "gsrlimit": "50",
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
        }
    )
    return data.get("query", {}).get("pages", [])


def meta(page, key):
    return (
        page.get("imageinfo", [{}])[0]
        .get("extmetadata", {})
        .get(key, {})
        .get("value", "")
    )


def safe(name):
    return re.sub(r"[^\w.\-]+", "_", name).strip("_")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="./ref")
    ap.add_argument("--max-per-type", type=int, default=300)
    ap.add_argument(
        "--min-width", type=int, default=800, help="skip images narrower than this"
    )
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--only", help="comma-separated aircraft names to process")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    manifest = open(
        os.path.join(args.out, "manifest.csv"), "a", newline="", encoding="utf-8"
    )
    w = csv.writer(manifest)
    if manifest.tell() == 0:
        w.writerow(
            [
                "aircraft",
                "commons_source",
                "filename",
                "width",
                "height",
                "mime",
                "licence_short",
                "licence_url",
                "author",
                "date",
                "credit",
                "page_url",
                "local_path",
            ]
        )
    missing = open(os.path.join(args.out, "missing.txt"), "a", encoding="utf-8")

    names = list(AIRCRAFT)
    if args.only:
        names = [n for n in names if n in {s.strip() for s in args.only.split(",")}]

    total = 0
    for name in names:
        cat = AIRCRAFT[name]
        pages = list(category_files(cat))
        source = f"category:{cat}"
        if not pages:
            pages = search_files(f'"{name}" aircraft')
            source = f"search:{name}"
            if not pages:
                missing.write(f"{name}\t{cat}\n")
                missing.flush()
                print(f"[MISS] {name}", file=sys.stderr)
                continue

        folder = os.path.join(args.out, safe(name))
        os.makedirs(folder, exist_ok=True)
        n = 0
        for p in pages:
            if n >= args.max_per_type:
                break
            ii = p.get("imageinfo", [{}])[0]
            url, title = ii.get("url"), p.get("title", "")
            if not url or not IMG_EXT.search(url):
                continue
            if ii.get("width", 0) < args.min_width:
                continue
            fname = safe(title.replace("File:", ""))
            local = os.path.join(folder, fname)
            if not args.dry_run and not os.path.exists(local):
                try:
                    r = S.get(url, timeout=120)
                    r.raise_for_status()
                    with open(local, "wb") as f:
                        f.write(r.content)
                    time.sleep(1.0)  # be polite
                except Exception as e:  # noqa: BLE001
                    print(f"[ERR] {title}: {e}", file=sys.stderr)
                    continue
            w.writerow(
                [
                    name,
                    source,
                    fname,
                    ii.get("width"),
                    ii.get("height"),
                    ii.get("mime"),
                    meta(p, "LicenseShortName"),
                    meta(p, "LicenseUrl"),
                    re.sub("<[^>]+>", "", meta(p, "Artist")),
                    meta(p, "DateTimeOriginal"),
                    re.sub("<[^>]+>", "", meta(p, "Credit")),
                    "https://commons.wikimedia.org/wiki/" + quote(title),
                    local,
                ]
            )
            manifest.flush()
            n += 1
        total += n
        print(f"[OK]   {name}: {n} images ({source})")
        time.sleep(1.0)

    print(f"Done. {total} images. Manifest: {os.path.join(args.out, 'manifest.csv')}")


if __name__ == "__main__":
    main()
