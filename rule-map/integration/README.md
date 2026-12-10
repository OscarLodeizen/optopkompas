# Canonical integration model

Run from the root:

```sh
python -m pip install -r rule-map/integration/requirements-dev.txt
python rule-map/integration/build_model.py
python -m pytest -q tests/test_integrity.py
python tests/run_wasm.py
```

`build_model.py` defines typed facts, rule IDs, source IDs, activation gates, explicit engine-output mappings, reported evidence and relationships. `source_register.py` adds exact source excerpts/hashes or page-specific notes. The JSON is committed and checked for deterministic regeneration. For English, update the overlay in `optopkompas-app/src/i18n/model.en.json` when adding model entries. Scenario facts and expected values are synthetic fixtures, not legal verdicts.

The Vue `evaluateGroups` runs actual legal YAML through RegelRecht. `buildMap` joins outputs with reported/contextual rules using three-valued logic. `questionSections` asks only facts still relevant or already answered. No legal inference is hidden in the presentation layer. The fixed assessment date is 2026-12-06; the corpus is not live. Unknown is never a negative legal decision. The model's relationships are manual analytical propositions, not automatically detected statutory contradictions.
