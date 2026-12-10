<script setup>
// Step 1, "Uw plan": begin with an own plan or with one of the example plans of the rule model.
// 2026-12-09: examples are secondary (display-5, 32 above them, 16 inside); the card grid is an nldd-container grid.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { model, startPlan } from '../state.js';
import { T } from '../i18n.js';

const router = useRouter();
// The example without facts is the "own plan" button.
const examples = computed(() => model.value.scenarios.filter((s) => Object.values(s.facts).some((v) => v !== null)));

function begin(example) {
  startPlan(example);
  router.push(example ? '/kaart' : '/vragen');
}
</script>

<template>
  <nldd-container layout="stack">
    <nldd-title
      size="display-3" :heading-level="1" :overline="T('Optoppen in Rotterdam', 'Optopping in Rotterdam')"
      :text="T('Zie welke regels uw optopping raakt', 'See which rules your optopping meets')"
      :supporting-text="T('Beantwoord een paar vragen. U ziet waar belangen uiteenlopen en waar de gemeente beslist.', 'Answer a few questions about adding storeys with new homes. You see where objectives are in tension and where the municipality decides.')"
    ></nldd-title>
    <nldd-spacer size="16"></nldd-spacer>
    <div>
      <nldd-button appearance="primary" :text="T('Begin met uw plan', 'Start with your plan')" end-icon="arrow-right" @click="begin(null)"></nldd-button>
    </div>
    <nldd-spacer size="32"></nldd-spacer>

    <nldd-title size="display-5" :heading-level="2" :text="T('Of bekijk een voorbeeld', 'Or look at an example')" :supporting-text="T('Verzonnen plannen, al ingevuld.', 'Made-up plans, already filled in.')"></nldd-title>
    <nldd-spacer size="16"></nldd-spacer>
    <nldd-container layout="grid" column-count="1" md-column-count="2" lg-column-count="4" gap="16">
      <nldd-card v-for="s in examples" :key="s.id" :data-testid="`scenario-${s.id}`" class="example" button :accessible-label="`${T('Voorbeeldplan', 'Example plan')} ${s.label}`" @click="begin(s)">
        <div class="example-body">
          <nldd-title size="display-6" :heading-level="3" :text="s.label"></nldd-title>
          <nldd-spacer size="4"></nldd-spacer>
          <nldd-text size="sm" color="secondary"><p>{{ s.description }}</p></nldd-text>
          <nldd-spacer size="12"></nldd-spacer>
          <!-- The whole card is the button; this line shows that it is one. -->
          <div class="go">
            <nldd-text size="sm" weight="medium" color="accent"><p>{{ T('Bekijk de kaart', 'View the map') }}</p></nldd-text>
            <nldd-icon icon="arrow-right" size="16" color="accent"></nldd-icon>
          </div>
        </div>
      </nldd-card>
    </nldd-container>
  </nldd-container>
</template>

<style scoped>
/* The examples share a row at equal height; "Bekijk de kaart" stays at the bottom of each card. */
.example { height: 100%; }
.example-body { box-sizing: border-box; height: 100%; padding: 16px; display: flex; flex-direction: column; text-align: left; }
.go { display: flex; align-items: center; gap: 6px; margin-top: auto; }
</style>
