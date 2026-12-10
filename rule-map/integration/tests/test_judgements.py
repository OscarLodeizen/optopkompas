"""Every criterion of a judgement is a quote that stands in its supplied source; every judgement states what a normal judgement assumes."""
import json, re, shutil, subprocess
from pathlib import Path
import pytest

ROOT = Path(__file__).resolve().parents[3]
MODEL = json.loads((ROOT/'rule-map/integration/data/model.json').read_text(encoding='utf-8'))


def norm(text):
    text = text.replace('\ufb01', 'fi').replace('\ufb02', 'fl').replace('•', ' ')
    text = re.sub(r'\[([^\]]+)\]\[ref\d+\]', r'\1', text)   # [artikel 6.27][ref1] -> artikel 6.27
    return re.sub(r'\s+', ' ', text).strip()


def source_text(source):
    if source.get('excerpts'):
        return norm(' '.join(x['text'] for x in source['excerpts']))
    if not shutil.which('pdftotext'):
        pytest.skip('pdftotext is not installed')
    first, last = re.findall(r'\d+', source['pages'])[0], re.findall(r'\d+', source['pages'])[-1]
    out = subprocess.run(['pdftotext', '-f', first, '-l', last, str(ROOT/source['archive_path']), '-'], capture_output=True, text=True, check=True).stdout
    return norm(out)


CRITERIA = [(n['id'], c) for n in MODEL['nodes'] if n.get('judgement') for c in n['judgement']['criteria']]


def test_every_judgement_names_known_actors_and_sources():
    for n in MODEL['nodes']:
        j = n.get('judgement')
        if not j:
            continue
        assert j['decides'] and all(a in MODEL['actors'] for a in j['decides'] + j['advised_by']), n['id']
        assert j['basis'] in MODEL['sources'], n['id']


@pytest.mark.parametrize('node_id,criterion', CRITERIA, ids=[c['id'] for _, c in CRITERIA])
def test_quote_stands_in_the_source(node_id, criterion):
    assert norm(criterion['quote']) in source_text(MODEL['sources'][criterion['source']]), criterion['id']


def test_every_judgement_states_its_assumption():
    """The likely outcome rests on 'a normal, reasonable judgement': each judgement says what that means, in our own words."""
    judged = [n for n in MODEL['nodes'] if n.get('judgement')]
    assert judged
    for n in judged:
        assert n['judgement'].get('assumes', '').strip(), n['id']


def test_every_example_plan_answers_every_question():
    """An example plan with facts shows a full likely outcome: yes or no on every question, nothing open."""
    asked = {c['id'] for n in MODEL['nodes'] if n.get('judgement') for c in n['judgement']['criteria'] if c['ask']}
    assert asked
    for sc in MODEL['scenarios']:
        if any(v is not None for v in sc['facts'].values()):
            assert set(sc['estimates']) == asked, sc['id']
            assert all(isinstance(v, bool) for v in sc['estimates'].values()), sc['id']
        else:
            assert sc['estimates'] == {}, sc['id']


def test_every_actor_has_a_form_for_a_sentence():
    for key, actor in MODEL['actors'].items():
        assert actor.get('the', '').strip(), key


def test_a_rule_where_an_authority_decides_has_a_judgement():
    for n in MODEL['nodes']:
        if n['kind'] in ('discretion', 'open_norm', 'private'):
            assert n.get('judgement'), n['id']
