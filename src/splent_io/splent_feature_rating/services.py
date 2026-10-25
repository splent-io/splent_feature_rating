import logging

from splent_framework.params import param
from splent_framework.services.BaseService import BaseService

from splent_io.splent_feature_rating.repositories import DatasetRatingRepository
from splent_io.splent_feature_rating.signals import dataset_rated

logger = logging.getLogger(__name__)

VOTES = {"like", "dislike", "none"}


class RatingService(BaseService):
    def __init__(self):
        super().__init__(DatasetRatingRepository())

    @staticmethod
    def _root_id(dataset) -> int:
        return dataset.version_root().id

    def best_rated(self, limit: int = 5) -> list:
        """The public datasets with the best net score: dataset's home
        order "rating" (DATASET_HOME_ORDER)."""
        return self.repository.best_rated(limit)

    def ranked(self, limit: int = 5, *, worst: bool = False) -> list:
        """The panels of statistics' dashboard: (dataset, net score) of the
        best rated public datasets, or the worst rated, among those with at
        least RATING_PANEL_MIN_VOTES votes, so one vote does not make a
        ranking (DC-9)."""
        return self.repository.ranked(
            limit, worst=worst, min_votes=param("rating", "RATING_PANEL_MIN_VOTES")
        )

    def net_score(self, dataset) -> int:
        """Likes minus dislikes of a dataset's lineage: the most liked first
        of explore."""
        counts = self.rating_counts(dataset)
        return counts["likes"] - counts["dislikes"]

    def rating_counts(self, dataset) -> dict:
        """Just the like/dislike counts for a dataset's lineage (no user vote).
        Exposed to templates as the `dataset_rating_counts` global."""
        return self.repository.counts_for(self._root_id(dataset))

    def get_state(self, dataset, user) -> dict:
        """Like/dislike counts for a dataset's lineage plus this user's own vote
        ("like" | "dislike" | None)."""
        root_id = self._root_id(dataset)
        state = self.repository.counts_for(root_id)
        state["my_vote"] = None
        if user is not None and getattr(user, "is_authenticated", False):
            vote = self.repository.get_vote(root_id, user.id)
            if vote is not None:
                state["my_vote"] = "like" if vote.is_like else "dislike"
        return state

    def set_vote(self, dataset, user, vote: str) -> dict:
        """Apply the user's vote ("like"/"dislike" to set it, "none" to clear it)
        and return the fresh state. Announces it so search can stay sorted."""
        if vote not in VOTES:
            raise ValueError(f"vote must be one of {sorted(VOTES)}")

        root = dataset.version_root()
        existing = self.repository.get_vote(root.id, user.id)

        if vote == "none":
            if existing is not None:
                self.repository.delete(existing.id)
        else:
            is_like = vote == "like"
            if existing is None:
                self.repository.create(
                    dataset_id=root.id, user_id=user.id, is_like=is_like
                )
            elif existing.is_like != is_like:
                self.repository.update(existing.id, is_like=is_like)

        self._reindex_lineage(root)
        return self.get_state(dataset, user)

    @staticmethod
    def _reindex_lineage(root) -> None:
        """Announce the change for every version of the lineage, so search
        (which listens) can refresh the like counts behind its 'most liked'
        sort. uvlhub re-indexed here directly. Best effort: a search outage
        must not fail the vote."""
        from flask import current_app

        try:
            for version in root.all_versions():
                dataset_rated.send(current_app._get_current_object(), dataset=version)
        except Exception as exc:  # pragma: no cover - depends on the listeners
            logger.warning(
                "Could not announce rating change of lineage %s: %s", root.id, exc
            )
