// Joins the rule model (model.json: rules, relations) with the engine outcomes for one plan.
// The result is the map: per rule what follows, and which relations between rules are in play.
// It is never a verdict. No Vue, no fetch.
import { deciderOf, judgementOf, likelyOutcome } from './judgement.js';

/** Display categories; policy tensions are not legal contradictions. */
export const RELATION_TYPE = {
  policy_tension: 'policy_tension', depends_on: 'depends_on', reinforces: 'reinforces',
  cumulative: 'separate', discretion: 'depends_on',
};

const DISCRETION_KINDS = new Set(['discretion', 'open_norm']);
const T = { value: true, missing: [] };
const F = { value: false, missing: [] };
const unknown = (missing) => ({ value: null, missing });
const dedupe = (missing) => [...new Map(missing.map((m) => [m.kind + ':' + m.name, m])).values()];

/**
 * Three-valued reading of a "when" condition: true, false or unknown (null) with what is missing.
 * AND is false as soon as one part is false; OR is true as soon as one part is true (as the engine does).
 */
export function cond(when, facts, outputs) {
  if (!when) return T;
  if (Array.isArray(when.all) || Array.isArray(when.any)) {
    const isAll = Array.isArray(when.all);
    const parts = (isAll ? when.all : when.any).map((w) => cond(w, facts, outputs));
    if (parts.some((p) => p.value === !isAll)) return isAll ? F : T;
    if (parts.every((p) => p.value === isAll)) return isAll ? T : F;
    return unknown(dedupe(parts.flatMap((p) => p.missing)));
  }
  if ('fact' in when) {
    const v = facts[when.fact];
    if (v === null || v === undefined) return unknown([{ kind: 'fact', name: when.fact }]);
    return v === when.equals ? T : F;
  }
  if ('output' in when) {
    const o = outputs[when.output];
    if (!o || o.unknown) return unknown([{ kind: 'output', name: when.output }]);
    return o.value === when.equals ? T : F;
  }
  throw new Error('Unknown condition: ' + JSON.stringify(when));
}

/** All three-valued AND over already evaluated conditions. */
export function and3(...parts) {
  if (parts.some((p) => p.value === false)) return F;
  if (parts.every((p) => p.value === true)) return T;
  return unknown(dedupe(parts.flatMap((p) => p.missing)));
}

/** The facts a condition names. */
export function factsIn(when) {
  if (!when) return [];
  if (when.all || when.any) return (when.all ?? when.any).flatMap(factsIn);
  return 'fact' in when ? [when.fact] : [];
}

const groupOfOutput = (model, output) => model.engine_groups.find((g) => output && Object.hasOwn(g.outputs, output)) ?? null;

/** Gates are authored in the model; the engine evaluates its own parameters. */
export function gateOf(_model, node) { return node.when; }

/**
 * @param {object} model    model.json
 * @param {object} facts    answered facts only ({ id: true|false|number })
 * @param {object} outputs  from evaluateGroups
 * @param {Array}  laws     laws/index.json
 * @param {object} estimates the user's own answer per criterion of a judgement; it only feeds rule.likely
 * @returns {{ rules: Array, relations: Array }}
 *
 * rule.state is one of:
 *   'outcome'         the engine computed a value (rule.value)
 *   'applicable'      the reported facts switch this rule on
 *   'not_applicable'  the facts switch it off
 *   'unknown'         a fact or an outcome is missing (rule.missing names it)
 *   'evidence'        the user reports evidence availability, not compliance
 *   'not_modelled'    the rule is in play for every optopping, but nothing is computed
 *
 * rule.judgement says who decides and on which criteria (null when nobody does); rule.awaits is true
 * when that judgement is in play for this plan; rule.decider is the column of the graph by who decides.
 * rule.likely is the likely outcome of that judgement from the user's own estimates (null without a
 * judgement). It is an estimate, not a state: no state, value or relation reads it.
 */
export function buildMap(model, facts, outputs, laws = [], estimates = {}) {
  const rules = model.nodes.map((node) => {
    const output = node.engine_output ?? null;
    const group = groupOfOutput(model, output);
    const applies = cond(gateOf(model, node), facts, outputs);
    const article = group ? laws.find((l) => l.id === group.law_id)?.articles.find((a) => a.number === group.article) : null;
    const openTerms = (article?.open_terms ?? []).filter((t) => t.decided_per_case_by && t.read_by_outputs.includes(output));

    let state;
    let value = null;
    let missing = [];
    if (applies.value === false) state = 'not_applicable';
    else if (applies.value === null) { state = 'unknown'; missing = applies.missing; }
    else if (group) {
      const o = outputs[output];
      if (!o || o.unknown) { state = 'unknown'; missing = (o?.missing ?? []).map((name) => ({ kind: 'fact', name })); }
      else { state = 'outcome'; value = o.value; }
    } else if (node.reported_fact) {
      const answer = facts[node.reported_fact];
      if (typeof answer !== 'boolean') { state = 'unknown'; missing = [{ kind: 'fact', name: node.reported_fact }]; }
      else { state = 'evidence'; value = answer; }
    } else state = factsIn(node.when).length ? 'applicable' : 'not_modelled';

    const judgement = judgementOf(model, node);
    const rule = {
      id: node.id,
      node,
      origin: group ? 'engine' : node.reported_fact || factsIn(node.when).length ? 'reported' : 'not_modelled',
      group: group?.id ?? null,
      output,
      applies,
      state,
      value,
      missing,
      discretion: applies.value !== false && !(group && state === 'outcome' && value === false) && (DISCRETION_KINDS.has(node.kind) || openTerms.length > 0),
      openTerms,
      judgement,
      likely: likelyOutcome(judgement, estimates),
      awaits: !!judgement && applies.value !== false && !(group && state === 'outcome' && value === false),
    };
    rule.decider = deciderOf(rule);
    return rule;
  });
  const byId = Object.fromEntries(rules.map((r) => [r.id, r]));

  const relations = model.relations.map((rel) => {
    const a = byId[rel.a];
    const b = byId[rel.b];
    if (!a || !b) throw new Error(`Relation ${rel.id} names an unknown rule`);
    if (!(rel.type in RELATION_TYPE)) throw new Error(`Relation ${rel.id} has unknown type ${rel.type}`);
    // A relation is in play when its own condition holds and both rules are in play.
    const holds = and3(cond(rel.when, facts, outputs), a.applies, b.applies);
    return {
      id: rel.id,
      rel,
      type: RELATION_TYPE[rel.type],
      a,
      b,
      state: holds.value === true ? 'holds' : holds.value === false ? 'off' : 'depends',
      missing: holds.missing,
    };
  });

  return { rules, relations };
}
