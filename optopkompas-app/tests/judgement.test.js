import { describe, expect, it } from 'vitest';
import { derive, example, model } from './helpers.js';
import { DECIDERS, LIKELY, estimable, likelyOutcome, tally } from '../src/map/judgement.js';

const by = (map) => Object.fromEntries(map.rules.map((r) => [r.id, r]));

describe('judgements in the model', () => {
  it('every rule where an authority or a private party decides says who, on which basis', () => {
    for (const n of model.nodes.filter((x) => ['discretion', 'open_norm', 'private'].includes(x.kind))) {
      expect(n.judgement, n.id).toBeTruthy();
      expect(n.judgement.decides.length, n.id).toBeGreaterThan(0);
      for (const a of [...n.judgement.decides, ...n.judgement.advised_by]) expect(model.actors[a], a).toBeTruthy();
      expect(model.sources[n.judgement.basis], n.id).toBeTruthy();
    }
  });
  it('every criterion is a quote with a source; a criterion id is used once', () => {
    const criteria = model.nodes.flatMap((n) => n.judgement?.criteria ?? []);
    expect(criteria.length).toBeGreaterThan(0);
    for (const c of criteria) {
      expect(c.quote.trim(), c.id).not.toBe('');
      expect(model.sources[c.source], c.id).toBeTruthy();
    }
    expect(new Set(criteria.map((c) => c.id)).size).toBe(criteria.length);
  });
});

describe('plan A: who decides', () => {
  const { map } = derive(example('overlap'));
  const rules = by(map);

  it('welstand waits for the competent authority, with the committee as possible adviser and quoted criteria', () => {
    expect(rules.welstand).toMatchObject({ awaits: true, decider: 'authority', state: 'not_modelled' });
    expect(rules.welstand.judgement.decides.map((a) => a.id)).toEqual(['bevoegd_gezag']);
    expect(rules.welstand.judgement.advisedBy.map((a) => a.id)).toEqual(['adviescommissie']);
    expect(rules.welstand.judgement.basis.instrument).toBe('Omgevingsplan Rotterdam');
    expect(rules.welstand.judgement.criteria.every((c) => c.source?.instrument)).toBe(true);
  });
  it('a rule the engine computes without a judgement is in the engine column, apartment rights with the owners', () => {
    expect(rules.demolition).toMatchObject({ awaits: false, decider: 'engine', judgement: null });
    expect(rules.vve).toMatchObject({ awaits: true, decider: 'private' });
    expect(rules.neighbours).toMatchObject({ awaits: true, decider: 'private' });
    expect(rules.height.decider).toBe('not_modelled');
    for (const r of map.rules) expect(DECIDERS, r.id).toContain(r.decider);
  });
  it('welstand is tied to the omgevingsplan activity (art. 6.36 lid 1), also without a reported objection', () => {
    const { map: quiet } = derive({ ...example('overlap'), welstand_issue: false });
    expect(quiet.relations.find((r) => r.id === 'r17')).toMatchObject({ type: 'depends_on', state: 'holds' });
  });
});

describe('a rule the engine computes stays in the engine column', () => {
  it('the parking deviation shows an engine value, so it is not listed as what the authority decided; it still waits for the authority', () => {
    const { map } = derive(example('overlap'));
    expect(by(map).parking_deviation).toMatchObject({ state: 'outcome', decider: 'engine', awaits: true });
    expect(by(map).schedule).toMatchObject({ decider: 'engine', judgement: null, discretion: true });
  });
});

describe('plan B: a judgement that is not in play does not wait', () => {
  it('the parking deviation is unknown or off, so it does not wait for the authority yet', () => {
    const { map } = derive(example('boundary'));
    const deviation = by(map).parking_deviation;
    expect(deviation.judgement).toBeTruthy();
    expect(deviation.awaits).toBe(false);
  });
});

describe('own estimate', () => {
  const { map } = derive(example('overlap'));
  const welstand = by(map).welstand.judgement;
  const asked = welstand.criteria.filter((c) => c.ask).map((c) => c.id);

  it('counts the answers per kind and leaves the rest open', () => {
    expect(tally(welstand, {})).toEqual({ asked: asked.length, yes: 0, no: 0, unsure: 0, open: asked.length });
    expect(tally(welstand, { [asked[0]]: true, [asked[1]]: false, [asked[2]]: 'skip', other: true })).toEqual({ asked: asked.length, yes: 1, no: 1, unsure: 1, open: asked.length - 3 });
  });
  it('changes no state: the same facts give the same rules and relations whatever the estimates are', () => {
    // An estimate only feeds rule.likely; an estimate id is not read as a fact either.
    const no = Object.fromEntries(asked.map((id) => [id, false]));
    const withEstimates = derive({ ...example('overlap'), ...no }, {}, no).map;
    expect(withEstimates.rules.map((r) => [r.id, r.awaits, r.decider, r.discretion])).toEqual(map.rules.map((r) => [r.id, r.awaits, r.decider, r.discretion]));
    expect(withEstimates.rules.map((r) => [r.id, r.state, r.value])).toEqual(map.rules.map((r) => [r.id, r.state, r.value]));
    expect(withEstimates.relations.map((r) => [r.id, r.state])).toEqual(map.relations.map((r) => [r.id, r.state]));
  });
});

describe('likely outcome', () => {
  const { map } = derive(example('overlap'));
  const rules = by(map);
  const welstand = rules.welstand.judgement;
  const asked = welstand.criteria.filter((c) => c.ask).map((c) => c.id);
  const all = (value) => Object.fromEntries(asked.map((id) => [id, value]));

  it('every asked criterion yes: likely positive, driven by all of them', () => {
    expect(likelyOutcome(welstand, all(true))).toMatchObject({ outcome: 'likely_positive', because: asked, asked: asked.length, answered: asked.length });
  });
  it('one no: likely negative, driven by that criterion, also when others are open or unsure', () => {
    expect(likelyOutcome(welstand, { ...all(true), [asked[1]]: false })).toMatchObject({ outcome: 'likely_negative', because: [asked[1]] });
    expect(likelyOutcome(welstand, { [asked[0]]: 'skip', [asked[1]]: false })).toMatchObject({ outcome: 'likely_negative', because: [asked[1]] });
  });
  it('one unsure or one open: uncertain, never likely positive (unknown stays unknown)', () => {
    expect(likelyOutcome(welstand, { ...all(true), [asked[2]]: 'skip' })).toMatchObject({ outcome: 'uncertain', because: [asked[2]] });
    const { [asked[0]]: _open, ...rest } = all(true);
    expect(likelyOutcome(welstand, rest)).toMatchObject({ outcome: 'uncertain', because: [asked[0]] });
  });
  it('nothing answered: uncertain, driven by every question', () => {
    expect(likelyOutcome(welstand, {})).toMatchObject({ outcome: 'uncertain', because: asked, answered: 0 });
    expect(likelyOutcome(welstand)).toMatchObject({ outcome: 'uncertain' });
  });
  it('criteria without a question, or no criteria: uncertain, whatever the estimates say', () => {
    const noQuestion = rules.parking_deviation.judgement;
    expect(noQuestion.criteria.length).toBeGreaterThan(0);
    expect(likelyOutcome(noQuestion, Object.fromEntries(noQuestion.criteria.map((c) => [c.id, true])))).toMatchObject({ outcome: 'uncertain', because: [], asked: 0 });
    expect(likelyOutcome(rules.vve.judgement, { anything: true })).toMatchObject({ outcome: 'uncertain', because: [], asked: 0 });
  });
  it('same input, same output; an answer to another judgement does not count; no judgement, no outcome', () => {
    const estimates = { ...all(true), b_bezonning: false, other: false };
    expect(likelyOutcome(welstand, estimates)).toEqual(likelyOutcome(welstand, { ...estimates }));
    expect(likelyOutcome(welstand, estimates).outcome).toBe('likely_positive');
    expect(likelyOutcome(null, estimates)).toBeNull();
  });
  it('carries the stated assumption of a normal, reasonable judgement', () => {
    for (const r of map.rules.filter((x) => x.judgement)) expect(likelyOutcome(r.judgement, {}).assumes.trim(), r.id).not.toBe('');
  });
});

describe('example plans', () => {
  const plans = model.scenarios.filter((s) => Object.values(s.facts).some((v) => v !== null));
  it('there are four, and each answers every question with yes or no', () => {
    const asked = model.nodes.flatMap((n) => (n.judgement?.criteria ?? []).filter((c) => c.ask).map((c) => c.id));
    expect(plans.length).toBe(4);
    for (const s of plans) {
      expect(Object.keys(s.estimates).sort(), s.id).toEqual([...asked].sort());
      for (const v of Object.values(s.estimates)) expect(typeof v, s.id).toBe('boolean');
    }
  });
  it('so every judgement with questions has a full likely outcome, never "uncertain"; both outcomes occur', () => {
    const seen = new Set();
    for (const s of plans) {
      const { map } = derive(example(s.id), {}, s.estimates);
      for (const r of map.rules.filter((x) => x.judgement && x.likely.asked)) {
        expect(r.likely.outcome, `${s.id} ${r.id}`).not.toBe('uncertain');
        expect(r.likely.answered, `${s.id} ${r.id}`).toBe(r.likely.asked);
        seen.add(r.likely.outcome);
      }
    }
    expect([...seen].sort()).toEqual(['likely_negative', 'likely_positive']);
  });
});

describe('likely outcome on the map', () => {
  it('rule.likely exists only where a judgement exists', () => {
    const { map } = derive(example('overlap'));
    for (const r of map.rules) {
      if (r.judgement) expect(LIKELY, r.id).toContain(r.likely.outcome);
      else expect(r.likely, r.id).toBeNull();
    }
    expect(map.rules.some((r) => r.likely)).toBe(true);
  });
  it('is shown for a judgement in play, not for an engine value, a missing fact or a rule without a judgement', () => {
    const rules = by(derive(example('overlap')).map);
    expect(estimable(rules.welstand)).toBe(true);
    expect(estimable(rules.parking_deviation)).toBe(false);
    expect(estimable(rules.demolition)).toBe(false);
    expect(estimable(by(derive(example('boundary')).map).parking_deviation)).toBe(false);
  });
  it('follows the estimates and leaves state, value and engine outcomes alone', () => {
    const plain = derive(example('overlap'));
    const asked = by(plain.map).welstand.judgement.criteria.filter((c) => c.ask).map((c) => c.id);
    const yes = Object.fromEntries(asked.map((id) => [id, true]));
    const positive = derive(example('overlap'), {}, yes);
    expect(by(plain.map).welstand.likely.outcome).toBe('uncertain');
    expect(by(positive.map).welstand.likely.outcome).toBe('likely_positive');
    expect(by(derive(example('overlap'), {}, { ...yes, [asked[0]]: false }).map).welstand.likely.outcome).toBe('likely_negative');
    // A likely positive is not a pass: the rule keeps its state and no engine outcome moves.
    expect(by(positive.map).welstand).toMatchObject({ state: 'not_modelled', value: null, awaits: true });
    expect(positive.map.rules.map((r) => [r.id, r.state, r.value])).toEqual(plain.map.rules.map((r) => [r.id, r.state, r.value]));
    expect(positive.evaluation.outputs).toEqual(plain.evaluation.outputs);
  });
});
