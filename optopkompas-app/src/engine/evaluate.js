// Runs the engine groups of the rule model on the facts of one plan. No Vue, no fetch:
// the same code runs in the browser and in the tests.

/** True when an engine value is the engine's "unknown" ({ __unknown: true, missing: [...] }). */
export const isUnknown = (v) => !!v && typeof v === 'object' && v.__unknown === true;

/**
 * Only answered facts go to the engine. A fact that is not asked yet or answered with
 * "weet ik niet" is left out: the engine throws on null, and a left-out optional
 * parameter gives an unknown outcome that names it.
 */
export function paramsFor(group, facts) {
  return Object.fromEntries(group.params.filter((k) => typeof facts[k] === 'boolean' || (typeof facts[k] === 'number' && Number.isFinite(facts[k]) && facts[k] >= 0)).map((k) => [k, facts[k]]));
}

/**
 * @returns {{ outputs: Record<string, {group: string, unknown: boolean, value: any, missing: string[]}>,
 *             groups: Record<string, {trace: string, hash: string, validFrom: string, error: string|null}> }}
 */
export function evaluateGroups(engine, model, facts, date) {
  const outputs = {};
  const groups = {};
  for (const g of model.engine_groups) {
    const names = Object.keys(g.outputs);
    try {
      const r = engine.executeMultipleWithTrace(g.law_id, names, paramsFor(g, facts), date);
      for (const name of names) {
        if (!Object.hasOwn(r.outputs, name)) throw new Error(`Missing engine output: ${name}`);
        const v = r.outputs[name];
        outputs[name] = isUnknown(v)
          ? { group: g.id, unknown: true, value: null, missing: v.missing.map((m) => m.name) }
          : { group: g.id, unknown: false, value: v ?? null, missing: [] };
      }
      groups[g.id] = { trace: r.trace_text ?? '', hash: r.regulation_hash ?? '', validFrom: r.regulation_valid_from ?? '', error: null };
    } catch (e) {
      // An engine error is not an outcome: the outputs stay unknown and the error is shown.
      for (const name of names) outputs[name] = { group: g.id, unknown: true, value: null, missing: [], error: String(e?.message ?? e) };
      groups[g.id] = { trace: '', hash: '', validFrom: '', error: String(e?.message ?? e) };
    }
  }
  return { outputs, groups };
}
