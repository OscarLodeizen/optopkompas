<script setup>
// What this is, who made it, what is unverified, and how it relates to RegelRecht.
// 2026-12-09: also the fixed assessment date (moved out of the top of every page).
import { status } from '../state.js';
import { T, en } from '../i18n.js';
const open = defineModel('open', { type: Boolean, default: false });
</script>

<template>
  <nldd-sheet placement="right" width="560px" :open="open || undefined" :accessible-label="T('Over deze verkenning', 'About this exploration')" @close="open = false">
    <nldd-top-title-bar :text="T('Over deze verkenning', 'About this exploration')" :heading-level="2">
      <nldd-icon-button slot="toolbar" size="sm" icon="close" :text="T('Sluiten', 'Close')" appearance="neutral-tinted" @click="open = false"></nldd-icon-button>
    </nldd-top-title-bar>
    <div class="content">
      <nldd-banner variant="warning" size="sm" :heading-level="3" :text="T('Verkenning, geen besluit', 'Exploration, not a decision')" :supporting-text="T('Niet juridisch getoetst. Geen vergunning of advies. Het ministerie en de gemeente Rotterdam hebben dit niet onderschreven.', 'Not legally reviewed. Not a permit or advice. Neither the Ministry nor the municipality of Rotterdam endorsed it.')"></nldd-banner>
      <nldd-spacer size="12"></nldd-spacer>
      <nldd-rich-text v-if="en()">
        <h3>What this is</h3>
        <p>The Optopkompas shows, for one situation, which rules a plan meets: optopping, adding storeys with new homes to an existing building, with Rotterdam as the example. It shows where objectives are in tension and where the municipality makes a choice. The result is a map, not a verdict.</p>
        <h3>What the engine computes and what it does not</h3>
        <p>Scoped conditions from four articles are written in the RegelRecht law format and computed by the RegelRecht engine: Bbl 2.25, Bbl 2.27 lid 1 onder b, Bbl 7.10 and article 17 of the Rotterdam parking policy rule. The other rules are "reported by you" or "not modelled": the map shows reported relevance or unmodelled issues, but does not compute them.</p>
        <p>A missing fact gives "unknown", naming what is missing. Unknown never becomes yes or no.</p>
        <h3>Relations</h3>
        <p>The relations between rules (policy tension, depends on, reinforces, separate) are our own data. The law format can record that one rule reads another and that an authority decides, not that two rules clash. No lawyer has checked any relation.</p>
        <h3>Language</h3>
        <p>Dutch is the original. The English text is a reading aid and was translated with an AI tool. Law text, article logic and the engine's reasoning stay in Dutch.</p>
        <h3>Who made this</h3>
        <p>Students of TU Delft (EPA221B, group 10) for the Dutch Ministry of the Interior and Kingdom Relations. The logic behind the articles was written with help of an AI coding assistant and has not been read by a lawyer. No language model decides an outcome: outcomes come from rules that give the same answer for the same input.</p>
        <h3>RegelRecht</h3>
        <p v-if="status.loaded">Fixed assessment date: {{ status.assessmentDate }}. No automatic legislative updates; check current law.</p>
        <p v-if="status.loaded">Loaded: RegelRecht engine {{ status.engine }}, commit {{ status.commit }}, schema up to {{ status.schema }}, {{ status.laws }} regulations.</p>
        <p>The engine, the law format and the design system (NLDD) belong to RegelRecht and the Nederlandse Design System of the Digitale Dienst, under the EUPL-1.2. This app is not part of RegelRecht.</p>
      </nldd-rich-text>
      <nldd-rich-text v-else>
        <h3>Wat dit is</h3>
        <p>Het Optopkompas laat voor één situatie zien welke regels een plan raakt: optoppen, nieuwe bouwlagen met woningen op een bestaand gebouw, met Rotterdam als voorbeeld. Het toont waar belangen uiteenlopen en waar de gemeente een afweging maakt. De uitkomst is een kaart, geen oordeel.</p>
        <h3>Wat de engine rekent en wat niet</h3>
        <p>Afgebakende voorwaarden uit vier artikelen staan in het regelformaat van RegelRecht en worden door de RegelRecht-engine gerekend: Bbl 2.25, Bbl 2.27 lid 1 onder b, Bbl 7.10 en artikel 17 van de Rotterdamse beleidsregel parkeernormen. De andere regels zijn "gemeld door u" of "niet gemodelleerd": de kaart toont gemelde relevantie of niet-gemodelleerde onderwerpen, maar rekent ze niet.</p>
        <p>Een ontbrekend feit geeft "onbekend", met de naam van wat ontbreekt. Onbekend wordt nooit ja of nee.</p>
        <h3>Relaties</h3>
        <p>De relaties tussen regels (beleidsspanning, hangt af van, versterkt, los van elkaar) zijn onze eigen gegevens. Het regelformaat kan vastleggen dat de ene regel een andere leest en dat een bevoegd gezag beslist, niet dat twee regels botsen. Geen van de relaties is door een jurist gecontroleerd.</p>
        <h3>Wie dit maakte</h3>
        <p>Studenten van de TU Delft (EPA221B, groep 10) voor het ministerie van Binnenlandse Zaken en Koninkrijksrelaties. De logica bij de artikelen is opgesteld met hulp van een AI-programmeerhulp en is niet nagelezen door een jurist. Geen taalmodel bepaalt een uitkomst: die komt uit regels die bij dezelfde invoer hetzelfde antwoord geven.</p>
        <h3>RegelRecht</h3>
        <p v-if="status.loaded">Vaste peildatum: {{ status.assessmentDate }}. Geen automatische wetsupdates; controleer actuele wetgeving.</p>
        <p v-if="status.loaded">Geladen: RegelRecht-engine {{ status.engine }}, commit {{ status.commit }}, schema t/m {{ status.schema }}, {{ status.laws }} regelingen.</p>
        <p>De engine, het regelformaat en het ontwerpsysteem (NLDD) zijn van RegelRecht en het Nederlandse Design System van de Digitale Dienst, onder de EUPL-1.2. Deze app is geen onderdeel van RegelRecht.</p>
      </nldd-rich-text>
    </div>
  </nldd-sheet>
</template>

<style scoped>
.content {
  flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  padding: 8px 20px 24px; display: flex; flex-direction: column;
}
</style>
