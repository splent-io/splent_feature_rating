"""Functional tests for splent_feature_rating (ported from uvlhub)."""

from pathlib import Path

import pytest

OWNER = "owner@example.com"


def _published(test_client, make_user, make_dataset, doi="10.1234/test1"):
    """A dataset of OWNER's, and ada, who rates it."""
    with test_client.application.app_context():
        make_user()
        return make_dataset(make_user(OWNER), doi=doi).id


def test_posting_a_vote_requires_authentication(test_client, make_user, make_dataset):
    dataset_id = _published(test_client, make_user, make_dataset)

    response = test_client.post(f"/datasets/{dataset_id}/rating", json={"vote": "like"})

    assert response.status_code == 302


def test_full_vote_cycle_over_http(test_client, make_user, make_dataset, login):
    dataset_id = _published(test_client, make_user, make_dataset)
    login()
    url = f"/datasets/{dataset_id}/rating"

    assert test_client.post(url, json={"vote": "like"}).get_json()["my_vote"] == "like"
    assert test_client.get(url).get_json() == {
        "likes": 1,
        "dislikes": 0,
        "my_vote": "like",
    }
    assert test_client.post(url, json={"vote": "none"}).get_json()["likes"] == 0


def test_get_rating_is_public(test_client, make_user, make_dataset):
    dataset_id = _published(test_client, make_user, make_dataset)

    assert test_client.get(f"/datasets/{dataset_id}/rating").get_json() == {
        "likes": 0,
        "dislikes": 0,
        "my_vote": None,
    }


def test_a_draft_dataset_cannot_be_rated(test_client, make_user, make_dataset, login):
    dataset_id = _published(test_client, make_user, make_dataset, doi=None)
    # The one who may read a draft: its owner.
    login(OWNER)

    assert test_client.get(f"/datasets/{dataset_id}/rating").status_code == 403
    assert (
        test_client.post(
            f"/datasets/{dataset_id}/rating", json={"vote": "like"}
        ).status_code
        == 403
    )


def test_an_unknown_vote_value_is_rejected(test_client, make_user, make_dataset, login):
    dataset_id = _published(test_client, make_user, make_dataset)
    login()

    assert (
        test_client.post(
            f"/datasets/{dataset_id}/rating", json={"vote": "meh"}
        ).status_code
        == 400
    )


def test_view_page_embeds_the_rating_widget(test_client, make_user, make_dataset):
    dataset_id = _published(test_client, make_user, make_dataset)

    body = test_client.get("/doi/10.1234/test1/").data.decode()

    assert 'id="dataset-rating"' in body
    # The vote goes through SPLENT.json, which posts the page's CSRF token,
    # to the address the template names.
    assert f'data-url="/datasets/{dataset_id}/rating"' in body


def test_the_widget_runs_the_bundle_and_no_inline_script(
    test_client, make_user, make_dataset
):
    """SD-01: the widget's script is the feature's bundle, a module that
    takes Bootstrap from the shell (a peerDependency)."""
    _published(test_client, make_user, make_dataset)

    body = test_client.get("/doi/10.1234/test1/").data.decode()
    widget = body[body.index('id="dataset-rating"') :]
    widget = widget[: widget.index("</script>")]

    assert '<script type="module" src="/rating/dist/rating.bundle.js' in widget
    assert "<script>" not in widget


def test_the_widget_draws_thumbs_and_names_each_vote(
    test_client, make_user, make_dataset
):
    _published(test_client, make_user, make_dataset)

    body = test_client.get("/doi/10.1234/test1/").data.decode()
    widget = body[body.index('id="dataset-rating"') :]
    widget = widget[: widget.index("<script")]

    assert "splent-icon-thumbs-up" in widget
    assert "splent-icon-thumbs-down" in widget
    assert '<span class="visually-hidden">Like this dataset, likes:</span>' in widget
    assert (
        '<span class="visually-hidden">Dislike this dataset, dislikes:</span>' in widget
    )
    assert widget.count('aria-pressed="false"') == 2
    assert '<label class="form-label small fw-bold' in widget


def test_home_page_shows_the_rating_counters(test_client, make_user, make_dataset):
    # The home page is public's, where dataset draws its top datasets.
    if not any(
        rule.rule == "/" for rule in test_client.application.url_map.iter_rules()
    ):
        pytest.skip("the app has no home page")
    _published(test_client, make_user, make_dataset)

    body = test_client.get("/").data.decode()

    assert 'title="Community rating"' in body


def test_its_owner_cannot_rate_a_dataset(test_client, make_user, make_dataset, login):
    """DC-9: the votes are others' (DM-8 drops the owners' votes 2.12 kept)."""
    dataset_id = _published(test_client, make_user, make_dataset)
    login(OWNER)

    response = test_client.post(f"/datasets/{dataset_id}/rating", json={"vote": "like"})

    assert response.status_code == 403
    assert test_client.get(f"/datasets/{dataset_id}/rating").get_json()["likes"] == 0
    body = test_client.get("/doi/10.1234/test1/").data.decode()
    assert 'data-own="true"' in body


def test_a_hub_without_dislikes_refuses_one_and_draws_none(
    test_client, make_user, make_dataset, login, monkeypatch
):
    monkeypatch.setitem(test_client.application.config, "RATING_ALLOW_DISLIKE", False)
    dataset_id = _published(test_client, make_user, make_dataset)
    login()
    url = f"/datasets/{dataset_id}/rating"

    assert test_client.post(url, json={"vote": "dislike"}).status_code == 400
    assert test_client.post(url, json={"vote": "like"}).status_code == 200
    body = test_client.get("/doi/10.1234/test1/").data.decode()
    widget = body[body.index('id="dataset-rating"') :]
    assert 'data-vote="like"' in widget
    assert 'data-vote="dislike"' not in widget[: widget.index("<script")]


def test_dislikes_are_taken_by_default(test_client, make_user, make_dataset, login):
    """D17: dislike, yes."""
    dataset_id = _published(test_client, make_user, make_dataset)
    login()

    answer = test_client.post(
        f"/datasets/{dataset_id}/rating", json={"vote": "dislike"}
    )

    assert answer.get_json()["dislikes"] == 1


SCRIPT = Path(__file__).resolve().parents[2] / "assets" / "js" / "scripts.js"


def test_the_widget_takes_its_words_from_the_template(
    test_client, make_user, make_dataset
):
    """They were English in the script, whatever the page's language; the
    template translates them and hands them over in data-text-*."""
    _published(test_client, make_user, make_dataset)

    body = test_client.get("/doi/10.1234/test1/").data.decode()
    widget = body[body.index('id="dataset-rating"') :]
    widget = widget[: widget.index("<script")]

    assert 'data-text-failed="Could not save your vote. Try again."' in widget
    assert 'data-text-sign-in-to-vote="Sign in to vote"' in widget
    assert "Could not save your vote" not in SCRIPT.read_text()
