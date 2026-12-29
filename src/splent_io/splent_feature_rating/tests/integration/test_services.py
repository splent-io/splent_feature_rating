"""RatingService against a real database."""

from types import SimpleNamespace

import pytest

from splent_io.splent_feature_rating.models import DatasetRating
from splent_io.splent_feature_rating.services import RatingService
from splent_io.splent_feature_rating.signals import dataset_rated


def _anonymous():
    return SimpleNamespace(is_authenticated=False)


def test_set_vote_creates_a_like_and_reports_it_back(
    clean_database, make_user, make_dataset
):
    user = make_user()
    dataset = make_dataset(user)

    state = RatingService().set_vote(dataset, user, "like")

    assert state == {"likes": 1, "dislikes": 0, "my_vote": "like"}


def test_clicking_the_same_vote_again_removes_it(
    clean_database, make_user, make_dataset
):
    user = make_user()
    dataset = make_dataset(user)
    RatingService().set_vote(dataset, user, "like")

    state = RatingService().set_vote(dataset, user, "none")

    assert state == {"likes": 0, "dislikes": 0, "my_vote": None}
    assert DatasetRating.query.count() == 0


def test_switching_from_like_to_dislike_keeps_a_single_row(
    clean_database, make_user, make_dataset
):
    user = make_user()
    dataset = make_dataset(user)
    RatingService().set_vote(dataset, user, "like")

    state = RatingService().set_vote(dataset, user, "dislike")

    assert state["dislikes"] == 1 and state["likes"] == 0
    assert DatasetRating.query.count() == 1


def test_a_vote_counts_for_every_version_of_the_lineage(
    clean_database, make_user, make_dataset
):
    user = make_user()
    other = make_user("other@example.com")
    v1 = make_dataset(user, doi="10.1/v1")
    v2 = make_dataset(user, doi="10.1/v2", origin=v1)

    RatingService().set_vote(v2, user, "like")
    RatingService().set_vote(v1, other, "like")

    assert RatingService().rating_counts(v1) == {"likes": 2, "dislikes": 0}
    assert RatingService().rating_counts(v2) == {"likes": 2, "dislikes": 0}
    assert {r.dataset_id for r in DatasetRating.query.all()} == {v1.id}


def test_get_state_without_a_user_omits_my_vote(
    clean_database, make_user, make_dataset
):
    user = make_user()
    dataset = make_dataset(user)
    RatingService().set_vote(dataset, user, "dislike")

    assert RatingService().get_state(dataset, _anonymous()) == {
        "likes": 0,
        "dislikes": 1,
        "my_vote": None,
    }


def test_set_vote_rejects_an_unknown_value(clean_database, make_user, make_dataset):
    user = make_user()
    with pytest.raises(ValueError):
        RatingService().set_vote(make_dataset(user), user, "love")


def test_set_vote_announces_every_version_of_the_lineage(
    clean_database, make_user, make_dataset
):
    user = make_user()
    v1 = make_dataset(user, doi="10.1/v1")
    v2 = make_dataset(user, doi="10.1/v2", origin=v1)
    seen = []

    def listener(sender, dataset):
        seen.append(dataset.id)

    dataset_rated.connect(listener)
    try:
        RatingService().set_vote(v2, user, "like")
    finally:
        dataset_rated.disconnect(listener)

    assert sorted(seen) == sorted([v1.id, v2.id])


def test_the_best_rated_come_first(clean_database, make_user, make_dataset):
    """dataset's home order "rating" (DATASET_HOME_ORDER)."""
    ada, bob = make_user(), make_user("bob@example.com")
    loved = make_dataset(ada, doi="10.1/loved", title="Loved")
    disliked = make_dataset(ada, doi="10.1/disliked", title="Disliked")
    make_dataset(ada, doi="10.1/unrated", title="Unrated")
    draft = make_dataset(ada, doi=None, title="Draft")
    for voter in (ada, bob):
        RatingService().set_vote(loved, voter, "like")
        RatingService().set_vote(draft, voter, "like")
    RatingService().set_vote(disliked, bob, "dislike")

    best = [dataset.ds_meta_data.title for dataset in RatingService().best_rated()]

    # Only what has a vote, and only what anyone may read.
    assert best == ["Loved", "Disliked"]


def test_the_best_rated_are_dataset_home_order(test_app):
    home = pytest.importorskip("splent_io.splent_feature_dataset.home")
    if not hasattr(home, "register_home_order"):
        pytest.skip("this dataset has no home orders")

    assert "rating" in home._orders


def _votes(dataset, voters, vote):
    for voter in voters:
        RatingService().set_vote(dataset, voter, vote)


def test_the_panels_rank_what_has_enough_votes(
    clean_database, make_user, make_dataset, monkeypatch
):
    """statistics' best and worst rated (DC-9): a dataset needs
    RATING_PANEL_MIN_VOTES votes, the best are above zero and the worst
    below it."""
    from flask import current_app

    monkeypatch.setitem(current_app.config, "RATING_PANEL_MIN_VOTES", 2)
    owner = make_user("owner@example.com")
    voters = [make_user(f"v{i}@example.com") for i in range(3)]
    loved = make_dataset(owner, doi="10.1/loved", title="Loved")
    liked_once = make_dataset(owner, doi="10.1/once", title="Once")
    hated = make_dataset(owner, doi="10.1/hated", title="Hated")
    split = make_dataset(owner, doi="10.1/split", title="Split")
    _votes(loved, voters, "like")
    _votes(liked_once, voters[:1], "like")
    _votes(hated, voters[:2], "dislike")
    _votes(split, voters[:1], "like")
    _votes(split, voters[1:2], "dislike")

    best = [(d.ds_meta_data.title, net) for d, net in RatingService().ranked()]
    worst = [
        (d.ds_meta_data.title, net) for d, net in RatingService().ranked(worst=True)
    ]

    assert best == [("Loved", 3)]
    assert worst == [("Hated", -2)]


def test_the_net_score_of_a_lineage(clean_database, make_user, make_dataset):
    owner, ada, bob = make_user("owner@example.com"), make_user(), make_user("b@x.org")
    v1 = make_dataset(owner, doi="10.1/v1")
    v2 = make_dataset(owner, doi="10.1/v2", origin=v1)
    RatingService().set_vote(v1, ada, "like")
    RatingService().set_vote(v2, bob, "dislike")

    assert RatingService().net_score(v2) == RatingService().net_score(v1) == 0


def test_the_product_s_search_and_statistics_read_the_votes(
    test_client, make_user, make_dataset
):
    """The votes are fields, a facet and an order of the framework's search,
    and a panel of a statistics that has slots, which the dashboard draws."""
    from splent_framework.search import (
        get_search_facet,
        get_search_fields,
        get_search_sort,
    )

    slots = pytest.importorskip("splent_io.splent_feature_statistics.slots")
    if slots.get_top("best_rated") is None:
        pytest.skip("this statistics has none of rating's slots")
    # The neutral app can import statistics, which rating's contract names
    # as optional, without loading it, and then has no dashboard to draw.
    if not any(
        rule.rule == "/statistics"
        for rule in test_client.application.url_map.iter_rules()
    ):
        pytest.skip("the app does not load statistics")

    assert get_search_sort("most_liked") is not None
    assert "net_likes" in get_search_fields("dataset")
    assert get_search_facet("likes").field == "likes"
    assert slots.get_top("worst_rated") is None  # D17
    with test_client.application.app_context():
        owner = make_user("owner@example.com")
        loved = make_dataset(owner, doi="10.1/loved", title="Loved")
        for i in range(3):
            RatingService().set_vote(loved, make_user(f"v{i}@example.com"), "like")

    body = test_client.get("/statistics").get_data(as_text=True)

    assert "Best rated datasets" in body and "Worst rated datasets" not in body
    table = body[body.index("Best rated datasets") :]
    # A list since statistics 0.7.1, a table before.
    end = min(i for i in (table.find("</table>"), table.find("</ol>")) if i >= 0)
    assert "Loved" in table[:end]
