import { describe, expect, it } from 'vitest';
import { derive, example, model } from './helpers.js';
import { RELATION_TYPE, and3, cond } from '../src/map/buildMap.js';

const states = (map) => Object.fromEntries(map.rules.map((r) => [r.id, r.state]));
const rel = (map, id) => map.relations.find((r) => r.id === id);
const count = (map, state) => map.relations.filter((r) => r.state === state).length;

describe('three-valued conditions', () => {
  it('unknown stays unknown and names the fact', () => {
    expect(cond({ fact: 'x', equals: true }, {}, {})).toEqual({ value: null, missing: [{ kind: 'fact', name: 'x' }] });
  });
  it('one false settles an AND, one true settles an OR', () => {
    expect(cond({ all: [{ fact: 'x', equals: true }, { fact: 'y', equals: true }] }, { y: false }, {}).value).toBe(false);
    expect(cond({ any: [{ fact: 'x', equals: true }, { fact: 'y', equals: true }] }, { y: true }, {}).value).toBe(true);
    expect(cond({ any: [{ fact: 'x', equals: true }, { fact: 'y', equals: true }] }, { y: false }, {}).value).toBe(null);
  });
  it('an unknown engine output is unknown, not false', () => {
    expect(cond({ output: 'o', equals: true }, {}, { o: { unknown: true, missing: ['a'] } }).value).toBe(null);
    expect(and3({ value: true, missing: [] }, { value: null, missing: [{ kind: 'fact', name: 'a' }] }).value).toBe(null);
  });
});

describe('rule model', () => {
  it('every relation type has a glossary type', () => {
    for (const r of model.relations) expect(RELATION_TYPE[r.type], r.id).toBeTruthy();
  });
});

describe('plan A (several issues at once)', () => {
  const { map } = derive(example('overlap'));

  it('engine rules show the engine outcome', () => {
    const by = Object.fromEntries(map.rules.map((r) => [r.id, r]));
    expect(by.demolition).toMatchObject({ state: 'outcome', value: true, origin: 'engine' });
    expect(by.schedule).toMatchObject({ state: 'outcome', value: 4 });
    expect(by.designation).toMatchObject({ state: 'outcome', value: true });
    expect(by.exception).toMatchObject({ state: 'outcome', value: false });
    expect(by.parking_deviation).toMatchObject({ state: 'outcome', value: true, discretion: true });
  });

  it('reported and not-modelled rules are marked as such', () => {
    const s = states(map);
    expect(s.heritage).toBe('not_applicable');
    expect(s.bopa).toBe('applicable');
    expect(s.kader).toBe('applicable');
    expect(s.welstand).toBe('not_modelled');
    expect(map.rules.find((r) => r.id === 'height').origin).toBe('not_modelled');
  });

  it('discretion comes from the open term of Bbl 7.10 for the notice period, not for the notice itself', () => {
    const by = Object.fromEntries(map.rules.map((r) => [r.id, r]));
    expect(by.schedule.discretion).toBe(true);
    expect(by.schedule.openTerms.map((t) => t.id)).toEqual(['bevoegd_gezag_wijkt_af_van_termijn', 'afwijkende_meldtermijn_weken']);
    expect(by.demolition.discretion).toBe(false);
  });

  it('shows 16 relations: all but the one on a national monument', () => {
    expect(count(map, 'holds')).toBe(16);
    expect(count(map, 'depends')).toBe(0);
    expect(map.relations.filter((r) => r.state === 'off').map((r) => r.id)).toEqual(['r10']);
    expect(map.relations.filter((r) => r.type === 'policy_tension' && r.state === 'holds').map((r) => r.id)).toEqual(['r01', 'r03', 'r08', 'r09', 'r11']);
  });
});

describe('plan B (within height, exactly 10 m3)', () => {
  const { map } = derive(example('boundary'));
  it('no notice at exactly 10 m3, so the notice period is not in play', () => {
    const s = states(map);
    expect(map.rules.find((r) => r.id === 'demolition')).toMatchObject({ state: 'outcome', value: false });
    expect(s.schedule).toBe('not_applicable');
    expect(rel(map, 'r07').state).toBe('off');
  });
  it('no conflict holds', () => {
    expect(map.relations.filter((r) => r.type === 'policy_tension' && r.state !== 'off')).toEqual([]);
  });
});

describe('plan C (incomplete)', () => {
  const { map } = derive(example('unknown'));
  it('unknown is shown as unknown with the missing fact named, never as a pass', () => {
    const by = Object.fromEntries(map.rules.map((r) => [r.id, r]));
    expect(by.demolition).toMatchObject({ state: 'unknown', missing: [{ kind: 'fact', name: 'asbest_wordt_verwijderd' }] });
    expect(by.designation).toMatchObject({ state: 'unknown', missing: [{ kind: 'fact', name: 'bouwactiviteit_met_dak' }] });
    // The notice period waits for the notice itself: the engine says 4 weeks, the map does not show it yet.
    expect(by.schedule.state).toBe('unknown');
    expect(by.exception.state).toBe('unknown');
    expect(by.housing).toMatchObject({ state: 'unknown', missing: [{ kind: 'fact', name: 'new_dwellings' }] });
  });
  it('a relation with an unknown condition depends, it does not hold', () => {
    expect(rel(map, 'r01')).toMatchObject({ state: 'depends' });
    expect(rel(map, 'r01').missing.map((m) => m.name)).toContain('height_conflict');
    expect(map.relations.filter((r) => r.type === 'policy_tension' && r.state === 'holds')).toEqual([]);
  });
});

describe('plan D (heritage and asbestos)', () => {
  const { map } = derive(example('heritage'));
  it('national monument switches on the heritage rule and its relation', () => {
    expect(states(map).heritage).toBe('applicable');
    expect(rel(map, 'r10').state).toBe('holds');
    // The Kader Optoppen leaves out national monuments.
    expect(states(map).kader).toBe('not_applicable');
    expect(rel(map, 'r15').state).toBe('off');
  });
});
