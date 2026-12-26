from silo_app.augmecon import augmecon2
from silo_app.model import Model, build_instance, METRICS
from silo_app.stochastic import scenarios, two_stage


def test_two_stage_extremes_match_logic():
    sure = two_stage(scenarios(purchases=((1.5e6, 1.0),), p_done=1.0))
    one = Model(build_instance(7, supply_factor=1.5e6 / build_instance(7).supply.sum())).solve(gap=2e-3)
    assert sure["feasible"] and abs(sure["expected_cost"] / one["metrics"]["cost"] - 1) < 5e-3
    mixed = two_stage(scenarios())
    assert mixed["feasible"] and 0 < len(mixed["keys"]) < 20


def test_augmecon_points_respect_grid_and_are_feasible():
    pts, st = augmecon2(Model(build_instance(7)), grid=(3, 2, 1), time_limit=20)
    assert len(pts) > 4 and st["solves"] + st["bypassed"] <= st["points"]
    assert all(r["feasible"] and all(r["metrics"][m] >= 0 for m in METRICS) for _, r in pts)
