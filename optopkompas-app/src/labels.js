import { T, bilingual, en } from './i18n.js';

// Screen texts that depend on data, in Dutch and English. One place, so a wording change is one edit.
// None of these texts is legally reviewed.

export const RELATION_LABEL = bilingual({
  policy_tension: ['Beleidsspanning', 'Policy tension'],
  depends_on: ['Afhankelijk', 'Depends on'],
  reinforces: ['Versterkt', 'Reinforces'],
  separate: ['Los van elkaar', 'Separate'],
});

export const RELATION_HELP = bilingual({
  policy_tension: ['Belangen kunnen uiteenlopen; geen vastgestelde juridische tegenstrijdigheid.', 'Objectives may pull in different directions; not an established legal contradiction.'],
  depends_on: ['De ene regel speelt pas als de andere dat doet.', 'One rule only applies once the other does.'],
  reinforces: ['Twee regels wijzen dezelfde kant op.', 'Two rules point the same way.'],
  separate: ['Beide regels gelden; de ene beslist niet over de andere.', 'Both rules apply; neither decides the other.'],
});

export const ORIGIN_LABEL = bilingual({
  engine: ['berekend door de RegelRecht-engine', 'computed by the RegelRecht engine'],
  reported: ['gemeld door u, niet berekend', 'reported by you, not computed'],
  not_modelled: ['niet gemodelleerd', 'not modelled'],
});

/** The columns of the graph when it is arranged by who decides. */
export const DECIDER_LABEL = bilingual({
  reported: ['U meldt', 'You report'],
  engine: ['De engine rekent', 'The engine computes'],
  authority: ['Het bevoegd gezag beslist', 'The authority decides'],
  private: ['Anderen beslissen', 'Others decide'],
  not_modelled: ['Niet gemodelleerd', 'Not modelled'],
});

/** The tag of a rule that waits for a person: who decides, in one or two words (the icon says "a person"). */
export const judgementTag = (rule) => {
  const who = rule.judgement.decides[0].short;
  return { text: who, label: `${T('beslist', 'decides')}: ${who}`, color: 'accent', icon: 'person' };
};

/** The likely outcome of a judgement, from the user's own answers. An estimate, never a decision. */
export const LIKELY_LABEL = bilingual({
  likely_positive: ['Waarschijnlijk positief', 'Likely positive'],
  likely_negative: ['Waarschijnlijk negatief', 'Likely negative'],
  uncertain: ['Onzeker', 'Uncertain'],
});

const or = (actors) => actors.map((a) => a.the).join(T(' of ', ' or '));
/** The line that goes with every likely outcome: what it assumes and who really decides. */
export const likelyLine = (rule) => T(
  `Schatting bij een normale, redelijke beoordeling. Het besluit ligt bij ${or(rule.judgement.decides)}.`,
  `Estimate under a normal, reasonable judgement. The decision lies with ${or(rule.judgement.decides)}.`,
);

/**
 * The tag of a likely outcome. No green and no red: positive and negative are both neutral and differ
 * in words only; uncertain takes the warning colour and the question mark, like "onbekend".
 */
export const likelyTag = (rule) => {
  const uncertain = rule.likely.outcome === 'uncertain';
  const text = LIKELY_LABEL[rule.likely.outcome];
  return {
    text: text.toLowerCase(),
    label: `${T('schatting', 'estimate')}: ${text.toLowerCase()}; ${T('beslist', 'decides')}: ${rule.judgement.decides[0].short}`,
    color: uncertain ? 'warning' : 'neutral',
    icon: uncertain ? 'question-mark-circle' : 'person',
  };
};

export const RELATION_HEADING = bilingual({
  policy_tension: ['Waar belangen uiteenlopen', 'Where objectives are in tension'],
  depends_on: ['Wat van elkaar afhangt', 'What depends on what'],
  reinforces: ['Wat elkaar versterkt', 'What reinforces each other'],
  separate: ['Wat los van elkaar geldt', 'What applies separately'],
});

/** What an engine outcome says in words. A yes or no on a condition, never an approval. */
// One pattern for every outcome, "what the article asks: yes / no", so no tag reads as a verdict
// on the plan and the tags can be compared from rule to rule.
const OUTPUT_LABEL = {
  sloopmelding_vereist: ['melding nodig', 'notification needed'],
  bbl_225_aanwijzingscriterium_met_dak: ['criterium', 'criterion'],
  bbl_227_lid1b_uitzonderingsvoorwaarden: ['voorwaarden', 'conditions'],
  art17_onderbouwing_gemeld: ['onderbouwing gemeld', 'justification reported'],
  art17_optopping_voorwaarden_gemeld: ['voorwaarden gemeld', 'conditions reported'],
};

/**
 * Text, colour and icon of the tag of a rule. No green and no red: the map is not a verdict.
 * An answer is a plain tag. The two states that are not an answer carry an icon, so they do not
 * read as one: "onbekend" (a fact is missing) and "niet gemodelleerd" (nothing is computed).
 * short: the one-word form for a box of the graph, where the long form wraps.
 */
export function ruleTag(rule, { short = false } = {}) {
  switch (rule.state) {
    case 'evidence': return { text: rule.value ? T('onderbouwing gemeld', 'evidence reported') : T('onderbouwing ontbreekt', 'evidence missing'), color: rule.value ? 'neutral' : 'warning', icon: '' };
    case 'not_applicable': return { text: T('niet van toepassing', 'does not apply'), color: 'neutral', icon: '' };
    case 'unknown': return { text: T('onbekend', 'unknown'), color: 'warning', icon: 'question-mark-circle' };
    case 'not_modelled': return { text: T('niet gemodelleerd', 'not modelled'), color: 'neutral', icon: 'circle-dashed' };
    case 'applicable': return { text: short ? T('gemeld', 'reported') : T('relevant volgens melding', 'relevant based on reported facts'), color: 'neutral', icon: '' };
    default: break;
  }
  if (rule.output === 'art17_onderbouwing_gemeld' && rule.value === false) return { text: T('onderbouwing ontbreekt', 'justification missing'), color: 'warning', icon: '' };
  if (rule.output === 'minimale_meldtermijn_weken') {
    if (rule.value === null) return { text: T('termijn: bevoegd gezag', 'period: competent authority'), color: 'neutral', icon: '' };
    return { text: T(`termijn: ${rule.value} ${rule.value === 1 ? 'week' : 'weken'}`, `period: ${rule.value} ${rule.value === 1 ? 'week' : 'weeks'}`), color: 'neutral', icon: '' };
  }
  const words = OUTPUT_LABEL[rule.output];
  const yesNo = { true: T('ja', 'yes'), false: T('nee', 'no') };
  const value = yesNo[String(rule.value)] ?? String(rule.value);
  return { text: words ? `${T(words[0], words[1])}: ${value}` : value, color: 'neutral', icon: '' };
}

// A source without article numbers (a policy document with sections) is named without the word "artikel".
// The article reference is Dutch in the model ("5.1 lid 1 a en lid 2 a"); in English its two Dutch words are translated.
const articleRef = (ref) => (en() ? String(ref).replace(/\blid\b/g, 'paragraph').replace(/\ben\b/g, 'and') : ref);
export const sourceLine = (source) => (source ? `${source.instrument}, ${/^\d/.test(source.article) ? T('artikel ', 'article ') : ''}${articleRef(source.article)}` : '');

/** The overline of a rule: its first source. */
export const ruleSource = (model, rule) => sourceLine(model.sources[rule.group ?? rule.node.sources[0]] ?? model.sources[rule.node.sources[0]]);

/** Names what is missing, in the words of the questions. */
export function missingText(model, missing) {
  return missing.map((m) => {
    if (m.kind === 'fact') return model.facts.find((f) => f.id === m.name)?.label ?? m.name;
    return T(`de uitkomst van ${outputTitle(model, m.name)}`, `the outcome of ${outputTitle(model, m.name)}`);
  });
}

function outputTitle(model, output) {
  const g = model.engine_groups.find((x) => output in x.outputs);
  return g ? sourceLine(model.sources[g.id]) : output;
}

export const sectionTitle = (model, section) => {
  // (the count of open questions is added by the screen)
  if (section.kind === 'gate') {
    return {
      text: T('Uw plan in het kort', 'Your plan in brief'),
      why: T('Deze feiten bepalen welke regels spelen. Ze staan in geen regelbestand: u meldt ze, de engine berekent ze niet.', 'These facts decide which rules apply. They are in no law file: you report them, the engine does not compute them.'),
    };
  }
  if (section.kind === 'reported') {
    return {
      text: T('Gemelde bevindingen', 'Reported findings'),
      why: T('Gemeld door u, niet berekend. Deze feiten bepalen welke regels en relaties op de kaart komen.', 'Reported by you, not computed. These facts decide which rules and relations appear on the map.'),
    };
  }
  // Plain name first (the rule the article answers), the article in the line below.
  const g = model.engine_groups.find((x) => x.id === section.group);
  const node = model.nodes.find((n) => n.engine_output in g.outputs);
  const src = sourceLine(model.sources[g.id]);
  return {
    text: node?.title ?? src,
    why: T(`${src}. Waarom we dit vragen: de RegelRecht-engine noemt deze feiten als ontbrekend voor dit artikel.`, `${src}. Why we ask: the RegelRecht engine names these facts as missing for this article.`),
  };
};
