"""Install the course extension into the supplied pinned RegelRecht source archive.

No network for install. Native build/BDD require Rust/Node and dependency downloads.
The extracted upstream tree is disposable and gitignored; this repository remains small.
"""
from __future__ import annotations
import argparse, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, zipfile
from pathlib import Path, PurePosixPath
import yaml
from prepare_course import validate_schema
ROOT=Path(__file__).resolve().parent.parent
HERE=ROOT/'regelrecht'
PIN='43a4be920625de175d201e91bf5cd307bb504dad'
ARCHIVE_SHA='220f6feb59f4c4a9b9884114f6001b2ab5756b61a07f28a507a4c1f25077cf19'
ARCHIVE=ROOT/'vendor/regelrecht-upstream.zip'
DEFAULT=ROOT/'.work/regelrecht'
REG=HERE/'staged/regulation'
MODEL=ROOT/'rule-map/integration/data/model.json'
APP=ROOT/'optopkompas-app/dist-portal'  # npm run build:portal in optopkompas-app
LAW_IDS=('besluit_bouwwerken_leefomgeving','rotterdam_parkeernormen_2025')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def run(args,cwd,env=None):
    print('+',' '.join(map(str,args)),flush=True)
    subprocess.run([str(x) for x in args],cwd=cwd,env=env,check=True)
def replace_once(path,old,new):
    text=path.read_text(encoding='utf-8')
    if text.count(old)!=1:raise ValueError(f'Pinned upstream patch anchor missing or duplicated: {path.name}')
    path.write_text(text.replace(old,new,1),encoding='utf-8')
def extract_pinned(out,archive=ARCHIVE):
    if sha(archive)!=ARCHIVE_SHA:raise ValueError('Supplied upstream archive hash differs. Do not patch a different release.')
    prefix='regelrecht-'+PIN
    with zipfile.ZipFile(archive) as z:
        links=[];seen=set()
        for item in z.infolist():
            path=PurePosixPath(item.filename)
            if path.is_absolute() or '..' in path.parts or not path.parts or path.parts[0]!=prefix or '\\' in item.filename:raise ValueError('Unsafe archive path')
            if len(path.parts)==1:continue
            rel=PurePosixPath(*path.parts[1:]);dest=out.joinpath(*rel.parts)
            if rel in seen:raise ValueError('Duplicate archive entry')
            seen.add(rel)
            if item.is_dir():dest.mkdir(parents=True,exist_ok=True);continue
            dest.parent.mkdir(parents=True,exist_ok=True)
            if stat.S_ISLNK(item.external_attr>>16):
                # Git archive contains only schema/latest -> v0.8.25. Materialise it
                # as a directory on all platforms, including Windows without symlink privileges.
                if rel!=PurePosixPath('schema/latest') or z.read(item)!=b'v0.8.25':raise ValueError('Unexpected archive symlink')
                links.append(dest);continue
            with z.open(item) as f, dest.open('wb') as d:shutil.copyfileobj(f,d)
            if os.name!='nt':dest.chmod(0o755 if item.external_attr>>16 & 0o111 else 0o644)
        for dest in links:shutil.copytree(dest.parent/'v0.8.25',dest)
def staged_laws():
    model=json.loads(MODEL.read_text(encoding='utf-8')); laws={}
    for path in sorted(REG.rglob('*.yaml')):
        d=validate_schema(path);id=d['$id'];meta=model['native_laws'][id]
        if id in laws or meta['sha256']!=sha(path) or meta['version']!=d['valid_from'] or meta['path']!='/data/laws/'+path.relative_to(REG/'nl').as_posix():raise ValueError('Staged law/model provenance mismatch; rebuild the course files.')
        laws[id]=path
    if set(laws)!=set(LAW_IDS):raise ValueError('Incomplete staged laws')
    return laws
def apply_extension(out):
    laws=staged_laws();demo=out/'frontend-demo';corpus=out/'corpus/demo/regulation'
    # Course corpus contains only the two scoped instruments and four scenario files. Never overwrite upstream rulework.
    for f in sorted(REG.rglob('*')):
        if f.is_file():
            dest=corpus/f.relative_to(REG)
            if dest.exists():raise ValueError(f'Existing upstream law collision: {dest}')
            dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,dest)
    services=out/'corpus/demo/services.yaml'
    for id in LAW_IDS:
        if id in yaml.safe_load(services.read_text())['laws']:raise ValueError('Upstream law ID collision')
    replace_once(services,'\nlaws:\n','\nlaws:\n'+''.join(f'  {id}: GEMEENTE_ROTTERDAM\n' for id in LAW_IDS))
    router=demo/'src/router.ts';anchor="  { name: 'home', paths: { nl: '/', en: '/en', fy: '/fy', fr: '/fr' }, component: () => import('./views/HomeView.vue') },"
    replace_once(router,anchor,anchor+"\n  { name: 'optopping', paths: { nl: '/optoppen', en: '/en/optopping', fy: '/fy/optoppen', fr: '/fr/optopping' }, component: () => import('./views/OptoppenView.vue') },")
    app=demo/'src/App.vue';anchor="  { name: 'graaf', text: t('app.tabs.graaf'), icon: 'centralized-network', to: pathFor('graaf') },"
    replace_once(app,anchor,anchor+"\n  { name: 'optopping', text: t('app.tabs.optoppen'), icon: 'building', to: pathFor('optopping') },")
    dicts=add_locale_keys(demo)+add_glossary_names(out,laws)
    view=demo/'src/views/OptoppenView.vue';shutil.copyfile(HERE/'native/OptoppenView.vue',view)
    app_index=copy_app(demo)
    # Run an actual upstream dependency-free check, not our reimplementation.
    run(['node',demo/'scripts/check-service-map.mjs'],out)
    tracked=[services,router,app,view,*app_index.parent.rglob('*'),*dicts]+[corpus/p.relative_to(REG) for p in REG.rglob('*') if p.is_file()]
    receipt={'archive_sha256':ARCHIVE_SHA,'upstream_commit_from_archive_name':PIN,'native_execution_tested':False,'files':{p.relative_to(out).as_posix():sha(p) for p in sorted(tracked) if p.is_file()}}
    (out/'.optopping-install.json').write_text(json.dumps(receipt,indent=2)+'\n')
# Texts of the Optoppen tab in the demo's own dictionaries: its check-i18n.mjs refuses a locale
# ternary in a component. The embedded app has its own language switch.
LOCALE_KEYS={
    'nl':{'app.tabs.optoppen':'Optoppen','optoppen.label':'Optoppen Rotterdam','optoppen.links':"Optoppen: regelwerken en scenario's",'optoppen.parking':'Rotterdam · parkeerbeleid art. 17','optoppen.bbl_scenarios':"Bbl-scenario's",'optoppen.parking_scenarios':"Parkeerscenario's"},
    'en':{'app.tabs.optoppen':'Optopping','optoppen.label':'Optopping Rotterdam','optoppen.links':'Optopping: laws and scenarios','optoppen.parking':'Rotterdam · parking policy art. 17','optoppen.bbl_scenarios':'Bbl scenarios','optoppen.parking_scenarios':'Parking scenarios'},
    'fy':{'app.tabs.optoppen':'Optoppen','optoppen.label':'Optoppen Rotterdam','optoppen.links':"Optoppen: regelwurken en senario's",'optoppen.parking':'Rotterdam · parkearbelied art. 17','optoppen.bbl_scenarios':"Bbl-senario's",'optoppen.parking_scenarios':"Parkearsenario's"},
    'fr':{'app.tabs.optoppen':'Surélévation','optoppen.label':'Surélévation Rotterdam','optoppen.links':'Surélévation : textes et scénarios','optoppen.parking':'Rotterdam · politique de stationnement art. 17','optoppen.bbl_scenarios':'Scénarios Bbl','optoppen.parking_scenarios':'Scénarios de stationnement'},
}
def add_locale_keys(demo):
    """Add the keys after app.tabs.graaf in nl/en/fy/fr.js, in each file's own quote style. Idempotent."""
    done=[]
    for code,keys in LOCALE_KEYS.items():
        path=demo/'src/i18n'/f'{code}.js';text=path.read_text(encoding='utf-8')
        m=re.search(r"^(\s*)(['\"])app\.tabs\.graaf\2:.*$",text,re.M)
        if not m:raise ValueError(f'Pinned upstream patch anchor missing: {path.name}')
        indent,q=m.group(1),m.group(2)
        lines=''.join(f'\n{indent}{json.dumps(k)}: {json.dumps(v,ensure_ascii=False)},' if q=='"' else f"\n{indent}'{k}': {json.dumps(v,ensure_ascii=False)}," for k,v in keys.items() if f"{k}{q}:" not in text)
        path.write_text(text[:m.end()]+lines+text[m.end():],encoding='utf-8');done.append(path)
    return done
def add_glossary_names(out,laws):
    """Explicit labels for the extension's fields, without editing upstream law logic.
    French/Frisian use labelled Dutch source names where translations are not supplied.
    """
    overlay=json.loads((ROOT/'optopkompas-app/src/i18n/model.en.json').read_text())
    fields={}
    for path in laws.values():
        for name in re.findall(r'^\s*-\s+name:\s+([a-z][a-z0-9_]*)\s*$',path.read_text(),re.M):
            fields[name]=name.replace('_',' ')
    files=[]
    for file in sorted((out/'corpus/demo/i18n').glob('glossary.*.yaml')):
        code=file.name.split('.')[1]; text=file.read_text(); names=yaml.safe_load(text).get('names') or {}
        add={name:(overlay['facts'].get(name,{}).get('label',label) if code=='en' else label+' (NL)') for name,label in fields.items() if name not in names}
        if not add: continue
        anchor='\nnames:\n'
        if anchor not in text: raise ValueError(f'Glossary names anchor missing: {file}')
        new=''.join('  '+k+': '+json.dumps(v,ensure_ascii=False)+'\n' for k,v in sorted(add.items()))
        file.write_text(text.replace(anchor,anchor+new,1));files.append(file)
    return files

def copy_app(demo):
    """The Optopkompas app as the content of the Optoppen tab, served at /optopkompas/."""
    if not (APP/'index.html').is_file():raise RuntimeError('Build the app first: cd optopkompas-app && npm ci && npm run build:portal')
    dest=demo/'public/optopkompas'
    if dest.exists():shutil.rmtree(dest)
    shutil.copytree(APP,dest)
    return dest/'index.html'
def refresh(out):
    """Put the current OptoppenView and app into an existing install, then rebuild the demo (no Rust needed)."""
    out=out.resolve();demo=out/'frontend-demo';receipt_path=out/'.optopping-install.json';r=json.loads(receipt_path.read_text())
    view=demo/'src/views/OptoppenView.vue';shutil.copyfile(HERE/'native/OptoppenView.vue',view)
    app=demo/'src/App.vue';text=app.read_text(encoding='utf-8')
    text=text.replace("text: 'Optoppen', icon: 'building'","text: t('app.tabs.optoppen'), icon: 'building'")
    text=text.replace("text: locale.value === 'en' ? 'Optopping' : 'Optoppen', icon: 'building'","text: t('app.tabs.optoppen'), icon: 'building'")
    app.write_text(text,encoding='utf-8')
    dicts=add_locale_keys(demo)+add_glossary_names(out,staged_laws());index=copy_app(demo)
    r['files']={k:v for k,v in r['files'].items() if not k.startswith('frontend-demo/public/optopkompas/')}
    for p in (view,app,*index.parent.rglob('*'),*dicts):
        if p.is_file():r['files'][p.relative_to(out).as_posix()]=sha(p)
    receipt_path.write_text(json.dumps(r,indent=2)+'\n')
    run(['npm','run','build','--workspace','regelrecht-frontend-demo'],out,build_env())
    print('Refreshed. Serve and open /optoppen (or /en/optopping).')
def install(out):
    if not (APP/'index.html').is_file():raise RuntimeError('Build the portal first: cd optopkompas-app && npm ci && npm run build:portal')
    out=out.resolve();out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists():raise FileExistsError(f'{out} exists. Choose a new --out or remove the disposable .work directory.')
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.regelrecht-install-') as tmp:
        root=Path(tmp)/'upstream';root.mkdir();extract_pinned(root);apply_extension(root);root.rename(out)
    print('Installed exact source archive + course extension:',out)
    return out
def checked(out):
    out=out.resolve();r=json.loads((out/'.optopping-install.json').read_text())
    if r['archive_sha256']!=ARCHIVE_SHA or r['upstream_commit_from_archive_name']!=PIN:raise ValueError('Wrong installation pin')
    for name,digest in r['files'].items():
        f=out/name
        if sha(f)!=digest:raise ValueError(f'Installed extension file changed: {name}. Reinstall after edits.')
    # Ensure it is still the current project version, not an old installation.
    if sha(out/'frontend-demo/src/views/OptoppenView.vue') != sha(HERE/'native/OptoppenView.vue'):raise ValueError('Portal view changed; reinstall or refresh')
    laws=staged_laws()
    for p in laws.values():
        if sha(out/'corpus/demo/regulation'/p.relative_to(REG))!=sha(p):raise ValueError('Staged rules changed; reinstall')
    installed=out/'frontend-demo/public/optopkompas'
    current={p.relative_to(APP).as_posix():sha(p) for p in APP.rglob('*') if p.is_file()}
    actual={p.relative_to(installed).as_posix():sha(p) for p in installed.rglob('*') if p.is_file()}
    if not current or current!=actual:raise ValueError('Portal build missing or changed; build:portal and reinstall')
    return out
def build_env():
    env=os.environ.copy();env.setdefault('RUSTFLAGS','-C debuginfo=0');return env
def require(exe):
    if not shutil.which(exe):raise RuntimeError(f'{exe} not on PATH. Native check not run. See README.')
    return exe
def bin_path(out,name):return out/'packages/target/release'/(name+('.exe' if os.name=='nt' else ''))
def verify(out):
    out=checked(out);require('cargo');env=build_env()
    # Native verification is separate; never create a success receipt unless both actual commands succeeded.
    receipt=HERE/'staged/verification.json';receipt.unlink(missing_ok=True)
    run(['cargo','build','--locked','--release','-p','regelrecht-engine','--features','validate','--bin','evaluate','--bin','validate'],out/'packages',env)
    run([bin_path(out,'validate'),*staged_laws().values()],out,env)
    bdd=env|{'BDD_BUCKET':'corpus','REGULATION_PATH':str(REG.resolve())}
    run(['cargo','test','--locked','--test','bdd','--','--nocapture'],out/'packages/engine',bdd)
    run([sys.executable,HERE/'write_verification.py','--regulation',REG,'--evaluate',bin_path(out,'evaluate'),'--validate',bin_path(out,'validate'),'--commit',PIN],ROOT)
    print('Actual native validator and BDD passed; legal review remains open.')
def build_ui(out,skip_npm=False):
    out=checked(out);require('cargo');require('node');require('npm');env=build_env()
    lock=(out/'packages/Cargo.lock').read_text();m=re.search(r'^name = "wasm-bindgen"\nversion = "([^\"]+)"',lock,re.M);version=m.group(1)
    bindgen=shutil.which('wasm-bindgen')
    if not bindgen or subprocess.check_output([bindgen,'--version'],text=True).strip().split()[-1]!=version:
        run(['cargo','install','wasm-bindgen-cli','--version',version,'--locked','--force'],out,env)
        bindgen=shutil.which('wasm-bindgen') or str(Path(os.environ.get('CARGO_HOME',Path.home()/'.cargo'))/'bin'/('wasm-bindgen.exe' if os.name=='nt' else 'wasm-bindgen'))
    if subprocess.check_output([bindgen,'--version'],text=True).strip().split()[-1]!=version:raise RuntimeError('wasm-bindgen version mismatch')
    target=out/'packages/target';run(['cargo','build','--locked','--manifest-path',out/'packages/engine/Cargo.toml','--target','wasm32-unknown-unknown','--release','--features','wasm','--target-dir',target],out,env)
    dest=out/'frontend-demo/public/wasm/pkg';dest.mkdir(parents=True,exist_ok=True)
    run([bindgen,'--target','web','--out-dir',dest,target/'wasm32-unknown-unknown/release/regelrecht_engine.wasm'],out,env)
    if not skip_npm:run(['npm','ci'],out,env)
    run(['node','bdd/codegen/gen-js.mjs'],out,env)
    run(['npm','run','build','--workspace','regelrecht-frontend-demo'],out,env)
    print('Native RegelRecht demo built. Run serve or the native browser smoke test.')
def serve(out,port):
    out=checked(out);demo=out/'frontend-demo';require('npm')
    if not (demo/'dist/index.html').is_file():raise RuntimeError('Run build-ui first.')
    print(f'Open http://127.0.0.1:{port}/optoppen (Ctrl+C to stop).',flush=True)
    run(['npm','run','preview','--','--host','127.0.0.1','--port',str(port),'--strictPort'],demo)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('command',choices=['install','verify','build-ui','refresh','serve']);p.add_argument('--out',type=Path,default=DEFAULT);p.add_argument('--skip-npm',action='store_true');p.add_argument('--port',type=int,default=7400);a=p.parse_args()
    try:
        if a.command=='install':install(a.out)
        elif a.command=='verify':verify(a.out)
        elif a.command=='build-ui':build_ui(a.out,a.skip_npm)
        elif a.command=='refresh':refresh(a.out)
        else:serve(a.out,a.port)
    except (OSError,ValueError,RuntimeError,subprocess.CalledProcessError) as e:p.exit(2,f'Blocked: {e}\n')
if __name__=='__main__':main()
