<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from '../i18n/index.js';
import { localeRouteName } from '../router';
const router = useRouter();
const { t, locale } = useI18n();
function law(id: string) {
  return router.resolve({ name: localeRouteName('wetten', locale.value), params: { lawId: id } }).path;
}
function scenario(path: string) {
  return router.resolve({ name: localeRouteName('scenarios', locale.value) }).path + '/' + path;
}
const links = computed(() => [
  { text: 'Bbl · 2.25, 2.27, 7.10', to: law('besluit_bouwwerken_leefomgeving') },
  { text: t('optoppen.parking'), to: law('rotterdam_parkeernormen_2025') },
  { text: t('optoppen.bbl_scenarios'), to: scenario('amvb/besluit_bouwwerken_leefomgeving/scenarios/sloopmelding.feature') },
  { text: t('optoppen.parking_scenarios'), to: scenario('beleidsregel/rotterdam_parkeernormen_2025/scenarios/art17.feature') },
]);
// The Optopkompas app (optopkompas-app, `npm run build:portal`). ?embed=1 hides its own header and
// footer. It has its own NL/EN switch and starts in English (owner's choice, 2026-12-09), so the
// dashboard's language is not passed on.
const src = '/optopkompas/index.html?embed=1';
// The app scrolls inside its frame (its bottom bar stays in view), so the frame takes exactly the
// rest of the window: one scroll area, and no dashboard background under a short page.
const shell = ref<HTMLElement | null>(null);
const frameHeight = ref('560px');
function fit() {
  const frame = shell.value?.querySelector('iframe');
  if (frame) frameHeight.value = Math.max(320, window.innerHeight - frame.getBoundingClientRect().top - window.scrollY) + 'px';
}
let observer: ResizeObserver | undefined;
onMounted(() => {
  fit();
  window.addEventListener('resize', fit);
  observer = new ResizeObserver(fit);
  if (shell.value) observer.observe(shell.value.querySelector('nav')!);
});
onBeforeUnmount(() => { window.removeEventListener('resize', fit); observer?.disconnect(); });
</script>

<template>
  <!-- Course-only extension. Keep the existing demo shell, native rule browser and scenario runner. -->
  <section ref="shell" class="optopping-shell" :aria-label="t('optoppen.label')">
    <nav class="optopping-links" :aria-label="t('optoppen.links')">
      <nldd-link v-for="l in links" :key="l.to" size="sm" :href="l.to" :text="l.text" @click.prevent="router.push(l.to)"></nldd-link>
    </nav>
    <iframe title="Optopkompas" :src="src" class="optopping-frame" :style="{ height: frameHeight }"></iframe>
  </section>
</template>

<style scoped>
.optopping-shell { min-width: 0; width: 100%; }
/* Same width and inset as the app in the frame (1320px, 16px), one line that scrolls sideways on a phone. */
.optopping-links { display: flex; gap: 1.25rem; box-sizing: border-box; max-width: 1320px; margin-inline: auto; padding: .5rem 1rem; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
.optopping-frame { display: block; width: 100%; border: 0; background: var(--semantics-surfaces-tinted-background-color, #f5f6f8); }
/* A phone shows the line cut off: fade its end, so it reads as "scrolls on". */
@media (max-width: 640px) {
  .optopping-links { mask-image: linear-gradient(to right, #000 calc(100% - 2.5rem), transparent); }
}
</style>
