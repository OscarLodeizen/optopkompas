"""Prepare draft enrichments from the exact, pinned upstream corpus, never from excerpts.

Produces a separate staging directory. No in-place modification of original rules.
No automatic promotion into the default corpus.
"""
from __future__ import annotations
import argparse, copy, hashlib, json, re, shutil, subprocess, tempfile
from pathlib import Path
import yaml

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
B70=HERE/'regulation/nl/amvb/besluit_bouwwerken_leefomgeving/2026-09-24.yaml'
SCHEMA='https://raw.githubusercontent.com/NederlandseDigitaleDienst/regelrecht/refs/tags/schema-v0.8.25/schema/v0.8.25/schema.json'
DRAFTS=HERE/'draft-enrichments'

class PreparationError(ValueError): pass

def digest(data:bytes): return hashlib.sha256(data).hexdigest()

def graph():
    # Source version pins and comparison excerpts retained from supplied branch.
    return json.loads((HERE/'source-pins.json').read_text(encoding='utf-8'))

def canonical_review_excerpt(text,limit=900):
    text=re.sub(r'^\[ref\d+\]: .*$', '', text, flags=re.M)
    text=re.sub(r'\[([^\]]+)\]\[ref\d+\]',r'\1',text)
    text=re.sub(r'\n{3,}', '\n\n',text).strip()
    return text if len(text)<=limit else text[:limit].rsplit(' ',1)[0]+' ...'

def exact_version_file(corpus:Path,slug:str,meta:dict):
    candidates=list((corpus/'regulation/nl').glob(f'*/{slug}/{meta["version"]}.yaml'))
    if len(candidates)!=1: raise PreparationError(f'Expected exactly one pinned source for {slug} {meta["version"]}; found {len(candidates)}.')
    p=candidates[0]
    doc=yaml.safe_load(p.read_text(encoding='utf-8'))
    if not isinstance(doc,dict) or doc.get('$id')!=slug or str(doc.get('valid_from'))!=meta['version'] or doc.get('bwb_id')!=meta['bwb']:
        raise PreparationError(f'Corpus identity mismatch: {p}')
    if not isinstance(doc.get('articles'),list): raise PreparationError(f'Missing articles: {p}')
    return p,doc

def article_set(doc,slug,number):
    split=slug=='burgerlijk_wetboek_boek_5'
    articles=[a for a in doc['articles'] if (str(a.get('number','')).split('.')[0] if split else str(a.get('number','')))==number]
    if not articles or any(not isinstance(a.get('text'),str) or not a['text'].strip() or not a.get('url') for a in articles):
        raise PreparationError(f'Missing exact text or URL: {slug} {number}')
    return articles

def archive(corpus:Path,out:Path,g:dict):
    """Archive original YAML bytes for every national law in the selected worklist.

    This is larger than snippets but preserves definitions, references and metadata.
    Reject absent/mismatched sources atomically, rather than silently skipping them.
    """
    seeds=yaml.safe_load((HERE/'source-seeds.yaml').read_text(encoding='utf-8'))['seeds']
    versions={}
    for slug in sorted({s['law'] for s in seeds}):
        p,doc=exact_version_file(corpus,slug,g['laws'][slug]);versions[slug]=(p,doc)
    records=[]
    for seed in seeds:
        p,doc=versions[seed['law']]
        arts=article_set(doc,seed['law'],str(seed['article']))
        for art in arts:
            records.append(dict(register_id=seed['source'],law=seed['law'],article=str(art['number']),version=g['laws'][seed['law']]['version'],url=art['url'],text_sha256=digest(art['text'].encode()),archive_path=str(Path('source-archive')/p.relative_to(corpus)),verified=False))
    for slug,(p,doc) in versions.items():
        rel=p.relative_to(corpus);dest=out/'source-archive'/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,dest)
    manifest={'corpus_version_reference':g['corpus'],'note':'Exact bytes from provided local corpus, not certified current law. Corpus checkout identity must be independently verified.','laws':[{'law':k,'source_file':str(p.relative_to(corpus)),'sha256':digest(p.read_bytes()),'version':g['laws'][k]['version']} for k,(p,d) in versions.items()],'articles':records,'legal_review':False}
    (out/'source-index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return versions,manifest

def stage_bbl(corpus, out, g):
    slug='besluit_bouwwerken_leefomgeving';p,doc=exact_version_file(corpus,slug,g['laws'][slug]);orig=yaml.safe_load(B70.read_text(encoding='utf-8'))
    if orig['$id']!=slug or str(orig['valid_from'])!=g['laws'][slug]['version']: raise PreparationError('Original Bbl rule version mismatch.')
    original_b7=orig['articles'][0]
    exact_b7=article_set(doc,slug,'7.10')[0]
    for key in ('text','url','references'):
        if original_b7.get(key)!=exact_b7.get(key): raise PreparationError(f'Bbl 7.10 {key} differs from branch source; review before migration.')
    # Keep header from known working branch format (including schema version).
    staged=copy.deepcopy(orig);articles=list(staged['articles'])
    review_nodes={n['id']:n for n in g['nodes']}
    index=[]
    for draft in sorted(DRAFTS.glob('*.yaml')):
        overlay=yaml.safe_load(draft.read_text(encoding='utf-8'))
        if overlay['law']!=slug or overlay['version']!=g['laws'][slug]['version'] or overlay.get('verified') is not False:
            raise PreparationError(f'Bad overlay identity or review status: {draft.name}')
        number=str(overlay['article']);source=copy.deepcopy(article_set(doc,slug,number)[0]);ref=review_nodes[f'{slug}:{number}']
        # The excerpt is NOT the source. It only detects divergence from the reviewed snapshot.
        if source['url']!=ref['url'] or canonical_review_excerpt(source['text'])!=ref['text']:
            raise PreparationError(f'Bbl {number} differs from branch review excerpt; review before applying draft.')
        if source.get('machine_readable'): raise PreparationError(f'Upstream already enriched Bbl {number}; compare rather than overwrite.')
        source['machine_readable']=overlay['machine_readable'];articles.append(source)
        index.append({'article':number,'version':overlay['version'],'url':source['url'],'text_sha256':digest(source['text'].encode()),'draft_sha256':digest(draft.read_bytes()),'status':'staged_unverified_engine_validation_required','scope':overlay['scope']})
    staged['articles']=sorted(articles,key=lambda a:tuple(int(x) for x in str(a['number']).split('.')))
    staged['$schema']=SCHEMA
    folder=out/'regulation/nl/amvb'/slug;folder.mkdir(parents=True,exist_ok=True)
    law=folder/(g['laws'][slug]['version']+'.yaml')
    law.write_text('# GENERATED from pinned corpus; machine-readable drafts NOT legally reviewed or engine-validated.\n'+yaml.safe_dump(staged,sort_keys=False,allow_unicode=True,width=120),encoding='utf-8')
    # Verify round trip, particularly original text/references and 7.10 logic.
    roundtrip=yaml.safe_load(law.read_text(encoding='utf-8'))
    if roundtrip!=staged: raise PreparationError('YAML round trip changed semantic content.')
    dest=folder/'scenarios';dest.mkdir()
    for path in sorted(B70.parent.glob('scenarios/*.feature')): shutil.copyfile(path,dest/path.name)
    for path in sorted(DRAFTS.glob('*.feature')): shutil.copyfile(path,dest/path.name)
    (out/'staged-rules.json').write_text(json.dumps({'legal_review':False,'engine_validation':False,'law_sha256':digest(law.read_bytes()),'rules':index},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return law

def prepare(corpus:Path,out:Path,*,archive_all:bool=True):
    corpus=corpus.resolve(strict=True);out=out.resolve()
    if out.exists(): raise PreparationError(f'Output already exists: {out}. Choose a new directory.')
    if out==corpus or out.is_relative_to(corpus): raise PreparationError('Do not write inside the source corpus.')
    out.parent.mkdir(parents=True,exist_ok=True)
    g=graph()
    expected=g['corpus'].split()[0]
    provided=None
    if (corpus/'.git').exists():
        try: provided=subprocess.run(['git','-C',str(corpus),'rev-parse','HEAD'],check=True,capture_output=True,text=True).stdout.strip()
        except (OSError,subprocess.CalledProcessError) as e: raise PreparationError('Could not establish corpus commit.') from e
        if not provided.startswith(expected): raise PreparationError(f'Corpus commit mismatch: {provided}, expected prefix {expected}.')
    with tempfile.TemporaryDirectory(prefix='.rr-stage-',dir=out.parent) as tmp:
        stage=Path(tmp)/'staged';stage.mkdir()
        if archive_all: archive(corpus,stage,g)
        stage_bbl(corpus,stage,g)
        (stage/'corpus-provenance.json').write_text(json.dumps({'expected_commit_prefix':expected,'provided_commit':provided,'commit_verified':provided is not None,'note':'No .git means archive commit cannot be independently established; law/version and review excerpt checks still ran.'},indent=2)+'\n')
        stage.rename(out)
    return out

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--corpus',required=True,type=Path);p.add_argument('--out',required=True,type=Path);p.add_argument('--bbl-only',action='store_true',help='Stage Bbl drafts without archiving all national source files.');args=p.parse_args()
    try: print(prepare(args.corpus,args.out,archive_all=not args.bbl_only))
    except (PreparationError,OSError,yaml.YAMLError) as exc: p.exit(2,f'Blocked: {exc}\n')
if __name__=='__main__':main()
