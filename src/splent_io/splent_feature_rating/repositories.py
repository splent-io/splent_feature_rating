from splent_framework.repositories.BaseRepository import BaseRepository
from sqlalchemy import case, func

from splent_io.splent_feature_rating.models import DatasetRating


class DatasetRatingRepository(BaseRepository):
    def __init__(self):
        super().__init__(DatasetRating)

    def get_vote(self, dataset_id: int, user_id: int) -> DatasetRating | None:
        return self.model.query.filter_by(
            dataset_id=dataset_id, user_id=user_id
        ).first()

    def counts_for(self, dataset_id: int) -> dict:
        rows = (
            self.session.query(DatasetRating.is_like, func.count())
            .filter(DatasetRating.dataset_id == dataset_id)
            .group_by(DatasetRating.is_like)
            .all()
        )
        by_flag = dict(rows)
        return {
            "likes": int(by_flag.get(True, 0)),
            "dislikes": int(by_flag.get(False, 0)),
        }

    def counts_for_many(self, dataset_ids: list[int]) -> dict[int, dict]:
        result = {ds_id: {"likes": 0, "dislikes": 0} for ds_id in dataset_ids}
        if not dataset_ids:
            return result
        rows = (
            self.session.query(
                DatasetRating.dataset_id, DatasetRating.is_like, func.count()
            )
            .filter(DatasetRating.dataset_id.in_(dataset_ids))
            .group_by(DatasetRating.dataset_id, DatasetRating.is_like)
            .all()
        )
        for dataset_id, is_like, count in rows:
            result[dataset_id]["likes" if is_like else "dislikes"] = int(count)
        return result

    def ranked(self, limit: int, *, worst: bool = False, min_votes: int = 1) -> list:
        """(dataset, net score) of the public datasets with at least
        ``min_votes`` votes: the best scores first, above zero, or with
        ``worst`` the lowest, below zero. The votes are the lineage root's,
        so a dataset here is a root; the newest first between equals."""
        from splent_io.splent_feature_dataset.access import DatasetAccessPolicy
        from splent_io.splent_feature_dataset.models import DataSet

        net = func.sum(case((DatasetRating.is_like, 1), else_=-1))
        return [
            (dataset, int(score))
            for dataset, score in self.session.query(DataSet, net)
            .join(DatasetRating, DatasetRating.dataset_id == DataSet.id)
            .filter(DatasetAccessPolicy.public_clause())
            .group_by(DataSet.id)
            .having(func.count(DatasetRating.id) >= min_votes)
            .having(net < 0 if worst else net > 0)
            .order_by(
                net.asc() if worst else net.desc(),
                DataSet.created_at.desc(),
                DataSet.id.desc(),
            )
            .limit(limit)
            .all()
        ]

    def best_rated(self, limit: int = 5) -> list:
        """The public datasets with the best net score (likes - dislikes),
        among those with a vote, the newest first between equals. The
        votes are the lineage root's, so a dataset here is a root."""
        from splent_io.splent_feature_dataset.access import DatasetAccessPolicy
        from splent_io.splent_feature_dataset.models import DataSet

        net = func.sum(case((DatasetRating.is_like, 1), else_=-1))
        return [
            dataset
            for dataset, _ in self.session.query(DataSet, net)
            .join(DatasetRating, DatasetRating.dataset_id == DataSet.id)
            .filter(DatasetAccessPolicy.public_clause())
            .group_by(DataSet.id)
            .order_by(net.desc(), DataSet.created_at.desc(), DataSet.id.desc())
            .limit(limit)
            .all()
        ]
