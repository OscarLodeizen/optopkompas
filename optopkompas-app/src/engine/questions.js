// Which facts to ask, given what is known. Ask only what can still change the map.
//
// The idea of asking what the engine names as missing comes from RegelRecht (RFC-036) and its demo:
// NederlandseDigitaleDienst/regelrecht, packages/frontend-shared/src/values.ts (missingFacts) and
// frontend-demo/src/data/askedInputs.ts (nextQuestions), EUPL-1.2. Upstream knows two states per
// fact (answered or not). We add a third, "weet ik niet": such a fact is not sent to the engine and
// not asked again, and the outcome stays unknown and names it.
import { cond, factsIn, gateOf } from '../map/buildMap.js';

/** Facts that switch whole rules on or off and are in no law file. Asked first. */
export const GATE_FACTS = ['demolition', 'new_dwellings', 'national_monument', 'vve'];

/** The parameter names an engine outcome names as missing because nobody passed them. */
export function missingFacts(output) {
  return output?.unknown ? output.missing : [];
}

/**
 * @param {object} model
 * @param {object} facts    answered facts
 * @param {object} skipped  { id: true } for facts answered with "weet ik niet"
 * @param {object} outputs  from evaluateGroups
 * @param {object} map      from buildMap
 * @returns {Array<{ id: string, kind: 'gate'|'engine'|'reported', group: string|null,
 *                   questions: Array<{ fact: object, open: boolean }>, settled: number }>}
 *   Sections in asking order. A question is open when it is neither answered nor skipped.
 *   settled: for an engine article, how many of its facts are no longer needed.
 */
export function questionSections(model, facts, skipped, outputs, map) {
  const answered = (id) => facts[id] !== null && facts[id] !== undefined;
  const touched = (id) => answered(id) || !!skipped[id];
  const factById = Object.fromEntries(model.facts.map((f) => [f.id, f]));
  const order = Object.fromEntries(model.facts.map((f, i) => [f.id, i]));
  const taken = new Set();
  const section = (id, kind, group, ids, settled = 0) => {
    const fresh = [...new Set(ids)].filter((x) => factById[x] && !taken.has(x));
    if (kind !== 'gate') fresh.sort((x, y) => order[x] - order[y]);
    fresh.forEach((x) => taken.add(x));
    return { id, kind, group, settled, questions: fresh.map((x) => ({ fact: factById[x], open: !touched(x) })) };
  };

  const sections = [section('gate', 'gate', null, GATE_FACTS)];

  // Engine articles: the facts the engine names as missing, for the rules that are in play.
  for (const g of model.engine_groups) {
    const rules = map.rules.filter((r) => r.group === g.id);
    const active = rules.filter((r) => r.applies.value === true);
    const needed = new Set();
    for (const r of active) missingFacts(outputs[r.output]).forEach((n) => needed.add(n));
    const shown = g.params.filter((p) => needed.has(p) || touched(p));
    const settled = active.length ? g.params.filter((p) => !needed.has(p) && !touched(p)).length : 0;
    if (shown.length || settled) sections.push(section(g.id, 'engine', g.id, shown, settled));
  }

  // Reported findings: facts in no law file that a rule or relation still waits for.
  const reported = new Set();
  const wait = (when, alive) => {
    const names = factsIn(when);
    names.filter(touched).forEach((n) => reported.add(n));
    if (!alive) return;
    const c = cond(when, facts, outputs);
    if (c.value === null) c.missing.filter((m) => m.kind === 'fact').forEach((m) => reported.add(m.name));
  };
  for (const node of model.nodes) {
    wait(gateOf(model, node), true);
    if (node.reported_fact) reported.add(node.reported_fact);
  }
  for (const r of map.relations) wait(r.rel.when, r.a.applies.value !== false && r.b.applies.value !== false);
  sections.push(section('reported', 'reported', null, [...reported]));

  return sections.filter((s) => s.questions.length || s.settled);
}

export const openCount = (sections) => sections.reduce((n, s) => n + s.questions.filter((q) => q.open).length, 0);
