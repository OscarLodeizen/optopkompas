# Optopkompas

Which rules does a plan to add storeys to a building run into, how do those rules relate, and who decides where the law leaves room? The Optopkompas answers that for one situation: optopping (adding storeys with new homes on an existing building) in Rotterdam. The output is a map, not a verdict.

Live demo: https://optopkompas.vercel.app

> **Snapshot.** A public snapshot of 10 December 2026 of a student research prototype (TU Delft, course EPA221B Societal Challenge Project, Group 10, case "Breaking the Binary"). It is not kept in sync with the team's working copy. Nothing here is legally reviewed, every example plan is fictional, and neither the Ministry of the Interior, the RegelRecht team nor the municipality of Rotterdam has reviewed or endorsed it.

## What it does

1. You describe a plan by answering questions. A question you skip stays unknown; unknown never becomes a pass.
2. Four articles run on the real [RegelRecht](https://github.com/NederlandseDigitaleDienst/regelrecht) engine, in the browser: Bbl 7.10, 2.25 and 2.27(1)(b), and article 17 of the Rotterdam parking policy rule 2025.
3. The map shows the 19 rules in play and the 17 relations between them: policy tension, depends on, discretion, cumulative, reinforces.
4. Where a person decides (for example the municipality, or the owners' association), the map names who decides and on which criteria, quoted from their source. From your own answers it can show a likely outcome, as an estimate and never as a decision.

No language model decides an outcome: the same facts always give the same result.

## What is real and what is not

| Real | Not real, or not checked |
|---|---|
| The RegelRecht engine (version 0.3.0, WebAssembly, in `optopkompas-app/public/wasm/pkg/`) | The example plans A to D, including the height limit and the answers in them |
| The law text, copied with its version from the sources in `sources/` | The logic we added to the four articles: our own reading, drafted with an AI tool, not legally verified |
| The outcomes: computed by the engine each time, law files checked by fingerprint before they load | The relations between rules: written by hand, a policy tension is not a proven legal contradiction |
| | The welstand criteria: quoted from the Rotterdam Kader Optoppen (guidance), not from the Welstandsnota |

Fixed assessment date: 6 December 2026. There are no live law updates.

## Run it

Node.js 24 and npm. No Rust needed.

```sh
cd optopkompas-app
npm ci
npm run dev
```

Open the URL it prints (normally http://localhost:5431). Do not double-click `index.html`: the app checks the fingerprints of the law files and needs localhost or HTTPS. `?lang=en` or the switch in the header gives English.

## Check it

From `optopkompas-app/`:

```sh
npm test
npm run lint
npm run build
```

From the root (Python 3; use `python3` where `python` is missing):

```sh
python -m pip install -r rule-map/integration/requirements-dev.txt
python -m pytest -q tests/test_integrity.py
python tests/run_wasm.py
```

The two `tests/browser_*.py` scripts need Playwright with Chromium; `browser_smoke.py` also needs the built app served on port 5431 (`npm run preview -- --port 5431 --strictPort`).

## Inside the RegelRecht dashboard (optional)

The app can also run as a tab in a local copy of the RegelRecht dashboard. This needs Rust 1.96.0 with the `wasm32-unknown-unknown` target.

```sh
cd optopkompas-app && npm ci && npm run build:portal && cd ..
python regelrecht/native_setup.py install
python regelrecht/native_setup.py verify
python regelrecht/native_setup.py build-ui
python regelrecht/native_setup.py serve
```

Open http://127.0.0.1:7400/optoppen.

## What is where

| Folder | Holds |
|---|---|
| `optopkompas-app/` | The app (Vue, the government design system `@nldd/design-system`, the engine in the browser) |
| `regelrecht/` | Our four articles in the RegelRecht law format, their scenarios, and the installer for the dashboard tab. `staged/` is generated: see its README |
| `rule-map/` | The model of rules, relations and who decides; `integration/build_model.py` generates `integration/data/model.json` |
| `sources/` | The law files and Rotterdam documents the rules are taken from, unchanged |
| `schema/` | The RegelRecht schemas the law files are validated against |
| `tests/` | Checks of the sources, the model and the real engine |
| `vendor/` | The pinned RegelRecht source (commit `43a4be9`) for the dashboard install |

## Licence and third-party material

- Our own code, law files and documentation: EUPL-1.2, see [LICENSE](LICENSE).
- `vendor/regelrecht-upstream.zip` and `optopkompas-app/public/wasm/pkg/`: RegelRecht by the Nederlandse Digitale Dienst, EUPL-1.2 (`vendor/REGELRECHT-LICENSE.txt`). We did not write it.
- `sources/`: laws and municipal documents as published by the Dutch government and the municipality of Rotterdam. They are not ours and not covered by our licence.
- The TU Delft logo in the app belongs to TU Delft.
