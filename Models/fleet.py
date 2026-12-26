"""Collects every spec into Models/hangar/fleet.json and writes Models/FLEET.md. Run from the repo root."""

import json
import shutil
from pathlib import Path

HERE = Path(__file__).parent
fleet = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((HERE / "specs").glob("*.json"))]
lines = ",\n".join(json.dumps(a, ensure_ascii=False, separators=(",", ":")) for a in fleet)
(HERE / "hangar" / "fleet.json").write_text(f"[\n{lines}\n]\n", encoding="utf-8")
rows = ["# Fleet", "", f"{len(fleet)} types. Written by `Models/fleet.py`; edit the specs, not this file.", ""]
for nation in sorted({a["nation"] for a in fleet}):
    rows += [f"## {nation}", "", "| Type | Role | From | Confidence | Spec |", "|---|---|---|---|---|"]
    for a in sorted((a for a in fleet if a["nation"] == nation), key=lambda a: a["service_from"]):
        rows.append(f"| {a['name']} | {a['role']} | {a['service_from']} | {a['confidence']} | `{a['slug']}` |")
    rows.append("")
for name in ("kit.js", "guns.js", "engines.js"):
    shutil.copy(HERE / "kit" / name, HERE / "hangar" / name)
(HERE / "FLEET.md").write_text("\n".join(rows), encoding="utf-8")
print(len(fleet), {c: sum(a["confidence"] == c for a in fleet) for c in ("good", "fair", "low")})
