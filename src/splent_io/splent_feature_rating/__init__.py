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


def inject_context_vars(app):
    return {}
