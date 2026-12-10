// Dutch and English. Dutch is the source; English is a reading aid and not legally reviewed.
// T(nl, en) picks the text for the current language. It reads `lang` while rendering, so every
// text written with it follows the toggle. Law text, engine reasoning and law names stay Dutch.
import { ref } from 'vue';

const KEY = 'optopkompas-lang';
const params = new URLSearchParams(globalThis.location?.search ?? '');
const stored = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
const asked = params.get('lang');

/** 'nl' or 'en'. ?lang= wins, then the last choice made with the switch. */
// English is the default (owner's choice, 2026-12-09); Dutch stays the source of every text.
export const lang = ref(['nl', 'en'].includes(asked) ? asked : stored === 'nl' ? 'nl' : 'en');
/** Inside the RegelRecht dashboard (?embed=1) the host shows the header and the footer; the language switch stays ours. */
export const embedded = params.get('embed') === '1';

export function setLang(next) {
  lang.value = next === 'en' ? 'en' : 'nl';
  try { localStorage.setItem(KEY, lang.value); } catch { /* private mode */ }
  if (globalThis.document) document.documentElement.lang = lang.value;
}
setLang(lang.value);

export const T = (nl, en) => (lang.value === 'en' ? en : nl);
export const en = () => lang.value === 'en';

/** A table of [nl, en] pairs read as one language: TABLE.key gives the text in the current language. */
export const bilingual = (table) => new Proxy(table, {
  get: (t, key) => (Array.isArray(t[key]) ? t[key][lang.value === 'en' ? 1 : 0] : t[key]),
});

/** The notes, the assumption and the questions of a judgement in English. The quotes stay Dutch: they are source text. */
function translateJudgement(j, extra, pick) {
  return { ...j, ...pick({ note: extra?.note, adviser_note: extra?.adviser_note, assumes: extra?.assumes }), criteria: j.criteria.map((c) => ({ ...c, ...pick({ ask: c.ask ? extra?.asks?.[c.id] : '' }) })) };
}

/** The model with the English overlay applied (titles, descriptions, questions, reasons, example plans). */
export function translateModel(model, overlay) {
  if (!overlay) return model;
  // An empty English string never hides a Dutch one.
  const pick = (extra) => Object.fromEntries(Object.entries(extra ?? {}).filter(([, v]) => v));
  return {
    ...model,
    actors: Object.fromEntries(Object.entries(model.actors ?? {}).map(([id, a]) => [id, { ...a, ...pick(overlay.actors?.[id]) }])),
    nodes: model.nodes.map((n) => ({ ...n, ...pick(overlay.nodes?.[n.id]), regime_id: n.regime_id ?? n.regime, regime: overlay.regimes?.[n.regime] ?? n.regime, ...(n.judgement ? { judgement: translateJudgement(n.judgement, overlay.judgements?.[n.id], pick) } : {}) })),
    relations: model.relations.map((r) => ({ ...r, ...pick(overlay.relations?.[r.id]) })),
    facts: model.facts.map((f) => ({ ...f, ...pick(overlay.facts?.[f.id]) })),
    scenarios: model.scenarios.map((s) => ({ ...s, ...pick(overlay.scenarios?.[s.id]) })),
  };
}
