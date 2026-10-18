"""Template hooks for splent_feature_rating.

The like/dislike widget of uvlhub's dataset page, in its metadata column
under the file tree, for published datasets.
"""

from flask import render_template

from splent_framework.hooks.template_hooks import register_template_hook


def rating_widget(dataset):
    if not (dataset.ds_meta_data and dataset.ds_meta_data.dataset_doi):
        return ""
    return render_template("rating/_rating_widget.html", dataset=dataset)


register_template_hook("dataset.view.meta", rating_widget, order=20)
