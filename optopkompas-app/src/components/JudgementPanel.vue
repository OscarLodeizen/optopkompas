<script setup>
// A rule where a person decides: who decides, on which basis, and what they look at. Under a
// criterion the user can note an own estimate. From those answers the panel shows a likely outcome
// (rule.likely, one fixed rule in src/map/judgement.js): an estimate under a normal, reasonable
// judgement that names who decides. It never reaches the engine or the state of a rule, and it is
// never shown as a decision or a pass. No green, no red.
// Idea from the interview with a RegelRecht expert (2026-12-09); see src/map/judgement.js.
import { computed } from 'vue';
import { plan, setEstimate } from '../state.js';
import { LIKELY_LABEL, likelyLine, sourceLine } from '../labels.js';
import { tally } from '../map/judgement.js';
import { T } from '../i18n.js';

const props = defineProps({ rule: { type: Object, required: true } });
const j = computed(() => props.rule.judgement);
const names = (actors) => actors.map((a) => a.name).join(T(' of ', ' or '));
const count = computed(() => tally(j.value, plan.estimates));
const choice = (id) => ({ true: 'ja', false: 'nee', skip: 'skip' }[String(plan.estimates[id])] ?? '');
const VALUE = { ja: true, nee: false, skip: 'skip' };
// The likely outcome and the questions that drove it, in the words of the panel.
const likely = computed(() => props.rule.likely);
const drivers = computed(() => j.value.criteria.filter((c) => likely.value.because.includes(c.id)).map((c) => c.ask));
const reason = computed(() => {
  const { outcome, because, asked } = likely.value;
  if (!asked) return T('Bij dit oordeel staan geen vragen, dus er is niets om een schatting op te baseren.', 'This judgement has no questions, so there is nothing to base an estimate on.');
  if (outcome === 'likely_positive') return T(`Omdat u op alle ${asked} vragen ja antwoordde.`, `Because you answered yes to all ${asked} questions.`);
  if (outcome === 'likely_negative') return T(`Omdat u nee antwoordde op ${because.length} van de ${asked} vragen.`, `Because you answered no to ${because.length} of the ${asked} questions.`);
  return T(`Omdat u op ${because.length} van de ${asked} vragen nog geen ja of nee gaf.`, `Because you gave no yes or no yet to ${because.length} of the ${asked} questions.`);
});
const where = (c) => `${sourceLine(c.source)}${c.pages ? `, p. ${c.pages}` : ''}`;
</script>

<template>
  <!-- The likely outcome first: it is what the reader came for. The questions that feed it are below.
       2026-12-09: up front only the headline, the estimate line and (negative/uncertain) the questions
       that drove it; the assumption and the short caveat sit below as xs secondary text. -->
  <nldd-admonition
    v-if="likely" data-testid="likely-outcome" :data-outcome="likely.outcome"
    :variant="likely.outcome === 'uncertain' ? 'warning' : 'neutral'" :icon="likely.outcome === 'uncertain' ? 'question-mark-circle' : 'person'"
    :text="`${T('Waarschijnlijke uitkomst', 'Likely outcome')}: ${LIKELY_LABEL[likely.outcome]}`" :heading-level="3"
  >
    <nldd-text size="sm"><p>{{ likelyLine(rule) }}</p></nldd-text>
    <!-- Always the same lines, whatever the outcome: this box sits above the questions, so a box that
         grew or shrank on an answer moved the question the reader had just clicked. The questions that
         drove the outcome are listed under the questions, where nothing below them can move. -->
    <nldd-spacer size="8"></nldd-spacer>
    <nldd-text size="sm"><p>{{ reason }}</p></nldd-text>
    <nldd-spacer size="8"></nldd-spacer>
    <nldd-text size="xs" color="secondary">
      <p>{{ T('Geen besluit: een eigen schatting, niet juridisch geverifieerd.', 'Not a decision: your own estimate, not legally verified.') }}</p>
      <p v-if="likely.assumes">{{ T('Aanname', 'Assumption') }}: {{ likely.assumes }}</p>
    </nldd-text>
  </nldd-admonition>
  <nldd-spacer v-if="likely" size="16"></nldd-spacer>
  <!-- 2026-12-09: who decides is the title; basis, adviser and note fold away (collapsed). -->
  <nldd-admonition
    variant="accent" collapsible collapsed
    :text="`${T('Beslist door', 'Decided by')}: ${names(j.decides)}`"
  >
    <nldd-text size="sm">
      <p>{{ rule.origin === 'engine' ? T('De engine rekent de voorwaarden na; het besluit is aan een mens.', 'The engine checks the conditions; the decision is a person’s.') : T('Hier beslist een mens, niet de engine.', 'A person decides here, not the engine.') }}</p>
      <p v-if="j.basis">{{ T('Grondslag', 'Basis') }}: {{ sourceLine(j.basis) }}.</p>
      <p v-if="j.advisedBy.length">{{ T('Kan advies geven', 'May advise') }}: {{ names(j.advisedBy) }}<template v-if="j.adviserSource"> ({{ sourceLine(j.adviserSource) }})</template>. {{ j.adviserNote }}</p>
      <p>{{ T('De kaart beslist niet. Bovenaan staat een schatting op basis van uw eigen antwoorden op de vragen hieronder.', 'The map does not decide. Above is an estimate based on your own answers to the questions below.') }}</p>
    </nldd-text>
  </nldd-admonition>

  <template v-if="j.criteria.length">
    <nldd-spacer size="32"></nldd-spacer>
    <nldd-title
      size="display-6" :heading-level="3" :text="`${T('Waar het oordeel op let', 'What the judgement looks at')} (${j.criteria.length})`"
      :supporting-text="T('Onze vragen, met daaronder het citaat uit de bron. Niet juridisch geverifieerd.', 'Our questions, with the quote from the source (in Dutch) below each. Not legally verified.')"
    ></nldd-title>
    <nldd-spacer size="16"></nldd-spacer>
    <!-- 2026-12-09: each criterion leads with our question and its control; the quote and its source follow as secondary text. -->
    <nldd-form novalidate @submit.prevent>
      <template v-for="(c, i) in j.criteria" :key="c.id">
        <nldd-spacer v-if="i" size="24"></nldd-spacer>
        <template v-if="c.ask">
          <nldd-form-field :data-testid="`estimate-${c.id}`" :label="c.ask">
            <nldd-segmented-control size="sm" width="320px" :accessible-label="c.ask" :value="choice(c.id)" @change="setEstimate(c.id, VALUE[$event.target.value] ?? null)">
              <nldd-segmented-control-item value="ja" :text="T('Ja', 'Yes')" :selected="choice(c.id) === 'ja' || undefined"></nldd-segmented-control-item>
              <nldd-segmented-control-item value="nee" :text="T('Nee', 'No')" :selected="choice(c.id) === 'nee' || undefined"></nldd-segmented-control-item>
              <nldd-segmented-control-item value="skip" :text="T('Weet ik niet', 'Don’t know')" :selected="choice(c.id) === 'skip' || undefined"></nldd-segmented-control-item>
            </nldd-segmented-control>
          </nldd-form-field>
          <nldd-spacer size="8"></nldd-spacer>
          <nldd-text size="sm" color="secondary"><p>“{{ c.quote }}”</p></nldd-text>
        </template>
        <nldd-text v-else size="sm"><p>“{{ c.quote }}”</p></nldd-text>
        <nldd-spacer size="4"></nldd-spacer>
        <nldd-text size="xs" color="secondary"><p>{{ where(c) }}</p></nldd-text>
      </template>
    </nldd-form>
    <template v-if="count.asked">
      <nldd-spacer size="24"></nldd-spacer>
      <nldd-text size="sm" data-testid="estimate-tally">
        <p>{{ T(`Uw eigen inschatting: ${count.yes} ja, ${count.no} nee, ${count.unsure} weet ik niet, ${count.open} nog open.`, `Your own estimate: ${count.yes} yes, ${count.no} no, ${count.unsure} don’t know, ${count.open} still open.`) }} {{ T('De regels en relaties op de kaart veranderen er niet door.', 'It does not change the rules and relations on the map.') }}</p>
        <template v-if="likely.outcome !== 'likely_positive' && drivers.length">
          <p>{{ T('Bepalend voor de schatting:', 'What drives the estimate:') }}</p>
          <p v-for="q in drivers" :key="q">– {{ q }}</p>
        </template>
      </nldd-text>
    </template>
  </template>
  <template v-if="j.note">
    <nldd-spacer size="16"></nldd-spacer>
    <nldd-text size="xs" color="secondary"><p>{{ j.note }}</p></nldd-text>
  </template>
</template>
