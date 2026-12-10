<script setup>
// The relations as a graph: rules as boxes per regime, relations as lines per type. The same graph
// can be arranged by who decides: what the user reports, what the engine computes, what waits for a
// person and what is not modelled.
// The design system has no graph component (RegelRecht's own PoC says the same and uses a
// library). The boxes are nldd-card buttons, placed on top of an SVG with the lines; positions and
// lines come from map/graphLayout.js. On a container that is too narrow for the columns the graph
// becomes one column with the lines beside it, so it never scrolls sideways.
// The list view carries the same information and is the accessible one.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { map } from '../state.js';
import { DECIDER_LABEL, RELATION_LABEL, judgementTag, likelyTag, ruleTag } from '../labels.js';
import { T } from '../i18n.js';
import { BY_REGIME, layoutGraph } from '../map/graphLayout.js';
import { DECIDERS, estimable } from '../map/judgement.js';

const emit = defineEmits(['open']);
const frame = ref(null);
const room = ref(0);
let observer = null;
onMounted(() => {
  room.value = frame.value.clientWidth;
  observer = new ResizeObserver(() => { room.value = frame.value?.clientWidth ?? room.value; });
  observer.observe(frame.value);
});
onBeforeUnmount(() => observer?.disconnect());

const arrange = ref('regime');
const grouping = computed(() => (arrange.value === 'decider'
  ? { key: (r) => r.decider, label: (r) => DECIDER_LABEL[r.decider], order: DECIDERS }
  : BY_REGIME));
const drawn = computed(() => map.value.relations.filter((r) => r.state !== 'off'));
const plan = computed(() => {
  const wide = layoutGraph(map.value.rules, drawn.value, 'wide', room.value, grouping.value);
  return !room.value || wide.width <= room.value ? wide : layoutGraph(map.value.rules, drawn.value, 'narrow', room.value, grouping.value);
});
// By regime a rule that waits for a person says who decides; by who decides the column says it, so the tag says the state.
// An engine outcome keeps its value; the thick left edge already says that a person decides.
// Once the user answered a question of a judgement, its box shows the likely outcome (an estimate).
const tagOf = (r) => {
  if (estimable(r) && r.likely.answered) return likelyTag(r);
  return arrange.value === 'regime' && r.awaits && !['unknown', 'outcome'].includes(r.state) ? judgementTag(r) : ruleTag(r, { short: true });
};
const edges = computed(() => drawn.value.map((r) => ({
  id: r.id,
  type: r.type,
  possible: r.state === 'depends',
  d: plan.value.edges[r.id].d,
  title: `${RELATION_LABEL[r.type]}${r.state === 'depends' ? T(' (mogelijk)', ' (possible)') : ''}: ${r.a.node.title} ${T('en', 'and')} ${r.b.node.title}. ${r.rel.reason}`,
})));
const LEGEND = ['policy_tension', 'depends_on', 'reinforces', 'separate'];
</script>

<template>
  <nldd-segmented-control :value="arrange" size="sm" width="320px" :accessible-label="T('Graaf ordenen per regime of op wie beslist', 'Arrange the graph by regime or by who decides')" @change="arrange = $event.target.value">
    <nldd-segmented-control-item value="regime" :text="T('Per regime', 'By regime')" :selected="arrange === 'regime' || undefined"></nldd-segmented-control-item>
    <nldd-segmented-control-item value="decider" :text="T('Wie beslist', 'Who decides')" :selected="arrange === 'decider' || undefined"></nldd-segmented-control-item>
  </nldd-segmented-control>
  <nldd-spacer size="8"></nldd-spacer>
  <nldd-text size="sm" color="secondary"><p>{{ arrange === 'decider' ? T('Van links naar rechts: wat u meldt, wat de engine uitrekent, wat op het bevoegd gezag of op anderen wacht, en wat niet gemodelleerd is. Kies een regel met een dikke rand om te zien wie beslist en waar die op let.', 'From left to right: what you report, what the engine computes, what waits for the authority or for others, and what is not modelled. Choose a rule with a thick edge to see who decides and what they look at.') : T('Regels per regime. Kies een regel voor de uitleg en het artikel.', 'Rules per regime. Choose a rule for the explanation and the article.') }}</p></nldd-text>
  <nldd-spacer size="12"></nldd-spacer>
  <div ref="frame" class="frame" role="group" :aria-label="T('Graaf van de relaties tussen regels. Dezelfde inhoud staat in de lijst.', 'Graph of the relations between rules. The list has the same content.')">
    <div class="canvas" :style="{ width: plan.width + 'px', height: plan.height + 'px' }">
      <svg :width="plan.width" :height="plan.height" aria-hidden="true">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" class="arrow-head" />
          </marker>
        </defs>
        <!-- "a depends on b": every path ends at b, so the arrow points at b. -->
        <path v-for="e in edges" :key="e.id" :d="e.d" :class="['edge', e.type, { possible: e.possible }]" :marker-end="e.type === 'depends_on' ? 'url(#arrow)' : undefined">
          <title>{{ e.title }}</title>
        </path>
      </svg>
      <nldd-text v-for="l in plan.labels" :key="l.text" size="xs" color="secondary" weight="medium" class="regime" :style="{ left: l.x + 'px', top: l.y + 'px' }"><p>{{ l.text }}</p></nldd-text>
      <nldd-card
        v-for="r in map.rules" :key="r.id" button
        :background="r.state === 'not_modelled' ? 'tinted' : 'base'"
        :class="['node', r.state, { awaits: r.awaits || (r.discretion && r.state !== 'not_applicable') }]"
        :style="{ left: plan.nodes[r.id].x + 'px', top: plan.nodes[r.id].y + 'px', width: plan.size.w + 'px', height: plan.size.h + 'px' }"
        :accessible-label="`${r.node.title}: ${tagOf(r).label ?? tagOf(r).text}. ${T('Open het artikel.', 'Open the article.')}`"
        @click="emit('open', r.id)"
      >
        <div class="node-body">
          <nldd-text size="sm" weight="medium" line-height="tight" hyphens><p>{{ r.node.title }}</p></nldd-text>
          <nldd-tag size="sm" :color="tagOf(r).color" :icon="tagOf(r).icon || undefined" :text="tagOf(r).text"></nldd-tag>
        </div>
      </nldd-card>
    </div>
  </div>
  <nldd-spacer size="12"></nldd-spacer>
  <div class="legend">
    <span v-for="t in LEGEND" :key="t" class="legend-item">
      <svg width="34" height="10" aria-hidden="true"><path d="M 1 5 L 33 5" :class="['edge', t]" /></svg>
      <nldd-text size="xs" color="secondary"><p>{{ RELATION_LABEL[t] }}</p></nldd-text>
    </span>
    <span class="legend-item">
      <svg width="34" height="10" aria-hidden="true"><path d="M 1 5 L 33 5" class="edge policy_tension possible" /></svg>
      <nldd-text size="xs" color="secondary"><p>{{ T('Mogelijk: er ontbreekt nog een feit', 'Possible: a fact is still missing') }}</p></nldd-text>
    </span>
  </div>
  <nldd-spacer size="4"></nldd-spacer>
  <nldd-text size="xs" color="secondary"><p>{{ T('De pijl wijst naar de regel waar de andere van afhangt. Dikke linkerrand en een persoon in het label: hier beslist een mens (bevoegd gezag, eigenaars of rechter). “Waarschijnlijk positief”, “waarschijnlijk negatief” of “onzeker”: een schatting uit uw eigen antwoorden, geen besluit. Vervaagd: speelt niet voor dit plan.', 'The arrow points at the rule the other depends on. Thick left edge and a person in the tag: a person decides here (authority, owners or court). “Likely positive”, “likely negative” or “uncertain”: an estimate from your own answers, not a decision. Faded: does not apply to this plan.') }}</p></nldd-text>
</template>

<style scoped>
.frame { padding: 4px 0 8px; }
.canvas { position: relative; margin-inline: auto; }
.canvas > svg { position: absolute; inset: 0; overflow: visible; }
.regime { position: absolute; white-space: nowrap; }
.node { position: absolute; box-sizing: border-box; border-radius: 12px; }
.node-body {
  box-sizing: border-box; height: 100%; padding: 6px 8px 6px 10px; overflow: hidden;
  display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 4px; text-align: left;
}
/* A rule that waits for a person has a thick left edge. */
.node.awaits { box-shadow: -5px 0 0 0 var(--primitives-color-accent-700); }
.node.not_applicable { opacity: 0.45; }
/* Colours are design-system tokens only. No green and no red: a policy tension takes the warning colour,
   the rest the accent colour and grey. */
.edge { fill: none; stroke-width: 2; }
.edge.policy_tension { stroke: var(--primitives-color-warning-600); stroke-width: 2.5; }
.edge.depends_on { stroke: var(--primitives-color-accent-700); }
.edge.reinforces { stroke: var(--primitives-color-accent-700); stroke-dasharray: 1 5; stroke-linecap: round; stroke-width: 3; }
.edge.separate { stroke: var(--primitives-color-neutral-500); stroke-dasharray: 8 5; }
.edge.possible { opacity: 0.4; }
.arrow-head { fill: var(--primitives-color-accent-700); }
.legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; }
.legend-item { display: inline-flex; align-items: center; gap: 6px; }
</style>
