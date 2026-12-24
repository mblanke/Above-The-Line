"""Behaviour that must never regress. Sources: Mason and Bruce, via flyingmachines.ru."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import validate as v

SLUG = "sopwith_camel"


def test_nose_drops_turning_right_and_rises_turning_left() -> None:
    assert v.gyro_moment(SLUG, 0.5) < -500
    assert v.gyro_moment(SLUG, -0.5) > 500


def test_gyro_vanishes_without_yaw() -> None:
    assert abs(v.gyro_moment(SLUG, 0.0)) < 1


def test_gate_fails_for_aircraft_without_a_model(capsys) -> None:
    assert v.main("no_such_aircraft") == 1


def test_published_performance() -> None:
    assert v.main(SLUG) == 0
