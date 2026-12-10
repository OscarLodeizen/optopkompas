// User-controlled export: no network or personal identifiers, no permit verdict.
export function matchesRule(rule, sources, query) {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return true;
  const n = rule.node;
  const text = [n.title,n.description,n.regime,n.id,...n.sources.flatMap((id) => {const s=sources[id] ?? {};return [s.instrument,s.article,s.source_note,...(s.excerpts ?? []).map((e) => e.text)];})].filter(Boolean).join(' ').toLocaleLowerCase();
  return q.split(/\s+/).every((word) => text.includes(word));
}
export function assessmentExport({model, plan, map, evaluation, laws, engine}) {
  return { format: 1, assessment_date: model.as_of, legal_review: false, current_law_verified: false,
    scope: model.scope, engine, engine_commit: model.native_engine_pin,
    law_versions: laws.map(({id,valid_from,sha256,url}) => ({id,valid_from,sha256,url})),
    facts: {...plan.facts}, skipped: {...plan.skipped}, example: plan.example,
    rules: map.rules.map(({id,state,origin,output,value,missing,discretion,node}) => ({id,state,origin,output,value,missing,discretion,sources:node.sources})),
    relations: map.relations.map(({id,type,state,missing,rel}) => ({id,type,state,missing,a:rel.a,b:rel.b,sources:rel.sources})),
    execution: evaluation, notice: 'Research prototype; no permit decision or current-law assurance.' };
}
