"""Dependency-light execution against the actual staged YAML and committed WASM; no npm."""
import os,subprocess,tempfile,json,hashlib
from pathlib import Path
import yaml
ROOT=Path(__file__).resolve().parents[1]
model=json.loads((ROOT/'rule-map/integration/data/model.json').read_text())
laws=[]
for path in sorted((ROOT/'regelrecht/staged/regulation').rglob('*.yaml')):
    data=path.read_bytes()
    doc=yaml.safe_load(data)
    articles=[]
    for a in doc['articles']:
        mr=a.get('machine_readable',{})
        ex=mr.get('execution',{})
        actions=ex.get('actions',[])
        articles.append({
            'number':str(a['number']),
            'parameters':ex.get('parameters',[]),
            'outputs':ex.get('output',[]),
            'open_terms':[
                dict(t,read_by_outputs=[action['output'] for action in actions if ('"$'+t['id']+'"') in json.dumps(action.get('value'))])
                for t in mr.get('open_terms',[])
            ]
        })
    laws.append(dict(id=doc['$id'],file=str(path),valid_from=doc['valid_from'],sha256=hashlib.sha256(data).hexdigest(),url=doc['url'],articles=articles))
with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp)/'index.json'
    p.write_text(json.dumps(laws))
    subprocess.run(['node','--test',str(ROOT/'tests/real_wasm.mjs')],env=os.environ|{'OPT_LAW_INDEX':str(p)},check=True,cwd=ROOT)
