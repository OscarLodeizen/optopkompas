"""Execute the shared real Vue acceptance test inside the native RegelRecht portal."""
import argparse,subprocess,sys
from pathlib import Path
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--url',default='http://127.0.0.1:7400');args=p.parse_args()
    subprocess.run([sys.executable,str(Path(__file__).resolve().parents[2]/'tests/browser_smoke.py'),'--url',args.url,'--native'],check=True)
