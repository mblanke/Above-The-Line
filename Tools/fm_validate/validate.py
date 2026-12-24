#!/usr/bin/env python3
"""Flight-model gate: flies each aircraft headless in JSBSim and compares it with published figures.

Where:    repo root, venv active (pip install -r Tools/requirements.txt)
Run:      python Tools/fm_validate/validate.py all | <slug>
Expected: one line per metric; exit 0 only if every metric is measured and within tolerance.
Rollback: writes nothing.

A target with source_ref UNSOURCED, or an aircraft with no model, is reported and FAILS the gate.
"""

from __future__ import annotations

import csv
import math
import sys
from pathlib import Path

import jsbsim

ROOT = Path(__file__).resolve().parents[2]
AIR = ROOT / "Data" / "aircraft"
HZ = 120
FT = 0.3048
KMH = 1.09728  # ft/s to km/h


def clip(v: float, lim: float = 1.0) -> float:
    return max(-lim, min(lim, v))


class Pilot:
    """A simple autopilot. It only touches the stick, rudder and throttle."""

    def __init__(self, slug: str, alt_m: float, kmh: float, throttle: float = 1.0):
        f = jsbsim.FGFDMExec(str(ROOT))
        f.set_debug_level(0)
        f.set_aircraft_path(str(AIR))
        f.set_engine_path(str(AIR / "engine"))
        if not f.load_model(slug):
            raise RuntimeError(f"cannot load {slug}")
        f.set_dt(1 / HZ)
        f["ic/h-sl-ft"] = alt_m / FT
        f["ic/vt-fps"] = kmh / KMH
        f["ic/alpha-deg"] = 3
        f.run_ic()
        f["propulsion/set-running"] = -1
        f["fcs/throttle-cmd-norm"] = throttle
        self.f = f
        self.trim = 0.0

    def step(
        self, theta_cmd: float, phi_cmd: float = 0.0, seconds: float = 1 / HZ
    ) -> None:
        f = self.f
        for _ in range(max(1, round(seconds * HZ))):
            err = theta_cmd - f["attitude/theta-rad"]
            self.trim = clip(self.trim + 1.5 * err / HZ, 0.9)
            f["fcs/elevator-cmd-norm"] = clip(
                -(3.0 * err - 0.8 * f["velocities/q-rad_sec"] + self.trim)
            )
            f["fcs/aileron-cmd-norm"] = clip(
                2.0 * (phi_cmd - f["attitude/phi-rad"])
                - 0.5 * f["velocities/p-rad_sec"]
            )
            f["fcs/rudder-cmd-norm"] = clip(-4.0 * f["aero/beta-rad"])
            f.run()

    def kmh(self) -> float:
        return self.f["velocities/vt-fps"] * KMH

    def alt(self) -> float:
        return self.f["position/h-sl-ft"] * FT


def level_flight(slug: str, alt_m: float) -> Pilot:
    """Fly flat out at constant altitude until speed settles."""
    p = Pilot(slug, max(alt_m, 50), 165)
    target, integ = p.alt(), 0.0
    for _ in range(240 * 10):
        err = target - p.alt()
        integ = clip(integ + err * 0.1 * 0.0004, 0.2)
        p.step(
            clip(0.006 * err - 0.02 * p.f["velocities/h-dot-fps"] * FT + integ, 0.25),
            0,
            0.1,
        )
    if abs(p.alt() - target) > 15:
        raise RuntimeError("did not hold altitude")
    return p


def vmax(slug: str, alt_m: float) -> float:
    return level_flight(slug, alt_m).kmh()


def power(slug: str, alt_m: float) -> float:
    return level_flight(slug, alt_m).f["propulsion/engine/power-hp"]


def climb(slug: str, top_m: float, ias_kmh: float) -> float:
    """Seconds from sea level to top_m holding a constant indicated speed; inf if it cannot."""
    p = Pilot(slug, 20, ias_kmh)
    t, integ = 0.0, 0.08
    while p.alt() < top_m:
        ias = p.f["velocities/vc-kts"] * 1.852
        err = ias - ias_kmh
        integ = clip(integ + err * 0.1 * 0.0008, 0.35)
        p.step(clip(0.008 * err + integ, 0.4), 0, 0.1)
        t += 0.1
        if t > 3000 or p.alt() < 0:
            return math.inf
    return t


def best_climb(slug: str, top_m: float) -> float:
    return min(climb(slug, top_m, v) for v in (95, 100, 105, 110, 115, 120, 125))


def gyro_moment(slug: str, yaw_rate: float) -> float:
    """Total pitching moment (N m, + is nose up) added by the nose swinging at yaw_rate (+ right)."""
    out = []
    for r in (yaw_rate, 0.0):
        p = Pilot(slug, 1000, 150)
        p.step(0.05, 0, 3)
        p.f["ic/h-sl-ft"] = 1000 / FT
        p.f["ic/r-rad_sec"] = r
        p.f.run_ic()
        p.f["propulsion/set-running"] = -1
        p.f.run()
        out.append(p.f["moments/m-total-lbsft"] * 1.35582)
    return out[0] - out[1]


MEASURE = {"power": power, "vmax": vmax, "climb": best_climb}


def measure(slug: str, metric: str) -> float:
    """metric is kind_heightm_unit, such as vmax_3000m_kmh."""
    kind, height, _unit = metric.split("_")
    return MEASURE[kind](slug, float(height.removesuffix("m")))


def main(arg: str = "all") -> int:
    rows = list(csv.DictReader(open(AIR / "validation.csv", encoding="utf-8")))
    if arg != "all":
        rows = [r for r in rows if r["slug"] == arg]
    if not rows:
        print(f"no targets for {arg}")
        return 1
    failed = 0
    print(
        f"{'aircraft':<15}{'metric':<17}{'target':>9}{'flown':>9}{'delta':>8}  result"
    )
    for r in rows:
        slug, metric, tol = r["slug"], r["metric"], float(r["tol_pct"])
        head = f"{slug:<15}{metric:<17}{r['target']:>9}"
        if not (AIR / slug / f"{slug}.xml").exists():
            print(f"{head}{'':>17}  FAIL no flight model")
            failed += 1
            continue
        got = measure(slug, metric)
        delta = 100 * (got / float(r["target"]) - 1)
        ok = abs(delta) <= tol and r["source_ref"] != "UNSOURCED"
        failed += not ok
        print(f"{head}{got:9.1f}{delta:+7.1f}%  {'PASS' if ok else 'FAIL'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "all"))
