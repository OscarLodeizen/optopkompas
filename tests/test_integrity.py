"""Source, model and install integrity; no external dependencies besides PyYAML/jsonschema/pytest."""
import hashlib,json,subprocess,sys
from pathlib import Path
import yaml
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'regelrecht'))
import native_setup as native
from prepare_course import prepare,validate_schema
MODEL=ROOT/'rule-map/integration/data/model.json'


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def model():
    return json.loads(MODEL.read_text())


def test_source_hashes():
    sources=json.loads((ROOT/'regelrecht/staged/source-index.json').read_text())['sources']
    assert len(sources)==6
    for s in sources:
        assert sha(ROOT/s['path'])==s['sha256']
    for s in model()['sources'].values():
        if 'archive_path' in s:
            assert sha(ROOT/s['archive_path'])==s['sha256']


def test_staging_reproducible(tmp_path):
    generated=prepare(tmp_path/'staged')
    original=ROOT/'regelrecht/staged'
    expected={p.relative_to(original):sha(p) for p in original.rglob('*') if p.is_file() and p.name!='verification.json'}
    assert {p.relative_to(generated):sha(p) for p in generated.rglob('*') if p.is_file()}==expected
    for p in native.staged_laws().values():
        validate_schema(p)


def test_model_reproducible():
    before=MODEL.read_bytes()
    subprocess.run([sys.executable,str(ROOT/'rule-map/integration/build_model.py')],check=True,cwd=ROOT)
    assert MODEL.read_bytes()==before


def test_model_references():
    m=model()
    facts={f['id'] for f in m['facts']}
    nodes={n['id'] for n in m['nodes']}
    outputs={o for g in m['engine_groups'] for o in g['outputs']}
    used=set()

    def walk(w):
        if not w:
            return
        if 'fact' in w:
            assert w['fact'] in facts
            used.add(w['fact'])
        elif 'output' in w:
            assert w['output'] in outputs
        else:
            for c in w.get('all',w.get('any',[])):
                walk(c)
    assert len(nodes)==len(m['nodes'])
    assert len(facts)==len(m['facts'])
    for g in m['engine_groups']:
        assert set(g['params'])<=facts
        used.update(g['params'])
    for n in m['nodes']:
        walk(n.get('when'))
        assert set(n['sources'])<=m['sources'].keys()
        if n.get('engine_output'):
            assert n['engine_output'] in outputs
        if n.get('reported_fact'):
            assert n['reported_fact'] in facts
            used.add(n['reported_fact'])
    for r in m['relations']:
        assert {r['a'],r['b']}<=nodes
        assert set(r['sources'])<=m['sources'].keys()
        walk(r.get('when'))
    assert used==facts
    assert {n['engine_output'] for n in m['nodes'] if 'engine_output' in n}==outputs
    overlay=json.loads((ROOT/'optopkompas-app/src/i18n/model.en.json').read_text())
    for name in ['facts','nodes','relations','scenarios']:
        assert set(overlay[name])=={r['id'] for r in m[name]}


def test_installer_fails_without_build(tmp_path,monkeypatch):
    monkeypatch.setattr(native,'APP',tmp_path/'missing')
    try:
        native.install(tmp_path/'out')
    except RuntimeError as e:
        assert 'build:portal' in str(e)
    else:
        raise AssertionError('missing build accepted')
    assert not (tmp_path/'out').exists()


def test_installer_real_archive_and_asset_receipt(tmp_path,monkeypatch):
    # This fixture tests the installer, NOT a Vue build or browser. Real pinned archive and actual upstream service-map check.
    app=tmp_path/'fixture'
    app.mkdir()
    (app/'index.html').write_text('<html>installer test fixture only</html>')
    (app/'assets').mkdir()
    (app/'assets/demo.js').write_text('/* test only */')
    monkeypatch.setattr(native,'APP',app)
    out=native.install(tmp_path/'upstream')
    assert native.checked(out)==out
    for f in native.staged_laws().values():
        assert sha(out/'corpus/demo/regulation'/f.relative_to(native.REG))==sha(f)
    view=out/'frontend-demo/src/views/OptoppenView.vue'
    assert 'title="Optopkompas"' in view.read_text()
    (out/'frontend-demo/public/optopkompas/assets/demo.js').write_text('changed')
    try:
        native.checked(out)
    except ValueError:
        pass
    else:
        raise AssertionError('tampered asset accepted')
