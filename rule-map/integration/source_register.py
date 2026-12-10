"""Attach source excerpts from the supplied versioned files; no online scraping."""
from pathlib import Path
import hashlib, yaml
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
N=ROOT/'sources/national/regulation/nl'
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def enrich_sources(sources):
    mapping={'B7':('besluit_bouwwerken_leefomgeving',['7.10']), 'B25':('besluit_bouwwerken_leefomgeving',['2.25']), 'B27':('besluit_bouwwerken_leefomgeving',['2.27','2.17']), 'B59':('besluit_bouwwerken_leefomgeving',['5.9','4.12','4.13','4.14']), 'OW5':('omgevingswet',['5.1']), 'MON':('omgevingswet',['5.1']), 'BKL3':('besluit_kwaliteit_leefomgeving',['8.3b']), 'BOPA':('besluit_kwaliteit_leefomgeving',['8.0a','8.0b','8.0c','8.0d','8.0e'])}
    docs={}
    for p in N.glob('*/*/*.yaml'):
        d=yaml.safe_load(p.read_text(encoding='utf-8')); docs[d['$id']]=(p,d)
    for key,(slug,nums) in mapping.items():
        p,d=docs[slug]; by={str(a['number']):a for a in d['articles']}; s=sources[key]
        arts=[by[n] for n in nums]
        s.update(version=d['valid_from'],url=arts[0]['url'],text_status='supplied_yaml',archive_path=p.relative_to(ROOT).as_posix(),sha256=hashfile(p),excerpts=[{'label':'Artikel '+str(a['number']),'url':a['url'],'text':a['text']} for a in arts])
    local={
      'R627':('omgevingsplan.pdf','8, 10–13','Art. 6.11 lid 2: aantal woningen blijft gelijk bij toepassing van 6.19 en 6.24, behalve de genoemde mantelzorggevallen. Art. 6.27 verbiedt de omgevingsplanactiviteit bouwwerken zonder vergunning; controleer ook nationale uitzonderingen en locatie.'),
      'R631':('omgevingsplan.pdf','14–15','Art. 6.31 lid 1 vereist overeenstemming met paragraaf 6.3.3; lid 2 vereist op het aangewezen werkingsgebied ook overeenstemming met het tijdelijke omgevingsplan. Art. 6.32 is een specifieke binnenplanse route (wijzigingsbevoegdheid/uitwerkingsplicht), geen algemene vrijstelling.'),
      'R636':('omgevingsplan.pdf','15–16','Art. 6.36 lid 1 verwijst voor uiterlijk en plaatsing naar de Welstandsnota Rotterdam 2025 of opvolger. Lid 2 noemt gebieden/gebouwen zonder welstandseisen en het oordeel van het bevoegd gezag om toch te verlenen.'),
      'P3':('parkeernormen-2025.pdf','2–5, 8','Art. 4: geen parkeereis voor kleine projecten binnen tabel 1 (woonfunctie auto: tot 300 m² gbo). Art. 5 lid 3: eigen gebiedsparkeerregeling in het omgevingsplan gaat voor. Art. 10–12 en 13: kortingen en voorwaarden. Art. 15: alternatieve voorziening gedurende ten minste tien jaar, binnen loopafstand. Art. 23: overgangsrecht. Geen parkeerberekening in deze kaart.'),
      'P17':('parkeernormen-2025.pdf','6','Lid 1 b betreft optopping, ontoereikende kortingen en onmogelijkheid om de autoparkeereis op eigen terrein of alternatief op te lossen. Lid 2 vereist onderbouwing, inclusief parkeerdruk. Lid 3 gaat over parkeervergunningen na een daadwerkelijk verleende afwijking.'),
      'POL':('kader-optoppen.pdf','4, 7, 10, 14–15','Handreiking zonder zelfstandige rechten of plichten (p. 4). Beoogt nieuwe wooneenheden op een bestaand dak. Kwaliteit en mobiliteit zijn afwegingsaspecten.'),
      'KADER':('kader-optoppen.pdf','4, 7, 10','Schema p. 7: BOPA, wooncomplex met plat dak, niet in de genoemde erfgoedcategorieën, maximaal twee extra bouwlagen. Buiten het kader is een andere procedure nodig, niet automatisch een afwijzing. Binnen kader: participatieverslag en gebiedsspecifieke two-pager.')}
    for key,(file,pages,note) in local.items():
        p=ROOT/'sources/rotterdam'/file; sources[key].update(text_status='supplied_pdf',archive_path=p.relative_to(ROOT).as_posix(),sha256=hashfile(p),pages=pages,source_note=note)
    # Full transcribed article in official publication; not an automated conversion of the PDF.
    p=ROOT/'regelrecht/municipal/2025-04-30.yaml'; d=yaml.safe_load(p.read_text(encoding='utf-8'))
    sources['P17'].update(url=d['articles'][0]['url'],excerpts=[{'label':'Artikel 17 (transcriptie p. 6)','url':d['articles'][0]['url'],'text':d['articles'][0]['text']}])
    return sources
