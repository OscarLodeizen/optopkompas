"""Browser acceptance of the built Vue app, standalone or embedded in the pinned portal."""
import argparse,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
DATE=json.loads((ROOT/'rule-map/integration/data/model.json').read_text())['as_of']

def choose_radio(scope, names):
    """Use the rendered accessible radio, not the non-reflected value property."""
    choice = scope.get_by_role('radio', name=re.compile(names))
    expect(choice).to_have_count(1)
    expect(choice).to_be_visible()
    choice.click()


def check_app(page, app, embedded=False):
    expect(app.get_by_test_id('engine-ready')).to_have_text('RegelRecht WASM 0.3.0',timeout=90000)
    expect(app.get_by_test_id('assessment-date')).to_contain_text(DATE)
    app.get_by_test_id('scenario-overlap').click()
    # The overview exposes the missing parking and structural evidence independently.
    expect(app.get_by_test_id('rule-parking_justification')).to_have_attribute('data-value','false')
    expect(app.get_by_test_id('rule-structure')).to_have_attribute('data-state','evidence')
    expect(app.get_by_test_id('rule-structure')).to_have_attribute('data-value','false')
    def export():
        with page.expect_download(timeout=30000) as event:
            app.get_by_test_id('export-assessment').click()
        d=event.value
        assert d.failure() is None
        data=json.loads(Path(d.path()).read_text())
        assert data['assessment_date']==DATE
        assert data['legal_review'] is False
        assert all(g['error'] is None for g in data['execution']['groups'].values())
        return data

    def value(report,name):
        return report['execution']['outputs'][name]['value']

    report=export()
    assert value(report,'sloopmelding_vereist') is True
    assert value(report,'minimale_meldtermijn_weken')==4
    assert value(report,'bbl_225_aanwijzingscriterium_met_dak') is True
    assert value(report,'bbl_227_lid1b_uitzonderingsvoorwaarden') is False
    assert value(report,'art17_optopping_voorwaarden_gemeld') is True
    assert value(report,'art17_onderbouwing_gemeld') is False
    # Real questionnaire change, not injection of facts or mocked engine.
    app.get_by_test_id('step-vragen').click()
    app.get_by_test_id('section-P17').click()
    choose_radio(app.get_by_test_id('fact-parking_shortfall'), r'^(No|Nee)$')
    app.get_by_test_id('step-kaart').click()
    report=export()
    assert report['facts']['parking_shortfall'] is False
    assert value(report,'art17_optopping_voorwaarden_gemeld') is False
    assert next(r for r in report['rules'] if r['id']=='parking_justification')['state']=='not_applicable'
    app.get_by_test_id('map-tab-regels').click()
    app.get_by_test_id('rule-search').locator('input').fill('7.10')
    expect(app.get_by_test_id('rule-demolition')).to_be_visible()
    expect(app.get_by_test_id('rule-designation')).to_have_count(0)
    app.get_by_test_id('rule-search').locator('input').fill('')
    app.get_by_test_id('rule-demolition').click()
    sheet = app.locator('nldd-sheet[open]')
    expect(sheet).to_have_count(1)
    # The sheet host uses display: contents; the actual modal is a shadow DOM dialog.
    dialog = sheet.locator('dialog[open]')
    expect(dialog).to_be_visible()
    sheet.get_by_role('button', name=re.compile(r'^(Close|Sluiten)$')).click()
    expect(sheet).to_have_count(0)
    expect(app.locator('nldd-sheet dialog[open]')).to_have_count(0)
    app.get_by_test_id('map-tab-relaties').click()
    choose_radio(app, r'^(Graph|Graaf)$')
    # The graph is the direct SVG child; nested card icons are also SVGs.
    graph = app.locator('.canvas > svg[aria-hidden="true"]')
    expect(graph).to_have_count(1)
    expect(graph).to_be_visible()
    # Verify actual relationship paths, not just an empty drawing surface.
    assert graph.locator('path.edge').count() > 0, 'Graph has no relationship paths'
    app.get_by_test_id('step-start').click()
    app.get_by_test_id('scenario-boundary').click()
    assert value(export(),'sloopmelding_vereist') is False
    app.get_by_test_id('step-start').click()
    app.get_by_test_id('scenario-overlap').click()
    app.get_by_test_id('step-vragen').click()
    app.get_by_test_id('section-reported').click()
    choose_radio(app.get_by_test_id('fact-structural_evidence'), r'^(Yes|Ja)$')
    app.get_by_test_id('step-kaart').click()
    report=export()
    assert report['facts']['structural_evidence'] is True
    assert next(r for r in report['rules'] if r['id']=='structure')['value'] is True
    if not embedded:
        page.reload(wait_until='domcontentloaded')
        expect(app.get_by_test_id('engine-ready')).to_be_visible(timeout=90000)
        assert next(r for r in export()['rules'] if r['id']=='structure')['value'] is True


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--url',required=True)
    p.add_argument('--native',action='store_true')
    p.add_argument('--chromium-path')
    args=p.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,**({'executable_path':args.chromium_path} if args.chromium_path else {}))
        page=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        url=args.url.rstrip('/')
        page.goto(url+('/optoppen' if args.native else '/?lang=en'),wait_until='domcontentloaded',timeout=90000)
        app=page.frame_locator('iframe[title="Optopkompas"]') if args.native else page
        check_app(page,app,args.native)
        if args.native:
            link=page.locator('nldd-link[href*="/regelwerken/besluit_bouwwerken_leefomgeving"]')
            expect(link).to_be_visible()
            link.click()
            expect(page).to_have_url(url+'/regelwerken/besluit_bouwwerken_leefomgeving')
            page.goto(url+'/optoppen')
            link=page.locator('nldd-link[href*="/scenarios/beleidsregel/rotterdam_parkeernormen_2025/scenarios/art17.feature"]')
            expect(link).to_be_visible()
            link.click()
            expect(page).to_have_url(url+'/scenarios/beleidsregel/rotterdam_parkeernormen_2025/scenarios/art17.feature')
        assert not errors,errors
        browser.close()
        print('Real Vue browser acceptance passed (embedded portal)' if args.native else 'Real Vue browser acceptance passed (standalone)')

if __name__=='__main__':
    main()
