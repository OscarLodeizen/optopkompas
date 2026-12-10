import { describe, expect, it } from 'vitest';
import { DATE, engine, example, laws, loadedIds, model } from './helpers.js';
import { evaluateGroups, paramsFor } from '../src/engine/evaluate.js';

describe('engine and data', () => {
  it('loads both law files under their own id', () => {
    expect(loadedIds).toEqual(laws.map((l) => l.id));
    expect(loadedIds).toHaveLength(2);
    expect(engine.version()).toBe('0.3.0');
  });

  it('law files are the ones the rule model was built on (sha256)', () => {
    for (const l of laws) expect(l.sha256).toBe(model.native_laws[l.id].sha256);
  });

  it('every engine parameter of the model is a parameter of its article, and a fact with a label', () => {
    for (const g of model.engine_groups) {
      const article = laws.find((l) => l.id === g.law_id).articles.find((a) => a.number === g.article);
      expect(g.params.slice().sort()).toEqual(article.parameters.map((p) => p.name).sort());
      for (const p of g.params) expect(model.facts.find((f) => f.id === p)?.label, p).toBeTruthy();
    }
  });

  it('never sends a null fact to the engine', () => {
    const g = model.engine_groups[0];
    expect(paramsFor(g, { asbest_wordt_verwijderd: null, sloopafval_m3: 10 })).toEqual({ sloopafval_m3: 10 });
  });
});

// The fixtures in model.json are what the CLI engine gave when the rule model was built.
describe('example plans give the outcomes recorded in the rule model', () => {
  for (const s of model.scenarios) {
    it(s.label, () => {
      const { outputs } = evaluateGroups(engine, model, example(s.id), DATE);
      for (const [groupId, expected] of Object.entries(s.fixture)) {
        for (const [name, want] of Object.entries(expected)) {
          const got = outputs[name];
          expect(got.group).toBe(groupId);
          if (want !== null && typeof want === 'object') {
            expect(got.unknown, name).toBe(true);
            expect(got.missing, name).toEqual(want.missing.map((m) => m.name));
          } else {
            expect(got.unknown, name).toBe(false);
            expect(got.value, name).toBe(want);
          }
        }
      }
    });
  }

  it('an empty plan gives unknown on every output, each naming its facts', () => {
    const { outputs, groups } = evaluateGroups(engine, model, {}, DATE);
    for (const o of Object.values(outputs)) {
      expect(o.unknown).toBe(true);
      expect(o.missing.length).toBeGreaterThan(0);
    }
    for (const g of Object.values(groups)) expect(g.error).toBeNull();
  });
});
