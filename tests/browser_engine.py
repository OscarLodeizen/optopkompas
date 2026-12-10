"""Real browser engine-loader test without Vue or npm. This does not test the app UI."""
import argparse,hashlib,json,shutil,tempfile,threading
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import yaml
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--chromium-path')
    args=p.parse_args()
    with tempfile.TemporaryDirectory() as t:
        d=Path(t)
        src=ROOT/'optopkompas-app/src'
        (d/'src/engine').mkdir(parents=True)
        for name in ['engine.js','evaluate.js']:
            shutil.copyfile(src/'engine'/name,d/'src/engine'/name)
        # Only Vite's compile-time BASE_URL adapter is substituted, because this test intentionally runs without Vite.
        (d/'src/basePad.js').write_text("export const b = (path) => '/' + path;\n")
        shutil.copytree(ROOT/'optopkompas-app/public/wasm',d/'wasm')
        shutil.copyfile(ROOT/'rule-map/integration/data/model.json',d/'model.json')
        (d/'laws').mkdir()
        laws=[]
        for f in sorted((ROOT/'regelrecht/staged/regulation').rglob('*.yaml')):
            data=f.read_bytes()
            doc=yaml.safe_load(data)
            id=doc['$id']
            rel='laws/'+id+'.yaml'
            (d/rel).write_bytes(data)
            laws.append({'id':id,'path':rel,'sha256':hashlib.sha256(data).hexdigest()})
        (d/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Engine integration test only</title>')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(d)))
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True,**({'executable_path':args.chromium_path} if args.chromium_path else {}))
                page=browser.new_page()
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                result=page.evaluate('''async (laws) => {const {createEngine,fetchJson}=await import('/src/engine/engine.js');const {evaluateGroups}=await import('/src/engine/evaluate.js');const model=await fetchJson('model.json');const e=await createEngine(laws);const plan=model.scenarios.find(s=>s.id==='overlap');const r=evaluateGroups(e,model,plan.facts,model.as_of);let tampered=false;try{await createEngine([{...laws[0],sha256:'0'.repeat(64)}])}catch(e){tampered=String(e).includes('fingerprint mismatch')}return {version:e.version(),r,tampered};}''',laws)
                assert result['version']=='0.3.0'
                assert result['tampered']
                assert all(g['error'] is None for g in result['r']['groups'].values())
                assert result['r']['outputs']['sloopmelding_vereist']['value'] is True
                assert result['r']['outputs']['art17_onderbouwing_gemeld']['value'] is False
                browser.close()
                print('Real Chromium engine loader: version, HTTP law fetch, SHA-256 rejection, actual outputs passed.')
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__=='__main__':
    main()
