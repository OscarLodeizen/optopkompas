// Vite config in the shape of the RegelRecht PoC frontends (frontend-poc-regels-op-een-plek).
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // Standalone the app runs on /; behind a portal it runs on /<slug>/ (POC_BASE=/optopkompas/).
  // `npm run build:portal` builds for the Optoppen tab of the RegelRecht dashboard (regelrecht/native_setup.py).
  base: process.env.POC_BASE ?? (process.env.npm_lifecycle_event === 'build:portal' ? '/optopkompas/' : '/'),
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('nldd-'),
        },
      },
    }),
  ],
  server: {
    port: 5431,
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
