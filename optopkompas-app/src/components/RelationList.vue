<script setup>
// The relations in play, per type. Each of the two rules of a relation opens its own article.
// A row: the pair of rules on one line (what), the reason under it in secondary text (why).
import { computed } from 'vue';
import { map } from '../state.js';
import { RELATION_HEADING, RELATION_HELP } from '../labels.js';
import { T } from '../i18n.js';

const props = defineProps({
  types: { type: Array, default: () => ['policy_tension', 'depends_on', 'reinforces', 'separate'] },
  headingLevel: { type: Number, default: 3 },
});
const emit = defineEmits(['open']);

const groups = computed(() => props.types
  .map((type) => ({ type, relations: map.value.relations.filter((r) => r.type === type && r.state !== 'off') }))
  .filter((g) => g.relations.length));
const all = computed(() => props.types.length === 4);
const hidden = computed(() => map.value.relations.filter((r) => r.state === 'off').length);
const unverified = computed(() => groups.value.every((g) => g.relations.every((r) => !r.rel.verified)));
// "(3 + 2 mogelijk)": a possible relation is never counted as one that holds (the tiles do the same).
const count = (list) => {
  const possible = list.filter((r) => r.state === 'depends').length;
  const holds = list.length - possible;
  if (!possible) return `${holds}`;
  const word = T('mogelijk', 'possible');
  return holds ? `${holds} + ${possible} ${word}` : `${possible} ${word}`;
};

// "Depends on" has a direction: a depends on b. The other types are symmetric.
const between = (r) => (r.type === 'depends_on' ? T('hangt af van', 'depends on') : T('en', 'and'));
// A possible relation shows how many facts it waits for; the full list is in the sheet of each rule.
const supporting = (r) => (r.state === 'depends'
  ? `${T('Speelt mogelijk', 'May apply')}: ${r.missing.length} ${r.missing.length === 1 ? T('feit ontbreekt', 'fact missing') : T('feiten ontbreken', 'facts missing')}. ${r.rel.reason ?? ''}`
  : r.rel.reason);
</script>

<template>
  <nldd-container layout="stack">
    <nldd-inline-dialog v-if="!groups.length" icon="inbox" :text="all ? T('Geen relaties voor dit plan', 'No relations for this plan') : T('Geen beleidsspanningen voor dit plan', 'No policy tensions for this plan')" :supporting-text="T('Met de feiten die nu bekend zijn speelt geen van deze relaties.', 'With the facts known now, none of these relations applies.')"></nldd-inline-dialog>
    <nldd-container v-for="g in groups" :key="g.type" layout="stack">
      <nldd-title size="display-5" :heading-level="headingLevel" :text="`${RELATION_HEADING[g.type]} (${count(g.relations)})`" :supporting-text="RELATION_HELP[g.type]"></nldd-title>
      <nldd-spacer size="4"></nldd-spacer>
      <nldd-list appearance="simple" :accessible-label="RELATION_HEADING[g.type]">
        <nldd-list-item v-for="r in g.relations" :key="r.id" size="sm">
          <nldd-cell width="full">
            <nldd-container padding-block="8">
              <div class="pair">
                <nldd-button size="sm" appearance="accent-transparent" end-icon="chevron-right" :text="r.a.node.title" :accessible-label="`${r.a.node.title}: ${T('open de uitleg', 'open the explanation')}`" @click="emit('open', r.a.id)"></nldd-button>
                <nldd-text size="sm" color="secondary"><p>{{ between(r) }}</p></nldd-text>
                <nldd-button size="sm" appearance="accent-transparent" end-icon="chevron-right" :text="r.b.node.title" :accessible-label="`${r.b.node.title}: ${T('open de uitleg', 'open the explanation')}`" @click="emit('open', r.b.id)"></nldd-button>
                <nldd-tag v-if="r.state === 'depends'" size="sm" color="warning" :text="T('mogelijk', 'possible')"></nldd-tag>
                <nldd-tag v-if="r.rel.verified" size="sm" color="neutral" :text="T('geverifieerd', 'verified')"></nldd-tag>
              </div>
              <nldd-spacer size="4"></nldd-spacer>
              <nldd-text size="sm" color="secondary" class="reason"><p>{{ supporting(r) }}</p></nldd-text>
            </nldd-container>
          </nldd-cell>
        </nldd-list-item>
      </nldd-list>
      <nldd-spacer size="16"></nldd-spacer>
    </nldd-container>
    <!-- Shown under every list, the overview too: the relations are our own data, no lawyer checked them. -->
    <nldd-text v-if="groups.length || (all && hidden)" size="sm" color="secondary">
      <p><template v-if="all && hidden">{{ T(`${hidden} van de ${map.relations.length} relaties spelen niet voor dit plan.`, `${hidden} of the ${map.relations.length} relations do not apply to this plan.`) }} </template><template v-if="groups.length">{{ unverified ? T('Geen van deze relaties is juridisch geverifieerd.', 'None of these relations is legally verified.') : T('Alleen relaties met het label geverifieerd zijn door een jurist gecontroleerd.', 'Only relations labelled verified were checked by a lawyer.') }}</template></p>
    </nldd-text>
  </nldd-container>
</template>

<style scoped>
/* 2026-12-09: the row's padding and the space under the pair moved to nldd-container and nldd-spacer (was .relation). */
/* One measure for every reason, wrapped line by line: balanced wrapping left one-word last lines. */
.reason :deep(p) { max-width: 72ch; text-wrap: wrap; }
/* The two rules are text buttons: pulled left by their own inset, so their text lines up with the reason. */
.pair { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-left: -8px; }
</style>
