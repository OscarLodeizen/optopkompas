<script setup>
// The article behind a rule, in a sheet from the right: text and link of each source, and for a
// rule on the engine the logic (YAML) and the reasoning (trace).
// Sheet pattern from NederlandseDigitaleDienst/regelrecht, frontend-poc-regels-op-een-plek
// src/components/ArtikelSheet.vue (EUPL-1.2).
import { computed, ref, watch } from 'vue';
import { evaluation, laws, map, model } from '../state.js';
import { ORIGIN_LABEL, RELATION_LABEL, judgementTag, likelyTag, missingText, ruleSource, ruleTag, sourceLine } from '../labels.js';
import JudgementPanel from './JudgementPanel.vue';
import { T, en } from '../i18n.js';
import { estimable } from '../map/judgement.js';

const ruleId = defineModel('rule', { type: String, default: null });
const view = ref('tekst');
// The rules opened from inside the sheet ("Samenhang"), so the reader can step back without closing it
// and finding the rule on the map again. Opening a rule from the page, or closing the sheet, starts over.
const trail = ref([]);
let stepping = false;
function goTo(id) { stepping = true; trail.value.push(ruleId.value); ruleId.value = id; }
function back() { if (!trail.value.length) return; stepping = true; ruleId.value = trail.value.pop(); }
watch(ruleId, () => {
  view.value = 'tekst';
  if (!stepping) trail.value = [];
  stepping = false;
});
const previous = computed(() => map.value?.rules.find((r) => r.id === trail.value.at(-1)) ?? null);

const rule = computed(() => map.value?.rules.find((r) => r.id === ruleId.value) ?? null);
const group = computed(() => model.value.engine_groups.find((g) => g.id === rule.value?.group) ?? null);
const article = computed(() => (group.value
  ? laws.value.find((l) => l.id === group.value.law_id)?.articles.find((a) => a.number === group.value.article) ?? null
  : null));
const sources = computed(() => (rule.value?.node.sources ?? []).map((code) => ({ code, ...model.value.sources[code] })).filter((s) => s.instrument));
// The relations in play that name this rule; each opens the other rule.
const relations = computed(() => (rule.value
  ? map.value.relations
    .filter((r) => r.state !== 'off' && (r.a.id === rule.value.id || r.b.id === rule.value.id))
    .map((r) => ({ ...r, other: r.a.id === rule.value.id ? r.b : r.a }))
  : []));
const trace = computed(() => (group.value ? evaluation.value.groups[group.value.id] : null));
</script>

<template>
  <nldd-sheet placement="right" width="640px" :open="!!rule || undefined" :accessible-label="T('Artikel bij de regel', 'Article behind the rule')" @close="ruleId = null">
    <template v-if="rule">
      <nldd-top-title-bar :text="rule.node.regime" :heading-level="2" data-testid="sheet-bar" :back-text="previous ? previous.node.title : ''" @back="back">
        <nldd-icon-button slot="toolbar" size="sm" icon="close" :text="T('Sluiten', 'Close')" appearance="neutral-tinted" @click="ruleId = null"></nldd-icon-button>
      </nldd-top-title-bar>
      <!-- Keyed by rule: opening another rule from "Samenhang" starts at the top, not at the old scroll position. -->
      <div :key="rule.id" class="content">
        <nldd-title size="display-4" :heading-level="3" :text="rule.node.title" :supporting-text="ruleSource(model, rule)"></nldd-title>
        <nldd-spacer size="8"></nldd-spacer>
        <!-- 2026-12-09: only the tags that matter up front; origin and verification moved to the xs line below. -->
        <div class="tags">
          <nldd-tag :color="ruleTag(rule).color" :icon="ruleTag(rule).icon || undefined" :text="ruleTag(rule).text"></nldd-tag>
          <nldd-tag v-if="estimable(rule) && rule.likely.asked && !rule.openTerms.length" data-testid="likely-tag" :color="likelyTag(rule).color" :icon="likelyTag(rule).icon" :text="`${T('schatting', 'estimate')}: ${likelyTag(rule).text}`"></nldd-tag>
          <nldd-tag v-if="rule.discretion" color="accent" :text="T('afweging gemeente', 'municipal choice')"></nldd-tag>
          <nldd-tag v-else-if="rule.awaits" :color="judgementTag(rule).color" :icon="judgementTag(rule).icon" :text="judgementTag(rule).label"></nldd-tag>
        </div>
        <nldd-spacer size="4"></nldd-spacer>
        <nldd-text size="xs" color="secondary"><p><template v-if="rule.origin !== 'not_modelled'">{{ ORIGIN_LABEL[rule.origin] }} · </template>{{ rule.node.verified ? T('geverifieerd', 'verified') : T('niet geverifieerd', 'not verified') }}</p></nldd-text>
        <nldd-spacer size="16"></nldd-spacer>
        <nldd-text size="sm"><p>{{ rule.node.description }}</p></nldd-text>

        <!-- Who decides and what they look at; a rule with open terms of its own article keeps the admonition below. -->
        <template v-if="rule.awaits && !rule.openTerms.length">
          <nldd-spacer size="32"></nldd-spacer>
          <JudgementPanel :rule="rule" />
        </template>
        <template v-else-if="rule.discretion">
          <nldd-spacer size="32"></nldd-spacer>
          <nldd-admonition variant="accent" :text="T('Hier maakt een bevoegd gezag een afweging', 'Here an authority makes a choice')" :heading-level="3">
            <nldd-text size="sm">
              <template v-if="rule.openTerms.length">
                <p v-for="t in rule.openTerms" :key="t.id">{{ t.description }} {{ T('Beslist per geval door', 'Decided case by case by') }}: {{ t.decided_per_case_by }}. {{ T('Grondslag', 'Legal basis') }}: {{ t.legal_basis }}.</p>
              </template>
              <p v-else>{{ T('Beslist door', 'Decided by') }}: {{ rule.node.authority ?? T('het bevoegd gezag', 'the competent authority') }}. {{ T('De kaart voorspelt die keuze niet.', 'The map does not predict that choice.') }}</p>
            </nldd-text>
          </nldd-admonition>
        </template>

        <template v-if="rule.state === 'unknown' && rule.missing.length">
          <nldd-spacer size="16"></nldd-spacer>
          <nldd-admonition variant="warning" :text="T('Nog onbekend: dit ontbreekt', 'Still unknown: this is missing')" :heading-level="3">
            <nldd-text size="sm"><p v-for="m in missingText(model, rule.missing)" :key="m">{{ m }}</p></nldd-text>
          </nldd-admonition>
        </template>

        <!-- 2026-12-09: relations and sources are reference material, collapsed by default, with counts. -->
        <template v-if="relations.length">
          <nldd-spacer size="32"></nldd-spacer>
          <nldd-accordion>
            <nldd-accordion-item :text="`${T('Samenhang met andere regels', 'Relations with other rules')} (${relations.length})`">
              <nldd-text size="xs" color="secondary"><p>{{ T('Niet juridisch geverifieerd.', 'Not legally verified.') }}</p></nldd-text>
              <nldd-spacer size="8"></nldd-spacer>
              <nldd-list appearance="simple" :accessible-label="T('Samenhang met andere regels', 'Relations with other rules')">
                <nldd-list-item v-for="r in relations" :key="r.id" size="md" button :accessible-label="`${RELATION_LABEL[r.type]}: ${r.other.node.title}. ${T('Open de uitleg.', 'Open the explanation.')}`" @click="goTo(r.other.id)">
                  <nldd-text-cell :overline="RELATION_LABEL[r.type] + (r.state === 'depends' ? T(' · mogelijk', ' · possible') : '')" :text="r.other.node.title" :supporting-text="r.state === 'depends' ? `${T('Nog nodig', 'Still needed')}: ${missingText(model, r.missing).join('; ')}` : r.rel.reason"></nldd-text-cell>
                  <nldd-icon-cell icon="chevron-right" disclosure></nldd-icon-cell>
                </nldd-list-item>
              </nldd-list>
            </nldd-accordion-item>
          </nldd-accordion>
        </template>
        <!-- Source, law text, YAML and reasoning: a collapsed admonition, since an accordion item may not hold the segmented control or headings (nldd lint hints). -->
        <nldd-spacer :size="relations.length ? '16' : '32'"></nldd-spacer>
        <nldd-admonition variant="neutral" collapsible collapsed :text="`${article ? T('Bron, YAML en redenering', 'Source, YAML and reasoning') : T('Bron en wettekst', 'Source and law text')} (${sources.length})`">
            <template v-if="article">
              <nldd-segmented-control :value="view" size="sm" :accessible-label="T('Tekst, YAML of redenering', 'Text, YAML or reasoning')" @change="view = $event.target.value">
                <nldd-segmented-control-item value="tekst" :text="T('Tekst', 'Text')" :selected="view === 'tekst' || undefined"></nldd-segmented-control-item>
                <nldd-segmented-control-item value="yaml" text="YAML" :selected="view === 'yaml' || undefined"></nldd-segmented-control-item>
                <nldd-segmented-control-item value="redenering" :text="T('Redenering', 'Reasoning')" :selected="view === 'redenering' || undefined"></nldd-segmented-control-item>
              </nldd-segmented-control>
              <nldd-spacer size="16"></nldd-spacer>
            </template>

            <template v-if="view === 'tekst' || !article">
              <nldd-text v-if="!sources.length" size="sm" color="secondary"><p>{{ T('Bij deze regel is geen bron vastgelegd.', 'No source is recorded for this rule.') }}</p></nldd-text>
              <template v-for="(s, si) in sources" :key="s.code">
                <nldd-spacer v-if="si" size="32"></nldd-spacer>
                <nldd-title size="display-6" :heading-level="3" :text="sourceLine(s)" :supporting-text="s.version ? `${T('Versie', 'Version')} ${s.version}` : ''"></nldd-title>
                <!-- The law text as it is, one paragraph per line of the source; blank lines carry no meaning. -->
                <template v-for="(x, i) in s.excerpts ?? []" :key="i">
                  <nldd-spacer size="8"></nldd-spacer>
                  <nldd-text size="md"><p v-for="(line, k) in String(x.text).split(/\n+/).filter((l) => l.trim())" :key="k">{{ line }}</p></nldd-text>
                </template>
                <template v-if="s.source_note">
                  <nldd-spacer size="8"></nldd-spacer>
                  <nldd-text size="sm"><p>{{ s.source_note }}</p><p v-if="s.pages">{{ T('Bronpagina’s', 'Source pages') }}: {{ s.pages }}</p></nldd-text>
                </template>
                <template v-if="!(s.excerpts ?? []).length && !s.source_note">
                  <nldd-spacer size="8"></nldd-spacer>
                  <nldd-text size="sm" color="secondary"><p>{{ T('De tekst van deze bron is niet opgenomen. Lees hem bij de bron.', 'The text of this source is not included. Read it at the source.') }}</p></nldd-text>
                </template>
                <template v-if="s.url">
                  <nldd-spacer size="8"></nldd-spacer>
                  <nldd-link :href="s.url" target="_blank" rel="noopener" :text="T('Open bij de bron', 'Open at the source')" end-icon="external-link"></nldd-link>
                </template>
              </template>
            </template>
            <template v-else-if="view === 'yaml'">
              <nldd-text size="xs" color="secondary"><p>{{ T(`De logica van artikel ${article.number} in het regelbestand: zo rekent de engine. Door studenten opgesteld, niet juridisch getoetst.`, `The logic of article ${article.number} in the law file: this is how the engine computes. Written by students, not legally reviewed.`) }}</p></nldd-text>
              <nldd-spacer size="8"></nldd-spacer>
              <nldd-code-viewer wrap language="yaml">{{ article.yaml }}</nldd-code-viewer>
            </template>
            <template v-else>
              <nldd-text size="xs" color="secondary"><p>{{ T('De redenering van de engine voor dit plan', 'The engine\'s reasoning for this plan') }}<template v-if="trace?.hash">, {{ T('op regelbestand', 'on law file') }} {{ trace.hash.slice(0, 19) }}… ({{ T('geldig vanaf', 'valid from') }} {{ trace.validFrom }})</template>.</p></nldd-text>
              <nldd-spacer size="8"></nldd-spacer>
              <nldd-banner v-if="trace?.error" variant="critical" size="sm" :heading-level="3" :text="T('De engine gaf een fout', 'The engine returned an error')" :supporting-text="trace.error"></nldd-banner>
              <nldd-code-viewer v-else wrap language="text">{{ trace?.trace }}</nldd-code-viewer>
            </template>
        </nldd-admonition>

        <!-- 2026-12-09: the English reading-aid note is skippable metadata, so it closes the sheet. -->
        <template v-if="en()">
          <nldd-spacer size="32"></nldd-spacer>
          <nldd-text size="xs" color="secondary"><p>English is a reading aid. Law text, source notes, article logic and the engine's reasoning are in Dutch; consult the original source.</p></nldd-text>
        </template>
      </div>
    </template>
  </nldd-sheet>
</template>

<style scoped>
.content {
  flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  /* 2026-12-09: no gap; nldd-spacer sets the rhythm between blocks. */
  padding: 8px 20px 24px; display: flex; flex-direction: column;
}
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
