<script setup>
// Step 3, "Kaart". Progressive disclosure in three levels:
// 0. the likely outcome of every judgement with questions, right under the title (an estimate, not a verdict);
// 1. three numbers and the overview (policy tensions, where the municipality decides, what is unknown);
// 2. tabs with all rules and all relations, short rows;
// 3. the article sheet with description, relations, law text, YAML and the engine's reasoning.
// 2026-12-09: the likely-outcome cards are the primary block, the three counts a compact secondary row
// that leads to the relations tab or the questions; on the overview only the policy tensions stay open,
// the other lists fold into an accordion; export moved to the bottom action row.
import { computed, nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import { map, model, plan, sections, evaluation, laws, status } from '../state.js';
import { openCount } from '../engine/questions.js';
import RuleRows from '../components/RuleRows.vue';
import RelationList from '../components/RelationList.vue';
import RelationGraph from '../components/RelationGraph.vue';
import ArticleSheet from '../components/ArticleSheet.vue';
import { T } from '../i18n.js';
import { estimable } from '../map/judgement.js';
import { LIKELY_LABEL, likelyTag } from '../labels.js';
import { assessmentExport, matchesRule } from '../map/report.js';

const router = useRouter();
const openRule = ref(null);
const tab = ref('overzicht');
const tabBar = ref(null);
// From a button under the lists: show the tab from its start, not from the middle of the new list.
function showTab(value) {
  tab.value = value;
  nextTick(() => tabBar.value?.scrollIntoView({ block: 'start' }));
}
const relView = ref('lijst');
const search = ref('');
const matches = (r) => matchesRule(r, model.value.sources, search.value);
const evidenceMissing = computed(() => rules.value.filter((r) => (r.state === 'evidence' || r.id === 'parking_justification' && r.state === 'outcome') && r.value === false));
const errors = computed(() => Object.entries(evaluation.value.groups).filter(([,g]) => g.error));
function download() {
  const payload = assessmentExport({ model: model.value, plan, map: map.value, evaluation: evaluation.value, laws: laws.value, engine: status.engine });
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = 'optopkompas-assessment.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const example = computed(() => model.value.scenarios.find((s) => s.id === plan.example) ?? null);

const rules = computed(() => map.value.rules);
const discretion = computed(() => rules.value.filter((r) => r.discretion && r.state !== 'not_applicable'));
// The judgements with questions of ours: only there an estimate can become more than "onzeker".
const estimates = computed(() => rules.value.filter((r) => estimable(r) && r.likely.asked));
const answeredLine = (r) => `${T('schatting', 'estimate')} · ${T('beslist', 'decides')}: ${r.judgement.decides[0].short} · ${T(`${r.likely.answered} van ${r.likely.asked} vragen beantwoord`, `${r.likely.answered} of ${r.likely.asked} questions answered`)}`;
const unknown = computed(() => rules.value.filter((r) => r.state === 'unknown'));
const notInPlay = computed(() => rules.value.filter((r) => r.state === 'not_applicable'));
const live = computed(() => map.value.relations.filter((r) => r.state !== 'off'));
const questions = computed(() => openCount(sections.value));
const tensions = computed(() => live.value.filter((r) => r.type === 'policy_tension'));

// A relation that waits for a fact is "mogelijk": counted apart, never as holding and never as absent.
const tiles = computed(() => {
  const possible = tensions.value.filter((r) => r.state === 'depends').length;
  return [
    { key: 'c', go: () => { tab.value = 'relaties'; }, goText: T('Bekijk de relaties.', 'View the relations.'), n: tensions.value.length - possible, text: T(tensions.value.length - possible === 1 ? 'beleidsspanning' : 'beleidsspanningen', tensions.value.length - possible === 1 ? 'policy tension' : 'policy tensions'), sub: possible ? T(`+ ${possible} mogelijk`, `+ ${possible} possible`) : T('tussen regels', 'between rules') },
    // Short words: the tile keeps the number and the label on one row.
    { key: 'd', n: discretion.value.length, text: T('afweging gemeente', 'municipal choice'), sub: T('per geval', 'case by case') },
    { key: 'u', go: () => router.push('/vragen'), goText: T('Naar de vragen.', 'Go to the questions.'), n: unknown.value.length, text: T('onbekend', 'unknown'), sub: questions.value ? `${questions.value} ${T(questions.value === 1 ? 'vraag open' : 'vragen open', questions.value === 1 ? 'question open' : 'questions open')}` : T('geen vragen open', 'no questions open') },
  ];
});

const regimes = computed(() => {
  const groups = new Map();
  for (const r of rules.value.filter((x) => x.state !== 'not_applicable' && matches(x))) {
    if (!groups.has(r.node.regime)) groups.set(r.node.regime, []);
    groups.get(r.node.regime).push(r);
  }
  return [...groups].map(([name, list]) => ({ name, rules: list }));
});

const TABS = computed(() => [
  { value: 'overzicht', text: T('Overzicht', 'Overview') },
  { value: 'regels', text: `${T('Regels', 'Rules')} (${rules.value.length - notInPlay.value.length})` },
  { value: 'relaties', text: `${T('Relaties', 'Relations')} (${live.value.length})` },
]);
</script>

<template>
  <nldd-container layout="stack">
    <nldd-title
      size="display-3" :heading-level="1" :text="T('Kaart van uw plan', 'Map of your plan')"
      :overline="example ? `${T('Voorbeeldplan', 'Example plan')} ${example.label}` : T('Uw eigen plan', 'Your own plan')"
      :supporting-text="T('Waar belangen uiteenlopen en waar de gemeente beslist. Geen oordeel over uw plan.', 'Where objectives are in tension and where the municipality decides. Not a verdict on your plan.')"
    ></nldd-title>
    <nldd-spacer size="32"></nldd-spacer>

    <template v-if="errors.length">
      <nldd-banner variant="critical" :heading-level="2" :text="T('Uitvoering onvolledig', 'Execution incomplete')" :supporting-text="errors.map(([id,g]) => id + ': ' + g.error).join('; ')"></nldd-banner>
      <nldd-spacer size="32"></nldd-spacer>
    </template>

    <!-- The primary block: the outcome in large type, so the cards carry the weight, not the heading. -->
    <template v-if="estimates.length">
      <nldd-title
        size="display-5" :heading-level="2" :text="T('Waarschijnlijke uitkomst waar een mens beslist', 'Likely outcome where a person decides')"
        :supporting-text="T('Schatting uit uw eigen antwoorden. Geen besluit.', 'Estimate from your own answers. Not a decision.')"
      ></nldd-title>
      <nldd-spacer size="8"></nldd-spacer>
      <nldd-container layout="grid" gap="16">
        <nldd-card v-for="r in estimates" :key="r.id" button :data-testid="`likely-${r.id}`" :data-outcome="r.likely.outcome" :accessible-label="`${r.node.title}: ${likelyTag(r).label}. ${T('Open de vragen.', 'Open the questions.')}`" @click="openRule = r.id">
          <nldd-container padding="24" sm-padding="16">
            <nldd-text size="sm" color="secondary" weight="medium"><p>{{ r.node.title }}</p></nldd-text>
            <nldd-spacer size="4"></nldd-spacer>
            <nldd-text size="display-4"><p>{{ LIKELY_LABEL[r.likely.outcome] }}</p></nldd-text>
            <nldd-spacer size="8"></nldd-spacer>
            <nldd-text size="sm" color="secondary"><p>{{ answeredLine(r) }}</p></nldd-text>
          </nldd-container>
        </nldd-card>
      </nldd-container>
      <nldd-spacer size="32"></nldd-spacer>
    </template>

    <!-- Secondary: three compact counts. Two of them lead somewhere; "municipal choice" is the list on the overview. -->
    <nldd-container layout="grid" column-count="3" sm-column-count="1" gap="8">
      <nldd-card v-for="t in tiles" :key="t.key" :button="t.go ? true : undefined" :data-testid="`map-count-${t.key}`" :accessible-label="t.go ? `${t.n} ${t.text}, ${t.sub}. ${t.goText}` : undefined" @click="t.go?.()">
        <nldd-container layout="row" vertical-alignment="center" padding-block="8" padding-inline="16">
          <nldd-text size="display-5" class="tile-n"><p>{{ t.n }}</p></nldd-text>
          <nldd-spacer size="12" direction="horizontal"></nldd-spacer>
          <div>
            <nldd-text size="sm" weight="medium"><p>{{ t.text }}</p></nldd-text>
            <nldd-text size="sm" color="secondary"><p>{{ t.sub }}</p></nldd-text>
          </div>
          <template v-if="t.go">
            <nldd-spacer size="flexible" direction="horizontal"></nldd-spacer>
            <nldd-icon icon="chevron-right" size="16" color="secondary"></nldd-icon>
          </template>
        </nldd-container>
      </nldd-card>
    </nldd-container>
    <nldd-spacer size="16"></nldd-spacer>

    <nldd-tab-bar ref="tabBar" :accessible-label="T('Onderdelen van de kaart', 'Parts of the map')">
      <nldd-tab-bar-item v-for="t in TABS" :key="t.value" :data-testid="`map-tab-${t.value}`" :text="t.text" :current="tab === t.value || undefined" @select="tab = t.value"></nldd-tab-bar-item>
    </nldd-tab-bar>
    <nldd-spacer size="24"></nldd-spacer>

    <!-- One wrapper for the three tab panels, at least a screen high: while the components of the new tab render, the
         page would otherwise be too short for its scroll position and jump up (measured: 167 px at 1440). -->
    <div class="panel">
    <template v-if="tab === 'overzicht'">
      <RelationList :types="['policy_tension']" :heading-level="2" @open="openRule = $event" />

      <!-- Less up front: only the policy tensions stay open, the other lists are one click deeper. -->
      <template v-if="evidenceMissing.length || discretion.length || unknown.length">
        <nldd-spacer size="32"></nldd-spacer>
        <nldd-accordion>
          <nldd-accordion-item v-if="evidenceMissing.length" :text="`${T('Gemelde ontbrekende stukken', 'Reported missing documents')} (${evidenceMissing.length})`">
            <RuleRows :rules="evidenceMissing" :label="T('Ontbrekende stukken', 'Missing documents')" @open="openRule = $event" />
          </nldd-accordion-item>
          <nldd-accordion-item v-if="discretion.length" :text="`${T('Waar de gemeente beslist', 'Where the municipality decides')} (${discretion.length})`">
            <nldd-text size="sm" color="secondary"><p>{{ T('Hier maakt het bevoegd gezag per geval een afweging. De kaart neemt dat besluit niet.', 'Here the competent authority weighs each case. The map does not make that decision.') }}</p></nldd-text>
            <nldd-spacer size="8"></nldd-spacer>
            <RuleRows :rules="discretion" hide-discretion :label="T('Regels met een afweging van de gemeente', 'Rules with a municipal choice')" @open="openRule = $event" />
          </nldd-accordion-item>
          <nldd-accordion-item v-if="unknown.length" :text="`${T('Nog onbekend', 'Still unknown')} (${unknown.length})`">
            <nldd-text size="sm" color="secondary"><p>{{ T('Hier ontbreekt een feit. Onbekend wordt nooit ja of nee.', 'A fact is missing here. Unknown never becomes yes or no.') }}</p></nldd-text>
            <nldd-spacer size="8"></nldd-spacer>
            <RuleRows :rules="unknown" :label="T('Regels die nog onbekend zijn', 'Rules that are still unknown')" @open="openRule = $event" />
          </nldd-accordion-item>
        </nldd-accordion>
      </template>
    </template>

    <template v-else-if="tab === 'regels'">
      <nldd-text size="sm" color="secondary"><p>{{ T('Kies een regel voor de uitleg, het artikel en met welke regels hij samenhangt.', 'Choose a rule for the explanation, the article and how it relates to other rules.') }}</p></nldd-text>
      <nldd-spacer size="16"></nldd-spacer>
      <nldd-container max-width="480px">
        <nldd-form-field :label="T('Zoek regels, artikelen of bronnen', 'Search rules, articles or sources')">
          <nldd-search-field size="sm" data-testid="rule-search" :value="search" @input="search = $event.target.value ?? ''"></nldd-search-field>
        </nldd-form-field>
      </nldd-container>
      <nldd-spacer size="32"></nldd-spacer>
      <template v-if="!regimes.length && !notInPlay.filter(matches).length">
        <nldd-text size="sm"><p>{{ T('Geen resultaten', 'No results') }}</p></nldd-text>
      </template>
      <nldd-container v-for="g in regimes" :key="g.name" layout="stack">
        <nldd-title size="display-5" :heading-level="2" :text="g.name"></nldd-title>
        <nldd-spacer size="4"></nldd-spacer>
        <RuleRows :rules="g.rules" :label="`${T('Regels', 'Rules')}: ${g.name}`" @open="openRule = $event" />
        <nldd-spacer size="32"></nldd-spacer>
      </nldd-container>
      <nldd-accordion v-if="notInPlay.filter(matches).length">
        <nldd-accordion-item :text="`${T('Speelt niet voor dit plan', 'Does not apply to this plan')} (${notInPlay.filter(matches).length})`">
          <RuleRows :rules="notInPlay.filter(matches)" :label="T('Regels die niet spelen', 'Rules that do not apply')" @open="openRule = $event" />
        </nldd-accordion-item>
      </nldd-accordion>
    </template>

    <template v-else>
      <nldd-segmented-control :value="relView" size="sm" :accessible-label="T('Relaties als lijst of als graaf', 'Relations as a list or a graph')" @change="relView = $event.target.value">
        <nldd-segmented-control-item value="lijst" :text="T('Lijst', 'List')" :selected="relView === 'lijst' || undefined"></nldd-segmented-control-item>
        <nldd-segmented-control-item value="graaf" :text="T('Graaf', 'Graph')" :selected="relView === 'graaf' || undefined"></nldd-segmented-control-item>
      </nldd-segmented-control>
      <nldd-spacer size="16"></nldd-spacer>
      <RelationGraph v-if="relView === 'graaf'" @open="openRule = $event" />
      <RelationList v-else :heading-level="2" @open="openRule = $event" />
    </template>

    <!-- Actions close the page; the export is the quiet last one, on every tab. -->
    <nldd-spacer size="32"></nldd-spacer>
    <div class="actions">
      <template v-if="tab === 'overzicht'">
        <nldd-button size="sm" :appearance="questions ? 'primary' : 'neutral-tinted'" :text="questions ? `${T('Vragen beantwoorden', 'Answer questions')} (${questions} open)` : T('Antwoorden aanpassen', 'Change answers')" @click="router.push('/vragen')"></nldd-button>
        <nldd-button size="sm" appearance="neutral-tinted" :text="T('Alle regels', 'All rules')" end-icon="arrow-right" @click="showTab('regels')"></nldd-button>
      </template>
      <nldd-button size="sm" data-testid="export-assessment" appearance="neutral-transparent" start-icon="download" :text="T('Exporteer beoordeling (JSON)', 'Export assessment (JSON)')" @click="download"></nldd-button>
    </div>

    </div>

    <ArticleSheet v-model:rule="openRule" />
  </nldd-container>
</template>

<style scoped>
/* Keeps the scroll position when a tab is chosen: the panel never gets shorter than the screen. */
.panel { min-height: 100dvh; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
/* The count keeps its width, so the labels of the three tiles start on one line. */
.tile-n { min-width: 2ch; flex-shrink: 0; }
</style>
