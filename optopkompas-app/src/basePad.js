// Taken from NederlandseDigitaleDienst/regelrecht, frontend-poc-terugbetaalregimes (EUPL-1.2).
// Every URL the app fetches itself, relative to where the app is mounted: locally on `/`,
// behind a portal on `/<slug>/`. `base` in vite.config.js does not cover a fetch().
export const b = (pad) => import.meta.env.BASE_URL + String(pad).replace(/^\//, '');
