"""Copies the model kit and the specs the game uses into Prototype/game. Run from anywhere after changing Models/."""

import copy
import json
import shutil
from pathlib import Path

HERE = Path(__file__).parent
USED = {
    "camel": "sopwith_camel",
    "albatros": "albatros_d5a",
    "nieuport": "nieuport_17",
    "albatros_d3": "albatros_d3",
    "be2c": "raf_be2c",
    "dfw": "dfw_c5",
    "fe2b": "raf_fe2b",
    "bristol": "bristol_f2b",
    "strutter": "sopwith_1_5_strutter",
    "re8": "raf_re8",
    "spad": "spad_vii",
    "triplane": "sopwith_triplane",
    "dr1": "fokker_dr1",
    "se5a": "raf_se5a",
    "d7": "fokker_d7",
    "dh2": "airco_dh2",
    "albatros_d2": "albatros_d2",
    "nieuport11": "nieuport_11",
    "fokker_e3": "fokker_e3",
    "lvg": "lvg_c2",
    "morane": "morane_p",
    "fokker_e1": "fokker_e1",
    "fokker_e4": "fokker_e4",
    "fb5": "vickers_fb5",
    "morane_l": "morane_l",
    "bristol_scout": "bristol_scout",
    "halberstadt": "halberstadt_d2",
    "roland": "roland_c2",
    "albatros_c1": "albatros_c1",
    "sopwith_baby": "sopwith_baby",
    "albatros_w4": "albatros_w4",
    "brandenburg_w12": "brandenburg_w12",
    "short_184": "short_184",
    "coastal": "coastal_class_blimp",
    "dh5": "airco_dh5",
    "nieuport28": "nieuport_28",
    "spad13": "spad_xiii",
    "fk8": "aw_fk8",
    "dh9": "airco_dh9",
    "breguet": "breguet_14",
    "farman": "farman_f40",
    "caudron_r4": "caudron_r4",
    "aviatik": "aviatik_c1",
    "fokker_d2": "fokker_d2",
    "fokker_d3": "fokker_d3",
    "morane_n": "morane_n",
    "morane_bb": "morane_bb",
    "gotha": "gotha_g5",
    "staaken": "staaken_r6",
    "sl11": "schutte_lanz_e_class",
    "l31": "zeppelin_r_class",
    "be2c_night": "raf_be2c",
    "be2c_bomb": "raf_be2c",
    "balloon": "drachen_balloon",
    "caquot": "caquot_balloon",
}
models = HERE.parent / "Models"
specs = {k: json.loads((models / "specs" / f"{v}.json").read_text(encoding="utf-8")) for k, v in USED.items()}
# 19 Squadron's SPADs were French-built and wore British roundels
specs["spad"]["livery"]["marking"] = "roundel_gb"
# 3 Squadron flew French-built Morane Parasols with British roundels
specs["morane_l"]["livery"]["marking"] = "roundel_gb"
# The French Nieuport 17: same airframe, French cockades, and one synchronised Vickers in place of the Lewis on its rail
french = specs["nieuport_fr"] = copy.deepcopy(specs["nieuport"])
french["livery"]["marking"] = "roundel_fr"
french["livery"].pop("fuselage_mark", None)
french["armament"] = "1 x synchronised Vickers .303"
french["guns"] = [{"x": 1.5, "y": 0, "z": 0.5}]
# The night fighter was flown alone, with the front seat faired over and one Lewis on a fixed upward mounting. Where exactly it sat is an estimate
specs["be2c_bomb"] |= {"crew": 1, "cockpits": specs["be2c_bomb"]["cockpits"][1:], "guns": []}  # the observer stayed at home, so that she could lift the bombs
specs["be2c_night"] |= {"crew": 1, "cockpits": specs["be2c_night"]["cockpits"][1:], "guns": [{"x": 2.62, "z": 1.02, "kind": "lewis", "elev": 50}]}
# The observer of the Aviatik fired backwards past his pilot, from a rail at his side
for gun in specs["aviatik"]["guns"]:
    gun["aft"] = True
specs["aviatik"]["cockpits"].reverse()  # the man in front comes first, so that the last one is the pilot
# The rear gun of the Caudron comes first, because that is where you start
specs["caudron_r4"]["guns"].reverse()
# The British flew Caquots too
specs["caquot"]["livery"]["marking"] = "roundel_gb"
# From the pilot's seat, centreline rails and the glass screen hide everything. The display models keep them.
for spec in specs.values():
    for seat in spec.get("cockpits", []):
        seat.pop("screen", None)
        spec["rods"] = [
            r
            for r in spec.get("rods", [])
            if r.get("node") == "gear"
            or not all(abs(p[1]) < 0.12 and p[2] > seat["z"] and seat["x"] - 1.7 < p[0] < seat["x"] + 0.4 for p in r["pts"])
        ]
rows = ",\n".join(f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in specs.items())
(HERE / "game" / "planes.json").write_text(f"{{\n{rows}\n}}\n", encoding="utf-8")
for name in ("kit.js", "guns.js", "engines.js"):
    shutil.copy(models / "kit" / name, HERE / "game" / name)
print("ok", ", ".join(specs))
