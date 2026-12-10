// One place for what the screens share: the loaded data, the engine, the plan of the user,
// and what follows from it (engine outcomes, the map, the questions still open).
import { computed, reactive, shallowRef } from 'vue';
import { lang, translateModel } from './i18n.js';
import modelEn from './i18n/model.en.json';
import { createEngine, fetchJson } from './engine/engine.js';
import { evaluateGroups } from './engine/evaluate.js';
import { questionSections } from './engine/questions.js';
import { buildMap } from './map/buildMap.js';

export const status = reactive({ loaded: false, error: null, engine: '', commit: '', schema: '', laws: 0, assessmentDate: '' });
const rawModel = shallowRef(null);
/** The model in the current language. The engine always runs on the Dutch original. */
export const model = computed(() => (rawModel.value && lang.value === 'en' ? translateModel(rawModel.value, modelEn) : rawModel.value));
export const laws = shallowRef([]);
const engine = shallowRef(null);

const STORE = 'optopkompas-plan';
const saved = (() => {
  try { return JSON.parse(sessionStorage.getItem(STORE)) ?? {}; } catch { return {}; }
})();

/** The plan: answered facts, facts answered with "weet ik niet", and the example it started from. */
// estimates: the user's own answer per criterion of a judgement (true, false or 'skip'). It is kept apart
// from the facts on purpose: an estimate never reaches the engine or the state of a rule; it only feeds
// the likely outcome of that judgement (rule.likely).
export const plan = reactive({ facts: saved.facts ?? {}, skipped: saved.skipped ?? {}, estimates: saved.estimates ?? {}, example: saved.example ?? null, seeded: saved.seeded === true });
// seeded: the estimates of the example plan were filled in once. A plan kept from before the examples
// carried estimates gets them at load; after that the user's own answers (also cleared ones) stay.
const save = () => {
  try { sessionStorage.setItem(STORE, JSON.stringify(plan)); } catch { /* private mode: the plan lives for this page only */ }
};

/** value: true, false or a number answers the fact; 'skip' is "weet ik niet"; null clears it. */
export function setFact(id, value) {
  const def = rawModel.value?.facts.find((f) => f.id === id);
  if (!def) return;
  if (value !== 'skip' && value != null && !validFact(def, value)) return;
  delete plan.facts[id];
  delete plan.skipped[id];
  if (value === 'skip') plan.skipped[id] = true;
  else if (value !== null && value !== undefined && !Number.isNaN(value)) plan.facts[id] = value;
  save();
}

/** The user's own estimate for one criterion: true, false, 'skip' ("weet ik niet") or null to clear it. */
export function setEstimate(id, value) {
  delete plan.estimates[id];
  if (value === true || value === false || value === 'skip') plan.estimates[id] = value;
  save();
}

/** Start from an example plan (its unknown facts stay open; its own estimates are filled in) or from nothing. */
export function startPlan(example = null) {
  plan.facts = Object.fromEntries(Object.entries(example?.facts ?? {}).filter(([, v]) => v !== null && v !== undefined));
  plan.skipped = {};
  plan.estimates = { ...example?.estimates };
  plan.seeded = true;
  plan.example = example?.id ?? null;
  save();
}

function validFact(def, value) {
  return def.type === 'number' ? typeof value === 'number' && Number.isFinite(value) && value >= 0 : typeof value === 'boolean';
}

export async function load() {
  try {
    const [versie, index, m] = await Promise.all([fetchJson('versie.json'), fetchJson('laws/index.json'), fetchJson('model.json')]);
    if (versie.assessment_date !== m.as_of || versie.commit !== m.native_engine_pin || !/^\d{4}-\d{2}-\d{2}$/.test(m.as_of)) throw new Error('Assessment date mismatch');
    if (index.length !== Object.keys(m.native_laws).length || new Set(index.map((l) => l.id)).size !== index.length || index.some((l) => l.sha256 !== m.native_laws[l.id]?.sha256 || l.valid_from !== m.native_laws[l.id]?.version)) throw new Error('Law/model provenance mismatch');
    const e = await createEngine(index);
    if (e.version() !== versie.engine_versie) throw new Error('Engine version mismatch');
    rawModel.value = m;
    plan.facts = Object.fromEntries(m.facts.filter((f) => validFact(f, plan.facts?.[f.id])).map((f) => [f.id, plan.facts[f.id]]));
    plan.skipped = Object.fromEntries(m.facts.filter((f) => plan.skipped?.[f.id] === true && !Object.hasOwn(plan.facts, f.id)).map((f) => [f.id, true]));
    const asked = new Set(m.nodes.flatMap((n) => (n.judgement?.criteria ?? []).filter((c) => c.ask).map((c) => c.id)));
    plan.estimates = Object.fromEntries(Object.entries(plan.estimates ?? {}).filter(([id, v]) => asked.has(id) && [true, false, 'skip'].includes(v)));
    if (!plan.seeded) plan.estimates = { ...m.scenarios.find((s) => s.id === plan.example)?.estimates, ...plan.estimates };
    plan.seeded = true;
    save();
    laws.value = index;
    engine.value = e;
    Object.assign(status, { loaded: true, error: null, engine: e.version(), commit: (versie.commit ?? '').slice(0, 7), schema: versie.schema_hoogste, laws: index.length, assessmentDate: m.as_of });
  } catch (e) {
    status.error = String(e?.message ?? e);
  }
}

export const evaluation = computed(() => (engine.value && rawModel.value ? evaluateGroups(engine.value, rawModel.value, plan.facts, rawModel.value.as_of) : null));
export const map = computed(() => (evaluation.value ? buildMap(model.value, plan.facts, evaluation.value.outputs, laws.value, plan.estimates) : null));
export const sections = computed(() => (map.value ? questionSections(model.value, plan.facts, plan.skipped, evaluation.value.outputs, map.value) : []));
