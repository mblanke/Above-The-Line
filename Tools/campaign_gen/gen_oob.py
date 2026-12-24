#!/usr/bin/env python3
"""Order-of-battle generator (stub). Where: repo root, venv active.
Run: python Tools/campaign_gen/gen_oob.py Data/campaign/oob_source.csv [--validate]
Expected: Data/campaign/squadrons.json and airfields.json; rows without source_ref rejected.
Rollback: delete the two JSON outputs; the CSV is the source of truth."""

import argparse
import csv
import json
import sys
from pathlib import Path


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("source")
    ap.add_argument("--validate", action="store_true")
    ap.add_argument("--out", default="Data/campaign")
    a = ap.parse_args()
    rows = list(csv.DictReader(open(a.source, encoding="utf-8")))
    bad = [r for r in rows if r.get("source_ref") in (None, "", "UNSOURCED")]
    good = [r for r in rows if r.get("source_ref") not in (None, "", "UNSOURCED")]
    print(f"rows={len(rows)} accepted={len(good)} rejected_missing_source={len(bad)}")
    for r in bad:
        print("  REJECT:", r.get("designation") or r)
    if a.validate:
        return 1 if bad else 0
    Path(a.out).mkdir(parents=True, exist_ok=True)
    json.dump(
        good,
        open(Path(a.out) / "squadrons.json", "w", encoding="utf-8"),
        indent=2,
        sort_keys=True,
    )
    print(f"wrote {Path(a.out) / 'squadrons.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
