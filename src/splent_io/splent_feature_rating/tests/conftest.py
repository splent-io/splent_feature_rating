import pytest

from splent_framework.fixtures.fixtures import *  # noqa: F401,F403

PASSWORD = "secret-123456"


@pytest.fixture
def make_user():
    """Create an active user (call inside an app context)."""
    from splent_io.splent_feature_auth.repositories import UserRepository

    def _make(email="ada@example.com"):
        return UserRepository().create(email=email, password=PASSWORD, active=True)

    return _make


@pytest.fixture
def make_dataset():
    """Create a dataset with its metadata and authors (call inside an app context).

    ``doi=None`` gives a local (unsynchronized) dataset.
    """
    from splent_framework.db import db

    from splent_io.splent_feature_dataset.models import (
        Author,
        DataSet,
        DSMetaData,
        PublicationType,
    )

    def _make(user, doi="10.1234/test1", title="Test dataset", origin=None, **meta):
        ds_meta = DSMetaData(
            title=title,
            description=meta.pop("description", "<p>A <b>test</b> dataset</p>"),
            publication_type=meta.pop(
                "publication_type", PublicationType.JOURNAL_ARTICLE
            ),
            dataset_doi=doi,
            tags=meta.pop("tags", "uvl, test"),
            deposition_id=meta.pop("deposition_id", 42 if doi else None),
            **meta,
        )
        db.session.add(ds_meta)
        db.session.flush()
        db.session.add(
            Author(
                name="Ada Lovelace",
                affiliation="Analytical Engine",
                orcid="0000-0002-1825-0097",
                ds_meta_data_id=ds_meta.id,
            )
        )
        dataset = DataSet(
            user_id=user.id,
            ds_meta_data_id=ds_meta.id,
            feature_model_count=2,
            dataset_origin_id=origin.id if origin else None,
            dataset_version=(origin.dataset_version + 1) if origin else 1,
        )
        db.session.add(dataset)
        db.session.commit()
        return dataset

    return _make


@pytest.fixture
def login(test_client):
    """Sign the test client in with email and password."""

    def _login(email="ada@example.com"):
        test_client.post("/login", data={"email": email, "password": PASSWORD})

    return _login
