"""Signals for splent_feature_rating.

dataset-rated is sent for every version of a lineage after a vote changes
its counts; search listens to keep its 'most liked' order current.
"""

from splent_framework.signals.signal_utils import define_signal

dataset_rated = define_signal("dataset-rated", "splent_feature_rating")
