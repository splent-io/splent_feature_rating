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
    """The votes, on explore's document of each lineage, and the most
    liked first among its orders. explore is optional, and a release of it
    older than 0.5.0 read the votes itself and has no orders to register."""
    try:
        explore = importlib.import_module("splent_io.splent_feature_explore.facets")
    except ImportError:
        return
    if not hasattr(explore, "register_sort"):
        return

    def count(key):
        return lambda dataset: RatingService().rating_counts(dataset)[key]

    explore.register_facet("likes", None, field="likes", dataset_value=count("likes"))
    if config.get("RATING_ALLOW_DISLIKE"):
        explore.register_facet(
            "dislikes", None, field="dislikes", dataset_value=count("dislikes")
        )
    explore.register_facet(
        "net_likes",
        None,
        field="net_likes",
        dataset_value=lambda dataset: RatingService().net_score(dataset),
    )
    explore.register_sort(
        "most_liked",
        _l("Most liked"),
        {"net_likes": {"order": "desc", "missing": "_last"}},
        order=30,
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
