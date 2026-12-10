// The RegelRecht engine in the browser. Loading pattern taken from
// NederlandseDigitaleDienst/regelrecht, frontend-poc-regels-op-een-plek/src/eerste/engine.js (EUPL-1.2).
//
// Vite does not allow an import from /public, so the JS glue goes through a blob URL.
// The WASM is loaded once; all law files go into one engine.
import { b } from '../basePad.js';

async function text(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Ophalen mislukt (${res.status}): ${url}`);
  return res.text();
}

export const fetchJson = async (path) => JSON.parse(await text(b(path)));

let wasmModule = null;
async function loadWasm() {
  if (wasmModule) return wasmModule;
  const blob = new Blob([await text(b('wasm/pkg/regelrecht_engine.js'))], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);
  let wasm;
  try { wasm = await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
  await wasm.default({ module_or_path: b('wasm/pkg/regelrecht_engine_bg.wasm') });
  wasmModule = wasm;
  return wasm;
}

/** New engine with the given laws (entries of laws/index.json) loaded. Fails if a law reports another id. */
export async function createEngine(laws) {
  const wasm = await loadWasm();
  const engine = new wasm.WasmEngine();
  for (const law of laws) {
    const res = await fetch(b(law.path));
    if (!res.ok) throw new Error(`Law fetch failed: ${law.path}`);
    const bytes = await res.arrayBuffer();
    if (!globalThis.crypto?.subtle) throw new Error('Law verification requires HTTPS or localhost');
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (v) => v.toString(16).padStart(2, '0')).join('');
    if (digest !== law.sha256) throw new Error(`Law fingerprint mismatch: ${law.id}`);
    const id = engine.loadLaw(new TextDecoder().decode(bytes));
    if (id !== law.id) throw new Error(`Regeling ${law.path} meldt zich als ${id}, verwacht ${law.id}`);
  }
  return engine;
}
