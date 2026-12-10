// Actual bundled engine, Node standard library only. Law metadata supplied by run_wasm.py.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {evaluateGroups} from '../optopkompas-app/src/engine/evaluate.js';
import {buildMap,cond} from '../optopkompas-app/src/map/buildMap.js';
import {questionSections,openCount} from '../optopkompas-app/src/engine/questions.js';
import {layoutGraph} from '../optopkompas-app/src/map/graphLayout.js';
import {assessmentExport,matchesRule} from '../optopkompas-app/src/map/report.js';

const model=JSON.parse(readFileSync(new URL('../rule-map/integration/data/model.json',import.meta.url)));
const overlay=JSON.parse(readFileSync(new URL('../optopkompas-app/src/i18n/model.en.json',import.meta.url)));
const laws=JSON.parse(readFileSync(process.env.OPT_LAW_INDEX));
const wasm=await import('../optopkompas-app/public/wasm/pkg/regelrecht_engine.js');
wasm.initSync({module:readFileSync(new URL('../optopkompas-app/public/wasm/pkg/regelrecht_engine_bg.wasm',import.meta.url))});
const engine=new wasm.WasmEngine();
for(const l of laws){
  const buf=readFileSync(l.file);
  assert.equal(createHash('sha256').update(buf).digest('hex'),model.native_laws[l.id].sha256);
  assert.equal(engine.loadLaw(buf.toString()),l.id);
}
assert.equal(engine.version(),'0.3.0');

const example=id=>Object.fromEntries(Object.entries(model.scenarios.find(s=>s.id===id).facts).filter(([,v])=>v!==null));
const derive=(facts,skipped={},m=model)=>{
  const evaluation=evaluateGroups(engine,m,facts,m.as_of);
  const map=buildMap(m,facts,evaluation.outputs,laws);
  const sections=questionSections(m,facts,skipped,evaluation.outputs,map);
  return {evaluation,map,sections};
};
const out=(facts,id)=>derive(facts).evaluation.outputs[id];
const rule=(d,id)=>d.map.rules.find(r=>r.id===id);
const asked=d=>d.sections.flatMap(s=>s.questions).filter(q=>q.open).map(q=>q.fact.id);

for(const s of model.scenarios)test(`real WASM fixture: ${s.id}`,()=>{
  const d=derive(example(s.id));
  for(const g of Object.values(d.evaluation.groups)){
    assert.equal(g.error,null);
    assert.ok(g.trace);
  }
  for(const [group,outputs] of Object.entries(s.fixture))for(const [name,want] of Object.entries(outputs)){
    const got=d.evaluation.outputs[name];
    assert.equal(got.group,group);
    if(want&&typeof want==='object'){
      assert.equal(got.unknown,true);
      assert.deepEqual(got.missing,want.missing.map(m=>m.name));
    }else{
      assert.equal(got.unknown,false);
      assert.equal(got.value,want);
    }
  }
});

for(const [volume,asbestos,exempt,want] of [[0,false,false,false],[9.99,false,false,false],[10,false,false,false],[10.01,false,false,true],[12,false,false,true],[0,true,false,true],[12,true,true,false]])test(`Bbl 7.10 boundary: ${volume}/${asbestos}/${exempt}`,()=>assert.equal(out({sloopafval_m3:volume,asbest_wordt_verwijderd:asbestos,uitzondering_vierde_lid_van_toepassing:exempt},'sloopmelding_vereist').value,want));

test('Bbl short and ordinary terms',()=>{
  for(const [short,want] of [[true,1],[false,4]])assert.equal(out({verkorte_termijn_tweede_lid_van_toepassing:short},'minimale_meldtermijn_weken').value,want);
});

test('Bbl 2.25 exact 5 m and each designation trigger',()=>{
  const base={bouwactiviteit_met_dak:true,niet_op_grond:false,hoogte_m:5,verblijfsgebied_tweede_of_hoger:false,niet_grondgebonden_buitenruimte:false,wordt_hoofdgebouw:false,weg_spoor_water_over_bouwwerk:false};
  const name='bbl_225_aanwijzingscriterium_met_dak';
  assert.equal(out(base,name).value,false);
  for(const k of Object.keys(base).filter(k=>base[k]===false))assert.equal(out({...base,[k]:true},name).value,true);
  assert.equal(out({...base,hoogte_m:5.01},name).value,true);
  assert.equal(out({...base,hoogte_m:6,bouwactiviteit_met_dak:false},name).value,false);
});

test('Bbl 2.27 scoped exception',()=>{
  const base={gedeeltelijk_vernieuwen_veranderen_vergroten:true,draagconstructie_wijzigt:false,brandcompartimentindeling_wijzigt:false,gevelisolatie_gevelpaneel_wijzigt_buiten_spouwuitzondering:false};
  const name='bbl_227_lid1b_uitzonderingsvoorwaarden';
  assert.equal(out(base,name).value,true);
  for(const k of Object.keys(base))assert.equal(out({...base,[k]:!base[k]},name).value,false);
});

test('parking evidence gate, answer changes, and unknown',()=>{
  const f=example('overlap');
  assert.equal(rule(derive(f),'parking_justification').value,false);
  assert.equal(rule(derive({...f,parking_justification:true}),'parking_justification').value,true);
  assert.equal(rule(derive({...f,parking_shortfall:false}),'parking_justification').state,'not_applicable');
  delete f.parking_justification;
  assert.equal(rule(derive(f),'parking_justification').state,'unknown');
  assert.ok(asked(derive(f)).includes('parking_justification'));
  for(const k of model.engine_groups.find(g=>g.id==='P17').params.filter(k=>k!=='parking_justification'))assert.equal(rule(derive({...example('overlap'),[k]:false}),'parking_deviation').value,false);
});

test('structural evidence missing, reported, skipped and absent',()=>{
  assert.equal(rule(derive({}),'structure').state,'unknown');
  assert.ok(asked(derive({})).includes('structural_evidence'));
  assert.equal(rule(derive({structural_evidence:false}),'structure').value,false);
  assert.equal(rule(derive({structural_evidence:true}),'structure').state,'evidence');
  assert.ok(!asked(derive({}, {structural_evidence:true})).includes('structural_evidence'));
});

test('empty and invalid values never become false legal decisions',()=>{
  const d=derive({});
  for(const o of Object.values(d.evaluation.outputs)){
    assert.equal(o.unknown,true);
    assert.ok(o.missing.length);
  }
  assert.equal(out({sloopafval_m3:-1},'sloopmelding_vereist').unknown,true);
  assert.equal(cond({fact:'missing',equals:true},{},{}).value,null);
});

test('execution error is unknown not an outcome',()=>{
  const ev=evaluateGroups({executeMultipleWithTrace:()=>({outputs:{}})},model,{},model.as_of);
  for(const g of Object.values(ev.groups))assert.ok(g.error);
  for(const o of Object.values(ev.outputs))assert.equal(o.unknown,true);
});

test('adaptive flow completes for yes, no and skip routes',()=>{
  for(const value of [true,false,'skip']){
    const f={},s={};
    for(let i=0;i<100;i++){
      const q=derive(f,s).sections.flatMap(s=>s.questions).find(q=>q.open);
      if(!q)break;
      if(value==='skip')s[q.fact.id]=true;
      else f[q.fact.id]=q.fact.type==='number'?10:value;
    }
    assert.equal(openCount(derive(f,s).sections),0);
  }
  assert.equal(openCount(derive(example('overlap')).sections),0);
});

test('policy tensions are not legal contradictions and unknown relationships stay unknown',()=>{
  assert.equal(derive(example('overlap')).map.relations.filter(r=>r.type==='policy_tension'&&r.state==='holds').length,5);
  assert.equal(derive({}).map.relations.find(r=>r.id==='r01').state,'depends');
  assert.ok(derive({}).map.relations.every(r=>r.type!=='conflict'));
});

test('export preserves facts, sources, date, errors and no legal review; search uses article references',()=>{
  const facts=example('overlap'),d=derive(facts);
  const report=assessmentExport({model,plan:{facts,skipped:{},example:'overlap'},map:d.map,evaluation:d.evaluation,laws,engine:engine.version()});
  assert.equal(report.assessment_date,model.as_of);
  assert.equal(report.legal_review,false);
  assert.equal(report.current_law_verified,false);
  assert.equal(report.rules.length,19);
  assert.equal(report.relations.length,17);
  assert.equal(report.law_versions.length,2);
  assert.equal(report.rules.find(r=>r.id==='parking_justification').value,false);
  assert.ok(matchesRule(rule(d,'demolition'),model.sources,'bbl 7.10'));
  assert.ok(!matchesRule(rule(d,'demolition'),model.sources,'zzzzzz'));
  assert.doesNotThrow(()=>JSON.stringify(report));
});

// Verify graph geometry in both languages and sizes, not a rendered browser screenshot.
for(const s of model.scenarios)for(const mode of ['wide','narrow'])for(const lang of ['nl','en'])test(`graph geometry ${s.id}/${mode}/${lang}`,()=>{
  const m=lang==='nl'?model:{...model,nodes:model.nodes.map(n=>({...n,...overlay.nodes[n.id],regime_id:n.regime,regime:overlay.regimes[n.regime]}))};
  const {map}=derive(example(s.id),{},m);
  const relations=map.relations.filter(r=>r.state!=='off');
  const g=layoutGraph(map.rules,relations,mode,mode==='narrow'?358:0);
  assert.ok(g.width<=(mode==='narrow'?358:1288),`width ${g.width}`);
  const boxes=Object.entries(g.nodes).map(([id,b])=>({id,...b}));
  for(const b of boxes){
    assert.ok(b.x>=0&&b.y>=0&&b.x+g.size.w<=g.width&&b.y+g.size.h<=g.height,b.id);
  }
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.ok(Math.abs(boxes[i].x-boxes[j].x)>=g.size.w||Math.abs(boxes[i].y-boxes[j].y)>=g.size.h);
  for(const r of relations){
    const e=g.edges[r.id];
    assert.ok(e&&!e.d.includes('NaN'));
    for(let i=1;i<e.points.length;i++){
      const a=e.points[i-1],b=e.points[i];
      assert.ok(a.x===b.x||a.y===b.y);
      for(const box of boxes){
        assert.ok(!(Math.min(a.x,b.x)<box.x+g.size.w-.5&&Math.max(a.x,b.x)>box.x+.5&&Math.min(a.y,b.y)<box.y+g.size.h-.5&&Math.max(a.y,b.y)>box.y+.5),`${r.id}/${box.id}`);
      }
    }
  }
});
