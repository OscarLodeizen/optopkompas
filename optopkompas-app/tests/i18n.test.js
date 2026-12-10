import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { setLang, translateModel } from '../src/i18n.js';
import { sourceLine } from '../src/labels.js';

const model = JSON.parse(readFileSync(new URL('../../rule-map/integration/data/model.json', import.meta.url)));
const en = JSON.parse(readFileSync(new URL('../src/i18n/model.en.json', import.meta.url)));

describe('English overlay of the model', () => {
  it('covers every rule, relation, question, example plan and regime', () => {
    expect(Object.keys(en.nodes).sort()).toEqual(model.nodes.map((n) => n.id).sort());
    expect(Object.keys(en.relations).sort()).toEqual(model.relations.map((r) => r.id).sort());
    expect(Object.keys(en.facts).sort()).toEqual(model.facts.map((f) => f.id).sort());
    expect(Object.keys(en.scenarios).sort()).toEqual(model.scenarios.map((s) => s.id).sort());
    expect(Object.keys(en.regimes).sort()).toEqual([...new Set(model.nodes.map((n) => n.regime))].sort());
  });
  it('covers every actor, and every note and question of a judgement; the quotes stay Dutch', () => {
    expect(Object.keys(en.actors).sort()).toEqual(Object.keys(model.actors).sort());
    for (const id of Object.keys(model.actors)) expect(en.actors[id].the, id).toBeTruthy();
    const judged = model.nodes.filter((n) => n.judgement);
    expect(Object.keys(en.judgements).sort()).toEqual(judged.map((n) => n.id).sort());
    const t = translateModel(model, en);
    for (const n of judged) {
      const asks = n.judgement.criteria.filter((c) => c.ask).map((c) => c.id);
      expect(Object.keys(en.judgements[n.id].asks).sort(), n.id).toEqual(asks.sort());
      if (n.judgement.note) expect(en.judgements[n.id].note, n.id).toBeTruthy();
      expect(en.judgements[n.id].assumes, n.id).toBeTruthy();
      expect(t.nodes.find((x) => x.id === n.id).judgement.assumes, n.id).toBe(en.judgements[n.id].assumes);
      if (n.judgement.adviser_note) expect(en.judgements[n.id].adviser_note, n.id).toBeTruthy();
      const translated = t.nodes.find((x) => x.id === n.id).judgement;
      expect(translated.criteria.map((c) => c.quote)).toEqual(n.judgement.criteria.map((c) => c.quote));
      for (const c of translated.criteria.filter((x) => x.ask)) expect(c.ask, c.id).toBe(en.judgements[n.id].asks[c.id]);
    }
  });
  it('changes only texts, never ids, facts or conditions', () => {
    const t = translateModel(model, en);
    expect(t.nodes.map((n) => [n.id, n.when, n.sources])).toEqual(model.nodes.map((n) => [n.id, n.when, n.sources]));
    expect(t.scenarios.map((s) => s.facts)).toEqual(model.scenarios.map((s) => s.facts));
    expect(t.nodes.find((n) => n.id === 'housing').title).toBe(en.nodes.housing.title);
  });
});

describe('source line', () => {
  it('translates the Dutch words of an article reference in English only', () => {
    const source = { instrument: 'Bbl', article: '5.1 lid 1 a en lid 2 a' };
    setLang('nl');
    expect(sourceLine(source)).toBe('Bbl, artikel 5.1 lid 1 a en lid 2 a');
    setLang('en');
    expect(sourceLine(source)).toBe('Bbl, article 5.1 paragraph 1 a and paragraph 2 a');
    setLang('nl');
  });
});
