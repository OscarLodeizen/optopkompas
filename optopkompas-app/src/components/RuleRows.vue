<script setup>
// Rules as short rows: the name and one tag. Source, description, relations and law text are in
// the article sheet a row opens (progressive disclosure: the row says what, the sheet says why).
// List pattern from NederlandseDigitaleDienst/regelrecht, frontend-poc-regels-op-een-plek ToetsTab.vue (EUPL-1.2).
// Not its colours: that PoC gives a verdict, this map does not, so no tag is green or red.
import { ruleTag } from '../labels.js';
import { T } from '../i18n.js';

defineProps({
  rules: { type: Array, required: true },
  label: { type: String, required: true },
  // In the list "Waar de gemeente beslist" every row would carry the same tag.
  hideDiscretion: { type: Boolean, default: false },
});
const emit = defineEmits(['open']);
// Only an unknown rule gets a second line, and only a count: the sheet names what is missing.
const supporting = (r) => (r.state === 'unknown' && r.missing.length ? `${r.missing.length} ${r.missing.length === 1 ? T('feit ontbreekt', 'fact missing') : T('feiten ontbreken', 'facts missing')}` : '');
</script>

<template>
  <nldd-list appearance="simple" :accessible-label="label">
    <nldd-list-item v-for="r in rules" :key="r.id" :data-testid="`rule-${r.id}`" :data-state="r.state" :data-value="String(r.value)" size="md" button :accessible-label="`${r.node.title}: ${ruleTag(r).text}. ${T('Open de uitleg.', 'Open the explanation.')}`" @click="emit('open', r.id)">
      <nldd-text-cell :text="r.node.title" :supporting-text="supporting(r)"></nldd-text-cell>
      <nldd-cell width="fit-content">
        <div class="tags">
          <nldd-tag v-if="!hideDiscretion && r.discretion && r.state !== 'not_applicable'" size="md" color="accent" :text="T('afweging gemeente', 'municipal choice')"></nldd-tag>
          <nldd-tag size="md" :color="ruleTag(r).color" :icon="ruleTag(r).icon || undefined" :text="ruleTag(r).text"></nldd-tag>
        </div>
      </nldd-cell>
      <nldd-icon-cell icon="chevron-right" size="16" color="secondary" disclosure></nldd-icon-cell>
    </nldd-list-item>
  </nldd-list>
</template>

<style scoped>
/* Side by side; stacked on a phone, so it keeps room for the name. */
.tags { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px 8px; }
@media (max-width: 560px) {
  .tags { flex-direction: column; align-items: flex-end; }
}
</style>
