"""Who decides, and on what: for every rule where a person makes the call.

Added after the interview with a RegelRecht expert (2026-12-09): the engine computes fixed
facts; for a human judgement the map shows who decides and what they look at, so a citizen can
make an own estimate. The app turns those own answers into a likely outcome with one fixed rule
(optopkompas-app/src/map/judgement.js). Nothing here decides: the likely outcome is an estimate
under "a normal, reasonable judgement", and each judgement says in its `assumes` line what that
means. That line is our own wording, not a quote.

Every criterion is a quote copied from its source (tests/test_judgements.py checks that the
quote is in the supplied file). The question under a criterion ("ask") is our own wording.
All of it is unverified, like the rest of the model.
"""
from pathlib import Path
import yaml
from source_register import ROOT, N, hashfile

ACTORS = {
 'bevoegd_gezag': dict(name='Bevoegd gezag', short='bevoegd gezag', the='het bevoegd gezag', kind='authority'),
 'adviescommissie': dict(name='Gemeentelijke adviescommissie', short='adviescommissie', the='de gemeentelijke adviescommissie', kind='adviser'),
 'gemeenteraad': dict(name='Gemeenteraad', short='gemeenteraad', the='de gemeenteraad', kind='adviser'),
 'eigenaars': dict(name='Eigenaars (vereniging van eigenaars)', short='eigenaars', the='de eigenaars', kind='private'),
 'civiele_rechter': dict(name='Civiele rechter', short='rechter', the='de civiele rechter', kind='private'),
}

# Sources that only the judgements use: (instrument, article, url, version, file, pages, note).
KADER_URL = 'https://rotterdamraad.bestuurlijkeinformatie.nl/Reports/Item/3729b8a5-0cca-4293-8e8a-1649dd6f3167'
PDF_SOURCES = {
 'KADER32': ('Kader Optoppen Rotterdam', '§3.2', KADER_URL, '2026-06', 'kader-optoppen.pdf', '10–11',
             '§3.2 Ruimtelijke kwaliteit en samenhang: ambities en uitgangspunten voor de verschijningsvorm van een optopping. Het Kader verwijst voor de criteria zelf naar de Welstandsnota Rotterdam 2025. Handreiking zonder zelfstandige rechten of plichten (p. 4); geldt alleen voor initiatieven binnen het kader.'),
 'KADER22': ('Kader Optoppen Rotterdam', '§2.2', KADER_URL, '2026-06', 'kader-optoppen.pdf', '6',
             '§2.2 Procedure: participatieverslag als aanvraagvereiste en de gebiedsspecifieke two-pager. Handreiking zonder zelfstandige rechten of plichten (p. 4); geldt alleen voor initiatieven binnen het kader.'),
}
ADVISER_SOURCE = ('OW179', 'omgevingswet', ['16.15a', '17.9'])


def add_sources(sources):
    """The sources above, with the same fields as source_register gives the others."""
    for key, (instrument, article, url, version, file, pages, note) in PDF_SOURCES.items():
        p = ROOT/'sources/rotterdam'/file
        sources[key] = dict(instrument=instrument, article=article, url=url, version=version, text_status='supplied_pdf', verified=False,
                            archive_path=p.relative_to(ROOT).as_posix(), sha256=hashfile(p), pages=pages, source_note=note)
    key, slug, numbers = ADVISER_SOURCE
    path = next(p for p in N.glob('*/*/*.yaml') if p.parent.name == slug)
    doc = yaml.safe_load(path.read_text(encoding='utf-8'))
    by = {str(a['number']): a for a in doc['articles']}
    arts = [by[n] for n in numbers]
    sources[key] = dict(instrument='Omgevingswet', article='16.15a onder c; 17.9', url=arts[0]['url'], version=doc['valid_from'], text_status='supplied_yaml', verified=False,
                        archive_path=path.relative_to(ROOT).as_posix(), sha256=hashfile(path),
                        excerpts=[{'label': 'Artikel '+str(a['number']), 'url': a['url'], 'text': a['text']} for a in arts])
    return sources


def c(i, source, quote, ask=None, pages=None):
    return dict(id=i, source=source, pages=pages, quote=quote, ask=ask)


KADER_NOTE = 'De aanhalingen uit het Kader Optoppen gelden alleen voor initiatieven binnen dat kader; het Kader is een handreiking zonder zelfstandige rechten of plichten.'

JUDGEMENTS = {
 'welstand': dict(
  decides=['bevoegd_gezag'], advised_by=['adviescommissie'], adviser_source='OW179', basis='R636',
  assumes='Het bevoegd gezag toetst aan redelijke eisen van welstand en past de criteria van de Welstandsnota Rotterdam 2025 op de gebruikelijke manier toe.',
  adviser_note='De commissie is in ieder geval adviseur in door de gemeenteraad aangewezen gevallen of als het college daartoe aanleiding ziet (Omgevingswet art. 16.15a onder c). Of Rotterdam welstand heeft aangewezen, staat niet in de bronnen hier.',
  note='De criteria zelf staan in de Welstandsnota Rotterdam 2025; die is hier niet opgenomen. Art. 6.36 lid 2 bevat uitzonderingen op deze toets. ' + KADER_NOTE,
  criteria=[
   c('w_norm', 'R636', 'Een omgevingsvergunning zoals bedoeld in artikel 6.27 wordt alleen verleend als het uiterlijk of de plaatsing van het bouwwerk, met uitzondering van een tijdelijk bouwwerk dat geen seizoensgebonden bouwwerk is, zowel op zichzelf beschouwd als in verband met de omgeving of de te verwachten ontwikkeling daarvan, niet in strijd is met redelijke eisen van welstand, beoordeeld volgens de criteria van de Welstandsnota Rotterdam 2025 - Kwaliteit voor de toekomst of de rechtsopvolger(s) daarvan.', pages='15'),
   c('w_ondergeschikt', 'KADER32', 'Integrale dakopbouwen vormen een ondergeschikte toevoeging aan het onderliggende gebouw en wordt in samenhang daarmee ontworpen.', 'Is uw optopping ondergeschikt aan het bestaande gebouw en in samenhang daarmee ontworpen?', '11'),
   c('w_aansluiting', 'KADER32', 'Resultaat: de verschijningsvorm van de optopper sluit hierbij aan of reageert op een samenhangende wijze op de architectonische eenheid en de omgeving.', 'Sluit de vorm van uw optopping aan op het bestaande gebouw en de omgeving?', '11'),
   c('w_materiaal', 'KADER32', 'Bouwwerken zijn in stijl en verhoudingen consequent uitgevoerd, waarbij materiaalgebruik, kleur en detaillering het ontwerpidee volgen en het karakter van het bouwwerk ondersteunen.', 'Volgen materiaal, kleur en detaillering consequent het ontwerpidee?', '11'),
   c('w_ensemble', 'KADER32', 'Voor optopinitiatieven binnen ensembles geldt dat de eerste dakopbouw binnen een ensemble leidend is voor de ruimtelijke inpassing en het ontwerp van latere initiatieven binnen datzelfde ensemble.', 'Als uw gebouw bij een ensemble hoort waar al een dakopbouw staat: volgt uw ontwerp die eerste dakopbouw?', '10'),
   c('w_criteria', 'KADER32', 'Ontwerp volgt de vaste criteria uit de Welstandsnota Rotterdam (2025), aangevuld met de gebiedscriteria die op de betreffende locatie gelden.', 'Is het ontwerp naast de vaste criteria en de gebiedscriteria van de Welstandsnota gelegd?', '11'),
  ]),
 'bopa': dict(
  decides=['bevoegd_gezag'], advised_by=['gemeenteraad'], adviser_source='OW179', basis='BOPA', note=KADER_NOTE,
  assumes='Het bevoegd gezag weegt de aanvraag op de gebruikelijke manier, met het oog op een evenwichtige toedeling van functies aan locaties.',
  adviser_note='De gemeenteraad is adviseur in door de raad aangewezen gevallen van een buitenplanse omgevingsplanactiviteit (Omgevingswet art. 16.15a onder b). Of dit plan daaronder valt, staat niet in de bronnen hier.',
  criteria=[
   c('b_evenwichtig', 'BOPA', 'Voor zover een aanvraag om een omgevingsvergunning betrekking heeft op een buitenplanse omgevingsplanactiviteit, wordt de omgevingsvergunning alleen verleend met het oog op een evenwichtige toedeling van functies aan locaties.'),
   c('b_bezonning', 'KADER32', 'Het initiatief dient te voldoen aan Afwegingskader bezonning.', 'Voldoet uw plan aan het Afwegingskader bezonning?', '10'),
   c('b_participatie', 'KADER22', 'Voor het verkrijgen van een omgevingsvergunning moet worden aangegeven of er is geparticipeerd, dat is een aanvraagvereiste. Het indienen van een participatieverslag is hier onderdeel van.', 'Heeft u geparticipeerd en is er een participatieverslag?', '6'),
   c('b_twopager', 'KADER22', 'Deze afstemming gebeurt tijdens het opstellen van de gebiedsspecifieke two-pager die door de initiatiefnemer wordt aangeleverd.', 'Is de gebiedsspecifieke two-pager opgesteld?', '6'),
  ]),
 'parking_deviation': dict(
  decides=['bevoegd_gezag'], basis='P17', note='',
  assumes='Het bevoegd gezag beoordeelt de onderbouwing van de ontwikkelaar op de gebruikelijke manier.',
  criteria=[
   c('p_kan', 'P17', 'kan het bevoegd gezag bij het verlenen van de omgevingsvergunning geheel of gedeeltelijk afwijken van de parkeereis'),
   c('p_onderbouwing', 'P17', 'De ontwikkelaar levert een onderbouwing aan waarom de parkeereis met toegepaste kortingen niet op eigen terrein of in een alternatieve parkeervoorziening opgelost kan worden.'),
   c('p_parkeerdruk', 'P17', 'In deze onderbouwing maakt de ontwikkelaar ook de gevolgen voor de parkeerdruk op straat inzichtelijk.'),
  ]),
 'neighbours': dict(decides=['civiele_rechter'], basis='NEIGH', assumes='De civiele rechter beoordeelt het geschil op de gebruikelijke manier.', note='Een geschil tussen buren is aan de civiele rechter. De tekst van de bron is niet opgenomen, dus hier staan geen criteria. De ruimtelijke afweging staat bij de buitenplanse route.', criteria=[]),
 'vve': dict(decides=['eigenaars', 'civiele_rechter'], basis='BW', assumes='De eigenaars besluiten volgens de regels van hun vereniging; bij een geschil oordeelt de civiele rechter op de gebruikelijke manier.', note='Geen besluit van de gemeente. De tekst van de bron is niet opgenomen, dus hier staan geen criteria.', criteria=[]),
}


# The own estimates of the example plans: an answer to every question of ours, so each example shows a
# full likely outcome instead of "onzeker". Fictitious, chosen for the demonstration like the facts of
# the examples; not a judgement on a real design. Every question is yes unless it is named here.
EXAMPLE_NO = {
 'overlap': ['w_aansluiting'],                    # a welstand objection is reported in this plan
 'boundary': [],
 'unknown': ['b_participatie'],
 'heritage': ['w_ondergeschikt', 'w_materiaal'],  # a welstand objection is reported in this plan
}


def attach_estimates(scenarios):
    """Gives every example plan with facts a yes or no for every question; the empty plan gets none."""
    asked = [x['id'] for j in JUDGEMENTS.values() for x in j['criteria'] if x['ask']]
    for sc in scenarios:
        if sc['id'] not in EXAMPLE_NO:
            assert all(v is None for v in sc['facts'].values()), sc['id']
            sc['estimates'] = {}
            continue
        assert set(EXAMPLE_NO[sc['id']]) <= set(asked), sc['id']
        sc['estimates'] = {i: i not in EXAMPLE_NO[sc['id']] for i in asked}
    return scenarios


def attach(nodes, sources):
    """Puts each judgement on its rule; stops on a name that does not exist."""
    by = {n['id']: n for n in nodes}
    seen = set()
    for node_id, j in JUDGEMENTS.items():
        assert node_id in by, node_id
        assert j['decides'], node_id
        assert j.get('assumes', '').strip(), node_id
        for actor in j['decides'] + j.get('advised_by', []): assert actor in ACTORS, actor
        for code in [j['basis'], j.get('adviser_source')] + [x['source'] for x in j['criteria']]:
            assert code is None or code in sources, code
        for x in j['criteria']:
            assert x['quote'].strip() and x['id'] not in seen, x['id']
            seen.add(x['id'])
        by[node_id]['judgement'] = dict(decides=j['decides'], advised_by=j.get('advised_by', []), adviser_source=j.get('adviser_source'),
                                        adviser_note=j.get('adviser_note', ''), basis=j['basis'], note=j['note'], assumes=j['assumes'], criteria=j['criteria'])
    return nodes
