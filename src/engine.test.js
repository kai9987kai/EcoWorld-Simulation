// node engine.test.js • no external dependencies
'use strict';
const assert=require('node:assert/strict');
const Eco=require('./engine');
const clone=s=>JSON.parse(JSON.stringify(s));
const advance=(s,n)=>{for(let i=0;i<n;i++)Eco.step(s);return s};
const apply=(s,k,arg)=>assert.equal(Eco.act(s,k,arg),'',k);
const rejected=(s,k,arg)=>{
  const old=clone(s);
  assert.ok(Eco.act(s,k,arg),'expected rejection for '+k);
  assert.deepEqual(s,old,'failed action mutated the world');
};
let groups=0;
function check(title,test){test();groups++;console.log('PASS',title)}
check('Deterministic creation, one sample per tick, calendar and seed',()=>{
  const s=Eco.create();
  assert.deepEqual(s,Eco.create(4281,'balanced'));
  assert.notDeepEqual(s.grid,Eco.create(4282).grid);
  assert.equal(s.grid.length,748);
  assert.equal(s.history.length,1);
  assert.equal(s.season,'Spring');
  for(const season of ['Summer','Autumn','Winter','Spring']){
    advance(s,6);assert.equal(s.season,season);
  }
  assert.equal(s.tick,24);
  assert.equal(s.history.length,25);
  assert.throws(()=>Eco.create(-1));assert.throws(()=>Eco.create(2,'constructor'));
});
check('Seeded classic coastline and baseline indicators',()=>{
  const s=Eco.create(4281,'balanced','classic');
  assert.equal(s.factoryCount,0);assert.equal(s.renewableCount,0);
  assert.equal(s.airQuality,100);assert.equal(s.waterQuality,92);assert.equal(s.biodiversity,65);
  for(const c of s.grid)assert.equal(c.type==='water',c.y>22*.66+Math.sin(c.x*.4)*1.4);
  assert.deepEqual(Eco.parse(Eco.snapshot(s)),s);
  assert.throws(()=>Eco.create(111,'balanced','unknown'));
});
check('All original steppers, resource debits and target counts',()=>{
  for(const [action,field] of [['Trees','forestSize'],['Factory','factoryCount'],['Wetland','wetlandCount'],
    ['Renewable','renewableCount'],['Fish','fishCount'],['CleanupDrone','cleanupDrones']]){
    const s=Eco.create(),before=s[field];
    apply(s,'add'+action);
    assert.ok(s[field]>before);
    assert.equal(s.budget,120-Eco.costs['add'+action]);
    const after=s[field];
    apply(s,'remove'+action);assert.ok(s[field]<after);
    assert.equal(s.history.length,1);
  }
});
check('Brush placement, tile cost, idempotence and protection',()=>{
  const s=Eco.create();
  const index=s.grid.findIndex(c=>c.type==='land');
  for(const [tool,type] of Object.entries({tree:'forest',wetland:'wetland',factory:'industry',cleanup:'industry',
    renewable:'renewable',restore:'restored',erase:'land',water:'water'})){
    const old=s.budget;
    apply(s,'paint',{tool,index});assert.equal(s.grid[index].type,type);
    assert.equal(s.budget,old-Eco.costs[tool]);
    if(tool!=='cleanup')rejected(s,'paint',{tool,index});
  }
  apply(s,'togglePolicy','protectedHabitat');
  rejected(s,'paint',{tool:'factory',index});
  apply(s,'togglePolicy','protectedHabitat');apply(s,'paint',{tool:'factory',index});
  for(const bad of [{index:-1,tool:'tree'},{index,tool:'constructor'},{index,tool:['tree']},{index:748,tool:'water'},null])rejected(s,'paint',bad);
  rejected(s,'togglePolicy','__proto__');rejected(s,'setScenario',['balanced']);
});
check('Budget exhaustion, saturation limits and empty removal are non-destructive',()=>{
  const s=Eco.create();s.budget=0;
  for(const key of ['addWetland','addTrees','addRenewable','addCleanupDrone','plantGreenCorridor','rewild'])rejected(s,key);
  rejected(s,'paint',{tool:'tree',index:0});
  rejected(s,'removeCleanupDrone');
  while(s.factoryCount)apply(s,'removeFactory');
  rejected(s,'removeFactory');
  s.budget=999;
  for(let i=0;i<18;i++)apply(s,'addCleanupDrone');
  rejected(s,'addCleanupDrone');rejected(s,'paint',{tool:'cleanup',index:42});
  while(s.fishCount)apply(s,'removeFish');
  rejected(s,'removeFish');
});
check('One-time citizen grant and all four policy switches',()=>{
  const s=Eco.create();
  for(const key of Object.keys(s.policies)){
    apply(s,'togglePolicy',key);assert.equal(s.policies[key],true);
    apply(s,'togglePolicy',key);assert.equal(s.policies[key],false);
  }
  apply(s,'togglePolicy','citizenScience');assert.equal(s.budget,140);
});
check('Paired controls, industrial pressure and seasonal stability across scenarios',()=>{
  for(const key of Object.keys(Eco.scenarios)){
    const s=Eco.create(4281,key),control=clone(s),trial=clone(s);
    apply(trial,'togglePolicy','filters');apply(trial,'togglePolicy','carbonTax');
    advance(s,120);advance(control,120);advance(trial,120);
    assert.deepEqual(s,control);
    assert.ok(trial.airQuality>s.airQuality&&trial.pollutionLoad<s.pollutionLoad,key);
    assert.equal(Eco.boundaries(s).length,5);
    assert.equal(Eco.missions(s).length,6);
    advance(s,700);
    assert.equal(s.history.length,720);
    assert.ok(s.log.length<=100);
    assert.deepEqual(Eco.parse(Eco.snapshot(s)),s);
  }
  const industrial=advance(Eco.create(4281,'industrial'),120),balanced=advance(Eco.create(4281),120);
  assert.ok(industrial.resilience<balanced.resilience);
});
check('Corridor topology, protected infrastructure and rewilding',()=>{
  for(const seed of [0,1,2,3,4,5,42,4281,4294967295]){
    const s=Eco.create(seed),old=clone(s);
    apply(s,'plantGreenCorridor');
    assert.ok(s.connectivity>old.connectivity);
    assert.ok(s.habitatPatches<old.habitatPatches);
    assert.equal(s.budget,102);apply(s,'rewild');assert.equal(s.budget,80);
    assert.ok(s.species.apex>old.species.apex);
    for(const [i,c] of old.grid.entries()){
      if(['water','industry','renewable'].includes(c.type))assert.deepEqual(s.grid[i],c);
    }
  }
});
check('Planner recommendation is affordable and does not mutate during preview',()=>{
  for(const budget of [0,1,2,4,6,17,18,21,22,100]){
    const s=Eco.create();s.budget=budget;
    const old=clone(s),p=Eco.plan(s);
    assert.deepEqual(old,s);assert.ok(p.cost<=budget);
    apply(s,'autoPlan');apply(old,p.action);
    assert.equal(s.budget,budget-p.cost);
    assert.deepEqual(old.grid,s.grid);
  }
});
check('All nine events, compound shock, repeated random events and replay',()=>{
  const s=Eco.create();
  for(const key of ['rain','drought','storm','heatwave','invasive','algae','community','disease','funding']){
    const before=clone(s);apply(s,'triggerEvent',key);assert.notDeepEqual(s,before);
  }
  rejected(s,'triggerEvent','fire');
  apply(s,'stressTest');assert.equal(s.stormPulse,1);
  advance(s,1);assert.ok(s.stormPulse<1);
  for(let i=0;i<9;i++)apply(s,'triggerRandomEvent');
  s.paused=true;s.speedMultiplier=25;s.selectedTool='inspect';
  const restored=Eco.parse(Eco.snapshot(s));assert.deepEqual(s,restored);
  apply(s,'triggerRandomEvent');apply(restored,'triggerRandomEvent');
  advance(s,60);advance(restored,60);assert.deepEqual(s,restored);
});
check('Legacy v2 envelope restores cells, controls, user policies and physical state',()=>{
  // Mirror the original exportSnapshot wire format, with both grid copies.
  const data=advance(Eco.create(4700,'coastal'),8);
  const {forestSize,factoryCount,fishCount,birdCount,airQuality,grid}=data;
  const state={};
  for(const k of ['wetlandCount','renewableCount','cleanupDrones','biodiversity','resilience','serviceIndex','waterQuality',
    'carbonStorage','temperatureAnomaly','soilMoisture','pollutionLoad','microplastics','algaeBloom','invasivePressure',
    'drought','fireRisk','stormPulse','geneticDiversity','nativeRichness','budget','tippingRisk','recoveryLag','lastResilience',
    'tick','scenario','lastEvent','policies','species','services','grid'])state[k]=data[k];
  state.paused=true;state.selectedTool='restore';state.policies.citizenScience=true;
  const input={forestSize,oceanSize:220,factoryCount,fishCount,birdCount,airQuality,speedMultiplier:10,state,grid};
  const s=Eco.parse(JSON.stringify(input));
  assert.equal(s.tick,8);assert.deepEqual(s.grid,grid);assert.equal(s.scenario,'coastal');
  assert.equal(s.history.length,1);assert.ok(s.paused&&s.policies.citizenScience&&s.grantClaimed);
  assert.equal(s.selectedTool,'restore');assert.equal(s.speedMultiplier,10);
  advance(s,48);assert.deepEqual(s,Eco.parse(Eco.snapshot(s)));
});
check('Reject malformed fields, invalid topology, unknown schemas and unsafe text',()=>{
  const original=Eco.snapshot(Eco.create());
  for(const change of [s=>s.grid.pop(),s=>s.grid[2].type='bad',s=>s.grid[5].x=77,s=>s.grid[3].health=-1,
    s=>s.speedMultiplier=42,s=>s.selectedTool='unknown',s=>s.scenario='__proto__',s=>s.budget=null,
    s=>s.policies.filters=1,s=>s.species.birds=101,s=>s.log[0].message='<script>',s=>s.history[0].tick=3,
    s=>s.seed=-2,s=>s.history[0].risk='bad']){
    const input=JSON.parse(original);change(input.state);assert.throws(()=>Eco.parse(JSON.stringify(input)));
  }
  for(const text of ['','invalid','{}','{"version":4}','[]','null',' '.repeat(3000001)+'{}'])assert.throws(()=>Eco.parse(text));
});
console.log(groups+' model test groups passed.');
