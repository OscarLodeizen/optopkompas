// The real engine and the real data, loaded in Node the way copy-assets.js put them in public/.
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { evaluateGroups } from '../src/engine/evaluate.js';
import { buildMap } from '../src/map/buildMap.js';
import { questionSections } from '../src/engine/questions.js';

const pub = resolve(import.meta.dirname, '..', 'public');
export const model = JSON.parse(readFileSync(resolve(pub, 'model.json'), 'utf8'));
export const laws = JSON.parse(readFileSync(resolve(pub, 'laws', 'index.json'), 'utf8'));
export const DATE = model.as_of;

const wasm = await import(resolve(pub, 'wasm', 'pkg', 'regelrecht_engine.js'));
wasm.initSync({ module: readFileSync(resolve(pub, 'wasm', 'pkg', 'regelrecht_engine_bg.wasm')) });
export const engine = new wasm.WasmEngine();
export const loadedIds = laws.map((l) => engine.loadLaw(readFileSync(resolve(pub, l.path), 'utf8')));

export const answered = (facts) => Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== null && v !== undefined));
export const example = (id) => answered(model.scenarios.find((s) => s.id === id).facts);

/** Everything the screens derive from a plan. */
export function derive(facts, skipped = {}, estimates = {}) {
  const evaluation = evaluateGroups(engine, model, facts, DATE);
  const map = buildMap(model, facts, evaluation.outputs, laws, estimates);
  const sections = questionSections(model, facts, skipped, evaluation.outputs, map);
  return { evaluation, map, sections };
}
