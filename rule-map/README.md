# Relationship model

`integration/build_model.py` and `integration/source_register.py` generate `integration/data/model.json`, the canonical set of project facts, 19 rules, six engine-output bindings, 17 relationships, and for five rules who decides and on which quoted criteria (`integration/judgements.py`). The active Vue app applies the model to real RegelRecht outcomes; no duplicate legacy dashboard or mock execution engine is maintained here. Read `integration/README.md` for regeneration details.
