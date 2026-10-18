"""RatingService against a real database (ported from uvlhub's rating tests)."""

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
