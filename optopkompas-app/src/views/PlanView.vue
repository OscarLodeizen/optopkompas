<script setup>
// Step 2, "Vragen": one section at a time, so the screen never shows 30 questions at once.
// First the facts that switch rules on or off, then what the engine names as missing per article,
// then the reported findings. After every answer the engine runs again (state.js), so the sections
// can change; the current one is kept by id.
// 2026-12-09: help text is the field's supporting-label (label, help and control stay one tight group);
// 24 between questions; the tab bar's own overflow menu ("More parts") takes the tabs that do not fit.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { model, plan, sections, setFact } from '../state.js';
import { openCount } from '../engine/questions.js';
import { sectionTitle } from '../labels.js';
import { T, en } from '../i18n.js';

const router = useRouter();
// The tab bar's overflow button; the design system ships it in Dutch.
const TAB_BAR_EN = { 'components.tab-bar.overflow-action': 'More parts' };
const TAB_BAR_NL = { 'components.tab-bar.overflow-action': 'Meer onderdelen' };
const open = computed(() => openCount(sections.value));
const currentId = ref(null);
// If the current section drops out after an answer, stay at the same place instead of jumping to the first.
const lastIndex = ref(0);
const index = computed(() => {
  const i = sections.value.findIndex((s) => s.id === currentId.value);
  return i >= 0 ? i : Math.max(0, Math.min(lastIndex.value, sections.value.length - 1));
});
const current = computed(() => sections.value[index.value]);
const last = computed(() => index.value >= sections.value.length - 1);
const title = (s) => sectionTitle(model.value, s);
const leftIn = (s) => s.questions.filter((q) => q.open).length;

// A new section starts at the top: "Volgende" sits under the questions, so the old scroll position hid the next ones.
function show(i) {
  const s = sections.value[i];
  if (!s) return;
  currentId.value = s.id;
  lastIndex.value = i;
  document.getElementById('hoofdinhoud')?.scrollTo({ top: 0 });
}
const go = (step) => show(index.value + step);
const choice = (id) => (plan.skipped[id] ? 'skip' : plan.facts[id] === true ? 'ja' : plan.facts[id] === false ? 'nee' : '');
const VALUE = { ja: true, nee: false, skip: 'skip' };
function number(event, id) {
  const raw = event.target.value;
  const value = raw === null || raw === '' || raw === undefined ? null : Number(raw);
  setFact(id, value !== null && (!Number.isFinite(value) || value < 0) ? null : value);
}
const openText = computed(() => (open.value
  ? T(`Nog ${open.value} ${open.value === 1 ? 'vraag' : 'vragen'} open`, `${open.value} ${open.value === 1 ? 'question' : 'questions'} still open`)
  : T('Geen vragen meer open', 'No questions open')));
</script>

<template>
  <nldd-container layout="stack">
    <nldd-title
      size="display-3" :heading-level="1" :text="T('Vragen over uw plan', 'Questions about your plan')"
      :supporting-text="T('Alleen wat de kaart nog kan veranderen. Weet u iets niet? Kies ‘Weet ik niet’.', 'Only what can still change the map. Not sure? Choose ‘Don’t know’.')"
    ></nldd-title>
    <nldd-spacer size="16"></nldd-spacer>

    <nldd-tab-bar :accessible-label="T('Onderdelen van de vragen', 'Parts of the questions')" :translations.prop="en() ? TAB_BAR_EN : TAB_BAR_NL">
      <nldd-tab-bar-item
        v-for="(s, i) in sections" :key="s.id" :data-testid="`section-${s.id}`"
        :text="leftIn(s) ? `${title(s).text} (${leftIn(s)})` : title(s).text"
        :current="i === index || undefined" @select="show(i)"
      ></nldd-tab-bar-item>
    </nldd-tab-bar>
    <nldd-spacer size="32"></nldd-spacer>

    <template v-if="current">
      <nldd-title size="display-5" :heading-level="2" :overline="T(`Deel ${index + 1} van ${sections.length}`, `Part ${index + 1} of ${sections.length}`)" :text="title(current).text"></nldd-title>
      <nldd-spacer size="8"></nldd-spacer>
      <!-- Why we ask is a detail most people skip: folded. -->
      <nldd-accordion>
        <nldd-accordion-item :text="T('Waarom vragen we dit?', 'Why do we ask this?')">
          <nldd-text size="sm"><p>{{ title(current).why }}</p></nldd-text>
        </nldd-accordion-item>
      </nldd-accordion>
      <nldd-spacer size="24"></nldd-spacer>

      <nldd-form class="questions" novalidate @submit.prevent="last ? router.push('/kaart') : go(1)">
        <nldd-form-field v-for="q in current.questions" :key="q.fact.id" :data-testid="`fact-${q.fact.id}`" :label="q.fact.label" :supporting-label="q.fact.help || ''">
          <nldd-number-field
            v-if="q.fact.type === 'number'" size="sm" width="200px" min="0" step="any"
            :accessible-label="q.fact.label" :value="plan.facts[q.fact.id] ?? null" @change="number($event, q.fact.id)"
          ></nldd-number-field>
          <div v-if="q.fact.type === 'number'" class="answer">
            <nldd-button size="sm" appearance="neutral-tinted" :text="T('Weet ik niet', 'Don’t know')" @click="setFact(q.fact.id, 'skip')"></nldd-button>
            <nldd-tag v-if="plan.skipped[q.fact.id]" color="warning" :text="T('Onbekend', 'Unknown')"></nldd-tag>
          </div>
          <div v-else class="answer">
            <nldd-segmented-control size="md" width="400px" :accessible-label="q.fact.label" :value="choice(q.fact.id)" @change="setFact(q.fact.id, VALUE[$event.target.value] ?? null)">
              <nldd-segmented-control-item value="ja" :text="T('Ja', 'Yes')" :selected="choice(q.fact.id) === 'ja' || undefined"></nldd-segmented-control-item>
              <nldd-segmented-control-item value="nee" :text="T('Nee', 'No')" :selected="choice(q.fact.id) === 'nee' || undefined"></nldd-segmented-control-item>
              <nldd-segmented-control-item value="skip" :text="T('Weet ik niet', 'Don’t know')" :selected="choice(q.fact.id) === 'skip' || undefined"></nldd-segmented-control-item>
            </nldd-segmented-control>
            <!-- "Weet ik niet" is not an answer like Ja or Nee: say what it does to the map. -->
            <nldd-tag v-if="choice(q.fact.id) === 'skip'" size="sm" color="warning" icon="question-mark-circle" :text="T('blijft onbekend op de kaart', 'stays unknown on the map')"></nldd-tag>
          </div>
        </nldd-form-field>
      </nldd-form>
      <nldd-spacer v-if="current.settled" size="16"></nldd-spacer>
      <nldd-text v-if="current.settled" size="xs" color="secondary">
        <p>{{ T(`${current.settled} ${current.settled === 1 ? 'vraag is' : 'vragen zijn'} hier niet meer nodig: uw antwoorden leggen de uitkomst al vast.`, `${current.settled} ${current.settled === 1 ? 'question is' : 'questions are'} no longer needed here: your answers already settle the outcome.`) }}</p>
      </nldd-text>
    </template>
    <nldd-spacer size="24"></nldd-spacer>

    <!-- Stays in view while the questions scroll: back, forward, or straight to the map. -->
    <div class="sticky-bar">
      <nldd-text size="sm" weight="medium"><p>{{ openText }}</p></nldd-text>
      <div class="actions">
        <nldd-button v-if="index > 0" appearance="neutral-tinted" start-icon="arrow-left" :text="T('Vorige', 'Previous')" @click="go(-1)"></nldd-button>
        <nldd-button v-if="!last" appearance="neutral-base" :text="T('Naar de kaart', 'To the map')" @click="router.push('/kaart')"></nldd-button>
        <nldd-button v-if="!last" appearance="primary" :text="T('Volgende', 'Next')" end-icon="arrow-right" @click="go(1)"></nldd-button>
        <nldd-button v-else appearance="primary" :text="T('Naar de kaart', 'To the map')" end-icon="arrow-right" @click="router.push('/kaart')"></nldd-button>
      </div>
    </div>
  </nldd-container>
</template>

<style scoped>
/* Questions apart from each other (24), more than label, help and control inside one (the field's own 4-8). */
.questions { --semantics-forms-fields-gap: var(--primitives-space-24); }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.answer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.sticky-bar {
  position: sticky; bottom: 0; z-index: 2;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px;
  padding-block: 10px;
  /* The surface colour of the page, so the bar is not a black band in dark mode. */
  background: var(--semantics-surfaces-tinted-background-color);
  border-top: var(--semantics-dividers-thickness) solid var(--semantics-dividers-color);
}
</style>
