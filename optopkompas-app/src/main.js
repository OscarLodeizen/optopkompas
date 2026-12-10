import '@nldd/design-system';
import '@nldd/design-system/styles';
import './base.css';
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router.js';
import { load } from './state.js';

load();
createApp(App).use(router).mount('#app');
