import importlib

from flask_babel import lazy_gettext as _l
from splent_framework.blueprints.base_blueprint import create_blueprint
from splent_framework.services.service_locator import register_service

from splent_io.splent_feature_rating.services import RatingService

rating_bp = create_blueprint(__name__)


def init_feature(app):
    register_service(app, "RatingService", RatingService)

    def dataset_rating_counts(dataset):
        """The lineage like/dislike counts, for any template (home, My datasets)."""
        try:
            return RatingService().rating_counts(dataset)
        except Exception:
            return {"likes": 0, "dislikes": 0}

    app.add_template_global(dataset_rating_counts, name="dataset_rating_counts")
    _register_home_order()
    _register_facets(app.config)
    _register_panels(app.config)


def _register_home_order():
    """The best rated first, the home order "rating" of dataset
    (DATASET_HOME_ORDER), which the votes are this feature's to give. A
    dataset older than its home orders (0.6.0) ranks its home by itself."""
    try:
        from splent_io.splent_feature_dataset.home import register_home_order
    except ImportError:
        return
    register_home_order("rating", lambda limit: RatingService().best_rated(limit))


def _register_facets(config):
    """The votes, on the search's document of each dataset lineage, and the
    most liked first among the orders the search offers (the framework's
    search registry, which explore and the search feature read)."""
    from splent_framework.search import (
        RANGE,
        integer,
        register_search_facet,
        register_search_field,
        register_search_sort,
    )

    def count(key):
        return lambda dataset: RatingService().rating_counts(dataset)[key]

    register_search_field("dataset", "likes", integer(), value=count("likes"))
    if config.get("RATING_ALLOW_DISLIKE"):
        register_search_field("dataset", "dislikes", integer(), value=count("dislikes"))
    register_search_field(
        "dataset",
        "net_likes",
        integer(),
        value=lambda dataset: RatingService().net_score(dataset),
    )
    register_search_sort(
        "most_liked", _l("Most liked"), ("net_likes", "desc"), order=30
    )
    register_search_facet(
        "likes",
        _l("Likes"),
        field="likes",
        kind=RANGE,
        sources=("dataset",),
        group=_l("Popularity"),
        order=62,
    )


def _register_panels(config):
    """The best rated datasets on statistics' dashboard, and the worst rated
    when RATING_WORST_RATED_PANEL says so (D17: off unless a product turns
    it on, and never without dislikes). statistics is optional."""
    try:
        slots = importlib.import_module("splent_io.splent_feature_statistics.slots")
    except ImportError:
        return
    slots.register_top(
        "best_rated",
        _l("Best rated datasets"),
        lambda context, limit: RatingService().ranked(limit),
        value_label=_l("Score"),
        icon="trending-up",
        badge="text-bg-success",
        order=60,
    )
    if config.get("RATING_ALLOW_DISLIKE") and config.get("RATING_WORST_RATED_PANEL"):
        slots.register_top(
            "worst_rated",
            _l("Worst rated datasets"),
            lambda context, limit: RatingService().ranked(limit, worst=True),
            value_label=_l("Score"),
            icon="trending-down",
            badge="text-bg-danger",
            order=61,
        )


def inject_context_vars(app):
    return {}
