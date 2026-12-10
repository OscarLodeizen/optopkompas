<script setup>
// App shell: nldd-shell, skip link, top bar, the permanent caveat, the step bar, the footer with the engine.
// 2026-12-09: the assessment date and the engine version moved from above the step bar to the footer line
// (and the About sheet); the caveat is one line; 32 between the step bar and the page title, so the title starts the content.
// Shell pattern from NederlandseDigitaleDienst/regelrecht, frontend-poc-regels-op-een-plek/src/App.vue (EUPL-1.2).
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { STEPS } from './router.js';
import { status } from './state.js';
import AboutSheet from './components/AboutSheet.vue';
import { T, embedded, en, lang, setLang } from './i18n.js';
import { b } from './basePad.js';

// The step bar's own texts (the phone shows "Stap 3 van 3"); the design system ships them in Dutch.
const STEP_BAR_EN = {
  'components.step-bar.status-past-label': 'Done',
  'components.step-bar.status-current-label': 'Current step',
  'components.step-bar.status-future-label': 'To do',
  'components.step-bar.compact-text': 'Step {current} of {total}',
  'components.step-bar.compact-overview-text': '{total} steps',
};

const route = useRoute();
const router = useRouter();
const aboutOpen = ref(false);
const stepStatus = (i) => {
  const now = STEPS.findIndex((s) => s.name === route.name);
  return i < now ? 'past' : i === now ? 'current' : 'future';
};
</script>

<template>
  <nldd-shell class="shell" background="tinted">
    <div class="app-frame">
      <nldd-skip-link :text="T('Direct naar de inhoud', 'Skip to content')" href="#hoofdinhoud">
        <!-- Own header with the TU Delft logo: this is a student prototype, not a government site, so the
             government logo of nldd-top-navigation-bar (which has no slot for another logo) is not used. -->
        <header v-if="!embedded" class="brand">
          <a class="brand-link" href="./">
            <picture>
              <source :srcset="b('tudelft-logo-white.svg')" media="(prefers-color-scheme: dark)" />
              <img class="brand-logo" :src="b('tudelft-logo-colour.svg')" alt="TU Delft" width="96" height="54" />
            </picture>
            <span class="brand-text">
              <nldd-text size="md" weight="bold" text="Optopkompas"></nldd-text>
              <nldd-text size="sm" color="secondary" :text="T('Verkenning · optoppen in Rotterdam', 'Exploration · optopping in Rotterdam')"></nldd-text>
            </span>
          </a>
        </header>
      </nldd-skip-link>
      <div v-if="!embedded" class="head-buttons">
        <nldd-button size="sm" appearance="neutral-tinted" start-icon="info-circle" :text="T('Over deze verkenning', 'About this exploration')" @click="aboutOpen = true"></nldd-button>
        <nldd-segmented-control size="sm" :accessible-label="T('Taal', 'Language')" :value="lang" @change="setLang($event.target.value)">
          <nldd-segmented-control-item value="nl" text="NL" :selected="lang === 'nl' || undefined"></nldd-segmented-control-item>
          <nldd-segmented-control-item value="en" text="EN" :selected="lang === 'en' || undefined"></nldd-segmented-control-item>
        </nldd-segmented-control>
      </div>
      <AboutSheet v-model:open="aboutOpen" />

      <!-- The caveat and the footer scroll with the content: fixed, they took half of a phone screen. -->
      <main id="hoofdinhoud" class="app-main" tabindex="-1">
        <nldd-container class="page" padding-inline="16" padding-block="16" max-width="1320px" layout="stack">
          <!-- One bar: the caveat, and inside the dashboard (no header there) the "about" button in it. -->
          <div class="caveat">
            <nldd-banner
              variant="warning" size="sm" :heading-level="2"
              :text="T('Verkenning, geen besluit · niet juridisch getoetst, geen advies', 'Exploration, not a decision · not legally reviewed, not advice')"
            ></nldd-banner>
            <div v-if="embedded" class="about">
              <nldd-segmented-control size="sm" :accessible-label="T('Taal', 'Language')" :value="lang" @change="setLang($event.target.value)">
                <nldd-segmented-control-item value="nl" text="NL" :selected="lang === 'nl' || undefined"></nldd-segmented-control-item>
                <nldd-segmented-control-item value="en" text="EN" :selected="lang === 'en' || undefined"></nldd-segmented-control-item>
              </nldd-segmented-control>
              <nldd-button size="sm" appearance="neutral-tinted" start-icon="info-circle" :text="T('Over deze verkenning', 'About this exploration')" @click="aboutOpen = true"></nldd-button>
            </div>
          </div>
          <nldd-spacer size="16"></nldd-spacer>
          <nldd-step-bar :accessible-label="T('Stappen', 'Steps')" :translations.prop="en() ? STEP_BAR_EN : {}">
            <nldd-step-bar-item v-for="(s, i) in STEPS" :key="s.name" :data-testid="`step-${s.name}`" :status="stepStatus(i)" :text="T(s.text[0], s.text[1])" button @click="router.push(s.path)"></nldd-step-bar-item>
          </nldd-step-bar>
          <nldd-spacer size="32"></nldd-spacer>
          <nldd-banner v-if="status.error" variant="critical" :heading-level="2" :text="T('De gegevens of de engine zijn niet geladen', 'The data or the engine did not load')" :supporting-text="status.error"></nldd-banner>
          <nldd-text v-else-if="!status.loaded" size="sm" color="secondary"><p>{{ T('Engine en regels laden…', 'Loading engine and rules…') }}</p></nldd-text>
          <router-view v-else />
        </nldd-container>
        <!-- Also inside the dashboard: the footer is the one place for the assessment date and the engine version. -->
        <footer class="app-footer">
        <nldd-container padding-inline="16" padding-block="8">
          <nldd-text v-if="status.error" size="xs" color="critical"><p>{{ T('Engine niet geladen', 'Engine not loaded') }}: {{ status.error }}</p></nldd-text>
          <nldd-text v-else-if="status.loaded" size="xs" color="secondary">
            <p><span data-testid="assessment-date">{{ T('Vaste peildatum', 'Fixed assessment date') }}: {{ status.assessmentDate }} · {{ T('Geen automatische wetsupdates; controleer actuele wetgeving.', 'No automatic legislative updates; check current law.') }}</span> · <span data-testid="engine-ready">RegelRecht WASM {{ status.engine }}</span> · {{ T('verkenning, geen besluit', 'exploration, not a decision') }}</p>
          </nldd-text>
          <nldd-text v-else size="xs" color="secondary"><p>{{ T('Engine laden…', 'Loading engine…') }}</p></nldd-text>
        </nldd-container>
        </footer>
      </main>
    </div>
  </nldd-shell>
</template>

<style scoped>
/* nldd-shell clips its content and stretches its child to its own height; the child scrolls itself. */
.shell {
  height: 100dvh;
  min-height: 0;
}
.app-frame {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.app-main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
/* The page is centred under the centred logo; the footer stays at the bottom of a short page. */
.page { margin-inline: auto; width: 100%; box-sizing: border-box; flex: 1; }
/* The header: TU Delft logo with the name of the app, centred like the government header it replaces. */
.brand { display: flex; justify-content: center; padding: 16px; }
.brand-link { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
.brand-logo { display: block; height: 54px; width: auto; }
.brand-text { display: flex; flex-direction: column; }
/* Top left in the header, apart from the logo in the middle. */
.head-buttons { position: absolute; top: 16px; left: 16px; z-index: 5; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
/* On a narrow screen the button would cover the logo: it goes under the header. */
@media (max-width: 640px) {
  .head-buttons { position: static; padding: 8px 16px 0; }
}
/* Inside the dashboard the language switch and the "about" button sit in the caveat bar, at its right; on a phone in a row under it. */
.caveat { position: relative; }
.about { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 8px; }
@media (max-width: 640px) {
  .about { position: static; transform: none; justify-content: space-between; padding-top: 8px; }
}
.app-footer {
  border-top: var(--semantics-dividers-thickness) solid var(--semantics-dividers-color);
}
</style>
