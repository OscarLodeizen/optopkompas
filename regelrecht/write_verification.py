"""Called by native_setup.py only after real validation and BDD run exit zero."""
import argparse, hashlib, json, re
from pathlib import Path

def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def file_manifest(regulation):
    return {str(p.relative_to(regulation)):digest(p) for p in sorted(regulation.rglob('*')) if p.is_file() and p.suffix in ('.yaml','.feature')}
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--regulation',required=True,type=Path);parser.add_argument('--evaluate',required=True,type=Path);parser.add_argument('--validate',required=True,type=Path);parser.add_argument('--commit',required=True)
    a=parser.parse_args();root=a.regulation.resolve();out=root.parent/'verification.json'
    if a.commit != '43a4be920625de175d201e91bf5cd307bb504dad':parser.error('Expected full pinned Git commit')
    files=file_manifest(root)
    if not any(k.endswith('.feature') for k in files):parser.error('No Gherkin scenario files')
    r={'format':1,'engine_commit':a.commit,'engine_sha256':digest(a.evaluate),'validator_sha256':digest(a.validate),'files':files,'upstream_validator_exit':0,'upstream_bdd_exit':0,'legal_review':False,'note':'Local attestation from native_setup.py; not signed or a Ministry certification.'}
    out.write_text(json.dumps(r,indent=2)+'\n');print(out)
if __name__=='__main__':main()
