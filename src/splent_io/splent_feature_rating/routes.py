from flask import jsonify, request
from flask_login import current_user
from splent_framework.services.service_locator import service_proxy

from splent_io.splent_feature_auth.decorators import login_required
from splent_io.splent_feature_rating import rating_bp

dataset_service = service_proxy("DataSetService")
rating_service = service_proxy("RatingService")
# Who may read a dataset, and which ones are public (DS-2).
dataset_access = service_proxy("DatasetAccessPolicy")


def _ratable_or_error(dataset_id):
    # A dataset the caller may not read is not there (404); one they may
    # read but nobody else may, a draft of their own, is not rated yet.
    dataset = dataset_access.readable_or_404(dataset_service.get_or_404(dataset_id))
    if not dataset_access.is_public(dataset):
        return None, (
            jsonify({"error": "Only published datasets (with a DOI) can be rated."}),
            403,
        )
    return dataset, None


@rating_bp.route("/datasets/<int:dataset_id>/rating", methods=["GET"])
def get_rating(dataset_id):
    dataset, error = _ratable_or_error(dataset_id)
    if error:
        return error
    return jsonify(rating_service.get_state(dataset, current_user))


@rating_bp.route("/datasets/<int:dataset_id>/rating", methods=["POST"])
@login_required
def set_rating(dataset_id):
    dataset, error = _ratable_or_error(dataset_id)
    if error:
        return error

    payload = request.get_json(silent=True) or request.form
    vote = (payload.get("vote") or "").strip().lower()
    if vote not in {"like", "dislike", "none"}:
        return jsonify({"error": "vote must be 'like', 'dislike' or 'none'"}), 400

    return jsonify(rating_service.set_vote(dataset, current_user, vote))
