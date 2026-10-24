"""Template hooks for splent_feature_rating.

The like/dislike widget of uvlhub's dataset page, in its metadata column
under the file tree, for published datasets.
"""

from flask import render_template

from splent_framework.hooks.template_hooks import register_template_hook
from splent_framework.services.service_locator import service_proxy


def rating_widget(dataset):
    # Only a public dataset is rated (dataset's access policy, DS-2).
    if not service_proxy("DatasetAccessPolicy").is_public(dataset):
        return ""
    return render_template("rating/_rating_widget.html", dataset=dataset)


register_template_hook("dataset.view.meta", rating_widget, order=20)
