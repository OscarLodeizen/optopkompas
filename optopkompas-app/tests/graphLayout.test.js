import { describe, expect, it } from 'vitest';
import { derive, example } from './helpers.js';
import { BY_REGIME, layoutGraph } from '../src/map/graphLayout.js';
import { DECIDERS } from '../src/map/judgement.js';
import { translateModel } from '../src/i18n.js';
import { readFileSync } from 'node:fs';

// The two arrangements of the graph: per regime, and by who decides.
const GROUPINGS = { regime: BY_REGIME, decider: { key: (r) => r.decider, label: (r) => r.decider, order: DECIDERS } };

// Every example plan in both layouts: the lines differ per plan, because a relation that is off is not drawn.
const PLANS = ['overlap', 'boundary', 'unknown', 'heritage', 'empty'];
const MODES = ['wide', 'narrow'];
const cases = PLANS.flatMap((plan) => MODES.flatMap((mode) => Object.keys(GROUPINGS).map((grouping) => [plan, mode, grouping])));

function build(planId, mode, grouping = 'regime', room = mode === 'narrow' ? 358 : 0) {
  const { map } = derive(example(planId));
  const relations = map.relations.filter((r) => r.state !== 'off');
  return { map, relations, plan: layoutGraph(map.rules, relations, mode, room, GROUPINGS[grouping]) };
}

const segmentsOf = (points) => points.slice(1).map((p, i) => ({ a: points[i], b: p }));
const span = (s, axis) => [Math.min(s.a[axis], s.b[axis]), Math.max(s.a[axis], s.b[axis])];

describe.each(cases)('graph layout, plan %s, %s, by %s', (planId, mode, grouping) => {
  const { map, relations, plan } = build(planId, mode, grouping);
  const { w, h } = plan.size;
  const boxes = map.rules.map((r) => ({ id: r.id, ...plan.nodes[r.id] }));

  it('places every rule inside the canvas, and no two rules overlap', () => {
    for (const b of boxes) {
      expect(b.x, b.id).toBeGreaterThanOrEqual(0);
      expect(b.y, b.id).toBeGreaterThanOrEqual(0);
      expect(b.x + w, b.id).toBeLessThanOrEqual(plan.width);
      expect(b.y + h, b.id).toBeLessThanOrEqual(plan.height);
    }
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const apart = Math.abs(boxes[i].x - boxes[j].x) >= w || Math.abs(boxes[i].y - boxes[j].y) >= h;
        expect(apart, boxes[i].id + ' and ' + boxes[j].id).toBe(true);
      }
    }
  });

  it('draws every relation as straight pieces, from the border of a to the border of b (the arrow points at b)', () => {
    const onBorder = (p, n) => {
      const inX = p.x >= n.x - 0.01 && p.x <= n.x + w + 0.01;
      const inY = p.y >= n.y - 0.01 && p.y <= n.y + h + 0.01;
      const onEdge = [n.x, n.x + w].some((x) => Math.abs(p.x - x) < 0.01) || [n.y, n.y + h].some((y) => Math.abs(p.y - y) < 0.01);
      return inX && inY && onEdge;
    };
    for (const r of relations) {
      const edge = plan.edges[r.id];
      expect(edge, r.id).toBeTruthy();
      expect(edge.d, r.id).not.toContain('NaN');
      for (const s of segmentsOf(edge.points)) expect(s.a.x === s.b.x || s.a.y === s.b.y, r.id + ' has a slanted piece').toBe(true);
      expect(onBorder(edge.points[0], plan.nodes[r.a.id]), r.id + ' start').toBe(true);
      expect(onBorder(edge.points.at(-1), plan.nodes[r.b.id]), r.id + ' end').toBe(true);
    }
  });

  it('no line runs through a box', () => {
    for (const r of relations) {
      for (const s of segmentsOf(plan.edges[r.id].points)) {
        const [x1, x2] = span(s, 'x');
        const [y1, y2] = span(s, 'y');
        for (const b of boxes) {
          // Touching the border (where the line starts or ends) is fine; entering the box is not.
          const through = x1 < b.x + w - 0.5 && x2 > b.x + 0.5 && y1 < b.y + h - 0.5 && y2 > b.y + 0.5;
          expect(through, r.id + ' runs through ' + b.id).toBe(false);
        }
      }
    }
  });

  it('no two lines lie on top of each other', () => {
    const all = relations.flatMap((r) => segmentsOf(plan.edges[r.id].points).map((s) => ({ ...s, id: r.id })));
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) {
        const [p, q] = [all[i], all[j]];
        if (p.id === q.id) continue;
        for (const [fixed, along] of [['x', 'y'], ['y', 'x']]) {
          const both = p.a[fixed] === p.b[fixed] && q.a[fixed] === q.b[fixed];
          if (!both || Math.abs(p.a[fixed] - q.a[fixed]) >= 2.5) continue;
          const [p1, p2] = span(p, along);
          const [q1, q2] = span(q, along);
          expect(Math.min(p2, q2) - Math.max(p1, q1) > 1, p.id + ' and ' + q.id + ' share a piece').toBe(false);
        }
      }
    }
  });
});

describe('graph layout, width', () => {
  it('the narrow layout fits a phone of 390 px (358 px of room) for every example plan', () => {
    for (const planId of PLANS) expect(build(planId, 'narrow').plan.width, planId).toBeLessThanOrEqual(358);
  });
  it('the wide layout fits the page of 1320 px (1288 px of room) for every example plan', () => {
    for (const planId of PLANS) for (const g of Object.keys(GROUPINGS)) expect(build(planId, 'wide', g).plan.width, planId + ' ' + g).toBeLessThanOrEqual(1288);
  });
  it('on a laptop (1128 px of room) the boxes shrink and the columns stay', () => {
    for (const planId of PLANS) {
      for (const g of Object.keys(GROUPINGS)) {
        const { plan } = build(planId, 'wide', g, 1128);
        expect(plan.width, planId + ' ' + g).toBeLessThanOrEqual(1128);
        expect(plan.size.w, planId + ' ' + g).toBeGreaterThanOrEqual(148);
      }
    }
  });
  it('by who decides the columns run from reported to not modelled, and every rule is in one', () => {
    const { map, plan } = build('overlap', 'wide', 'decider');
    expect(plan.labels.map((l) => l.text)).toEqual(DECIDERS.filter((d) => map.rules.some((r) => r.decider === d)));
    const xOf = (d) => plan.nodes[map.rules.find((r) => r.decider === d).id].x;
    expect(xOf('reported')).toBeLessThan(xOf('engine'));
    expect(xOf('engine')).toBeLessThan(xOf('authority'));
  });
  it('in English the policy rules are still the row on top (the layout does not key on a translated name)', () => {
    const en = JSON.parse(readFileSync(new URL('../src/i18n/model.en.json', import.meta.url)));
    const { map } = derive(example('overlap'));
    const translated = translateModel({ nodes: map.rules.map((r) => r.node), relations: [], facts: [], scenarios: [], actors: {} }, en).nodes;
    const rules = map.rules.map((r, i) => ({ ...r, node: translated[i] }));
    const plan = layoutGraph(rules, [], 'wide');
    expect(plan.labels.map((l) => l.text)).not.toContain('Policy');
    expect(plan.nodes.housing.y).toBe(0);
    expect(plan.nodes.kader.y).toBe(0);
  });
});
