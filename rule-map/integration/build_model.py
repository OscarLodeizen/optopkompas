"""Curated extension data. All legal interpretations remain unverified."""
from pathlib import Path
import json
import re
HERE = Path(__file__).resolve().parent
sources = {
 'B7': ('Bbl', '7.10 lid 1–5', 'https://wetten.overheid.nl/BWBR0041297/2026-09-24#Artikel7.10', '2026-09-24', 'verbatim_in_branch'),
 'OW5': ('Omgevingswet', '5.1 lid 1 a en lid 2 a', 'https://wetten.overheid.nl/BWBR0037885#Artikel5.1', None, 'link_only'),
 'B25': ('Bbl', '2.25', 'https://wetten.overheid.nl/BWBR0041297#Artikel2.25', None, 'link_only'),
 'B27': ('Bbl', '2.27; 2.17', 'https://wetten.overheid.nl/BWBR0041297#Artikel2.27', None, 'link_only'),
 'BKL3': ('Bkl', '8.3b', 'https://wetten.overheid.nl/BWBR0041313#Artikel8.3b', None, 'link_only'),
 'B59': ('Bbl', '5.9; 4.12–4.14', 'https://wetten.overheid.nl/BWBR0041297#Artikel5.9', None, 'link_only'),
 'BOPA': ('Bkl', '8.0a lid 2; 8.0b–8.0e', 'https://wetten.overheid.nl/BWBR0041313#Artikel8.0a', None, 'link_only'),
 'R627': ('Omgevingsplan Rotterdam', '6.27; 6.11; 6.19; 6.24–6.25', 'https://lokaleregelgeving.overheid.nl/CVDR696362', '2025-12-25', 'web_checked_not_archived'),
 'R631': ('Omgevingsplan Rotterdam', '6.31–6.33', 'https://lokaleregelgeving.overheid.nl/CVDR696362', '2025-12-25', 'web_checked_not_archived'),
 'R636': ('Omgevingsplan Rotterdam', '6.36 lid 1–2', 'https://lokaleregelgeving.overheid.nl/CVDR696362', '2025-12-25', 'web_checked_not_archived'),
 'P3': ('Beleidsregel Parkeernormen auto en fiets Rotterdam 2025', '2–5; 10–15; 23', 'https://lokaleregelgeving.overheid.nl/CVDR738708/1', '2025-04-30', 'web_checked_not_archived'),
 'P17': ('Beleidsregel Parkeernormen auto en fiets Rotterdam 2025', '17 lid 1 b, 2–3', 'https://lokaleregelgeving.overheid.nl/CVDR738708/1', '2025-04-30', 'web_checked_not_archived'),
 'POL': ('Kader Optoppen Rotterdam', '§1.1–1.2; §2.2; §3.2; §3.4', 'https://rotterdamraad.bestuurlijkeinformatie.nl/Reports/Item/3729b8a5-0cca-4293-8e8a-1649dd6f3167', '2026-06', 'supplied_pdf'),
 'KADER': ('Kader Optoppen Rotterdam', '§1.1, §2.2, §3.2 (p. 4, 7, 10)', 'https://rotterdamraad.bestuurlijkeinformatie.nl/Reports/Item/3729b8a5-0cca-4293-8e8a-1649dd6f3167', '2026-06', 'supplied_pdf'),
 'BW': ('Burgerlijk Wetboek Boek 5', '5:139–140', 'https://wetten.overheid.nl/BWBR0005288#Boek5_Titeldeel9_Afdeling4_Artikel139', None, 'link_only'),
 'NEIGH': ('Burgerlijk Wetboek Boek 5', '5:37; 5:50', 'https://wetten.overheid.nl/BWBR0005288', None, 'link_only'),
 'BAL': ('Bal', '11.27; 11.37; 11.46; 11.54', 'https://wetten.overheid.nl/BWBR0041330', None, 'link_only'),
 'MON': ('Omgevingswet', '5.1 lid 1 b', 'https://wetten.overheid.nl/BWBR0037885#Artikel5.1', None, 'link_only'),
 'IPLO_TECH': ('IPLO (uitleg, geen wet)', 'Vergunning of melding technische bouwactiviteit', 'https://iplo.nl/regelgeving/regels-voor-activiteiten/technische-bouwactiviteit/plichten/vergunning-melding-technische-bouwactiviteit/', None, 'web_checked_not_archived'),
 'IPLO_BOPA': ('IPLO (uitleg, geen wet)', 'Beoordelen BOPA', 'https://iplo.nl/regelgeving/regels-voor-activiteiten/omgevingsplanactiviteit/buitenplanse-omgevingsplanactiviteit/beoordelen-bopa/', None, 'web_checked_not_archived'),
 'DSO': ('Omgevingsloket', 'Regels op de kaart', 'https://omgevingswet.overheid.nl/regels-op-de-kaart/', None, 'link_only'),
}
S = {k:dict(instrument=v[0],article=v[1],url=v[2],version=v[3],text_status=v[4],verified=False) for k,v in sources.items()}
# Version metadata retained from supplied branch; link-only texts are not archived.
G = {'omgevingswet': {'version': '2026-07-01', 'url': 'https://wetten.overheid.nl/BWBR0037885/2026-07-01'}, 'besluit_bouwwerken_leefomgeving': {'version': '2026-09-24', 'url': 'https://wetten.overheid.nl/BWBR0041297/2026-09-24'}, 'besluit_kwaliteit_leefomgeving': {'version': '2026-10-01', 'url': 'https://wetten.overheid.nl/BWBR0041313/2026-10-01'}, 'burgerlijk_wetboek_boek_5': {'version': '2024-01-01', 'url': 'https://wetten.overheid.nl/BWBR0005288/2024-01-01'}, 'besluit_activiteiten_leefomgeving': {'version': '2026-11-20', 'url': 'https://wetten.overheid.nl/BWBR0041330/2026-11-20'}}
for ids, slug in [(['OW5','MON'],'omgevingswet'),(['B25','B27','B59'],'besluit_bouwwerken_leefomgeving'),(['BKL3','BOPA'],'besluit_kwaliteit_leefomgeving'),(['BW','NEIGH'],'burgerlijk_wetboek_boek_5'),(['BAL'],'besluit_activiteiten_leefomgeving')]:
    for key in ids:
        src=S[key]; meta=G[slug]; src['version']=meta['version']; src['url']=meta['url']+('#'+src['url'].split('#',1)[1] if '#' in src['url'] else ''); src['text_status']='version_from_branch_graph_not_archived'

def f(i,label,group,help='',kind='boolean'):
 return dict(id=i,label=label,group=group,help=help,type=kind)
facts = [
 f('demolition','Wordt een deel van het bouwwerk gesloopt?','Sloop'),
 f('asbest_wordt_verwijderd','Wordt bij sloop asbest verwijderd?','Sloop','Onbekend laten als geen onderzoek beschikbaar is.'),
 f('sloopafval_m3','Geschatte hoeveelheid sloopafval (m³)','Sloop','Niet-negatief; 10 m³ is niet meer dan 10 m³.', 'number'),
 f('uitzondering_vierde_lid_van_toepassing','Is een uitzondering uit Bbl 7.10 lid 4 vastgesteld?','Sloop','Alleen invullen na beoordeling van de uitzonderingsgronden; geen eigen gok.'),
 f('verkorte_termijn_tweede_lid_van_toepassing','Is een geval uit Bbl 7.10 lid 2 vastgesteld?','Sloop','Bijvoorbeeld na toetsing van de specifieke onderhouds- of particuliere asbestgevallen.'),
 f('height_conflict','Is overschrijding van de geldende lokale bouwhoogte vastgesteld?','Ruimtelijk','Gebruik de regels op de kaart en de toepasselijke meetmethode; geen algemene Rotterdamse hoogte.'),
 f('other_plan_conflict','Is een andere strijdigheid met het omgevingsplan vastgesteld?','Ruimtelijk','Bijvoorbeeld functie of bouwvlak. Dit is een gemelde bevinding, geen toets door de kaart.'),
 f('parking_policy_applies','Is de parkeerbeleidsregel 2025 met een resterende autoparkeereis van toepassing?','Parkeren','Controleer art. 2, 4 (kleine projecten), 5 lid 3 (eigen gebiedsregeling) en 23 (overgangsrecht). Geen eigen normberekening.'),
 f('residential_optopping','Betreft het woonontwikkeling met nieuwe bouwlagen op een bestaand gebouw?','Project'),
 f('new_dwellings','Worden nieuwe wooneenheden op het bestaande dak gerealiseerd?','Project','Een uitbreiding van één bestaande woning valt buiten Kader Optoppen.'),
 f('flat_roof_complex','Betreft het een wooncomplex met een plat dak?','Kader Optoppen'),
 f('max_two_storeys','Worden één of twee nieuwe bouwlagen toegevoegd?','Kader Optoppen','Drie of meer: andere procedure, niet automatisch verboden.'),
 f('bopa_confirmed','Is de BOPA-route voor dit initiatief vastgesteld?','Kader Optoppen','Niet iedere strijdigheid betekent BOPA; onderzoek eerst binnenplanse mogelijkheden.'),
 f('other_kader_heritage','Betreft het een beschermd stadsgezicht, gemeentelijk monument of wederopbouw-aandachtsgebied?','Kader Optoppen'),
 f('parking_shortfall','Is een tekort volgens de toepasselijke autoparkeereis vastgesteld?','Parkeren'),
 f('discounts_insufficient','Zijn de kortingen van art. 10–12 ontoereikend?','Parkeren'),
 f('onsite_impossible','Is oplossen op eigen terrein niet mogelijk?','Parkeren'),
 f('alternative_impossible','Is een alternatieve autoparkeervoorziening niet mogelijk?','Parkeren'),
 f('parking_justification','Is een onderbouwing inclusief straatparkeerdruk beschikbaar?','Parkeren','Artikel 17 lid 2. Het bevoegd gezag beoordeelt de inhoud.'),
 f('structural_evidence','Is een constructieve onderbouwing beschikbaar?','Technisch','Beschikbaar betekent niet goedgekeurd.'),
 f('bouwactiviteit_met_dak','Is de beoogde bouwactiviteit als bouwwerk met dak gekwalificeerd?','Bbl 2.25 · aanwijzing','Laat afbakening bij verbouw bevestigen; geen toets van art. 2.26.'),
 f('niet_op_grond','Is criterium a (niet op de grond staand) vastgesteld?','Bbl 2.25 · aanwijzing'),
 f('hoogte_m','Hoogte van de relevante bouwactiviteit (m)','Bbl 2.25 · aanwijzing','Juiste afbakening en meetmethode vanaf grond vereist; niet alleen de hoogte van de toegevoegde bouwlaag.', 'number'),
 f('verblijfsgebied_tweede_of_hoger','Is criterium c (verblijfsgebied op tweede of hogere bouwlaag) vastgesteld?','Bbl 2.25 · aanwijzing'),
 f('niet_grondgebonden_buitenruimte','Is criterium d (niet op de grond gelegen buitenruimte) vastgesteld?','Bbl 2.25 · aanwijzing'),
 f('wordt_hoofdgebouw','Wordt het bouwwerk door de bouwactiviteit een hoofdgebouw (e)?','Bbl 2.25 · aanwijzing'),
 f('weg_spoor_water_over_bouwwerk','Loopt een weg, spoorweg of waterweg over het bouwwerk (f)?','Bbl 2.25 · aanwijzing'),
 f('gedeeltelijk_vernieuwen_veranderen_vergroten','Is de activiteit als gedeeltelijk vernieuwen, veranderen of vergroten gekwalificeerd?','Bbl 2.27 · lid 1 b'),
 f('draagconstructie_wijzigt','Wijzigt de draagconstructie?','Bbl 2.27 · lid 1 b'),
 f('brandcompartimentindeling_wijzigt','Wijzigt de indeling in brandcompartimenten, subbrandcompartimenten of beschermde subbrandcompartimenten?','Bbl 2.27 · lid 1 b'),
 f('gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering','Wijzigt gevelisolatie of gevelpaneel buiten de spouwuitzondering?','Bbl 2.27 · lid 1 b','Bevinding volgens corpusversie 2026-09-24; recentere wetswijzigingen en juiste toepasselijkheid controleren.'),
 f('welstand_issue','Is een mogelijk welstandsbezwaar vastgesteld?','Ruimtelijk'),
 f('vve','Is het gebouw gesplitst in appartementsrechten?','Eigendom'),
 f('vve_consent','Is de benodigde privaatrechtelijke toestemming vastgesteld?','Eigendom','Dit is geen gemeentelijke toestemming.'),
 f('national_monument','Is het gebouw een rijksmonument?','Erfgoed en natuur'),
 f('ecology_risk','Is mogelijke aantasting van beschermde soorten vastgesteld?','Erfgoed en natuur'),
 f('neighbour_issue','Is een mogelijk effect op licht, privacy of hinder voor buren vastgesteld?','Eigendom'),
]
def eq(key,val=True,kind='fact'): return {kind:key,'equals':val}
def all_(*terms): return {'all':list(terms)}
def any_(*terms): return {'any':list(terms)}
def node(i,title,regime,kind,src,desc,when=None,authority=None):
 return dict(id=i,title=title,regime=regime,kind=kind,sources=src,description=desc,when=when or {'all':[]},authority=authority,verified=False)
nodes = [
 node('housing','Extra woningen','Beleid','policy',['POL'],'Optopping kan bijdragen aan woningbouw. Dit beleidsdoel geeft geen recht op een vergunning.',eq('new_dwellings')),
 node('kader','Kader Optoppen','Beleid','policy',['KADER'],'Handreiking voor nieuwe wooneenheden via BOPA op een plat wooncomplex, maximaal twee lagen, buiten de aangewezen erfgoedgebieden. Geen directe juridische werking; buiten het kader betekent niet verboden.',all_(eq('new_dwellings'),eq('flat_roof_complex'),eq('max_two_storeys'),eq('bopa_confirmed'),eq('national_monument',False),eq('other_kader_heritage',False)),'Gemeente Rotterdam'),
 node('technical','Technische bouwactiviteit','Techniek','route',['OW5','B25','B27','IPLO_TECH'],'Afzonderlijke vergunning- of meldingsroute; artikelen 2.25–2.27 moeten samen worden beoordeeld.'),
 node('designation','Aanwijzing Bbl 2.25','Techniek','engine',['B25','IPLO_TECH'],'Concept-deeluitkomst: dakroute en aanwijzingscriteria a–f. Geen eindconclusie over vergunningplicht.'),
 node('exception','Uitzondering Bbl 2.27 lid 1 b','Techniek','engine',['B27'],'Concept-deeluitkomst bij art. 2.25. Andere uitzonderingen en art. 2.26 blijven afzonderlijk open.',eq('bbl_225_aanwijzingscriterium_met_dak',True,'output')),
 node('structure','Constructieve veiligheid','Techniek','evidence',['B59','BKL3'],'Een berekening moet inhoudelijk worden beoordeeld; het bestaan ervan is geen bewijs van naleving.',authority='Constructeur / bevoegd gezag'),

 node('spatial','Omgevingsplanactiviteit','Ruimtelijk','route',['OW5','R627'],'Afzonderlijke ruimtelijke route; toepassingsbereik en uitzonderingen controleren.'),
 node('height','Lokale bouwhoogte','Ruimtelijk','reported',['R631','DSO'],'Locatiegebonden hoogte is geen uniform getal. De kaart gebruikt een gemelde bevinding, niet een eigen juridische toets.'),
 node('bopa','Buitenplanse route / ETFAL','Ruimtelijk','discretion',['R631','BOPA','IPLO_BOPA'],'Bij vastgestelde strijdigheid: onderzoek binnenplanse mogelijkheden en zo nodig BOPA of planwijziging. ETFAL en overige instructieregels zijn niet berekend.',any_(eq('height_conflict'),eq('other_plan_conflict'),eq('bopa_confirmed')),'Bevoegd gezag'),
 node('parking','Autoparkeereis','Parkeren','reported',['P3'],'Een gemeld tekort na toepassing van de juiste norm, vrijstellingen, gebiedsregeling en kortingen; de kaart berekent geen parkeerplaatsen.',eq('parking_policy_applies')),
 node('parking_deviation','Afwijking autoparkeereis','Parkeren','discretion',['P17'],'Artikel 17 kan onder voorwaarden ruimte bieden. Onderbouwing en gevolgen voor straatparkeren zijn nodig. Geen automatische afwijking.',all_(eq('parking_policy_applies'),eq('residential_optopping'),eq('parking_shortfall'),eq('discounts_insufficient'),eq('onsite_impossible'),eq('alternative_impossible')),'Bevoegd gezag'),
 node('parking_justification','Onderbouwing parkeerafwijking','Parkeren','engine',['P17'],'Artikel 17 lid 2: beschikbaarheid van de onderbouwing inclusief straatparkeerdruk; geen inhoudelijke goedkeuring.',eq('art17_optopping_voorwaarden_gemeld',True,'output')),
 node('welstand','Welstand','Ruimtelijk','open_norm',['R636'],'Uiterlijk en plaatsing vragen beoordeling; art. 6.36 lid 2 bevat uitzonderingen.',authority='Bevoegd gezag'),
 node('demolition','Sloopmelding','Sloop','engine',['B7'],'Concept-uitkomst uit Bbl 7.10 lid 1–5: of een sloopmelding nodig is. Geen oordeel over de melding zelf.',eq('demolition')),
 node('schedule','Meldtermijn en planning','Sloop','procedure',['B7'],'De gewone termijn of verkorte termijn; een afwijking op grond van lid 3 is aan het bevoegd gezag. Alleen tonen bij een vereiste melding.',all_(eq('demolition'),eq('sloopmelding_vereist',True,'output')),'Bevoegd gezag'),
 node('vve','Appartementsrechten','Eigendom','private',['BW'],'Privaatrechtelijke besluitvorming en eventuele wijziging splitsingsakte; geen vervanging van een vergunning.',eq('vve'),'Eigenaars / notaris / rechter'),
 node('heritage','Rijksmonument','Erfgoed en natuur','route',['MON'],'Aanvullende beoordeling bij een rijksmonument; toepasselijke uitzonderingen niet gemodelleerd.',eq('national_monument')),
 node('ecology','Beschermde soorten','Erfgoed en natuur','evidence',['BAL'],'Ecologisch onderzoek en eventuele afzonderlijke route; aantasting niet door de kaart bepaald.',eq('ecology_risk')),
 node('neighbours','Burenbelangen','Eigendom','open_norm',['NEIGH','BOPA'],'Privaatrechtelijke hinder/privacy en ruimtelijke beoordeling zijn afzonderlijke vragen.',eq('neighbour_issue'),'Bevoegd gezag / civiele rechter'),
]
def rel(i,a,b,t,src,reason,when=None,authority=None):
 return dict(id=i,a=a,b=b,type=t,sources=src,reason=reason,when=when or {'all':[]},authority=authority,verified=False)
relations = [
 rel('r01','housing','height','policy_tension',['POL','R631','DSO'],'Het woningbouwdoel kan op gespannen voet staan met een vastgestelde lokale hoogteoverschrijding.',eq('height_conflict')),
 rel('r02','spatial','bopa','depends_on',['R631','BOPA','IPLO_BOPA'],'Bij strijdigheid moet de toepasselijke afwijkingsroute worden onderzocht; dit is geen automatisch BOPA-recht.',any_(eq('height_conflict'),eq('other_plan_conflict'))),
 rel('r15','bopa','kader','depends_on',['KADER','BOPA'],'Alleen de in §2.2 beschreven BOPA-projecten vallen binnen de handreiking. Participatieverslag en gebiedsspecifieke two-pager worden daar gevraagd. Andere projecten volgen een andere procedure.'),
 rel('r03','housing','parking','policy_tension',['POL','P3'],'Meer woningen en een vastgesteld parkeertekort kunnen verschillende belangen oproepen.',eq('parking_shortfall')),
 rel('r04','parking_deviation','parking','discretion',['P17','P3'],'Art. 17 lid 1 b: gemelde voorwaarden bepalen of de afwijkingsroute onderzocht wordt. Lid 2 vereist een onderbouwing van de onmogelijkheid en straatparkeerdruk. Alleen het bevoegd gezag beslist of en in welke mate.',eq('art17_optopping_voorwaarden_gemeld',True,'output'),'Bevoegd gezag'),
 rel('r16','parking_deviation','parking_justification','depends_on',['P17'],'Voor de afwijkingsroute is een onderbouwing met gevolgen voor straatparkeren vereist; de inhoudelijke beoordeling blijft open.',eq('art17_optopping_voorwaarden_gemeld',True,'output')),
 rel('r05','technical','spatial','cumulative',['OW5','B25','R627'],'Twee afzonderlijke beoordelingsroutes; de ene uitkomst beslist niet over de andere.'),
 rel('r06','technical','structure','depends_on',['BKL3','B59'],'Inhoudelijke technische beoordeling vraagt constructieve onderbouwing; beschikbaarheid is geen goedkeuring.'),
 rel('r07','schedule','demolition','depends_on',['B7'],'Als de engine een meldplicht aangeeft, wordt de termijn relevant. Zonder uitkomst blijft de relatie mogelijk.',eq('sloopmelding_vereist',True,'output')),
 rel('r08','housing','vve','policy_tension',['POL','BW'],'Een publiek woningbouwdoel kan botsen met ontbrekende private toestemming.',all_(eq('vve'),eq('vve_consent',False))),
 rel('r09','housing','welstand','policy_tension',['POL','R636'],'Een concreet welstandsbezwaar kan aanleiding geven tot aanpassing of beoordeling.',eq('welstand_issue')),
 rel('r10','heritage','welstand','reinforces',['MON','R636'],'Erfgoed- en welstandsbelangen kunnen elkaar ondersteunen; toetsingskaders blijven afzonderlijk.',eq('national_monument')),
 rel('r11','housing','ecology','policy_tension',['POL','BAL'],'Een vastgesteld mogelijk effect op beschermde soorten vraagt onderzoek, los van het woningbouwdoel.',eq('ecology_risk')),
 rel('r12','bopa','neighbours','reinforces',['BOPA','NEIGH'],'Burenbelangen kunnen ook bij ruimtelijke belangenafweging relevant zijn; publiek- en privaatrecht blijven gescheiden.',eq('neighbour_issue')),
 rel('r13','technical','designation','depends_on',['B25','OW5'],'De dakroute is één deel van de technische beoordeling; andere routes blijven open.'),
 rel('r14','exception','designation','depends_on',['B25','B27'],'Bij aanwijzing onder art. 2.25 moet ook de uitzondering worden beoordeeld. Dit is slechts lid 1 b, geen complete vrijstelling.',eq('bbl_225_aanwijzingscriterium_met_dak',True,'output')),

]
# Distinguish evidence availability from applicability or compliance.
for n in nodes:
    if n['id']=='structure': n['reported_fact']='structural_evidence'
    if n['id'] in ('demolition','schedule','designation','exception','parking_deviation','parking_justification'):
        n['engine_output']={'demolition':'sloopmelding_vereist','schedule':'minimale_meldtermijn_weken','designation':'bbl_225_aanwijzingscriterium_met_dak','exception':'bbl_227_lid1b_uitzonderingsvoorwaarden','parking_deviation':'art17_optopping_voorwaarden_gemeld','parking_justification':'art17_onderbouwing_gemeld'}[n['id']]
# Explicit gate: the parking engine handles its own prerequisite facts.
    if n['id']=='parking_deviation': n['when']=all_()
engine_groups = [
 {'id':'P17','law_id':'rotterdam_parkeernormen_2025','article':'17','params':['parking_policy_applies','residential_optopping','parking_shortfall','discounts_insufficient','onsite_impossible','alternative_impossible','parking_justification'],'gate':None,'outputs':{'art17_optopping_voorwaarden_gemeld':'boolean','art17_onderbouwing_gemeld':'boolean'},'staged':True},
 {'id':'B7','article':'7.10','params':['asbest_wordt_verwijderd','sloopafval_m3','uitzondering_vierde_lid_van_toepassing','verkorte_termijn_tweede_lid_van_toepassing'],'gate':'demolition','outputs':{'sloopmelding_vereist':'boolean','minimale_meldtermijn_weken':'number'},'staged':False},
 {'id':'B25','article':'2.25','params':['bouwactiviteit_met_dak','niet_op_grond','hoogte_m','verblijfsgebied_tweede_of_hoger','niet_grondgebonden_buitenruimte','wordt_hoofdgebouw','weg_spoor_water_over_bouwwerk'],'gate':None,'outputs':{'bbl_225_aanwijzingscriterium_met_dak':'boolean'},'staged':True},
 {'id':'B27','article':'2.27','params':['gedeeltelijk_vernieuwen_veranderen_vergroten','draagconstructie_wijzigt','brandcompartimentindeling_wijzigt','gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering'],'gate':None,'outputs':{'bbl_227_lid1b_uitzonderingsvoorwaarden':'boolean'},'staged':True},
]
engine_groups = engine_groups[1:] + engine_groups[:1]
for group in engine_groups: group.setdefault('law_id','besluit_bouwwerken_leefomgeving')
base = {x['id']:None for x in facts}
def case(i,label,desc,changes,result=None):
 return dict(id=i,label=label,description=desc,facts={**base,**changes},fixture=result)
# Synthetic expected values, NOT recorded real engine outputs. No duplicated legal algorithm.
scenarios = [
 case('overlap','A · Zes woningen, meerdere knelpunten','Fictief plan; hoogte- en parkeertekort zijn gemelde bevindingen.',dict(demolition=True,asbest_wordt_verwijderd=False,sloopafval_m3=12,uitzondering_vierde_lid_van_toepassing=False,verkorte_termijn_tweede_lid_van_toepassing=False,height_conflict=True,other_plan_conflict=False,parking_shortfall=True,discounts_insufficient=True,onsite_impossible=True,alternative_impossible=True,parking_justification=False,structural_evidence=False,welstand_issue=True,vve=True,vve_consent=False,national_monument=False,ecology_risk=True,neighbour_issue=True),{'sloopmelding_vereist':True,'minimale_meldtermijn_weken':4}),
 case('boundary','B · Binnen hoogte, exact 10 m³','Fictief plan; exact de sloopafvalgrens, geen vastgestelde parkeerstrijdigheid.',dict(demolition=True,asbest_wordt_verwijderd=False,sloopafval_m3=10,uitzondering_vierde_lid_van_toepassing=False,verkorte_termijn_tweede_lid_van_toepassing=False,height_conflict=False,other_plan_conflict=False,parking_shortfall=False,structural_evidence=True,welstand_issue=False,vve=True,vve_consent=True,national_monument=False,ecology_risk=False,neighbour_issue=False),{'sloopmelding_vereist':False,'minimale_meldtermijn_weken':4}),
 case('unknown','C · Onvolledig plan','Fictief plan; onbekende feiten blijven zichtbaar.',dict(demolition=True,sloopafval_m3=10,uitzondering_vierde_lid_van_toepassing=False,verkorte_termijn_tweede_lid_van_toepassing=False),{'sloopmelding_vereist':{'missing':[{'name':'asbest_wordt_verwijderd'}]},'minimale_meldtermijn_weken':4}),
 case('heritage','D · Erfgoed en asbest','Fictief plan; asbest en erfgoed, parkeerroute nog onbekend.',dict(demolition=True,asbest_wordt_verwijderd=True,sloopafval_m3=0,uitzondering_vierde_lid_van_toepassing=False,verkorte_termijn_tweede_lid_van_toepassing=False,national_monument=True,welstand_issue=True,vve=False,height_conflict=False,other_plan_conflict=True,ecology_risk=True),{'sloopmelding_vereist':True,'minimale_meldtermijn_weken':4}),
 case('empty','E · Nieuw plan','Begin zonder ingevulde feiten.',{},None),
]
# Additional expected values for the newly drafted overlays, not actual engine results.
common25={'bouwactiviteit_met_dak':True,'niet_op_grond':False,'hoogte_m':17,'verblijfsgebied_tweede_of_hoger':True,'niet_grondgebonden_buitenruimte':False,'wordt_hoofdgebouw':False,'weg_spoor_water_over_bouwwerk':False}
common27={'gedeeltelijk_vernieuwen_veranderen_vergroten':True,'draagconstructie_wijzigt':True,'brandcompartimentindeling_wijzigt':True,'gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering':False}
for sc in scenarios:
    sc['fixture']={'B7':sc['fixture']} if sc['fixture'] else {}
    if sc['id'] in ('overlap','boundary','heritage'):
        sc['facts'].update(common25,**common27)
        sc['facts']['hoogte_m']={'overlap':17,'boundary':14,'heritage':16}[sc['id']]
        sc['fixture']['B25']={'bbl_225_aanwijzingscriterium_met_dak':True}
        sc['fixture']['B27']={'bbl_227_lid1b_uitzonderingsvoorwaarden':False}
    elif sc['id']=='unknown':
        sc['facts'].update({**common25,'bouwactiviteit_met_dak':None},**{**common27,'draagconstructie_wijzigt':None,'brandcompartimentindeling_wijzigt':False})
        sc['fixture']['B25']={'bbl_225_aanwijzingscriterium_met_dak':{'missing':[{'name':'bouwactiviteit_met_dak'}]}}
        sc['fixture']['B27']={'bbl_227_lid1b_uitzonderingsvoorwaarden':{'missing':[{'name':'draagconstructie_wijzigt'}]}}
# Fictitious inputs chosen for the course demonstration; not a real parcel decision.
for sc in scenarios:
    if sc['id'] in ('overlap','boundary','heritage'):
        sc['facts'].update(residential_optopping=True,new_dwellings=True,flat_roof_complex=True,max_two_storeys=True,other_kader_heritage=False,parking_policy_applies=True,bopa_confirmed=sc['id']!='boundary')
    if sc['id']=='overlap':
        sc['fixture']['P17']={'art17_optopping_voorwaarden_gemeld':True,'art17_onderbouwing_gemeld':False}
    elif sc['id']=='boundary':
        sc['fixture']['P17']={'art17_optopping_voorwaarden_gemeld':False,'art17_onderbouwing_gemeld':{'missing':[{'name':'parking_justification'}]}}
    elif sc['id']=='heritage':
        sc['fixture']['P17']={'art17_optopping_voorwaarden_gemeld':{'missing':[{'name':'parking_shortfall'},{'name':'discounts_insufficient'},{'name':'onsite_impossible'},{'name':'alternative_impossible'}]},'art17_onderbouwing_gemeld':{'missing':[{'name':'parking_justification'}]}}
# Load the exact uploaded sources (selected excerpts in the interface, full files in sources/).
from source_register import enrich_sources
S=enrich_sources(S)
# Who decides and on what, for the rules where a person makes the call (judgements.py).
from judgements import ACTORS, add_sources, attach, attach_estimates
S=add_sources(S)
nodes=attach(nodes,S)
scenarios=attach_estimates(scenarios)
relations.append(rel('r17','welstand','spatial','depends_on',['R636','R627'],'Art. 6.36 lid 1: de omgevingsvergunning van art. 6.27 wordt alleen verleend als uiterlijk en plaatsing niet in strijd zijn met redelijke eisen van welstand. Welstand is dus een toets binnen de omgevingsplanactiviteit.'))
# Exact law file identity for the native frontend. The install script copies these bytes verbatim.
import hashlib
stage=HERE.parents[1]/'regelrecht/staged/regulation/nl'
native_laws={}
for path in sorted(stage.glob('*/*/*.yaml')):
    import yaml
    doc=yaml.safe_load(path.read_text(encoding='utf-8'))
    native_laws[doc['$id']]={'path':'/data/laws/'+path.relative_to(stage).as_posix(),'version':doc['valid_from'],'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
assert set(native_laws)=={'besluit_bouwwerken_leefomgeving','rotterdam_parkeernormen_2025'}
model=dict(native_engine_pin='43a4be920625de175d201e91bf5cd307bb504dad',native_laws=native_laws,schema_version=2,engine_groups=engine_groups,scope='Optopping met nieuwe woningen, Rotterdam; onderzoeksprototype',as_of='2026-12-06',sources=S,actors=ACTORS,facts=facts,nodes=nodes,relations=relations,scenarios=scenarios)
if __name__=='__main__':
 (HERE/'data'/'model.json').write_text(json.dumps(model,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
