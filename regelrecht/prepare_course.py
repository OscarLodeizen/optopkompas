"""Build the course's minimal executable corpus from archived sources, not the whole legal corpus."""
from pathlib import Path
import argparse, json, shutil, tempfile
import yaml, jsonschema
import prepare_rules as p
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
POL_REL=Path('nl/beleidsregel/rotterdam_parkeernormen_2025/2025-04-30.yaml')
B_REL=p.B70.relative_to(HERE/'regulation')
def validate_schema(path):
    doc=yaml.safe_load(path.read_text(encoding='utf-8'))
    version=doc['$schema'].split('/schema/')[-1].split('/')[0]
    schema=json.loads((ROOT/'schema'/f'regelrecht-{version}.json').read_text(encoding='utf-8'))
    jsonschema.Draft202012Validator(schema,format_checker=jsonschema.FormatChecker()).validate(doc)
    return doc

def prepare(out):
    out=Path(out).resolve();out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists():raise FileExistsError(f'Output already exists: {out}; choose new directory.')
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.course-') as tmp:
        stage=Path(tmp)/'stage'
        p.prepare(ROOT/'sources/national',stage,archive_all=False)
        bbl=stage/'regulation'/B_REL
        doc=yaml.safe_load(bbl.read_text(encoding='utf-8'))
        doc['name']='Besluit bouwwerken leefomgeving — optoppen (3 artikelen)'
        bbl.write_text('# Three scoped articles from supplied Bbl; not a complete regulation or legal review.\n'+yaml.safe_dump(doc,sort_keys=False,allow_unicode=True,width=120),encoding='utf-8')
        pol=stage/'regulation'/POL_REL;pol.parent.mkdir(parents=True);shutil.copyfile(HERE/'municipal/2025-04-30.yaml',pol)
        sc=pol.parent/'scenarios';sc.mkdir();shutil.copyfile(HERE/'municipal/art17.feature',sc/'art17.feature')
        for law in (bbl,pol):validate_schema(law)
        m=json.loads((stage/'staged-rules.json').read_text());m.update(law_sha256=p.digest(bbl.read_bytes()),municipal_law_sha256=p.digest(pol.read_bytes()),schema_validation=True,engine_validation=False)
        (stage/'staged-rules.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
        archive=[]
        for f in sorted((ROOT/'sources').rglob('*')):
            if f.is_file() and f.suffix in ('.pdf','.yaml'):
                rec={'path':f.relative_to(ROOT).as_posix(),'sha256':p.digest(f.read_bytes())}
                if f.suffix=='.yaml':
                    d=yaml.safe_load(f.read_text());rec.update(law=d['$id'],version=d['valid_from'],articles=len(d['articles']),url=d['url'])
                archive.append(rec)
        (stage/'source-index.json').write_text(json.dumps({'sources':archive,'note':'Exact bytes from uploaded files; commit identity of corpus archive not independently established.','legal_review':False},ensure_ascii=False,indent=2)+'\n')
        stage.rename(out)
    return out
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--out',type=Path,required=True);print(prepare(a.parse_args().out))
