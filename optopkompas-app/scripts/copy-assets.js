/**
 * Puts into public/ what the app reads at run time:
 *
 *  - the law files from regelrecht/staged/regulation      -> public/laws/<id>.yaml
 *  - laws/index.json: per law its articles, parsed once    -> public/laws/index.json
 *    (text, link, parameters, outputs, open terms, the YAML of the logic)
 *  - the rule model from rule-map/integration/data         -> public/model.json
 *  - versie.json: engine version and pinned upstream commit -> public/versie.json
 *
 * The WASM engine in public/wasm/pkg/ is committed (built from the pinned commit).
 * Anything missing stops the build: a silent skip only shows up in the demo.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(appRoot, '..');
const pub = resolve(appRoot, 'public');
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

// --- engine (committed) ---
const ENGINE_VERSION = '0.3.0';
const wasm = resolve(pub, 'wasm', 'pkg', 'regelrecht_engine_bg.wasm');
if (!existsSync(wasm) || !existsSync(resolve(pub, 'wasm', 'pkg', 'regelrecht_engine.js'))) {
  stop(`Engine not found in ${dirname(wasm)}: it is committed with the app, restore it from git.`);
}

// --- rule model ---
const modelPath = resolve(repoRoot, 'rule-map', 'integration', 'data', 'model.json');
if (!existsSync(modelPath)) stop(`Rule model not found: ${modelPath} (run rule-map/integration/build_model.py).`);
const model = JSON.parse(readFileSync(modelPath, 'utf8'));
cpSync(modelPath, resolve(pub, 'model.json'));

// --- law files ---
const lawRoot = resolve(repoRoot, 'regelrecht', 'staged', 'regulation');
if (!existsSync(lawRoot)) stop(`Law files not found: ${lawRoot} (run regelrecht/prepare_course.py).`);
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.yaml') ? [p] : [];
});
const lawsOut = resolve(pub, 'laws');
// Overwrite in place and remove only what is stale: a running dev server loses track of
// public files that are deleted and written again.
mkdirSync(lawsOut, { recursive: true });

/** Names of the outputs whose logic reads `$name`. */
const outputsReading = (actions, name) => (actions ?? [])
  .filter((a) => JSON.stringify(a.value ?? null).includes(`"$${name}"`))
  .map((a) => a.output);

const index = [];
for (const path of walk(lawRoot).sort()) {
  const text = readFileSync(path, 'utf8');
  const law = yaml.load(text);
  const id = law.$id;
  if (!id) stop(`No $id in ${path}`);
  writeFileSync(resolve(lawsOut, `${id}.yaml`), text);
  index.push({
    id,
    path: `laws/${id}.yaml`,
    source: relative(repoRoot, path),
    sha256: createHash('sha256').update(text).digest('hex'),
    name: law.name ?? id,
    regulatory_layer: law.regulatory_layer ?? '',
    valid_from: String(law.valid_from ?? ''),
    url: law.url ?? '',
    articles: (law.articles ?? []).map((a) => {
      const mr = a.machine_readable ?? {};
      const ex = mr.execution ?? {};
      return {
        number: String(a.number),
        url: a.url ?? '',
        text: a.text ?? '',
        parameters: (ex.parameters ?? []).map((p) => ({ name: p.name, type: p.type, description: p.description ?? '' })),
        outputs: (ex.output ?? []).map((o) => ({ name: o.name, type: o.type, description: o.description ?? '' })),
        open_terms: (mr.open_terms ?? []).map((t) => ({
          id: t.id,
          description: t.description ?? '',
          decided_per_case_by: t.decided_per_case_by ?? '',
          legal_basis: t.legal_basis ?? '',
          read_by_outputs: outputsReading(ex.actions, t.id),
        })),
        yaml: yaml.dump(mr, { lineWidth: 110 }),
      };
    }),
  });
}
if (!index.length) stop(`No law files in ${lawRoot}`);

// Every engine group of the model must find its law and its outputs.
for (const g of model.engine_groups) {
  const law = index.find((l) => l.id === g.law_id);
  const article = law?.articles.find((a) => a.number === g.article);
  if (!article) stop(`model.json group ${g.id}: no article ${g.article} in law ${g.law_id}`);
  if (law.sha256 !== model.native_laws[law.id]?.sha256 || law.valid_from !== model.native_laws[law.id]?.version) stop(`Law provenance mismatch: ${law.id}`);
  for (const name of Object.keys(g.outputs)) {
    if (!article.outputs.some((o) => o.name === name)) stop(`model.json group ${g.id}: output ${name} not in article ${g.article}`);
  }
}
writeFileSync(resolve(lawsOut, 'index.json'), JSON.stringify(index, null, 1));
const keep = new Set(['index.json', ...index.map((l) => `${l.id}.yaml`)]);
for (const n of readdirSync(lawsOut)) if (!keep.has(n)) rmSync(resolve(lawsOut, n));

// --- version ---
writeFileSync(resolve(pub, 'versie.json'), JSON.stringify({
  assessment_date: model.as_of,
  legal_review: false,
  engine_versie: ENGINE_VERSION,
  schema_hoogste: 'v0.8.25',
  commit: model.native_engine_pin ?? '',
}, null, 2));

console.log(`copy-assets: ${index.length} law files, model with ${model.nodes.length} rules and ${model.relations.length} relations, engine ${ENGINE_VERSION}`);
