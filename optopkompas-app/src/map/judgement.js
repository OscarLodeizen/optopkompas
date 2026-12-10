// Who decides a rule, the user's own estimate per criterion, and the likely outcome that follows from it. No Vue, no fetch.
//
// From the interview with a RegelRecht expert (2026-12-09): fixed facts are computed, a human
// judgement is not. For a judgement the map says who decides and what they look at, so a citizen
// can estimate "what they will probably say if everything is judged in a normal, reasonable way".
// The estimate is the user's own. likelyOutcome() turns those answers into a likely outcome with one
// fixed rule (no language model, same answers, same outcome). It is an estimate under a stated
// assumption (judgement.assumes), never a decision: it changes no state of a rule, it is no engine
// outcome and it is never counted as a pass.

/** The columns of the graph when it is arranged by who decides, from fixed to open. */
export const DECIDERS = ['reported', 'engine', 'authority', 'private', 'not_modelled'];

/** The judgement of a rule with its actors and sources looked up, or null when nobody decides. */
export function judgementOf(model, node) {
  const j = node.judgement;
  if (!j) return null;
  const actor = (id) => ({ id, name: id, short: id, the: id, kind: 'authority', ...model.actors?.[id] });
  const source = (code) => (code && model.sources[code] ? { code, ...model.sources[code] } : null);
  return {
    decides: j.decides.map(actor),
    advisedBy: j.advised_by.map(actor),
    adviserSource: source(j.adviser_source),
    adviserNote: j.adviser_note,
    basis: source(j.basis),
    note: j.note,
    assumes: j.assumes ?? '',
    criteria: j.criteria.map((c) => ({ ...c, source: source(c.source) })),
  };
}

/**
 * Where what the map shows for a rule comes from: the engine, a person (authority or private party),
 * the user, or nobody yet. A rule the engine computes stays with the engine, also when a person
 * decides after it (rule.awaits says that): its tag is an engine value, not that person's decision.
 */
export function deciderOf(rule) {
  if (rule.origin === 'engine') return 'engine';
  if (rule.judgement) return rule.judgement.decides[0].kind === 'authority' ? 'authority' : 'private';
  return rule.origin;
}

/** The answers the user gave to the criteria that carry a question: a count per answer, never a verdict. */
export function tally(judgement, estimates = {}) {
  const asked = (judgement?.criteria ?? []).filter((c) => c.ask);
  const count = (value) => asked.filter((c) => estimates[c.id] === value).length;
  const [yes, no, unsure] = [count(true), count(false), count('skip')];
  return { asked: asked.length, yes, no, unsure, open: asked.length - yes - no - unsure };
}

/** The three likely outcomes of a judgement. */
export const LIKELY = ['likely_positive', 'likely_negative', 'uncertain'];

/**
 * The likely outcome of a judgement, from the user's own answers to its criteria. One fixed rule:
 *   'likely_negative'  at least one asked criterion is answered no
 *   'likely_positive'  every asked criterion is answered yes
 *   'uncertain'        anything else: an answer is open or "weet ik niet", or no criterion carries a question
 * Unknown stays unknown: an open or unsure criterion never gives likely_positive.
 * because names the criteria that drove the outcome: the ones answered no, all of them (positive),
 * or the ones still open or unsure. null when the rule has no judgement.
 */
export function likelyOutcome(judgement, estimates = {}) {
  if (!judgement) return null;
  const asked = (judgement.criteria ?? []).filter((c) => c.ask).map((c) => c.id);
  const no = asked.filter((id) => estimates[id] === false);
  const notYes = asked.filter((id) => estimates[id] !== true);
  let outcome = 'uncertain';
  let because = notYes;
  if (no.length) [outcome, because] = ['likely_negative', no];
  else if (asked.length && !notYes.length) [outcome, because] = ['likely_positive', asked];
  const answered = asked.filter((id) => [true, false, 'skip'].includes(estimates[id])).length;
  return { outcome, because, asked: asked.length, answered, assumes: judgement.assumes ?? '' };
}

/** A rule whose judgement is in play and is not hidden behind a missing fact or an engine value: here the map may show the likely outcome. */
export const estimable = (rule) => !!rule.likely && rule.awaits && !['unknown', 'outcome'].includes(rule.state);
