"""Behaviour that must never regress, for every aircraft. Sources: Mason and Bruce, via flyingmachines.ru."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import validate as v

ALL = ["sopwith_camel", "nieuport_17", "albatros_d3"]
ROTARIES = ["sopwith_camel", "nieuport_17"]


@pytest.mark.parametrize("slug", ALL)
def test_nose_drops_turning_right_and_rises_turning_left(slug: str) -> None:
    assert v.gyro_moment(slug, 0.5) < -200
    assert v.gyro_moment(slug, -0.5) > 200


@pytest.mark.parametrize("slug", ROTARIES)
def test_rotaries_feel_it_more_than_the_inline_albatros(slug: str) -> None:
    assert abs(v.gyro_moment(slug, 0.5)) > 1.2 * abs(v.gyro_moment("albatros_d3", 0.5))


def test_gate_fails_for_aircraft_without_a_model() -> None:
    assert v.main("no_such_aircraft") == 1


@pytest.mark.parametrize("slug", ALL)
def test_published_performance(slug: str) -> None:
    assert v.main(slug) == 0
