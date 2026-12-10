# Optopkompas application

This is the single maintained user-facing application. See [root instructions](../README.md) for how to run, test and install it in the RegelRecht dashboard.

- `npm ci`; `npm run dev` — local development.
- `npm test`; `npm run lint` — Vitest and NLDD checks.
- `npm run build` — standalone build in `dist/`.
- `npm run build:portal` — embedded build in `dist-portal/` with `/optopkompas/` base.

`predev`, `pretest` and `prebuild` regenerate the runtime law index/model/version from the staged laws and canonical model. The real engine is committed in `public/wasm/pkg/`; source and law hashes are checked. The fixed assessment date comes from `model.as_of`. Hash routes allow static hosting and refresh without rewrites. The native portal uses `?embed=1`; `?lang=nl` or `?lang=en` sets the language. The same browser-side plan is retained in session storage. No external runtime AI call or backend is needed. Search and export are client-side.

The 19 rule nodes include six actual engine outputs from four scoped articles. The other nodes are reported facts, evidence or contextual review areas. The 17 hand-authored relationships are evaluated with three-valued logic; a policy tension is not a proven legal contradiction. The app is unreviewed and never decides permit eligibility.
## Who decides (judgements)

Added 2026-12-09, after an interview with a RegelRecht expert: fixed facts are computed, a human
judgement is not, but the map can say who decides and what they look at.

| Part | Where |
|---|---|
| Data: actors, and per rule who decides, the basis, the criteria as quotes with their source, and a question of ours per criterion | `../rule-map/integration/judgements.py` (into `model.json` through `build_model.py`); English notes and questions in `src/i18n/model.en.json` under `actors` and `judgements` |
| Check that every quote stands in its supplied source | `../rule-map/integration/tests/test_judgements.py` (needs `pdftotext`) |
| `rule.judgement`, `rule.awaits`, `rule.decider`; the count of own estimates; `rule.likely` from `likelyOutcome(judgement, estimates)` | `src/map/judgement.js`, used by `src/map/buildMap.js` |
| The panel in the article sheet: who decides, basis, criteria, own estimate per criterion, the likely outcome with its assumption and reason | `src/components/JudgementPanel.vue` |
| The graph arranged "by regime" or by "who decides" (you report, the engine computes, the authority decides, others decide, not modelled) | `src/components/RelationGraph.vue`, `layoutGraph(..., grouping)` in `src/map/graphLayout.js` |

An own estimate is kept in `plan.estimates`, apart from the facts. It never reaches the engine or
the state of a rule (`tests/judgement.test.js`).

Likely outcome (discretion is shown, not computed): from the own estimates one fixed
rule gives "waarschijnlijk positief" (every question yes), "waarschijnlijk negatief" (at least one
no) or "onzeker" (anything open or "weet ik niet", or no question at all). The panel shows it with
"Schatting bij een normale, redelijke beoordeling. Het besluit ligt bij ...", the assumption of
that judgement (`assumes` in `judgements.py`, our own wording, English in `model.en.json`) and
the questions that drove it. In the graph the box of a judgement shows it once a question is
answered. It is never an engine outcome, a state or a pass, and it has no verdict colour: positive
and negative are neutral, uncertain takes the warning colour.

The criteria for welstand are quoted from the Kader Optoppen (guidance, only for plans inside
that framework). The Welstandsnota Rotterdam 2025, which holds the criteria themselves, is not in
`sources/` yet.

The wide graph keys its columns on `regime_id`, not on the translated regime name, and shrinks its
boxes to 148 px before it falls back to the one-column phone layout. Extra CSS for the graph: the
thick left edge now marks every rule that waits for a person (`.node.awaits`).

## CSS on top of the design system

Only layout the components cannot do (custom CSS is the exception). State 2026-12-09, after the hierarchy pass:

| File | Rule | Why |
|---|---|---|
| `views/MapView.vue` | `.panel { min-height: 100dvh }` | The tab panels never get shorter than the screen, so choosing a tab keeps the scroll position (it jumped 167 px at 1440 px while the new tab rendered). |
| `views/MapView.vue` | `.actions` (flex row, wrap, gap 8), `.tile-n { min-width: 2ch; flex-shrink: 0 }` | The bottom action row; the number of a count tile keeps its width. |
| `views/PlanView.vue` | `.questions { --semantics-forms-fields-gap: var(--primitives-space-24) }` | 24 between questions in this form, so a question and its control read as one group. |
| `views/StartView.vue` | `.example`, `.example-body`, `.go` | Example cards of equal height with the link at the bottom. |
| `components/ArticleSheet.vue`, `components/AboutSheet.vue` | `.content` (flex column, own scroll, padding; no gap), `.tags` in the article sheet | The sheet scrolls inside itself; the spacing between blocks is `nldd-spacer`. |
| `components/RelationList.vue` | `.reason :deep(p)`, `.pair` | Two rule names on one line with the reason under it. |
| `components/RelationGraph.vue` | the graph canvas, boxes, edges and legend | The design system has no graph component. |
| `components/RuleRows.vue` | `.tags` | Tags side by side, stacked on a phone. |

Spacing rhythm: 4-8 inside a group, 16 between related blocks, 32 between sections, set with `nldd-spacer`.
