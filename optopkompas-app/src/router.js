import { createRouter, createWebHashHistory } from 'vue-router';
import StartView from './views/StartView.vue';
import PlanView from './views/PlanView.vue';
import MapView from './views/MapView.vue';

export const STEPS = [
  { name: 'start', path: '/', text: ['Uw plan', 'Your plan'] },
  { name: 'vragen', path: '/vragen', text: ['Vragen', 'Questions'] },
  { name: 'kaart', path: '/kaart', text: ['Kaart', 'Map'] },
];

export const router = createRouter({
  // Hash routes work on both static standalone hosting and the embedded portal, including refresh.
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'start', component: StartView },
    { path: '/vragen', name: 'vragen', component: PlanView },
    { path: '/kaart', name: 'kaart', component: MapView },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  // The window never scrolls: the content scrolls inside #hoofdinhoud (App.vue). Without this a new page
  // opened at the scroll position of the old one.
  scrollBehavior: () => { document.getElementById('hoofdinhoud')?.scrollTo({ top: 0 }); return false; },
});
