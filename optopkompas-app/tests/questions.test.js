import { describe, expect, it } from 'vitest';
import { derive, example, laws, model } from './helpers.js';
import { GATE_FACTS, openCount } from '../src/engine/questions.js';

const open = (sections, id) => sections.find((s) => s.id === id)?.questions.filter((q) => q.open).map((q) => q.fact.id) ?? [];
const asked = (sections) => sections.flatMap((s) => s.questions.map((q) => q.fact.id));

describe('question flow', () => {
  it('gate facts are facts of the model and parameters of no law file', () => {
    const params = new Set(laws.flatMap((l) => l.articles.flatMap((a) => a.parameters.map((p) => p.name))));
    for (const g of GATE_FACTS) {
      expect(model.facts.some((f) => f.id === g), g).toBe(true);
      expect(params.has(g), g).toBe(false);
    }
  });

  it('an empty plan asks the gate facts first, then what the engine names as missing, in its order', () => {
    const { sections, evaluation } = derive({});
    expect(sections[0].id).toBe('gate');
    expect(open(sections, 'gate')).toEqual(GATE_FACTS);
    expect(open(sections, 'B25')).toEqual(evaluation.outputs.bbl_225_aanwijzingscriterium_met_dak.missing);
    expect(open(sections, 'P17')).toEqual(evaluation.outputs.art17_optopping_voorwaarden_gemeld.missing);
    // Bbl 7.10 waits for "is something demolished", Bbl 2.27 for the outcome of 2.25.
    expect(sections.find((s) => s.id === 'B7')).toBeUndefined();
    expect(sections.find((s) => s.id === 'B27')).toBeUndefined();
  });

  it('demolition yes brings the questions of Bbl 7.10 lid 1; the notice period follows once a notice is needed', () => {
    const a = derive({ demolition: true });
    expect(open(a.sections, 'B7')).toEqual(['asbest_wordt_verwijderd', 'sloopafval_m3', 'uitzondering_vierde_lid_van_toepassing']);
    const b = derive({ demolition: true, asbest_wordt_verwijderd: true, uitzondering_vierde_lid_van_toepassing: false });
    expect(open(b.sections, 'B7')).toEqual(['verkorte_termijn_tweede_lid_van_toepassing']);
    // Waste volume is no longer needed: asbestos already settles the notice.
    expect(b.sections.find((s) => s.id === 'B7').settled).toBe(1);
  });

  it('demolition no asks nothing about Bbl 7.10', () => {
    expect(derive({ demolition: false }).sections.find((s) => s.id === 'B7')).toBeUndefined();
  });

  it('"weet ik niet" leaves the fact out of the engine call and is not asked again', () => {
    const facts = { demolition: true };
    const { sections, evaluation, map } = derive(facts, { asbest_wordt_verwijderd: true });
    expect(open(sections, 'B7')).toEqual(['sloopafval_m3', 'uitzondering_vierde_lid_van_toepassing']);
    expect(asked(sections)).toContain('asbest_wordt_verwijderd');
    expect(evaluation.outputs.sloopmelding_vereist.missing).toContain('asbest_wordt_verwijderd');
    expect(map.rules.find((r) => r.id === 'demolition').state).toBe('unknown');
  });

  it('one false fact settles art. 17: the other questions are no longer needed', () => {
    const { sections, evaluation } = derive({ parking_policy_applies: false });
    expect(evaluation.outputs.art17_optopping_voorwaarden_gemeld).toMatchObject({ unknown: false, value: false });
    expect(open(sections, 'P17')).toEqual([]);
    expect(sections.find((s) => s.id === 'P17').settled).toBe(6);
  });

  it('art. 17 lid 2 (the substantiation) is asked once the conditions of lid 1 are reported', () => {
    const facts = { parking_policy_applies: true, residential_optopping: true, parking_shortfall: true, discounts_insufficient: true, onsite_impossible: true, alternative_impossible: true };
    expect(open(derive(facts).sections, 'P17')).toEqual(['parking_justification']);
  });

  it('reported findings are asked while a rule or relation can still use them', () => {
    const start = derive({});
    // Height and plan conflicts switch on the BOPA rule and two relations; always asked.
    expect(open(start.sections, 'reported')).toEqual(expect.arrayContaining(['height_conflict', 'other_plan_conflict', 'bopa_confirmed', 'welstand_issue', 'ecology_risk', 'neighbour_issue']));
    // VvE consent only matters when the building is split in apartment rights.
    expect(open(start.sections, 'reported')).toContain('vve_consent');
    expect(asked(derive({ vve: false }).sections)).not.toContain('vve_consent');
    // No new dwellings: the Kader Optoppen facts are not asked.
    const none = asked(derive({ new_dwellings: false }).sections);
    expect(none).not.toContain('flat_roof_complex');
    expect(none).not.toContain('max_two_storeys');
  });

  it('the reported findings are the facts of the model that are in no law file and no gate', () => {
    const params = new Set(model.engine_groups.flatMap((g) => g.params));
    const all = new Set(asked(derive({}).sections).concat(asked(derive({ demolition: true, new_dwellings: true, vve: true, national_monument: false }).sections)));
    const reported = model.facts.map((f) => f.id).filter((id) => !params.has(id) && !GATE_FACTS.includes(id));
    // All reported facts must be reachable.
    expect(reported.filter((id) => !all.has(id))).toEqual([]);
  });

  it('plan A leaves nothing open; plan C ends with its unknowns named', () => {
    expect(openCount(derive(example('overlap')).sections)).toBe(0);
    const c = derive(example('unknown'));
    expect(openCount(c.sections)).toBeGreaterThan(0);
    expect(open(c.sections, 'B7')).toEqual(['asbest_wordt_verwijderd']);
    expect(open(c.sections, 'B25')).toEqual(['bouwactiviteit_met_dak']);
  });

  it('answering everything the flow asks ends the flow', () => {
    let facts = {};
    for (let i = 0; i < 60; i += 1) {
      const next = derive(facts).sections.flatMap((s) => s.questions).find((q) => q.open);
      if (!next) break;
      facts = { ...facts, [next.fact.id]: next.fact.type === 'number' ? 12 : true };
    }
    expect(openCount(derive(facts).sections)).toBe(0);
  });
});
