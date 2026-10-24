# splent_feature_rating

The `rating` feature of a [SPLENT](https://splent.io) product line.

A SPLENT feature is a Python package that a product composes with others:
its models, routes, services, templates and hooks are registered when the
product starts. What this feature provides and requires is listed in the
`[tool.splent.contract]` section of `pyproject.toml`, which
`splent feature:contract --write` keeps in sync with the source.

## Use it in a product

```bash
splent feature:add splent_feature_rating
```

## The best rated first on the home page

dataset's home section puts first the datasets `DATASET_HOME_ORDER` says,
and `rating`, the best rated, is this feature's: it registers that order
(dataset's `register_home_order`, dataset 0.6.0 and later), the public
datasets with the best net score among those with a vote. The SPL's model
asks `home_most_rated => rating`, so a product that chooses it has this
feature.

## Develop

```bash
splent feature:test splent_feature_rating
splent feature:contract splent_feature_rating
```

## Release

```bash
splent feature:release splent_feature_rating --dry-run --bump patch
splent feature:release splent_feature_rating
```

The first command rehearses the release and changes nothing. The second
publishes it to the git forge and to PyPI, and a PyPI version is permanent.
