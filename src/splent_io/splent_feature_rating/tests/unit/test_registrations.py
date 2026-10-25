"""What rating registers in the features that read the votes, when the
product has them: the votes and the most liked first in explore, and the
best and worst rated panels in statistics (D17). Each is a stand-in here,
so the registrations are tested whichever release of them a product pins."""

import importlib
from types import SimpleNamespace

import pytest

from splent_io import splent_feature_rating


class Registry(SimpleNamespace):
    """A stand-in for explore's facets and statistics' slots."""

    def __init__(self):
        super().__init__(facets={}, sorts={}, tops={})

    def register_facet(self, key, label, *, field, dataset_value=None, **kwargs):
        self.facets[key] = field

    def register_sort(self, key, label, *clauses, order=100):
        self.sorts[key] = clauses

    def register_top(self, key, title, rows, **kwargs):
        self.tops[key] = rows


@pytest.fixture
def registry(monkeypatch):
    fake = Registry()
    real = importlib.import_module

    def import_module(name, *args):
        if name in (
            "splent_io.splent_feature_explore.facets",
            "splent_io.splent_feature_statistics.slots",
        ):
            return fake
        return real(name, *args)

    monkeypatch.setattr(splent_feature_rating.importlib, "import_module", import_module)
    return fake


def test_the_votes_are_explores_facets_and_the_most_liked_an_order(registry):
    splent_feature_rating._register_facets({"RATING_ALLOW_DISLIKE": True})

    assert registry.facets == {
        "likes": "likes",
        "dislikes": "dislikes",
        "net_likes": "net_likes",
    }
    assert registry.sorts == {
        "most_liked": ({"net_likes": {"order": "desc", "missing": "_last"}},)
    }


def test_without_dislikes_there_is_no_dislikes_facet(registry):
    splent_feature_rating._register_facets({"RATING_ALLOW_DISLIKE": False})

    assert "dislikes" not in registry.facets


def test_the_worst_rated_panel_is_off_unless_the_product_turns_it_on(registry):
    """D17: dislike yes, the public worst rated panel no."""
    splent_feature_rating._register_panels(
        {"RATING_ALLOW_DISLIKE": True, "RATING_WORST_RATED_PANEL": False}
    )
    assert set(registry.tops) == {"best_rated"}

    splent_feature_rating._register_panels(
        {"RATING_ALLOW_DISLIKE": True, "RATING_WORST_RATED_PANEL": True}
    )
    assert set(registry.tops) == {"best_rated", "worst_rated"}


def test_no_worst_rated_panel_without_dislikes(registry):
    splent_feature_rating._register_panels(
        {"RATING_ALLOW_DISLIKE": False, "RATING_WORST_RATED_PANEL": True}
    )

    assert set(registry.tops) == {"best_rated"}


def test_an_explore_without_orders_gets_nothing(monkeypatch):
    """explore 0.4.0 read the votes itself and had no registry of orders."""
    old = SimpleNamespace(register_facet=pytest.fail)
    monkeypatch.setattr(
        splent_feature_rating.importlib, "import_module", lambda name, *a: old
    )

    splent_feature_rating._register_facets({"RATING_ALLOW_DISLIKE": True})


def test_the_defaults_follow_d17():
    import tomllib
    from pathlib import Path

    pyproject = Path(splent_feature_rating.__file__).parents[3] / "pyproject.toml"
    if not pyproject.exists():
        pytest.skip("installed without its pyproject")
    config = tomllib.loads(pyproject.read_text())["tool"]["splent"]["config"]

    assert config["RATING_ALLOW_DISLIKE"] is True
    assert config["RATING_WORST_RATED_PANEL"] is False


def test_the_panels_take_the_dashboards_context_and_a_limit(registry, monkeypatch):
    """statistics' slots call a table's rows with its context and a limit."""
    from splent_io.splent_feature_rating.services import RatingService

    asked = []
    monkeypatch.setattr(
        RatingService,
        "ranked",
        lambda self, limit, worst=False: asked.append((limit, worst)),
    )
    splent_feature_rating._register_panels(
        {"RATING_ALLOW_DISLIKE": True, "RATING_WORST_RATED_PANEL": True}
    )

    registry.tops["best_rated"](object(), 5)
    registry.tops["worst_rated"](object(), 3)

    assert asked == [(5, False), (3, True)]
